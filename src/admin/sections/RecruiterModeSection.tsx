import React, { useEffect, useState } from "react";
import {
  ArrowDown,
  ArrowUp,
  BarChart3,
  Briefcase,
  Check,
  ExternalLink,
  Eye,
  FileText,
  Globe,
  Image as ImageIcon,
  Inbox,
  Layers,
  Loader2,
  Mail,
  Palette,
  Plus,
  Save,
  Sparkles,
  Trash2,
  Trophy,
} from "lucide-react";
import { normalizeRecruiterModeConfig } from "../../constants/recruiterDefaults.js";
import { adminApi, createPreviewToken } from "../../services/cmsClient";
import type {
  CmsPortfolioPayload,
  ContactSubmission,
  RecruiterAchievementItem,
  RecruiterAvailabilityCode,
  RecruiterModeConfig,
  ResumeVersion,
} from "../../types/cms";
import {
  AdminCard,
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

type SubTab =
  | "general"
  | "sections"
  | "featured"
  | "resume"
  | "contact"
  | "appearance"
  | "seo"
  | "analytics";

export default function RecruiterModeSection({
  draft,
  resumes,
  onNavigate,
  onSaved,
  onToast,
}: {
  draft: CmsPortfolioPayload;
  resumes: ResumeVersion[];
  onNavigate: (section: string) => void;
  onSaved: () => Promise<void>;
  onToast: (type: "success" | "error" | "info", msg: string) => void;
}) {
  const [form, setForm] = useState<RecruiterModeConfig>(() =>
    normalizeRecruiterModeConfig(draft.recruiterMode, {
      profile: draft.profile,
      aboutMeta: draft.about?.meta,
      projects: draft.projects,
    }) as RecruiterModeConfig
  );
  const [activeTab, setActiveTab] = useState<SubTab>("general");
  const [dirty, setDirty] = useState(false);
  const [saving, setSaving] = useState(false);
  const [pickerTarget, setPickerTarget] = useState<"profileImage" | "ogImage" | null>(null);

  const [submissions, setSubmissions] = useState<ContactSubmission[]>([]);
  const [loadingSubs, setLoadingSubs] = useState(false);
  const [analytics, setAnalytics] = useState<{
    counts: Record<string, number>;
    recent: Array<{ id: string; eventName: string; metadata: Record<string, string>; createdAt: string }>;
  } | null>(null);
  const [loadingAnalytics, setLoadingAnalytics] = useState(false);

  useEffect(() => {
    setForm(
      normalizeRecruiterModeConfig(draft.recruiterMode, {
        profile: draft.profile,
        aboutMeta: draft.about?.meta,
        projects: draft.projects,
      }) as RecruiterModeConfig
    );
    setDirty(false);
  }, [draft.recruiterMode, draft.profile, draft.about?.meta, draft.projects]);

  useEffect(() => {
    if (activeTab === "contact") {
      setLoadingSubs(true);
      adminApi
        .fetchContactSubmissions(100)
        .then((res) => setSubmissions(res.submissions || []))
        .catch(() => {})
        .finally(() => setLoadingSubs(false));
    } else if (activeTab === "analytics") {
      setLoadingAnalytics(true);
      adminApi
        .fetchAnalyticsSummary()
        .then((res) => setAnalytics(res))
        .catch(() => {})
        .finally(() => setLoadingAnalytics(false));
    }
  }, [activeTab]);

  const patch = (updates: Partial<RecruiterModeConfig>) => {
    setForm((prev) => ({ ...prev, ...updates }));
    setDirty(true);
  };

  const handleSave = async (e?: React.FormEvent) => {
    e?.preventDefault();
    setSaving(true);
    try {
      await adminApi.saveRecruiterMode(form);
      setDirty(false);
      await onSaved();
      onToast("success", "Recruiter Mode settings saved to draft. Click Publish Changes to go live.");
    } catch (err) {
      onToast("error", err instanceof Error ? err.message : "Failed to save Recruiter Mode.");
    } finally {
      setSaving(false);
    }
  };

  const handlePreviewRecruiter = async () => {
    try {
      const res = await createPreviewToken();
      window.open(
        `/recruiter?preview=cms&token=${encodeURIComponent(res.token)}`,
        "_blank",
        "noopener,noreferrer"
      );
      onToast("info", "Opened Recruiter Mode in Draft Preview.");
    } catch (err) {
      onToast("error", err instanceof Error ? err.message : "Failed to create preview token.");
    }
  };

  const moveSection = (idx: number, dir: -1 | 1) => {
    const nextIdx = idx + dir;
    if (nextIdx < 0 || nextIdx >= form.sections.length) return;
    const copy = [...form.sections];
    const [moved] = copy.splice(idx, 1);
    copy.splice(nextIdx, 0, moved);
    patch({ sections: copy.map((s, i) => ({ ...s, order: i })) });
  };

  const toggleFeaturedProject = (projId: string) => {
    const exists = form.featuredProjectIds.includes(projId);
    const next = exists
      ? form.featuredProjectIds.filter((id) => id !== projId)
      : [...form.featuredProjectIds, projId];
    patch({ featuredProjectIds: next });
  };

  const moveFeaturedProject = (projId: string, dir: -1 | 1) => {
    const current = [...form.featuredProjectIds];
    const idx = current.indexOf(projId);
    if (idx === -1) return;
    const nextIdx = idx + dir;
    if (nextIdx < 0 || nextIdx >= current.length) return;
    const [moved] = current.splice(idx, 1);
    current.splice(nextIdx, 0, moved);
    patch({ featuredProjectIds: current });
  };

  const toggleFeaturedSkill = (skillId: string) => {
    const exists = form.featuredSkillIds.includes(skillId);
    patch({
      featuredSkillIds: exists
        ? form.featuredSkillIds.filter((id) => id !== skillId)
        : [...form.featuredSkillIds, skillId],
    });
  };

  const toggleExperienceVisibility = (expId: string) => {
    const hidden = form.hiddenExperienceIds.includes(expId);
    patch({
      hiddenExperienceIds: hidden
        ? form.hiddenExperienceIds.filter((id) => id !== expId)
        : [...form.hiddenExperienceIds, expId],
    });
  };

  const addAchievement = () => {
    const item: RecruiterAchievementItem = {
      id: `ach-${Date.now().toString(36)}`,
      title: "",
      metric: "",
      description: "",
      supportingExplanation: "",
      relatedProject: "",
      evidenceUrl: "",
      category: "Engineering",
      visible: true,
    };
    patch({ achievements: [...form.achievements, item] });
  };

  const updateAchievement = (idx: number, updates: Partial<RecruiterAchievementItem>) => {
    const copy = [...form.achievements];
    copy[idx] = { ...copy[idx], ...updates };
    patch({ achievements: copy });
  };

  const removeAchievement = (idx: number) => {
    patch({ achievements: form.achievements.filter((_, i) => i !== idx) });
  };

  const activeResume = resumes.find((r) => r.isActive) || draft.activeResume;

  const tabs: Array<{ id: SubTab; label: string; icon: React.ComponentType<{ className?: string }> }> = [
    { id: "general", label: "General", icon: Briefcase },
    { id: "sections", label: "Sections", icon: Layers },
    { id: "featured", label: "Featured & Highlights", icon: Sparkles },
    { id: "resume", label: "Resume & PDF", icon: FileText },
    { id: "contact", label: "Contact & Inbox", icon: Mail },
    { id: "appearance", label: "Appearance", icon: Palette },
    { id: "seo", label: "SEO", icon: Globe },
    { id: "analytics", label: "Analytics", icon: BarChart3 },
  ];

  return (
    <form onSubmit={handleSave} className="space-y-6">
      {/* Sticky Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3 sticky top-0 z-10 py-2 bg-[var(--surface-secondary)]/90 backdrop-blur-md border-b border-[var(--os-separator)] -mx-2 px-2">
        <div className="flex items-center gap-2">
          <h2 className="text-[16px] font-bold">Recruiter Mode (/recruiter)</h2>
          <StatusBadge tone={form.enabled ? "success" : "warning"}>
            {form.enabled ? "Enabled" : "Disabled"}
          </StatusBadge>
          {dirty && (
            <span className="text-[11.5px] font-semibold px-2 py-0.5 rounded-full bg-amber-500/15 text-amber-600 dark:text-amber-300">
              Unsaved Changes
            </span>
          )}
        </div>
        <div className="flex items-center gap-2">
          <button type="button" onClick={handlePreviewRecruiter} className={secondaryBtnClass}>
            <Eye className="w-3.5 h-3.5" />
            <span>Preview /recruiter</span>
          </button>
          <button type="submit" disabled={saving} className={primaryBtnClass}>
            {saving ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Save className="w-3.5 h-3.5" />}
            <span>Save Draft</span>
          </button>
        </div>
      </div>

      {/* Sub-navigation Tabs */}
      <div className="flex flex-wrap gap-1.5">
        {tabs.map((t) => {
          const Icon = t.icon;
          const active = activeTab === t.id;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setActiveTab(t.id)}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[10px] text-[12.5px] font-medium transition-colors cursor-pointer ${
                active
                  ? "bg-[var(--accent-primary)] text-white"
                  : "bg-black/[0.04] dark:bg-white/[0.06] hover:bg-black/[0.08] dark:hover:bg-white/[0.1]"
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              <span>{t.label}</span>
            </button>
          );
        })}
      </div>

      {/* 1. General */}
      {activeTab === "general" && (
        <div className="space-y-5">
          <AdminCard title="General & Availability Settings" subtitle="Controls Recruiter Mode identity, availability badge, and overview details">
            <div className="divide-y divide-[var(--os-separator)] mb-4">
              <ToggleSwitch
                checked={form.enabled}
                onChange={(enabled) => patch({ enabled })}
                label="Enable Recruiter Mode"
                description="Allows visitors to access /recruiter and open Recruiter Mode from Menu Bar, Spotlight, and shortcuts."
              />
              <ToggleSwitch
                checked={form.showLocation}
                onChange={(showLocation) => patch({ showLocation })}
                label="Show Location Publicly"
                description={`Displays "${draft.profile.location}" in the Recruiter Hero.`}
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <FieldLabel label="Page Title">
                <input
                  type="text"
                  value={form.pageTitle}
                  onChange={(e) => patch({ pageTitle: e.target.value })}
                  className={inputClass}
                />
              </FieldLabel>

              <FieldLabel label="Professional Headline">
                <input
                  type="text"
                  value={form.headline}
                  onChange={(e) => patch({ headline: e.target.value })}
                  className={inputClass}
                />
              </FieldLabel>

              <FieldLabel label="Availability Status">
                <select
                  value={form.availabilityStatus}
                  onChange={(e) =>
                    patch({ availabilityStatus: e.target.value as RecruiterAvailabilityCode })
                  }
                  className={inputClass}
                >
                  <option value="open-to-opportunities">Open to Opportunities</option>
                  <option value="available-freelance">Available for Freelance</option>
                  <option value="currently-employed">Currently Employed</option>
                  <option value="not-actively-looking">Not Actively Looking</option>
                </select>
              </FieldLabel>

              <FieldLabel label="Availability Label" hint="Shown inside the hero status badge">
                <input
                  type="text"
                  value={form.availabilityLabel}
                  onChange={(e) => patch({ availabilityLabel: e.target.value })}
                  placeholder="Open to Opportunities"
                  className={inputClass}
                />
              </FieldLabel>

              <FieldLabel label="Primary Engineering Focus">
                <input
                  type="text"
                  value={form.primaryFocus}
                  onChange={(e) => patch({ primaryFocus: e.target.value })}
                  className={inputClass}
                />
              </FieldLabel>

              <FieldLabel label="Years of Experience (optional)" hint="Leave blank if you prefer not to show a figure">
                <input
                  type="text"
                  value={form.yearsOfExperience}
                  onChange={(e) => patch({ yearsOfExperience: e.target.value })}
                  placeholder="e.g. 2+ years"
                  className={inputClass}
                />
              </FieldLabel>

              <FieldLabel label="Recruiter Hero Profile Image">
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={form.profileImage}
                    onChange={(e) => patch({ profileImage: e.target.value })}
                    className={inputClass}
                  />
                  <button
                    type="button"
                    onClick={() => setPickerTarget("profileImage")}
                    className={secondaryBtnClass}
                  >
                    <ImageIcon className="w-3.5 h-3.5" />
                  </button>
                </div>
              </FieldLabel>
            </div>

            <div className="mt-4">
              <FieldLabel label="Professional Summary">
                <textarea
                  rows={3}
                  value={form.summary}
                  onChange={(e) => patch({ summary: e.target.value })}
                  className={inputClass}
                />
              </FieldLabel>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-4">
              <StringListEditor
                label="Preferred Employment Types"
                items={form.preferredEmploymentTypes}
                onChange={(preferredEmploymentTypes) => patch({ preferredEmploymentTypes })}
                placeholder="Full-time, Contract, Remote..."
              />
              <StringListEditor
                label="Areas of Specialization"
                items={form.specializations}
                onChange={(specializations) => patch({ specializations })}
                placeholder="Add specialization..."
              />
              <StringListEditor
                label="Industries / Product Categories"
                items={form.industries}
                onChange={(industries) => patch({ industries })}
                placeholder="Add industry..."
              />
              <StringListEditor
                label="Career Interests"
                items={form.careerInterests}
                onChange={(careerInterests) => patch({ careerInterests })}
                placeholder="Add interest..."
              />
            </div>
          </AdminCard>
        </div>
      )}

      {/* 2. Section Management */}
      {activeTab === "sections" && (
        <AdminCard
          title="Section Order, Visibility & Headings"
          subtitle="Enable, disable, reorder, and customize headings for every section on /recruiter"
        >
          <div className="space-y-3">
            {form.sections.map((sec, idx) => (
              <div
                key={sec.id}
                className="p-4 rounded-[14px] border border-[var(--os-separator)] bg-black/[0.02] dark:bg-white/[0.03] space-y-3"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    <span className="text-[11px] font-bold uppercase px-2 py-0.5 rounded bg-black/8 dark:bg-white/10">
                      #{idx + 1} · {sec.id}
                    </span>
                    <label className="inline-flex items-center gap-2 text-[13px] font-semibold cursor-pointer">
                      <input
                        type="checkbox"
                        checked={sec.enabled}
                        onChange={(e) => {
                          const copy = [...form.sections];
                          copy[idx] = { ...copy[idx], enabled: e.target.checked };
                          patch({ sections: copy });
                        }}
                      />
                      <span>Visible</span>
                    </label>
                  </div>

                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      disabled={idx === 0}
                      onClick={() => moveSection(idx, -1)}
                      className={secondaryBtnClass}
                      aria-label={`Move ${sec.label} up`}
                    >
                      <ArrowUp className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      disabled={idx === form.sections.length - 1}
                      onClick={() => moveSection(idx, 1)}
                      className={secondaryBtnClass}
                      aria-label={`Move ${sec.label} down`}
                    >
                      <ArrowDown className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                  <FieldLabel label="Nav Label">
                    <input
                      type="text"
                      value={sec.label}
                      onChange={(e) => {
                        const copy = [...form.sections];
                        copy[idx] = { ...copy[idx], label: e.target.value };
                        patch({ sections: copy });
                      }}
                      className={inputClass}
                    />
                  </FieldLabel>
                  <FieldLabel label="Section Heading">
                    <input
                      type="text"
                      value={sec.heading}
                      onChange={(e) => {
                        const copy = [...form.sections];
                        copy[idx] = { ...copy[idx], heading: e.target.value };
                        patch({ sections: copy });
                      }}
                      className={inputClass}
                    />
                  </FieldLabel>
                  <FieldLabel label="Section Description">
                    <input
                      type="text"
                      value={sec.description}
                      onChange={(e) => {
                        const copy = [...form.sections];
                        copy[idx] = { ...copy[idx], description: e.target.value };
                        patch({ sections: copy });
                      }}
                      className={inputClass}
                    />
                  </FieldLabel>
                </div>
              </div>
            ))}
          </div>
        </AdminCard>
      )}

      {/* 3. Featured Content & Achievements */}
      {activeTab === "featured" && (
        <div className="space-y-5">
          <AdminCard
            title="Featured Projects & Order"
            subtitle="Projects with 'Show in Recruiter Mode' appear on /recruiter in this order"
            actions={
              <button type="button" onClick={() => onNavigate("projects")} className={secondaryBtnClass}>
                Open Projects CMS
              </button>
            }
          >
            <div className="space-y-2">
              {draft.projects.map((proj) => {
                const featuredIdx = form.featuredProjectIds.indexOf(proj.id);
                const isOrdered = featuredIdx !== -1;
                return (
                  <div
                    key={proj.id}
                    className="p-3 rounded-[12px] border border-[var(--os-separator)] flex flex-wrap items-center justify-between gap-2"
                  >
                    <div className="flex items-center gap-2.5">
                      <input
                        type="checkbox"
                        checked={isOrdered}
                        onChange={() => toggleFeaturedProject(proj.id)}
                      />
                      <span className="font-semibold text-[13.5px]">{proj.name}</span>
                      <StatusBadge tone={proj.showInRecruiter !== false ? "success" : "warning"}>
                        {proj.showInRecruiter !== false ? "Recruiter Visible" : "Hidden in Project CMS"}
                      </StatusBadge>
                    </div>

                    {isOrdered && (
                      <div className="flex items-center gap-1.5">
                        <span className="text-[11.5px] text-[var(--text-tertiary)] mr-1">
                          Order #{featuredIdx + 1}
                        </span>
                        <button
                          type="button"
                          disabled={featuredIdx === 0}
                          onClick={() => moveFeaturedProject(proj.id, -1)}
                          className={secondaryBtnClass}
                        >
                          <ArrowUp className="w-3 h-3" />
                        </button>
                        <button
                          type="button"
                          disabled={featuredIdx === form.featuredProjectIds.length - 1}
                          onClick={() => moveFeaturedProject(proj.id, 1)}
                          className={secondaryBtnClass}
                        >
                          <ArrowDown className="w-3 h-3" />
                        </button>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </AdminCard>

          <AdminCard
            title="Experience Visibility"
            subtitle="Choose which CMS work experience entries appear in Recruiter Mode"
          >
            <div className="space-y-2">
              {draft.experiences.map((exp) => {
                const visibleInRec = !form.hiddenExperienceIds.includes(exp.id);
                return (
                  <label
                    key={exp.id}
                    className="p-3 rounded-[12px] border border-[var(--os-separator)] flex items-center justify-between gap-3 cursor-pointer"
                  >
                    <div>
                      <div className="text-[13.5px] font-semibold">
                        {exp.jobTitle || exp.role} — {exp.company}
                      </div>
                      <div className="text-[11.5px] text-[var(--text-tertiary)]">
                        {exp.period || exp.startDate}
                      </div>
                    </div>
                    <input
                      type="checkbox"
                      checked={visibleInRec}
                      onChange={() => toggleExperienceVisibility(exp.id)}
                    />
                  </label>
                );
              })}
            </div>
          </AdminCard>

          <AdminCard
            title="Featured Skills"
            subtitle="Highlight key technologies first inside each skill category"
          >
            <div className="flex flex-wrap gap-2">
              {draft.skills.map((sk) => {
                const selected = form.featuredSkillIds.includes(sk.id);
                return (
                  <button
                    key={sk.id}
                    type="button"
                    onClick={() => toggleFeaturedSkill(sk.id)}
                    className={`px-3 py-1 rounded-full text-[12px] font-medium border transition-colors cursor-pointer ${
                      selected
                        ? "bg-[var(--accent-primary)] text-white border-transparent"
                        : "border-[var(--os-separator)] hover:border-[var(--accent-primary)]"
                    }`}
                  >
                    {selected ? "★ " : ""}
                    {sk.name}
                  </button>
                );
              })}
            </div>
          </AdminCard>

          <AdminCard
            title="Engineering Highlights (Verified Achievements)"
            subtitle="Only verifiable achievements and metrics should be added here"
            actions={
              <button type="button" onClick={addAchievement} className={primaryBtnClass}>
                <Plus className="w-3.5 h-3.5" />
                <span>Add Highlight</span>
              </button>
            }
          >
            <div className="space-y-4">
              {form.achievements.map((ach, idx) => (
                <div
                  key={ach.id}
                  className="p-4 rounded-[14px] border border-[var(--os-separator)] space-y-3"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <Trophy className="w-4 h-4 text-amber-500" />
                      <label className="inline-flex items-center gap-2 text-[12.5px] font-semibold cursor-pointer">
                        <input
                          type="checkbox"
                          checked={ach.visible !== false}
                          onChange={(e) => updateAchievement(idx, { visible: e.target.checked })}
                        />
                        <span>Visible</span>
                      </label>
                    </div>
                    <button
                      type="button"
                      onClick={() => removeAchievement(idx)}
                      className={dangerBtnClass}
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                    <FieldLabel label="Title" required>
                      <input
                        type="text"
                        value={ach.title}
                        onChange={(e) => updateAchievement(idx, { title: e.target.value })}
                        className={inputClass}
                      />
                    </FieldLabel>
                    <FieldLabel label="Verified Metric">
                      <input
                        type="text"
                        value={ach.metric}
                        onChange={(e) => updateAchievement(idx, { metric: e.target.value })}
                        placeholder="e.g. Rank 805 / 29,608"
                        className={inputClass}
                      />
                    </FieldLabel>
                    <FieldLabel label="Category">
                      <input
                        type="text"
                        value={ach.category}
                        onChange={(e) => updateAchievement(idx, { category: e.target.value })}
                        className={inputClass}
                      />
                    </FieldLabel>
                    <FieldLabel label="Description">
                      <input
                        type="text"
                        value={ach.description}
                        onChange={(e) => updateAchievement(idx, { description: e.target.value })}
                        className={inputClass}
                      />
                    </FieldLabel>
                    <FieldLabel label="Related Project">
                      <input
                        type="text"
                        value={ach.relatedProject}
                        onChange={(e) => updateAchievement(idx, { relatedProject: e.target.value })}
                        className={inputClass}
                      />
                    </FieldLabel>
                    <FieldLabel label="Evidence / Verification URL">
                      <input
                        type="url"
                        value={ach.evidenceUrl}
                        onChange={(e) => updateAchievement(idx, { evidenceUrl: e.target.value })}
                        placeholder="https://..."
                        className={inputClass}
                      />
                    </FieldLabel>
                  </div>
                </div>
              ))}
            </div>
          </AdminCard>
        </div>
      )}

      {/* 4. Resume */}
      {activeTab === "resume" && (
        <AdminCard
          title="Resume & Generated Profile Integration"
          subtitle="Recruiter Mode automatically serves the active published resume from the Resume Manager"
          actions={
            <button type="button" onClick={() => onNavigate("resume")} className={primaryBtnClass}>
              Manage & Upload Resume
            </button>
          }
        >
          {activeResume ? (
            <div className="p-4 rounded-[14px] border border-[var(--os-separator)] flex flex-wrap items-center justify-between gap-4">
              <div>
                <div className="flex items-center gap-2">
                  <span className="text-[15px] font-bold">{activeResume.displayName}</span>
                  <StatusBadge tone="success">Active · {activeResume.versionLabel}</StatusBadge>
                </div>
                <p className="text-[12.5px] text-[var(--text-secondary)] mt-1">
                  Public URL: <code>/api/public/resume/file</code> · Visitors only see published active versions.
                </p>
              </div>
              <div className="flex items-center gap-2">
                <a
                  href="/api/public/resume/file"
                  target="_blank"
                  rel="noopener noreferrer"
                  className={secondaryBtnClass}
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                  <span>Preview Active PDF</span>
                </a>
                <a
                  href="/api/public/recruiter/profile.pdf"
                  target="_blank"
                  rel="noopener noreferrer"
                  className={secondaryBtnClass}
                >
                  <FileText className="w-3.5 h-3.5" />
                  <span>Preview Generated Profile PDF</span>
                </a>
              </div>
            </div>
          ) : (
            <p className="text-[13px] text-[var(--text-secondary)]">
              No active resume uploaded yet. Click "Manage & Upload Resume" to upload and activate a PDF.
            </p>
          )}
        </AdminCard>
      )}

      {/* 5. Contact & Visitor Submissions */}
      {activeTab === "contact" && (
        <div className="space-y-5">
          <AdminCard
            title="Contact Section & Form Settings"
            subtitle="Public email and social links are synchronized with Admin → Contact & Social"
            actions={
              <button type="button" onClick={() => onNavigate("contact")} className={secondaryBtnClass}>
                Edit Email & Socials
              </button>
            }
          >
            <div className="divide-y divide-[var(--os-separator)] mb-4">
              <ToggleSwitch
                checked={form.showContactForm}
                onChange={(showContactForm) => patch({ showContactForm })}
                label="Enable Visitor Contact Form"
                description="Allows recruiters to submit inquiries directly to your CMS inbox."
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <FieldLabel label="Contact Section Heading">
                <input
                  type="text"
                  value={form.contactSectionHeading}
                  onChange={(e) => patch({ contactSectionHeading: e.target.value })}
                  className={inputClass}
                />
              </FieldLabel>
              <FieldLabel label="Preferred Contact Method">
                <input
                  type="text"
                  value={form.preferredContactMethod}
                  onChange={(e) => patch({ preferredContactMethod: e.target.value })}
                  className={inputClass}
                />
              </FieldLabel>
            </div>
            <div className="mt-4">
              <FieldLabel label="Contact Section Subheading">
                <textarea
                  rows={2}
                  value={form.contactSectionSubheading}
                  onChange={(e) => patch({ contactSectionSubheading: e.target.value })}
                  className={inputClass}
                />
              </FieldLabel>
            </div>
          </AdminCard>

          <AdminCard
            title="Recruiter Contact Submissions"
            subtitle="Messages submitted through the Recruiter Mode inquiry form"
          >
            {loadingSubs ? (
              <div className="py-6 flex items-center gap-2 text-[13px] opacity-70">
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>Loading submissions...</span>
              </div>
            ) : submissions.length === 0 ? (
              <div className="py-6 text-center text-[13px] text-[var(--text-secondary)] flex flex-col items-center gap-2">
                <Inbox className="w-5 h-5 opacity-50" />
                <span>No inquiry submissions yet.</span>
              </div>
            ) : (
              <div className="space-y-3">
                {submissions.map((sub) => (
                  <div
                    key={sub.id}
                    className="p-4 rounded-[14px] border border-[var(--os-separator)] space-y-2"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-bold text-[14px]">{sub.name}</span>
                        {sub.company && (
                          <span className="text-[12.5px] text-[var(--text-secondary)]">
                            · {sub.company}
                          </span>
                        )}
                        <StatusBadge tone={sub.status === "new" ? "info" : "success"}>
                          {sub.opportunityType}
                        </StatusBadge>
                      </div>
                      <div className="flex items-center gap-1.5">
                        {sub.status === "new" && (
                          <button
                            type="button"
                            onClick={async () => {
                              await adminApi.updateContactSubmissionStatus(sub.id, "reviewed");
                              setSubmissions((prev) =>
                                prev.map((s) => (s.id === sub.id ? { ...s, status: "reviewed" } : s))
                              );
                            }}
                            className={secondaryBtnClass}
                          >
                            <Check className="w-3.5 h-3.5" />
                            <span>Mark Reviewed</span>
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={async () => {
                            await adminApi.deleteContactSubmission(sub.id);
                            setSubmissions((prev) => prev.filter((s) => s.id !== sub.id));
                          }}
                          className={dangerBtnClass}
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                    <div className="text-[12.5px] text-[var(--accent-primary)]">{sub.email}</div>
                    <p className="text-[13px] whitespace-pre-wrap text-[var(--text-secondary)]">
                      {sub.message}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </AdminCard>
        </div>
      )}

      {/* 6. Appearance */}
      {activeTab === "appearance" && (
        <AdminCard
          title="Recruiter Mode Appearance & Layout"
          subtitle="Configure default theme, accent color, hero composition, and section density"
        >
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <FieldLabel label="Default Appearance">
              <select
                value={form.defaultTheme}
                onChange={(e) =>
                  patch({ defaultTheme: e.target.value as RecruiterModeConfig["defaultTheme"] })
                }
                className={inputClass}
              >
                <option value="auto">Follow System / Desktop Appearance</option>
                <option value="light">Light Appearance</option>
                <option value="dark">Dark Appearance</option>
              </select>
            </FieldLabel>

            <FieldLabel label="Accent Color">
              <select
                value={form.accentColor}
                onChange={(e) => patch({ accentColor: e.target.value })}
                className={inputClass}
              >
                <option value="blue">macOS Blue</option>
                <option value="indigo">Tahoe Indigo</option>
                <option value="emerald">Emerald Green</option>
                <option value="slate">Executive Slate</option>
              </select>
            </FieldLabel>

            <FieldLabel label="Hero Profile Presentation">
              <select
                value={form.profilePresentation}
                onChange={(e) =>
                  patch({
                    profilePresentation: e.target.value as RecruiterModeConfig["profilePresentation"],
                  })
                }
                className={inputClass}
              >
                <option value="elevated-card">Elevated Liquid Glass Card</option>
                <option value="editorial-split">Editorial Split Layout</option>
                <option value="compact-header">Compact Executive Header</option>
              </select>
            </FieldLabel>

            <FieldLabel label="Section Layout Spacing">
              <select
                value={form.sectionLayout}
                onChange={(e) =>
                  patch({
                    sectionLayout: e.target.value as RecruiterModeConfig["sectionLayout"],
                  })
                }
                className={inputClass}
              >
                <option value="spacious">Spacious (Recommended)</option>
                <option value="compact">Compact</option>
              </select>
            </FieldLabel>
          </div>
        </AdminCard>
      )}

      {/* 7. SEO */}
      {activeTab === "seo" && (
        <AdminCard
          title="Recruiter Route SEO (/recruiter)"
          subtitle="Metadata applied when visitors open /recruiter directly"
        >
          <div className="space-y-4">
            <FieldLabel label="Recruiter SEO Page Title">
              <input
                type="text"
                value={form.seo.pageTitle}
                onChange={(e) =>
                  patch({ seo: { ...form.seo, pageTitle: e.target.value } })
                }
                className={inputClass}
              />
            </FieldLabel>
            <FieldLabel label="Meta Description">
              <textarea
                rows={3}
                value={form.seo.metaDescription}
                onChange={(e) =>
                  patch({ seo: { ...form.seo, metaDescription: e.target.value } })
                }
                className={inputClass}
              />
            </FieldLabel>
            <FieldLabel label="Open Graph Share Image">
              <div className="flex gap-2">
                <input
                  type="text"
                  value={form.seo.ogImage}
                  onChange={(e) =>
                    patch({ seo: { ...form.seo, ogImage: e.target.value } })
                  }
                  className={inputClass}
                />
                <button
                  type="button"
                  onClick={() => setPickerTarget("ogImage")}
                  className={secondaryBtnClass}
                >
                  <ImageIcon className="w-3.5 h-3.5" />
                </button>
              </div>
            </FieldLabel>
          </div>
        </AdminCard>
      )}

      {/* 8. Anonymous Analytics */}
      {activeTab === "analytics" && (
        <AdminCard
          title="Anonymous Recruiter Mode Analytics"
          subtitle="Privacy-first event counters (no visitor PII, IPs, or fingerprinting stored)"
        >
          {loadingAnalytics ? (
            <div className="py-6 flex items-center gap-2 text-[13px] opacity-70">
              <Loader2 className="w-4 h-4 animate-spin" />
              <span>Loading anonymous event counts...</span>
            </div>
          ) : !analytics || Object.keys(analytics.counts || {}).length === 0 ? (
            <p className="text-[13px] text-[var(--text-secondary)]">
              No Recruiter Mode engagement events recorded yet.
            </p>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
              {Object.entries(analytics.counts).map(([event, count]) => (
                <div
                  key={event}
                  className="p-3.5 rounded-[12px] border border-[var(--os-separator)] bg-black/[0.02] dark:bg-white/[0.03]"
                >
                  <div className="text-[11px] font-medium text-[var(--text-secondary)]">
                    {event.replace(/_/g, " ")}
                  </div>
                  <div className="text-[20px] font-bold mt-1">{count}</div>
                </div>
              ))}
            </div>
          )}
        </AdminCard>
      )}

      <MediaPickerModal
        open={Boolean(pickerTarget)}
        category="profile"
        onClose={() => setPickerTarget(null)}
        onSelect={(url) => {
          if (pickerTarget === "profileImage") {
            patch({ profileImage: url });
          } else if (pickerTarget === "ogImage") {
            patch({ seo: { ...form.seo, ogImage: url } });
          }
        }}
      />
    </form>
  );
}
