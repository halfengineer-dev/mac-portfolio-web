import AnimatedGreeting from "./AnimatedGreeting";
import HelloBackground from "./HelloBackground";

export default function HelloScreen({
  containerRef,
  bgRef,
  greetings,
  greetingRefs,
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
      className="fixed inset-0 z-10 opacity-0 flex items-center justify-center overflow-hidden select-none"
    >
      <HelloBackground bgRef={bgRef} />

      {/* Centered Multilingual Handwritten Greeting Stage */}
      <div className="relative z-10 w-full max-w-5xl h-48 sm:h-60 flex items-center justify-center">
        {greetings.map((item, idx) => (
          <AnimatedGreeting
            key={item.id}
            item={item}
            slotRef={(el) => {
              greetingRefs.current[idx] = el;
            }}
          />
        ))}
      </div>
    </div>
  );
}
