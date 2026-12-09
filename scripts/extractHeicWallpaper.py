#!/usr/bin/env python3
"""
Inspects a macOS Dynamic Wallpaper (.heic) file, extracts all usable frames
using ffprobe + ffmpeg tile-grid composition (preserving native resolution
and aspect ratio), encodes them as optimized WebP via cwebp, and writes a
manifest.json with Apple h24/solar time-of-day metadata.
"""

import argparse
import base64
import json
import math
import os
import plistlib
import re
import shutil
import subprocess
import sys
import tempfile
from pathlib import Path


AM_PM_OVERRIDES = {
    0: {"id": "morning", "label": "Morning", "appearance": "light"},
    1: {"id": "late-night", "label": "Late Night", "appearance": "dark"},
    2: {"id": "midday", "label": "Midday", "appearance": "light"},
    3: {"id": "afternoon", "label": "Afternoon", "appearance": "light"},
    4: {"id": "evening", "label": "Evening", "appearance": "dark"},
    5: {"id": "night", "label": "Night", "appearance": "dark"},
}


def slugify(text: str) -> str:
    s = re.sub(r"\.[^/.]+$", "", str(text or "")).lower()
    s = re.sub(r"[^a-z0-9]+", "-", s).strip("-")
    return s or "dynamic-wallpaper"


def format_hour(hour: float) -> str:
    total_mins = round((hour % 24) * 60) % (24 * 60)
    hh = total_mins // 60
    mm = total_mins % 60
    return f"{hh:02d}:{mm:02d}"


def label_for_hour(hour: float) -> tuple[str, str]:
    h = hour % 24
    if 0 <= h < 5:
        return ("late-night", "Late Night")
    if 5 <= h < 9:
        return ("morning", "Morning")
    if 9 <= h < 12:
        return ("day", "Day")
    if 12 <= h < 15:
        return ("midday", "Midday")
    if 15 <= h < 17:
        return ("afternoon", "Afternoon")
    if 17 <= h < 20:
        return ("evening", "Evening")
    return ("night", "Night")


def parse_apple_desktop_metadata(heic_path: Path) -> dict:
    raw = heic_path.read_bytes()
    result = {"type": None, "ap": None, "ti": [], "si": []}

    for tag in ("h24", "apr", "solar"):
        patterns = [
            rf'apple_desktop:{tag}="([^"]+)"'.encode("ascii"),
            rf"<apple_desktop:{tag}>([^<]+)</apple_desktop:{tag}>".encode("ascii"),
        ]
        for pat in patterns:
            m = re.search(pat, raw)
            if m:
                try:
                    decoded = base64.b64decode(m.group(1))
                    plist = plistlib.loads(decoded)
                    if isinstance(plist, dict):
                        result["type"] = tag
                        result["ap"] = plist.get("ap")
                        if isinstance(plist.get("ti"), list):
                            result["ti"] = plist["ti"]
                        if isinstance(plist.get("si"), list):
                            result["si"] = plist["si"]
                        return result
                except Exception:
                    pass
    return result


def probe_heic(heic_path: Path) -> dict:
    out = subprocess.check_output(
        [
            "ffprobe",
            "-v",
            "quiet",
            "-show_streams",
            "-show_stream_groups",
            "-of",
            "json",
            str(heic_path),
        ],
        text=True,
    )
    return json.loads(out)


def compute_png_luma(png_path: Path) -> float:
    """Compute average relative luminance (0..1) using ffmpeg tiny 16x9 rgb24 dump."""
    raw = subprocess.check_output(
        [
            "ffmpeg",
            "-v",
            "error",
            "-i",
            str(png_path),
            "-vf",
            "scale=16:9,format=rgb24",
            "-f",
            "rawvideo",
            "-pix_fmt",
            "rgb24",
            "pipe:1",
        ]
    )
    if not raw:
        return 0.5
    total = 0.0
    pixels = len(raw) // 3
    for i in range(0, pixels * 3, 3):
        r = raw[i] / 255.0
        g = raw[i + 1] / 255.0
        b = raw[i + 2] / 255.0
        total += 0.2126 * r + 0.7152 * g + 0.0722 * b
    return round(total / max(1, pixels), 4)


