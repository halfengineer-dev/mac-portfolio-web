import { useEffect, useRef } from "react";
import { ChevronDown, ChevronUp, Info, X } from "lucide-react";
import { useSafariStore } from "../store/safariStore.js";

function clearHighlights(container) {
  if (!container) return;
  const marks = container.querySelectorAll("mark[data-safari-find]");
  marks.forEach((mark) => {
    const parent = mark.parentNode;
    if (!parent) return;
    parent.replaceChild(document.createTextNode(mark.textContent || ""), mark);
    parent.normalize();
  });
}

function applyHighlights(container, query) {
  if (!container || !query) return 0;
  const qLower = query.toLowerCase();
  const walker = document.createTreeWalker(container, NodeFilter.SHOW_TEXT, {
    acceptNode(node) {
      if (!node.nodeValue || !node.nodeValue.trim()) return NodeFilter.FILTER_REJECT;
      const parent = node.parentElement;
      if (!parent) return NodeFilter.FILTER_REJECT;
      const tag = parent.tagName;
      if (tag === "SCRIPT" || tag === "STYLE" || tag === "INPUT" || tag === "TEXTAREA") {
        return NodeFilter.FILTER_REJECT;
      }
      if (parent.closest("[data-safari-find-ui]")) {
        return NodeFilter.FILTER_REJECT;
      }
      return NodeFilter.FILTER_ACCEPT;
    },
  });

  const textNodes = [];
  let current;
  while ((current = walker.nextNode())) {
    textNodes.push(current);
  }

  let matchCount = 0;
  for (const textNode of textNodes) {
    const text = textNode.nodeValue;
    const lower = text.toLowerCase();
    if (!lower.includes(qLower)) continue;

    const frag = document.createDocumentFragment();
    let cursor = 0;
    let idx = lower.indexOf(qLower, cursor);
    while (idx !== -1) {
      if (idx > cursor) {
        frag.appendChild(document.createTextNode(text.slice(cursor, idx)));
      }
      const mark = document.createElement("mark");
      mark.setAttribute("data-safari-find", String(matchCount));
      mark.className = "bg-yellow-300 text-black rounded-[2px] px-0.5";
      mark.textContent = text.slice(idx, idx + query.length);
      frag.appendChild(mark);
      matchCount += 1;
      cursor = idx + query.length;
      idx = lower.indexOf(qLower, cursor);
    }
    if (cursor < text.length) {
      frag.appendChild(document.createTextNode(text.slice(cursor)));
    }
    textNode.parentNode?.replaceChild(frag, textNode);
  }

  return matchCount;
}

export default function SafariFindBar({ contentRef, tab }) {
  const findOpen = useSafariStore((s) => s.findOpen);
  const findQuery = useSafariStore((s) => s.findQuery);
  const findMatchCount = useSafariStore((s) => s.findMatchCount);
  const findActiveIndex = useSafariStore((s) => s.findActiveIndex);

  const closeFindBar = useSafariStore((s) => s.closeFindBar);
  const setFindQuery = useSafariStore((s) => s.setFindQuery);
  const setFindMatchCount = useSafariStore((s) => s.setFindMatchCount);
  const stepFindMatch = useSafariStore((s) => s.stepFindMatch);

  const inputRef = useRef(null);
  const isCrossOrigin = tab?.pageType === "external" || tab?.pageType === "pdf";

  useEffect(() => {
    if (findOpen) {
      setTimeout(() => {
        inputRef.current?.focus();
        inputRef.current?.select();
      }, 10);
    }
  }, [findOpen]);

  useEffect(() => {
    const container = contentRef?.current;
    clearHighlights(container);

    if (!findOpen || !findQuery.trim() || isCrossOrigin) {
      setFindMatchCount(0);
      return;
    }

    const count = applyHighlights(container, findQuery.trim());
    setFindMatchCount(count);

    return () => {
      clearHighlights(container);
    };
  }, [findOpen, findQuery, tab?.url, tab?.pageType, isCrossOrigin, contentRef, setFindMatchCount]);

  useEffect(() => {
    const container = contentRef?.current;
    if (!container || !findOpen || findMatchCount === 0) return;
    const marks = container.querySelectorAll("mark[data-safari-find]");
    marks.forEach((m, idx) => {
      if (idx === findActiveIndex) {
        m.className = "bg-orange-400 text-black rounded-[2px] px-0.5 ring-2 ring-orange-500";
        m.scrollIntoView({ block: "center", behavior: "smooth" });
      } else {
        m.className = "bg-yellow-300 text-black rounded-[2px] px-0.5";
      }
    });
  }, [findActiveIndex, findMatchCount, findOpen, contentRef]);

  if (!findOpen) return null;

  return (
    <div
      data-safari-find-ui="true"
      className="h-10 px-3 border-b border-[var(--os-separator)] bg-[var(--surface-secondary)] backdrop-blur-md flex items-center justify-between gap-2 text-[12px] shrink-0"
    >
      <div className="flex items-center gap-2 flex-1 min-w-0">
        <input
          ref={inputRef}
          type="text"
          value={findQuery}
          onChange={(e) => setFindQuery(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Escape") {
              e.preventDefault();
              closeFindBar();
            } else if (e.key === "Enter") {
              e.preventDefault();
              stepFindMatch(e.shiftKey ? -1 : 1);
            }
          }}
          placeholder="Find on page..."
          aria-label="Find on page"
          className="w-44 sm:w-64 px-2.5 py-1 rounded-[7px] bg-white/80 dark:bg-black/25 border border-[var(--os-separator)] outline-none focus:ring-1 focus:ring-[#0a84ff]"
        />

        {isCrossOrigin ? (
          <span className="flex items-center gap-1 text-[11px] text-amber-600 dark:text-amber-400 truncate">
            <Info className="w-3.5 h-3.5 shrink-0" />
            <span className="truncate">
              Find on Page is unavailable for cross-origin external frames due to browser
              same-origin security.
            </span>
          </span>
        ) : (
          <>
            <span className="text-[11px] opacity-65 tabular-nums shrink-0">
              {findQuery.trim()
                ? findMatchCount > 0
                  ? `${findActiveIndex + 1} of ${findMatchCount}`
                  : "0 matches"
                : ""}
            </span>
            <div className="flex items-center gap-0.5 shrink-0">
              <button
                type="button"
                disabled={findMatchCount === 0}
                onClick={() => stepFindMatch(-1)}
                aria-label="Previous match"
                className="p-1 rounded hover:bg-black/8 dark:hover:bg-white/12 disabled:opacity-35"
              >
                <ChevronUp className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                disabled={findMatchCount === 0}
                onClick={() => stepFindMatch(1)}
                aria-label="Next match"
                className="p-1 rounded hover:bg-black/8 dark:hover:bg-white/12 disabled:opacity-35"
              >
                <ChevronDown className="w-3.5 h-3.5" />
              </button>
            </div>
          </>
        )}
      </div>

      <button
        type="button"
        onClick={closeFindBar}
        aria-label="Close Find bar"
        className="px-2 py-1 rounded-[7px] hover:bg-black/8 dark:hover:bg-white/12 flex items-center gap-1 text-[11.5px]"
      >
        <span>Done</span>
        <X className="w-3.5 h-3.5" />
      </button>
    </div>
  );
}
