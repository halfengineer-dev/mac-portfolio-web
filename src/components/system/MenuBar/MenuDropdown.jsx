import { useEffect, useRef, useState } from "react";
import { Check, ChevronRight } from "lucide-react";
import { animateMenuOpen } from "../../../animations/menuAnimations";

export default function MenuDropdown({
  items,
  align = "left",
  onClose,
  onSwitchCategory,
  minWidth = 228,
}) {
  const menuRef = useRef(null);
  const [highlightIndex, setHighlightIndex] = useState(-1);
  const [openSubmenuIndex, setOpenSubmenuIndex] = useState(null);

  useEffect(() => {
    const el = menuRef.current;
    if (el?.parentElement) {
      const rect = el.parentElement.getBoundingClientRect();
      el.style.top = `${rect.bottom + 6}px`;
      if (align === "right") {
        el.style.right = `${Math.max(8, window.innerWidth - rect.right)}px`;
        el.style.left = "auto";
      } else {
        el.style.left = `${Math.max(8, Math.min(window.innerWidth - minWidth - 12, rect.left))}px`;
        el.style.right = "auto";
      }
    }
    const tween = animateMenuOpen(el);
    return () => {
      tween?.kill();
    };
  }, [items, align, minWidth]);

  const actionableIndices = items
    .map((item, idx) => (!item.separator && !item.disabled ? idx : -1))
    .filter((idx) => idx !== -1);

  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === "ArrowDown") {
        e.preventDefault();
        if (actionableIndices.length === 0) return;
        const pos = actionableIndices.indexOf(highlightIndex);
        const nextIdx =
          pos === -1 || pos === actionableIndices.length - 1
            ? actionableIndices[0]
            : actionableIndices[pos + 1];
        setHighlightIndex(nextIdx);
      } else if (e.key === "ArrowUp") {
        e.preventDefault();
        if (actionableIndices.length === 0) return;
        const pos = actionableIndices.indexOf(highlightIndex);
        const prevIdx =
          pos <= 0
            ? actionableIndices[actionableIndices.length - 1]
            : actionableIndices[pos - 1];
        setHighlightIndex(prevIdx);
      } else if (e.key === "ArrowRight") {
        const current = items[highlightIndex];
        if (current?.submenu?.length) {
          e.preventDefault();
          setOpenSubmenuIndex(highlightIndex);
        } else if (onSwitchCategory) {
          e.preventDefault();
          onSwitchCategory(1);
        }
      } else if (e.key === "ArrowLeft") {
        if (openSubmenuIndex !== null) {
          e.preventDefault();
          setOpenSubmenuIndex(null);
        } else if (onSwitchCategory) {
          e.preventDefault();
          onSwitchCategory(-1);
        }
      } else if (e.key === "Enter" || e.key === " ") {
        const current = items[highlightIndex];
        if (current && !current.disabled && !current.separator) {
          e.preventDefault();
          if (current.submenu?.length) {
            setOpenSubmenuIndex(highlightIndex);
          } else {
            current.action?.();
            onClose?.();
          }
        }
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [actionableIndices, highlightIndex, items, onClose, onSwitchCategory, openSubmenuIndex]);

  return (
    <div
      ref={menuRef}
      role="menu"
      style={{ minWidth, top: 36, left: 8 }}
      className="os-surface tahoe-glass-elevated fixed z-[9100] rounded-[14px] p-[6px] text-[13px] leading-[18px] select-none [text-shadow:none]"
    >
      {items.map((item, idx) => {
        if (item.separator) {
          return (
            <div
              key={`sep-${idx}`}
              role="separator"
              className="my-[4px] mx-[8px] h-[1px] bg-[var(--os-separator)]"
            />
          );
        }

        const isHighlighted = highlightIndex === idx;
        const hasSubmenu = Array.isArray(item.submenu) && item.submenu.length > 0;

        return (
          <div
            key={item.id || `${item.label}-${idx}`}
            className="relative"
            onMouseEnter={() => {
              if (!item.disabled) setHighlightIndex(idx);
              setOpenSubmenuIndex(hasSubmenu && !item.disabled ? idx : null);
            }}
            onMouseLeave={() => {
              if (!hasSubmenu) setOpenSubmenuIndex(null);
            }}
          >
            <button
              type="button"
              role="menuitem"
              disabled={item.disabled}
              aria-disabled={item.disabled || undefined}
              onClick={() => {
                if (item.disabled) return;
                if (hasSubmenu) {
                  setOpenSubmenuIndex(openSubmenuIndex === idx ? null : idx);
                  return;
                }
                item.action?.();
                onClose?.();
              }}
              className={`w-full flex items-center justify-between gap-5 px-[10px] py-[5px] rounded-[8px] text-left transition-none ${
                item.disabled
                  ? "opacity-40 cursor-default"
                  : isHighlighted
                  ? "bg-[var(--accent-primary)] text-white"
                  : "hover:bg-[var(--accent-primary)] hover:text-white cursor-default"
              }`}
            >
              <span className="flex items-center gap-2 min-w-0">
                <span className="w-3.5 flex items-center justify-center shrink-0">
                  {item.checked && <Check className="w-3.5 h-3.5 stroke-[2.4]" />}
                </span>
                <span className="truncate font-normal">{item.label}</span>
              </span>

              <span className="flex items-center gap-1.5 shrink-0">
                {item.badge && (
                  <span
                    className={`text-[10px] font-semibold px-1.5 py-[1px] rounded-full ${
                      isHighlighted
                        ? "bg-white/25 text-white"
                        : "bg-black/10 dark:bg-white/15 opacity-80"
                    }`}
                  >
                    {item.badge}
                  </span>
                )}
                {item.shortcut && (
                  <span
                    className={`text-[11.5px] tracking-wide font-normal ${
                      isHighlighted ? "text-white/90" : "opacity-50"
                    }`}
                  >
                    {item.shortcut}
                  </span>
                )}
                {hasSubmenu && <ChevronRight className="w-3.5 h-3.5 opacity-75" />}
              </span>
            </button>

            {hasSubmenu && openSubmenuIndex === idx && (
              <div
                role="menu"
                className="tahoe-glass-elevated absolute top-[-6px] left-[calc(100%+6px)] min-w-[216px] rounded-[14px] p-[6px] z-[9200]"
              >
                {item.submenu.map((sub, subIdx) =>
                  sub.separator ? (
                    <div
                      key={`sub-sep-${subIdx}`}
                      role="separator"
                      className="my-[4px] mx-[8px] h-[1px] bg-[var(--os-separator)]"
                    />
                  ) : (
                    <button
                      key={sub.id || `${sub.label}-${subIdx}`}
                      type="button"
                      role="menuitem"
                      disabled={sub.disabled}
                      onClick={() => {
                        if (sub.disabled) return;
                        sub.action?.();
                        onClose?.();
                      }}
                      className={`w-full flex items-center justify-between gap-3 px-[10px] py-[5px] rounded-[8px] text-left ${
                        sub.disabled
                          ? "opacity-40 cursor-default"
                          : "hover:bg-[var(--accent-primary)] hover:text-white cursor-default"
                      }`}
                    >
                      <span className="truncate">{sub.label}</span>
                      {sub.meta && (
                        <span className="text-[11px] opacity-60 shrink-0">{sub.meta}</span>
                      )}
                    </button>
                  )
                )}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
