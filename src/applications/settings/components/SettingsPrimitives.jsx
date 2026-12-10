import {
  Accessibility,
  Activity,
  AtSign,
  BatteryCharging,
  Bell,
  Bluetooth,
  ChevronRight,
  Clock,
  Contrast,
  Disc,
  Fingerprint,
  Gamepad2,
  Globe,
  Hand,
  HardDrive,
  History,
  Hourglass,
  Image as ImageIcon,
  KeyRound,
  Laptop,
  ListChecks,
  Lock,
  Monitor,
  Moon,
  PanelBottom,
  Radio,
  RefreshCw,
  RotateCcw,
  Search,
  Settings as SettingsIcon,
  Share2,
  Shield,
  ShieldCheck,
  SlidersHorizontal,
  Sparkles,
  Users,
  Volume2,
  Wifi,
} from "lucide-react";
import SystemToggle from "../../../components/ui/SystemToggle";
import SystemSlider from "../../../components/ui/SystemSlider";
import { OWNER_PROFILE } from "../../../constants/systemData";

const ICON_MAP = {
  wifi: { icon: Wifi, bg: "bg-[#0a84ff]" },
  bluetooth: { icon: Bluetooth, bg: "bg-[#0a84ff]" },
  network: { icon: Globe, bg: "bg-[#0a84ff]" },
  vpn: { icon: Shield, bg: "bg-[#0a84ff]" },
  battery: { icon: BatteryCharging, bg: "bg-[#30d158]" },
  general: { icon: SettingsIcon, bg: "bg-[#636366]" },
  accessibility: { icon: Accessibility, bg: "bg-[#0a84ff]" },
  appearance: { icon: Contrast, bg: "bg-gradient-to-br from-[#2c2d34] to-[#0f1014]" },
  siri: {
    icon: Sparkles,
    bg: "bg-gradient-to-br from-[#ff375f] via-[#bf5af2] to-[#0a84ff]",
  },
  desktopDock: { icon: PanelBottom, bg: "bg-[#232630]" },
  displays: { icon: Monitor, bg: "bg-[#0a84ff]" },
  menuBar: { icon: SlidersHorizontal, bg: "bg-[#636366]" },
  spotlight: { icon: Search, bg: "bg-[#0a84ff]" },
  wallpaper: {
    icon: ImageIcon,
    bg: "bg-gradient-to-br from-[#32ade6] via-[#007aff] to-[#30d158]",
  },
  notifications: { icon: Bell, bg: "bg-[#ff453a]" },
  sound: { icon: Volume2, bg: "bg-[#ff2d55]" },
  focus: { icon: Moon, bg: "bg-[#5e5ce6]" },
  screenTime: { icon: Hourglass, bg: "bg-[#5e5ce6]" },
  lockScreen: { icon: Lock, bg: "bg-[#1c1d22]" },
  privacy: { icon: Hand, bg: "bg-[#0a84ff]" },
  touchId: { icon: Fingerprint, bg: "bg-[#ff375f]" },
  usersGroups: { icon: Users, bg: "bg-[#0a84ff]" },
  internetAccounts: { icon: AtSign, bg: "bg-[#0a84ff]" },
  gameCenter: {
    icon: Gamepad2,
    bg: "bg-gradient-to-br from-[#ff9f0a] via-[#ff375f] to-[#0a84ff]",
  },
  // General sub-screens
  about: { icon: Laptop, bg: "bg-[#636366]" },
  softwareUpdate: { icon: RefreshCw, bg: "bg-[#636366]" },
  storage: { icon: HardDrive, bg: "bg-[#636366]" },
  airdrop: { icon: Radio, bg: "bg-[#0a84ff]" },
  autofill: { icon: KeyRound, bg: "bg-[#636366]" },
  dateTime: { icon: Clock, bg: "bg-[#0a84ff]" },
  languageRegion: { icon: Globe, bg: "bg-[#0a84ff]" },
  loginItems: { icon: ListChecks, bg: "bg-[#636366]" },
  sharing: { icon: Share2, bg: "bg-[#636366]" },
  startupDisk: { icon: Disc, bg: "bg-[#636366]" },
  timeMachine: { icon: History, bg: "bg-[#18a999]" },
  deviceManagement: { icon: ShieldCheck, bg: "bg-[#636366]" },
  transferReset: { icon: RotateCcw, bg: "bg-[#636366]" },
  activity: { icon: Activity, bg: "bg-[#5e5ce6]" },
};

