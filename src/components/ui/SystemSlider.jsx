export default function SystemSlider({
  value,
  min = 0,
  max = 100,
  onChange,
  label,
  icon,
  rightLabel,
}) {
  const pct = Math.max(0, Math.min(100, ((value - min) / (max - min)) * 100));

  return (
    <div className="w-full select-none">
      {(label || rightLabel) && (
        <div className="flex items-center justify-between text-[11px] font-medium mb-1.5 opacity-80">
          <span>{label}</span>
          {rightLabel && <span className="tabular-nums opacity-75">{rightLabel}</span>}
        </div>
      )}
      <div className="relative h-[24px] rounded-full bg-black/10 dark:bg-white/12 border border-black/10 dark:border-white/12 overflow-hidden flex items-center">
        <div
          className="absolute inset-y-0 left-0 bg-white/90 dark:bg-white/85 rounded-full pointer-events-none"
          style={{ width: `max(24px, ${pct}%)` }}
        />
        {icon && (
          <span className="relative z-10 pl-2 pr-1 text-neutral-700 pointer-events-none flex items-center">
            {icon}
          </span>
        )}
        <input
          type="range"
          min={min}
          max={max}
          value={value}
          aria-label={label}
          onChange={(e) => onChange(Number(e.target.value))}
          className="os-cc-slider relative z-20 flex-1"
        />
      </div>
    </div>
  );
}
