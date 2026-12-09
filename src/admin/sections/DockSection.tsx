import { useEffect, useState } from "react";
import { ArrowDown, ArrowUp, Image as ImageIcon, Loader2, Save, ShieldCheck } from "lucide-react";
import { adminApi } from "../../services/cmsClient";
import type { DockAppConfig } from "../../types/cms";
import {
  AdminCard,
  StatusBadge,
  inputClass,
  primaryBtnClass,
  secondaryBtnClass,
} from "../components/AdminPrimitives";
import MediaPickerModal from "../components/MediaPickerModal";

export default function DockSection({
  initialApps,
  onSaved,
  onToast,
}: {
  initialApps: DockAppConfig[];
  onSaved: () => Promise<void>;
  onToast: (type: "success" | "error" | "info", msg: string) => void;
}) {
  const [apps, setApps] = useState<DockAppConfig[]>(initialApps);
  const [saving, setSaving] = useState(false);
  const [pickerAppId, setPickerAppId] = useState<string | null>(null);

  useEffect(() => {
    setApps(initialApps);
  }, [initialApps]);

  const move = (idx: number, dir: -1 | 1) => {
    const nextIdx = idx + dir;
    if (nextIdx < 0 || nextIdx >= apps.length) return;
    const copy = [...apps];
    const [m] = copy.splice(idx, 1);
    copy.splice(nextIdx, 0, m);
    setApps(copy.map((a, i) => ({ ...a, dockOrder: i })));
  };

  const updateApp = (id: string, patch: Partial<DockAppConfig>) => {
    setApps((prev) => prev.map((a) => (a.id === id ? { ...a, ...patch } : a)));
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      await adminApi.saveDock(apps);
      await onSaved();
      onToast("success", "Dock applications & ordering saved.");
    } catch (err) {
      onToast("error", err instanceof Error ? err.message : "Failed to save Dock configuration.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <AdminCard
        title="Dock & Application Registry"
        subtitle="Control visibility, labels, icons, and Dock ordering for registered macOS portfolio applications"
        actions={
          <button type="button" onClick={handleSave} disabled={saving} className={primaryBtnClass}>
            {saving ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Save className="w-3.5 h-3.5" />}
            <span>Save Dock Configuration</span>
          </button>
        }
      >
        <div className="mb-4 p-3 rounded-[12px] bg-sky-500/8 border border-sky-500/20 flex items-center gap-2.5 text-[12px]">
          <ShieldCheck className="w-4 h-4 text-sky-500 shrink-0" />
          <span>
            Only applications verified in the portfolio registry are permitted. Jikeleza & Swairaj preserve their isolated mobile preview configuration.
          </span>
        </div>

        <div className="space-y-2.5">
          {apps.map((app, idx) => (
            <div
              key={app.id}
              className="p-3.5 rounded-[14px] border border-[var(--os-separator)] bg-black/[0.02] dark:bg-white/[0.03] grid grid-cols-1 lg:grid-cols-12 gap-3 items-center"
            >
              <div className="lg:col-span-4 flex items-center gap-3 min-w-0">
                <img
                  src={app.icon || "/images/finder.png"}
                  alt=""
                  className="w-9 h-9 rounded-[9px] object-contain shrink-0"
                />
                <div className="min-w-0 flex-1">
                  <input
                    type="text"
                    value={app.name}
                    onChange={(e) => updateApp(app.id, { name: e.target.value })}
                    className={`${inputClass} py-1 font-semibold`}
                  />
                  <div className="flex items-center gap-2 mt-1">
                    <span className="text-[10.5px] font-mono text-[var(--text-tertiary)]">
                      id: {app.id}
                    </span>
                    <StatusBadge tone={app.visibleInDock ? "success" : "neutral"}>
                      {app.visibleInDock ? "In Dock" : "Hidden"}
                    </StatusBadge>
                  </div>
                </div>
              </div>

              <div className="lg:col-span-4 flex items-center gap-2">
                <input
                  type="text"
                  value={app.icon || ""}
                  onChange={(e) => updateApp(app.id, { icon: e.target.value })}
                  placeholder={app.customIcon ? `Dynamic (${app.customIcon})` : "/images/..."}
                  className={`${inputClass} py-1.5 text-[12px]`}
                />
                <button
                  type="button"
                  onClick={() => setPickerAppId(app.id)}
                  className={secondaryBtnClass}
                  title="Pick custom icon"
                >
                  <ImageIcon className="w-3.5 h-3.5" />
                </button>
              </div>

              <div className="lg:col-span-2 flex flex-wrap gap-3 text-[12px]">
                <label className="inline-flex items-center gap-1.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={app.visibleInDock}
                    onChange={(e) => updateApp(app.id, { visibleInDock: e.target.checked })}
                    className="accent-[var(--accent-primary)]"
                  />
                  <span>Show in Dock</span>
                </label>
                <label className="inline-flex items-center gap-1.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={app.defaultLaunch}
                    onChange={(e) => updateApp(app.id, { defaultLaunch: e.target.checked })}
                    className="accent-[var(--accent-primary)]"
                  />
                  <span>Auto-launch</span>
                </label>
              </div>

              <div className="lg:col-span-2 flex items-center justify-end gap-1.5">
                <button
                  type="button"
                  disabled={idx === 0}
                  onClick={() => move(idx, -1)}
                  className={secondaryBtnClass}
                  aria-label="Move left/up"
                >
                  <ArrowUp className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  disabled={idx === apps.length - 1}
                  onClick={() => move(idx, 1)}
                  className={secondaryBtnClass}
                  aria-label="Move right/down"
                >
                  <ArrowDown className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      </AdminCard>

      <MediaPickerModal
        open={Boolean(pickerAppId)}
        onClose={() => setPickerAppId(null)}
        onSelect={(url) => {
          if (pickerAppId) updateApp(pickerAppId, { icon: url });
        }}
      />
    </div>
  );
}
