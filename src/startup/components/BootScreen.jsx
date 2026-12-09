import AppleLogo from "./AppleLogo";
import BootProgressBar from "./BootProgressBar";

export default function BootScreen({
  containerRef,
  logoRef,
  trackRef,
  fillRef,
  progress,
  statusLabel,
}) {
  return (
    <div
      ref={containerRef}
      style={{
        paddingTop: "env(safe-area-inset-top)",
        paddingBottom: "env(safe-area-inset-bottom)",
        paddingLeft: "env(safe-area-inset-left)",
        paddingRight: "env(safe-area-inset-right)",
      }}
      className="fixed inset-0 z-20 bg-black flex flex-col items-center justify-center select-none overflow-hidden"
    >
      {/* Apple Logo Precisely Centered */}
      <div className="flex items-center justify-center">
        <AppleLogo logoRef={logoRef} />
      </div>

      {/* Thin Boot Progress Bar Positioned Lower Center (Reference 1) */}
      <div className="absolute inset-x-0 bottom-[16%] sm:bottom-[18%] flex justify-center px-6">
        <BootProgressBar
          trackRef={trackRef}
          fillRef={fillRef}
          progress={progress}
        />
      </div>

      {/* Screen-reader live status without cluttering the pure black boot visual */}
      <span className="sr-only">{statusLabel}</span>
    </div>
  );
}
