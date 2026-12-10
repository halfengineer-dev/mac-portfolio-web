/**
 * Native macOS Tahoe Apple Music icon for Dock, Spotlight, and Window chrome.
 */
export default function MusicAppIcon({ size = "md", className = "" }) {
  const sizeClass =
    size === "xs" || size === "full"
      ? "w-full h-full rounded-[22%]"
      : size === "sm"
      ? "w-5 h-5 rounded-[5px]"
      : size === "lg"
      ? "w-12 h-12 rounded-[12px]"
      : "w-9 h-9 sm:w-11 sm:h-11 rounded-[10px] sm:rounded-[11px]";

  return (
    <div
      aria-hidden="true"
      className={`${sizeClass} relative overflow-hidden shadow-[0_6px_14px_rgba(250,36,60,0.35)] border border-white/25 select-none shrink-0 flex items-center justify-center ${className}`}
      style={{
        background: "linear-gradient(180deg, #fc5c7d 0%, #fa243c 55%, #d61332 100%)",
      }}
    >
      <svg viewBox="0 0 64 64" className="w-[70%] h-[70%] drop-shadow-[0_2px_4px_rgba(0,0,0,0.22)]">
        <path
          d="M46 13.5 25 18.2c-1.4.3-2.4 1.5-2.4 2.9v22.7a7.8 7.8 0 0 0-3.8-.9c-4.2 0-7.6 3-7.6 6.7s3.4 6.7 7.6 6.7 7.6-3 7.6-6.7V27.6l17.8-4v15.1a7.8 7.8 0 0 0-3.8-.9c-4.2 0-7.6 3-7.6 6.7s3.4 6.7 7.6 6.7 7.6-3 7.6-6.7V16.4c0-1.9-1.8-3.3-3.6-2.9Z"
          fill="#ffffff"
        />
      </svg>
    </div>
  );
}
