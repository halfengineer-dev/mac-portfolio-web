import { useId } from "react";

export default function MouseMemojiAvatar({ className = "w-24 h-24" }) {
  const uid = useId().replace(/:/g, "");
  const headGradId = `mouseHead-${uid}`;
  const earGradId = `mouseEar-${uid}`;
  const earInnerId = `mouseEarInner-${uid}`;
  const noseGradId = `mouseNose-${uid}`;

  return (
    <div
      className={`${className} rounded-full relative flex items-center justify-center shrink-0 select-none overflow-hidden shadow-[0_10px_28px_rgba(32,96,28,0.45)]`}
      style={{
        background:
          "radial-gradient(circle at 50% 24%, #95e37c 0%, #56a145 55%, #2d6224 100%)",
      }}
    >
      <svg
        viewBox="0 0 120 120"
        className="w-[88%] h-[88%] drop-shadow-[0_4px_8px_rgba(0,0,0,0.28)]"
        aria-hidden="true"
      >
        <defs>
          <radialGradient id={headGradId} cx="50%" cy="38%" r="58%">
            <stop offset="0%" stopColor="#ffffff" />
            <stop offset="58%" stopColor="#dcdde2" />
            <stop offset="100%" stopColor="#9fa3ad" />
          </radialGradient>
          <radialGradient id={earGradId} cx="48%" cy="40%" r="55%">
            <stop offset="0%" stopColor="#f4f4f7" />
            <stop offset="68%" stopColor="#c9cbd3" />
            <stop offset="100%" stopColor="#8e929e" />
          </radialGradient>
          <radialGradient id={earInnerId} cx="50%" cy="55%" r="55%">
            <stop offset="0%" stopColor="#e5b8c2" />
            <stop offset="70%" stopColor="#bfa0ab" />
            <stop offset="100%" stopColor="#8f7a86" />
          </radialGradient>
          <radialGradient id={noseGradId} cx="42%" cy="35%" r="60%">
            <stop offset="0%" stopColor="#ffc8b8" />
            <stop offset="65%" stopColor="#e88c72" />
            <stop offset="100%" stopColor="#b85c48" />
          </radialGradient>
        </defs>

        {/* Left & Right Ears */}
        <circle cx="32" cy="36" r="22" fill={`url(#${earGradId})`} />
        <circle cx="33" cy="37" r="14.5" fill={`url(#${earInnerId})`} />
        <circle cx="88" cy="36" r="22" fill={`url(#${earGradId})`} />
        <circle cx="87" cy="37" r="14.5" fill={`url(#${earInnerId})`} />

        {/* Head & Cheeks */}
        <path
          d="M27 64 C27 41 42 30 60 30 C78 30 93 41 93 64 C93 84 79 98 60 98 C41 98 27 84 27 64 Z"
          fill={`url(#${headGradId})`}
        />

        {/* Subtle Cheek Highlights */}
        <ellipse cx="38" cy="70" rx="11" ry="8" fill="#ffffff" opacity="0.32" />
        <ellipse cx="82" cy="70" rx="11" ry="8" fill="#ffffff" opacity="0.32" />

        {/* Eyes */}
        <ellipse cx="48.5" cy="57" rx="5.2" ry="7" fill="#14151a" />
        <ellipse cx="71.5" cy="57" rx="5.2" ry="7" fill="#14151a" />
        <circle cx="46.8" cy="54.2" r="1.8" fill="#ffffff" opacity="0.92" />
        <circle cx="69.8" cy="54.2" r="1.8" fill="#ffffff" opacity="0.92" />

        {/* Nose Bridge & Pink Nose */}
        <ellipse cx="60" cy="70.5" rx="6.6" ry="4.8" fill={`url(#${noseGradId})`} />
        <ellipse cx="58.5" cy="69" rx="2.4" ry="1.2" fill="#ffffff" opacity="0.48" />

        {/* Smiling Open Mouth */}
        <path
          d="M46 77.5 Q60 81.5 74 77.5 Q72 91 60 91 Q48 91 46 77.5 Z"
          fill="#2d171c"
        />
        {/* Upper Buck Teeth */}
        <rect x="54.5" y="78" width="5" height="4.2" rx="1.2" fill="#ffffff" />
        <rect x="60.5" y="78" width="5" height="4.2" rx="1.2" fill="#ffffff" />
        {/* Tongue */}
        <ellipse cx="60" cy="87.5" rx="6.5" ry="3.2" fill="#e86f7d" />

        {/* Whiskers */}
        <g stroke="#3d4049" strokeWidth="1.3" strokeLinecap="round" opacity="0.65">
          <path d="M40 72 Q26 70 15 73" fill="none" />
          <path d="M40 75 Q26 76 16 80" fill="none" />
          <path d="M41 78 Q28 82 20 87" fill="none" />
          <path d="M80 72 Q94 70 105 73" fill="none" />
          <path d="M80 75 Q94 76 104 80" fill="none" />
          <path d="M79 78 Q92 82 100 87" fill="none" />
        </g>
      </svg>
    </div>
  );
}
