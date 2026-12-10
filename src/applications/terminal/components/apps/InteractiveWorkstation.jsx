import { useEffect, useState } from "react";
import { ExternalLink, Globe, Server, ShieldCheck, Terminal as TermIcon, X } from "lucide-react";
import { locations, techStack } from "../../../../constants/index.js";
import { OWNER_PROFILE } from "../../../../constants/systemData.js";

export function InteractiveSsh({ palette, desktopActions, onExit }) {
  const [input, setInput] = useState("");
  const [log, setLog] = useState([
    { tone: "muted", text: "Connected to sourav.frpc.tech (OpenSSH_9.9 simulated)." },
    { tone: "success", text: `Welcome to ${OWNER_PROFILE.name}'s Portfolio Workstation!` },
    { tone: "info", text: `${OWNER_PROFILE.role} · ${OWNER_PROFILE.location}` },
    { tone: "muted", text: "Commands: status, stack, projects, jikeleza, resume, contact, exit" },
  ]);

  const runRemote = (raw) => {
    const cmd = raw.trim().toLowerCase();
    if (!cmd) return;
    if (cmd === "exit" || cmd === "logout" || cmd === "q") {
      onExit("Connection to portfolio closed.");
      return;
    }

    let reply = [];
    if (cmd === "help") {
      reply = [{ tone: "info", text: "Remote commands: status, stack, projects, jikeleza, resume, contact, clear, exit" }];
    } else if (cmd === "clear") {
      setLog([]);
      return;
    } else if (cmd === "status") {
      reply = [
        { tone: "success", text: `Availability: ${OWNER_PROFILE.availability}` },
        { tone: "default", text: `Latest Update: ${OWNER_PROFILE.latestUpdate}` },
      ];
    } else if (cmd === "stack") {
      reply = techStack.map((g) => ({ tone: "default", text: `${g.category}: ${g.items.join(", ")}` }));
    } else if (cmd === "projects") {
      reply = locations.work.children.map((p) => ({
        tone: "info",
        text: `▸ ${p.name} — ${p.summary}`,
      }));
    } else if (cmd === "jikeleza") {
      desktopActions?.openFinder?.("work", 5, "Jikeleza");
      reply = [{ tone: "success", text: "Triggered Finder -> Projects/Jikeleza on desktop." }];
    } else if (cmd === "resume") {
      desktopActions?.openWindow?.("resume");
      reply = [{ tone: "success", text: "Opened Sourav_Dubey_Resume.pdf on desktop." }];
    } else if (cmd === "contact") {
      desktopActions?.openWindow?.("contact");
      reply = [{ tone: "success", text: `Email: ${OWNER_PROFILE.email} (Contacts card opened)` }];
    } else {
      reply = [{ tone: "error", text: `remote-zsh: command not found: ${cmd}` }];
    }

    setLog((prev) => [
      ...prev,
      { tone: "prompt", text: `sourav@portfolio ~ % ${raw.trim()}` },
      ...reply,
    ]);
  };

  return (
    <div className="flex flex-col h-full min-h-[260px] p-3" style={{ color: palette.foreground }}>
      <div className="pb-2 border-b border-white/10 flex items-center justify-between gap-2 text-[11.5px]">
        <div className="flex items-center gap-2">
          <ShieldCheck className="w-4 h-4" style={{ color: palette.success }} />
          <span className="font-semibold">SSH Session · sourav@portfolio</span>
        </div>
        <button
          type="button"
          onClick={() => onExit("Connection to portfolio closed.")}
          className="px-2 py-0.5 rounded bg-white/10 hover:bg-white/20 flex items-center gap-1 text-[11px]"
        >
          <X className="w-3 h-3" />
          <span>Disconnect</span>
        </button>
      </div>

      <div className="flex flex-wrap gap-1.5 py-2 border-b border-white/8 text-[11px]">
        {["status", "projects", "stack", "jikeleza", "resume", "contact"].map((c) => (
          <button
            key={c}
            type="button"
            onClick={() => runRemote(c)}
            className="px-2 py-0.5 rounded bg-white/8 hover:bg-white/16 transition-colors"
            style={{ color: palette.info }}
          >
            {c}
          </button>
        ))}
      </div>

      <div className="flex-1 overflow-auto os-scroll py-2 space-y-1">
        {log.map((item, idx) => (
          <div
            key={idx}
            style={{
              color:
                item.tone === "success"
                  ? palette.success
                  : item.tone === "info"
                    ? palette.info
                    : item.tone === "error"
                      ? palette.error
                      : item.tone === "prompt"
                        ? palette.prompt
                        : item.tone === "muted"
                          ? palette.muted
                          : palette.foreground,
            }}
          >
            {item.text}
          </div>
        ))}
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          runRemote(input);
          setInput("");
        }}
        className="pt-2 border-t border-white/10 flex items-center gap-2"
      >
        <span style={{ color: palette.prompt }} className="shrink-0">
          sourav@portfolio ~ %
        </span>
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          autoFocus
          placeholder="type remote command or 'exit'..."
          className="w-full bg-transparent outline-none"
          style={{ color: palette.foreground }}
        />
      </form>
    </div>
  );
}

