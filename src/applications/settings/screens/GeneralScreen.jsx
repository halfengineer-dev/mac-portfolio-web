import { useMemo, useState } from "react";
import {
  Check,
  CheckCircle2,
  Copy,
  ExternalLink,
  RefreshCw,
  RotateCcw,
  Share2,
} from "lucide-react";
import { techStack } from "#constants";
import { OWNER_PROFILE } from "../../../constants/systemData";
import { useDesktopStore } from "../../../store/desktopStore";
import {
  GENERAL_SUBSCREENS,
  getSubScreenMeta,
} from "../config/settingsConfig";
import {
  SettingsGroup,
  SettingsHeroCard,
  SettingsInfoBanner,
  SettingsNavRow,
  SettingsRow,
  SettingsSelectRow,
  SettingsToggleRow,
} from "../components/SettingsPrimitives";

function AboutSubScreen() {
  const openWindow = useDesktopStore((s) => s.openWindow);
  const allSkills = useMemo(
    () => techStack.flatMap((group) => group.items),
    []
  );

  return (
    <div className="space-y-4">
      <SettingsHeroCard
        iconId="about"
        title={OWNER_PROFILE.name}
        subtitle="Software Engineer · Full Stack Developer · Mobile Application Developer · Blockchain Developer"
        badge="Portfolio v2.4"
      />

      <SettingsGroup title="Portfolio Environment">
        <SettingsRow
          title="Simulated OS"
          right={<span className="text-[12.5px] text-[var(--text-secondary)]">macOS Tahoe-Inspired Portfolio Desktop</span>}
        />
        <SettingsRow
          title="Portfolio Version"
          right={<span className="text-[12.5px] text-[var(--text-secondary)]">{OWNER_PROFILE.portfolioVersion}</span>}
        />
        <SettingsRow
          title="Location & Timezone"
          right={
            <span className="text-[12.5px] text-[var(--text-secondary)]">
              {OWNER_PROFILE.location} ({OWNER_PROFILE.timezone})
            </span>
          }
        />
        <SettingsRow
          title="Availability"
          right={<span className="text-[12.5px] text-[var(--text-secondary)]">{OWNER_PROFILE.availability}</span>}
        />
        <SettingsRow
          title="Portfolio Website"
          right={
            <a
              href={OWNER_PROFILE.website}
              target="_blank"
              rel="noopener noreferrer"
              className="text-[12.5px] text-[var(--accent-primary)] hover:underline inline-flex items-center gap-1"
            >
              <span>{OWNER_PROFILE.website.replace(/^https?:\/\//, "")}</span>
              <ExternalLink className="w-3 h-3" />
            </a>
          }
        />
      </SettingsGroup>

      <SettingsGroup title="Technologies & Core Skills">
        <div className="p-3.5 flex flex-wrap gap-1.5">
          {allSkills.map((skill) => (
            <span
              key={skill}
              className="px-2.5 py-1 rounded-full text-[11.5px] font-medium bg-black/[0.055] dark:bg-white/[0.08] border border-[var(--os-separator)]"
            >
              {skill}
            </span>
          ))}
        </div>
      </SettingsGroup>

      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => openWindow("resume")}
          className="px-3.5 py-1.5 rounded-[8px] bg-[var(--accent-primary)] text-white text-[12.5px] font-medium hover:brightness-110 transition-all"
        >
          View Resume
        </button>
        <button
          type="button"
          onClick={() =>
            openWindow("finder", null, {
              finderLocation: "work",
              finderFolderId: null,
              recentLabel: "Projects",
            })
          }
          className="px-3.5 py-1.5 rounded-[8px] border border-[var(--os-separator)] bg-black/[0.04] dark:bg-white/[0.07] text-[12.5px] font-medium hover:bg-black/[0.08] dark:hover:bg-white/[0.12] transition-colors"
        >
          Browse Projects in Finder
        </button>
      </div>
    </div>
  );
}

function SoftwareUpdateSubScreen() {
  const automaticUpdates = useDesktopStore((s) => s.automaticUpdates);
  const setAutomaticUpdates = useDesktopStore((s) => s.setAutomaticUpdates);
  const autoUpdateCheckedAt = useDesktopStore((s) => s.autoUpdateCheckedAt);
  const markUpdateChecked = useDesktopStore((s) => s.markUpdateChecked);
  const showToast = useDesktopStore((s) => s.showToast);
  const [checking, setChecking] = useState(false);

  const handleCheck = () => {
    setChecking(true);
    setTimeout(() => {
      markUpdateChecked();
      setChecking(false);
      showToast("Software Update", "Portfolio Desktop v2.4 is up to date.", {
        appId: "systemSettings",
      });
    }, 650);
  };

  return (
    <div className="space-y-4">
      <SettingsHeroCard
        iconId="softwareUpdate"
        title="Software Update"
        subtitle="Simulated portfolio release status and build information."
      />

      <SettingsGroup>
        <SettingsRow
          iconId="softwareUpdate"
          title={OWNER_PROFILE.portfolioVersion}
          subtitle={
            autoUpdateCheckedAt
              ? `Last checked ${new Date(autoUpdateCheckedAt).toLocaleTimeString([], {
                  hour: "2-digit",
                  minute: "2-digit",
                })}`
              : "Portfolio desktop environment is current"
          }
          right={
            <span className="inline-flex items-center gap-1 text-[12px] font-medium text-[#30d158]">
              <CheckCircle2 className="w-4 h-4" />
              Up to Date
            </span>
          }
        />
        <SettingsRow
          title="Check for Portfolio Updates"
          subtitle="Runs a simulated version check without downloading OS binaries"
          right={
            <button
              type="button"
              onClick={handleCheck}
              disabled={checking}
              className="px-3 py-1 rounded-[7px] bg-black/[0.06] dark:bg-white/[0.1] hover:bg-[var(--accent-primary)] hover:text-white text-[12px] font-medium inline-flex items-center gap-1.5 transition-colors disabled:opacity-50"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${checking ? "animate-spin" : ""}`} />
              <span>{checking ? "Checking..." : "Check Now"}</span>
            </button>
          }
        />
      </SettingsGroup>

      <SettingsGroup title="Preferences">
        <SettingsToggleRow
          title="Automatic Portfolio Updates"
          subtitle="Keep simulated release notes and asset metadata current"
          checked={automaticUpdates}
          onChange={() => setAutomaticUpdates(!automaticUpdates)}
        />
      </SettingsGroup>

      <SettingsInfoBanner title="Latest Release Notes">
        {OWNER_PROFILE.latestUpdate}. Includes macOS Tahoe System Settings, interactive Calendar,
        multi-tab Safari, and live shell Terminal.
      </SettingsInfoBanner>
    </div>
  );
}

function StorageSubScreen() {
  const storageStats = useMemo(() => {
    if (typeof window === "undefined" || !window.localStorage) {
      return { totalBytes: 0, keyCount: 0 };
    }
    let bytes = 0;
    let count = 0;
    for (let i = 0; i < window.localStorage.length; i += 1) {
      const key = window.localStorage.key(i);
      const val = key ? window.localStorage.getItem(key) || "" : "";
      if (key) {
        count += 1;
        bytes += (key.length + val.length) * 2;
      }
    }
    return { totalBytes: bytes, keyCount: count };
  }, []);

  const measuredKb = (storageStats.totalBytes / 1024).toFixed(1);

  const illustrativeCategories = [
    { label: "Images & Wallpapers", size: "11.4 MB (Illustrative)", pct: 46, color: "#0a84ff" },
    { label: "Project Assets", size: "6.8 MB (Illustrative)", pct: 28, color: "#af52de" },
    { label: "Application Assets", size: "4.1 MB (Illustrative)", pct: 17, color: "#30d158" },
    { label: "Documents & Resume", size: "1.4 MB (Illustrative)", pct: 6, color: "#ff9f0a" },
    { label: "Cached Browser Resources", size: `${measuredKb} KB (Measured LocalStorage)`, pct: 3, color: "#636366" },
  ];

  return (
    <div className="space-y-4">
      <SettingsHeroCard
        iconId="storage"
        title="Storage"
        subtitle="Portfolio asset distribution and measured browser LocalStorage footprint."
      />

      <SettingsGroup title="Asset Breakdown">
        <div className="p-3.5 space-y-3">
          <div className="flex items-center justify-between text-[12px]">
            <span className="font-semibold">Portfolio Web Bundle (Illustrative)</span>
            <span className="text-[var(--text-secondary)]">~23.7 MB Total</span>
          </div>
          <div className="h-3 rounded-full overflow-hidden bg-black/10 dark:bg-white/10 flex">
            {illustrativeCategories.map((c) => (
              <div
                key={c.label}
                style={{ width: `${c.pct}%`, backgroundColor: c.color }}
                title={`${c.label}: ${c.size}`}
              />
            ))}
          </div>
          <div className="flex flex-wrap gap-x-4 gap-y-1.5 text-[11px]">
            {illustrativeCategories.map((c) => (
              <span key={c.label} className="inline-flex items-center gap-1.5">
                <span
                  className="w-2.5 h-2.5 rounded-full shrink-0"
                  style={{ backgroundColor: c.color }}
                />
                <span className="text-[var(--text-secondary)]">{c.label}</span>
              </span>
            ))}
          </div>
        </div>
        {illustrativeCategories.map((c) => (
          <SettingsRow
            key={c.label}
            title={c.label}
            right={<span className="text-[12px] text-[var(--text-secondary)] tabular-nums">{c.size}</span>}
          />
        ))}
      </SettingsGroup>

      <SettingsInfoBanner title="Measured Browser Storage">
        Currently storing {storageStats.keyCount} LocalStorage keys ({measuredKb} KB) for your
        persisted System Settings, Calendar events, Safari tabs, and Terminal history.
      </SettingsInfoBanner>
    </div>
  );
}

function AirDropSubScreen() {
  const airdropMode = useDesktopStore((s) => s.airdropMode);
  const setAirdropMode = useDesktopStore((s) => s.setAirdropMode);

  return (
    <div className="space-y-4">
      <SettingsHeroCard
        iconId="airdrop"
        title="AirDrop & Continuity"
        subtitle="Control simulated AirDrop discovery synced with Control Center."
      />

      <SettingsGroup title="AirDrop Receiving">
        {[
          { id: "off", label: "Receiving Off", desc: "Do not appear in simulated AirDrop shares" },
          { id: "contacts", label: "Contacts Only", desc: "Visible to known portfolio collaborators" },
          { id: "everyone", label: "Everyone", desc: "Allow quick portfolio link sharing" },
        ].map((opt) => (
          <SettingsRow
            key={opt.id}
            title={opt.label}
            subtitle={opt.desc}
            onClick={() => setAirdropMode(opt.id)}
            right={
              airdropMode === opt.id ? (
                <Check className="w-4 h-4 text-[var(--accent-primary)]" />
              ) : null
            }
          />
        ))}
      </SettingsGroup>
    </div>
  );
}

function DateTimeSubScreen() {
  const showClock = useDesktopStore((s) => s.showClock);
  const setShowClock = useDesktopStore((s) => s.setShowClock);
  const use24Hour = useDesktopStore((s) => s.use24Hour);
  const setUse24Hour = useDesktopStore((s) => s.setUse24Hour);
  const showSeconds = useDesktopStore((s) => s.showSeconds);
  const setShowSeconds = useDesktopStore((s) => s.setShowSeconds);
  const showWeekday = useDesktopStore((s) => s.showWeekday);
  const setShowWeekday = useDesktopStore((s) => s.setShowWeekday);
  const showDate = useDesktopStore((s) => s.showDate);
  const setShowDate = useDesktopStore((s) => s.setShowDate);
  const dateFormat = useDesktopStore((s) => s.dateFormat);
  const setDateFormat = useDesktopStore((s) => s.setDateFormat);

  const tz = Intl.DateTimeFormat().resolvedOptions().timeZone;

  return (
    <div className="space-y-4">
      <SettingsHeroCard
        iconId="dateTime"
        title="Date & Time"
        subtitle="Synced directly with the Menu Bar clock and World Clock widget."
      />

      <SettingsGroup title="Time & Menu Bar Clock">
        <SettingsToggleRow
          title="Show Time in Menu Bar"
          subtitle="Display live digital clock in the top right"
          checked={showClock}
          onChange={() => setShowClock(!showClock)}
        />
        <SettingsToggleRow
          title="24-Hour Time"
          subtitle="Use 24-hour format instead of AM/PM"
          checked={use24Hour}
          onChange={() => setUse24Hour(!use24Hour)}
        />
        <SettingsToggleRow
          title="Display Time with Seconds"
          subtitle="Update Menu Bar clock every second"
          checked={showSeconds}
          onChange={() => setShowSeconds(!showSeconds)}
        />
        <SettingsToggleRow
          title="Show Day of the Week"
          checked={showWeekday}
          onChange={() => setShowWeekday(!showWeekday)}
        />
        <SettingsToggleRow
          title="Show Date"
          checked={showDate}
          onChange={() => setShowDate(!showDate)}
        />
        <SettingsSelectRow
          title="Date Format"
          value={dateFormat}
          onChange={setDateFormat}
          options={[
            { value: "short", label: "Short (Dec 8)" },
            { value: "medium", label: "Medium (December 8)" },
            { value: "numeric", label: "Numeric (12/8)" },
          ]}
        />
      </SettingsGroup>

      <SettingsGroup title="Time Zone">
        <SettingsRow
          title="Detected Browser Time Zone"
          right={<span className="text-[12px] text-[var(--text-secondary)]">{tz}</span>}
        />
        <SettingsRow
          title="Portfolio Owner Location"
          right={<span className="text-[12px] text-[var(--text-secondary)]">{OWNER_PROFILE.timezone}</span>}
        />
      </SettingsGroup>
    </div>
  );
}

function LanguageRegionSubScreen() {
  const language = useDesktopStore((s) => s.language);
  const setLanguage = useDesktopStore((s) => s.setLanguage);
  const region = useDesktopStore((s) => s.region);
  const setRegion = useDesktopStore((s) => s.setRegion);
  const temperatureUnit = useDesktopStore((s) => s.temperatureUnit);
  const setTemperatureUnit = useDesktopStore((s) => s.setTemperatureUnit);

  return (
    <div className="space-y-4">
      <SettingsHeroCard
        iconId="languageRegion"
        title="Language & Region"
        subtitle="Customize regional preferences and weather temperature scale."
      />
      <SettingsGroup>
        <SettingsSelectRow
          title="Preferred Language"
          value={language}
          onChange={setLanguage}
          options={[
            { value: "English (India)", label: "English (India)" },
            { value: "English (US)", label: "English (US)" },
            { value: "English (UK)", label: "English (UK)" },
            { value: "Hindi", label: "Hindi" },
          ]}
        />
        <SettingsSelectRow
          title="Region"
          value={region}
          onChange={setRegion}
          options={[
            { value: "India", label: "India" },
            { value: "United States", label: "United States" },
            { value: "United Kingdom", label: "United Kingdom" },
            { value: "Japan", label: "Japan" },
          ]}
        />
        <SettingsSelectRow
          title="Temperature Unit"
          subtitle="Updates Weather widgets on Desktop & Notification Center"
          value={temperatureUnit}
          onChange={setTemperatureUnit}
          options={[
            { value: "C", label: "Celsius (°C)" },
            { value: "F", label: "Fahrenheit (°F)" },
          ]}
        />
      </SettingsGroup>
    </div>
  );
}

function LoginItemsSubScreen() {
  const showStartupAnimation = useDesktopStore((s) => s.showStartupAnimation);
  const setShowStartupAnimation = useDesktopStore((s) => s.setShowStartupAnimation);
  const loginLaunchApp = useDesktopStore((s) => s.loginLaunchApp);
  const setLoginLaunchApp = useDesktopStore((s) => s.setLoginLaunchApp);
  const replayStartupAnimation = useDesktopStore((s) => s.replayStartupAnimation);

  return (
    <div className="space-y-4">
      <SettingsHeroCard
        iconId="loginItems"
        title="Login Items & Extensions"
        subtitle="Configure startup sequence and which portfolio application opens automatically."
      />
      <SettingsGroup title="Open at Login">
        <SettingsSelectRow
          title="Launch Portfolio App on Entry"
          subtitle="Automatically opens after boot sequence completes"
          value={loginLaunchApp}
          onChange={setLoginLaunchApp}
          options={[
            { value: "none", label: "Desktop Only (None)" },
            { value: "finder", label: "Finder (Projects)" },
            { value: "safari", label: "Safari (Articles & Web)" },
            { value: "terminal", label: "Terminal (Skills & CLI)" },
            { value: "calendar", label: "Calendar" },
            { value: "weather", label: "Weather" },
            { value: "music", label: "Music" },
          ]}
        />
        <SettingsToggleRow
          title="Show macOS Startup Animation"
          subtitle="Play boot and welcome screen when entering portfolio"
          checked={showStartupAnimation}
          onChange={() => setShowStartupAnimation(!showStartupAnimation)}
        />
        <SettingsRow
          title="Replay Startup Experience"
          subtitle="Preview the multi-stage macOS boot sequence now"
          right={
            <button
              type="button"
              onClick={replayStartupAnimation}
              className="px-3 py-1 rounded-[7px] bg-[var(--accent-primary)] text-white text-[12px] font-medium hover:brightness-110"
            >
              Replay Now
            </button>
          }
        />
      </SettingsGroup>
    </div>
  );
}

function SharingSubScreen() {
  const showToast = useDesktopStore((s) => s.showToast);

  const copyText = (label, value) => {
    navigator.clipboard?.writeText(value).catch(() => {});
    showToast("Copied to Clipboard", `${label}: ${value}`, { appId: "system" });
  };

  const nativeShare = async () => {
    const shareUrl = typeof window !== "undefined" ? window.location.href : OWNER_PROFILE.website;
    try {
      if (navigator.share) {
        await navigator.share({
          title: `${OWNER_PROFILE.name} — Portfolio`,
          text: OWNER_PROFILE.role,
          url: shareUrl,
        });
        return;
      }
    } catch {
      // fallback to clipboard
    }
    copyText("Portfolio URL", shareUrl);
  };

  return (
    <div className="space-y-4">
      <SettingsHeroCard
        iconId="sharing"
        title="Sharing"
        subtitle="Quickly copy or share Sourav Dubey's portfolio links and developer profiles."
      />
      <SettingsGroup>
        <SettingsRow
          title="Share Portfolio Link"
          subtitle={typeof window !== "undefined" ? window.location.origin : OWNER_PROFILE.website}
          right={
            <button
              type="button"
              onClick={nativeShare}
              className="px-3 py-1 rounded-[7px] bg-[var(--accent-primary)] text-white text-[12px] font-medium inline-flex items-center gap-1.5"
            >
              <Share2 className="w-3.5 h-3.5" />
              <span>Share</span>
            </button>
          }
        />
        <SettingsRow
          title="GitHub Profile"
          subtitle={OWNER_PROFILE.github}
          right={
            <button
              type="button"
              onClick={() => copyText("GitHub", OWNER_PROFILE.github)}
              className="px-2.5 py-1 rounded-[7px] bg-black/[0.06] dark:bg-white/[0.1] text-[12px] font-medium inline-flex items-center gap-1"
            >
              <Copy className="w-3 h-3" />
              <span>Copy</span>
            </button>
          }
        />
        <SettingsRow
          title="LinkedIn Profile"
          subtitle={OWNER_PROFILE.linkedin}
          right={
            <button
              type="button"
              onClick={() => copyText("LinkedIn", OWNER_PROFILE.linkedin)}
              className="px-2.5 py-1 rounded-[7px] bg-black/[0.06] dark:bg-white/[0.1] text-[12px] font-medium inline-flex items-center gap-1"
            >
              <Copy className="w-3 h-3" />
              <span>Copy</span>
            </button>
          }
        />
      </SettingsGroup>
    </div>
  );
}

function TransferResetSubScreen() {
  const resetSystemSettings = useDesktopStore((s) => s.resetSystemSettings);
  const clearPortfolioLocalData = useDesktopStore((s) => s.clearPortfolioLocalData);
  const [confirmMode, setConfirmMode] = useState(null); // null | 'settings' | 'all'

  return (
    <div className="space-y-4">
      <SettingsHeroCard
        iconId="transferReset"
        title="Transfer or Reset"
        subtitle="Restore System Settings to defaults or clear locally saved portfolio data."
      />

      <SettingsGroup title="Reset Options">
        <SettingsRow
          title="Reset System Preferences"
          subtitle="Restores Appearance, Wallpaper, Dock, Menu Bar, Accessibility & Focus to defaults"
          right={
            <button
              type="button"
              onClick={() => setConfirmMode("settings")}
              className="px-3 py-1.5 rounded-[7px] border border-[var(--os-separator)] bg-black/[0.05] dark:bg-white/[0.08] hover:bg-black/[0.1] text-[12px] font-medium inline-flex items-center gap-1.5"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Reset Preferences...</span>
            </button>
          }
        />
        <SettingsRow
          title="Erase Local Portfolio Data"
          subtitle="Clears saved preferences, Calendar edits, Safari tabs, and Terminal history"
          right={
            <button
              type="button"
              onClick={() => setConfirmMode("all")}
              className="px-3 py-1.5 rounded-[7px] border border-[#ff3b30]/40 text-[#ff3b30] hover:bg-[#ff3b30]/10 text-[12px] font-medium"
            >
              Clear Data...
            </button>
          }
        />
      </SettingsGroup>

      {confirmMode && (
        <div
          role="alertdialog"
          aria-label="Confirm Reset"
          className="rounded-[14px] border border-[#ff3b30]/35 bg-[#ff3b30]/10 p-4 space-y-3"
        >
          <div className="text-[13px] font-bold">
            {confirmMode === "all"
              ? "Clear all local portfolio data?"
              : "Reset System Settings to defaults?"}
          </div>
          <p className="text-[12px] text-[var(--text-secondary)]">
            {confirmMode === "all"
              ? "This clears persisted preferences, Desktop widget positions, Calendar changes, and Safari session state stored in this browser."
              : "Your theme, wallpaper, Dock, Menu Bar, and accessibility preferences will return to their initial portfolio defaults."}
          </p>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                if (confirmMode === "all") {
                  clearPortfolioLocalData();
                } else {
                  resetSystemSettings();
                }
                setConfirmMode(null);
              }}
              className="px-3.5 py-1.5 rounded-[8px] bg-[#ff3b30] text-white text-[12px] font-semibold hover:brightness-110"
            >
              Confirm Reset
            </button>
            <button
              type="button"
              onClick={() => setConfirmMode(null)}
              className="px-3.5 py-1.5 rounded-[8px] border border-[var(--os-separator)] text-[12px] font-medium hover:bg-black/[0.05] dark:hover:bg-white/[0.08]"
            >
              Cancel
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

export default function GeneralScreen({ subScreen, onOpenSubScreen }) {
  const restartDesktop = useDesktopStore((s) => s.restartDesktop);
  const restoreDefaultDesktop = useDesktopStore((s) => s.restoreDefaultDesktop);
  const showToast = useDesktopStore((s) => s.showToast);

  if (subScreen) {
    switch (subScreen) {
      case "about":
        return <AboutSubScreen />;
      case "softwareUpdate":
        return <SoftwareUpdateSubScreen />;
      case "storage":
        return <StorageSubScreen />;
      case "airdrop":
        return <AirDropSubScreen />;
      case "autofill":
        return (
          <div className="space-y-4">
            <SettingsHeroCard
              iconId="autofill"
              title="AutoFill & Passwords"
              subtitle="This portfolio does not collect, prompt for, or store real passwords or credentials."
            />
            <SettingsInfoBanner title="Zero Credential Collection">
              All interactive experiences run locally in your browser. No authentication secrets or
              autofill data are persisted.
            </SettingsInfoBanner>
          </div>
        );
      case "dateTime":
        return <DateTimeSubScreen />;
      case "languageRegion":
        return <LanguageRegionSubScreen />;
      case "loginItems":
        return <LoginItemsSubScreen />;
      case "sharing":
        return <SharingSubScreen />;
      case "startupDisk":
        return (
          <div className="space-y-4">
            <SettingsHeroCard
              iconId="startupDisk"
              title="Startup Disk"
              subtitle="Simulated portfolio volume configuration."
            />
            <SettingsGroup>
              <SettingsRow
                iconId="storage"
                title="Macintosh HD — SouravOS"
                subtitle={`${OWNER_PROFILE.portfolioVersion} · Read-only web bundle`}
                right={
                  <span className="text-[11.5px] font-medium px-2 py-0.5 rounded-full bg-[var(--accent-primary)]/15 text-[var(--accent-primary)]">
                    Active
                  </span>
                }
              />
              <SettingsRow
                title="Restart Portfolio Workspace"
                subtitle="Re-initializes open windows without wiping saved settings"
                right={
                  <button
                    type="button"
                    onClick={restartDesktop}
                    className="px-3 py-1 rounded-[7px] bg-black/[0.06] dark:bg-white/[0.1] hover:bg-[var(--accent-primary)] hover:text-white text-[12px] font-medium transition-colors"
                  >
                    Restart...
                  </button>
                }
              />
            </SettingsGroup>
          </div>
        );
      case "timeMachine":
        return (
          <div className="space-y-4">
            <SettingsHeroCard
              iconId="timeMachine"
              title="Time Machine"
              subtitle="Simulated portfolio release milestones and desktop layout restore."
            />
            <SettingsGroup title="Portfolio Release Snapshots">
              <SettingsRow
                title="v2.4 — macOS Tahoe System Settings"
                subtitle="Added full interactive settings, accent colors & wallpaper engine"
                right={<span className="text-[11.5px] text-[var(--text-secondary)]">Current</span>}
              />
              <SettingsRow
                title="v2.2 — Multi-Tab Safari & Calendar"
                subtitle="Interactive browser, resume PDF viewer & recurring schedule engine"
                right={<span className="text-[11.5px] text-[var(--text-secondary)]">Snapshot</span>}
              />
              <SettingsRow
                title="Restore Default Desktop Layout"
                subtitle="Restores default desktop icons, hero title & widgets"
                right={
                  <button
                    type="button"
                    onClick={() => {
                      restoreDefaultDesktop();
                      showToast("Desktop Restored", "Default widgets and icons restored.");
                    }}
                    className="px-3 py-1 rounded-[7px] bg-[var(--accent-primary)] text-white text-[12px] font-medium"
                  >
                    Restore Layout
                  </button>
                }
              />
            </SettingsGroup>
          </div>
        );
      case "deviceManagement":
        return (
          <div className="space-y-4">
            <SettingsHeroCard
              iconId="deviceManagement"
              title="Device Management"
              subtitle="Client browser runtime overview (read-only)."
            />
            <SettingsGroup>
              <SettingsRow
                title="Viewport Resolution"
                right={
                  <span className="text-[12px] tabular-nums text-[var(--text-secondary)]">
                    {typeof window !== "undefined" ? `${window.innerWidth} × ${window.innerHeight}` : "—"}
                  </span>
                }
              />
              <SettingsRow
                title="Device Pixel Ratio"
                right={
                  <span className="text-[12px] tabular-nums text-[var(--text-secondary)]">
                    {typeof window !== "undefined" ? `${window.devicePixelRatio || 1}x` : "1x"}
                  </span>
                }
              />
              <SettingsRow
                title="Online Status"
                right={
                  <span className="text-[12px] text-[var(--text-secondary)]">
                    {typeof navigator !== "undefined" && navigator.onLine ? "Online" : "Offline"}
                  </span>
                }
              />
            </SettingsGroup>
          </div>
        );
      case "transferReset":
        return <TransferResetSubScreen />;
      default: {
        const meta = getSubScreenMeta(subScreen);
        return (
          <SettingsHeroCard
            iconId={subScreen}
            title={meta?.label || "General"}
            subtitle={meta?.desc}
          />
        );
      }
    }
  }

  const group1 = GENERAL_SUBSCREENS.filter((s) => s.group === 1);
  const group2 = GENERAL_SUBSCREENS.filter((s) => s.group === 2);
  const group3 = GENERAL_SUBSCREENS.filter((s) => s.group === 3);
  const group4 = GENERAL_SUBSCREENS.filter((s) => s.group === 4);

  return (
    <div className="space-y-3.5">
      <SettingsHeroCard
        iconId="general"
        title="General"
        subtitle="Manage your overall setup and preferences for Mac, such as software updates, device language, AirDrop and more."
      />

      <SettingsGroup>
        {group1.map((item) => (
          <SettingsNavRow
            key={item.id}
            iconId={item.id}
            title={item.label}
            onClick={() => onOpenSubScreen(item.id)}
          />
        ))}
      </SettingsGroup>

      <SettingsGroup>
        {group2.map((item) => (
          <SettingsNavRow
            key={item.id}
            iconId={item.id}
            title={item.label}
            onClick={() => onOpenSubScreen(item.id)}
          />
        ))}
      </SettingsGroup>

      <SettingsGroup>
        {group3.map((item) => (
          <SettingsNavRow
            key={item.id}
            iconId={item.id}
            title={item.label}
            onClick={() => onOpenSubScreen(item.id)}
          />
        ))}
      </SettingsGroup>

      <SettingsGroup>
        {group4.map((item) => (
          <SettingsNavRow
            key={item.id}
            iconId={item.id}
            title={item.label}
            onClick={() => onOpenSubScreen(item.id)}
          />
        ))}
      </SettingsGroup>
    </div>
  );
}