export function CategoryIcon({ id, size = "sm" }) {
  if (id === "appleAccount") {
    const dim = size === "lg" ? "w-14 h-14 text-[18px]" : size === "md" ? "w-8 h-8 text-[11px]" : "w-6 h-6 text-[10px]";
    return (
      <div
        className={`${dim} rounded-full overflow-hidden bg-gradient-to-br from-[#30d158] to-[#0a84ff] text-white font-bold flex items-center justify-center shrink-0 ring-1 ring-white/20 shadow-xs`}
      >
        <img
          src="/images/profile.png"
          alt={OWNER_PROFILE.name}
          className="w-full h-full object-cover object-top"
          onError={(e) => {
            e.currentTarget.style.display = "none";
          }}
        />
      </div>
    );
  }

  const def = ICON_MAP[id] || ICON_MAP.general;
  const Icon = def.icon;

  const sizeClass =
    size === "lg"
      ? "w-13 h-13 rounded-[14px] shadow-md"
      : size === "md"
      ? "w-7 h-7 rounded-[7px]"
      : "w-[22px] h-[22px] rounded-[6px]";

  const iconClass =
    size === "lg" ? "w-7 h-7" : size === "md" ? "w-4 h-4" : "w-[13px] h-[13px]";

  return (
    <span
      aria-hidden="true"
      className={`${sizeClass} ${def.bg} text-white flex items-center justify-center shrink-0 shadow-[inset_0_1px_0_rgba(255,255,255,0.28)]`}
    >
      <Icon className={iconClass} strokeWidth={2.1} />
    </span>
  );
}

export function SettingsHeroCard({ iconId, title, subtitle, badge }) {
  return (
    <div className="rounded-[14px] border border-[var(--os-separator)] bg-black/[0.03] dark:bg-white/[0.055] px-5 py-5 text-center flex flex-col items-center">
      <CategoryIcon id={iconId} size="lg" />
      <div className="mt-3 flex items-center gap-2 justify-center flex-wrap">
        <h2 className="text-[17px] font-bold tracking-[-0.015em] leading-tight">
          {title}
        </h2>
        {badge && (
          <span className="text-[10.5px] font-semibold px-2 py-0.5 rounded-full bg-[var(--accent-primary)]/14 text-[var(--accent-primary)]">
            {badge}
          </span>
        )}
      </div>
      {subtitle && (
        <p className="mt-1.5 text-[12px] text-[var(--text-secondary)] max-w-[460px] leading-relaxed">
          {subtitle}
        </p>
      )}
    </div>
  );
}

export function SettingsSectionTitle({ title, right }) {
  return (
    <div className="flex items-center justify-between px-1 mb-1.5">
      <h3 className="text-[12px] font-semibold text-[var(--text-secondary)] tracking-[-0.005em]">
        {title}
      </h3>
      {right}
    </div>
  );
}

export function SettingsGroup({ title, footer, children }) {
  return (
    <section className="space-y-1.5">
      {title && <SettingsSectionTitle title={title} />}
      <div className="rounded-[14px] border border-[var(--os-separator)] bg-black/[0.028] dark:bg-white/[0.052] divide-y divide-[var(--os-separator)] overflow-hidden">
        {children}
      </div>
      {footer && (
        <p className="px-2 text-[11px] text-[var(--text-tertiary)] leading-relaxed">
          {footer}
        </p>
      )}
    </section>
  );
}

