import { Copy, ExternalLink, Mail, MapPin } from "lucide-react";
import { socials } from "#constants";
import { OWNER_PROFILE } from "../../../constants/systemData";
import { useDesktopStore } from "../../../store/desktopStore";
import { useCmsStore } from "../../../store/cmsStore";
import {
  CategoryIcon,
  SettingsGroup,
  SettingsInfoBanner,
  SettingsRow,
} from "../components/SettingsPrimitives";

export default function AppleAccountScreen({ onNavigate }) {
  const showToast = useDesktopStore((s) => s.showToast);
  const openWindow = useDesktopStore((s) => s.openWindow);
  const cmsData = useCmsStore((s) => s.data);

  const profile = cmsData?.profile;
  const socialLinks = cmsData?.socialLinks?.length ? cmsData.socialLinks : socials;
  const fullName = profile?.fullName || OWNER_PROFILE.name;
  const roleText = profile?.professionalTitle || OWNER_PROFILE.role;
  const introText =
    profile?.shortIntroduction ||
    profile?.description ||
    "Building fast cross-platform mobile apps, full-stack web platforms, and EVM smart contract experiences.";
  const roles =
    profile?.hero?.professionLabels?.length > 0
      ? profile.hero.professionLabels
      : OWNER_PROFILE.roles;
  const location = profile?.location || OWNER_PROFILE.location;
  const availability = profile?.currentProfessionalStatus || OWNER_PROFILE.availability;
  const email = profile?.showEmailPublic === false ? "" : profile?.email || OWNER_PROFILE.email;
  const phone = profile?.showPhonePublic === false ? "" : profile?.phone || OWNER_PROFILE.phone;
  const website = profile?.website || OWNER_PROFILE.website;

  const copyValue = (label, value) => {
    if (!value) return;
    navigator.clipboard?.writeText(value).catch(() => {});
    showToast("Copied", `${label} copied to clipboard`, { appId: "system" });
  };

  return (
    <div className="space-y-4">
      {/* Portfolio Owner Profile Card */}
      <div className="rounded-[14px] border border-[var(--os-separator)] bg-black/[0.03] dark:bg-white/[0.055] p-5 flex flex-col items-center text-center">
        <CategoryIcon id="appleAccount" size="lg" />
        <h2 className="mt-3 text-[18px] font-bold tracking-tight">{fullName}</h2>
        <div className="text-[12px] text-[var(--text-secondary)] mt-0.5">
          Apple Account · Portfolio Owner Profile
        </div>
        <p className="mt-2 text-[12px] text-[var(--text-secondary)] max-w-md leading-relaxed">
          {roleText}. {introText}
        </p>

        <div className="mt-3 flex flex-wrap items-center justify-center gap-1.5">
          {roles.map((r) => (
            <span
              key={r}
              className="px-2.5 py-0.5 rounded-full text-[11px] font-medium bg-black/[0.06] dark:bg-white/[0.09]"
            >
              {r}
            </span>
          ))}
        </div>
      </div>

      <SettingsGroup title="Personal & Contact Information">
        <SettingsRow
          title="Name"
          right={<span className="text-[12.5px] text-[var(--text-secondary)]">{fullName}</span>}
        />
        <SettingsRow
          title="Location"
          right={
            <span className="inline-flex items-center gap-1 text-[12.5px] text-[var(--text-secondary)]">
              <MapPin className="w-3.5 h-3.5" />
              {location}
            </span>
          }
        />
        <SettingsRow
          title="Availability"
          right={
            <span className="text-[12px] font-medium text-[#30d158]">
              {availability}
            </span>
          }
        />
        {email && (
          <SettingsRow
            title="Email"
            subtitle={email}
            right={
              <button
                type="button"
                onClick={() => copyValue("Email", email)}
                className="px-2.5 py-1 rounded-[7px] bg-black/[0.06] dark:bg-white/[0.1] hover:bg-[var(--accent-primary)] hover:text-white text-[11.5px] font-medium inline-flex items-center gap-1 transition-colors"
              >
                <Copy className="w-3 h-3" />
                <span>Copy</span>
              </button>
            }
          />
        )}
        {phone && (
          <SettingsRow
            title="Phone"
            subtitle={phone}
            right={
              <button
                type="button"
                onClick={() => copyValue("Phone", phone)}
                className="px-2.5 py-1 rounded-[7px] bg-black/[0.06] dark:bg-white/[0.1] hover:bg-[var(--accent-primary)] hover:text-white text-[11.5px] font-medium inline-flex items-center gap-1 transition-colors"
              >
                <Copy className="w-3 h-3" />
                <span>Copy</span>
              </button>
            }
          />
        )}
        {website && (
          <SettingsRow
            title="Portfolio Website"
            subtitle={website.replace(/^https?:\/\//, "")}
            right={
              <a
                href={website}
                target="_blank"
                rel="noopener noreferrer"
                className="px-2.5 py-1 rounded-[7px] bg-black/[0.06] dark:bg-white/[0.1] hover:bg-[var(--accent-primary)] hover:text-white text-[11.5px] font-medium inline-flex items-center gap-1 transition-colors"
              >
                <span>Open</span>
                <ExternalLink className="w-3 h-3" />
              </a>
            }
          />
        )}
      </SettingsGroup>

      <SettingsGroup title="Connected Portfolio Links">
        {socialLinks.map((s) => {
          const href = s.url || s.link || "#";
          const label = s.label || s.text || s.platform;
          return (
            <SettingsRow
              key={s.id}
              title={label}
              subtitle={href.replace(/^https?:\/\//, "")}
              right={
                <a
                  href={href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-2.5 py-1 rounded-[7px] bg-black/[0.06] dark:bg-white/[0.1] hover:bg-[var(--accent-primary)] hover:text-white text-[11.5px] font-medium inline-flex items-center gap-1 transition-colors"
                >
                  <span>Open</span>
                  <ExternalLink className="w-3 h-3" />
                </a>
              }
            />
          );
        })}
      </SettingsGroup>

      <SettingsGroup title="Profile & Workspace Actions">
        <SettingsRow
          iconId="usersGroups"
          title="Visitor Display Preferences"
          subtitle="Customize your local visitor badge in Users & Groups"
          onClick={() => onNavigate("usersGroups")}
          right={<span className="text-[12px] text-[var(--accent-primary)]">Customize</span>}
        />
        <SettingsRow
          iconId="about"
          title="Open Contacts & Socials App"
          subtitle="Launch full Contact card or Resume PDF"
          right={
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => openWindow("contact")}
                className="px-2.5 py-1 rounded-[7px] bg-black/[0.06] dark:bg-white/[0.1] text-[11.5px] font-medium inline-flex items-center gap-1"
              >
                <Mail className="w-3 h-3" />
                <span>Contacts</span>
              </button>
              <button
                type="button"
                onClick={() => openWindow("resume")}
                className="px-2.5 py-1 rounded-[7px] bg-[var(--accent-primary)] text-white text-[11.5px] font-medium"
              >
                Resume
              </button>
            </div>
          }
        />
      </SettingsGroup>

      <SettingsInfoBanner title="Simulated Local Profile">
        This Apple Account view represents Sourav Dubey&apos;s public developer profile. No real
        Apple ID authentication or private personal credentials are used.
      </SettingsInfoBanner>
    </div>
  );
}
