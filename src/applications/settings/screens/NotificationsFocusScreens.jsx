import { useState } from "react";
import { Bell, Check, Moon } from "lucide-react";
import { useDesktopStore } from "../../../store/desktopStore";
import {
  FOCUS_PRESETS,
  NOTIFICATION_APP_META,
} from "../config/settingsConfig";
import {
  SettingsGroup,
  SettingsHeroCard,
  SettingsInfoBanner,
  SettingsRow,
  SettingsSelectRow,
  SettingsToggleRow,
} from "../components/SettingsPrimitives";

export function NotificationsScreen() {
  const notificationsEnabled = useDesktopStore((s) => s.notificationsEnabled);
  const setNotificationsEnabled = useDesktopStore((s) => s.setNotificationsEnabled);
  const notificationPreviews = useDesktopStore((s) => s.notificationPreviews);
  const setNotificationPreviews = useDesktopStore((s) => s.setNotificationPreviews);
  const notificationSounds = useDesktopStore((s) => s.notificationSounds);
  const setNotificationSounds = useDesktopStore((s) => s.setNotificationSounds);
  const notificationApps = useDesktopStore((s) => s.notificationApps);
  const updateNotificationAppPref = useDesktopStore((s) => s.updateNotificationAppPref);
  const focusMode = useDesktopStore((s) => s.focusMode);
  const showToast = useDesktopStore((s) => s.showToast);

  const [selectedAppId, setSelectedAppId] = useState(NOTIFICATION_APP_META[0].id);
  const selectedAppMeta =
    NOTIFICATION_APP_META.find((a) => a.id === selectedAppId) ||
    NOTIFICATION_APP_META[0];
  const selectedPref = notificationApps?.[selectedAppId] || {
    allow: true,
    style: "banners",
    sounds: true,
    badges: true,
    previews: "always",
  };

  const triggerTest = () => {
    if (!notificationsEnabled || !selectedPref.allow || selectedPref.style === "none") {
      showToast(
        "Notification Blocked",
        `Notifications are currently muted for ${selectedAppMeta.name}.`,
        { force: true }
      );
      return;
    }
    if (focusMode === "dnd" || focusMode === "sleep") {
      showToast(
        "Silenced by Focus",
        `Focus (${focusMode.toUpperCase()}) silenced this alert from ${selectedAppMeta.name}.`,
        { force: true }
      );
      return;
    }
    showToast(
      `${selectedAppMeta.name} Notification`,
      "Live simulated notification delivered through Notification Center.",
      { appId: selectedAppId }
    );
  };

  return (
    <div className="space-y-4">
      <SettingsHeroCard
        iconId="notifications"
        title="Notifications"
        subtitle="Manage simulated desktop banners, Calendar reminders, Notification Center previews, and per-app alert styles."
      />

      {focusMode !== "off" && (
        <SettingsInfoBanner tone="accent" title="Focus Mode Active">
          <strong>{FOCUS_PRESETS.find((p) => p.id === focusMode)?.name || focusMode}</strong> is
          currently filtering incoming notifications.
        </SettingsInfoBanner>
      )}

      <SettingsGroup title="Global Notification Controls">
        <SettingsToggleRow
          title="Allow Portfolio Notifications"
          subtitle="Master switch for system banners and Calendar reminders"
          checked={notificationsEnabled}
          onChange={() => setNotificationsEnabled(!notificationsEnabled)}
        />
        <SettingsSelectRow
          title="Show Previews"
          subtitle="Control whether notification body details appear in banners and Notification Center"
          value={notificationPreviews}
          onChange={setNotificationPreviews}
          options={[
            { value: "always", label: "Always" },
            { value: "unlocked", label: "When Unlocked" },
            { value: "never", label: "Never (Hide Content)" },
          ]}
        />
        <SettingsToggleRow
          title="Play Sound for Notifications"
          checked={notificationSounds}
          onChange={() => setNotificationSounds(!notificationSounds)}
        />
        <SettingsRow
          title="Test Simulated Notification"
          subtitle={`Verify live alert delivery for ${selectedAppMeta.name}`}
          right={
            <button
              type="button"
              onClick={triggerTest}
              className="px-3 py-1 rounded-[7px] bg-[var(--accent-primary)] text-white text-[12px] font-medium inline-flex items-center gap-1.5 hover:brightness-110"
            >
              <Bell className="w-3.5 h-3.5" />
              <span>Send Test</span>
            </button>
          }
        />
      </SettingsGroup>

      <SettingsGroup title="Application Notifications">
        <div className="p-2 grid grid-cols-2 sm:grid-cols-3 gap-1.5">
          {NOTIFICATION_APP_META.map((app) => {
            const pref = notificationApps?.[app.id];
            const active = selectedAppId === app.id;
            return (
              <button
                key={app.id}
                type="button"
                onClick={() => setSelectedAppId(app.id)}
                className={`flex items-center gap-2 px-2.5 py-2 rounded-[9px] text-left transition-colors ${
                  active
                    ? "bg-[var(--accent-primary)] text-white"
                    : "hover:bg-black/[0.05] dark:hover:bg-white/[0.07]"
                }`}
              >
                <img
                  src={app.icon}
                  alt=""
                  className="w-6 h-6 rounded-[6px] object-contain shrink-0"
                />
                <div className="min-w-0">
                  <div className="text-[12px] font-medium truncate">{app.name}</div>
                  <div
                    className={`text-[10px] truncate ${
                      active ? "text-white/80" : "text-[var(--text-tertiary)]"
                    }`}
                  >
                    {pref?.allow ? pref.style : "Off"}
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </SettingsGroup>

      <SettingsGroup title={`${selectedAppMeta.name} Preferences`}>
        <SettingsToggleRow
          title="Allow Notifications"
          subtitle={selectedAppMeta.desc}
          checked={Boolean(selectedPref.allow)}
          disabled={!notificationsEnabled}
          onChange={() =>
            updateNotificationAppPref(selectedAppId, { allow: !selectedPref.allow })
          }
        />
        <SettingsSelectRow
          title="Alert Style"
          value={selectedPref.style}
          onChange={(style) => updateNotificationAppPref(selectedAppId, { style })}
          options={[
            { value: "banners", label: "Banners" },
            { value: "alerts", label: "Persistent Alerts" },
            { value: "none", label: "None" },
          ]}
        />
        <SettingsToggleRow
          title="Badge Application Icon"
          checked={Boolean(selectedPref.badges)}
          onChange={() =>
            updateNotificationAppPref(selectedAppId, { badges: !selectedPref.badges })
          }
        />
        <SettingsToggleRow
          title="Play Sound for App"
          checked={Boolean(selectedPref.sounds)}
          onChange={() =>
            updateNotificationAppPref(selectedAppId, { sounds: !selectedPref.sounds })
          }
        />
        <SettingsSelectRow
          title="Notification Previews"
          value={selectedPref.previews}
          onChange={(previews) => updateNotificationAppPref(selectedAppId, { previews })}
          options={[
            { value: "always", label: "Always" },
            { value: "unlocked", label: "When Unlocked" },
            { value: "never", label: "Never" },
          ]}
        />
      </SettingsGroup>
    </div>
  );
}

export function FocusScreen() {
  const focusMode = useDesktopStore((s) => s.focusMode);
  const setActiveFocusDirect = useDesktopStore((s) => s.setActiveFocusDirect);
  const focusShowInMenuBar = useDesktopStore((s) => s.focusShowInMenuBar);
  const setFocusShowInMenuBar = useDesktopStore((s) => s.setFocusShowInMenuBar);
  const focusAllowedApps = useDesktopStore((s) => s.focusAllowedApps);
  const toggleFocusAllowedApp = useDesktopStore((s) => s.toggleFocusAllowedApp);

  const [editingPresetId, setEditingPresetId] = useState(
    focusMode !== "off" ? focusMode : "work"
  );
  const activePreset =
    FOCUS_PRESETS.find((p) => p.id === editingPresetId) || FOCUS_PRESETS[0];
  const allowedList = focusAllowedApps?.[activePreset.id] || [];

  return (
    <div className="space-y-4">
      <SettingsHeroCard
        iconId="focus"
        title="Focus"
        subtitle="Silence distractions and control which simulated portfolio notifications appear while you explore."
      />

      <SettingsGroup title="Active Focus">
        <SettingsToggleRow
          iconId="focus"
          title="Enable Focus Mode"
          subtitle={
            focusMode === "off"
              ? "All allowed notifications are delivered normally"
              : `${FOCUS_PRESETS.find((p) => p.id === focusMode)?.name || focusMode} is currently active`
          }
          checked={focusMode !== "off"}
          onChange={() =>
            setActiveFocusDirect(focusMode === "off" ? editingPresetId : "off")
          }
        />
        <SettingsToggleRow
          title="Show Focus Status in Menu Bar"
          subtitle="Displays the Focus moon indicator next to Control Center"
          checked={focusShowInMenuBar}
          onChange={() => setFocusShowInMenuBar(!focusShowInMenuBar)}
        />
      </SettingsGroup>

      <SettingsGroup title="Focus Presets">
        {FOCUS_PRESETS.map((preset) => {
          const isActive = focusMode === preset.id;
          const isEditing = editingPresetId === preset.id;
          return (
            <SettingsRow
              key={preset.id}
              title={preset.name}
              subtitle={preset.desc}
              onClick={() => setEditingPresetId(preset.id)}
              right={
                <div className="flex items-center gap-2">
                  <span
                    className="w-6 h-6 rounded-full flex items-center justify-center text-white"
                    style={{ backgroundColor: preset.color }}
                  >
                    <Moon className="w-3.5 h-3.5" />
                  </span>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      setEditingPresetId(preset.id);
                      setActiveFocusDirect(isActive ? "off" : preset.id);
                    }}
                    className={`px-2.5 py-1 rounded-[7px] text-[11.5px] font-semibold transition-colors ${
                      isActive
                        ? "bg-[var(--accent-primary)] text-white"
                        : "bg-black/[0.06] dark:bg-white/[0.1] hover:bg-black/[0.12]"
                    }`}
                  >
                    {isActive ? "On" : isEditing ? "Turn On" : "Select"}
                  </button>
                </div>
              }
            />
          );
        })}
      </SettingsGroup>

      <SettingsGroup
        title={`Allowed Notifications During ${activePreset.name}`}
        footer={
          activePreset.id === "dnd" || activePreset.id === "sleep"
            ? `${activePreset.name} silences all non-critical notifications by design.`
            : "Choose which portfolio apps can still deliver banners while this Focus mode is active."
        }
      >
        {NOTIFICATION_APP_META.map((app) => {
          const allowed = allowedList.includes(app.id);
          const lockedSilent = activePreset.id === "dnd" || activePreset.id === "sleep";
          return (
            <SettingsRow
              key={app.id}
              title={app.name}
              subtitle={app.desc}
              onClick={
                lockedSilent
                  ? undefined
                  : () => toggleFocusAllowedApp(activePreset.id, app.id)
              }
              right={
                lockedSilent ? (
                  <span className="text-[11px] text-[var(--text-tertiary)]">Silenced</span>
                ) : (
                  <span
                    className={`w-5 h-5 rounded-full border flex items-center justify-center ${
                      allowed
                        ? "bg-[var(--accent-primary)] border-[var(--accent-primary)] text-white"
                        : "border-[var(--os-separator)]"
                    }`}
                  >
                    {allowed && <Check className="w-3 h-3" strokeWidth={3} />}
                  </span>
                )
              }
            />
          );
        })}
      </SettingsGroup>
    </div>
  );
}