export function InteractiveDevServer({ app, palette, desktopActions, onExit }) {
  const [hmrCount, setHmrCount] = useState(0);

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === "q" || (e.ctrlKey && e.key.toLowerCase() === "c")) {
        e.preventDefault();
        onExit("Stopped local dev server.");
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onExit]);

  const matchedProject =
    locations.work.children.find((p) =>
      app.projectName?.toLowerCase().includes(p.name.toLowerCase())
    ) || locations.work.children[0];

  return (
    <div className="flex flex-col h-full min-h-[260px] p-3 space-y-3 overflow-auto os-scroll" style={{ color: palette.foreground }}>
      <div className="flex items-center justify-between gap-2 pb-2 border-b border-white/10">
        <div className="flex items-center gap-2 text-[12px]">
          <Server className="w-4 h-4" style={{ color: palette.success }} />
          <span className="font-semibold">Vite Dev Server (Simulated)</span>
          <span
            className="px-1.5 py-0.5 rounded text-[10px]"
            style={{ backgroundColor: `${palette.success}22`, color: palette.success }}
          >
            RUNNING
          </span>
        </div>
        <button
          type="button"
          onClick={() => onExit("Stopped local dev server.")}
          className="px-2 py-0.5 rounded bg-white/10 hover:bg-red-500/30 text-[11px]"
        >
          Stop (q / Ctrl+C)
        </button>
      </div>

      <div className="space-y-1 text-[12px]">
        <div>
          <span style={{ color: palette.success }}>➜</span> Local:{" "}
          <span style={{ color: palette.info }}>http://localhost:{app.port}/</span>
        </div>
        <div style={{ color: palette.muted }}>➜ Network: simulated in portfolio sandbox</div>
        <div style={{ color: palette.muted }}>➜ Watching: {app.cwd}</div>
      </div>

      {/* Interactive Mini Preview inside Terminal */}
      <div className="rounded-[12px] border border-white/15 bg-white/[0.04] p-3 space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 text-[11.5px]" style={{ color: palette.info }}>
            <Globe className="w-3.5 h-3.5" />
            <span>Live Local Preview — {matchedProject.name}</span>
          </div>
          <span className="text-[10.5px]" style={{ color: palette.muted }}>
            HMR updates: {hmrCount}
          </span>
        </div>

        <p className="text-[12px] opacity-85">{matchedProject.summary}</p>
        <div className="flex flex-wrap gap-1.5">
          {(matchedProject.techStack || []).map((t) => (
            <span key={t} className="px-2 py-0.5 rounded bg-white/10 text-[10.5px]">
              {t}
            </span>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2 pt-1">
          <button
            type="button"
            onClick={() => desktopActions?.openFinder?.("work", matchedProject.id, matchedProject.name)}
            className="px-2.5 py-1 rounded-md bg-[#007aff] text-white text-[11px] flex items-center gap-1 hover:brightness-110"
          >
            <ExternalLink className="w-3 h-3" />
            <span>Open in Finder</span>
          </button>
          <button
            type="button"
            onClick={() => setHmrCount((c) => c + 1)}
            className="px-2.5 py-1 rounded-md bg-white/10 hover:bg-white/20 text-[11px] flex items-center gap-1"
          >
            <TermIcon className="w-3 h-3" />
            <span>Trigger HMR Reload</span>
          </button>
        </div>
      </div>
    </div>
  );
}