def extract_frame_tile_grid(
    heic_path: Path,
    sg: dict,
    stream_offset: int,
    out_png: Path,
) -> tuple[int, int]:
    comp = sg["components"][0]
    tiles = comp["subcomponents"]
    nb = len(tiles)
    inputs = "".join(f"[0:{stream_offset + t['stream_index']}]" for t in tiles)
    layout = "|".join(
        f"{t['tile_horizontal_offset']}_{t['tile_vertical_offset']}" for t in tiles
    )
    w, h = int(comp["width"]), int(comp["height"])
    hx = int(comp.get("horizontal_offset", 0))
    vy = int(comp.get("vertical_offset", 0))
    fc = (
        f"{inputs}xstack=inputs={nb}:layout={layout},"
        f"format=rgb24,crop={w}:{h}:{hx}:{vy}[out]"
    )
    subprocess.check_call(
        [
            "ffmpeg",
            "-y",
            "-v",
            "error",
            "-i",
            str(heic_path),
            "-filter_complex",
            fc,
            "-map",
            "[out]",
            "-frames:v",
            "1",
            str(out_png),
        ]
    )
    return w, h


def extract_single_stream(heic_path: Path, stream_index: int, out_png: Path) -> tuple[int, int]:
    subprocess.check_call(
        [
            "ffmpeg",
            "-y",
            "-v",
            "error",
            "-i",
            str(heic_path),
            "-map",
            f"0:{stream_index}",
            "-frames:v",
            "1",
            "-pix_fmt",
            "rgb24",
            str(out_png),
        ]
    )
    info = json.loads(
        subprocess.check_output(
            [
                "ffprobe",
                "-v",
                "quiet",
                "-select_streams",
                "v:0",
                "-show_entries",
                "stream=width,height",
                "-of",
                "json",
                str(out_png),
            ],
            text=True,
        )
    )
    st = info["streams"][0]
    return int(st["width"]), int(st["height"])


def encode_webp(png_path: Path, webp_path: Path, quality: int = 88) -> int:
    subprocess.check_call(
        ["cwebp", "-quiet", "-q", str(quality), "-m", "6", str(png_path), "-o", str(webp_path)]
    )
    return webp_path.stat().st_size


