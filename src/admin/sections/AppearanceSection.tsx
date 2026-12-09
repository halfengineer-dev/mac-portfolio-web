import React, { useEffect, useState } from "react";
import { Loader2, Save } from "lucide-react";
import { ACCENT_COLORS } from "../../applications/settings/config/settingsConfig.js";
import { adminApi } from "../../services/cmsClient";
import type { AppearanceSettings, WallpaperItem } from "../../types/cms";
import {
  AdminCard,
  FieldLabel,
  ToggleSwitch,
  inputClass,
  primaryBtnClass,
} from "../components/AdminPrimitives";

export default function AppearanceSection({
  initialAppearance,
  wallpapers,
  onSaved,
  onToast,
}: {
  initialAppearance: AppearanceSettings;
  wallpapers: WallpaperItem[];
  onSaved: () => Promise<void>;
  onToast: (type: "success" | "error" | "info", msg: string) => void;
}) {
  const [form, setForm] = useState<AppearanceSettings>(initialAppearance);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setForm(initialAppearance);
  }, [initialAppearance]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await adminApi.saveAppearance(form);
      await onSaved();
      onToast("success", "Global portfolio appearance defaults saved.");
    } catch (err) {
      onToast("error", err instanceof Error ? err.message : "Failed to save appearance defaults.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={handleSave} className="space-y-6">
      <AdminCard
        title="Global Appearance & System Defaults"
        subtitle="Sets portfolio-wide defaults for new visitors while preserving each visitor's explicit local overrides in System Settings"
        actions={
          <button type="submit" disabled={saving} className={primaryBtnClass}>
            {saving ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Save className="w-3.5 h-3.5" />}
            <span>Save Defaults</span>
          </button>
        }
      >
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <FieldLabel label="Default Appearance Mode">
            <select
              value={form.defaultAppearance}
              onChange={(e) =>
                setForm({
                  ...form,
                  defaultAppearance: e.target.value as AppearanceSettings["defaultAppearance"],
                })
              }
              className={inputClass}
            >
              <option value="auto">Auto (System / Dynamic Wallpaper)</option>
              <option value="light">Light</option>
              <option value="dark">Dark</option>
            </select>
          </FieldLabel>
          <FieldLabel label="Default Wallpaper">
            <select
              value={form.defaultWallpaperId}
              onChange={(e) => setForm({ ...form, defaultWallpaperId: e.target.value })}
              className={inputClass}
            >
              {wallpapers.map((w) => (
                <option key={w.id} value={w.id}>
                  {w.name}
                </option>
              ))}
            </select>
          </FieldLabel>
          <FieldLabel label="Default Accent Color">
            <select
              value={form.defaultAccentColor}
              onChange={(e) => setForm({ ...form, defaultAccentColor: e.target.value })}
              className={inputClass}
            >
              {ACCENT_COLORS.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.label}
                </option>
              ))}
            </select>
          </FieldLabel>
          <FieldLabel label="Default Dock Position">
            <select
              value={form.dockPosition}
              onChange={(e) =>
                setForm({ ...form, dockPosition: e.target.value as AppearanceSettings["dockPosition"] })
              }
              className={inputClass}
            >
              <option value="bottom">Bottom</option>
              <option value="left">Left</option>
              <option value="right">Right</option>
            </select>
          </FieldLabel>
          <FieldLabel label={`Default Dock Size (${form.dockSize}px)`}>
            <input
              type="range"
              min={32}
              max={60}
              value={form.dockSize}
              onChange={(e) => setForm({ ...form, dockSize: Number(e.target.value) })}
              className="w-full accent-[var(--accent-primary)]"
            />
          </FieldLabel>
          <FieldLabel label={`Dock Magnification Scale (${form.dockMagnificationSize}x)`}>
            <input
              type="range"
              min={1.1}
              max={1.65}
              step={0.05}
              value={form.dockMagnificationSize}
              onChange={(e) => setForm({ ...form, dockMagnificationSize: Number(e.target.value) })}
              className="w-full accent-[var(--accent-primary)]"
            />
          </FieldLabel>
        </div>

        <div className="mt-4 space-y-4">
          <FieldLabel label="Lock Screen Message">
            <input
              type="text"
              value={form.lockScreenMessage}
              onChange={(e) => setForm({ ...form, lockScreenMessage: e.target.value })}
              className={inputClass}
            />
          </FieldLabel>
          <div className="divide-y divide-[var(--os-separator)]">
            <ToggleSwitch
              checked={form.dockMagnification}
              onChange={(dockMagnification) => setForm({ ...form, dockMagnification })}
              label="Dock Magnification Enabled by Default"
            />
            <ToggleSwitch
              checked={form.dockAutoHide}
              onChange={(dockAutoHide) => setForm({ ...form, dockAutoHide })}
              label="Dock Auto-Hide by Default"
            />
            <ToggleSwitch
              checked={form.wallpaperTinting}
              onChange={(wallpaperTinting) => setForm({ ...form, wallpaperTinting })}
              label="Allow Wallpaper Tinting in Windows"
            />
            <ToggleSwitch
              checked={form.showStartupAnimation}
              onChange={(showStartupAnimation) => setForm({ ...form, showStartupAnimation })}
              label="Show Cinematic macOS Boot & Welcome Animation"
            />
            <ToggleSwitch
              checked={form.reduceMotion}
              onChange={(reduceMotion) => setForm({ ...form, reduceMotion })}
              label="Reduce Motion by Default"
            />
          </div>
        </div>
      </AdminCard>
    </form>
  );
}
