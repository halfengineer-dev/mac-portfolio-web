import React, { useEffect, useState } from "react";
import { ArrowDown, ArrowUp, Loader2, Save } from "lucide-react";
import { adminApi } from "../../services/cmsClient";
import type { DesktopConfig, LaunchpadConfig } from "../../types/cms";
import LaunchpadSection from "./LaunchpadSection";
import {
  AdminCard,
  FieldLabel,
  StringListEditor,
  ToggleSwitch,
  inputClass,
  primaryBtnClass,
  secondaryBtnClass,
} from "../components/AdminPrimitives";

export default function DesktopSettingsSection({
  initialConfig,
  initialLaunchpad,
  onSaved,
  onToast,
}: {
  initialConfig: DesktopConfig;
  initialLaunchpad?: LaunchpadConfig;
  onSaved: () => Promise<void>;
  onToast: (type: "success" | "error" | "info", msg: string) => void;
}) {
  const [subTab, setSubTab] = useState<"desktop" | "launchpad">("desktop");
  const [cfg, setCfg] = useState<DesktopConfig>(initialConfig);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setCfg(initialConfig);
  }, [initialConfig]);

  const moveIcon = (idx: number, dir: -1 | 1) => {
    const nextIdx = idx + dir;
    if (nextIdx < 0 || nextIdx >= cfg.desktopIcons.length) return;
    const copy = [...cfg.desktopIcons];
    const [m] = copy.splice(idx, 1);
    copy.splice(nextIdx, 0, m);
    setCfg({
      ...cfg,
      desktopIcons: copy.map((item, i) => ({ ...item, order: i })),
    });
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await adminApi.saveDesktopConfig(cfg);
      await onSaved();
      onToast("success", "Desktop, Menu Bar, Widgets & Terminal configuration saved.");
    } catch (err) {
      onToast("error", err instanceof Error ? err.message : "Failed to save desktop configuration.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="inline-flex items-center p-1 rounded-[12px] bg-black/[0.05] dark:bg-white/[0.07] border border-[var(--os-separator)]">
        <button
          type="button"
          onClick={() => setSubTab("desktop")}
          className={`px-3.5 py-1.5 rounded-[9px] text-[12.5px] font-semibold transition-colors ${
            subTab === "desktop"
              ? "bg-[var(--accent-primary)] text-white shadow-xs"
              : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
          }`}
        >
          Desktop & Widgets
        </button>
        <button
          type="button"
          onClick={() => setSubTab("launchpad")}
          className={`px-3.5 py-1.5 rounded-[9px] text-[12.5px] font-semibold transition-colors ${
            subTab === "launchpad"
              ? "bg-[var(--accent-primary)] text-white shadow-xs"
              : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
          }`}
        >
          Launchpad
        </button>
      </div>

      {subTab === "launchpad" ? (
        <LaunchpadSection
          initialConfig={initialLaunchpad}
          onSaved={onSaved}
          onToast={onToast}
        />
      ) : (
        <form onSubmit={handleSave} className="space-y-6">
      <div className="flex items-center justify-between gap-3">
        <div>
          <h2 className="text-[16px] font-bold">Desktop, Menu Bar, Widgets & Terminal</h2>
          <p className="text-[12px] text-[var(--text-secondary)]">
            Configure desktop icons, Menu Bar items, widget defaults, and sandboxed Terminal welcome output.
          </p>
        </div>
        <button type="submit" disabled={saving} className={primaryBtnClass}>
          {saving ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Save className="w-3.5 h-3.5" />}
          <span>Save Desktop Config</span>
        </button>
      </div>

      <AdminCard title="Desktop Icons" subtitle="Edit labels, visibility, and order of desktop folders & files">
        <div className="space-y-2.5">
          {cfg.desktopIcons.map((icon, idx) => (
            <div
              key={icon.id}
              className="p-3 rounded-[12px] border border-[var(--os-separator)] flex flex-wrap items-center justify-between gap-3"
            >
              <div className="flex items-center gap-3 flex-1 min-w-[200px]">
                <span className="text-[11px] font-mono text-[var(--text-tertiary)] w-20">{icon.id}</span>
                <input
                  type="text"
                  value={icon.label}
                  onChange={(e) =>
                    setCfg({
                      ...cfg,
                      desktopIcons: cfg.desktopIcons.map((it, i) =>
                        i === idx ? { ...it, label: e.target.value } : it
                      ),
                    })
                  }
                  className={`${inputClass} max-w-xs`}
                />
              </div>
              <div className="flex items-center gap-2">
                <label className="inline-flex items-center gap-1.5 text-[12px] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={icon.visible}
                    onChange={(e) =>
                      setCfg({
                        ...cfg,
                        desktopIcons: cfg.desktopIcons.map((it, i) =>
                          i === idx ? { ...it, visible: e.target.checked } : it
                        ),
                      })
                    }
                    className="accent-[var(--accent-primary)]"
                  />
                  <span>Visible</span>
                </label>
                <button type="button" disabled={idx === 0} onClick={() => moveIcon(idx, -1)} className={secondaryBtnClass}>
                  <ArrowUp className="w-3.5 h-3.5" />
                </button>
                <button type="button" disabled={idx === cfg.desktopIcons.length - 1} onClick={() => moveIcon(idx, 1)} className={secondaryBtnClass}>
                  <ArrowDown className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      </AdminCard>

      <AdminCard title="Menu Bar Configuration">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
          <FieldLabel label="System / Application Name">
            <input
              type="text"
              value={cfg.menuBar.applicationName}
              onChange={(e) =>
                setCfg({ ...cfg, menuBar: { ...cfg.menuBar, applicationName: e.target.value } })
              }
              className={inputClass}
            />
          </FieldLabel>
          <FieldLabel label="Focus Indicator in Menu Bar">
            <select
              value={cfg.menuBar.showFocus}
              onChange={(e) =>
                setCfg({
                  ...cfg,
                  menuBar: {
                    ...cfg.menuBar,
                    showFocus: e.target.value as DesktopConfig["menuBar"]["showFocus"],
                  },
                })
              }
              className={inputClass}
            >
              <option value="always">Always Show</option>
              <option value="active">When Active</option>
              <option value="never">Never</option>
            </select>
          </FieldLabel>
        </div>
        <div className="divide-y divide-[var(--os-separator)]">
          {(
            [
              ["showClock", "Show Clock & Date"],
              ["showBattery", "Show Battery Indicator"],
              ["showWifi", "Show Wi-Fi Status"],
              ["showBluetooth", "Show Bluetooth Status"],
              ["showSpotlight", "Show Spotlight Search Icon"],
              ["showControlCenter", "Show Control Center Toggle"],
            ] as const
          ).map(([key, label]) => (
            <ToggleSwitch
              key={key}
              checked={Boolean(cfg.menuBar[key])}
              onChange={(val) => setCfg({ ...cfg, menuBar: { ...cfg.menuBar, [key]: val } })}
              label={label}
            />
          ))}
        </div>
      </AdminCard>

      <AdminCard title="Desktop Widgets" subtitle="Default widget visibility and displayed weather city (never tracks visitor GPS)">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
          <FieldLabel label="Weather Widget Displayed City">
            <input
              type="text"
              value={cfg.widgets.weather.city}
              onChange={(e) =>
                setCfg({
                  ...cfg,
                  widgets: {
                    ...cfg.widgets,
                    weather: { ...cfg.widgets.weather, city: e.target.value },
                  },
                })
              }
              className={inputClass}
            />
          </FieldLabel>
        </div>
        <div className="divide-y divide-[var(--os-separator)]">
          {(
            [
              ["clock", "Show Clock Widget"],
              ["weather", "Show Weather Widget"],
              ["terminal", "Show Terminal Widget"],
              ["music", "Show Music Widget"],
            ] as const
          ).map(([id, label]) => (
            <ToggleSwitch
              key={id}
              checked={Boolean(cfg.widgets[id]?.visible)}
              onChange={(visible) =>
                setCfg({
                  ...cfg,
                  widgets: {
                    ...cfg.widgets,
                    [id]: { ...cfg.widgets[id], visible },
                  },
                })
              }
              label={label}
            />
          ))}
        </div>
      </AdminCard>

      <AdminCard title="Terminal Welcome & Prompt Configuration" subtitle="Controls sandboxed demo terminal messages (never executes server commands)">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <FieldLabel label="Prompt Username">
            <input
              type="text"
              value={cfg.terminal.promptUsername}
              onChange={(e) =>
                setCfg({ ...cfg, terminal: { ...cfg.terminal, promptUsername: e.target.value } })
              }
              className={inputClass}
            />
          </FieldLabel>
          <FieldLabel label="Prompt Hostname">
            <input
              type="text"
              value={cfg.terminal.promptHost}
              onChange={(e) =>
                setCfg({ ...cfg, terminal: { ...cfg.terminal, promptHost: e.target.value } })
              }
              className={inputClass}
            />
          </FieldLabel>
          <FieldLabel label="Widget Welcome Output">
            <input
              type="text"
              value={cfg.terminal.welcomeOutput}
              onChange={(e) =>
                setCfg({ ...cfg, terminal: { ...cfg.terminal, welcomeOutput: e.target.value } })
              }
              className={inputClass}
            />
          </FieldLabel>
          <FieldLabel label="Widget Subtext">
            <input
              type="text"
              value={cfg.terminal.welcomeSubtext}
              onChange={(e) =>
                setCfg({ ...cfg, terminal: { ...cfg.terminal, welcomeSubtext: e.target.value } })
              }
              className={inputClass}
            />
          </FieldLabel>
        </div>
        <div className="space-y-4 mt-4">
          <FieldLabel label="Full Terminal Window Banner Title">
            <input
              type="text"
              value={cfg.terminal.bannerTitle}
              onChange={(e) =>
                setCfg({ ...cfg, terminal: { ...cfg.terminal, bannerTitle: e.target.value } })
              }
              className={inputClass}
            />
          </FieldLabel>
          <FieldLabel label="Help Text">
            <textarea
              rows={2}
              value={cfg.terminal.helpText}
              onChange={(e) =>
                setCfg({ ...cfg, terminal: { ...cfg.terminal, helpText: e.target.value } })
              }
              className={inputClass}
            />
          </FieldLabel>
          <StringListEditor
            label="Supported Demo Commands Highlighted to Visitors"
            items={cfg.terminal.demoCommands || []}
            onChange={(demoCommands) =>
              setCfg({ ...cfg, terminal: { ...cfg.terminal, demoCommands } })
            }
          />
        </div>
      </AdminCard>
        </form>
      )}
    </div>
  );
}
