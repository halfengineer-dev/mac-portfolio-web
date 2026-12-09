import { useEffect, useState } from "react";
import { Award, Check, Copy, ExternalLink, Lock, ShieldCheck, Sparkles, Terminal } from "lucide-react";
import { socials } from "#constants";
import { OWNER_PROFILE } from "../../../constants/systemData";
import { APP_NAMES, useDesktopStore } from "../../../store/desktopStore";
import {
  SettingsGroup,
  SettingsHeroCard,
  SettingsInfoBanner,
  SettingsRow,
  SettingsSelectRow,
  SettingsToggleRow,
} from "../components/SettingsPrimitives";

export function SiriIntelligenceScreen() {
  const openSpotlight = useDesktopStore((s) => s.openSpotlight);
  const openWindow = useDesktopStore((s) => s.openWindow);

  return (
    <div className="space-y-4">
      <SettingsHeroCard
        iconId="siri"
        title="Apple Intelligence & Siri"
        subtitle="Overview of interactive search, command automation, and portfolio intelligence features."
        badge="Demo Preview"
      />

      <SettingsInfoBanner title="Not Connected to Live Apple Intelligence">
        This portfolio desktop does not run Apple Intelligence or Siri cloud models. Instead, it
        provides fast client-side Spotlight indexing and an interactive Zsh-style Terminal.
      </SettingsInfoBanner>

      <SettingsGroup title="Available Portfolio Capabilities">
        <SettingsRow
          iconId="spotlight"
          title="Spotlight Portfolio Index"
          subtitle="Instant search across projects, skills, experience, resume, Calendar & Settings"
          right={
            <button
              type="button"
              onClick={openSpotlight}
              className="px-3 py-1 rounded-[7px] bg-[var(--accent-primary)] text-white text-[12px] font-medium inline-flex items-center gap-1"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>Open Spotlight</span>
            </button>
          }
        />
        <SettingsRow
          iconId="about"
          title="Interactive Portfolio Terminal"
          subtitle="Run commands like projects, skills, resume, open safari, and theme controls"
          right={
            <button
              type="button"
              onClick={() => openWindow("terminal")}
              className="px-3 py-1 rounded-[7px] bg-black/[0.06] dark:bg-white/[0.1] text-[12px] font-medium inline-flex items-center gap-1"
            >
              <Terminal className="w-3.5 h-3.5" />
              <span>Launch Terminal</span>
            </button>
          }
        />
      </SettingsGroup>
    </div>
  );
}

export function SpotlightScreen() {
  const spotlightCategories = useDesktopStore((s) => s.spotlightCategories);
  const setSpotlightCategoryEnabled = useDesktopStore((s) => s.setSpotlightCategoryEnabled);
  const recentSearches = useDesktopStore((s) => s.recentSearches);
  const clearRecentSearches = useDesktopStore((s) => s.clearRecentSearches);
  const openSpotlight = useDesktopStore((s) => s.openSpotlight);

  const categories = Object.keys(spotlightCategories || {});

  return (
    <div className="space-y-4">
      <SettingsHeroCard
        iconId="spotlight"
        title="Spotlight"
        subtitle="Choose which portfolio categories appear when pressing ⌘K or clicking Spotlight Search."
      />

      <SettingsGroup title="Search Results Categories">
        {categories.map((cat) => (
          <SettingsToggleRow
            key={cat}
            title={cat}
            checked={spotlightCategories[cat] !== false}
            onChange={() =>
              setSpotlightCategoryEnabled(cat, spotlightCategories[cat] === false)
            }
          />
        ))}
      </SettingsGroup>

      <SettingsGroup title="Recent Searches">
        <SettingsRow
          title={`${recentSearches.length} Saved Recent Queries`}
          subtitle={recentSearches.length ? recentSearches.join(" · ") : "No recent searches"}
          right={
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={openSpotlight}
                className="px-2.5 py-1 rounded-[7px] bg-[var(--accent-primary)] text-white text-[11.5px] font-medium"
              >
                Open Spotlight
              </button>
              {recentSearches.length > 0 && (
                <button
                  type="button"
                  onClick={clearRecentSearches}
                  className="px-2.5 py-1 rounded-[7px] border border-[var(--os-separator)] text-[11.5px] font-medium"
                >
                  Clear
                </button>
              )}
            </div>
          }
        />
      </SettingsGroup>
    </div>
  );
}

