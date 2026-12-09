import { useState } from "react";
import { ArrowDown, ArrowUp, GripVertical, ListMusic, Play, Trash2, X } from "lucide-react";
import { useMusicStore } from "../store/musicStore.js";
import { formatDuration } from "../types/music.types.js";
import { ArtworkCover } from "./ArtworkCover.jsx";

export default function PlaybackQueue({ onClose }) {
  const queueIds = useMusicStore((s) => s.queueIds);
  const queueIndex = useMusicStore((s) => s.queueIndex);
  const songsById = useMusicStore((s) => s.songsById);
  const playContext = useMusicStore((s) => s.playContext);
  const playQueueIndex = useMusicStore((s) => s.playQueueIndex);
  const removeFromQueue = useMusicStore((s) => s.removeFromQueue);
  const reorderQueue = useMusicStore((s) => s.reorderQueue);
  const clearUpcomingQueue = useMusicStore((s) => s.clearUpcomingQueue);

  const [dragIdx, setDragIdx] = useState(null);

  const currentSong = queueIndex >= 0 ? songsById[queueIds[queueIndex]] : null;
  const upcomingEntries = queueIds
    .map((id, idx) => ({ id, idx, song: songsById[id] }))
    .filter((entry) => entry.idx > queueIndex && Boolean(entry.song));

  return (
    <aside
      aria-label="Playback Queue"
      className="w-full sm:w-[300px] h-full border-l border-[var(--os-separator)] bg-black/[0.03] dark:bg-black/35 backdrop-blur-2xl flex flex-col shrink-0 select-none"
    >
      <div className="px-4 py-3 border-b border-[var(--os-separator)] flex items-center justify-between shrink-0">
        <div>
          <h3 className="text-[13.5px] font-bold">Playing Next</h3>
          {playContext?.label && (
            <div className="text-[11px] opacity-55 truncate max-w-[180px]">
              From {playContext.label}
            </div>
          )}
        </div>
        <div className="flex items-center gap-1.5">
          {upcomingEntries.length > 0 && (
            <button
              type="button"
              onClick={clearUpcomingQueue}
              className="text-[11px] font-semibold text-[#fa243c] hover:underline px-1.5 py-0.5"
            >
              Clear
            </button>
          )}
          {onClose && (
            <button
              type="button"
              onClick={onClose}
              aria-label="Close Queue"
              className="p-1 rounded-full hover:bg-black/10 dark:hover:bg-white/10"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>

      <div className="flex-1 overflow-y-auto os-scroll p-3 space-y-4">
        {/* Current Track */}
        {currentSong && (
          <div>
            <div className="text-[10.5px] font-semibold uppercase tracking-wider opacity-45 px-1 mb-1.5">
              Now Playing
            </div>
            <div className="flex items-center gap-2.5 p-2 rounded-[10px] bg-[#fa243c]/12 border border-[#fa243c]/25">
              <ArtworkCover
                src={currentSong.cover}
                title={currentSong.title}
                palette={currentSong.palette}
                className="w-10 h-10 rounded-[7px]"
                iconClassName="w-4 h-4"
              />
              <div className="min-w-0 flex-1">
                <div className="text-[12.5px] font-semibold text-[#fa243c] truncate">
                  {currentSong.title}
                </div>
                <div className="text-[11px] opacity-65 truncate">{currentSong.artist}</div>
              </div>
              <span className="text-[11px] opacity-60 tabular-nums">
                {formatDuration(currentSong.duration)}
              </span>
            </div>
          </div>
        )}

        {/* Up Next */}
        <div>
          <div className="text-[10.5px] font-semibold uppercase tracking-wider opacity-45 px-1 mb-1.5">
            Up Next ({upcomingEntries.length})
          </div>

          {upcomingEntries.length === 0 ? (
            <div className="py-10 text-center opacity-55">
              <ListMusic className="w-7 h-7 mx-auto mb-2 opacity-50" />
              <div className="text-[12px]">Queue is empty</div>
              <div className="text-[11px] mt-0.5">
                Use “Play Next” or “Add to Queue” on any song.
              </div>
            </div>
          ) : (
            <div className="space-y-1">
              {upcomingEntries.map(({ song, idx }, pos) => (
                <div
                  key={`${song.id}-${idx}`}
                  draggable
                  onDragStart={() => setDragIdx(idx)}
                  onDragOver={(e) => e.preventDefault()}
                  onDrop={() => {
                    if (dragIdx !== null && dragIdx !== idx) {
                      reorderQueue(dragIdx, idx);
                    }
                    setDragIdx(null);
                  }}
                  onClick={() => playQueueIndex(idx)}
                  className="group flex items-center justify-between gap-2 p-1.5 rounded-[9px] hover:bg-black/[0.05] dark:hover:bg-white/[0.08] cursor-pointer"
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <GripVertical className="w-3.5 h-3.5 opacity-25 group-hover:opacity-65 shrink-0 cursor-grab" />
                    <div className="relative shrink-0">
                      <ArtworkCover
                        src={song.cover}
                        title={song.title}
                        palette={song.palette}
                        className="w-9 h-9 rounded-[6px]"
                        iconClassName="w-3.5 h-3.5"
                      />
                      <span className="opacity-0 group-hover:opacity-100 absolute inset-0 rounded-[6px] bg-black/45 flex items-center justify-center text-white">
                        <Play className="w-3 h-3 fill-current ml-0.5" />
                      </span>
                    </div>
                    <div className="min-w-0">
                      <div className="text-[12.5px] font-medium truncate">{song.title}</div>
                      <div className="text-[11px] opacity-60 truncate">{song.artist}</div>
                    </div>
                  </div>

                  <div className="flex items-center gap-0.5 shrink-0">
                    <button
                      type="button"
                      disabled={pos === 0}
                      onClick={(e) => {
                        e.stopPropagation();
                        reorderQueue(idx, idx - 1);
                      }}
                      aria-label="Move up in queue"
                      className="opacity-0 group-hover:opacity-75 hover:!opacity-100 disabled:opacity-20 p-1 rounded"
                    >
                      <ArrowUp className="w-3 h-3" />
                    </button>
                    <button
                      type="button"
                      disabled={pos === upcomingEntries.length - 1}
                      onClick={(e) => {
                        e.stopPropagation();
                        reorderQueue(idx, idx + 1);
                      }}
                      aria-label="Move down in queue"
                      className="opacity-0 group-hover:opacity-75 hover:!opacity-100 disabled:opacity-20 p-1 rounded"
                    >
                      <ArrowDown className="w-3 h-3" />
                    </button>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        removeFromQueue(idx);
                      }}
                      aria-label={`Remove ${song.title} from queue`}
                      className="opacity-0 group-hover:opacity-75 hover:!opacity-100 p-1 rounded hover:text-[#ff3b30]"
                    >
                      <Trash2 className="w-3 h-3" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </aside>
  );
}
