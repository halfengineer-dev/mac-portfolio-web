import { useEffect, useState } from "react";

export default function TerminalInput({
  inputRef,
  prompt,
  value,
  onChange,
  onSubmit,
  onKeyDown,
  palette,
  settings,
  isRunning,
  onCancel,
}) {
  const [cursorPos, setCursorPos] = useState(value.length);
  const [focused, setFocused] = useState(true);

  const syncCursor = () => {
    const el = inputRef.current;
    if (el) {
      setCursorPos(el.selectionStart ?? value.length);
    }
  };

  useEffect(() => {
    syncCursor();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value]);

  const beforeCursor = value.slice(0, cursorPos);
  const charAtCursor = value[cursorPos] || " ";

  if (isRunning) {
    return (
      <div className="flex items-center gap-2 py-0.5 text-[12px]" style={{ color: palette.muted }}>
        <span className="inline-block w-2 h-2 rounded-full bg-amber-400 animate-pulse" />
        <span>Executing command...</span>
        <button
          type="button"
          onClick={onCancel}
          className="px-2 py-0.5 rounded bg-red-500/20 text-red-400 hover:bg-red-500/30 text-[11px]"
        >
          Cancel (Ctrl+C)
        </button>
      </div>
    );
  }

  const useNativeBar = settings.cursorStyle === "bar";

  return (
    <div
      className="flex items-center gap-1.5 py-0.5 relative"
      onClick={() => inputRef.current?.focus()}
    >
      {/* Dynamic zsh Prompt */}
      <span className="shrink-0 select-none whitespace-nowrap font-semibold">
        {prompt.prefix && <span style={{ color: palette.prompt }}>{prompt.prefix} </span>}
        {prompt.dir && <span style={{ color: palette.directory }}>{prompt.dir} </span>}
        {prompt.branch && <span style={{ color: palette.info }}>{prompt.branch} </span>}
        <span style={{ color: palette.prompt }}>{prompt.symbol}</span>
      </span>

      {/* Native visible input + synchronized block/underline cursor */}
      <div className="relative flex-1 min-w-0 overflow-hidden">
        {!useNativeBar && (
          <div
            aria-hidden="true"
            className="absolute inset-0 pointer-events-none whitespace-pre flex items-center"
          >
            <span className="invisible whitespace-pre">{beforeCursor}</span>
            <span
              className={`inline-block ${
                settings.cursorBlink && focused && !settings.reducedMotion
                  ? "animate-[pulse_1.05s_steps(2,start)_infinite]"
                  : ""
              }`}
              style={
                settings.cursorStyle === "underline"
                  ? {
                      borderBottom: `2px solid ${palette.cursor}`,
                      color: "transparent",
                    }
                  : {
                      backgroundColor: focused ? palette.cursor : "transparent",
                      color: focused ? palette.background : "transparent",
                      outline: focused ? "none" : `1px solid ${palette.cursor}`,
                    }
              }
            >
              {charAtCursor}
            </span>
          </div>
        )}

        <input
          ref={inputRef}
          type="text"
          value={value}
          onChange={(e) => {
            onChange(e.target.value);
            requestAnimationFrame(syncCursor);
          }}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              onSubmit();
              return;
            }
            onKeyDown(e);
            requestAnimationFrame(syncCursor);
          }}
          onClick={syncCursor}
          onKeyUp={syncCursor}
          onSelect={syncCursor}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          autoCapitalize="none"
          autoComplete="off"
          autoCorrect="off"
          spellCheck={false}
          enterKeyHint="send"
          aria-label="Terminal shell input"
          className="relative z-10 w-full bg-transparent outline-none p-0 m-0"
          style={{
            color: palette.foreground,
            caretColor: useNativeBar ? palette.cursor : "transparent",
          }}
        />
      </div>
    </div>
  );
}
