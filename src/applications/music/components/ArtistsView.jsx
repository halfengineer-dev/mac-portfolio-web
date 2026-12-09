import { Mic2, Play } from "lucide-react";
import { useMusicLibrary } from "../hooks/useMusicLibrary.js";
import { useMusicStore } from "../store/musicStore.js";
import { ArtistAvatar } from "./ArtworkCover.jsx";

export default function ArtistsView() {
  const { artists } = useMusicLibrary();
  const openArtist = useMusicStore((s) => s.openArtist);
  const playCollection = useMusicStore((s) => s.playCollection);

  return (
    <div className="p-4 sm:p-6 space-y-5 pb-10">
      <div>
        <h1 className="text-[24px] sm:text-[26px] font-bold tracking-tight">Artists</h1>
        <p className="text-[12px] opacity-60 mt-0.5">
          {artists.length} {artists.length === 1 ? "artist" : "artists"} in your library
        </p>
      </div>

      {artists.length === 0 ? (
        <div className="py-16 flex flex-col items-center justify-center text-center">
          <Mic2 className="w-10 h-10 opacity-30 mb-3" />
          <div className="text-[15px] font-semibold">No Artists Found</div>
          <p className="text-[12.5px] opacity-60 mt-1">
            Add tracks to see artists grouped automatically.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-5">
          {artists.map((artist) => (
            <div
              key={artist.key}
              className="group flex flex-col items-center text-center p-4 rounded-[18px] bg-black/[0.03] dark:bg-white/[0.04] border border-[var(--os-separator)] hover:bg-black/[0.06] dark:hover:bg-white/[0.07] transition-colors"
            >
              <div className="relative mb-3">
                <button
                  type="button"
                  onClick={() => openArtist(artist.name)}
                  aria-label={`Open artist ${artist.name}`}
                  className="block rounded-full focus-visible:outline-2 focus-visible:outline-[#fa243c]"
                >
                  <ArtistAvatar
                    image={artist.image}
                    fallbackCover={artist.fallbackCover}
                    name={artist.name}
                    palette={artist.palette}
                    className="w-24 h-24 sm:w-28 sm:h-28 rounded-full shadow-lg border border-white/20"
                  />
                </button>
                <button
                  type="button"
                  onClick={() =>
                    playCollection(artist.songs, {
                      contextMeta: { type: "artist", label: artist.name },
                    })
                  }
                  aria-label={`Play songs by ${artist.name}`}
                  className="opacity-0 group-hover:opacity-100 focus-visible:opacity-100 transition-all absolute bottom-0 right-0 w-9 h-9 rounded-full bg-[#fa243c] text-white shadow-lg flex items-center justify-center hover:scale-105"
                >
                  <Play className="w-4 h-4 fill-current ml-0.5" />
                </button>
              </div>

              <button
                type="button"
                onClick={() => openArtist(artist.name)}
                className="text-[14px] font-semibold hover:underline truncate max-w-full"
              >
                {artist.name}
              </button>
              <div className="text-[11.5px] opacity-60 mt-0.5">
                {artist.albumCount} {artist.albumCount === 1 ? "album" : "albums"} ·{" "}
                {artist.songs.length} {artist.songs.length === 1 ? "song" : "songs"}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
