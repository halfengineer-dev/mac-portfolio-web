import React, { useState } from "react";
import { ArrowDown, ArrowUp, Briefcase, GraduationCap, Loader2, Plus, Save, Trash2 } from "lucide-react";
import { adminApi } from "../../services/cmsClient";
import type { EducationItem, ExperienceItem } from "../../types/cms";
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

export default function ExperienceEducationSection({
  mode = "experience",
  experiences,
  educations,
  onSaved,
  onToast,
}: {
  mode?: "experience" | "education";
  experiences: ExperienceItem[];
  educations: EducationItem[];
  onSaved: () => Promise<void>;
  onToast: (type: "success" | "error" | "info", msg: string) => void;
}) {
  const [editingExp, setEditingExp] = useState<Partial<ExperienceItem> | null>(null);
  const [editingEdu, setEditingEdu] = useState<Partial<EducationItem> | null>(null);
  const [saving, setSaving] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<{ kind: "exp" | "edu"; id: string; label: string } | null>(null);

  const startNewExp = () =>
    setEditingExp({
      company: "",
      jobTitle: "",
      employmentType: "Full-time",
      startDate: "2025",
      endDate: "",
      isCurrent: false,
      location: "Remote",
      logoUrl: "",
      description: "",
      responsibilities: [],
      technologies: [],
      companyWebsite: "",
      visible: true,
      status: "published",
    });

  const startNewEdu = () =>
    setEditingEdu({
      institution: "",
      degree: "",
      fieldOfStudy: "",
      startYear: "2024",
      endYear: "2026",
      grade: "",
      description: "",
      logoUrl: "",
      visible: true,
      status: "published",
    });

  const saveExp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingExp) return;
    setSaving(true);
    try {
      await adminApi.saveExperience(editingExp);
      setEditingExp(null);
      await onSaved();
      onToast("success", "Experience entry saved.");
    } catch (err) {
      onToast("error", err instanceof Error ? err.message : "Failed to save experience.");
    } finally {
      setSaving(false);
    }
  };

  const saveEdu = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingEdu) return;
    setSaving(true);
    try {
      await adminApi.saveEducation(editingEdu);
      setEditingEdu(null);
      await onSaved();
      onToast("success", "Education entry saved.");
    } catch (err) {
      onToast("error", err instanceof Error ? err.message : "Failed to save education.");
    } finally {
      setSaving(false);
    }
  };

  const moveExp = async (idx: number, dir: -1 | 1) => {
    const nextIdx = idx + dir;
    if (nextIdx < 0 || nextIdx >= experiences.length) return;
    const ids = experiences.map((x) => x.id);
    const [m] = ids.splice(idx, 1);
    ids.splice(nextIdx, 0, m);
    await adminApi.reorderExperiences(ids);
    await onSaved();
  };

  const moveEdu = async (idx: number, dir: -1 | 1) => {
    const nextIdx = idx + dir;
    if (nextIdx < 0 || nextIdx >= educations.length) return;
    const ids = educations.map((x) => x.id);
    const [m] = ids.splice(idx, 1);
    ids.splice(nextIdx, 0, m);
    await adminApi.reorderEducations(ids);
    await onSaved();
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setSaving(true);
    try {
      if (deleteTarget.kind === "exp") await adminApi.deleteExperience(deleteTarget.id);
      else await adminApi.deleteEducation(deleteTarget.id);
      setDeleteTarget(null);
      await onSaved();
      onToast("success", `Removed "${deleteTarget.label}".`);
    } catch (err) {
      onToast("error", err instanceof Error ? err.message : "Delete failed.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      {mode === "experience" && (
        <>
          <AdminCard
            title="Work Experience"
            subtitle="Unlimited entries synchronized with Resume, Safari, Terminal, and Spotlight"
            actions={
              <button type="button" onClick={startNewExp} className={primaryBtnClass}>
                <Plus className="w-3.5 h-3.5" />
                <span>Add Experience</span>
              </button>
            }
          >
            <div className="space-y-3">
              {experiences.map((exp, idx) => (
                <div
                  key={exp.id}
                  className="p-4 rounded-[14px] border border-[var(--os-separator)] bg-black/[0.02] dark:bg-white/[0.03] flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <Briefcase className="w-4 h-4 text-[var(--accent-primary)] shrink-0" />
                      <span className="text-[14px] font-bold">{exp.jobTitle}</span>
                      <span className="text-[13px] text-[var(--text-secondary)]">@ {exp.company}</span>
                      <StatusBadge tone={exp.visible ? "success" : "neutral"}>
                        {exp.visible ? "Visible" : "Hidden"}
                      </StatusBadge>
                    </div>
                    <div className="text-[12px] text-[var(--text-secondary)]">
                      {exp.period} · {exp.location} · {exp.employmentType}
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <button type="button" disabled={idx === 0} onClick={() => moveExp(idx, -1)} className={secondaryBtnClass} aria-label="Move up">
                      <ArrowUp className="w-3.5 h-3.5" />
                    </button>
                    <button type="button" disabled={idx === experiences.length - 1} onClick={() => moveExp(idx, 1)} className={secondaryBtnClass} aria-label="Move down">
                      <ArrowDown className="w-3.5 h-3.5" />
                    </button>
                    <button type="button" onClick={() => setEditingExp(exp)} className={secondaryBtnClass}>
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeleteTarget({ kind: "exp", id: exp.id, label: `${exp.jobTitle} @ ${exp.company}` })}
                      className={dangerBtnClass}
                      aria-label="Delete"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </AdminCard>

          {editingExp && (
            <form onSubmit={saveExp}>
              <AdminCard
                title={editingExp.id ? "Edit Work Experience" : "New Work Experience"}
                actions={
                  <button type="button" onClick={() => setEditingExp(null)} className={secondaryBtnClass}>
                    Cancel
                  </button>
                }
              >
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <FieldLabel label="Company Name" required>
                    <input
                      type="text"
                      required
                      value={editingExp.company || ""}
                      onChange={(e) => setEditingExp({ ...editingExp, company: e.target.value })}
                      className={inputClass}
                    />
                  </FieldLabel>
                  <FieldLabel label="Job Title" required>
                    <input
                      type="text"
                      required
                      value={editingExp.jobTitle || ""}
                      onChange={(e) => setEditingExp({ ...editingExp, jobTitle: e.target.value })}
                      className={inputClass}
                    />
                  </FieldLabel>
                  <FieldLabel label="Employment Type">
                    <select
                      value={editingExp.employmentType || "Full-time"}
                      onChange={(e) => setEditingExp({ ...editingExp, employmentType: e.target.value })}
                      className={inputClass}
                    >
                      <option>Full-time</option>
                      <option>Part-time</option>
                      <option>Contract</option>
                      <option>Freelance</option>
                      <option>Internship</option>
                    </select>
                  </FieldLabel>
                  <FieldLabel label="Location">
                    <input
                      type="text"
                      value={editingExp.location || ""}
                      onChange={(e) => setEditingExp({ ...editingExp, location: e.target.value })}
                      className={inputClass}
                    />
                  </FieldLabel>
                  <FieldLabel label="Start Date">
                    <input
                      type="text"
                      value={editingExp.startDate || ""}
                      onChange={(e) => setEditingExp({ ...editingExp, startDate: e.target.value })}
                      placeholder="e.g. Jan 2024"
                      className={inputClass}
                    />
                  </FieldLabel>
                  <FieldLabel label="End Date">
                    <input
                      type="text"
                      disabled={Boolean(editingExp.isCurrent)}
                      value={editingExp.isCurrent ? "Present" : editingExp.endDate || ""}
                      onChange={(e) => setEditingExp({ ...editingExp, endDate: e.target.value })}
                      placeholder="e.g. Dec 2025"
                      className={inputClass}
                    />
                  </FieldLabel>
                  <FieldLabel label="Company Website">
                    <input
                      type="url"
                      value={editingExp.companyWebsite || ""}
                      onChange={(e) => setEditingExp({ ...editingExp, companyWebsite: e.target.value })}
                      placeholder="https://..."
                      className={inputClass}
                    />
                  </FieldLabel>
                  <FieldLabel label="Company Logo URL">
                    <input
                      type="text"
                      value={editingExp.logoUrl || ""}
                      onChange={(e) => setEditingExp({ ...editingExp, logoUrl: e.target.value })}
                      className={inputClass}
                    />
                  </FieldLabel>
                </div>

                <div className="space-y-4 mt-4">
                  <ToggleSwitch
                    checked={Boolean(editingExp.isCurrent)}
                    onChange={(isCurrent) => setEditingExp({ ...editingExp, isCurrent })}
                    label="Currently Working Here"
                  />
                  <FieldLabel label="Description">
                    <textarea
                      rows={2}
                      value={editingExp.description || ""}
                      onChange={(e) => setEditingExp({ ...editingExp, description: e.target.value })}
                      className={inputClass}
                    />
                  </FieldLabel>
                  <StringListEditor
                    label="Responsibilities & Highlights"
                    items={editingExp.responsibilities || []}
                    onChange={(responsibilities) => setEditingExp({ ...editingExp, responsibilities })}
                    placeholder="Add achievement or responsibility..."
                  />
                  <StringListEditor
                    label="Technologies Used"
                    items={editingExp.technologies || []}
                    onChange={(technologies) => setEditingExp({ ...editingExp, technologies })}
                    placeholder="e.g. TypeScript"
                  />
                  <ToggleSwitch
                    checked={editingExp.visible !== false}
                    onChange={(visible) => setEditingExp({ ...editingExp, visible })}
                    label="Visible on Public Portfolio"
                  />
                </div>

                <div className="mt-5 flex justify-end">
                  <button type="submit" disabled={saving} className={primaryBtnClass}>
                    {saving ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Save className="w-3.5 h-3.5" />}
                    <span>Save Experience</span>
                  </button>
                </div>
              </AdminCard>
            </form>
          )}
        </>
      )}

      {mode === "education" && (
        <>
          <AdminCard
            title="Education & Certifications"
            subtitle="Academic degrees and specialized engineering tracks"
            actions={
              <button type="button" onClick={startNewEdu} className={primaryBtnClass}>
                <Plus className="w-3.5 h-3.5" />
                <span>Add Education</span>
              </button>
            }
          >
            <div className="space-y-3">
              {educations.map((edu, idx) => (
                <div
                  key={edu.id}
                  className="p-4 rounded-[14px] border border-[var(--os-separator)] bg-black/[0.02] dark:bg-white/[0.03] flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <GraduationCap className="w-4 h-4 text-[var(--accent-primary)] shrink-0" />
                      <span className="text-[14px] font-bold">{edu.degree}</span>
                      <StatusBadge tone={edu.visible ? "success" : "neutral"}>
                        {edu.visible ? "Visible" : "Hidden"}
                      </StatusBadge>
                    </div>
                    <div className="text-[12px] text-[var(--text-secondary)]">
                      {edu.institution} · {edu.period} {edu.grade ? `· ${edu.grade}` : ""}
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <button type="button" disabled={idx === 0} onClick={() => moveEdu(idx, -1)} className={secondaryBtnClass} aria-label="Move up">
                      <ArrowUp className="w-3.5 h-3.5" />
                    </button>
                    <button type="button" disabled={idx === educations.length - 1} onClick={() => moveEdu(idx, 1)} className={secondaryBtnClass} aria-label="Move down">
                      <ArrowDown className="w-3.5 h-3.5" />
                    </button>
                    <button type="button" onClick={() => setEditingEdu(edu)} className={secondaryBtnClass}>
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeleteTarget({ kind: "edu", id: edu.id, label: edu.degree })}
                      className={dangerBtnClass}
                      aria-label="Delete"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </AdminCard>

          {editingEdu && (
            <form onSubmit={saveEdu}>
              <AdminCard
                title={editingEdu.id ? "Edit Education" : "New Education"}
                actions={
                  <button type="button" onClick={() => setEditingEdu(null)} className={secondaryBtnClass}>
                    Cancel
                  </button>
                }
              >
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <FieldLabel label="Institution" required>
                    <input
                      type="text"
                      required
                      value={editingEdu.institution || ""}
                      onChange={(e) => setEditingEdu({ ...editingEdu, institution: e.target.value })}
                      className={inputClass}
                    />
                  </FieldLabel>
                  <FieldLabel label="Degree / Program" required>
                    <input
                      type="text"
                      required
                      value={editingEdu.degree || ""}
                      onChange={(e) => setEditingEdu({ ...editingEdu, degree: e.target.value })}
                      className={inputClass}
                    />
                  </FieldLabel>
                  <FieldLabel label="Field of Study / Focus">
                    <input
                      type="text"
                      value={editingEdu.fieldOfStudy || ""}
                      onChange={(e) => setEditingEdu({ ...editingEdu, fieldOfStudy: e.target.value })}
                      className={inputClass}
                    />
                  </FieldLabel>
                  <FieldLabel label="Grade / CGPA">
                    <input
                      type="text"
                      value={editingEdu.grade || ""}
                      onChange={(e) => setEditingEdu({ ...editingEdu, grade: e.target.value })}
                      className={inputClass}
                    />
                  </FieldLabel>
                  <FieldLabel label="Start Year">
                    <input
                      type="text"
                      value={editingEdu.startYear || ""}
                      onChange={(e) => setEditingEdu({ ...editingEdu, startYear: e.target.value })}
                      className={inputClass}
                    />
                  </FieldLabel>
                  <FieldLabel label="End Year">
                    <input
                      type="text"
                      value={editingEdu.endYear || ""}
                      onChange={(e) => setEditingEdu({ ...editingEdu, endYear: e.target.value })}
                      className={inputClass}
                    />
                  </FieldLabel>
                </div>
                <div className="mt-4 space-y-4">
                  <FieldLabel label="Location / Description">
                    <textarea
                      rows={2}
                      value={editingEdu.description || ""}
                      onChange={(e) => setEditingEdu({ ...editingEdu, description: e.target.value })}
                      className={inputClass}
                    />
                  </FieldLabel>
                  <ToggleSwitch
                    checked={editingEdu.visible !== false}
                    onChange={(visible) => setEditingEdu({ ...editingEdu, visible })}
                    label="Visible on Public Portfolio"
                  />
                </div>
                <div className="mt-5 flex justify-end">
                  <button type="submit" disabled={saving} className={primaryBtnClass}>
                    {saving ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Save className="w-3.5 h-3.5" />}
                    <span>Save Education</span>
                  </button>
                </div>
              </AdminCard>
            </form>
          )}
        </>
      )}

      <ConfirmModal
        open={Boolean(deleteTarget)}
        title="Delete Entry"
        description={`Are you sure you want to delete "${deleteTarget?.label}"?`}
        confirmLabel="Delete"
        danger
        loading={saving}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={handleConfirmDelete}
      />
    </div>
  );
}
