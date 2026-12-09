import { useState } from "react";
import { RotateCcw, Trash2, X } from "lucide-react";
import {
  FONT_FAMILIES,
  PROMPT_STYLES,
  TERMINAL_THEMES,
} from "../config/terminal.config.js";

export default function TerminalSettings({
  settings,
  onUpdateSetting,
  onResetSettings,
  onClearHistory,
  onResetVfs,
  onClose,
}) {
  const [confirmResetVfs, setConfirmResetVfs] = useState(false);

  return (
    <div className="absolute inset-0 z-30 flex justify-end bg-black/35 backdrop-blur-xs">
      <div className="w-full max-w-[350px] h-full tahoe-glass-elevated border-l border-[var(--glass-border)] flex flex-col overflow-hidden text-[12.5px]">
        {/* Header */}
        <div className="px-4 py-3 border-b border-[var(--os-separator)] flex items-center justify-between shrink-0">
          <div>
            <h3 className="font-semibold text-[13.5px]">Terminal Settings</h3>
            <p className="text-[11px] opacity-65">Profiles, typography & shell behavior</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Terminal Settings"
            className="w-7 h-7 rounded-full hover:bg-black/8 dark:hover:bg-white/12 flex items-center justify-center"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Scrollable Sections */}
        <div className="flex-1 overflow-y-auto os-scroll p-4 space-y-5">
          {/* Theme Presets */}
          <section className="space-y-2">
            <h4 className="text-[11px] font-semibold uppercase tracking-wider opacity-60">
              Theme Presets
            </h4>
            <div className="grid grid-cols-3 gap-1.5">
              {Object.values(TERMINAL_THEMES).map((preset) => {
                const active = settings.themeId === preset.id;
                return (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => onUpdateSetting("themeId", preset.id)}
                    className={`p-2 rounded-[9px] border text-left transition-all ${
                      active
                        ? "border-[#007aff] ring-1 ring-[#007aff]"
                        : "border-[var(--os-separator)] hover:border-white/30"
                    }`}
                    style={{ backgroundColor: preset.background, color: preset.foreground }}
                  >
                    <div className="flex items-center gap-1 mb-1">
                      <span className="w-2 h-2 rounded-full" style={{ backgroundColor: preset.prompt }} />
                      <span className="w-2 h-2 rounded-full" style={{ backgroundColor: preset.directory }} />
                      <span className="w-2 h-2 rounded-full" style={{ backgroundColor: preset.error }} />
                    </div>
                    <div className="text-[10.5px] font-medium truncate">{preset.name}</div>
                  </button>
                );
              })}
            </div>
          </section>

          {/* Appearance */}
          <section className="space-y-3 pt-2 border-t border-[var(--os-separator)]">
            <h4 className="text-[11px] font-semibold uppercase tracking-wider opacity-60">
              Appearance & Typography
            </h4>

            <div>
              <div className="flex justify-between text-[11.5px] mb-1">
                <span>Background Opacity</span>
                <span className="font-mono opacity-70">{Math.round(settings.opacity * 100)}%</span>
              </div>
              <input
                type="range"
                min={0.5}
                max={1}
                step={0.02}
                value={settings.opacity}
                onChange={(e) => onUpdateSetting("opacity", Number(e.target.value))}
                className="w-full accent-[#007aff]"
              />
            </div>

            <label className="block space-y-1">
              <span className="text-[11.5px]">Font Family</span>
              <select
                value={settings.fontFamily}
                onChange={(e) => onUpdateSetting("fontFamily", e.target.value)}
                className="w-full px-2.5 py-1.5 rounded-[8px] border border-[var(--os-separator)] bg-black/5 dark:bg-white/10 text-[12px] outline-none"
              >
                {FONT_FAMILIES.map((f) => (
                  <option key={f.id} value={f.value}>
                    {f.label}
                  </option>
                ))}
              </select>
            </label>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <div className="flex justify-between text-[11.5px] mb-1">
                  <span>Font Size</span>
                  <span className="font-mono opacity-70">{settings.fontSize}px</span>
                </div>
                <input
                  type="range"
                  min={11}
                  max={18}
                  step={1}
                  value={settings.fontSize}
                  onChange={(e) => onUpdateSetting("fontSize", Number(e.target.value))}
                  className="w-full accent-[#007aff]"
                />
              </div>

              <div>
                <div className="flex justify-between text-[11.5px] mb-1">
                  <span>Line Spacing</span>
                  <span className="font-mono opacity-70">{settings.lineHeight}</span>
                </div>
                <input
                  type="range"
                  min={1.3}
                  max={1.85}
                  step={0.05}
                  value={settings.lineHeight}
                  onChange={(e) => onUpdateSetting("lineHeight", Number(e.target.value))}
                  className="w-full accent-[#007aff]"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <label className="block space-y-1">
                <span className="text-[11.5px]">Font Weight</span>
                <select
                  value={settings.fontWeight}
                  onChange={(e) => onUpdateSetting("fontWeight", e.target.value)}
                  className="w-full px-2 py-1.5 rounded-[8px] border border-[var(--os-separator)] bg-black/5 dark:bg-white/10 text-[12px]"
                >
                  <option value="400">Regular (400)</option>
                  <option value="500">Medium (500)</option>
                  <option value="600">Semibold (600)</option>
                </select>
              </label>

              <label className="block space-y-1">
                <span className="text-[11.5px]">Cursor Style</span>
                <select
                  value={settings.cursorStyle}
                  onChange={(e) => onUpdateSetting("cursorStyle", e.target.value)}
                  className="w-full px-2 py-1.5 rounded-[8px] border border-[var(--os-separator)] bg-black/5 dark:bg-white/10 text-[12px]"
                >
                  <option value="block">Block</option>
                  <option value="bar">Vertical Bar</option>
                  <option value="underline">Underline</option>
                </select>
              </label>
            </div>

            <div className="grid grid-cols-3 gap-2 text-[11px]">
              <label className="flex flex-col gap-1">
                <span>Text</span>
                <input
                  type="color"
                  value={settings.customForeground || TERMINAL_THEMES[settings.themeId]?.foreground || "#E6EAF0"}
                  onChange={(e) => onUpdateSetting("customForeground", e.target.value)}
                  className="w-full h-7 rounded cursor-pointer bg-transparent"
                />
              </label>
              <label className="flex flex-col gap-1">
                <span>Background</span>
                <input
                  type="color"
                  value={settings.customBackground || TERMINAL_THEMES[settings.themeId]?.background || "#111318"}
                  onChange={(e) => onUpdateSetting("customBackground", e.target.value)}
                  className="w-full h-7 rounded cursor-pointer bg-transparent"
                />
              </label>
              <div className="flex flex-col justify-end">
                <button
                  type="button"
                  onClick={() => {
                    onUpdateSetting("customForeground", "");
                    onUpdateSetting("customBackground", "");
                    onUpdateSetting("customSelection", "");
                  }}
                  className="h-7 px-2 rounded border border-[var(--os-separator)] hover:bg-black/8 dark:hover:bg-white/10 text-[10.5px]"
                >
                  Reset Colors
                </button>
              </div>
            </div>

            <ToggleRow
              label="Cursor Blink"
              checked={settings.cursorBlink}
              onChange={(v) => onUpdateSetting("cursorBlink", v)}
            />
          </section>

          {/* Behavior */}
          <section className="space-y-2.5 pt-2 border-t border-[var(--os-separator)]">
            <h4 className="text-[11px] font-semibold uppercase tracking-wider opacity-60">
              Shell Behavior
            </h4>

            <label className="block space-y-1">
              <span className="text-[11.5px]">Prompt Style</span>
              <select
                value={settings.promptStyle}
                onChange={(e) => onUpdateSetting("promptStyle", e.target.value)}
                className="w-full px-2.5 py-1.5 rounded-[8px] border border-[var(--os-separator)] bg-black/5 dark:bg-white/10 text-[12px]"
              >
                {PROMPT_STYLES.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.label}
                  </option>
                ))}
              </select>
            </label>

            <label className="block space-y-1">
              <span className="text-[11.5px]">Default Working Directory</span>
              <select
                value={settings.defaultCwd}
                onChange={(e) => onUpdateSetting("defaultCwd", e.target.value)}
                className="w-full px-2.5 py-1.5 rounded-[8px] border border-[var(--os-separator)] bg-black/5 dark:bg-white/10 text-[12px]"
              >
                <option value="/Users/sourav">~ (/Users/sourav)</option>
                <option value="/Users/sourav/Projects">~/Projects</option>
                <option value="/Users/sourav/Desktop">~/Desktop</option>
              </select>
            </label>

            <ToggleRow
              label="Restore Previous Session"
              checked={settings.restoreSession}
              onChange={(v) => onUpdateSetting("restoreSession", v)}
            />
            <ToggleRow
              label="Persistent Command History"
              checked={settings.persistentHistory}
              onChange={(v) => onUpdateSetting("persistentHistory", v)}
            />
            <ToggleRow
              label="Tab Autocomplete"
              checked={settings.autocomplete}
              onChange={(v) => onUpdateSetting("autocomplete", v)}
            />
            <ToggleRow
              label="Terminal Sound Effects"
              checked={settings.soundEffects}
              onChange={(v) => onUpdateSetting("soundEffects", v)}
            />
            <ToggleRow
              label="Reduced Motion"
              checked={settings.reducedMotion}
              onChange={(v) => onUpdateSetting("reducedMotion", v)}
            />
          </section>

          {/* Maintenance */}
          <section className="space-y-2 pt-2 border-t border-[var(--os-separator)]">
            <h4 className="text-[11px] font-semibold uppercase tracking-wider opacity-60">
              Data & Reset
            </h4>

            <div className="flex flex-col gap-2">
              <button
                type="button"
                onClick={onClearHistory}
                className="w-full px-3 py-1.5 rounded-[8px] border border-[var(--os-separator)] hover:bg-black/6 dark:hover:bg-white/10 flex items-center justify-center gap-1.5 text-[12px]"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Clear Command History</span>
              </button>

              {!confirmResetVfs ? (
                <button
                  type="button"
                  onClick={() => setConfirmResetVfs(true)}
                  className="w-full px-3 py-1.5 rounded-[8px] border border-red-500/35 text-red-500 hover:bg-red-500/10 flex items-center justify-center gap-1.5 text-[12px]"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Reset Virtual Filesystem</span>
                </button>
              ) : (
                <div className="p-2.5 rounded-[9px] border border-red-500/40 bg-red-500/10 space-y-2">
                  <p className="text-[11px]">
                    Restore original portfolio files and discard created files?
                  </p>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        onResetVfs();
                        setConfirmResetVfs(false);
                      }}
                      className="flex-1 py-1 rounded bg-red-500 text-white text-[11px] font-medium"
                    >
                      Confirm Reset
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmResetVfs(false)}
                      className="flex-1 py-1 rounded bg-black/10 dark:bg-white/15 text-[11px]"
                    >
                      Cancel
                    </button>
                  </div>
                </div>
              )}

              <button
                type="button"
                onClick={onResetSettings}
                className="w-full px-3 py-1.5 rounded-[8px] opacity-75 hover:opacity-100 text-[11.5px]"
              >
                Restore Default Appearance Settings
              </button>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}

function ToggleRow({ label, checked, onChange }) {
  return (
    <label className="flex items-center justify-between gap-2 cursor-pointer py-0.5">
      <span className="text-[12px]">{label}</span>
      <input
        type="checkbox"
        checked={Boolean(checked)}
        onChange={(e) => onChange(e.target.checked)}
        className="w-4 h-4 accent-[#007aff] rounded cursor-pointer"
      />
    </label>
  );
}
