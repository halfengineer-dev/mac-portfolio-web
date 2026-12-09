import { useEffect, useRef, useState } from "react";
import { Save, X } from "lucide-react";

export default function InteractiveEditor({ app, vfs, palette, onExit }) {
  const [content, setContent] = useState(app.content || "");
  const [savedContent, setSavedContent] = useState(app.content || "");
  const [vimMode, setVimMode] = useState(app.mode === "vim" ? "NORMAL" : "EDIT");
  const [cmdBuffer, setCmdBuffer] = useState("");
  const [statusMsg, setStatusMsg] = useState(
    app.mode === "vim"
      ? `"${app.path}" ${app.isNew ? "[New]" : ""} — Press 'i' to insert, Esc for Normal, :wq to save & exit`
      : `GNU nano (Virtual) — ${app.path}`
  );
  const textareaRef = useRef(null);

  const isDirty = content !== savedContent;
  const lineCount = content.split("\n").length;

  useEffect(() => {
    textareaRef.current?.focus();
  }, []);

  const handleSave = () => {
    const res = vfs.writeFile(app.path, content, "/");
    if (res.error) {
      setStatusMsg(`Error saving: ${res.error}`);
      return false;
    }
    setSavedContent(content);
    setStatusMsg(`"${app.path}" ${lineCount}L, ${content.length}B written`);
    return true;
  };

  const executeVimCmd = (raw) => {
    const cmd = raw.trim();
    if (cmd === ":w") {
      handleSave();
    } else if (cmd === ":wq" || cmd === ":x") {
      if (handleSave()) onExit(`Saved ${app.path}`);
    } else if (cmd === ":q") {
      if (isDirty) {
        setStatusMsg("E37: No write since last change (add ! to override or use :wq)");
      } else {
        onExit();
      }
    } else if (cmd === ":q!") {
      onExit();
    } else {
      setStatusMsg(`E492: Not an editor command: ${cmd}`);
    }
    setCmdBuffer("");
    setVimMode("NORMAL");
  };

  const handleKeyDown = (e) => {
    if (app.mode === "nano") {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "o") {
        e.preventDefault();
        handleSave();
      } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "x") {
        e.preventDefault();
        onExit(isDirty ? `Exited ${app.path} (unsaved changes discarded)` : null);
      }
      return;
    }

    // Vim mode
    if (vimMode === "COMMAND") {
      e.preventDefault();
      if (e.key === "Escape") {
        setCmdBuffer("");
        setVimMode("NORMAL");
      } else if (e.key === "Enter") {
        executeVimCmd(cmdBuffer);
      } else if (e.key === "Backspace") {
        if (cmdBuffer.length <= 1) {
          setCmdBuffer("");
          setVimMode("NORMAL");
        } else {
          setCmdBuffer((prev) => prev.slice(0, -1));
        }
      } else if (e.key.length === 1) {
        setCmdBuffer((prev) => prev + e.key);
      }
      return;
    }

    if (vimMode === "INSERT") {
      if (e.key === "Escape") {
        e.preventDefault();
        setVimMode("NORMAL");
        setStatusMsg("-- NORMAL --");
      }
      return;
    }

    // NORMAL mode
    if (e.key === "i" || e.key === "a") {
      e.preventDefault();
      setVimMode("INSERT");
      setStatusMsg("-- INSERT --");
    } else if (e.key === ":") {
      e.preventDefault();
      setVimMode("COMMAND");
      setCmdBuffer(":");
    } else if (!e.metaKey && !e.ctrlKey && e.key.length === 1) {
      e.preventDefault();
    }
  };

  return (
    <div
      className="flex flex-col h-full min-h-[260px] select-text"
      style={{ color: palette.foreground }}
    >
      {/* Top Bar */}
      <div className="px-3 py-1.5 border-b border-white/10 flex items-center justify-between gap-2 text-[11.5px] bg-white/[0.04] shrink-0">
        <div className="flex items-center gap-2 min-w-0">
          <span
            className="px-1.5 py-0.5 rounded text-[10px] font-bold uppercase"
            style={{ backgroundColor: `${palette.info}26`, color: palette.info }}
          >
            {app.mode}
          </span>
          <span className="truncate font-semibold">{app.path}</span>
          {isDirty && (
            <span style={{ color: palette.warning }} className="text-[11px] shrink-0">
              [Modified]
            </span>
          )}
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={handleSave}
            className="px-2 py-0.5 rounded bg-white/10 hover:bg-white/20 flex items-center gap-1 text-[11px]"
          >
            <Save className="w-3 h-3" />
            <span>Save</span>
          </button>
          <button
            type="button"
            onClick={() => onExit()}
            className="px-2 py-0.5 rounded bg-white/10 hover:bg-red-500/30 flex items-center gap-1 text-[11px]"
          >
            <X className="w-3 h-3" />
            <span>Quit</span>
          </button>
        </div>
      </div>

      {/* Editor Body with Line Numbers */}
      <div className="flex-1 min-h-0 flex overflow-hidden">
        <div
          aria-hidden="true"
          className="py-2.5 px-2 text-right select-none border-r border-white/8 overflow-hidden shrink-0 tabular-nums"
          style={{ color: palette.muted, minWidth: 36 }}
        >
          {Array.from({ length: Math.max(12, lineCount) }, (_, idx) => (
            <div key={idx} className="leading-[1.55]">
              {idx < lineCount ? idx + 1 : "~"}
            </div>
          ))}
        </div>

        <textarea
          ref={textareaRef}
          value={content}
          onChange={(e) => {
            if (app.mode === "vim" && vimMode !== "INSERT") return;
            setContent(e.target.value);
          }}
          onKeyDown={handleKeyDown}
          spellCheck={false}
          aria-label={`Editing ${app.path}`}
          className="flex-1 w-full h-full p-2.5 bg-transparent outline-none resize-none leading-[1.55] os-scroll"
          style={{ color: palette.foreground, caretColor: palette.cursor }}
        />
      </div>

      {/* Bottom Status / Command Line */}
      <div className="px-3 py-1.5 border-t border-white/10 bg-white/[0.04] flex items-center justify-between gap-2 text-[11px] shrink-0">
        <span className="truncate" style={{ color: vimMode === "COMMAND" ? palette.warning : palette.muted }}>
          {vimMode === "COMMAND" ? `${cmdBuffer}▌` : statusMsg}
        </span>
        {app.mode === "nano" ? (
          <div className="flex items-center gap-2 shrink-0" style={{ color: palette.muted }}>
            <span>^O Save</span>
            <span>^X Exit</span>
          </div>
        ) : (
          <div className="flex items-center gap-2 shrink-0" style={{ color: palette.muted }}>
            <span>{vimMode}</span>
            <span>{lineCount}L</span>
          </div>
        )}
      </div>
    </div>
  );
}
