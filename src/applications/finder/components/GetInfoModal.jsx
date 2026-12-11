import { useState } from "react";
import { Check, Lock, X } from "lucide-react";
import { computeFolderStats, formatFileSize, getVirtualPath } from "../engine/vfsEngine.js";
import { useFinderStore } from "../store/finderStore.js";
import { BUILTIN_TAGS } from "../types/finderTypes.js";
import { formatFinderDate } from "../hooks/useFinderNodeUrl.js";
import { FinderItemThumbnail } from "./FinderIcons.jsx";

function InfoPanelWindow({ panel, index }) {
  const nodes = useFinderStore((s) => s.nodes);
  const customTags = useFinderStore((s) => s.customTags);
  const adminSession = useFinderStore((s) => s.adminSession);
  const closeGetInfo = useFinderStore((s) => s.closeGetInfo);
  const commitRename = useFinderStore((s) => s.commitRename);
  const toggleTagOnNodes = useFinderStore((s) => s.toggleTagOnNodes);
  const setNodeComments = useFinderStore((s) => s.setNodeComments);
  const setNodeHideExtension = useFinderStore((s) => s.setNodeHideExtension);

  const node = nodes[panel.nodeId];
  const [nameInput, setNameInput] = useState(node?.name || "");
  const [commentsInput, setCommentsInput] = useState(node?.comments || "");

  if (!node) return null;

  const isAdminEditable = Boolean(
    adminSession.authenticated &&
      node.origin === "cms" &&
      node.cmsMeta?.cmsId &&
      (node.type === "folder"
        ? adminSession.unlockedVfsIds.includes(node.id)
        : adminSession.unlockedVfsIds.includes(node.parentId))
  );
  const isVisitorEditable = (node.origin === "visitor" && !node.isReadOnly && !node.isProtectedFolder) || isAdminEditable;
  const folderStats = node.type === "folder" ? computeFolderStats(nodes, node.id) : null;
  const allTags = [...BUILTIN_TAGS, ...(customTags || [])];

  return (
    <div
      role="dialog"
      aria-label={`${node.name} Info`}
      style={{ top: 72 + index * 24, right: 24 + index * 24 }}
      className="tahoe-glass-elevated fixed z-[9450] w-[320px] max-w-[92vw] max-h-[82vh] rounded-[16px] shadow-2xl border border-white/25 flex flex-col overflow-hidden"
    >
      {/* Header */}
      <div className="h-10 px-3.5 border-b border-[var(--os-separator)] flex items-center justify-between shrink-0">
        <div className="flex items-center gap-2">
          <button
            type="button"
            aria-label={`Close ${node.name} Info`}
            onClick={() => closeGetInfo(panel.id)}
            className="w-3 h-3 rounded-full bg-[#ff5f57] hover:brightness-90 border border-black/15 flex items-center justify-center group"
          >
            <span className="text-[9px] font-bold text-black/65 opacity-0 group-hover:opacity-100 leading-none">
              ×
            </span>
          </button>
          <span className="text-[12.5px] font-semibold truncate max-w-[230px]">
            {node.name} Info
          </span>
        </div>
        <button
          type="button"
          onClick={() => closeGetInfo(panel.id)}
          className="p-1 rounded opacity-60 hover:opacity-100"
        >
          <X className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* Body */}
      <div className="flex-1 overflow-y-auto os-scroll p-4 space-y-4 text-[12px]">
        {/* Top Summary */}
        <div className="flex items-center gap-3">
          <FinderItemThumbnail node={node} sizePx={48} />
          <div className="min-w-0 flex-1">
            <div className="font-bold text-[13.5px] truncate">{node.name}</div>
            <div className="text-[11.5px] opacity-65">
              {node.type === "folder"
                ? `${formatFileSize(folderStats?.totalSize || 0)} (${folderStats?.nestedCount || 0} items)`
                : `${formatFileSize(node.size)}`}
            </div>
            {node.origin === "visitor" ? (
              <div className="mt-1 inline-flex items-center gap-1 text-[10.5px] px-2 py-0.5 rounded-full bg-sky-500/12 text-sky-700 dark:text-sky-300">
                <span>Stored locally in this browser</span>
              </div>
            ) : isAdminEditable ? (
              <div className="mt-1 inline-flex items-center gap-1 text-[10.5px] px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-700 dark:text-emerald-300">
                <span>Admin · Editable (Production)</span>
              </div>
            ) : node.isReadOnly ? (
              <div className="mt-1 inline-flex items-center gap-1 text-[10.5px] px-2 py-0.5 rounded-full bg-black/6 dark:bg-white/10 opacity-75">
                <Lock className="w-2.5 h-2.5" />
                <span>Portfolio-Managed</span>
              </div>
            ) : null}
          </div>
        </div>

        {/* Tags */}
        <div className="space-y-1.5 border-t border-[var(--os-separator)] pt-3">
          <div className="text-[11px] font-semibold uppercase tracking-wider opacity-55">
            Tags
          </div>
          <div className="flex flex-wrap gap-1.5">
            {allTags.map((tag) => {
              const active = node.tags?.includes(tag.id);
              return (
                <button
                  key={tag.id}
                  type="button"
                  onClick={() => toggleTagOnNodes([node.id], tag.id)}
                  className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] border transition-colors ${
                    active
                      ? "bg-[var(--accent-primary)]/15 border-[var(--accent-primary)] font-medium"
                      : "border-[var(--os-separator)] opacity-75 hover:opacity-100"
                  }`}
                >
                  <span style={{ backgroundColor: tag.color }} className="w-2 h-2 rounded-full" />
                  <span>{tag.name}</span>
                  {active && <Check className="w-2.5 h-2.5" />}
                </button>
              );
            })}
          </div>
        </div>

        {/* General Metadata */}
        <div className="space-y-1.5 border-t border-[var(--os-separator)] pt-3">
          <div className="text-[11px] font-semibold uppercase tracking-wider opacity-55">
            General
          </div>
          <div className="grid grid-cols-[90px_1fr] gap-y-1.5 gap-x-2 text-[11.5px]">
            <span className="opacity-55 text-right">Kind:</span>
            <span>{node.kind}</span>
            <span className="opacity-55 text-right">Size:</span>
            <span>
              {node.type === "folder"
                ? `${formatFileSize(folderStats?.totalSize || 0)} · ${folderStats?.directCount || 0} direct, ${folderStats?.nestedCount || 0} nested`
                : `${formatFileSize(node.size)} (${node.size} bytes)`}
            </span>
            <span className="opacity-55 text-right">Where:</span>
            <span className="break-all">{getVirtualPath(nodes, node.parentId)}</span>
            <span className="opacity-55 text-right">Created:</span>
            <span>{formatFinderDate(node.createdAt)}</span>
            <span className="opacity-55 text-right">Modified:</span>
            <span>{formatFinderDate(node.modifiedAt)}</span>
            <span className="opacity-55 text-right">Scope:</span>
            <span>{node.origin === "visitor" ? "Browser Virtual Storage" : "Portfolio Content"}</span>
            {node.extension && (
              <>
                <span className="opacity-55 text-right">Extension:</span>
                <span>.{node.extension}</span>
              </>
            )}
          </div>
        </div>

        {/* Name & Extension */}
        <div className="space-y-2 border-t border-[var(--os-separator)] pt-3">
          <div className="text-[11px] font-semibold uppercase tracking-wider opacity-55">
            Name &amp; Extension
          </div>
          <div className="flex gap-1.5">
            <input
              type="text"
              disabled={!isVisitorEditable}
              value={nameInput}
              onChange={(e) => setNameInput(e.target.value)}
              onBlur={() => {
                if (isVisitorEditable && nameInput.trim() && nameInput.trim() !== node.name) {
                  commitRename(node.id, nameInput.trim());
                }
              }}
              onKeyDown={(e) => {
                if (e.key === "Enter" && isVisitorEditable) {
                  commitRename(node.id, nameInput.trim());
                }
              }}
              className="flex-1 px-2.5 py-1 rounded-[7px] bg-black/6 dark:bg-white/10 border border-[var(--os-separator)] text-[12px] outline-none disabled:opacity-55"
            />
          </div>
          {isVisitorEditable && node.type === "file" && node.extension && (
            <label className="flex items-center gap-2 text-[11.5px] cursor-pointer">
              <input
                type="checkbox"
                checked={Boolean(node.hideExtension)}
                onChange={(e) => setNodeHideExtension(node.id, e.target.checked)}
                className="accent-[var(--accent-primary)]"
              />
              <span>Hide extension</span>
            </label>
          )}
        </div>

        {/* Comments */}
        <div className="space-y-1.5 border-t border-[var(--os-separator)] pt-3">
          <div className="text-[11px] font-semibold uppercase tracking-wider opacity-55">
            Comments
          </div>
          <textarea
            rows={3}
            value={commentsInput}
            onChange={(e) => setCommentsInput(e.target.value)}
            onBlur={() => setNodeComments(node.id, commentsInput)}
            placeholder="Add Finder comments..."
            className="w-full p-2 rounded-[8px] bg-black/6 dark:bg-white/10 border border-[var(--os-separator)] text-[11.5px] outline-none resize-none"
          />
        </div>
      </div>
    </div>
  );
}

export default function GetInfoPanels() {
  const infoPanels = useFinderStore((s) => s.infoPanels);
  if (!infoPanels || infoPanels.length === 0) return null;

  return (
    <>
      {infoPanels.map((panel, idx) => (
        <InfoPanelWindow key={panel.id} panel={panel} index={idx} />
      ))}
    </>
  );
}
