import { useState } from "react";
import { Bell, Check, ChevronLeft, ChevronRight, Moon, RotateCcw, Sparkles } from "lucide-react";
import { useDesktopStore } from "../../../store/desktopStore";
import { useCmsStore } from "../../../store/cmsStore";
import { useMomentsStore } from "../../moments/store/momentsStore";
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

function PortfolioMomentsSettingsSubscreen({ onBack }) {
  const prefs = useMomentsStore((s) => s.prefs);
  const session = useMomentsStore((s) => s.session);
  const setMomentsEnabled = useMomentsStore((s) => s.setMomentsEnabled);
  const setAllowAutomatic = useMomentsStore((s) => s.setAllowAutomatic);
  const setSoundEnabled = useMomentsStore((s) => s.setSoundEnabled);
  const setFrequency = useMomentsStore((s) => s.setFrequency);
  const setCategoryEnabled = useMomentsStore((s) => s.setCategoryEnabled);
  const clearSnooze = useMomentsStore((s) => s.clearSnooze);
  const resetVisitorPreferences = useMomentsStore((s) => s.resetVisitorPreferences);
  const presentMoment = useMomentsStore((s) => s.presentMoment);
  const cmsMoments = useCmsStore((s) => s.data?.portfolioMoments?.moments || []);
  const showToast = useDesktopStore((s) => s.showToast);

  const [renderNow] = useState(() => Date.now());
  const isSnoozed =
    session.snoozedSession ||
    (typeof prefs.snoozedUntil === "number" && prefs.snoozedUntil > renderNow);

  const handleSampleMoment = () => {
    const sample =
      cmsMoments.find((m) => m.enabled && m.status === "published") || cmsMoments[0];
    if (!sample) {
      showToast("No Moments Available", "Create or publish a moment in Admin first.", { force: true });
      return;
    }
    presentMoment(sample, { manual: true, source: "settings-preview" });
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-[8px] text-[12px] font-medium text-[var(--accent-primary)] hover:bg-black/[0.05] dark:hover:bg-white/[0.08] transition-colors cursor-pointer"
        >
          <ChevronLeft className="w-3.5 h-3.5" />
          <span>Notifications</span>
        </button>
      </div>

      <SettingsHeroCard
        iconId="notifications"
        title="Portfolio Moments"
        subtitle="Control intelligent in-app discovery cards, frequency pacing, sound, and categories."
      />

      <SettingsInfoBanner tone="accent" title="Intelligent macOS Discoveries">
        Portfolio Moments occasionally surfaces non-intrusive tips, project highlights, and developer
        facts while you explore. All notifications remain strictly in-app.
      </SettingsInfoBanner>

      {isSnoozed && (
        <SettingsInfoBanner tone="neutral" title="Portfolio Moments Snoozed">
          <div className="flex items-center justify-between gap-3">
            <span>
              {session.snoozedSession
                ? "Snoozed until your next browser session."
                : "Temporarily snoozed."}
            </span>
            <button
              type="button"
              onClick={clearSnooze}
              className="px-2.5 py-1 rounded-[7px] bg-[var(--accent-primary)] text-white text-[11px] font-semibold shrink-0"
            >
              Resume Now
            </button>
          </div>
        </SettingsInfoBanner>
      )}

      <SettingsGroup title="Portfolio Moments Controls">
        <SettingsToggleRow
          iconId="notifications"
          title="Enable Portfolio Moments"
          subtitle="Show contextual discovery cards and save items in Notification Center"
          checked={prefs.enabled}
          onChange={() => setMomentsEnabled(!prefs.enabled)}
        />
        <SettingsToggleRow
          title="Allow Automatic Notifications"
          subtitle="Let the scheduler surface timely discoveries while exploring"
          checked={prefs.allowAutomatic}
          disabled={!prefs.enabled}
          onChange={() => setAllowAutomatic(!prefs.allowAutomatic)}
        />
        <SettingsToggleRow
          title="Play Subtle Sound"
          subtitle="Disabled by default; plays a soft chime when enabled"
          checked={prefs.soundEnabled}
          disabled={!prefs.enabled}
          onChange={() => setSoundEnabled(!prefs.soundEnabled)}
        />
        <SettingsSelectRow
          title="Notification Frequency"
          subtitle="Adjust pacing between automatic discoveries"
          value={prefs.frequency}
          onChange={setFrequency}
          options={[
            { value: "minimal", label: "Minimal (Occasional)" },
            { value: "balanced", label: "Balanced (Recommended)" },
            { value: "frequent", label: "Frequent" },
          ]}
        />
      </SettingsGroup>

      <SettingsGroup title="Discovery Categories">
        <SettingsToggleRow
          title="Show Project Discoveries"
          subtitle="Highlights for Jikeleza, Ek Pehal, Faceonn, and published work"
          checked={prefs.categories.project}
          disabled={!prefs.enabled}
          onChange={() => setCategoryEnabled("project", !prefs.categories.project)}
        />
        <SettingsToggleRow
          title="Show Keyboard & App Tips"
          subtitle="Spotlight shortcuts, Terminal hints, and Finder tips"
          checked={prefs.categories.tips}
          disabled={!prefs.enabled}
          onChange={() => setCategoryEnabled("tips", !prefs.categories.tips)}
        />
        <SettingsToggleRow
          title="Show Personal Discoveries"
          subtitle="Background, craft, and developer introduction cards"
          checked={prefs.categories.personal}
          disabled={!prefs.enabled}
          onChange={() => setCategoryEnabled("personal", !prefs.categories.personal)}
        />
        <SettingsToggleRow
          title="Show Engineering Insights"
          subtitle="Architecture, full-stack systems, and technical highlights"
          checked={prefs.categories.engineering}
          disabled={!prefs.enabled}
          onChange={() => setCategoryEnabled("engineering", !prefs.categories.engineering)}
        />
        <SettingsToggleRow
          title="Show Professional & Resume Suggestions"
          subtitle="Resume preview and Recruiter Mode recommendations"
          checked={prefs.categories.professional}
          disabled={!prefs.enabled}
          onChange={() => setCategoryEnabled("professional", !prefs.categories.professional)}
        />
        <SettingsToggleRow
          title="Show Rare Easter Eggs"
          subtitle="Occasional hidden Terminal and About This Mac discoveries"
          checked={prefs.categories.easterEgg}
          disabled={!prefs.enabled}
          onChange={() => setCategoryEnabled("easterEgg", !prefs.categories.easterEgg)}
        />
      </SettingsGroup>

      <SettingsGroup title="Preview & Reset">
        <SettingsRow
          title="Preview a Portfolio Moment"
          subtitle="Display a sample discovery card immediately without affecting session caps"
          right={
            <button
              type="button"
              onClick={handleSampleMoment}
              className="px-3 py-1 rounded-[7px] bg-[var(--accent-primary)] text-white text-[12px] font-medium inline-flex items-center gap-1.5 hover:brightness-110"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>Preview Card</span>
            </button>
          }
        />
        <SettingsRow
          title="Reset Discovery History & Cooldowns"
          subtitle="Clear dismissed notifications, session limits, and snooze state"
          right={
            <button
              type="button"
              onClick={() => {
                resetVisitorPreferences();
                showToast("Portfolio Moments Reset", "Visitor discovery preferences restored.");
              }}
              className="px-3 py-1 rounded-[7px] bg-black/[0.06] dark:bg-white/[0.1] hover:bg-black/[0.12] text-[12px] font-medium inline-flex items-center gap-1.5"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Reset</span>
            </button>
          }
        />
      </SettingsGroup>
    </div>
  );
}

export function NotificationsScreen({ subScreen = null, onOpenSubScreen, onBack } = {}) {
  if (subScreen === "moments") {
    return <PortfolioMomentsSettingsSubscreen onBack={onBack} />;
  }

  return <NotificationsRootScreen onOpenMoments={() => onOpenSubScreen?.("moments")} />;
}

function NotificationsRootScreen({ onOpenMoments }) {
  const momentsPrefs = useMomentsStore((s) => s.prefs);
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

      <SettingsGroup title="Portfolio Moments">
        <SettingsRow
          iconId="notifications"
          title="Portfolio Moments"
          subtitle={
            momentsPrefs.enabled
              ? momentsPrefs.allowAutomatic
                ? `Enabled · ${momentsPrefs.frequency} pacing · In-app discoveries`
                : "Enabled (Manual history only)"
              : "Disabled"
          }
          onClick={onOpenMoments}
          right={
            <div className="flex items-center gap-1.5 text-[12px] text-[var(--text-tertiary)]">
              <span>{momentsPrefs.enabled ? "On" : "Off"}</span>
              <ChevronRight className="w-4 h-4" />
            </div>
          }
        />
      </SettingsGroup>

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
