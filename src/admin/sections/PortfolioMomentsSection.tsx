import { useEffect, useMemo, useState } from "react";
import {
  ArrowDown,
  ArrowUp,
  BarChart3,
  Bell,
  Copy,
  Edit3,
  Eye,
  Image as ImageIcon,
  Loader2,
  Plus,
  RefreshCw,
  Save,
  Sliders,
  Sparkles,
  Trash2,
} from "lucide-react";
import {
  MOMENT_AUDIENCES,
  MOMENT_CATEGORIES,
  MOMENT_TEMPLATES,
  MOMENT_TRIGGERS,
  normalizePortfolioMoment,
  normalizePortfolioMomentsConfig,
} from "../../constants/portfolioMomentsDefaults.js";
import PortfolioMomentCard from "../../applications/moments/components/PortfolioMomentCard";
import { adminApi } from "../../services/cmsClient";
import type {
  CmsPortfolioPayload,
  MomentAction,
  PortfolioMomentItem,
  PortfolioMomentsAnalyticsSummary,
  PortfolioMomentsConfig,
} from "../../types/cms";
import {
  AdminCard,
  ConfirmModal,
  FieldLabel,
  StatusBadge,
  ToggleSwitch,
  inputClass,
  primaryBtnClass,
  secondaryBtnClass,
} from "../components/AdminPrimitives";
import MediaPickerModal from "../components/MediaPickerModal";

type MomentsTab = "library" | "scheduling" | "analytics";

const ICON_OPTIONS = [
  { value: "sparkles", label: "Sparkles (Portfolio)" },
  { value: "profile", label: "Sourav Profile Photo" },
  { value: "finder", label: "Finder" },
  { value: "terminal", label: "Terminal" },
  { value: "safari", label: "Safari" },
  { value: "resume", label: "Resume PDF" },
  { value: "contact", label: "Contacts" },
  { value: "spotlight", label: "Spotlight" },
  { value: "recruiter", label: "Recruiter Mode" },
  { value: "shortcut", label: "Keyboard Shortcut" },
  { value: "jikeleza", label: "Jikeleza App Icon" },
  { value: "swairaj", label: "Ek Pehal App Icon" },
  { value: "faceonn", label: "Faceonn App Icon" },
];

const DESTINATION_TYPES = [
  { value: "window", label: "Open Window (finder, terminal, contact, jikeleza...)" },
  { value: "project", label: "Open Project (slug)" },
  { value: "finder", label: "Open Finder Location (work, about, work:5)" },
  { value: "terminal_command", label: "Open Terminal & Suggest Command" },
  { value: "terminal_tab", label: "Open Terminal Section (skills, experience, education)" },
  { value: "spotlight", label: "Open Spotlight Search" },
  { value: "resume", label: "Open Resume Preview" },
  { value: "recruiter", label: "Open Recruiter Mode" },
  { value: "safari", label: "Open Safari Internal/Web Page" },
  { value: "settings_moments", label: "Open Portfolio Moments Settings" },
  { value: "external_url", label: "Open External URL (https://...)" },
];

function createBlankMoment(order: number): PortfolioMomentItem {
  const id = `moment-custom-${Date.now().toString(36)}`;
  return normalizePortfolioMoment(
    {
      id,
      internalName: "New Discovery Moment",
      title: "New Portfolio Discovery",
      description: "Share an interesting fact, project highlight, or useful tip with visitors.",
      category: "personal",
      template: "standard",
      icon: "sparkles",
      sourceApp: "Portfolio",
      categoryLabel: "Just now",
      primaryAction: {
        label: "Explore Projects",
        destinationType: "finder",
        target: "work",
      },
      priority: 75,
      displayOrder: order,
      enabled: true,
      status: "draft",
      trigger: "ambient",
      targetAudience: "all",
    },
    order
  ) as PortfolioMomentItem;
}

