import { useEffect, useState } from "react";
import { ArrowRight, CheckCircle2, ShieldCheck, Smartphone } from "lucide-react";

/**
 * Interactive App Preview welcome card & progressive boot view.
 * Gives visitors an instant App Preview summary before or as the app launches.
 */
export default function EmulatorLoading({
  config,
  mode = "preview", // 'preview' | 'loading'
  onLaunch,
}) {
  const [progress, setProgress] = useState(mode === "loading" ? 28 : 100);

  useEffect(() => {
    if (mode !== "loading") return undefined;
    const t1 = setTimeout(() => setProgress(62), 80);
    const t2 = setTimeout(() => setProgress(88), 220);
    const t3 = setTimeout(() => setProgress(96), 700);
    const t4 = setTimeout(() => setProgress(99), 1800);
    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
      clearTimeout(t3);
      clearTimeout(t4);
    };
  }, [mode]);

  if (mode === "loading") {
    return (
      <div className="flex-1 flex flex-col items-center justify-center px-7 text-center bg-slate-950 text-white">
        <img
          src={config.iconPath}
          alt={config.displayName}
          className="w-20 h-20 rounded-[20px] object-cover shadow-[0_14px_34px_rgba(0,0,0,0.45)] mb-5 animate-pulse"
        />
        <h3 className="text-[18px] font-bold tracking-tight">{config.displayName}</h3>
        <p className="text-[12px] text-white/60 mt-1 mb-6">
          Initializing isolated browser runtime...
        </p>
        <div className="w-44 h-1.5 rounded-full bg-white/15 overflow-hidden">
          <div
            style={{ width: `${progress}%`, backgroundColor: config.accentColor }}
            className="h-full rounded-full transition-all duration-200 ease-out"
          />
        </div>
        <span className="mt-2.5 text-[10.5px] font-mono text-white/45">
          {progress}% · Preview Sandbox
        </span>
      </div>
    );
  }

  return (
    <div className="flex-1 flex flex-col justify-between px-5 py-5 bg-gradient-to-b from-slate-950 via-slate-900 to-slate-950 text-white overflow-y-auto">
      <div>
        <div className="flex items-center gap-3.5 mt-1">
          <img
            src={config.iconPath}
            alt={config.displayName}
            className="w-16 h-16 rounded-[18px] object-cover ring-1 ring-white/20 shadow-[0_12px_28px_rgba(0,0,0,0.45)] shrink-0"
          />
          <div className="min-w-0">
            <div className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-white/10 text-[10px] font-semibold uppercase tracking-wider text-white/80 mb-1">
              <Smartphone className="w-2.5 h-2.5" />
              App Preview · v{config.version}
            </div>
            <h3 className="text-[18px] font-bold leading-tight truncate">
              {config.displayName}
            </h3>
            <p className="text-[12px] text-white/65 truncate">{config.subtitle}</p>
          </div>
        </div>

        <p className="mt-4 text-[12.5px] leading-relaxed text-white/80">
          {config.description}
        </p>

        <div className="mt-4 rounded-2xl bg-white/[0.06] border border-white/10 p-3.5 space-y-2.5">
          <div className="text-[10.5px] font-semibold uppercase tracking-wider text-white/55">
            Interactive Features Ready
          </div>
          {config.highlights.map((item) => (
            <div key={item} className="flex items-start gap-2 text-[12px] text-white/90">
              <CheckCircle2
                className="w-3.5 h-3.5 shrink-0 mt-0.5"
                style={{ color: config.accentColor }}
              />
              <span className="leading-snug">{item}</span>
            </div>
          ))}
        </div>

        <div className="mt-3 rounded-xl bg-emerald-500/10 border border-emerald-400/20 px-3 py-2 flex items-start gap-2">
          <ShieldCheck className="w-3.5 h-3.5 text-emerald-400 shrink-0 mt-0.5" />
          <p className="text-[10.5px] leading-snug text-emerald-200/90">
            Safe Demo Mode: Production writes, real OTPs, real payments, and public submissions are disabled.
          </p>
        </div>
      </div>

      <button
        type="button"
        onClick={onLaunch}
        style={{ backgroundColor: config.brandColor }}
        className="mt-4 w-full py-3 px-4 rounded-2xl text-white font-semibold text-[13.5px] flex items-center justify-center gap-2 shadow-[0_10px_24px_rgba(0,0,0,0.35)] hover:brightness-110 active:scale-[0.98] transition-all"
      >
        <span>Launch {config.displayName}</span>
        <ArrowRight className="w-4 h-4" />
      </button>
    </div>
  );
}
