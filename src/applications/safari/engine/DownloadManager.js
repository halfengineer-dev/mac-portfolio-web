import { createDownloadRecord } from "../types/safariTypes.js";
import { isSameOriginUrl } from "./URLResolver.js";

export function formatBytes(bytes) {
  if (bytes === null || bytes === undefined || Number.isNaN(bytes)) return "Unknown size";
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function triggerAnchorDownload(href, filename) {
  if (typeof document === "undefined") return;
  const a = document.createElement("a");
  a.href = href;
  if (filename) a.download = filename;
  a.rel = "noopener noreferrer";
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
}

/**
 * Performs a real fetch-tracked download for same-origin/portfolio files
 * (so progress and byte size are genuinely observed), and honestly handles
 * cross-origin download restrictions without pretending full control.
 */
export async function performSafariDownload({
  url,
  filename,
  onCreate,
  onProgress,
  onComplete,
  onError,
}) {
  const cleanName =
    filename ||
    url.split("/").pop()?.split("?")[0] ||
    "portfolio-download";

  const record = createDownloadRecord({
    filename: cleanName,
    url,
    status: "in_progress",
    progress: 10,
  });

  onCreate?.(record);

  const sameOrigin = isSameOriginUrl(url);
  if (!sameOrigin) {
    // Respect cross-origin restrictions: trigger standard browser open/download and record honestly
    onError?.(
      record.id,
      "Cross-origin download policies prevent Safari from tracking remote file bytes in-app. Opening source link externally instead.",
      "unsupported"
    );
    if (typeof window !== "undefined") {
      window.open(url, "_blank", "noopener,noreferrer");
    }
    return record;
  }

  try {
    const response = await fetch(url);
    if (!response.ok) {
      throw new Error(`HTTP ${response.status} while downloading ${cleanName}`);
    }

    const mimeType = response.headers.get("content-type") || "application/octet-stream";
    const lengthHeader = response.headers.get("content-length");
    const totalBytes = lengthHeader ? Number(lengthHeader) : null;

    let blob;
    if (response.body && typeof response.body.getReader === "function") {
      const reader = response.body.getReader();
      const chunks = [];
      let received = 0;

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        chunks.push(value);
        received += value.byteLength;
        const pct = totalBytes
          ? Math.min(99, Math.round((received / totalBytes) * 100))
          : Math.min(90, 20 + Math.round(received / 4096));
        onProgress?.(record.id, pct, received, mimeType);
      }

      blob = new Blob(chunks, { type: mimeType });
      const blobUrl = URL.createObjectURL(blob);
      triggerAnchorDownload(blobUrl, cleanName);
      setTimeout(() => URL.revokeObjectURL(blobUrl), 10000);

      onComplete?.(record.id, {
        sizeBytes: received || blob.size,
        mimeType,
      });
    } else {
      blob = await response.blob();
      const blobUrl = URL.createObjectURL(blob);
      triggerAnchorDownload(blobUrl, cleanName);
      setTimeout(() => URL.revokeObjectURL(blobUrl), 10000);
      onComplete?.(record.id, {
        sizeBytes: blob.size,
        mimeType,
      });
    }
  } catch (err) {
    onError?.(
      record.id,
      err?.message || "Failed to download file.",
      "failed"
    );
  }

  return record;
}