export function ScreenTimeScreen() {
  const sessionStartedAt = useDesktopStore((s) => s.sessionStartedAt);
  const windows = useDesktopStore((s) => s.windows);
  const recentItems = useDesktopStore((s) => s.recentItems);
  const [elapsedSec, setElapsedSec] = useState(() =>
    Math.max(1, Math.floor((Date.now() - (sessionStartedAt || Date.now())) / 1000))
  );

  useEffect(() => {
    const id = window.setInterval(() => {
      setElapsedSec(
        Math.max(1, Math.floor((Date.now() - (sessionStartedAt || Date.now())) / 1000))
      );
    }, 1000);
    return () => window.clearInterval(id);
  }, [sessionStartedAt]);

  const mins = Math.floor(elapsedSec / 60);
  const secs = elapsedSec % 60;
  const openWindows = Object.entries(windows || {}).filter(([, w]) => w.isOpen);

  return (
    <div className="space-y-4">
      <SettingsHeroCard
        iconId="screenTime"
        title="Screen Time"
        subtitle="Live portfolio session timer and open application activity."
      />

      <SettingsGroup title="Current Portfolio Session (Live)">
        <SettingsRow
          iconId="activity"
          title="Session Duration"
          subtitle="Time elapsed since loading Sourav Dubey's portfolio"
          right={
            <span className="text-[14px] font-bold tabular-nums text-[var(--accent-primary)]">
              {mins}m {String(secs).padStart(2, "0")}s
            </span>
          }
        />
        <SettingsRow
          title="Active Open Windows"
          subtitle={
            openWindows.length
              ? openWindows.map(([id]) => APP_NAMES[id] || id).join(", ")
              : "None"
          }
          right={<span className="text-[13px] font-semibold tabular-nums">{openWindows.length}</span>}
        />
      </SettingsGroup>

      <SettingsGroup title="Recent App Interactions">
        {recentItems.map((item, idx) => (
          <SettingsRow
            key={`${item.id}-${idx}`}
            title={item.label}
            subtitle={APP_NAMES[item.id] || item.id}
            right={<span className="text-[11px] text-[var(--text-tertiary)]">Recent</span>}
          />
        ))}
      </SettingsGroup>
    </div>
  );
}

export function LockScreenSettings() {
  const lockScreenMessage = useDesktopStore((s) => s.lockScreenMessage);
  const setLockScreenMessage = useDesktopStore((s) => s.setLockScreenMessage);
  const lockScreenShowClock = useDesktopStore((s) => s.lockScreenShowClock);
  const setLockScreenShowClock = useDesktopStore((s) => s.setLockScreenShowClock);
  const sleepTimeoutMinutes = useDesktopStore((s) => s.sleepTimeoutMinutes);
  const setSleepTimeoutMinutes = useDesktopStore((s) => s.setSleepTimeoutMinutes);
  const showStartupAnimation = useDesktopStore((s) => s.showStartupAnimation);
  const setShowStartupAnimation = useDesktopStore((s) => s.setShowStartupAnimation);
  const setPowerState = useDesktopStore((s) => s.setPowerState);

  return (
    <div className="space-y-4">
      <SettingsHeroCard
        iconId="lockScreen"
        title="Lock Screen"
        subtitle="Configure lock screen clock visibility, custom banner message, and trigger Lock Screen."
      />

      <SettingsGroup title="Lock Screen Appearance & Behavior">
        <SettingsToggleRow
          title="Show Large Clock on Lock Screen"
          checked={lockScreenShowClock}
          onChange={() => setLockScreenShowClock(!lockScreenShowClock)}
        />
        <SettingsToggleRow
          title="Show Startup Welcome Sequence"
          checked={showStartupAnimation}
          onChange={() => setShowStartupAnimation(!showStartupAnimation)}
        />
        <SettingsSelectRow
          title="Simulated Display Sleep Delay"
          value={String(sleepTimeoutMinutes)}
          onChange={(v) => setSleepTimeoutMinutes(Number(v))}
          options={[
            { value: "2", label: "2 Minutes" },
            { value: "5", label: "5 Minutes" },
            { value: "10", label: "10 Minutes" },
            { value: "30", label: "30 Minutes" },
          ]}
        />
        <div className="p-3.5 space-y-1.5">
          <label
            htmlFor="lock-screen-msg-input"
            className="block text-[12.5px] font-medium"
          >
            Lock Screen Message
          </label>
          <input
            id="lock-screen-msg-input"
            type="text"
            value={lockScreenMessage}
            onChange={(e) => setLockScreenMessage(e.target.value)}
            className="w-full h-8 px-3 rounded-[8px] text-[12.5px] bg-black/[0.05] dark:bg-white/[0.08] border border-[var(--os-separator)] outline-none focus:ring-2 focus:ring-[var(--accent-primary)]"
          />
        </div>
      </SettingsGroup>

      <SettingsGroup>
        <SettingsRow
          iconId="lockScreen"
          title="Preview Lock Screen"
          subtitle="Locks the portfolio desktop immediately (press Esc or Unlock to return)"
          right={
            <button
              type="button"
              onClick={() => setPowerState("locked")}
              className="px-3 py-1 rounded-[7px] bg-[var(--accent-primary)] text-white text-[12px] font-medium inline-flex items-center gap-1.5"
            >
              <Lock className="w-3.5 h-3.5" />
              <span>Lock Screen</span>
            </button>
          }
        />
      </SettingsGroup>
    </div>
  );
}

