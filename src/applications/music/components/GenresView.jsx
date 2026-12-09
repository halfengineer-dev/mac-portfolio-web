import { Play, Tag } from "lucide-react";
import { useMusicLibrary } from "../hooks/useMusicLibrary.js";
import { useMusicStore } from "../store/musicStore.js";

export default function GenresView() {
  const { genres } = useMusicLibrary();
  const openGenre = useMusicStore((s) => s.openGenre);
  const playCollection = useMusicStore((s) => s.playCollection);

  return (
    <div className="p-4 sm:p-6 space-y-5 pb-10">
      <div>
        <h1 className="text-[24px] sm:text-[26px] font-bold tracking-tight">Genres</h1>
        <p className="text-[12px] opacity-60 mt-0.5">
          {genres.length} {genres.length === 1 ? "genre" : "genres"} in your library
        </p>
      </div>

      {genres.length === 0 ? (
        <div className="py-16 flex flex-col items-center justify-center text-center">
          <Tag className="w-10 h-10 opacity-30 mb-3" />
          <div className="text-[15px] font-semibold">No Genres Available</div>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {genres.map((genre) => (
            <div
              key={genre.key}
              onClick={() => openGenre(genre.name)}
              style={{ background: genre.palette.gradient }}
              className="group relative overflow-hidden rounded-[18px] p-5 text-white cursor-pointer shadow-lg border border-white/15 min-h-[120px] flex flex-col justify-between transition-transform hover:-translate-y-0.5"
            >
              {genre.covers[0] && (
                <img
                  src={genre.covers[0]}
                  alt=""
                  aria-hidden="true"
                  className="absolute right-0 bottom-0 w-24 h-24 object-cover rounded-tl-[16px] opacity-40 rotate-6 translate-x-2 translate-y-2 pointer-events-none"
                />
              )}
              <div className="relative z-10">
                <div className="text-[18px] font-bold tracking-tight">{genre.name}</div>
                <div className="text-[12px] text-white/80 mt-0.5">
                  {genre.songs.length} {genre.songs.length === 1 ? "song" : "songs"}
                </div>
              </div>

              <div className="relative z-10 flex items-center justify-between mt-4">
                <span className="text-[11px] font-medium bg-black/25 px-2.5 py-0.5 rounded-full">
                  Browse
                </span>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    playCollection(genre.songs, {
                      contextMeta: { type: "genre", label: genre.name },
                    });
                  }}
                  aria-label={`Play ${genre.name}`}
                  className="w-8 h-8 rounded-full bg-white/25 hover:bg-white/35 backdrop-blur-md flex items-center justify-center"
                >
                  <Play className="w-3.5 h-3.5 fill-current ml-0.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