export function SettingsRow({
  iconId,
  title,
  subtitle,
  right,
  onClick,
  className = "",
}) {
  const Tag = onClick ? "button" : "div";
  return (
    <Tag
      {...(onClick ? { type: "button", onClick } : {})}
      className={`w-full min-h-[44px] px-3.5 py-2.5 flex items-center justify-between gap-3 text-left ${
        onClick
          ? "hover:bg-black/[0.04] dark:hover:bg-white/[0.05] active:bg-black/[0.07] dark:active:bg-white/[0.08] transition-colors cursor-pointer"
          : ""
      } ${className}`}
    >
      <div className="flex items-center gap-3 min-w-0 flex-1">
        {iconId && <CategoryIcon id={iconId} size="md" />}
        <div className="min-w-0 flex-1">
          <div className="text-[13px] font-medium leading-snug">{title}</div>
          {subtitle && (
            <div className="text-[11.5px] text-[var(--text-secondary)] leading-snug mt-0.5">
              {subtitle}
            </div>
          )}
        </div>
      </div>
      {right && <div className="flex items-center gap-2 shrink-0">{right}</div>}
    </Tag>
  );
}

export function SettingsNavRow({ iconId, title, subtitle, value, onClick }) {
  return (
    <SettingsRow
      iconId={iconId}
      title={title}
      subtitle={subtitle}
      onClick={onClick}
      right={
        <span className="flex items-center gap-1.5 text-[12px] text-[var(--text-secondary)]">
          {value && <span className="truncate max-w-[140px]">{value}</span>}
          <ChevronRight className="w-4 h-4 opacity-55" />
        </span>
      }
    />
  );
}

export function SettingsToggleRow({
  iconId,
  title,
  subtitle,
  checked,
  onChange,
  disabled = false,
}) {
  return (
    <SettingsRow
      iconId={iconId}
      title={title}
      subtitle={subtitle}
      right={
        <SystemToggle
          checked={checked}
          onChange={onChange}
          label={title}
          disabled={disabled}
        />
      }
    />
  );
}

export function SettingsSliderRow({
  iconId,
  title,
  subtitle,
  value,
  min = 0,
  max = 100,
  step = 1,
  unit = "",
  onChange,
}) {
  return (
    <div className="px-3.5 py-3 space-y-2">
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          {iconId && <CategoryIcon id={iconId} size="md" />}
          <div className="min-w-0">
            <div className="text-[13px] font-medium">{title}</div>
            {subtitle && (
              <div className="text-[11.5px] text-[var(--text-secondary)]">{subtitle}</div>
            )}
          </div>
        </div>
        <span className="text-[12px] font-medium tabular-nums text-[var(--text-secondary)]">
          {typeof value === "number" && step < 1 ? value.toFixed(2) : value}
          {unit}
        </span>
      </div>
      <div className="pl-0.5">
        <SystemSlider
          value={value}
          min={min}
          max={max}
          onChange={
            step < 1
              ? (v) => onChange(Math.round(v * 100) / 100)
              : onChange
          }
          label={title}
        />
      </div>
    </div>
  );
}

export function SettingsSelectRow({
  iconId,
  title,
  subtitle,
  value,
  options,
  onChange,
}) {
  return (
    <SettingsRow
      iconId={iconId}
      title={title}
      subtitle={subtitle}
      right={
        <select
          aria-label={title}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className="px-2.5 py-1 rounded-[7px] text-[12px] font-medium bg-black/[0.06] dark:bg-white/[0.1] border border-[var(--os-separator)] outline-none focus:ring-2 focus:ring-[var(--accent-primary)] cursor-pointer"
        >
          {options.map((opt) => (
            <option
              key={opt.value}
              value={opt.value}
              className="bg-white text-black dark:bg-[#23252c] dark:text-white"
            >
              {opt.label}
            </option>
          ))}
        </select>
      }
    />
  );
}

export function SettingsInfoBanner({ title, children, tone = "neutral" }) {
  const toneClass =
    tone === "accent"
      ? "bg-[var(--accent-primary)]/10 border-[var(--accent-primary)]/25 text-[var(--text-primary)]"
      : tone === "warning"
      ? "bg-amber-500/10 border-amber-500/30"
      : "bg-black/[0.03] dark:bg-white/[0.045] border-[var(--os-separator)]";

  return (
    <div className={`rounded-[12px] border px-3.5 py-2.5 text-[12px] leading-relaxed ${toneClass}`}>
      {title && <div className="font-semibold mb-0.5">{title}</div>}
      <div className="text-[var(--text-secondary)]">{children}</div>
    </div>
  );
}
