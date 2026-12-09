import { useEffect, useMemo, useRef, useState } from "react";
import { AlignLeft, RotateCcw, X } from "lucide-react";
import { findActiveLyricIndex } from "../services/metadataService.js";
import { useMusicStore } from "../store/musicStore.js";

export default function LyricsView({ onClose, embedded = false }) {
  const currentTrackId = useMusicStore((s) => s.currentTrackId);
  const songsById = useMusicStore((s) => s.songsById);
  const currentTime = useMusicStore((s) => s.currentTime);
  const lyricsLines = useMusicStore((s) => s.lyricsLines);
  const lyricsStatus = useMusicStore((s) => s.lyricsStatus);
  const seek = useMusicStore((s) => s.seek);

  const track = currentTrackId ? songsById[currentTrackId] : null;
  const activeIndex = useMemo(
    () => findActiveLyricIndex(lyricsLines, currentTime),
    [lyricsLines, currentTime]
  );

  const containerRef = useRef(null);
  const lineRefs = useRef([]);
  const [userScrolling, setUserScrolling] = useState(false);
  const resumeTimerRef = useRef(null);

  useEffect(() => {
    if (userScrolling || activeIndex < 0) return;
    const el = lineRefs.current[activeIndex];
    if (el && typeof el.scrollIntoView === "function") {
      el.scrollIntoView({ behavior: "smooth", block: "center" });
    }
  }, [activeIndex, userScrolling]);

  const handleManualScroll = () => {
    setUserScrolling(true);
    if (resumeTimerRef.current) clearTimeout(resumeTimerRef.current);
    resumeTimerRef.current = setTimeout(() => setUserScrolling(false), 4000);
  };

  useEffect(
    () => () => {
      if (resumeTimerRef.current) clearTimeout(resumeTimerRef.current);
    },
    []
  );

  const content = (
    <div className="flex-1 min-h-0 flex flex-col relative">
      {!embedded && (
        <div className="px-4 py-3 border-b border-[var(--os-separator)] flex items-center justify-between shrink-0">
          <div className="min-w-0">
            <h3 className="text-[13.5px] font-bold">Lyrics</h3>
            {track && <div className="text-[11px] opacity-55 truncate">{track.title}</div>}
          </div>
          {onClose && (
            <button
              type="button"
              onClick={onClose}
              aria-label="Close Lyrics"
              className="p-1 rounded-full hover:bg-black/10 dark:hover:bg-white/10"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>
      )}

      {lyricsStatus === "loading" ? (
        <div className="flex-1 flex items-center justify-center p-6 text-[12.5px] opacity-60">
          Loading synchronized lyrics...
        </div>
      ) : lyricsStatus !== "ready" || lyricsLines.length === 0 ? (
        <div className="flex-1 flex flex-col items-center justify-center p-6 text-center opacity-60">
          <AlignLeft className="w-8 h-8 mb-2.5 opacity-50" />
          <div className="text-[13.5px] font-semibold">Lyrics Unavailable</div>
          <p className="text-[11.5px] mt-1 max-w-[220px]">
            Add a matching <code className="px-1 rounded bg-black/10 dark:bg-white/10">.lrc</code>{" "}
            file in <code className="px-1 rounded bg-black/10 dark:bg-white/10">public/music/lyrics/</code>{" "}
            to enable time-synced lyrics.
          </p>
        </div>
      ) : (
        <>
          <div
            ref={containerRef}
            onWheel={handleManualScroll}
            onTouchMove={handleManualScroll}
            className="flex-1 overflow-y-auto os-scroll px-5 py-10 space-y-4"
          >
            {lyricsLines.map((line, idx) => {
              const isActive = idx === activeIndex;
              const isPast = activeIndex >= 0 && idx < activeIndex;
              return (
                <button
                  key={`${line.time}-${idx}`}
                  ref={(el) => {
                    lineRefs.current[idx] = el;
                  }}
                  type="button"
                  onClick={() => {
                    setUserScrolling(false);
                    seek(line.time);
                  }}
                  className={`block w-full text-left transition-all duration-200 leading-snug cursor-pointer ${
                    isActive
                      ? "text-[19px] sm:text-[21px] font-bold text-[#fa243c] dark:text-white scale-[1.01]"
                      : isPast
                      ? "text-[15px] font-semibold opacity-35 hover:opacity-75"
                      : "text-[15px] font-semibold opacity-55 hover:opacity-85"
                  }`}
                >
                  {line.text || "♪"}
                </button>
              );
            })}
          </div>

          {userScrolling && activeIndex >= 0 && (
            <button
              type="button"
              onClick={() => {
                setUserScrolling(false);
                lineRefs.current[activeIndex]?.scrollIntoView({
                  behavior: "smooth",
                  block: "center",
                });
              }}
              className="absolute bottom-4 left-1/2 -translate-x-1/2 px-3 py-1 rounded-full bg-[#fa243c] text-white text-[11px] font-semibold shadow-lg inline-flex items-center gap-1"
            >
              <RotateCcw className="w-3 h-3" />
              <span>Sync Lyrics</span>
            </button>
          )}
        </>
      )}
    </div>
  );

  if (embedded) return content;

  return (
    <aside
      aria-label="Synchronized Lyrics"
      className="w-full sm:w-[300px] h-full border-l border-[var(--os-separator)] bg-black/[0.03] dark:bg-black/35 backdrop-blur-2xl flex flex-col shrink-0 select-none"
    >
      {content}
    </aside>
  );
}
