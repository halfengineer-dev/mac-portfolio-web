import { useEffect, useMemo, useState } from "react";
import {
  ArrowDown,
  ArrowUp,
  FolderPlus,
  LayoutGrid,
  Loader2,
  Plus,
  RotateCcw,
  Save,
  ShieldCheck,
  Trash2,
} from "lucide-react";
import {
  LAUNCHPAD_MAX_COLUMNS,
  LAUNCHPAD_MAX_ICON_SIZE,
  LAUNCHPAD_MIN_COLUMNS,
  LAUNCHPAD_MIN_ICON_SIZE,
  buildDefaultLaunchpadConfig,
  normalizeLaunchpadConfig,
} from "../../applications/launchpad/launchpadConfig.js";
import AppIconBadge from "../../components/ui/AppIconBadge";
import {
  APP_CATEGORIES,
  APP_REGISTRY_BY_ID,
  LAUNCHPAD_ELIGIBLE_APP_IDS,
} from "../../constants/appRegistry.js";
import { adminApi } from "../../services/cmsClient";
import type { LaunchpadAppSettings, LaunchpadConfig, LaunchpadFolderConfig } from "../../types/cms";
import {
  AdminCard,
  FieldLabel,
  StatusBadge,
  ToggleSwitch,
  inputClass,
  primaryBtnClass,
  secondaryBtnClass,
} from "../components/AdminPrimitives";