export default function PortfolioMomentsSection({
  draft,
  onSaved,
  onToast,
}: {
  draft: CmsPortfolioPayload;
  onSaved: () => Promise<void>;
  onToast: (type: "success" | "error" | "info", msg: string) => void;
}) {
  const [form, setForm] = useState<PortfolioMomentsConfig>(() =>
    normalizePortfolioMomentsConfig(draft.portfolioMoments) as PortfolioMomentsConfig
  );
  const [tab, setTab] = useState<MomentsTab>("library");
  const [dirty, setDirty] = useState(false);
  const [saving, setSaving] = useState(false);

  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");

  const [editingId, setEditingId] = useState<string | null>(null);
  const [previewMoment, setPreviewMoment] = useState<PortfolioMomentItem | null>(null);
  const [previewStep, setPreviewStep] = useState(0);
  const [deleteTarget, setDeleteTarget] = useState<PortfolioMomentItem | null>(null);
  const [mediaPickerOpen, setMediaPickerOpen] = useState(false);

  const [analytics, setAnalytics] = useState<PortfolioMomentsAnalyticsSummary | null>(null);
  const [loadingAnalytics, setLoadingAnalytics] = useState(false);

  useEffect(() => {
    setForm(normalizePortfolioMomentsConfig(draft.portfolioMoments) as PortfolioMomentsConfig);
    setDirty(false);
  }, [draft.portfolioMoments]);

  const loadAnalytics = async () => {
    setLoadingAnalytics(true);
    try {
      const data = await adminApi.fetchPortfolioMomentsAnalytics();
      setAnalytics(data);
    } catch (err) {
      onToast("error", err instanceof Error ? err.message : "Failed to load moments analytics.");
    } finally {
      setLoadingAnalytics(false);
    }
  };

  useEffect(() => {
    if (tab === "analytics" && !analytics) {
      loadAnalytics();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tab]);

  const updateForm = (updater: (prev: PortfolioMomentsConfig) => PortfolioMomentsConfig) => {
    setForm((prev) => updater(prev));
    setDirty(true);
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      const res = await adminApi.savePortfolioMoments(form);
      setForm(res.portfolioMoments);
      setDirty(false);
      await onSaved();
      onToast("success", "Portfolio Moments saved to draft. Click Publish to push live.");
    } catch (err) {
      onToast("error", err instanceof Error ? err.message : "Failed to save Portfolio Moments.");
    } finally {
      setSaving(false);
    }
  };

  const editingMoment = useMemo(
    () => form.moments.find((m) => m.id === editingId) || null,
    [form.moments, editingId]
  );

  const updateMoment = (id: string, patch: Partial<PortfolioMomentItem>) => {
    updateForm((prev) => ({
      ...prev,
      moments: prev.moments.map((m) => (m.id === id ? { ...m, ...patch } : m)),
    }));
  };

  const handleAddMoment = () => {
    const created = createBlankMoment(form.moments.length);
    updateForm((prev) => ({
      ...prev,
      moments: [created, ...prev.moments].map((m, i) => ({ ...m, displayOrder: i })),
    }));
    setEditingId(created.id);
    setPreviewMoment(created);
    setPreviewStep(0);
  };

  const handleDuplicate = (moment: PortfolioMomentItem) => {
    const copy: PortfolioMomentItem = {
      ...moment,
      id: `${moment.id}-copy-${Date.now().toString(36).slice(-4)}`,
      internalName: `${moment.internalName} (Copy)`,
      status: "draft",
      displayOrder: form.moments.length,
    };
    updateForm((prev) => ({
      ...prev,
      moments: [...prev.moments, copy].map((m, i) => ({ ...m, displayOrder: i })),
    }));
    setEditingId(copy.id);
    onToast("info", `Duplicated "${moment.internalName}" as draft.`);
  };

  const handleMove = (id: string, dir: -1 | 1) => {
    updateForm((prev) => {
      const idx = prev.moments.findIndex((m) => m.id === id);
      if (idx === -1) return prev;
      const targetIdx = idx + dir;
      if (targetIdx < 0 || targetIdx >= prev.moments.length) return prev;
      const arr = [...prev.moments];
      const [item] = arr.splice(idx, 1);
      arr.splice(targetIdx, 0, item);
      return {
        ...prev,
        moments: arr.map((m, i) => ({ ...m, displayOrder: i })),
      };
    });
  };

  const handleConfirmDelete = () => {
    if (!deleteTarget) return;
    const id = deleteTarget.id;
    updateForm((prev) => ({
      ...prev,
      moments: prev.moments
        .filter((m) => m.id !== id)
        .map((m, i) => ({ ...m, displayOrder: i })),
    }));
    if (editingId === id) setEditingId(null);
    if (previewMoment?.id === id) setPreviewMoment(null);
    setDeleteTarget(null);
  };

  const filteredMoments = useMemo(() => {
    const q = search.trim().toLowerCase();
    return form.moments.filter((m) => {
      if (categoryFilter !== "all" && m.category !== categoryFilter) return false;
      if (statusFilter !== "all" && m.status !== statusFilter) return false;
      if (!q) return true;
      return (
        m.internalName.toLowerCase().includes(q) ||
        m.title.toLowerCase().includes(q) ||
        m.description.toLowerCase().includes(q) ||
        m.sourceApp.toLowerCase().includes(q)
      );
    });
  }, [form.moments, search, categoryFilter, statusFilter]);

  const momentTitleById = useMemo(() => {
    const map = new Map<string, string>();
    form.moments.forEach((m) => map.set(m.id, m.internalName || m.title));
    return map;
  }, [form.moments]);

  return (
    <div className="space-y-6">
      {/* Header Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-[20px] font-bold tracking-tight flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-[var(--accent-primary)]" />
            <span>Portfolio Moments</span>
          </h1>
          <p className="text-[12.5px] text-[var(--text-secondary)] mt-0.5">
            Manage intelligent macOS-style discovery cards, contextual triggers, scheduling rules, and privacy-friendly analytics.
          </p>
        </div>

        <div className="flex items-center gap-2">
          {dirty && <StatusBadge tone="warning">Unsaved Draft</StatusBadge>}
          <button
            type="button"
            onClick={handleSave}
            disabled={saving || !dirty}
            className={primaryBtnClass}
          >
            {saving ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Save className="w-3.5 h-3.5" />}
            <span>Save Changes</span>
          </button>
        </div>
      </div>

      {/* Master Toggle & Sub-Navigation */}
      <AdminCard>
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex-1 min-w-[240px]">
            <ToggleSwitch
              label="Enable Portfolio Moments Globally"
              description="When disabled, automatic discovery notifications will not appear for public visitors."
              checked={form.enabled}
              onChange={(enabled) => updateForm((prev) => ({ ...prev, enabled }))}
            />
          </div>

          <div className="flex items-center gap-1.5 bg-black/[0.05] dark:bg-white/[0.06] p-1 rounded-[12px]">
            {[
              { id: "library", label: `Moments (${form.moments.length})`, icon: Bell },
              { id: "scheduling", label: "Scheduling & Rules", icon: Sliders },
              { id: "analytics", label: "Analytics", icon: BarChart3 },
            ].map((item) => {
              const Icon = item.icon;
              const active = tab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setTab(item.id as MomentsTab)}
                  className={`px-3 py-1.5 rounded-[9px] text-[12px] font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer ${
                    active
                      ? "bg-[var(--accent-primary)] text-white shadow-xs"
                      : "hover:bg-black/[0.06] dark:hover:bg-white/[0.08] opacity-80"
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </div>
        </div>
      </AdminCard>

      {/* TAB 1: MOMENTS LIBRARY & EDITOR */}
      {tab === "library" && (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
          {/* Left: Moments List */}
          <div className={editingMoment ? "xl:col-span-7 space-y-4" : "xl:col-span-12 space-y-4"}>
            <AdminCard
              title="Notification Content Library"
              subtitle="Only Published & Enabled notifications can appear on the live portfolio."
              actions={
                <button type="button" onClick={handleAddMoment} className={primaryBtnClass}>
                  <Plus className="w-3.5 h-3.5" />
                  <span>New Moment</span>
                </button>
              }
            >
              {/* Filters */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 mb-4">
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search title, app, or description..."
                  className={inputClass}
                />
                <select
                  value={categoryFilter}
                  onChange={(e) => setCategoryFilter(e.target.value)}
                  className={inputClass}
                >
                  <option value="all">All Categories</option>
                  {MOMENT_CATEGORIES.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.label}
                    </option>
                  ))}
                </select>
                <select
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value)}
                  className={inputClass}
                >
                  <option value="all">All Statuses</option>
                  <option value="published">Published</option>
                  <option value="draft">Draft</option>
                  <option value="archived">Archived</option>
                </select>
              </div>

              {/* List */}
              {filteredMoments.length === 0 ? (
                <div className="py-10 text-center text-[13px] text-[var(--text-secondary)]">
                  No Portfolio Moments match your current filters.
                </div>
              ) : (
                <div className="space-y-2.5">
                  {filteredMoments.map((m, index) => {
                    const isEditing = editingId === m.id;
                    return (
                      <div
                        key={m.id}
                        className={`rounded-[14px] border p-3.5 transition-all ${
                          isEditing
                            ? "border-[var(--accent-primary)] bg-[var(--accent-primary)]/[0.04]"
                            : "border-[var(--os-separator)] bg-black/[0.015] dark:bg-white/[0.02]"
                        }`}
                      >
                        <div className="flex flex-wrap items-start justify-between gap-3">
                          <div className="min-w-0 flex-1 space-y-1">
                            <div className="flex flex-wrap items-center gap-1.5">
                              <span className="text-[13px] font-bold truncate">
                                {m.internalName || m.title}
                              </span>
                              <StatusBadge
                                tone={
                                  m.status === "published"
                                    ? "success"
                                    : m.status === "draft"
                                    ? "warning"
                                    : "neutral"
                                }
                              >
                                {m.status}
                              </StatusBadge>
                              {!m.enabled && <StatusBadge tone="danger">Disabled</StatusBadge>}
                              <StatusBadge tone="info">{m.category}</StatusBadge>
                              <StatusBadge tone="neutral">{m.template}</StatusBadge>
                            </div>
                            <div className="text-[12.5px] font-medium text-[var(--text-primary)]">
                              {m.title}
                            </div>
                            <p className="text-[11.5px] text-[var(--text-secondary)] line-clamp-2">
                              {m.description}
                            </p>
                            <div className="flex flex-wrap items-center gap-3 text-[11px] text-[var(--text-tertiary)] pt-0.5">
                              <span>Trigger: {m.trigger}</span>
                              <span>Priority: {m.priority}</span>
                              <span>Audience: {m.targetAudience}</span>
                              {m.primaryAction?.label && (
                                <span>Action: {m.primaryAction.label}</span>
                              )}
                            </div>
                          </div>

                          {/* Row Actions */}
                          <div className="flex items-center gap-1 shrink-0">
                            <button
                              type="button"
                              onClick={() => updateMoment(m.id, { enabled: !m.enabled })}
                              title={m.enabled ? "Disable moment" : "Enable moment"}
                              className={`px-2 py-1 rounded-[8px] text-[11px] font-semibold cursor-pointer ${
                                m.enabled
                                  ? "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400"
                                  : "bg-black/8 dark:bg-white/10 opacity-70"
                              }`}
                            >
                              {m.enabled ? "On" : "Off"}
                            </button>
                            <button
                              type="button"
                              onClick={() => handleMove(m.id, -1)}
                              disabled={index === 0}
                              title="Move up"
                              className="p-1.5 rounded-[8px] hover:bg-black/8 dark:hover:bg-white/10 disabled:opacity-30 cursor-pointer"
                            >
                              <ArrowUp className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleMove(m.id, 1)}
                              disabled={index === filteredMoments.length - 1}
                              title="Move down"
                              className="p-1.5 rounded-[8px] hover:bg-black/8 dark:hover:bg-white/10 disabled:opacity-30 cursor-pointer"
                            >
                              <ArrowDown className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setPreviewMoment(m);
                                setPreviewStep(0);
                              }}
                              title="Live Preview"
                              className="p-1.5 rounded-[8px] hover:bg-black/8 dark:hover:bg-white/10 cursor-pointer"
                            >
                              <Eye className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setEditingId(isEditing ? null : m.id);
                                setPreviewMoment(m);
                                setPreviewStep(0);
                              }}
                              title="Edit"
                              className="p-1.5 rounded-[8px] hover:bg-[var(--accent-primary)]/15 text-[var(--accent-primary)] cursor-pointer"
                            >
                              <Edit3 className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDuplicate(m)}
                              title="Duplicate"
                              className="p-1.5 rounded-[8px] hover:bg-black/8 dark:hover:bg-white/10 cursor-pointer"
                            >
                              <Copy className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => setDeleteTarget(m)}
                              title="Delete"
                              className="p-1.5 rounded-[8px] hover:bg-rose-500/15 text-rose-500 cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </AdminCard>
          </div>

          {/* Right: Editor & Live Preview */}
          {(editingMoment || previewMoment) && (
            <div className={editingMoment ? "xl:col-span-5 space-y-4" : "xl:col-span-12 space-y-4"}>
              {/* Live Preview Card */}
              <AdminCard
                title="Live Tahoe Notification Preview"
                subtitle="Rendered with the exact desktop Liquid Glass notification component."
                actions={
                  previewMoment && !editingMoment ? (
                    <button
                      type="button"
                      onClick={() => setPreviewMoment(null)}
                      className={secondaryBtnClass}
                    >
                      Close Preview
                    </button>
                  ) : null
                }
              >
                <div className="rounded-[18px] p-5 bg-gradient-to-br from-[#1d3557] via-[#457b9d] to-[#2a9d8f] flex justify-center">
                  <div className="w-full max-w-[356px]">
                    <PortfolioMomentCard
                      moment={editingMoment || previewMoment}
                      stepIndex={previewStep}
                      onAdvanceStep={() =>
                        setPreviewStep((s) =>
                          Math.min(
                            ((editingMoment || previewMoment)?.sequenceSteps?.length || 1) - 1,
                            s + 1
                          )
                        )
                      }
                      onSelectStep={setPreviewStep}
                      onPrimaryAction={() =>
                        onToast("info", "Preview action clicked.")
                      }
                    />
                  </div>
                </div>
              </AdminCard>

              {/* Full Field Editor */}
              {editingMoment && (
                <AdminCard
                  title={`Edit: ${editingMoment.internalName || editingMoment.title}`}
                  actions={
                    <button
                      type="button"
                      onClick={() => setEditingId(null)}
                      className={secondaryBtnClass}
                    >
                      Done
                    </button>
                  }
                >
                  <div className="space-y-4">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <FieldLabel label="Internal Name" required>
                        <input
                          type="text"
                          value={editingMoment.internalName}
                          onChange={(e) =>
                            updateMoment(editingMoment.id, { internalName: e.target.value })
                          }
                          className={inputClass}
                        />
                      </FieldLabel>

                      <FieldLabel label="Publication Status">
                        <select
                          value={editingMoment.status}
                          onChange={(e) =>
                            updateMoment(editingMoment.id, {
                              status: e.target.value as PortfolioMomentItem["status"],
                            })
                          }
                          className={inputClass}
                        >
                          <option value="published">Published</option>
                          <option value="draft">Draft (Hidden Publicly)</option>
                          <option value="archived">Archived</option>
                        </select>
                      </FieldLabel>
                    </div>

                    <FieldLabel label="Notification Title" required>
                      <input
                        type="text"
                        value={editingMoment.title}
                        onChange={(e) =>
                          updateMoment(editingMoment.id, { title: e.target.value })
                        }
                        className={inputClass}
                      />
                    </FieldLabel>

                    <FieldLabel label="Description">
                      <textarea
                        rows={3}
                        value={editingMoment.description}
                        onChange={(e) =>
                          updateMoment(editingMoment.id, { description: e.target.value })
                        }
                        className={inputClass}
                      />
                    </FieldLabel>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <FieldLabel label="Category">
                        <select
                          value={editingMoment.category}
                          onChange={(e) =>
                            updateMoment(editingMoment.id, {
                              category: e.target.value as PortfolioMomentItem["category"],
                            })
                          }
                          className={inputClass}
                        >
                          {MOMENT_CATEGORIES.map((c) => (
                            <option key={c.id} value={c.id}>
                              {c.label}
                            </option>
                          ))}
                        </select>
                      </FieldLabel>

                      <FieldLabel label="Template">
                        <select
                          value={editingMoment.template}
                          onChange={(e) =>
                            updateMoment(editingMoment.id, {
                              template: e.target.value as PortfolioMomentItem["template"],
                            })
                          }
                          className={inputClass}
                        >
                          {MOMENT_TEMPLATES.map((t) => (
                            <option key={t.id} value={t.id}>
                              {t.label}
                            </option>
                          ))}
                        </select>
                      </FieldLabel>

                      <FieldLabel label="Source / App Name">
                        <input
                          type="text"
                          value={editingMoment.sourceApp}
                          onChange={(e) =>
                            updateMoment(editingMoment.id, { sourceApp: e.target.value })
                          }
                          className={inputClass}
                        />
                      </FieldLabel>

                      <FieldLabel label="Category / Time Label">
                        <input
                          type="text"
                          value={editingMoment.categoryLabel}
                          onChange={(e) =>
                            updateMoment(editingMoment.id, { categoryLabel: e.target.value })
                          }
                          placeholder="Portfolio · Just now"
                          className={inputClass}
                        />
                      </FieldLabel>

                      <FieldLabel label="Icon Preset">
                        <select
                          value={editingMoment.icon}
                          onChange={(e) =>
                            updateMoment(editingMoment.id, { icon: e.target.value })
                          }
                          className={inputClass}
                        >
                          {ICON_OPTIONS.map((ic) => (
                            <option key={ic.value} value={ic.value}>
                              {ic.label}
                            </option>
                          ))}
                        </select>
                      </FieldLabel>

                      <FieldLabel label="Optional Custom Image">
                        <div className="flex gap-1.5">
                          <input
                            type="text"
                            value={editingMoment.imageUrl || ""}
                            onChange={(e) =>
                              updateMoment(editingMoment.id, { imageUrl: e.target.value })
                            }
                            placeholder="/images/..."
                            className={inputClass}
                          />
                          <button
                            type="button"
                            onClick={() => setMediaPickerOpen(true)}
                            className={secondaryBtnClass}
                            title="Choose from Media Library"
                          >
                            <ImageIcon className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </FieldLabel>
                    </div>

                    {/* Primary Action */}
                    <div className="p-3 rounded-[12px] border border-[var(--os-separator)] space-y-2.5">
                      <div className="text-[12px] font-semibold">Primary Action</div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                        <FieldLabel label="Button Label">
                          <input
                            type="text"
                            value={editingMoment.primaryAction?.label || ""}
                            onChange={(e) =>
                              updateMoment(editingMoment.id, {
                                primaryAction: {
                                  destinationType:
                                    editingMoment.primaryAction?.destinationType || "window",
                                  target: editingMoment.primaryAction?.target || "",
                                  prefillOnly: editingMoment.primaryAction?.prefillOnly ?? true,
                                  label: e.target.value,
                                },
                              })
                            }
                            placeholder="Explore Project"
                            className={inputClass}
                          />
                        </FieldLabel>
                        <FieldLabel label="Destination Type">
                          <select
                            value={editingMoment.primaryAction?.destinationType || "window"}
                            onChange={(e) =>
                              updateMoment(editingMoment.id, {
                                primaryAction: {
                                  ...(editingMoment.primaryAction || { label: "Open", target: "" }),
                                  destinationType: e.target.value,
                                },
                              })
                            }
                            className={inputClass}
                          >
                            {DESTINATION_TYPES.map((dt) => (
                              <option key={dt.value} value={dt.value}>
                                {dt.label}
                              </option>
                            ))}
                          </select>
                        </FieldLabel>
                        <FieldLabel label="Target (window / slug / command / url)">
                          <input
                            type="text"
                            value={editingMoment.primaryAction?.target || ""}
                            onChange={(e) =>
                              updateMoment(editingMoment.id, {
                                primaryAction: {
                                  ...(editingMoment.primaryAction || {
                                    label: "Open",
                                    destinationType: "window",
                                  }),
                                  target: e.target.value,
                                },
                              })
                            }
                            placeholder="jikeleza | whoami | work | resume"
                            className={inputClass}
                          />
                        </FieldLabel>
                        <FieldLabel label="Fallback Target (optional)">
                          <input
                            type="text"
                            value={editingMoment.primaryAction?.fallbackTarget || ""}
                            onChange={(e) =>
                              updateMoment(editingMoment.id, {
                                primaryAction: {
                                  ...(editingMoment.primaryAction || {
                                    label: "Open",
                                    destinationType: "window",
                                    target: "",
                                  }),
                                  fallbackTarget: e.target.value,
                                },
                              })
                            }
                            placeholder="finder:work:jikeleza"
                            className={inputClass}
                          />
                        </FieldLabel>
                      </div>
                    </div>

                    {/* Secondary Action */}
                    <div className="p-3 rounded-[12px] border border-[var(--os-separator)] space-y-2.5">
                      <div className="flex items-center justify-between">
                        <span className="text-[12px] font-semibold">Secondary Action (Optional)</span>
                        {editingMoment.secondaryAction && (
                          <button
                            type="button"
                            onClick={() => updateMoment(editingMoment.id, { secondaryAction: null })}
                            className="text-[11px] text-rose-500 hover:underline cursor-pointer"
                          >
                            Remove
                          </button>
                        )}
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                        <input
                          type="text"
                          value={editingMoment.secondaryAction?.label || ""}
                          onChange={(e) =>
                            updateMoment(editingMoment.id, {
                              secondaryAction: e.target.value
                                ? {
                                    ...(editingMoment.secondaryAction || {
                                      destinationType: "window",
                                      target: "",
                                    }),
                                    label: e.target.value,
                                  }
                                : null,
                            })
                          }
                          placeholder="Label (optional)"
                          className={inputClass}
                        />
                        <select
                          value={editingMoment.secondaryAction?.destinationType || "window"}
                          onChange={(e) =>
                            updateMoment(editingMoment.id, {
                              secondaryAction: {
                                ...(editingMoment.secondaryAction || { label: "More", target: "" }),
                                destinationType: e.target.value,
                              } as MomentAction,
                            })
                          }
                          className={inputClass}
                        >
                          {DESTINATION_TYPES.map((dt) => (
                            <option key={dt.value} value={dt.value}>
                              {dt.label}
                            </option>
                          ))}
                        </select>
                        <input
                          type="text"
                          value={editingMoment.secondaryAction?.target || ""}
                          onChange={(e) =>
                            updateMoment(editingMoment.id, {
                              secondaryAction: {
                                ...(editingMoment.secondaryAction || {
                                  label: "More",
                                  destinationType: "window",
                                }),
                                target: e.target.value,
                              },
                            })
                          }
                          placeholder="Target"
                          className={inputClass}
                        />
                      </div>
                    </div>

                    {/* Sequence Steps Editor (for discovery_sequence template) */}
                    {editingMoment.template === "discovery_sequence" && (
                      <div className="p-3 rounded-[12px] border border-[var(--os-separator)] space-y-2.5">
                        <div className="flex items-center justify-between">
                          <span className="text-[12px] font-semibold">Discovery Sequence Steps</span>
                          <button
                            type="button"
                            onClick={() =>
                              updateMoment(editingMoment.id, {
                                sequenceSteps: [
                                  ...(editingMoment.sequenceSteps || []),
                                  {
                                    badge: `Step ${(editingMoment.sequenceSteps?.length || 0) + 1}`,
                                    title: "Step Title",
                                    body: "Brief technical highlight.",
                                  },
                                ],
                              })
                            }
                            className="text-[11px] font-semibold text-[var(--accent-primary)] hover:underline cursor-pointer"
                          >
                            + Add Step
                          </button>
                        </div>
                        {(editingMoment.sequenceSteps || []).map((st, sIdx) => (
                          <div
                            key={sIdx}
                            className="p-2.5 rounded-[10px] bg-black/[0.03] dark:bg-white/[0.04] space-y-1.5"
                          >
                            <div className="flex items-center justify-between gap-2">
                              <input
                                type="text"
                                value={st.badge || ""}
                                onChange={(e) => {
                                  const next = [...(editingMoment.sequenceSteps || [])];
                                  next[sIdx] = { ...st, badge: e.target.value };
                                  updateMoment(editingMoment.id, { sequenceSteps: next });
                                }}
                                placeholder="Step badge"
                                className={inputClass}
                              />
                              <button
                                type="button"
                                onClick={() => {
                                  const next = (editingMoment.sequenceSteps || []).filter(
                                    (_, idx) => idx !== sIdx
                                  );
                                  updateMoment(editingMoment.id, { sequenceSteps: next });
                                }}
                                className="p-1.5 text-rose-500 cursor-pointer"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                            <input
                              type="text"
                              value={st.title}
                              onChange={(e) => {
                                const next = [...(editingMoment.sequenceSteps || [])];
                                next[sIdx] = { ...st, title: e.target.value };
                                updateMoment(editingMoment.id, { sequenceSteps: next });
                              }}
                              placeholder="Step title"
                              className={inputClass}
                            />
                            <textarea
                              rows={2}
                              value={st.body}
                              onChange={(e) => {
                                const next = [...(editingMoment.sequenceSteps || [])];
                                next[sIdx] = { ...st, body: e.target.value };
                                updateMoment(editingMoment.id, { sequenceSteps: next });
                              }}
                              placeholder="Step explanation"
                              className={inputClass}
                            />
                          </div>
                        ))}
                      </div>
                    )}

                    {/* Triggers, Targeting, Limits & Dates */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <FieldLabel label="Contextual Trigger">
                        <select
                          value={editingMoment.trigger}
                          onChange={(e) =>
                            updateMoment(editingMoment.id, {
                              trigger: e.target.value as PortfolioMomentItem["trigger"],
                            })
                          }
                          className={inputClass}
                        >
                          {MOMENT_TRIGGERS.map((t) => (
                            <option key={t.id} value={t.id}>
                              {t.label}
                            </option>
                          ))}
                        </select>
                      </FieldLabel>

                      <FieldLabel label="Target Audience">
                        <select
                          value={editingMoment.targetAudience}
                          onChange={(e) =>
                            updateMoment(editingMoment.id, {
                              targetAudience: e.target.value as PortfolioMomentItem["targetAudience"],
                            })
                          }
                          className={inputClass}
                        >
                          {MOMENT_AUDIENCES.map((a) => (
                            <option key={a.id} value={a.id}>
                              {a.label}
                            </option>
                          ))}
                        </select>
                      </FieldLabel>

                      <FieldLabel label="Target App ID (optional)">
                        <input
                          type="text"
                          value={editingMoment.targetApp}
                          onChange={(e) =>
                            updateMoment(editingMoment.id, { targetApp: e.target.value })
                          }
                          placeholder="terminal, finder, jikeleza..."
                          className={inputClass}
                        />
                      </FieldLabel>

                      <FieldLabel label="Linked Project Slug (optional)">
                        <input
                          type="text"
                          value={editingMoment.projectSlug}
                          onChange={(e) =>
                            updateMoment(editingMoment.id, { projectSlug: e.target.value })
                          }
                          placeholder="jikeleza, ek-pehal, faceonn"
                          className={inputClass}
                        />
                      </FieldLabel>

                      <FieldLabel label="Priority (1–100)">
                        <input
                          type="number"
                          min={1}
                          max={100}
                          value={editingMoment.priority}
                          onChange={(e) =>
                            updateMoment(editingMoment.id, { priority: Number(e.target.value) })
                          }
                          className={inputClass}
                        />
                      </FieldLabel>

                      <FieldLabel label="Display Frequency">
                        <select
                          value={editingMoment.frequency}
                          onChange={(e) =>
                            updateMoment(editingMoment.id, {
                              frequency: e.target.value as PortfolioMomentItem["frequency"],
                            })
                          }
                          className={inputClass}
                        >
                          <option value="once_per_session">Once Per Session</option>
                          <option value="once_ever">Once Ever (One-Time)</option>
                          <option value="normal">Normal</option>
                          <option value="low">Low</option>
                        </select>
                      </FieldLabel>

                      <FieldLabel label="Max Impressions / Session">
                        <input
                          type="number"
                          min={1}
                          max={10}
                          value={editingMoment.maxImpressionsPerSession}
                          onChange={(e) =>
                            updateMoment(editingMoment.id, {
                              maxImpressionsPerSession: Number(e.target.value),
                            })
                          }
                          className={inputClass}
                        />
                      </FieldLabel>

                      <FieldLabel label="Cooldown (Minutes)">
                        <input
                          type="number"
                          min={1}
                          max={43200}
                          value={editingMoment.cooldownMinutes}
                          onChange={(e) =>
                            updateMoment(editingMoment.id, {
                              cooldownMinutes: Number(e.target.value),
                            })
                          }
                          className={inputClass}
                        />
                      </FieldLabel>

                      <FieldLabel label="Dismissal Behavior">
                        <select
                          value={editingMoment.dismissBehavior}
                          onChange={(e) =>
                            updateMoment(editingMoment.id, {
                              dismissBehavior: e.target.value as PortfolioMomentItem["dismissBehavior"],
                            })
                          }
                          className={inputClass}
                        >
                          <option value="cooldown">Respect Cooldown</option>
                          <option value="session">Hide Rest of Session</option>
                          <option value="permanent">Permanent Dismissal</option>
                        </select>
                      </FieldLabel>

                      <FieldLabel label="Start Date (Optional)">
                        <input
                          type="date"
                          value={editingMoment.startDate ? editingMoment.startDate.slice(0, 10) : ""}
                          onChange={(e) =>
                            updateMoment(editingMoment.id, {
                              startDate: e.target.value || null,
                            })
                          }
                          className={inputClass}
                        />
                      </FieldLabel>

                      <FieldLabel label="End Date (Optional)">
                        <input
                          type="date"
                          value={editingMoment.endDate ? editingMoment.endDate.slice(0, 10) : ""}
                          onChange={(e) =>
                            updateMoment(editingMoment.id, {
                              endDate: e.target.value || null,
                            })
                          }
                          className={inputClass}
                        />
                      </FieldLabel>
                    </div>

                    <div className="pt-2 border-t border-[var(--os-separator)] space-y-1">
                      <ToggleSwitch
                        label="Active / Enabled"
                        checked={editingMoment.enabled}
                        onChange={(enabled) => updateMoment(editingMoment.id, { enabled })}
                      />
                      <ToggleSwitch
                        label="One-Time Notification (Permanent Dismiss)"
                        checked={editingMoment.isOneTime}
                        onChange={(isOneTime) => updateMoment(editingMoment.id, { isOneTime })}
                      />
                    </div>
                  </div>
                </AdminCard>
              )}
            </div>
          )}
        </div>
      )}

      {/* TAB 2: SCHEDULING & FREQUENCY RULES */}
      {tab === "scheduling" && (
        <AdminCard
          title="Central Scheduler & Frequency Rules"
          subtitle="Configure timing ranges, session caps, idle pause, and mobile behavior."
        >
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            <FieldLabel label="Initial Delay Min (seconds)">
              <input
                type="number"
                min={5}
                max={300}
                value={form.scheduler.initialDelayMinSec}
                onChange={(e) =>
                  updateForm((p) => ({
                    ...p,
                    scheduler: { ...p.scheduler, initialDelayMinSec: Number(e.target.value) },
                  }))
                }
                className={inputClass}
              />
            </FieldLabel>
            <FieldLabel label="Initial Delay Max (seconds)">
              <input
                type="number"
                min={5}
                max={600}
                value={form.scheduler.initialDelayMaxSec}
                onChange={(e) =>
                  updateForm((p) => ({
                    ...p,
                    scheduler: { ...p.scheduler, initialDelayMaxSec: Number(e.target.value) },
                  }))
                }
                className={inputClass}
              />
            </FieldLabel>
            <FieldLabel label="Min Interval Between Moments (sec)">
              <input
                type="number"
                min={15}
                max={900}
                value={form.scheduler.minIntervalSec}
                onChange={(e) =>
                  updateForm((p) => ({
                    ...p,
                    scheduler: { ...p.scheduler, minIntervalSec: Number(e.target.value) },
                  }))
                }
                className={inputClass}
              />
            </FieldLabel>
            <FieldLabel label="Max Interval Between Moments (sec)">
              <input
                type="number"
                min={15}
                max={1800}
                value={form.scheduler.maxIntervalSec}
                onChange={(e) =>
                  updateForm((p) => ({
                    ...p,
                    scheduler: { ...p.scheduler, maxIntervalSec: Number(e.target.value) },
                  }))
                }
                className={inputClass}
              />
            </FieldLabel>
            <FieldLabel label="Max Automatic Moments / Session">
              <input
                type="number"
                min={1}
                max={20}
                value={form.scheduler.maxPerSession}
                onChange={(e) =>
                  updateForm((p) => ({
                    ...p,
                    scheduler: { ...p.scheduler, maxPerSession: Number(e.target.value) },
                  }))
                }
                className={inputClass}
              />
            </FieldLabel>
            <FieldLabel label="Max Project Moments / Session">
              <input
                type="number"
                min={0}
                max={10}
                value={form.scheduler.maxProjectPerSession}
                onChange={(e) =>
                  updateForm((p) => ({
                    ...p,
                    scheduler: { ...p.scheduler, maxProjectPerSession: Number(e.target.value) },
                  }))
                }
                className={inputClass}
              />
            </FieldLabel>
            <FieldLabel label="Max Resume Moments / Session">
              <input
                type="number"
                min={0}
                max={5}
                value={form.scheduler.maxResumePerSession}
                onChange={(e) =>
                  updateForm((p) => ({
                    ...p,
                    scheduler: { ...p.scheduler, maxResumePerSession: Number(e.target.value) },
                  }))
                }
                className={inputClass}
              />
            </FieldLabel>
            <FieldLabel label="Minimum Cooldown (seconds)">
              <input
                type="number"
                min={15}
                max={3600}
                value={form.scheduler.minCooldownSec}
                onChange={(e) =>
                  updateForm((p) => ({
                    ...p,
                    scheduler: { ...p.scheduler, minCooldownSec: Number(e.target.value) },
                  }))
                }
                className={inputClass}
              />
            </FieldLabel>
            <FieldLabel label="Idle Pause Threshold (seconds)">
              <input
                type="number"
                min={5}
                max={300}
                value={form.scheduler.idleThresholdSec}
                onChange={(e) =>
                  updateForm((p) => ({
                    ...p,
                    scheduler: { ...p.scheduler, idleThresholdSec: Number(e.target.value) },
                  }))
                }
                className={inputClass}
              />
            </FieldLabel>
            <FieldLabel label="Desktop Idle Trigger (seconds)">
              <input
                type="number"
                min={5}
                max={300}
                value={form.scheduler.desktopIdleTriggerSec}
                onChange={(e) =>
                  updateForm((p) => ({
                    ...p,
                    scheduler: { ...p.scheduler, desktopIdleTriggerSec: Number(e.target.value) },
                  }))
                }
                className={inputClass}
              />
            </FieldLabel>
            <FieldLabel label="Project Exploration Delay (seconds)">
              <input
                type="number"
                min={2}
                max={120}
                value={form.scheduler.projectDelaySec}
                onChange={(e) =>
                  updateForm((p) => ({
                    ...p,
                    scheduler: { ...p.scheduler, projectDelaySec: Number(e.target.value) },
                  }))
                }
                className={inputClass}
              />
            </FieldLabel>
            <FieldLabel label="Auto-Hide Card After (seconds, 0 = stay)">
              <input
                type="number"
                min={0}
                max={120}
                value={form.scheduler.autoDismissSec}
                onChange={(e) =>
                  updateForm((p) => ({
                    ...p,
                    scheduler: { ...p.scheduler, autoDismissSec: Number(e.target.value) },
                  }))
                }
                className={inputClass}
              />
            </FieldLabel>
            <FieldLabel label="Mobile Notification Behavior">
              <select
                value={form.scheduler.mobileBehavior}
                onChange={(e) =>
                  updateForm((p) => ({
                    ...p,
                    scheduler: {
                      ...p.scheduler,
                      mobileBehavior: e.target.value as PortfolioMomentsConfig["scheduler"]["mobileBehavior"],
                    },
                  }))
                }
                className={inputClass}
              >
                <option value="compact">Compact Top Card</option>
                <option value="reduced">Reduced Frequency</option>
                <option value="disabled">Disabled on Mobile</option>
              </select>
            </FieldLabel>
          </div>

          <div className="mt-4 pt-4 border-t border-[var(--os-separator)]">
            <ToggleSwitch
              label="Pause While Actively Typing"
              description="Waits until the visitor finishes typing in Terminal, Finder, or Spotlight before showing a moment."
              checked={form.scheduler.pauseDuringActiveTyping}
              onChange={(pauseDuringActiveTyping) =>
                updateForm((p) => ({
                  ...p,
                  scheduler: { ...p.scheduler, pauseDuringActiveTyping },
                }))
              }
            />
          </div>
        </AdminCard>
      )}

      {/* TAB 3: PRIVACY-FRIENDLY ANALYTICS */}
      {tab === "analytics" && (
        <div className="space-y-4">
          <AdminCard
            title="Aggregated Portfolio Moments Analytics"
            subtitle="Privacy-friendly counts only — no personal visitor identifiers or IP tracking."
            actions={
              <button
                type="button"
                onClick={loadAnalytics}
                disabled={loadingAnalytics}
                className={secondaryBtnClass}
              >
                <RefreshCw className={`w-3.5 h-3.5 ${loadingAnalytics ? "animate-spin" : ""}`} />
                <span>Refresh</span>
              </button>
            }
          >
            {loadingAnalytics && !analytics ? (
              <div className="py-10 flex items-center justify-center gap-2 text-[13px] opacity-65">
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>Loading metrics...</span>
              </div>
            ) : (
              <div className="space-y-5">
                <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
                  {[
                    { label: "Total Impressions", value: analytics?.totals.impressions ?? 0 },
                    { label: "Action Clicks", value: analytics?.totals.clicks ?? 0 },
                    { label: "Dismissals", value: analytics?.totals.dismissals ?? 0 },
                    { label: "Action CTR", value: `${analytics?.totals.ctr ?? 0}%` },
                  ].map((stat) => (
                    <div
                      key={stat.label}
                      className="rounded-[12px] border border-[var(--os-separator)] p-3.5 bg-black/[0.015] dark:bg-white/[0.02]"
                    >
                      <div className="text-[11px] font-medium text-[var(--text-secondary)]">
                        {stat.label}
                      </div>
                      <div className="text-[22px] font-bold tracking-tight mt-1 tabular-nums">
                        {stat.value}
                      </div>
                    </div>
                  ))}
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="rounded-[12px] border border-[var(--os-separator)] p-3.5">
                    <h4 className="text-[12.5px] font-semibold mb-2">Most Viewed Moments</h4>
                    {(analytics?.topViewed || []).length === 0 ? (
                      <p className="text-[12px] text-[var(--text-tertiary)]">No impressions recorded yet.</p>
                    ) : (
                      <ul className="space-y-1.5 text-[12px]">
                        {analytics!.topViewed.map((item) => (
                          <li key={item.momentId} className="flex items-center justify-between gap-2">
                            <span className="truncate">
                              {momentTitleById.get(item.momentId) || item.momentId}
                            </span>
                            <span className="font-semibold tabular-nums">{item.impressions}</span>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>

                  <div className="rounded-[12px] border border-[var(--os-separator)] p-3.5">
                    <h4 className="text-[12.5px] font-semibold mb-2">Most Clicked Moments</h4>
                    {(analytics?.topClicked || []).length === 0 ? (
                      <p className="text-[12px] text-[var(--text-tertiary)]">No action clicks recorded yet.</p>
                    ) : (
                      <ul className="space-y-1.5 text-[12px]">
                        {analytics!.topClicked.map((item) => (
                          <li key={item.momentId} className="flex items-center justify-between gap-2">
                            <span className="truncate">
                              {momentTitleById.get(item.momentId) || item.momentId}
                            </span>
                            <span className="font-semibold tabular-nums">{item.clicks}</span>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-left text-[12px] border-collapse">
                    <thead>
                      <tr className="border-b border-[var(--os-separator)] text-[var(--text-secondary)]">
                        <th className="py-2 pr-3 font-semibold">Moment</th>
                        <th className="py-2 px-3 font-semibold text-right">Impressions</th>
                        <th className="py-2 px-3 font-semibold text-right">Clicks</th>
                        <th className="py-2 px-3 font-semibold text-right">Dismissals</th>
                        <th className="py-2 pl-3 font-semibold text-right">CTR</th>
                      </tr>
                    </thead>
                    <tbody>
                      {(analytics?.byMoment || []).length === 0 ? (
                        <tr>
                          <td colSpan={5} className="py-6 text-center text-[var(--text-tertiary)]">
                            No moment telemetry recorded yet.
                          </td>
                        </tr>
                      ) : (
                        analytics!.byMoment.map((row) => (
                          <tr key={row.momentId} className="border-b border-[var(--os-separator)]/60">
                            <td className="py-2 pr-3 font-medium">
                              {momentTitleById.get(row.momentId) || row.momentId}
                            </td>
                            <td className="py-2 px-3 text-right tabular-nums">{row.impressions}</td>
                            <td className="py-2 px-3 text-right tabular-nums">{row.clicks}</td>
                            <td className="py-2 px-3 text-right tabular-nums">{row.dismissals}</td>
                            <td className="py-2 pl-3 text-right tabular-nums">{row.ctr}%</td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </AdminCard>
        </div>
      )}

      {/* Delete Confirmation */}
      <ConfirmModal
        open={Boolean(deleteTarget)}
        title="Delete Portfolio Moment"
        description={`Delete "${deleteTarget?.internalName || deleteTarget?.title}"? Remember to Save Changes and Publish to update the live site.`}
        confirmLabel="Delete"
        danger
        onCancel={() => setDeleteTarget(null)}
        onConfirm={handleConfirmDelete}
      />

      {/* Media Picker for Optional Image */}
      <MediaPickerModal
        open={mediaPickerOpen}
        onClose={() => setMediaPickerOpen(false)}
        onSelect={(publicUrl) => {
          if (editingMoment) {
            updateMoment(editingMoment.id, { imageUrl: publicUrl });
          }
          setMediaPickerOpen(false);
        }}
      />
    </div>
  );
}
