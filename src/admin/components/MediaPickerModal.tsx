import React, { useEffect, useState } from "react";
import { Check, Image as ImageIcon, Loader2, Search, Upload, X } from "lucide-react";
import { adminApi } from "../../services/cmsClient";
import type { MediaAsset } from "../../types/cms";
import { inputClass, primaryBtnClass, secondaryBtnClass } from "./AdminPrimitives";

export default function MediaPickerModal({
  open,
  title = "Choose from Media Library",
  category = "all",
  onClose,
  onSelect,
}: {
  open: boolean;
  title?: string;
  category?: string;
  onClose: () => void;
  onSelect: (publicUrl: string, asset: MediaAsset) => void;
}) {
  const [items, setItems] = useState<MediaAsset[]>([]);
  const [loading, setLoading] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [query, setQuery] = useState("");
  const [error, setError] = useState<string | null>(null);

  const load = async (q = query) => {
    setLoading(true);
    setError(null);
    try {
      const res = await adminApi.fetchMedia({ category, q, limit: 60 });
      setItems(res.items.filter((a) => a.mime_type.startsWith("image/")));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load media.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (open) load("");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  if (!open) return null;

  const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    setError(null);
    try {
      const fd = new FormData();
      fd.append("file", file);
      fd.append("category", category === "all" ? "general" : category);
      fd.append("displayLabel", file.name);
      const res = await adminApi.uploadMedia(fd);
      onSelect(res.asset.public_url, res.asset);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Upload failed.");
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[120] bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="w-full max-w-3xl max-h-[82vh] rounded-[20px] border border-[var(--os-separator)] bg-[var(--surface-primary)] shadow-2xl flex flex-col overflow-hidden">
        <div className="px-5 py-3.5 border-b border-[var(--os-separator)] flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <ImageIcon className="w-4 h-4 text-[var(--accent-primary)]" />
            <h3 className="text-[15px] font-bold">{title}</h3>
          </div>
          <div className="flex items-center gap-2">
            <label className={primaryBtnClass}>
              {uploading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Upload className="w-3.5 h-3.5" />}
              <span>{uploading ? "Uploading..." : "Upload Image"}</span>
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp,image/avif,image/svg+xml"
                onChange={handleUpload}
                className="hidden"
              />
            </label>
            <button type="button" onClick={onClose} className={secondaryBtnClass}>
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="p-4 border-b border-[var(--os-separator)] flex gap-2">
          <div className="relative flex-1">
            <Search className="w-4 h-4 opacity-50 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") load(query);
              }}
              placeholder="Search uploaded images..."
              className={`${inputClass} pl-9`}
            />
          </div>
          <button type="button" onClick={() => load(query)} className={secondaryBtnClass}>
            Search
          </button>
        </div>

        {error && (
          <div className="mx-4 mt-3 p-2.5 rounded-[10px] bg-rose-500/15 text-rose-600 dark:text-rose-300 text-[12px]">
            {error}
          </div>
        )}

        <div className="flex-1 overflow-y-auto os-scroll p-4">
          {loading ? (
            <div className="py-12 flex items-center justify-center gap-2 text-[13px] opacity-65">
              <Loader2 className="w-4 h-4 animate-spin" /> Loading media library...
            </div>
          ) : items.length === 0 ? (
            <div className="py-12 text-center text-[13px] text-[var(--text-secondary)]">
              No uploaded images match yet. Upload one using the button above.
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
              {items.map((asset) => (
                <button
                  key={asset.id}
                  type="button"
                  onClick={() => {
                    onSelect(asset.public_url, asset);
                    onClose();
                  }}
                  className="group rounded-[12px] border border-[var(--os-separator)] overflow-hidden text-left hover:border-[var(--accent-primary)] transition-all bg-black/[0.02] dark:bg-white/[0.03]"
                >
                  <div className="aspect-[16/10] bg-black/10 relative overflow-hidden">
                    <img
                      src={asset.public_url}
                      alt={asset.alt_text || asset.display_label}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform"
                    />
                    <span className="opacity-0 group-hover:opacity-100 absolute top-2 right-2 w-6 h-6 rounded-full bg-[var(--accent-primary)] text-white flex items-center justify-center shadow">
                      <Check className="w-3.5 h-3.5" />
                    </span>
                  </div>
                  <div className="p-2">
                    <div className="text-[12px] font-medium truncate">{asset.display_label}</div>
                    <div className="text-[10.5px] text-[var(--text-tertiary)] truncate">
                      {asset.width && asset.height ? `${asset.width}×${asset.height}` : asset.mime_type}
                    </div>
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