export default function LaunchpadSection({
  initialConfig,
  onSaved,
  onToast,
}: {
  initialConfig?: LaunchpadConfig;
  onSaved: () => Promise<void>;
  onToast: (type: "success" | "error" | "info", msg: string) => void;
}) {
  const [cfg, setCfg] = useState<LaunchpadConfig>(() =>
    normalizeLaunchpadConfig(initialConfig)
  );
  const [saving, setSaving] = useState(false);
  const [newFolderName, setNewFolderName] = useState("");

  useEffect(() => {
    setCfg(normalizeLaunchpadConfig(initialConfig));
  }, [initialConfig]);

  const orderedApps = useMemo(() => {
    return [...LAUNCHPAD_ELIGIBLE_APP_IDS]
      .map((id) => cfg.apps[id])
      .filter(Boolean)
      .sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
  }, [cfg.apps]);

  const folderByAppId = useMemo(() => {
    const map = new Map<string, string>();
    for (const f of cfg.folders) {
      for (const appId of f.appIds) {
        map.set(appId, f.id);
      }
    }
    return map;
  }, [cfg.folders]);

  const updateApp = (appId: string, patch: Partial<LaunchpadAppSettings>) => {
    setCfg((prev) => ({
      ...prev,
      apps: {
        ...prev.apps,
        [appId]: {
          ...prev.apps[appId],
          ...patch,
        },
      },
    }));
  };

  const moveAppOrder = (idx: number, dir: -1 | 1) => {
    const nextIdx = idx + dir;
    if (nextIdx < 0 || nextIdx >= orderedApps.length) return;
    const copy = [...orderedApps];
    const [moved] = copy.splice(idx, 1);
    copy.splice(nextIdx, 0, moved);

    const nextApps = { ...cfg.apps };
    copy.forEach((a, i) => {
      nextApps[a.id] = { ...a, order: i };
    });

    // Also reflect order inside standalone page tokens
    const rank = new Map(copy.map((a, i) => [a.id, i]));
    const nextPages = cfg.pages.map((page) =>
      [...page].sort((tokA, tokB) => {
        if (tokA.startsWith("folder:") || tokB.startsWith("folder:")) return 0;
        return (rank.get(tokA) ?? 999) - (rank.get(tokB) ?? 999);
      })
    );

    setCfg({
      ...cfg,
      apps: nextApps,
      pages: nextPages,
    });
  };

  const handleAddFolder = () => {
    const clean = newFolderName.trim();
    if (!clean) return;
    const slugBase = clean.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "folder";
    let id = slugBase;
    const existing = new Set(cfg.folders.map((f) => f.id));
    let n = 2;
    while (existing.has(id)) {
      id = `${slugBase}-${n++}`;
    }

    const nextFolder: LaunchpadFolderConfig = {
      id,
      name: clean.slice(0, 40),
      appIds: [],
      order: cfg.folders.length,
    };

    const nextPages = cfg.pages.length > 0 ? [...cfg.pages] : [[]];
    nextPages[0] = [...nextPages[0], `folder:${id}`];

    setCfg({
      ...cfg,
      folders: [...cfg.folders, nextFolder],
      pages: nextPages,
    });
    setNewFolderName("");
  };

  const updateFolder = (folderId: string, patch: Partial<LaunchpadFolderConfig>) => {
    setCfg((prev) => ({
      ...prev,
      folders: prev.folders.map((f) => (f.id === folderId ? { ...f, ...patch } : f)),
    }));
  };

  const moveFolder = (idx: number, dir: -1 | 1) => {
    const nextIdx = idx + dir;
    if (nextIdx < 0 || nextIdx >= cfg.folders.length) return;
    const copy = [...cfg.folders];
    const [moved] = copy.splice(idx, 1);
    copy.splice(nextIdx, 0, moved);
    setCfg({
      ...cfg,
      folders: copy.map((f, i) => ({ ...f, order: i })),
    });
  };

  const deleteFolder = (folderId: string) => {
    const target = cfg.folders.find((f) => f.id === folderId);
    if (!target) return;
    const token = `folder:${folderId}`;
    const nextPages = cfg.pages.map((p) => {
      const idx = p.indexOf(token);
      if (idx === -1) return p;
      const copy = [...p];
      copy.splice(idx, 1, ...target.appIds);
      return copy;
    });
    setCfg({
      ...cfg,
      folders: cfg.folders.filter((f) => f.id !== folderId).map((f, i) => ({ ...f, order: i })),
      pages: nextPages,
    });
  };

  const toggleAppInFolder = (folderId: string, appId: string) => {
    const inTarget = cfg.folders.find((f) => f.id === folderId)?.appIds.includes(appId);
    const nextFolders = cfg.folders.map((f) => {
      if (f.id === folderId) {
        return {
          ...f,
          appIds: inTarget ? f.appIds.filter((id) => id !== appId) : [...f.appIds, appId],
        };
      }
      return {
        ...f,
        appIds: f.appIds.filter((id) => id !== appId),
      };
    });

    let nextPages = cfg.pages.map((p) => p.filter((t) => t !== appId));
    if (inTarget) {
      if (nextPages.length === 0) nextPages = [[]];
      nextPages[0] = [...nextPages[0], appId];
    } else {
      // Ensure folder token is on a page
      const token = `folder:${folderId}`;
      const hasToken = nextPages.some((p) => p.includes(token));
      if (!hasToken) {
        if (nextPages.length === 0) nextPages = [[]];
        nextPages[0] = [...nextPages[0], token];
      }
    }

    setCfg({
      ...cfg,
      folders: nextFolders,
      pages: nextPages.filter((p) => p.length > 0),
    });
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      const normalized = normalizeLaunchpadConfig(cfg);
      await adminApi.saveLaunchpad(normalized);
      await onSaved();
      onToast("success", "Launchpad configuration saved to draft. Publish to make changes live.");
    } catch (err) {
      onToast("error", err instanceof Error ? err.message : "Failed to save Launchpad config.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <AdminCard
        title="Launchpad Configuration"
        subtitle="Manage Desktop → Launchpad app visibility, ordering, metadata, folders, and grid presentation"
        actions={
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setCfg(buildDefaultLaunchpadConfig())}
              className={secondaryBtnClass}
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Reset Defaults</span>
            </button>
            <button type="button" onClick={handleSave} disabled={saving} className={primaryBtnClass}>
              {saving ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Save className="w-3.5 h-3.5" />}
              <span>Save Launchpad</span>
            </button>
          </div>
        }
      >
        <div className="mb-4 p-3 rounded-[12px] bg-sky-500/8 border border-sky-500/20 flex items-center gap-2.5 text-[12px]">
          <ShieldCheck className="w-4 h-4 text-sky-500 shrink-0" />
          <span>
            Only verified applications from the central registry can appear in Launchpad. Changes save as draft until you click Publish.
          </span>
        </div>

        {/* Appearance & Grid Controls */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
          <FieldLabel label={`Desktop Grid Columns (${cfg.desktopColumns} columns)`}>
            <input
              type="range"
              min={LAUNCHPAD_MIN_COLUMNS}
              max={LAUNCHPAD_MAX_COLUMNS}
              value={cfg.desktopColumns}
              onChange={(e) =>
                setCfg({ ...cfg, desktopColumns: Number(e.target.value) })
              }
              className="w-full accent-[var(--accent-primary)]"
            />
          </FieldLabel>

          <FieldLabel label={`Application Icon Size (${cfg.iconSize}px)`}>
            <input
              type="range"
              min={LAUNCHPAD_MIN_ICON_SIZE}
              max={LAUNCHPAD_MAX_ICON_SIZE}
              step={2}
              value={cfg.iconSize}
              onChange={(e) => setCfg({ ...cfg, iconSize: Number(e.target.value) })}
              className="w-full accent-[var(--accent-primary)]"
            />
          </FieldLabel>
        </div>

        <ToggleSwitch
          checked={cfg.showPageIndicators}
          onChange={(showPageIndicators) => setCfg({ ...cfg, showPageIndicators })}
          label="Show Page Indicator Dots in Launchpad"
        />
      </AdminCard>

      {/* Folders Management */}
      <AdminCard
        title="Launchpad Folders"
        subtitle="Group related applications into folders (e.g. My Projects, Utilities)"
      >
        <div className="flex flex-wrap items-center gap-2 mb-4">
          <input
            type="text"
            value={newFolderName}
            onChange={(e) => setNewFolderName(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                handleAddFolder();
              }
            }}
            placeholder="New folder name (e.g. Development)"
            maxLength={40}
            className={`${inputClass} max-w-xs`}
          />
          <button
            type="button"
            onClick={handleAddFolder}
            disabled={!newFolderName.trim()}
            className={secondaryBtnClass}
          >
            <FolderPlus className="w-3.5 h-3.5" />
            <span>Create Folder</span>
          </button>
        </div>

        {cfg.folders.length === 0 ? (
          <p className="text-[12.5px] text-[var(--text-secondary)]">
            No Launchpad folders configured. All visible apps display directly in the grid.
          </p>
        ) : (
          <div className="space-y-3">
            {cfg.folders.map((folder, fIdx) => (
              <div
                key={folder.id}
                className="p-3.5 rounded-[14px] border border-[var(--os-separator)] bg-black/[0.02] dark:bg-white/[0.03] space-y-3"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2 flex-1 min-w-[200px]">
                    <LayoutGrid className="w-4 h-4 text-[var(--accent-primary)] shrink-0" />
                    <input
                      type="text"
                      value={folder.name}
                      maxLength={40}
                      onChange={(e) => updateFolder(folder.id, { name: e.target.value })}
                      className={`${inputClass} max-w-xs font-semibold`}
                    />
                    <StatusBadge tone="info">
                      {folder.appIds.length} {folder.appIds.length === 1 ? "app" : "apps"}
                    </StatusBadge>
                  </div>

                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      disabled={fIdx === 0}
                      onClick={() => moveFolder(fIdx, -1)}
                      className={secondaryBtnClass}
                      aria-label="Move folder up"
                    >
                      <ArrowUp className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      disabled={fIdx === cfg.folders.length - 1}
                      onClick={() => moveFolder(fIdx, 1)}
                      className={secondaryBtnClass}
                      aria-label="Move folder down"
                    >
                      <ArrowDown className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => deleteFolder(folder.id)}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-[9px] text-[12px] font-medium text-rose-500 hover:bg-rose-500/10"
                      aria-label={`Delete ${folder.name}`}
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                <div className="flex flex-wrap gap-1.5">
                  {orderedApps.map((app) => {
                    const inThisFolder = folder.appIds.includes(app.id);
                    const otherFolderId = folderByAppId.get(app.id);
                    const inOther = Boolean(otherFolderId && otherFolderId !== folder.id);
                    return (
                      <button
                        key={app.id}
                        type="button"
                        onClick={() => toggleAppInFolder(folder.id, app.id)}
                        className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11.5px] font-medium border transition-colors ${
                          inThisFolder
                            ? "bg-[var(--accent-primary)] text-white border-transparent"
                            : inOther
                            ? "opacity-55 border-[var(--os-separator)] hover:opacity-85"
                            : "border-[var(--os-separator)] hover:bg-black/5 dark:hover:bg-white/10"
                        }`}
                      >
                        {!inThisFolder && <Plus className="w-3 h-3 opacity-70" />}
                        <span>{app.name}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        )}
      </AdminCard>

      {/* Applications Visibility, Order & Metadata */}
      <AdminCard
        title="Launchpad Applications"
        subtitle="Configure visibility, ordering, category, description, and search keywords"
      >
        <div className="space-y-3">
          {orderedApps.map((appCfg, idx) => {
            const reg = APP_REGISTRY_BY_ID[appCfg.id];
            const folderId = folderByAppId.get(appCfg.id);
            const folderName = folderId
              ? cfg.folders.find((f) => f.id === folderId)?.name
              : null;

            return (
              <div
                key={appCfg.id}
                className="p-3.5 rounded-[14px] border border-[var(--os-separator)] bg-black/[0.02] dark:bg-white/[0.03] space-y-3"
              >
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    {reg && <AppIconBadge app={reg} sizePx={38} variant="launchpad" />}
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-semibold text-[13.5px]">{appCfg.name}</span>
                        <span className="text-[10.5px] font-mono text-[var(--text-tertiary)]">
                          {appCfg.id}
                        </span>
                        <StatusBadge tone={appCfg.visibleInLaunchpad ? "success" : "neutral"}>
                          {appCfg.visibleInLaunchpad ? "Visible" : "Hidden"}
                        </StatusBadge>
                        {folderName && <StatusBadge tone="info">Folder: {folderName}</StatusBadge>}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-3">
                    <label className="inline-flex items-center gap-1.5 text-[12px] cursor-pointer">
                      <input
                        type="checkbox"
                        checked={appCfg.visibleInLaunchpad}
                        onChange={(e) =>
                          updateApp(appCfg.id, { visibleInLaunchpad: e.target.checked })
                        }
                        className="accent-[var(--accent-primary)]"
                      />
                      <span>Show in Launchpad</span>
                    </label>
                    <button
                      type="button"
                      disabled={idx === 0}
                      onClick={() => moveAppOrder(idx, -1)}
                      className={secondaryBtnClass}
                      aria-label="Move application up"
                    >
                      <ArrowUp className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      disabled={idx === orderedApps.length - 1}
                      onClick={() => moveAppOrder(idx, 1)}
                      className={secondaryBtnClass}
                      aria-label="Move application down"
                    >
                      <ArrowDown className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                  <FieldLabel label="Display Name">
                    <input
                      type="text"
                      value={appCfg.name}
                      maxLength={48}
                      onChange={(e) => updateApp(appCfg.id, { name: e.target.value })}
                      className={inputClass}
                    />
                  </FieldLabel>

                  <FieldLabel label="Category">
                    <select
                      value={appCfg.category}
                      onChange={(e) => updateApp(appCfg.id, { category: e.target.value })}
                      className={inputClass}
                    >
                      {APP_CATEGORIES.map((cat) => (
                        <option key={cat} value={cat}>
                          {cat}
                        </option>
                      ))}
                    </select>
                  </FieldLabel>

                  <FieldLabel label="Search Keywords (comma-separated)">
                    <input
                      type="text"
                      value={(appCfg.keywords || []).join(", ")}
                      onChange={(e) =>
                        updateApp(appCfg.id, {
                          keywords: e.target.value
                            .split(",")
                            .map((s) => s.trim())
                            .filter(Boolean),
                        })
                      }
                      placeholder="files, projects, developer"
                      className={inputClass}
                    />
                  </FieldLabel>
                </div>

                <FieldLabel label="Description">
                  <input
                    type="text"
                    value={appCfg.description}
                    maxLength={200}
                    onChange={(e) => updateApp(appCfg.id, { description: e.target.value })}
                    className={inputClass}
                  />
                </FieldLabel>
              </div>
            );
          })}
        </div>
      </AdminCard>
    </div>
  );
}
