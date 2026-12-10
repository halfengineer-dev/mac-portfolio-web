import { useState } from "react";
import { Cpu, Globe, MapPin, ShieldCheck } from "lucide-react";
import { OWNER_PROFILE } from "../../../constants/systemData";
import { useDesktopStore } from "../../../store/desktopStore";
import { useCmsStore } from "../../../store/cmsStore";
import { useMomentsStore } from "../../../applications/moments/store/momentsStore";
import { selectNextMoment } from "../../../applications/moments/engine/momentsEngine";
import WindowFrame from "../../windows/WindowFrame";

export default function AboutThisMac() {
  const openWindow = useDesktopStore((s) => s.openWindow);
  const profile = useCmsStore((s) => s.data.profile);
  const portfolioMoments = useCmsStore((s) => s.data.portfolioMoments);
  const [secretRevealed, setSecretRevealed] = useState(false);

  const handleSerialReveal = () => {
    setSecretRevealed((v) => !v);
    const mStore = useMomentsStore.getState();
    mStore.unlockAboutMacEasterEgg();
    const candidate = selectNextMoment({
      config: portfolioMoments,
      prefs: mStore.prefs,
      session: mStore.session,
      context: {
        cmsData: useCmsStore.getState().data,
        windows: useDesktopStore.getState().windows,
      },
      trigger: "about_mac_easter_egg",
    });
    if (candidate && !mStore.activeMoment) {
      mStore.presentMoment(candidate, { manual: false, source: "about_mac_easter_egg" });
    }
  };

  const name = profile?.fullName || OWNER_PROFILE.name;
  const initials = name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0].toUpperCase())
    .join("") || "SD";
  const roles =
    profile?.hero?.professionLabels?.length > 0
      ? profile.hero.professionLabels
      : OWNER_PROFILE.roles;
  const sys = profile?.systemIdentity;

  return (
    <WindowFrame
      windowId="aboutThisMac"
      title="About This Mac"
      widthClass="w-[min(92vw,340px)]"
      initialPosition={{ top: 88, left: 160 }}
    >
      <div className="p-6 flex flex-col items-center text-center">
        {profile?.profileAvatar ? (
          <img
            src={profile.profileAvatar}
            alt={name}
            className="w-20 h-20 rounded-2xl object-cover shadow-lg mb-4"
          />
        ) : (
          <div className="w-20 h-20 rounded-2xl bg-gradient-to-br from-[#007aff] via-[#5856d6] to-[#af52de] text-white flex items-center justify-center text-[26px] font-bold shadow-lg mb-4">
            {initials}
          </div>
        )}

        <h3 className="text-[20px] font-bold tracking-tight">{name}</h3>
        <p className="text-[12px] font-medium text-[#007aff] mt-0.5">
          {sys?.portfolioVersion || OWNER_PROFILE.portfolioVersion}
        </p>

        <div className="flex flex-wrap items-center justify-center gap-1.5 mt-3">
          {roles.map((role) => (
            <span
              key={role}
              className="text-[11px] font-medium px-2 py-0.5 rounded-full bg-black/7 dark:bg-white/10"
            >
              {role}
            </span>
          ))}
        </div>

        <div className="w-full mt-5 pt-4 border-t border-[var(--os-separator)] space-y-2 text-[12px] text-left">
          <div className="flex items-center justify-between gap-2">
            <span className="opacity-60 flex items-center gap-1.5">
              <Cpu className="w-3.5 h-3.5" /> System
            </span>
            <span className="font-medium text-right">
              {sys?.osName || OWNER_PROFILE.osName}
            </span>
          </div>
          <div className="flex items-center justify-between gap-2">
            <span className="opacity-60 flex items-center gap-1.5">
              <MapPin className="w-3.5 h-3.5" /> Location
            </span>
            <span className="font-medium text-right">
              {profile?.location || OWNER_PROFILE.location}
            </span>
          </div>
          <div className="flex items-center justify-between gap-2">
            <span className="opacity-60 flex items-center gap-1.5">
              <Globe className="w-3.5 h-3.5" /> Website
            </span>
            <span className="font-medium text-right">
              {profile?.website || OWNER_PROFILE.website}
            </span>
          </div>
          <div className="flex items-center justify-between gap-2">
            <span className="opacity-60 flex items-center gap-1.5">
              <ShieldCheck className="w-3.5 h-3.5" /> Serial
            </span>
            <button
              type="button"
              onClick={handleSerialReveal}
              title="Click for build info"
              className="font-mono text-[11px] opacity-80 hover:opacity-100 hover:text-[#007aff] transition-colors cursor-pointer"
            >
              {sys?.serialNumber || OWNER_PROFILE.serialNumber}
            </button>
          </div>
          {secretRevealed && (
            <div className="mt-2 px-2.5 py-2 rounded-[10px] bg-[#007aff]/10 border border-[#007aff]/20 text-[11px] text-left leading-relaxed">
              <span className="font-semibold text-[#007aff]">Developer Note:</span> Crafted with React,
              Tailwind CSS, Zustand, GSAP, and a custom Postgres CMS. Try <code className="font-mono">neofetch</code> or{" "}
              <code className="font-mono">matrix</code> in Terminal!
            </div>
          )}
        </div>

        <div className="mt-5 flex items-center gap-2 w-full">
          <button
            type="button"
            onClick={() =>
              openWindow("systemSettings", null, { settingsTab: "about" })
            }
            className="flex-1 py-1.5 px-3 rounded-[8px] bg-black/8 dark:bg-white/12 hover:bg-black/14 dark:hover:bg-white/18 text-[12.5px] font-medium"
          >
            More Info...
          </button>
          <button
            type="button"
            onClick={() => openWindow("resume")}
            className="flex-1 py-1.5 px-3 rounded-[8px] bg-[#007aff] text-white hover:opacity-95 text-[12.5px] font-medium"
          >
            View Resume
          </button>
        </div>
      </div>
    </WindowFrame>
  );
}
