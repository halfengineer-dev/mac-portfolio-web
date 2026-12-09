import { useState } from "react";
import { Disc3, Music2 } from "lucide-react";
import { getFallbackCoverPalette } from "../services/metadataService.js";

/**
 * Lazy-loaded album/track artwork with automatic deterministic fallback cover
 * whenever `src` is missing or fails to load.
 */
export function ArtworkCover({
  src,
  title = "Music",
  palette = null,
  className = "w-12 h-12 rounded-[10px]",
  iconClassName = "w-5 h-5",
  children = null,
}) {
  const [failedSrc, setFailedSrc] = useState(null);
  const effectivePalette = palette || getFallbackCoverPalette(title);
  const showImage = Boolean(src) && failedSrc !== src;

  return (
    <div
      className={`relative overflow-hidden shrink-0 select-none ${className}`}
      style={showImage ? undefined : { background: effectivePalette.gradient }}
    >
      {showImage ? (
        <img
          src={src}
          alt={title ? `${title} artwork` : "Album artwork"}
          loading="lazy"
          draggable={false}
          onError={() => setFailedSrc(src)}
          className="w-full h-full object-cover"
        />
      ) : (
        <div className="w-full h-full flex items-center justify-center relative">
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_30%_25%,rgba(255,255,255,0.22)_0%,transparent_60%)]" />
          <Music2 className={`${iconClassName} text-white/85 drop-shadow-sm relative z-10`} />
        </div>
      )}
      {children}
    </div>
  );
}

/**
 * Generates a 2x2 composite playlist cover from up to 4 unique track artworks.
 */
export function PlaylistArtwork({
  tracks = [],
  title = "Playlist",
  className = "w-full aspect-square rounded-[14px]",
}) {
  const uniqueCovers = [];
  const seen = new Set();
  for (const t of tracks) {
    if (t?.cover && !seen.has(t.cover)) {
      seen.add(t.cover);
      uniqueCovers.push(t);
    }
    if (uniqueCovers.length >= 4) break;
  }

  if (uniqueCovers.length >= 4) {
    return (
      <div
        className={`relative overflow-hidden shrink-0 grid grid-cols-2 grid-rows-2 bg-black/20 ${className}`}
      >
        {uniqueCovers.slice(0, 4).map((t) => (
          <ArtworkCover
            key={t.id}
            src={t.cover}
            title={t.title}
            palette={t.palette}
            className="w-full h-full rounded-none"
            iconClassName="w-4 h-4"
          />
        ))}
      </div>
    );
  }

  if (uniqueCovers.length >= 1) {
    const lead = uniqueCovers[0];
    return (
      <ArtworkCover
        src={lead.cover}
        title={title}
        palette={lead.palette}
        className={className}
        iconClassName="w-8 h-8"
      />
    );
  }

  if (tracks.length > 0) {
    return (
      <ArtworkCover
        src={null}
        title={title}
        palette={tracks[0].palette}
        className={className}
        iconClassName="w-8 h-8"
      />
    );
  }

  const palette = getFallbackCoverPalette(title);
  return (
    <div
      className={`relative overflow-hidden shrink-0 flex items-center justify-center ${className}`}
      style={{ background: palette.gradient }}
    >
      <Disc3 className="w-8 h-8 text-white/80" />
    </div>
  );
}

/**
 * Circular artist portrait with initials/gradient fallback.
 */
export function ArtistAvatar({
  image,
  fallbackCover,
  name = "Artist",
  palette = null,
  className = "w-24 h-24 rounded-full",
}) {
  const [failedSrc, setFailedSrc] = useState(null);
  const src = image || fallbackCover || null;
  const showImage = Boolean(src) && failedSrc !== src;
  const effectivePalette = palette || getFallbackCoverPalette(name);
  const initials = String(name || "A")
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase() || "")
    .join("");

  return (
    <div
      className={`relative overflow-hidden shrink-0 select-none flex items-center justify-center ${className}`}
      style={showImage ? undefined : { background: effectivePalette.gradient }}
    >
      {showImage ? (
        <img
          src={src}
          alt={name}
          loading="lazy"
          draggable={false}
          onError={() => setFailedSrc(src)}
          className="w-full h-full object-cover"
        />
      ) : (
        <span className="text-white/95 font-bold tracking-tight text-lg drop-shadow">
          {initials || "♪"}
        </span>
      )}
    </div>
  );
}
