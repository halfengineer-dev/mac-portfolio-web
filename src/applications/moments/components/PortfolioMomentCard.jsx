import { useState } from "react";
import { ArrowRight, ChevronRight, Clock, Settings, Terminal as TermIcon, X } from "lucide-react";
import PortfolioMomentIcon from "./PortfolioMomentIcon";

const CATEGORY_FALLBACK_LABEL = {
  personal: "Portfolio · Just now",
  project: "Project Discovery",
  engineering: "Engineering",
  tip: "Quick Tip",
  easter_egg: "Easter Egg",
  resume: "Career Overview",
  announcement: "Portfolio Update",
};

/**
 * @param {object} props
 * @param {any} props.moment
 * @param {number} [props.stepIndex]
 * @param {boolean} [props.isMobile]
 * @param {boolean} [props.previewMode]
 * @param {() => void} [props.onPrimaryAction]
 * @param {() => void} [props.onSecondaryAction]
 * @param {() => void} [props.onAdvanceStep]
 * @param {(idx: number) => void} [props.onSelectStep]
 * @param {() => void} [props.onDismiss]
 * @param {(duration: string) => void} [props.onSnooze]
 * @param {() => void} [props.onOpenSettings]
 */
export default function PortfolioMomentCard({
  moment,
  stepIndex = 0,
  isMobile = false,
  previewMode = false,
  onPrimaryAction = undefined,
  onSecondaryAction = undefined,
  onAdvanceStep = undefined,
  onSelectStep = undefined,
  onDismiss = undefined,
  onSnooze = undefined,
  onOpenSettings = undefined,
}) {
  const [snoozeOpen, setSnoozeOpen] = useState(false);

  if (!moment) return null;

  const template = isMobile && moment.template === "discovery_sequence"
    ? "standard"
    : moment.template || "standard";

  const isCompact = template === "compact";
  const isSequence =
    template === "discovery_sequence" &&
    Array.isArray(moment.sequenceSteps) &&
    moment.sequenceSteps.length > 0;
  const isInteractive = template === "interactive";

  const steps = isSequence ? moment.sequenceSteps : [];
  const currentStep = isSequence ? steps[Math.min(stepIndex, steps.length - 1)] : null;
  const isLastStep = isSequence && stepIndex >= steps.length - 1;

  const sublabel = moment.categoryLabel || CATEGORY_FALLBACK_LABEL[moment.category] || "Just now";
  const primaryLabel = moment.primaryAction?.label || "";
  const isTerminalCmd = moment.primaryAction?.destinationType === "terminal_command";

  const handleClose = (e) => {
    e.stopPropagation();
    if (previewMode) return;
    onDismiss?.();
  };

  const handlePrimary = (e) => {
    e.stopPropagation();
    if (previewMode) return;
    onPrimaryAction?.();
  };

  const handleSecondary = (e) => {
    e.stopPropagation();
    if (previewMode) return;
    onSecondaryAction?.();
  };

  return (
    <div
      role="region"
      aria-label={`${moment.sourceApp || "Portfolio"} notification: ${moment.title}`}
      className={`os-surface tahoe-glass-elevated relative overflow-visible select-none transition-shadow ${
        isCompact
          ? "rounded-[18px] px-3.5 py-2.5"
          : "rounded-[20px] p-3.5"
      }`}
    >
      {/* Header Row */}
      <div className="flex items-start gap-2.5">
        <PortfolioMomentIcon
          icon={moment.imageUrl || moment.icon}
          size={isCompact ? "sm" : "md"}
        />

        <div className="min-w-0 flex-1">
          <div className="flex items-center justify-between gap-2">
            <div className="min-w-0 flex items-center gap-1.5 text-[10.5px] leading-tight">
              <span className="font-semibold text-[var(--text-primary)] opacity-85 truncate">
                {moment.sourceApp || "Portfolio"}
              </span>
              <span className="opacity-40">·</span>
              <span className="opacity-60 truncate">{sublabel}</span>
            </div>

            <div className="flex items-center gap-0.5 shrink-0">
              {!previewMode && onSnooze && (
                <div className="relative">
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      setSnoozeOpen((v) => !v);
                    }}
                    aria-label="Snooze Portfolio Moments"
                    title="Snooze notifications"
                    className="w-5 h-5 rounded-full flex items-center justify-center opacity-55 hover:opacity-100 hover:bg-black/10 dark:hover:bg-white/12 transition-colors focus-visible:outline-2 focus-visible:outline-[var(--accent-primary)]"
                  >
                    <Clock className="w-3 h-3" />
                  </button>

                  {snoozeOpen && (
                    <div
                      role="menu"
                      aria-label="Snooze duration"
                      onClick={(e) => e.stopPropagation()}
                      className="tahoe-glass-elevated absolute right-0 top-6 z-20 w-44 rounded-[12px] p-1 text-[11.5px] shadow-xl"
                    >
                      <div className="px-2 py-1 text-[10px] font-semibold uppercase tracking-wider opacity-55">
                        Snooze Moments
                      </div>
                      {[
                        { id: "30m", label: "For 30 minutes" },
                        { id: "1h", label: "For 1 hour" },
                        { id: "session", label: "Until next session" },
                      ].map((opt) => (
                        <button
                          key={opt.id}
                          type="button"
                          role="menuitem"
                          onClick={() => {
                            setSnoozeOpen(false);
                            onSnooze(opt.id);
                          }}
                          className="w-full text-left px-2 py-1.5 rounded-[7px] hover:bg-[var(--accent-primary)] hover:text-white transition-colors"
                        >
                          {opt.label}
                        </button>
                      ))}
                      {onOpenSettings && (
                        <>
                          <div className="my-1 border-t border-[var(--os-separator)]" />
                          <button
                            type="button"
                            role="menuitem"
                            onClick={() => {
                              setSnoozeOpen(false);
                              onOpenSettings();
                            }}
                            className="w-full text-left px-2 py-1.5 rounded-[7px] hover:bg-black/8 dark:hover:bg-white/12 flex items-center gap-1.5 opacity-80"
                          >
                            <Settings className="w-3 h-3" />
                            <span>Notification Settings...</span>
                          </button>
                        </>
                      )}
                    </div>
                  )}
                </div>
              )}

              <button
                type="button"
                onClick={handleClose}
                aria-label="Dismiss notification"
                title="Dismiss"
                className="w-5 h-5 rounded-full flex items-center justify-center opacity-55 hover:opacity-100 hover:bg-black/10 dark:hover:bg-white/12 transition-colors focus-visible:outline-2 focus-visible:outline-[var(--accent-primary)]"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          {/* Content Body */}
          {isSequence && currentStep ? (
            <div className="mt-1 space-y-1.5">
              {currentStep.badge && (
                <div className="text-[10px] font-semibold uppercase tracking-wider text-[var(--accent-primary)]">
                  {currentStep.badge}
                </div>
              )}
              <div className="text-[13px] font-bold leading-snug text-[var(--text-primary)]">
                {currentStep.title}
              </div>
              <p className="text-[12px] leading-relaxed text-[var(--text-secondary)]">
                {currentStep.body}
              </p>

              {/* Step dots */}
              <div className="flex items-center gap-1 pt-0.5">
                {steps.map((_, idx) => (
                  <button
                    key={idx}
                    type="button"
                    aria-label={`Step ${idx + 1} of ${steps.length}`}
                    onClick={(e) => {
                      e.stopPropagation();
                      if (!previewMode) onSelectStep?.(idx);
                    }}
                    className={`h-1.5 rounded-full transition-all ${
                      idx === stepIndex
                        ? "w-4 bg-[var(--accent-primary)]"
                        : "w-1.5 bg-black/15 dark:bg-white/20 hover:bg-black/30"
                    }`}
                  />
                ))}
              </div>
            </div>
          ) : (
            <div className="mt-0.5">
              <div
                className={`font-semibold leading-snug text-[var(--text-primary)] ${
                  isCompact ? "text-[12.5px]" : "text-[13px]"
                }`}
              >
                {moment.title}
              </div>
              {moment.description && (
                <p
                  className={`leading-relaxed text-[var(--text-secondary)] mt-0.5 ${
                    isCompact ? "text-[11.5px] line-clamp-2" : "text-[12px] line-clamp-3"
                  }`}
                >
                  {moment.description}
                </p>
              )}
            </div>
          )}

          {/* Interactive Command Preview Pill */}
          {isInteractive && isTerminalCmd && moment.primaryAction?.target && (
            <div className="mt-2 px-2.5 py-1.5 rounded-[9px] bg-black/[0.06] dark:bg-white/[0.08] border border-[var(--os-separator)] flex items-center gap-2 font-mono text-[11px]">
              <TermIcon className="w-3.5 h-3.5 text-[var(--accent-primary)] shrink-0" />
              <span className="truncate opacity-85">
                sourav@macbook ~ % {moment.primaryAction.target}
              </span>
            </div>
          )}

          {/* Actions Row */}
          {(primaryLabel || moment.secondaryAction?.label || isSequence) && (
            <div className="flex flex-wrap items-center gap-1.5 mt-2.5">
              {isSequence && !isLastStep ? (
                <>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      if (!previewMode) onAdvanceStep?.();
                    }}
                    className="min-h-[28px] px-2.5 py-1 rounded-[8px] bg-[var(--accent-primary)] hover:bg-[var(--accent-primary-hover)] text-white text-[11.5px] font-semibold inline-flex items-center gap-1 transition-colors focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[var(--accent-primary)] cursor-pointer"
                  >
                    <span>Next</span>
                    <ChevronRight className="w-3.5 h-3.5" />
                  </button>
                  {primaryLabel && (
                    <button
                      type="button"
                      onClick={handlePrimary}
                      className="min-h-[28px] px-2.5 py-1 rounded-[8px] bg-black/[0.06] dark:bg-white/[0.11] hover:bg-black/[0.11] dark:hover:bg-white/[0.17] text-[11.5px] font-medium inline-flex items-center gap-1 transition-colors cursor-pointer"
                    >
                      <span>{primaryLabel}</span>
                      <ArrowRight className="w-3 h-3" />
                    </button>
                  )}
                </>
              ) : (
                primaryLabel && (
                  <button
                    type="button"
                    onClick={handlePrimary}
                    className="min-h-[28px] px-2.5 py-1 rounded-[8px] bg-[var(--accent-primary)] hover:bg-[var(--accent-primary-hover)] text-white text-[11.5px] font-semibold inline-flex items-center gap-1 transition-colors focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[var(--accent-primary)] cursor-pointer"
                  >
                    <span>{primaryLabel}</span>
                    <ArrowRight className="w-3 h-3" />
                  </button>
                )
              )}

              {moment.secondaryAction?.label && (
                <button
                  type="button"
                  onClick={handleSecondary}
                  className="min-h-[28px] px-2.5 py-1 rounded-[8px] bg-black/[0.06] dark:bg-white/[0.1] hover:bg-black/[0.12] dark:hover:bg-white/[0.16] text-[11.5px] font-medium transition-colors focus-visible:outline-2 focus-visible:outline-[var(--accent-primary)] cursor-pointer"
                >
                  {moment.secondaryAction.label}
                </button>
              )}

              {!isCompact && (
                <button
                  type="button"
                  onClick={handleClose}
                  className="min-h-[28px] px-2 py-1 rounded-[8px] text-[11px] opacity-60 hover:opacity-100 ml-auto transition-opacity cursor-pointer"
                >
                  Dismiss
                </button>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
