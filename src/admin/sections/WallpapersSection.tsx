import React, { useState } from "react";
import {
  CheckCircle2,
  Clock,
  Loader2,
  Plus,
  Save,
  Sparkles,
  Trash2,
  Upload,
} from "lucide-react";
import { adminApi } from "../../services/cmsClient";
import type { WallpaperItem, WallpaperScene } from "../../types/cms";
import {
  AdminCard,
  ConfirmModal,
  FieldLabel,
  StatusBadge,
  ToggleSwitch,
  dangerBtnClass,
  inputClass,
  primaryBtnClass,
  secondaryBtnClass,
} from "../components/AdminPrimitives";

function formatHourRange(start: number, end: number) {
  const fmt = (h: number) => `${String(Math.floor(((h % 24) + 24) % 24)).padStart(2, "0")}:00`;
  return `${fmt(start)} – ${fmt(end)}`;
}

export default function WallpapersSection({
  wallpapers,
  defaultWallpaperId,
  onSaved,
  onToast,
}: {
  wallpapers: WallpaperItem[];
  defaultWallpaperId: string;
  onSaved: () => Promise<void>;
  onToast: (type: "success" | "error" | "info", msg: string) => void;
}) {
  const [selectedWp, setSelectedWp] = useState<WallpaperItem | null>(
    () => wallpapers.find((w) => w.id === defaultWallpaperId) || wallpapers[0] || null
  );
  const [previewSceneSrc, setPreviewSceneSrc] = useState<string | null>(null);
  const [uploadName, setUploadName] = useState("");
  const [uploadDesc, setUploadDesc] = useState("");
  const [uploadSetDefault, setUploadSetDefault] = useState(false);
  const [uploadFile, setUploadFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [saving, setSaving] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<WallpaperItem | null>(null);

  const activePreviewBg = () => {
    if (!selectedWp) return {};
    if (selectedWp.type === "solid") return { backgroundColor: selectedWp.color || "#0b172a" };
    if (selectedWp.type === "dynamic") {
      return { backgroundImage: selectedWp.darkGradient || selectedWp.lightGradient || undefined };
    }
    const src = previewSceneSrc || selectedWp.src || selectedWp.previewSrc || selectedWp.scenes?.[0]?.src;
    return src
      ? { backgroundImage: `url('${encodeURI(src)}')`, backgroundSize: "cover", backgroundPosition: "center" }
      : {};
  };

  const handleUpload = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!uploadFile) {
      onToast("error", "Select a wallpaper image or .heic file first.");
      return;
    }
    setUploading(true);
    setProgress(0);
    try {
      const fd = new FormData();
      fd.append("file", uploadFile);
      fd.append("name", uploadName.trim() || uploadFile.name.replace(/\.[^.]+$/, ""));
      fd.append("description", uploadDesc.trim());
      fd.append("setDefault", String(uploadSetDefault));
      const res = await adminApi.uploadWallpaper(fd, setProgress);
      setUploadFile(null);
      setUploadName("");
      setUploadDesc("");
      await onSaved();
      onToast(
        "success",
        res.extractedScenes?.length > 1
          ? `Uploaded & extracted ${res.extractedScenes.length} HEIC scenes!`
          : "Wallpaper uploaded to library."
      );
    } catch (err) {
      onToast("error", err instanceof Error ? err.message : "Wallpaper upload failed.");
    } finally {
      setUploading(false);
      setProgress(0);
    }
  };

  const handleSetDefault = async (wp: WallpaperItem) => {
    setSaving(true);
    try {
      await adminApi.updateWallpaper(wp.id, { isDefault: true });
      await onSaved();
      setSelectedWp({ ...wp, isDefault: true });
      onToast("success", `"${wp.name}" set as the default portfolio wallpaper.`);
    } catch (err) {
      onToast("error", err instanceof Error ? err.message : "Failed to set default wallpaper.");
    } finally {
      setSaving(false);
    }
  };

  const handleSaveWallpaper = async () => {
    if (!selectedWp) return;
    setSaving(true);
    try {
      await adminApi.updateWallpaper(selectedWp.id, selectedWp);
      await onSaved();
      onToast("success", `Saved configuration for "${selectedWp.name}".`);
    } catch (err) {
      onToast("error", err instanceof Error ? err.message : "Failed to save wallpaper.");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setSaving(true);
    try {
      await adminApi.deleteWallpaper(deleteTarget.id);
      if (selectedWp?.id === deleteTarget.id) setSelectedWp(wallpapers[0] || null);
      setDeleteTarget(null);
      await onSaved();
      onToast("success", `Deleted "${deleteTarget.name}".`);
    } catch (err) {
      onToast("error", err instanceof Error ? err.message : "Delete failed.");
    } finally {
      setSaving(false);
    }
  };

  const addScene = () => {
    if (!selectedWp) return;
    const scenes = [...(selectedWp.scenes || [])];
    scenes.push({
      id: `scene-${scenes.length + 1}`,
      label: `Scene ${scenes.length + 1}`,
      src: selectedWp.src || "/images/wallpaper.png",
      startHour: 9,
      endHour: 17,
      appearance: "light",
    });
    setSelectedWp({ ...selectedWp, scenes });
  };

  const updateScene = (idx: number, patch: Partial<WallpaperScene>) => {
    if (!selectedWp) return;
    const scenes = (selectedWp.scenes || []).map((s, i) => (i === idx ? { ...s, ...patch } : s));
    setSelectedWp({ ...selectedWp, scenes });
  };

  return (
    <div className="space-y-6">
      {/* Live Desktop Wallpaper Preview */}
      {selectedWp && (
        <AdminCard
          title={`Live Desktop Preview — ${selectedWp.name}`}
          subtitle="Preview wallpaper with macOS Menu Bar, Widgets, Desktop Icons & Dock without publishing"
          actions={
            <div className="flex flex-wrap items-center gap-2">
              {selectedWp.isDefault ? (
                <StatusBadge tone="success">
                  <CheckCircle2 className="w-3 h-3" /> Default Active Wallpaper
                </StatusBadge>
              ) : (
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => handleSetDefault(selectedWp)}
                  className={primaryBtnClass}
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>Set as Default Wallpaper</span>
                </button>
              )}
            </div>
          }
        >
          <div
            style={activePreviewBg()}
            className="relative w-full aspect-[16/9] max-h-[340px] rounded-[16px] overflow-hidden border border-[var(--os-separator)] shadow-inner select-none text-white"
          >
            {/* Representative Menu Bar */}
            <div className="h-6 px-3 bg-black/25 backdrop-blur-md flex items-center justify-between text-[10px] font-medium">
              <div className="flex items-center gap-3">
                <span className="font-bold"></span>
                <span>Finder</span>
                <span>File</span>
                <span>Edit</span>
              </div>
              <span>Tue Dec 9 · 5:15 PM</span>
            </div>

            {/* Representative Widgets */}
            <div className="absolute top-9 left-3 flex gap-2">
              <div className="w-16 h-16 rounded-[14px] bg-white/20 backdrop-blur-md border border-white/35 flex items-center justify-center text-[10px] font-semibold">
                Clock
              </div>
              <div className="w-28 h-16 rounded-[14px] bg-white/20 backdrop-blur-md border border-white/35 p-2 text-[9px]">
                <div className="font-semibold">Ludhiana</div>
                <div className="text-[16px] font-light">19°C</div>
              </div>
            </div>

            {/* Representative Desktop Icons */}
            <div className="absolute top-9 right-3 space-y-2 text-center text-[9px] font-medium">
              {["Macintosh HD", "About Me", "Projects"].map((label) => (
                <div key={label} className="w-14 flex flex-col items-center gap-0.5">
                  <div className="w-7 h-7 rounded-[7px] bg-white/30 backdrop-blur-sm border border-white/40" />
                  <span className="drop-shadow">{label}</span>
                </div>
              ))}
            </div>

            {/* Center Hero Sample */}
            <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
              <div className="text-center">
                <div className="text-[18px] font-bold tracking-[0.2em] drop-shadow-lg">SOURAV DUBEY</div>
                <div className="text-[8px] tracking-[0.22em] opacity-90 drop-shadow">
                  FULL STACK · MOBILE · BLOCKCHAIN
                </div>
              </div>
            </div>

            {/* Representative Dock */}
            <div className="absolute bottom-2 inset-x-0 flex justify-center">
              <div className="px-3 py-1 rounded-[14px] bg-white/25 backdrop-blur-xl border border-white/35 flex items-center gap-1.5">
                {Array.from({ length: 8 }).map((_, i) => (
                  <div key={i} className="w-5 h-5 rounded-[6px] bg-white/75 shadow-xs" />
                ))}
              </div>
            </div>
          </div>
        </AdminCard>
      )}

      {/* Upload New Wallpaper (Static or HEIC) */}
      <form onSubmit={handleUpload}>
        <AdminCard
          title="Upload Wallpaper (JPG, PNG, WebP, AVIF, or Dynamic .HEIC)"
          subtitle="HEIC files are inspected server-side; multi-frame Apple Dynamic Desktop scenes are extracted to WebP automatically"
        >
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <FieldLabel label="Wallpaper File" required>
              <input
                type="file"
                accept=".jpg,.jpeg,.png,.webp,.avif,.heic,.heif"
                onChange={(e) => setUploadFile(e.target.files?.[0] || null)}
                className={inputClass}
              />
            </FieldLabel>
            <FieldLabel label="Display Name">
              <input
                type="text"
                value={uploadName}
                onChange={(e) => setUploadName(e.target.value)}
                placeholder="Tahoe Sunset"
                className={inputClass}
              />
            </FieldLabel>
            <FieldLabel label="Description">
              <input
                type="text"
                value={uploadDesc}
                onChange={(e) => setUploadDesc(e.target.value)}
                placeholder="Optional description"
                className={inputClass}
              />
            </FieldLabel>
          </div>

          <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
            <ToggleSwitch
              checked={uploadSetDefault}
              onChange={setUploadSetDefault}
              label="Set as Default Portfolio Wallpaper"
            />
            <button type="submit" disabled={!uploadFile || uploading} className={primaryBtnClass}>
              {uploading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Upload className="w-3.5 h-3.5" />}
              <span>{uploading ? `Processing ${progress}%...` : "Upload Wallpaper"}</span>
            </button>
          </div>
        </AdminCard>
      </form>

      {/* Wallpaper Library Grid */}
      <AdminCard title="Wallpaper Library" subtitle="Select any wallpaper to preview, configure dynamic scenes, or set as default">
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3.5">
          {wallpapers.map((wp) => {
            const isSelected = selectedWp?.id === wp.id;
            const bgStyle =
              wp.type === "solid"
                ? { backgroundColor: wp.color || "#0b172a" }
                : wp.type === "dynamic"
                ? { backgroundImage: wp.darkGradient || wp.lightGradient || undefined }
                : {
                    backgroundImage: `url('${encodeURI(wp.previewSrc || wp.src || "")}')`,
                    backgroundSize: "cover",
                    backgroundPosition: "center",
                  };
            return (
              <div
                key={wp.id}
                className={`rounded-[14px] border overflow-hidden transition-all ${
                  isSelected
                    ? "ring-2 ring-[var(--accent-primary)] border-[var(--accent-primary)]"
                    : "border-[var(--os-separator)]"
                }`}
              >
                <button
                  type="button"
                  onClick={() => {
                    setSelectedWp(wp);
                    setPreviewSceneSrc(null);
                  }}
                  className="w-full text-left cursor-pointer"
                >
                  <div className="aspect-[16/10] relative bg-black/15" style={bgStyle}>
                    {wp.isDefault && (
                      <span className="absolute top-2 left-2">
                        <StatusBadge tone="success">Default</StatusBadge>
                      </span>
                    )}
                    {wp.scenes && wp.scenes.length > 1 && (
                      <span className="absolute bottom-2 left-2 px-2 py-0.5 rounded-full bg-black/60 text-white text-[10px] font-medium">
                        {wp.scenes.length} scenes
                      </span>
                    )}
                  </div>
                  <div className="p-2.5">
                    <div className="text-[12.5px] font-semibold truncate">{wp.name}</div>
                    <div className="text-[11px] text-[var(--text-tertiary)] truncate">{wp.category}</div>
                  </div>
                </button>
                <div className="px-2.5 pb-2.5 flex items-center gap-1.5">
                  {!wp.isDefault && (
                    <button
                      type="button"
                      onClick={() => handleSetDefault(wp)}
                      className={`${secondaryBtnClass} flex-1 py-1 text-[11px]`}
                    >
                      Set Default
                    </button>
                  )}
                  {!wp.isDefault && wp.id.startsWith("custom-") && (
                    <button
                      type="button"
                      onClick={() => setDeleteTarget(wp)}
                      className={`${dangerBtnClass} py-1 px-2`}
                      aria-label="Delete wallpaper"
                    >
                      <Trash2 className="w-3 h-3" />
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </AdminCard>

      {/* Selected Wallpaper & Dynamic Scene Editor */}
      {selectedWp && (
        <AdminCard
          title={`Configure Wallpaper — ${selectedWp.name}`}
          subtitle="Adjust default mode, automatic transitions, crossfade duration, and custom time-of-day scenes"
          actions={
            <button type="button" onClick={handleSaveWallpaper} disabled={saving} className={primaryBtnClass}>
              {saving ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Save className="w-3.5 h-3.5" />}
              <span>Save Wallpaper Settings</span>
            </button>
          }
        >
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-4">
            <FieldLabel label="Wallpaper Name">
              <input
                type="text"
                value={selectedWp.name}
                onChange={(e) => setSelectedWp({ ...selectedWp, name: e.target.value })}
                className={inputClass}
              />
            </FieldLabel>
            <FieldLabel label="Default Mode">
              <select
                value={selectedWp.defaultMode}
                onChange={(e) =>
                  setSelectedWp({
                    ...selectedWp,
                    defaultMode: e.target.value as WallpaperItem["defaultMode"],
                  })
                }
                className={inputClass}
              >
                <option value="dynamic">Dynamic (Time Schedule)</option>
                <option value="automatic">Automatic (Follow Theme)</option>
                <option value="light">Light Variant</option>
                <option value="dark">Dark Variant</option>
                <option value="manual">Manual Scene</option>
              </select>
            </FieldLabel>
            <FieldLabel label="Crossfade Duration (ms)">
              <input
                type="number"
                min={0}
                max={10000}
                step={200}
                value={selectedWp.crossfadeMs}
                onChange={(e) => setSelectedWp({ ...selectedWp, crossfadeMs: Number(e.target.value) })}
                className={inputClass}
              />
            </FieldLabel>
          </div>

          <ToggleSwitch
            checked={selectedWp.autoTransition}
            onChange={(autoTransition) => setSelectedWp({ ...selectedWp, autoTransition })}
            label="Enable Automatic Time-of-Day Transitions"
          />

          {/* Dynamic Scenes List */}
          {(selectedWp.type === "dynamic-heic" || (selectedWp.scenes && selectedWp.scenes.length > 0)) && (
            <div className="mt-5 pt-4 border-t border-[var(--os-separator)] space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 text-[13px] font-bold">
                  <Clock className="w-4 h-4 text-[var(--accent-primary)]" />
                  <span>Dynamic Wallpaper Scenes ({selectedWp.scenes?.length || 0})</span>
                </div>
                <button type="button" onClick={addScene} className={secondaryBtnClass}>
                  <Plus className="w-3.5 h-3.5" />
                  <span>Add Scene</span>
                </button>
              </div>

              <div className="space-y-2.5">
                {(selectedWp.scenes || []).map((sc, idx) => (
                  <div
                    key={`${sc.id}-${idx}`}
                    className="p-3 rounded-[12px] border border-[var(--os-separator)] bg-black/[0.02] dark:bg-white/[0.03] grid grid-cols-1 md:grid-cols-12 gap-3 items-center"
                  >
                    <button
                      type="button"
                      onClick={() => setPreviewSceneSrc(sc.src)}
                      className="md:col-span-2 aspect-[16/10] rounded-[8px] overflow-hidden border border-[var(--os-separator)] cursor-pointer"
                      title="Preview this scene above"
                    >
                      <img src={sc.src} alt={sc.label} className="w-full h-full object-cover" />
                    </button>
                    <div className="md:col-span-3">
                      <input
                        type="text"
                        value={sc.label}
                        onChange={(e) => updateScene(idx, { label: e.target.value })}
                        className={inputClass}
                        placeholder="Scene label"
                      />
                    </div>
                    <div className="md:col-span-2">
                      <input
                        type="number"
                        min={0}
                        max={24}
                        step={0.5}
                        value={sc.startHour}
                        onChange={(e) => updateScene(idx, { startHour: Number(e.target.value) })}
                        className={inputClass}
                        title="Start hour (0-24)"
                      />
                    </div>
                    <div className="md:col-span-2">
                      <input
                        type="number"
                        min={0}
                        max={24}
                        step={0.5}
                        value={sc.endHour}
                        onChange={(e) => updateScene(idx, { endHour: Number(e.target.value) })}
                        className={inputClass}
                        title="End hour (0-24)"
                      />
                    </div>
                    <div className="md:col-span-2">
                      <select
                        value={sc.appearance}
                        onChange={(e) =>
                          updateScene(idx, { appearance: e.target.value as "light" | "dark" })
                        }
                        className={inputClass}
                      >
                        <option value="light">Light</option>
                        <option value="dark">Dark</option>
                      </select>
                    </div>
                    <div className="md:col-span-1 flex justify-end">
                      <button
                        type="button"
                        onClick={() =>
                          setSelectedWp({
                            ...selectedWp,
                            scenes: (selectedWp.scenes || []).filter((_, i) => i !== idx),
                          })
                        }
                        className={dangerBtnClass}
                        title="Remove scene"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                    <div className="md:col-span-12 text-[11px] text-[var(--text-tertiary)] flex justify-between">
                      <span>Window: {formatHourRange(sc.startHour, sc.endHour)}</span>
                      <span className="truncate max-w-xs">{sc.src}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </AdminCard>
      )}

      <ConfirmModal
        open={Boolean(deleteTarget)}
        title="Delete Custom Wallpaper"
        description={`Delete "${deleteTarget?.name}" from the wallpaper library?`}
        confirmLabel="Delete"
        danger
        loading={saving}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
      />
    </div>
  );
}
