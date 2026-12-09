export default function SystemToggle({ checked, onChange, label, disabled = false, size = "md" }) {
  const dims =
    size === "sm"
      ? { track: "w-8 h-[18px]", thumb: "w-3.5 h-3.5", translate: "translate-x-[14px]" }
      : { track: "w-10 h-[22px]", thumb: "w-[18px] h-[18px]", translate: "translate-x-[18px]" };

  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      disabled={disabled}
      onClick={onChange}
      className={`relative inline-flex shrink-0 items-center rounded-full p-0.5 transition-colors duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0a84ff] ${
        dims.track
      } ${
        disabled ? "opacity-45 cursor-not-allowed" : "cursor-pointer"
      } ${
        checked
          ? "bg-[#34c759]"
          : "bg-black/20 dark:bg-white/22"
      }`}
    >
      <span
        className={`pointer-events-none inline-block rounded-full bg-white shadow-sm transition-transform duration-200 ${
          dims.thumb
        } ${checked ? dims.translate : "translate-x-0"}`}
      />
    </button>
  );
}
