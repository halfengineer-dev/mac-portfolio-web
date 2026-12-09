import { Disc, Play } from "lucide-react";
import { useMusicLibrary } from "../hooks/useMusicLibrary.js";
import { useMusicStore } from "../store/musicStore.js";
import { ArtworkCover } from "./ArtworkCover.jsx";

export default function AlbumsView() {
  const { albums } = useMusicLibrary();
  const openAlbum = useMusicStore((s) => s.openAlbum);
  const openArtist = useMusicStore((s) => s.openArtist);
  const playCollection = useMusicStore((s) => s.playCollection);

  return (
    <div className="p-4 sm:p-6 space-y-5 pb-10">
      <div>
        <h1 className="text-[24px] sm:text-[26px] font-bold tracking-tight">Albums</h1>
        <p className="text-[12px] opacity-60 mt-0.5">
          {albums.length} {albums.length === 1 ? "album" : "albums"} in your library
        </p>
      </div>

      {albums.length === 0 ? (
        <div className="py-16 flex flex-col items-center justify-center text-center">
          <Disc className="w-10 h-10 opacity-30 mb-3" />
          <div className="text-[15px] font-semibold">No Albums Available</div>
          <p className="text-[12.5px] opacity-60 mt-1">
            Add tracks to your music library to see albums grouped here.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-5">
          {albums.map((album) => (
            <div key={album.key} className="group flex flex-col gap-2 min-w-0">
              <div className="relative aspect-square rounded-[14px] overflow-hidden shadow-md border border-black/8 dark:border-white/10 transition-transform duration-200 group-hover:-translate-y-0.5">
                <button
                  type="button"
                  onClick={() => openAlbum(album.key)}
                  className="w-full h-full block"
                  aria-label={`Open album ${album.title}`}
                >
                  <ArtworkCover
                    src={album.cover}
                    title={album.title}
                    palette={album.palette}
                    className="w-full h-full"
                    iconClassName="w-10 h-10"
                  />
                </button>
                <button
                  type="button"
                  onClick={() =>
                    playCollection(album.tracks, {
                      contextMeta: { type: "album", id: album.key, label: album.title },
                    })
                  }
                  aria-label={`Play ${album.title}`}
                  className="opacity-0 group-hover:opacity-100 focus-visible:opacity-100 transition-all absolute bottom-2.5 right-2.5 w-9 h-9 rounded-full bg-[#fa243c] text-white shadow-lg flex items-center justify-center hover:scale-105"
                >
                  <Play className="w-4 h-4 fill-current ml-0.5" />
                </button>
              </div>

              <div className="min-w-0">
                <button
                  type="button"
                  onClick={() => openAlbum(album.key)}
                  className="text-[13px] font-semibold truncate block max-w-full hover:underline text-left"
                >
                  {album.title}
                </button>
                <button
                  type="button"
                  onClick={() => openArtist(album.artist)}
                  className="text-[11.5px] opacity-60 hover:opacity-100 hover:underline truncate block max-w-full text-left"
                >
                  {album.artist}
                </button>
                <div className="text-[10.5px] opacity-45">
                  {album.tracks.length} {album.tracks.length === 1 ? "track" : "tracks"}
                  {album.year ? ` · ${album.year}` : ""}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
