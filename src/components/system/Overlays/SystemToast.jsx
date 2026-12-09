import { Bell } from "lucide-react";
import { useDesktopStore } from "../../../store/desktopStore";

export default function SystemToast() {
  const toast = useDesktopStore((s) => s.systemToast);
  const dismissToast = useDesktopStore((s) => s.dismissToast);

  if (!toast) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      onClick={dismissToast}
      className="os-surface tahoe-glass-elevated fixed top-[44px] right-3 z-[9300] max-w-[310px] rounded-[18px] px-4 py-3 flex items-center gap-3 cursor-pointer"
    >
      <div className="w-7 h-7 rounded-lg bg-[#007aff] text-white flex items-center justify-center shrink-0">
        <Bell className="w-3.5 h-3.5" />
      </div>
      <div className="min-w-0">
        <div className="text-[12px] font-semibold leading-tight">{toast.title}</div>
        {toast.message && (
          <div className="text-[11px] opacity-70 truncate mt-0.5">{toast.message}</div>
        )}
      </div>
    </div>
  );
}