export function PrivacySecurityScreen({ onNavigate }) {
  const clearRecentSearches = useDesktopStore((s) => s.clearRecentSearches);
  const showToast = useDesktopStore((s) => s.showToast);

  const [permStates, setPermStates] = useState({
    notifications: "Checking...",
    geolocation: "Checking...",
    camera: "Checking...",
    microphone: "Checking...",
  });

  useEffect(() => {
    let active = true;
    const check = async () => {
      const notifState =
        typeof Notification !== "undefined" ? Notification.permission : "unsupported";

      const queryPerm = async (name) => {
        if (!navigator.permissions?.query) return "unavailable";
        try {
          const res = await navigator.permissions.query({ name });
          return res.state;
        } catch {
          return "unavailable";
        }
      };

      const [geo, cam, mic] = await Promise.all([
        queryPerm("geolocation"),
        queryPerm("camera"),
        queryPerm("microphone"),
      ]);

      if (active) {
        setPermStates({
          notifications: notifState,
          geolocation: geo,
          camera: cam,
          microphone: mic,
        });
      }
    };
    check();
    return () => {
      active = false;
    };
  }, []);

  const badgeLabel = (val) => {
    if (val === "granted") return "Granted by Browser";
    if (val === "denied") return "Denied";
    if (val === "prompt" || val === "default") return "Not Requested (Prompt)";
    if (val === "unsupported") return "Not Supported";
    return "Unavailable / Not Requested";
  };

  return (
    <div className="space-y-4">
      <SettingsHeroCard
        iconId="privacy"
        title="Privacy & Security"
        subtitle="Inspect live browser permission states and manage locally persisted portfolio preferences."
      />

      <SettingsInfoBanner title="Privacy-First Portfolio">
        This website does not request your camera, microphone, or GPS location, and never transmits
        personal data. All preferences live strictly in your browser&apos;s LocalStorage.
      </SettingsInfoBanner>

      <SettingsGroup title="Browser Permission Status (Read-Only)">
        <SettingsRow
          title="Notifications Permission"
          right={<span className="text-[12px] text-[var(--text-secondary)]">{badgeLabel(permStates.notifications)}</span>}
        />
        <SettingsRow
          title="Location Services"
          right={<span className="text-[12px] text-[var(--text-secondary)]">{badgeLabel(permStates.geolocation)}</span>}
        />
        <SettingsRow
          title="Camera"
          right={<span className="text-[12px] text-[var(--text-secondary)]">{badgeLabel(permStates.camera)}</span>}
        />
        <SettingsRow
          title="Microphone"
          right={<span className="text-[12px] text-[var(--text-secondary)]">{badgeLabel(permStates.microphone)}</span>}
        />
      </SettingsGroup>

      <SettingsGroup title="Local Data Management">
        <SettingsRow
          title="Clear Spotlight Search History"
          right={
            <button
              type="button"
              onClick={() => {
                clearRecentSearches();
                showToast("History Cleared", "Recent Spotlight searches removed.");
              }}
              className="px-3 py-1 rounded-[7px] bg-black/[0.06] dark:bg-white/[0.1] text-[12px] font-medium"
            >
              Clear Searches
            </button>
          }
        />
        <SettingsRow
          iconId="transferReset"
          title="Clear All Local Portfolio Data..."
          subtitle="Opens Transfer or Reset with confirmation"
          onClick={() => onNavigate("general", "transferReset")}
          right={<span className="text-[12px] text-[#ff3b30] font-medium">Manage</span>}
        />
      </SettingsGroup>
    </div>
  );
}

