export default function BootProgressBar({ trackRef, fillRef, progress = 0 }) {
  return (
    <div
      ref={trackRef}
      role="progressbar"
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.round(progress)}
      aria-label="macOS boot progress"
      className="w-[186px] sm:w-[228px] h-[5px] rounded-full bg-[#2c2c2e] border border-white/10 overflow-hidden"
    >
      <div
        ref={fillRef}
        className="h-full w-full rounded-full bg-[#e5e5ea] origin-left will-change-transform"
        style={{ transform: "scaleX(0.03)" }}
      />
    </div>
  );
}
