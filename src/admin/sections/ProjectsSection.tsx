import React, { useState } from "react";
import {
  ArrowDown,
  ArrowUp,
  ExternalLink,
  FolderGit2,
  GripVertical,
  Image as ImageIcon,
  Loader2,
  Plus,
  Save,
  Star,
  Trash2,
} from "lucide-react";
import { adminApi } from "../../services/cmsClient";
import type { ProjectItem } from "../../types/cms";
import {
  AdminCard,
  ConfirmModal,
  FieldLabel,
  StatusBadge,
  StringListEditor,
  ToggleSwitch,
  dangerBtnClass,
  inputClass,
  primaryBtnClass,
  secondaryBtnClass,
} from "../components/AdminPrimitives";
import MediaPickerModal from "../components/MediaPickerModal";

export default function ProjectsSection({
  projects,
  onSaved,
  onToast,
}: {
  projects: ProjectItem[];
  onSaved: () => Promise<void>;
  onToast: (type: "success" | "error" | "info", msg: string) => void;
}) {
  const [editing, setEditing] = useState<Partial<ProjectItem> | null>(null);
  const [saving, setSaving] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<ProjectItem | null>(null);
  const [dragIdx, setDragIdx] = useState<number | null>(null);
  const [pickerField, setPickerField] = useState<"thumbnailUrl" | "coverImageUrl" | "logoUrl" | null>(null);

  const startNew = () => {
    setEditing({
      name: "",
      slug: "",
      shortDescription: "",
      detailedDescription: "",
      category: "Full Stack",
      projectStatus: "Shipped",
      logoUrl: "",
      thumbnailUrl: "",
      coverImageUrl: "",
      gallery: [],
      technologies: [],
      frameworks: [],
      languages: [],
      databaseInfo: "",
      infrastructure: "",
      architectureSummary: "",
      liveUrl: "",
      githubUrl: "",
      playStoreUrl: "",
      appStoreUrl: "",
      demoUrl: "",
      docsUrl: "",
      featured: false,
      showInFinder: true,
      showOnDesktop: false,
      showInListing: true,
      showInSafari: true,
      showInRecruiter: true,
      keyFeatures: [],
      challenges: "",
      contribution: "",
      technicalHighlights: [],
      screenshots: [],
      videoUrl: "",
      visible: true,
      status: "published",
    });
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing?.name?.trim()) {
      onToast("error", "Project name is required.");
      return;
    }
    setSaving(true);
    try {
      await adminApi.saveProject(editing);
      setEditing(null);
      await onSaved();
      onToast("success", "Project saved to CMS. Finder & Safari stay synchronized.");
    } catch (err) {
      onToast("error", err instanceof Error ? err.message : "Failed to save project.");
    } finally {
      setSaving(false);
    }
  };

  const reorderList = async (fromIdx: number, toIdx: number) => {
    if (fromIdx === toIdx || fromIdx < 0 || toIdx < 0 || toIdx >= projects.length) return;
    const ids = projects.map((p) => p.id);
    const [moved] = ids.splice(fromIdx, 1);
    ids.splice(toIdx, 0, moved);
    await adminApi.reorderProjects(ids);
    await onSaved();
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setSaving(true);
    try {
      await adminApi.deleteProject(deleteTarget.id);
      setDeleteTarget(null);
      if (editing?.id === deleteTarget.id) setEditing(null);
      await onSaved();
      onToast("success", `Deleted project "${deleteTarget.name}".`);
    } catch (err) {
      onToast("error", err instanceof Error ? err.message : "Failed to delete project.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <AdminCard
        title="Projects CMS"
        subtitle="Single source of truth for Finder, Safari case studies, and Spotlight search (drag rows to reorder)"
        actions={
          <button type="button" onClick={startNew} className={primaryBtnClass}>
            <Plus className="w-3.5 h-3.5" />
            <span>New Project</span>
          </button>
        }
      >
        <div className="space-y-2.5">
          {projects.map((proj, idx) => (
            <div
              key={proj.id}
              draggable
              onDragStart={() => setDragIdx(idx)}
              onDragOver={(e) => e.preventDefault()}
              onDrop={() => {
                if (dragIdx !== null) reorderList(dragIdx, idx);
                setDragIdx(null);
              }}
              className="p-3.5 rounded-[14px] border border-[var(--os-separator)] bg-black/[0.02] dark:bg-white/[0.03] flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:border-[var(--accent-primary)]/40 transition-colors"
            >
              <div className="flex items-center gap-3 min-w-0">
                <GripVertical className="w-4 h-4 opacity-40 cursor-grab shrink-0" />
                {proj.thumbnailUrl ? (
                  <img
                    src={proj.thumbnailUrl}
                    alt=""
                    className="w-14 h-10 rounded-[8px] object-cover border border-[var(--os-separator)] shrink-0"
                  />
                ) : (
                  <div className="w-14 h-10 rounded-[8px] bg-black/10 flex items-center justify-center shrink-0">
                    <FolderGit2 className="w-4 h-4 opacity-50" />
                  </div>
                )}
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-[14px] font-bold truncate">{proj.name}</span>
                    <StatusBadge tone="info">{proj.category}</StatusBadge>
                    {proj.featured && (
                      <StatusBadge tone="warning">
                        <Star className="w-3 h-3" /> Featured
                      </StatusBadge>
                    )}
                    {proj.showInFinder && <StatusBadge tone="success">Finder</StatusBadge>}
                    {proj.showInSafari && <StatusBadge>Safari</StatusBadge>}
                    {proj.showInRecruiter !== false && <StatusBadge tone="info">Recruiter</StatusBadge>}
                    {!proj.visible && <StatusBadge tone="danger">Hidden</StatusBadge>}
                  </div>
                  <p className="text-[12px] text-[var(--text-secondary)] truncate mt-0.5">
                    {proj.shortDescription}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  disabled={idx === 0}
                  onClick={() => reorderList(idx, idx - 1)}
                  className={secondaryBtnClass}
                  aria-label="Move up"
                >
                  <ArrowUp className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  disabled={idx === projects.length - 1}
                  onClick={() => reorderList(idx, idx + 1)}
                  className={secondaryBtnClass}
                  aria-label="Move down"
                >
                  <ArrowDown className="w-3.5 h-3.5" />
                </button>
                <button type="button" onClick={() => setEditing(proj)} className={secondaryBtnClass}>
                  Edit
                </button>
                <button
                  type="button"
                  onClick={() => setDeleteTarget(proj)}
                  className={dangerBtnClass}
                  aria-label="Delete project"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      </AdminCard>

      {editing && (
        <form onSubmit={handleSave} className="space-y-6">
          <AdminCard
            title={editing.id ? `Edit Project — ${editing.name}` : "Create New Project"}
            actions={
              <button type="button" onClick={() => setEditing(null)} className={secondaryBtnClass}>
                Close Editor
              </button>
            }
          >
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <FieldLabel label="Project Name" required>
                <input
                  type="text"
                  required
                  value={editing.name || ""}
                  onChange={(e) => setEditing({ ...editing, name: e.target.value })}
                  className={inputClass}
                />
              </FieldLabel>
              <FieldLabel label="Unique Slug" hint="Auto-generated if empty">
                <input
                  type="text"
                  value={editing.slug || ""}
                  onChange={(e) => setEditing({ ...editing, slug: e.target.value })}
                  placeholder="my-awesome-project"
                  className={inputClass}
                />
              </FieldLabel>
              <FieldLabel label="Category">
                <input
                  type="text"
                  value={editing.category || ""}
                  onChange={(e) => setEditing({ ...editing, category: e.target.value })}
                  placeholder="Mobile Apps / Full Stack / Blockchain"
                  className={inputClass}
                />
              </FieldLabel>
              <FieldLabel label="Project Status">
                <select
                  value={editing.projectStatus || "Shipped"}
                  onChange={(e) => setEditing({ ...editing, projectStatus: e.target.value })}
                  className={inputClass}
                >
                  <option value="Shipped">Shipped</option>
                  <option value="Active">Active</option>
                  <option value="In Progress">In Progress</option>
                  <option value="Archived">Archived</option>
                </select>
              </FieldLabel>
            </div>

            <div className="space-y-4 mt-4">
              <FieldLabel label="Short Description">
                <textarea
                  rows={2}
                  value={editing.shortDescription || ""}
                  onChange={(e) => setEditing({ ...editing, shortDescription: e.target.value })}
                  className={inputClass}
                />
              </FieldLabel>
              <FieldLabel label="Detailed Description">
                <textarea
                  rows={4}
                  value={editing.detailedDescription || ""}
                  onChange={(e) => setEditing({ ...editing, detailedDescription: e.target.value })}
                  className={inputClass}
                />
              </FieldLabel>
            </div>

            {/* Media URLs */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mt-4">
              {(["thumbnailUrl", "coverImageUrl", "logoUrl"] as const).map((field) => (
                <FieldLabel
                  key={field}
                  label={
                    field === "thumbnailUrl"
                      ? "Thumbnail Image"
                      : field === "coverImageUrl"
                      ? "Cover Image"
                      : "Project Logo"
                  }
                >
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={editing[field] || ""}
                      onChange={(e) => setEditing({ ...editing, [field]: e.target.value })}
                      className={inputClass}
                    />
                    <button
                      type="button"
                      onClick={() => setPickerField(field)}
                      className={secondaryBtnClass}
                    >
                      <ImageIcon className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </FieldLabel>
              ))}
            </div>

            {/* Technical Information */}
            <div className="mt-6 pt-5 border-t border-[var(--os-separator)] space-y-4">
              <h4 className="text-[13px] font-bold">Technical Architecture</h4>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <StringListEditor
                  label="Technologies"
                  items={editing.technologies || []}
                  onChange={(technologies) => setEditing({ ...editing, technologies })}
                  placeholder="e.g. React Native"
                />
                <StringListEditor
                  label="Frameworks"
                  items={editing.frameworks || []}
                  onChange={(frameworks) => setEditing({ ...editing, frameworks })}
                  placeholder="e.g. Next.js"
                />
                <StringListEditor
                  label="Programming Languages"
                  items={editing.languages || []}
                  onChange={(languages) => setEditing({ ...editing, languages })}
                  placeholder="e.g. TypeScript"
                />
                <div className="space-y-3">
                  <FieldLabel label="Database">
                    <input
                      type="text"
                      value={editing.databaseInfo || ""}
                      onChange={(e) => setEditing({ ...editing, databaseInfo: e.target.value })}
                      className={inputClass}
                    />
                  </FieldLabel>
                  <FieldLabel label="Infrastructure">
                    <input
                      type="text"
                      value={editing.infrastructure || ""}
                      onChange={(e) => setEditing({ ...editing, infrastructure: e.target.value })}
                      className={inputClass}
                    />
                  </FieldLabel>
                </div>
              </div>
              <FieldLabel label="Architecture Summary">
                <textarea
                  rows={2}
                  value={editing.architectureSummary || ""}
                  onChange={(e) => setEditing({ ...editing, architectureSummary: e.target.value })}
                  className={inputClass}
                />
              </FieldLabel>
            </div>

            {/* Links */}
            <div className="mt-6 pt-5 border-t border-[var(--os-separator)] space-y-4">
              <h4 className="text-[13px] font-bold flex items-center gap-1.5">
                <ExternalLink className="w-3.5 h-3.5" /> Project Links (all optional)
              </h4>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {[
                  ["liveUrl", "Live Website"],
                  ["githubUrl", "GitHub Repository"],
                  ["playStoreUrl", "Play Store URL"],
                  ["appStoreUrl", "App Store URL"],
                  ["demoUrl", "Demo URL"],
                  ["docsUrl", "Documentation URL"],
                  ["videoUrl", "Video / Demo Embed URL"],
                ].map(([key, label]) => (
                  <FieldLabel key={key} label={label}>
                    <input
                      type="url"
                      value={(editing as Record<string, string>)[key] || ""}
                      onChange={(e) => setEditing({ ...editing, [key]: e.target.value })}
                      placeholder="https://..."
                      className={inputClass}
                    />
                  </FieldLabel>
                ))}
              </div>
            </div>

            {/* Features, Challenges, Contribution */}
            <div className="mt-6 pt-5 border-t border-[var(--os-separator)] space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <StringListEditor
                  label="Key Features / Highlights"
                  items={editing.keyFeatures || []}
                  onChange={(keyFeatures) => setEditing({ ...editing, keyFeatures })}
                />
                <StringListEditor
                  label="Technical Highlights"
                  items={editing.technicalHighlights || []}
                  onChange={(technicalHighlights) => setEditing({ ...editing, technicalHighlights })}
                />
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <FieldLabel label="Challenges">
                  <textarea
                    rows={2}
                    value={editing.challenges || ""}
                    onChange={(e) => setEditing({ ...editing, challenges: e.target.value })}
                    className={inputClass}
                  />
                </FieldLabel>
                <FieldLabel label="My Contribution">
                  <textarea
                    rows={2}
                    value={editing.contribution || ""}
                    onChange={(e) => setEditing({ ...editing, contribution: e.target.value })}
                    className={inputClass}
                  />
                </FieldLabel>
              </div>
            </div>

            {/* Display Configuration */}
            <div className="mt-6 pt-5 border-t border-[var(--os-separator)] divide-y divide-[var(--os-separator)]">
              <ToggleSwitch
                checked={Boolean(editing.featured)}
                onChange={(featured) => setEditing({ ...editing, featured })}
                label="Featured Project"
              />
              <ToggleSwitch
                checked={editing.showInFinder !== false}
                onChange={(showInFinder) => setEditing({ ...editing, showInFinder })}
                label="Show in Finder"
                description="Automatically synchronizes a project folder inside Finder → Projects"
              />
              <ToggleSwitch
                checked={editing.showInSafari !== false}
                onChange={(showInSafari) => setEditing({ ...editing, showInSafari })}
                label="Show in Safari Portfolio & Favorites"
              />
              <ToggleSwitch
                checked={editing.showInRecruiter !== false}
                onChange={(showInRecruiter) => setEditing({ ...editing, showInRecruiter })}
                label="Show in Recruiter Mode"
                description="Include this project in the Recruiter Mode featured showcase and PDF profile"
              />
              <ToggleSwitch
                checked={Boolean(editing.showOnDesktop)}
                onChange={(showOnDesktop) => setEditing({ ...editing, showOnDesktop })}
                label="Show on Desktop"
              />
              <ToggleSwitch
                checked={editing.visible !== false}
                onChange={(visible) => setEditing({ ...editing, visible })}
                label="Visible on Public Portfolio"
              />
            </div>

            <div className="mt-5 flex justify-end gap-2">
              <button type="button" onClick={() => setEditing(null)} className={secondaryBtnClass}>
                Cancel
              </button>
              <button type="submit" disabled={saving} className={primaryBtnClass}>
                {saving ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Save className="w-3.5 h-3.5" />}
                <span>Save Project</span>
              </button>
            </div>
          </AdminCard>
        </form>
      )}

      <MediaPickerModal
        open={Boolean(pickerField)}
        category="projects"
        onClose={() => setPickerField(null)}
        onSelect={(url) => {
          if (pickerField && editing) {
            setEditing({ ...editing, [pickerField]: url });
          }
        }}
      />

      <ConfirmModal
        open={Boolean(deleteTarget)}
        title="Delete Project"
        description={`Delete "${deleteTarget?.name}"? You can restore it later from Version History if needed.`}
        confirmLabel="Delete Project"
        danger
        loading={saving}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
      />
    </div>
  );
}
