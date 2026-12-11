import {
  FileAudio,
  FileCode2,
  FileImage,
  FileJson,
  FileText,
  Folder,
  Globe,
  HardDrive,
  Lock,
  Sparkles,
  Trash2,
  Unlock,
} from "lucide-react";
import { useResolvedNodeUrl } from "../hooks/useFinderNodeUrl.js";
import { useFinderStore } from "../store/finderStore.js";
import { BUILTIN_TAGS, SYSTEM_IDS } from "../types/finderTypes.js";

export function TagDots({ tags = [], customTags = [], size = "sm" }) {
  if (!Array.isArray(tags) || tags.length === 0) return null;
  const all = [...BUILTIN_TAGS, ...customTags];
  const colorMap = new Map(all.map((t) => [t.id, t.color]));
  const dim = size === "md" ? "w-2.5 h-2.5" : "w-2 h-2";

  return (
    <span className="inline-flex items-center gap-0.5 shrink-0" aria-label={`Tags: ${tags.join(", ")}`}>
      {tags.slice(0, 4).map((tagId) => (
        <span
          key={tagId}
          style={{ backgroundColor: colorMap.get(tagId) || "#007aff" }}
          className={`${dim} rounded-full ring-1 ring-black/15 dark:ring-white/25`}
        />
      ))}
    </span>
  );
}

export function FinderItemThumbnail({ node, sizePx = 56, className = "" }) {
  const blobOrAssetUrl = useResolvedNodeUrl(node);
  const lockedUnlocked = useFinderStore((s) => s.lockedFolder.unlocked);

  if (!node) return null;

  if (node.id === SYSTEM_IDS.ROOT) {
    return (
      <div
        style={{ width: sizePx, height: sizePx }}
        className={`flex items-center justify-center rounded-[12px] bg-gradient-to-b from-slate-100 to-slate-300 dark:from-slate-600 dark:to-slate-800 border border-white/40 shadow-sm ${className}`}
      >
        <HardDrive className="w-[55%] h-[55%] text-slate-600 dark:text-slate-200" />
      </div>
    );
  }

  if (node.id === SYSTEM_IDS.TRASH) {
    return (
      <img
        src="/images/trash.png"
        alt=""
        draggable={false}
        style={{ width: sizePx, height: sizePx }}
        className={`object-contain ${className}`}
      />
    );
  }

  if (node.type === "folder") {
    const isLockedFolder = Boolean(node.isLocked || node.id === SYSTEM_IDS.LOCKED);
    return (
      <div className={`relative flex items-center justify-center ${className}`} style={{ width: sizePx, height: sizePx }}>
        <img
          src={node.icon || "/images/folder.png"}
          alt=""
          draggable={false}
          style={{ width: sizePx, height: sizePx }}
          className="object-contain drop-shadow-[0_4px_10px_rgba(0,0,0,0.18)]"
        />
        {isLockedFolder && sizePx >= 36 ? (
          <span
            title={lockedUnlocked ? "Locked Folder (Unlocked)" : "Password-Protected Folder"}
            className={`absolute bottom-0.5 right-0.5 w-4 h-4 rounded-full backdrop-blur-sm text-white flex items-center justify-center shadow ${
              lockedUnlocked ? "bg-emerald-500/90" : "bg-amber-500/90"
            }`}
          >
            {lockedUnlocked ? <Unlock className="w-2.5 h-2.5" /> : <Lock className="w-2.5 h-2.5" />}
          </span>
        ) : (
          node.isReadOnly &&
          sizePx >= 36 && (
            <span
              title="Portfolio-managed folder"
              className="absolute bottom-0.5 right-0.5 w-4 h-4 rounded-full bg-black/55 dark:bg-white/20 backdrop-blur-sm text-white flex items-center justify-center"
            >
              <Lock className="w-2.5 h-2.5" />
            </span>
          )
        )}
      </div>
    );
  }

  if (node.fileType === "img" && blobOrAssetUrl) {
    return (
      <div
        style={{ width: sizePx, height: sizePx }}
        className={`rounded-[8px] overflow-hidden border border-black/10 dark:border-white/15 bg-black/5 dark:bg-white/5 shadow-xs flex items-center justify-center ${className}`}
      >
        <img
          src={blobOrAssetUrl}
          alt={node.name}
          draggable={false}
          className="w-full h-full object-cover"
        />
      </div>
    );
  }

  if (node.fileType === "app" && node.icon) {
    return (
      <img
        src={node.icon}
        alt=""
        draggable={false}
        style={{ width: sizePx, height: sizePx }}
        className={`object-cover rounded-[22%] shadow-sm ${className}`}
      />
    );
  }

  if (node.icon && ["/images/pdf.png", "/images/txt.png", "/images/safari.png", "/images/image.png", "/images/plain.png"].includes(node.icon)) {
    return (
      <img
        src={node.icon}
        alt=""
        draggable={false}
        style={{ width: sizePx, height: sizePx }}
        className={`object-contain drop-shadow-[0_3px_8px_rgba(0,0,0,0.16)] ${className}`}
      />
    );
  }

  const FallbackIcon =
    node.fileType === "audio"
      ? FileAudio
      : node.fileType === "json"
      ? FileJson
      : node.fileType === "md"
      ? FileCode2
      : node.fileType === "img"
      ? FileImage
      : node.fileType === "url"
      ? Globe
      : FileText;

  return (
    <div
      style={{ width: sizePx, height: sizePx }}
      className={`rounded-[10px] bg-black/[0.06] dark:bg-white/[0.1] border border-[var(--os-separator)] flex items-center justify-center ${className}`}
    >
      <FallbackIcon className="w-[52%] h-[52%] text-[var(--accent-primary)]" />
    </div>
  );
}

export function SmallKindIcon({ node, className = "w-4 h-4 shrink-0" }) {
  if (!node) return <Folder className={className} />;
  if (node.id === SYSTEM_IDS.TRASH) return <Trash2 className={`${className} text-rose-500`} />;
  if (node.id === SYSTEM_IDS.ROOT) return <HardDrive className={`${className} text-slate-500`} />;
  if (node.type === "folder") {
    return <img src={node.icon || "/images/folder.png"} alt="" draggable={false} className={`${className} object-contain`} />;
  }
  if (node.fileType === "app" && node.icon) {
    return <img src={node.icon} alt="" draggable={false} className={`${className} object-cover rounded-[22%]`} />;
  }
  if (node.fileType === "audio") return <FileAudio className={`${className} text-pink-500`} />;
  if (node.fileType === "json") return <FileJson className={`${className} text-amber-500`} />;
  if (node.fileType === "md") return <Sparkles className={`${className} text-sky-500`} />;
  if (node.icon) {
    return <img src={node.icon} alt="" draggable={false} className={`${className} object-contain`} />;
  }
  return <FileText className={className} />;
}
