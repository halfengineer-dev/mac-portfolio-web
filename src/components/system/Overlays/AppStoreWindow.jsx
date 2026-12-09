import { Star } from "lucide-react";
import { APP_STORE_ITEMS } from "../../../constants/systemData";
import { useDesktopStore } from "../../../store/desktopStore";
import WindowFrame from "../../windows/WindowFrame";

export default function AppStoreWindow() {
  const openWindow = useDesktopStore((s) => s.openWindow);

  return (
    <WindowFrame
      windowId="appStore"
      title="Portfolio App Store"
      widthClass="w-[min(94vw,660px)]"
      initialPosition={{ top: 82, left: 150 }}
    >
      <div className="p-5 os-scroll overflow-y-auto space-y-4">
        <div className="rounded-[14px] p-4 bg-gradient-to-r from-[#007aff] to-[#5856d6] text-white">
          <div className="text-[10.5px] font-semibold uppercase tracking-wider opacity-85">
            Featured Experience
          </div>
          <h3 className="text-[18px] font-bold mt-0.5">
            Sourav Dubey — Engineering Suite
          </h3>
          <p className="text-[12px] opacity-90 mt-1">
            Explore Full-Stack Web, React Native Mobile (Jikeleza), and EVM Blockchain applications.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {APP_STORE_ITEMS.map((app) => (
            <div
              key={app.id}
              className="p-3 rounded-[12px] border border-[var(--os-separator)] bg-black/[0.025] dark:bg-white/[0.03] flex items-center justify-between gap-3"
            >
              <div className="flex items-center gap-3 min-w-0">
                <img
                  src={app.icon}
                  alt={app.name}
                  className="w-11 h-11 object-contain rounded-xl shrink-0"
                />
                <div className="min-w-0">
                  <div className="text-[13px] font-semibold truncate">{app.name}</div>
                  <div className="text-[11px] opacity-65 truncate">{app.subtitle}</div>
                  <div className="flex items-center gap-1 text-[10.5px] opacity-70 mt-0.5">
                    <Star className="w-3 h-3 fill-amber-400 text-amber-400" />
                    <span>{app.rating}</span>
                    <span>· v{app.version}</span>
                  </div>
                </div>
              </div>

              <button
                type="button"
                onClick={() => openWindow(app.id)}
                className="px-3 py-1 rounded-full bg-[#007aff]/12 text-[#007aff] hover:bg-[#007aff] hover:text-white text-[11.5px] font-semibold transition-colors shrink-0"
              >
                OPEN
              </button>
            </div>
          ))}
        </div>
      </div>
    </WindowFrame>
  );
}
