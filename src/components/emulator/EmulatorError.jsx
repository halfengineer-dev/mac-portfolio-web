import { AlertTriangle, RotateCcw, RefreshCw } from "lucide-react";

export default function EmulatorError({
  appName = "Mobile App",
  error,
  onRetry,
  onResetSession,
}) {
  return (
    <div className="flex-1 flex flex-col items-center justify-center px-6 text-center bg-slate-950 text-white">
      <div className="w-12 h-12 rounded-2xl bg-red-500/15 border border-red-400/25 flex items-center justify-center mb-4">
        <AlertTriangle className="w-6 h-6 text-red-400" />
      </div>
      <h3 className="text-[16px] font-bold">Preview Runtime Interrupted</h3>
      <p className="text-[12px] text-white/65 mt-1.5 leading-relaxed max-w-[260px]">
        {error?.message || `${appName} encountered an unexpected preview error.`}
      </p>

      <div className="mt-5 flex flex-col w-full max-w-[220px] gap-2">
        <button
          type="button"
          onClick={onRetry}
          className="w-full py-2.5 px-4 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-[12.5px] font-semibold flex items-center justify-center gap-2 transition-colors"
        >
          <RefreshCw className="w-3.5 h-3.5" />
          Retry Preview
        </button>
        <button
          type="button"
          onClick={onResetSession}
          className="w-full py-2 px-4 rounded-xl bg-white/10 hover:bg-white/15 text-white/85 text-[12px] font-medium flex items-center justify-center gap-2 transition-colors"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          Reset Demo Session
        </button>
      </div>
    </div>
  );
}
