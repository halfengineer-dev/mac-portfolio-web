import { useEffect, useState } from "react";
import { X } from "lucide-react";

const BASE_PROCESSES = [
  { pid: 1, user: "root", cpu: 0.4, mem: 0.8, time: "14:22.10", name: "launchd" },
  { pid: 142, user: "_windowserver", cpu: 5.8, mem: 3.4, time: "09:41.05", name: "WindowServer" },
  { pid: 318, user: "sourav", cpu: 1.9, mem: 2.1, time: "02:18.44", name: "Finder" },
  { pid: 405, user: "sourav", cpu: 2.6, mem: 1.7, time: "01:05.82", name: "Terminal" },
  { pid: 412, user: "sourav", cpu: 0.6, mem: 0.4, time: "00:12.30", name: "zsh" },
  { pid: 529, user: "sourav", cpu: 4.1, mem: 4.6, time: "04:50.11", name: "node (vite)" },
  { pid: 614, user: "sourav", cpu: 1.2, mem: 2.8, time: "01:44.09", name: "jikeleza-metro" },
  { pid: 702, user: "sourav", cpu: 0.8, mem: 1.5, time: "00:39.77", name: "Docker (sim)" },
];

export default function InteractiveMonitor({ variant = "top", palette, onExit }) {
  const [tick, setTick] = useState(0);

  useEffect(() => {
    const id = setInterval(() => setTick((t) => t + 1), 1200);
    return () => clearInterval(id);
  }, []);

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === "q" || e.key === "Escape" || (e.ctrlKey && e.key.toLowerCase() === "c")) {
        e.preventDefault();
        onExit();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onExit]);

  const rows = BASE_PROCESSES.map((p, idx) => {
    const delta = Math.sin(tick * 0.9 + idx * 1.3) * 0.6;
    const cpu = Math.max(0.1, Number((p.cpu + delta).toFixed(1)));
    return { ...p, cpu };
  }).sort((a, b) => b.cpu - a.cpu);

  const totalCpu = rows.reduce((s, r) => s + r.cpu, 0).toFixed(1);

  return (
    <div className="flex flex-col h-full min-h-[250px] p-3 text-[12px]" style={{ color: palette.foreground }}>
      <div className="flex items-center justify-between gap-2 pb-2 border-b border-white/10">
        <div>
          <span className="font-bold uppercase" style={{ color: palette.info }}>
            {variant}
          </span>
          <span className="ml-2 text-[11px]" style={{ color: palette.muted }}>
            Simulated macOS Process Monitor · CPU: {totalCpu}% · Mem: 18.0 GB
          </span>
        </div>
        <button
          type="button"
          onClick={onExit}
          className="px-2 py-0.5 rounded bg-white/10 hover:bg-white/20 flex items-center gap-1 text-[11px]"
        >
          <X className="w-3 h-3" />
          <span>Quit (q)</span>
        </button>
      </div>

      {variant === "htop" && (
        <div className="my-2.5 grid grid-cols-1 sm:grid-cols-2 gap-2 text-[11px]">
          <div className="p-2 rounded bg-white/[0.04] border border-white/10">
            <div className="flex justify-between mb-1">
              <span style={{ color: palette.info }}>CPU [Simulated M3 Pro]</span>
              <span>{totalCpu}%</span>
            </div>
            <div className="h-2 rounded-full bg-white/10 overflow-hidden">
              <div
                className="h-full rounded-full transition-all duration-500"
                style={{ width: `${Math.min(100, Number(totalCpu) * 2)}%`, backgroundColor: palette.success }}
              />
            </div>
          </div>
          <div className="p-2 rounded bg-white/[0.04] border border-white/10">
            <div className="flex justify-between mb-1">
              <span style={{ color: palette.info }}>Memory [18.0G Unified]</span>
              <span>6.4G / 18.0G</span>
            </div>
            <div className="h-2 rounded-full bg-white/10 overflow-hidden">
              <div
                className="h-full rounded-full"
                style={{ width: "36%", backgroundColor: palette.directory }}
              />
            </div>
          </div>
        </div>
      )}

      <div className="flex-1 overflow-auto os-scroll mt-2">
        <table className="w-full text-left border-collapse whitespace-nowrap">
          <thead>
            <tr style={{ color: palette.muted }} className="border-b border-white/10 text-[11px]">
              <th className="py-1 pr-3">PID</th>
              <th className="py-1 pr-3">USER</th>
              <th className="py-1 pr-3">%CPU</th>
              <th className="py-1 pr-3">%MEM</th>
              <th className="py-1 pr-3">TIME</th>
              <th className="py-1">COMMAND</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.pid} className="border-b border-white/5 hover:bg-white/[0.04]">
                <td className="py-1 pr-3 tabular-nums">{r.pid}</td>
                <td className="py-1 pr-3" style={{ color: palette.muted }}>{r.user}</td>
                <td className="py-1 pr-3 tabular-nums" style={{ color: r.cpu > 4 ? palette.warning : palette.success }}>
                  {r.cpu.toFixed(1)}
                </td>
                <td className="py-1 pr-3 tabular-nums">{r.mem.toFixed(1)}</td>
                <td className="py-1 pr-3 tabular-nums" style={{ color: palette.muted }}>{r.time}</td>
                <td className="py-1 font-medium">{r.name}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