export function TouchIdScreen({ onNavigate }) {
  return (
    <div className="space-y-4">
      <SettingsHeroCard
        iconId="touchId"
        title="Touch ID & Password"
        subtitle="Simulated portfolio session security — no passwords or biometric hardware are accessed."
        badge="Simulated"
      />
      <SettingsInfoBanner title="No Biometrics or Passwords Stored">
        Browser portfolios cannot access Touch ID or macOS Keychain. Use Lock Screen to test the
        simulated unlock flow without entering real credentials.
      </SettingsInfoBanner>
      <SettingsGroup>
        <SettingsRow
          iconId="lockScreen"
          title="Configure Lock Screen"
          subtitle="Customize lock screen message and trigger lock preview"
          onClick={() => onNavigate("lockScreen")}
          right={<span className="text-[12px] text-[var(--accent-primary)]">Open</span>}
        />
      </SettingsGroup>
    </div>
  );
}

export function UsersGroupsScreen() {
  const visitorName = useDesktopStore((s) => s.visitorName);
  const setVisitorName = useDesktopStore((s) => s.setVisitorName);
  const visitorAvatarColor = useDesktopStore((s) => s.visitorAvatarColor);
  const setVisitorAvatarColor = useDesktopStore((s) => s.setVisitorAvatarColor);

  const initials = (visitorName || "PV")
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((s) => s[0].toUpperCase())
    .join("");

  return (
    <div className="space-y-4">
      <SettingsHeroCard
        iconId="usersGroups"
        title="Users & Groups"
        subtitle="Portfolio Owner identity and optional local visitor session customization."
      />

      <SettingsGroup title="Portfolio Owner">
        <SettingsRow
          iconId="appleAccount"
          title={OWNER_PROFILE.name}
          subtitle={`${OWNER_PROFILE.role} · ${OWNER_PROFILE.location}`}
          right={
            <span className="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-[var(--accent-primary)]/15 text-[var(--accent-primary)]">
              Owner · Admin
            </span>
          }
        />
      </SettingsGroup>

      <SettingsGroup
        title="Your Local Visitor Profile"
        footer="Stored locally in your browser only. Does not modify the portfolio owner's account."
      >
        <SettingsRow
          title="Visitor Display Badge"
          subtitle="Simulated Guest Session"
          right={
            <div
              style={{ backgroundColor: visitorAvatarColor }}
              className="w-8 h-8 rounded-full text-white text-[11px] font-bold flex items-center justify-center shadow"
            >
              {initials || "PV"}
            </div>
          }
        />
        <div className="p-3.5 space-y-2.5">
          <div>
            <label htmlFor="visitor-name-input" className="block text-[12px] font-medium mb-1">
              Display Name (Local Session)
            </label>
            <input
              id="visitor-name-input"
              type="text"
              value={visitorName}
              onChange={(e) => setVisitorName(e.target.value)}
              className="w-full h-8 px-3 rounded-[8px] text-[12.5px] bg-black/[0.05] dark:bg-white/[0.08] border border-[var(--os-separator)] outline-none focus:ring-2 focus:ring-[var(--accent-primary)]"
            />
          </div>
          <div className="flex items-center justify-between">
            <span className="text-[12px] font-medium">Badge Color</span>
            <div className="flex items-center gap-1.5">
              {["#007aff", "#34c759", "#af52de", "#ff9500", "#ff2d55"].map((hex) => (
                <button
                  key={hex}
                  type="button"
                  aria-label={`Visitor badge color ${hex}`}
                  onClick={() => setVisitorAvatarColor(hex)}
                  style={{ backgroundColor: hex }}
                  className={`w-5 h-5 rounded-full flex items-center justify-center ${
                    visitorAvatarColor === hex ? "ring-2 ring-offset-2 ring-[var(--text-primary)]/40" : ""
                  }`}
                >
                  {visitorAvatarColor === hex && <Check className="w-3 h-3 text-white" />}
                </button>
              ))}
            </div>
          </div>
        </div>
      </SettingsGroup>
    </div>
  );
}