def extract_heic_wallpaper(
    heic_path: Path,
    output_dir: Path,
    wallpaper_id: str | None = None,
    display_name: str | None = None,
    quality: int = 88,
) -> dict:
    if not heic_path.exists():
        raise FileNotFoundError(f"HEIC file not found: {heic_path}")

    meta = parse_apple_desktop_metadata(heic_path)
    probe = probe_heic(heic_path)
    stream_groups = probe.get("stream_groups", [])
    streams = probe.get("streams", [])

    output_dir.mkdir(parents=True, exist_ok=True)
    slug = wallpaper_id or slugify(heic_path.stem)
    name = display_name or heic_path.stem.replace("_fixed", "").replace("_", " ").strip()
    is_ampm = "am_pm" in heic_path.stem.lower() or slug == "am-pm"

    raw_frames = []
    with tempfile.TemporaryDirectory(dir="/tmp", prefix="heic_extract_") as tmp_dir:
        tmp_path = Path(tmp_dir)
        if stream_groups:
            offset = 0
            for idx, sg in enumerate(stream_groups):
                nb = len(sg["components"][0]["subcomponents"])
                png_path = tmp_path / f"frame_{idx:03d}.png"
                w, h = extract_frame_tile_grid(heic_path, sg, offset, png_path)
                luma = compute_png_luma(png_path)
                raw_frames.append(
                    {"frameIndex": idx, "png": png_path, "width": w, "height": h, "luma": luma}
                )
                offset += nb
        else:
            video_streams = [
                s
                for s in streams
                if s.get("codec_type") == "video"
                and not s.get("disposition", {}).get("attached_pic")
            ]
            for idx, st in enumerate(video_streams):
                png_path = tmp_path / f"frame_{idx:03d}.png"
                w, h = extract_single_stream(heic_path, int(st["index"]), png_path)
                luma = compute_png_luma(png_path)
                raw_frames.append(
                    {"frameIndex": idx, "png": png_path, "width": w, "height": h, "luma": luma}
                )

        if not raw_frames:
            raise RuntimeError(f"No decodable frames found in {heic_path}")

        ti_entries = meta.get("ti") or []
        ti_by_index = {}
        for entry in ti_entries:
            if isinstance(entry, dict) and "i" in entry and "t" in entry:
                ti_by_index[int(entry["i"])] = float(entry["t"])

        # Build scene list with timestamps
        scenes_pre = []
        for frame in raw_frames:
            fidx = frame["frameIndex"]
            t_val = ti_by_index.get(fidx)
            if t_val is None:
                t_val = fidx / max(1, len(raw_frames))
            start_hour = round((t_val % 1.0) * 24.0, 4)
            scenes_pre.append({**frame, "timeFraction": t_val, "startHour": start_hour})

        # Sort chronologically by startHour (preserving frameIndex tie-breaker)
        scenes_pre.sort(key=lambda s: (s["startHour"], s["frameIndex"]))

        # Assign descriptive filenames & labels
        used_filenames = set()
        scenes = []
        for pos, sc in enumerate(scenes_pre):
            fidx = sc["frameIndex"]
            next_sc = scenes_pre[(pos + 1) % len(scenes_pre)]
            end_hour = next_sc["startHour"]
            if end_hour <= sc["startHour"] and len(scenes_pre) > 1:
                end_hour = 24.0 if next_sc["startHour"] == 0 else next_sc["startHour"]

            if is_ampm and fidx in AM_PM_OVERRIDES:
                ov = AM_PM_OVERRIDES[fidx]
                scene_id = ov["id"]
                label = ov["label"]
                appearance = ov["appearance"]
            else:
                base_id, base_label = label_for_hour(sc["startHour"])
                if len(scenes_pre) > 8:
                    hh_label = format_hour(sc["startHour"])
                    scene_id = f"hour-{hh_label.replace(':', '')}"
                    label = f"{base_label} ({hh_label})"
                else:
                    scene_id = base_id
                    label = base_label
                appearance = "light" if sc["luma"] >= 0.44 else "dark"

            filename = f"{scene_id}.webp"
            if filename in used_filenames:
                filename = f"{scene_id}-{fidx}.webp"
                scene_id = f"{scene_id}-{fidx}"
            used_filenames.add(filename)

            webp_path = output_dir / filename
            size_bytes = encode_webp(sc["png"], webp_path, quality=quality)

            scenes.append(
                {
                    "id": scene_id,
                    "label": label,
                    "frameIndex": fidx,
                    "filename": filename,
                    "src": f"/wallpapers/{slug}/{filename}",
                    "timeFraction": sc["timeFraction"],
                    "startHour": sc["startHour"],
                    "endHour": end_hour,
                    "timeRange": f"{format_hour(sc['startHour'])} – {format_hour(end_hour)}",
                    "width": sc["width"],
                    "height": sc["height"],
                    "fileSizeBytes": size_bytes,
                    "luma": sc["luma"],
                    "appearance": appearance,
                }
            )

    # Determine canonical Light / Dark appearance scene IDs
    ap = meta.get("ap") or {}
    ap_light_idx = ap.get("l")
    ap_dark_idx = ap.get("d")

    light_scene = None
    dark_scene = None
    if ap_light_idx is not None and ap_dark_idx is not None and ap_light_idx != ap_dark_idx:
        light_scene = next((s for s in scenes if s["frameIndex"] == int(ap_light_idx)), None)
        dark_scene = next((s for s in scenes if s["frameIndex"] == int(ap_dark_idx)), None)

    if not light_scene:
        light_scene = max(scenes, key=lambda s: s["luma"])
    if not dark_scene:
        dark_scene = min(scenes, key=lambda s: s["luma"])

    primary = scenes[0]
    aspect = round(primary["width"] / max(1, primary["height"]), 4)
    total_bytes = sum(s["fileSizeBytes"] for s in scenes)

    manifest = {
        "version": 1,
        "id": slug,
        "name": name,
        "category": "Dynamic Desktop",
        "type": "dynamic-heic" if len(scenes) > 1 else "image",
        "sourceFile": heic_path.name,
        "sourceSizeBytes": heic_path.stat().st_size,
        "metadataType": meta.get("type"),
        "frameCount": len(scenes),
        "resolution": {
            "width": primary["width"],
            "height": primary["height"],
            "aspectRatio": aspect,
        },
        "totalOptimizedBytes": total_bytes,
        "previewSrc": light_scene["src"],
        "lightSceneId": light_scene["id"],
        "darkSceneId": dark_scene["id"],
        "scenes": scenes,
    }

    manifest_path = output_dir / "manifest.json"
    manifest_path.write_text(json.dumps(manifest, indent=2) + "\n", encoding="utf-8")
    return manifest


def main():
    parser = argparse.ArgumentParser(description="Extract macOS Dynamic HEIC wallpaper to WebP.")
    parser.add_argument("heic_path", type=Path)
    parser.add_argument("output_dir", type=Path)
    parser.add_argument("--id", dest="wallpaper_id", default=None)
    parser.add_argument("--name", dest="display_name", default=None)
    parser.add_argument("--quality", type=int, default=88)
    args = parser.parse_args()

    manifest = extract_heic_wallpaper(
        args.heic_path,
        args.output_dir,
        wallpaper_id=args.wallpaper_id,
        display_name=args.display_name,
        quality=args.quality,
    )
    print(
        f"[heic-extract] {manifest['name']}: {manifest['frameCount']} scene(s), "
        f"{manifest['resolution']['width']}x{manifest['resolution']['height']}, "
        f"{round(manifest['totalOptimizedBytes'] / 1024)} KB total -> {args.output_dir}"
    )


if __name__ == "__main__":
    main()
