import React, { useEffect, useState } from "react";
import { Check, Image as ImageIcon, Loader2, Search, Trash2, Upload } from "lucide-react";
import { adminApi } from "../../services/cmsClient";
import type { MediaAsset } from "../../types/cms";
import {
  AdminCard,
  ConfirmModal,
  StatusBadge,
  dangerBtnClass,
  inputClass,
  primaryBtnClass,
  secondaryBtnClass,
} from "../components/AdminPrimitives";

function formatSize(bytes: number) {
  if (!bytes) return "0 KB";
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export default function MediaLibrarySection({
  onToast,
}: {
  onToast: (type: "success" | "error" | "info", msg: string) => void;
}) {
  const [items, setItems] = useState<MediaAsset[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [category, setCategory] = useState("all");
  const [query, setQuery] = useState("");
  const [page, setPage] = useState(0);
  const [editing, setEditing] = useState<MediaAsset | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<{ asset: MediaAsset; force: boolean; refs?: string[] } | null>(null);

  const LIMIT = 24;

  const load = async (nextPage = page, nextCat = category, nextQ = query) => {
    setLoading(true);
    try {
      const res = await adminApi.fetchMedia({
        category: nextCat,
        q: nextQ,
        limit: LIMIT,
        offset: nextPage * LIMIT,
      });
      setItems(res.items);
      setTotal(res.total);
    } catch (err) {
      onToast("error", err instanceof Error ? err.message : "Failed to load media library.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load(0, category, query);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [category]);

  const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    setProgress(0);
    try {
      const fd = new FormData();
      fd.append("file", file);
      fd.append("category", category === "all" ? "general" : category);
      fd.append("displayLabel", file.name);
      await adminApi.uploadMedia(fd, setProgress);
      onToast("success", `Uploaded ${file.name} to Media Library.`);
      await load(0, category, query);
    } catch (err) {
      onToast("error", err instanceof Error ? err.message : "Upload failed.");
    } finally {
      setUploading(false);
      setProgress(0);
    }
  };

  const handleSaveMeta = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing) return;
    try {
      await adminApi.updateMedia(editing.id, {
        displayLabel: editing.display_label,
        altText: editing.alt_text,
      });
      setEditing(null);
      await load(page, category, query);
      onToast("success", "Media metadata updated.");
    } catch (err) {
      onToast("error", err instanceof Error ? err.message : "Update failed.");
    }
  };

  const tryDelete = async (asset: MediaAsset, force = false) => {
    try {
      await adminApi.deleteMedia(asset.id, force);
      setDeleteTarget(null);
      await load(page, category, query);
      onToast("success", `Deleted "${asset.display_label}".`);
    } catch (err) {
      const e = err as Error & { statusCode?: number; references?: string[] };
      if (e.statusCode === 409) {
        setDeleteTarget({ asset, force: true, refs: e.references });
      } else {
        onToast("error", e.message);
      }
    }
  };

  return (
    <div className="space-y-6">
      <AdminCard
        title="Centralized Media Library"
        subtitle="Reuse uploaded images, wallpapers, icons, music art, and PDFs across all sections without duplicate uploads"
        actions={
          <label className={primaryBtnClass}>
            {uploading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Upload className="w-3.5 h-3.5" />}
            <span>{uploading ? `Uploading ${progress}%` : "Upload Asset"}</span>
            <input type="file" onChange={handleUpload} className="hidden" />
          </label>
        }
      >
        <div className="flex flex-wrap items-center gap-3 mb-4">
          <div className="relative flex-1 min-w-[200px]">
            <Search className="w-4 h-4 opacity-50 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  setPage(0);
                  load(0, category, query);
                }
              }}
              placeholder="Search filename or label..."
              className={`${inputClass} pl-9`}
            />
          </div>
          <select
            value={category}
            onChange={(e) => {
              setPage(0);
              setCategory(e.target.value);
            }}
            className={`${inputClass} w-44`}
          >
            <option value="all">All Categories</option>
            <option value="finder">Finder Uploads</option>
            <option value="locked">Locked Folder</option>
            <option value="general">General Images</option>
            <option value="projects">Projects</option>
            <option value="wallpaper">Wallpapers</option>
            <option value="music">Music & Artwork</option>
            <option value="resume">Resume PDFs</option>
          </select>
          <button
            type="button"
            onClick={() => {
              setPage(0);
              load(0, category, query);
            }}
            className={secondaryBtnClass}
          >
            Filter
          </button>
        </div>

        {loading ? (
          <div className="py-12 flex items-center justify-center gap-2 text-[13px] opacity-65">
            <Loader2 className="w-4 h-4 animate-spin" /> Loading assets...
          </div>
        ) : items.length === 0 ? (
          <div className="py-12 text-center text-[13px] text-[var(--text-secondary)]">
            No media assets found in this category.
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {items.map((asset) => (
              <div
                key={asset.id}
                className="rounded-[14px] border border-[var(--os-separator)] bg-black/[0.02] dark:bg-white/[0.03] overflow-hidden flex flex-col"
              >
                <div className="aspect-[16/10] bg-black/10 flex items-center justify-center overflow-hidden relative">
                  {asset.mime_type.startsWith("image/") ? (
                    <img
                      src={asset.finderDocumentId ? `/api/admin/finder/documents/${encodeURIComponent(asset.finderDocumentId)}/file` : asset.public_url}
                      alt={asset.alt_text || asset.display_label}
                      className="w-full h-full object-cover"
                    />
                  ) : asset.mime_type.startsWith("video/") ? (
                    <video
                      src={asset.finderDocumentId ? `/api/admin/finder/documents/${encodeURIComponent(asset.finderDocumentId)}/file` : asset.public_url}
                      className="w-full h-full object-cover"
                      muted
                    />
                  ) : (
                    <ImageIcon className="w-8 h-8 opacity-40" />
                  )}
                  <span className="absolute top-2 left-2">
                    <StatusBadge tone={asset.inUse ? "info" : "neutral"}>
                      {asset.inUse ? "In Use" : "Unused"}
                    </StatusBadge>
                  </span>
                </div>
                <div className="p-3 flex-1 flex flex-col justify-between gap-2">
                  <div>
                    <div className="text-[13px] font-semibold truncate">{asset.display_label}</div>
                    <div className="text-[11px] text-[var(--text-tertiary)] truncate">
                      {formatSize(asset.fileSize)} · {asset.category}
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5 pt-2 border-t border-[var(--os-separator)]">
                    <button
                      type="button"
                      onClick={() => {
                        navigator.clipboard?.writeText(asset.public_url).catch(() => {});
                        onToast("info", "Copied asset URL to clipboard.");
                      }}
                      className={`${secondaryBtnClass} flex-1 py-1 text-[11.5px]`}
                    >
                      <Check className="w-3 h-3" /> Copy URL
                    </button>
                    <button
                      type="button"
                      onClick={() => setEditing(asset)}
                      className={`${secondaryBtnClass} py-1 text-[11.5px]`}
                    >
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeleteTarget({ asset, force: false })}
                      className={`${dangerBtnClass} py-1 px-2`}
                      aria-label="Delete asset"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

        {total > LIMIT && (
          <div className="mt-4 flex items-center justify-between text-[12px]">
            <span>
              Showing {page * LIMIT + 1}–{Math.min(total, (page + 1) * LIMIT)} of {total}
            </span>
            <div className="flex gap-2">
              <button
                type="button"
                disabled={page === 0}
                onClick={() => {
                  const p = page - 1;
                  setPage(p);
                  load(p, category, query);
                }}
                className={secondaryBtnClass}
              >
                Previous
              </button>
              <button
                type="button"
                disabled={(page + 1) * LIMIT >= total}
                onClick={() => {
                  const p = page + 1;
                  setPage(p);
                  load(p, category, query);
                }}
                className={secondaryBtnClass}
              >
                Next
              </button>
            </div>
          </div>
        )}
      </AdminCard>

      {editing && (
        <form onSubmit={handleSaveMeta}>
          <AdminCard
            title={`Edit Asset Metadata — ${editing.filename}`}
            actions={
              <button type="button" onClick={() => setEditing(null)} className={secondaryBtnClass}>
                Cancel
              </button>
            }
          >
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <label className="block space-y-1">
                <span className="text-[12px] font-medium">Display Label</span>
                <input
                  type="text"
                  value={editing.display_label}
                  onChange={(e) => setEditing({ ...editing, display_label: e.target.value })}
                  className={inputClass}
                />
              </label>
              <label className="block space-y-1">
                <span className="text-[12px] font-medium">Alt Text</span>
                <input
                  type="text"
                  value={editing.alt_text || ""}
                  onChange={(e) => setEditing({ ...editing, alt_text: e.target.value })}
                  className={inputClass}
                />
              </label>
            </div>
            <div className="mt-4 flex justify-end">
              <button type="submit" className={primaryBtnClass}>
                Save Metadata
              </button>
            </div>
          </AdminCard>
        </form>
      )}

      <ConfirmModal
        open={Boolean(deleteTarget)}
        title={deleteTarget?.force ? "Asset Is Currently Referenced" : "Delete Media Asset"}
        description={
          deleteTarget?.force
            ? `"${deleteTarget.asset.display_label}" is referenced in: ${deleteTarget.refs?.join(", ")}. Are you sure you want to force delete it?`
            : `Delete "${deleteTarget?.asset.display_label}" from storage?`
        }
        confirmLabel={deleteTarget?.force ? "Force Delete Asset" : "Delete Asset"}
        danger
        onCancel={() => setDeleteTarget(null)}
        onConfirm={() => {
          if (deleteTarget) tryDelete(deleteTarget.asset, deleteTarget.force);
        }}
      />
    </div>
  );
}