export function InternetAccountsScreen() {
  const showToast = useDesktopStore((s) => s.showToast);

  return (
    <div className="space-y-4">
      <SettingsHeroCard
        iconId="internetAccounts"
        title="Internet Accounts"
        subtitle="Developer profiles and verified portfolio endpoints."
      />

      <SettingsGroup title="Connected Profiles">
        {socials.map((s) => (
          <SettingsRow
            key={s.id}
            title={s.text}
            subtitle={s.link}
            right={
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    navigator.clipboard?.writeText(s.link).catch(() => {});
                    showToast("Copied Link", s.link);
                  }}
                  className="p-1.5 rounded-[7px] bg-black/[0.06] dark:bg-white/[0.1] hover:bg-black/[0.12]"
                  aria-label={`Copy ${s.text} URL`}
                >
                  <Copy className="w-3.5 h-3.5" />
                </button>
                <a
                  href={s.link}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-2.5 py-1 rounded-[7px] bg-[var(--accent-primary)] text-white text-[11.5px] font-medium inline-flex items-center gap-1"
                >
                  <span>Visit</span>
                  <ExternalLink className="w-3 h-3" />
                </a>
              </div>
            }
          />
        ))}
        <SettingsRow
          title="Direct Email"
          subtitle={OWNER_PROFILE.email}
          right={
            <button
              type="button"
              onClick={() => {
                navigator.clipboard?.writeText(OWNER_PROFILE.email).catch(() => {});
                showToast("Email Copied", OWNER_PROFILE.email);
              }}
              className="px-2.5 py-1 rounded-[7px] bg-black/[0.06] dark:bg-white/[0.1] text-[11.5px] font-medium"
            >
              Copy Email
            </button>
          }
        />
      </SettingsGroup>
    </div>
  );
}

export function GameCenterScreen() {
  const selectedWallpaper = useDesktopStore((s) => s.selectedWallpaper);
  const accentColor = useDesktopStore((s) => s.accentColor);
  const recentSearches = useDesktopStore((s) => s.recentSearches);
  const windows = useDesktopStore((s) => s.windows);
  const dockPosition = useDesktopStore((s) => s.dockPosition);

  const achievements = [
    {
      id: "ach-settings",
      title: "System Architect",
      desc: "Explored macOS Tahoe System Settings",
      unlocked: true,
    },
    {
      id: "ach-wallpaper",
      title: "Studio Curator",
      desc: "Customized the desktop wallpaper",
      unlocked: selectedWallpaper !== "golden-sunset",
    },
    {
      id: "ach-accent",
      title: "Chromatic Shift",
      desc: "Picked a custom global Accent Color",
      unlocked: accentColor !== "blue",
    },
    {
      id: "ach-dock",
      title: "Workspace Crafter",
      desc: "Repositioned the macOS Dock",
      unlocked: dockPosition !== "bottom",
    },
    {
      id: "ach-spotlight",
      title: "Spotlight Explorer",
      desc: "Searched portfolio items via Spotlight",
      unlocked: recentSearches.length > 0,
    },
    {
      id: "ach-multitask",
      title: "Multitasking Engineer",
      desc: "Opened 2 or more portfolio windows at once",
      unlocked: Object.values(windows || {}).filter((w) => w.isOpen).length >= 2,
    },
  ];

  const unlockedCount = achievements.filter((a) => a.unlocked).length;

  return (
    <div className="space-y-4">
      <SettingsHeroCard
        iconId="gameCenter"
        title="Game Center"
        subtitle="Portfolio explorer achievements unlocked dynamically as you interact with the desktop."
        badge={`${unlockedCount}/${achievements.length} Unlocked`}
      />

      <SettingsGroup title="Portfolio Achievements">
        {achievements.map((a) => (
          <SettingsRow
            key={a.id}
            title={a.title}
            subtitle={a.desc}
            right={
              a.unlocked ? (
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#30d158]/15 text-[#30d158] text-[11px] font-semibold">
                  <Award className="w-3.5 h-3.5" />
                  Unlocked
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-black/[0.06] dark:bg-white/[0.08] text-[var(--text-tertiary)] text-[11px]">
                  <ShieldCheck className="w-3 h-3" />
                  Locked
                </span>
              )
            }
          />
        ))}
      </SettingsGroup>
    </div>
  );
}
