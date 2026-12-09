import React, { useState } from "react";
import { ArrowDown, ArrowUp, Loader2, Plus, Save, Trash2 } from "lucide-react";
import { adminApi } from "../../services/cmsClient";
import type { SkillItem } from "../../types/cms";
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

const SKILL_CATEGORIES = [
  "Frontend",
  "Backend",
  "Mobile Development",
  "Blockchain",
  "Styling",
  "Databases",
  "DevOps",
  "Programming Languages",
  "Tools",
  "Other Skills",
];

export default function SkillsSection({
  skills,
  onSaved,
  onToast,
}: {
  skills: SkillItem[];
  onSaved: () => Promise<void>;
  onToast: (type: "success" | "error" | "info", msg: string) => void;
}) {
  const [filterCat, setFilterCat] = useState("All");
  const [editing, setEditing] = useState<Partial<SkillItem> | null>(null);
  const [saving, setSaving] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<SkillItem | null>(null);

  const categories = ["All", ...Array.from(new Set([...SKILL_CATEGORIES, ...skills.map((s) => s.category)]))];
  const filtered = filterCat === "All" ? skills : skills.filter((s) => s.category === filterCat);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing?.name?.trim()) return;
    setSaving(true);
    try {
      await adminApi.saveSkill(editing);
      setEditing(null);
      await onSaved();
      onToast("success", "Skill saved.");
    } catch (err) {
      onToast("error", err instanceof Error ? err.message : "Failed to save skill.");
    } finally {
      setSaving(false);
    }
  };

  const moveSkill = async (skill: SkillItem, dir: -1 | 1) => {
    const idx = skills.findIndex((s) => s.id === skill.id);
    const nextIdx = idx + dir;
    if (idx === -1 || nextIdx < 0 || nextIdx >= skills.length) return;
    const ids = skills.map((s) => s.id);
    const [m] = ids.splice(idx, 1);
    ids.splice(nextIdx, 0, m);
    await adminApi.reorderSkills(ids);
    await onSaved();
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setSaving(true);
    try {
      await adminApi.deleteSkill(deleteTarget.id);
      setDeleteTarget(null);
      await onSaved();
      onToast("success", `Removed skill "${deleteTarget.name}".`);
    } catch (err) {
      onToast("error", err instanceof Error ? err.message : "Delete failed.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <AdminCard
        title="Skills & Tech Stack"
        subtitle="Categorized skills rendered in Terminal, Resume, Safari, and Spotlight"
        actions={
          <button
            type="button"
            onClick={() =>
              setEditing({
                name: "",
                category: filterCat === "All" ? "Frontend" : filterCat,
                icon: "",
                proficiency: null,
                showProficiency: false,
                description: "",
                visible: true,
                status: "published",
              })
            }
            className={primaryBtnClass}
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Add Skill</span>
          </button>
        }
      >
        <div className="flex flex-wrap gap-1.5 mb-4">
          {categories.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setFilterCat(cat)}
              className={`px-3 py-1 rounded-full text-[12px] font-medium transition-colors cursor-pointer ${
                filterCat === cat
                  ? "bg-[var(--accent-primary)] text-white"
                  : "bg-black/[0.05] dark:bg-white/[0.08] hover:bg-black/[0.1]"
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        <div className="divide-y divide-[var(--os-separator)] border border-[var(--os-separator)] rounded-[12px] overflow-hidden">
          {filtered.map((sk) => (
            <div
              key={sk.id}
              className="px-4 py-2.5 flex flex-wrap items-center justify-between gap-3 bg-[var(--surface-primary)]"
            >
              <div className="min-w-0 flex items-center gap-3">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-[13.5px] font-semibold">{sk.name}</span>
                    <StatusBadge tone="info">{sk.category}</StatusBadge>
                    {!sk.visible && <StatusBadge>Hidden</StatusBadge>}
                    {sk.showProficiency && sk.proficiency !== null && (
                      <span className="text-[11px] text-[var(--text-secondary)]">
                        Display value: {sk.proficiency}%
                      </span>
                    )}
                  </div>
                  {sk.description && (
                    <div className="text-[11.5px] text-[var(--text-tertiary)]">{sk.description}</div>
                  )}
                </div>
              </div>
              <div className="flex items-center gap-1.5">
                <button type="button" onClick={() => moveSkill(sk, -1)} className={secondaryBtnClass} aria-label="Move up">
                  <ArrowUp className="w-3.5 h-3.5" />
                </button>
                <button type="button" onClick={() => moveSkill(sk, 1)} className={secondaryBtnClass} aria-label="Move down">
                  <ArrowDown className="w-3.5 h-3.5" />
                </button>
                <button type="button" onClick={() => setEditing(sk)} className={secondaryBtnClass}>
                  Edit
                </button>
                <button type="button" onClick={() => setDeleteTarget(sk)} className={dangerBtnClass} aria-label="Delete">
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
            title={editing.id ? `Edit "${editing.name}"` : "Add New Skill"}
            actions={
              <button type="button" onClick={() => setEditing(null)} className={secondaryBtnClass}>
                Cancel
              </button>
            }
          >
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <FieldLabel label="Skill Name" required>
                <input
                  type="text"
                  required
                  value={editing.name || ""}
                  onChange={(e) => setEditing({ ...editing, name: e.target.value })}
                  className={inputClass}
                />
              </FieldLabel>
              <FieldLabel label="Category">
                <select
                  value={editing.category || "Frontend"}
                  onChange={(e) => setEditing({ ...editing, category: e.target.value })}
                  className={inputClass}
                >
                  {SKILL_CATEGORIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </FieldLabel>
              <FieldLabel label="Icon URL (optional)">
                <input
                  type="text"
                  value={editing.icon || ""}
                  onChange={(e) => setEditing({ ...editing, icon: e.target.value })}
                  className={inputClass}
                />
              </FieldLabel>
              <FieldLabel label="Presentation Proficiency (1–100, optional)" hint="Explicitly configured display value">
                <input
                  type="number"
                  min={1}
                  max={100}
                  value={editing.proficiency ?? ""}
                  onChange={(e) =>
                    setEditing({
                      ...editing,
                      proficiency: e.target.value === "" ? null : Number(e.target.value),
                    })
                  }
                  className={inputClass}
                />
              </FieldLabel>
            </div>
            <div className="mt-4 space-y-3">
              <FieldLabel label="Short Description">
                <input
                  type="text"
                  value={editing.description || ""}
                  onChange={(e) => setEditing({ ...editing, description: e.target.value })}
                  className={inputClass}
                />
              </FieldLabel>
              <ToggleSwitch
                checked={Boolean(editing.showProficiency)}
                onChange={(showProficiency) => setEditing({ ...editing, showProficiency })}
                label="Display Configured Proficiency Value"
                description="Off by default; only displays a presentation bar when explicitly enabled"
              />
              <ToggleSwitch
                checked={editing.visible !== false}
                onChange={(visible) => setEditing({ ...editing, visible })}
                label="Visible on Public Portfolio"
              />
            </div>
            <div className="mt-5 flex justify-end">
              <button type="submit" disabled={saving} className={primaryBtnClass}>
                {saving ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Save className="w-3.5 h-3.5" />}
                <span>Save Skill</span>
              </button>
            </div>
          </AdminCard>
        </form>
      )}

      <ConfirmModal
        open={Boolean(deleteTarget)}
        title="Delete Skill"
        description={`Remove "${deleteTarget?.name}" from your portfolio skills?`}
        confirmLabel="Delete"
        danger
        loading={saving}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
      />
    </div>
  );
}
