import React, { useState } from "react";
import { ArrowDown, ArrowUp, Globe, Loader2, Plus, Save, Trash2 } from "lucide-react";
import { adminApi } from "../../services/cmsClient";
import type { SafariLink } from "../../types/cms";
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

export default function SafariLinksSection({
  links,
  onSaved,
  onToast,
}: {
  links: SafariLink[];
  onSaved: () => Promise<void>;
  onToast: (type: "success" | "error" | "info", msg: string) => void;
}) {
  const [editing, setEditing] = useState<Partial<SafariLink> | null>(null);
  const [saving, setSaving] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<SafariLink | null>(null);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing?.title?.trim() || !editing?.url?.trim()) return;
    setSaving(true);
    try {
      await adminApi.saveSafariLink(editing);
      setEditing(null);
      await onSaved();
      onToast("success", "Safari link saved.");
    } catch (err) {
      onToast("error", err instanceof Error ? err.message : "Failed to save link.");
    } finally {
      setSaving(false);
    }
  };

  const move = async (idx: number, dir: -1 | 1) => {
    const nextIdx = idx + dir;
    if (nextIdx < 0 || nextIdx >= links.length) return;
    const ids = links.map((l) => l.id);
    const [m] = ids.splice(idx, 1);
    ids.splice(nextIdx, 0, m);
    await adminApi.reorderSafariLinks(ids);
    await onSaved();
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setSaving(true);
    try {
      await adminApi.deleteSafariLink(deleteTarget.id);
      setDeleteTarget(null);
      await onSaved();
      onToast("success", `Removed "${deleteTarget.title}".`);
    } catch (err) {
      onToast("error", err instanceof Error ? err.message : "Delete failed.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <AdminCard
        title="Safari Favorites & Portfolio Links"
        subtitle="Manage Start Page Favorites, GitHub, Socials, Featured Links, and Developer Resources (blocks unsafe schemes like javascript:)"
        actions={
          <button
            type="button"
            onClick={() =>
              setEditing({
                title: "",
                url: "",
                description: "",
                favicon: "/images/safari.png",
                category: "favorite",
                accent: "#007aff",
                folderId: "favorites",
                visible: true,
              })
            }
            className={primaryBtnClass}
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Add Link</span>
          </button>
        }
      >
        <div className="divide-y divide-[var(--os-separator)] border border-[var(--os-separator)] rounded-[12px] overflow-hidden">
          {links.map((link, idx) => (
            <div
              key={link.id}
              className="p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-[var(--surface-primary)]"
            >
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-9 h-9 rounded-[10px] bg-black/[0.05] dark:bg-white/[0.08] flex items-center justify-center shrink-0">
                  {link.favicon ? (
                    <img src={link.favicon} alt="" className="w-5 h-5 object-contain" />
                  ) : (
                    <Globe className="w-4 h-4 opacity-60" />
                  )}
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="text-[13.5px] font-semibold truncate">{link.title}</span>
                    <StatusBadge tone="info">{link.category}</StatusBadge>
                    {!link.visible && <StatusBadge>Hidden</StatusBadge>}
                  </div>
                  <div className="text-[11.5px] text-[var(--text-secondary)] truncate">{link.url}</div>
                </div>
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                <button type="button" disabled={idx === 0} onClick={() => move(idx, -1)} className={secondaryBtnClass}>
                  <ArrowUp className="w-3.5 h-3.5" />
                </button>
                <button type="button" disabled={idx === links.length - 1} onClick={() => move(idx, 1)} className={secondaryBtnClass}>
                  <ArrowDown className="w-3.5 h-3.5" />
                </button>
                <button type="button" onClick={() => setEditing(link)} className={secondaryBtnClass}>
                  Edit
                </button>
                <button type="button" onClick={() => setDeleteTarget(link)} className={dangerBtnClass}>
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      </AdminCard>

      {editing && (
        <form onSubmit={handleSave}>
          <AdminCard
            title={editing.id ? `Edit Link — ${editing.title}` : "Add Safari Link"}
            actions={
              <button type="button" onClick={() => setEditing(null)} className={secondaryBtnClass}>
                Cancel
              </button>
            }
          >
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <FieldLabel label="Title" required>
                <input
                  type="text"
                  required
                  value={editing.title || ""}
                  onChange={(e) => setEditing({ ...editing, title: e.target.value })}
                  className={inputClass}
                />
              </FieldLabel>
              <FieldLabel label="URL (https://, http://, or portfolio://)" required>
                <input
                  type="text"
                  required
                  value={editing.url || ""}
                  onChange={(e) => setEditing({ ...editing, url: e.target.value })}
                  placeholder="https://... or portfolio://projects"
                  className={inputClass}
                />
              </FieldLabel>
              <FieldLabel label="Category">
                <select
                  value={editing.category || "favorite"}
                  onChange={(e) =>
                    setEditing({ ...editing, category: e.target.value as SafariLink["category"] })
                  }
                  className={inputClass}
                >
                  <option value="favorite">Favorite Website</option>
                  <option value="project">Portfolio Project Link</option>
                  <option value="github">GitHub Link</option>
                  <option value="social">Social Link</option>
                  <option value="featured">Featured Link</option>
                  <option value="resource">External Resource</option>
                </select>
              </FieldLabel>
              <FieldLabel label="Favicon / Icon URL">
                <input
                  type="text"
                  value={editing.favicon || ""}
                  onChange={(e) => setEditing({ ...editing, favicon: e.target.value })}
                  className={inputClass}
                />
              </FieldLabel>
            </div>
            <div className="mt-4 space-y-3">
              <FieldLabel label="Description">
                <input
                  type="text"
                  value={editing.description || ""}
                  onChange={(e) => setEditing({ ...editing, description: e.target.value })}
                  className={inputClass}
                />
              </FieldLabel>
              <ToggleSwitch
                checked={editing.visible !== false}
                onChange={(visible) => setEditing({ ...editing, visible })}
                label="Visible in Safari"
              />
            </div>
            <div className="mt-4 flex justify-end">
              <button type="submit" disabled={saving} className={primaryBtnClass}>
                {saving ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Save className="w-3.5 h-3.5" />}
                <span>Save Link</span>
              </button>
            </div>
          </AdminCard>
        </form>
      )}

      <ConfirmModal
        open={Boolean(deleteTarget)}
        title="Delete Safari Link"
        description={`Remove "${deleteTarget?.title}" from Safari?`}
        confirmLabel="Delete"
        danger
        loading={saving}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
      />
    </div>
  );
}
