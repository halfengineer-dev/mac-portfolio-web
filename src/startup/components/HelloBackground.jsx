export default function HelloBackground({ bgRef }) {
  return (
    <div
      ref={bgRef}
      aria-hidden="true"
      className="fixed inset-0 overflow-hidden pointer-events-none"
    >
      {/* Recreated macOS Tahoe Liquid Glass Silk-Wave Hello Background (Reference 2) */}
      <svg
        viewBox="0 0 1440 900"
        preserveAspectRatio="xMidYMid slice"
        className="w-full h-full"
      >
        <defs>
          {/* Upper-left sunlit ivory & sky canvas */}
          <linearGradient id="tahoeUpperLeftSky" x1="12%" y1="78%" x2="52%" y2="0%">
            <stop offset="0%" stopColor="#e8e2cc" />
            <stop offset="46%" stopColor="#d3dedf" />
            <stop offset="78%" stopColor="#9ec2e4" />
            <stop offset="100%" stopColor="#68a6e2" />
          </linearGradient>

          {/* Subtle warm cream glow behind left side of "welcome" */}
          <radialGradient id="tahoeWarmSunGlow" cx="26%" cy="54%" r="44%">
            <stop offset="0%" stopColor="#ece5cd" stopOpacity="0.95" />
            <stop offset="55%" stopColor="#dcdbc8" stopOpacity="0.45" />
            <stop offset="100%" stopColor="#a9c8e2" stopOpacity="0" />
          </radialGradient>

          {/* Far-left lower cobalt pool */}
          <linearGradient id="tahoeLeftPool" x1="0%" y1="65%" x2="45%" y2="100%">
            <stop offset="0%" stopColor="#0a8ce6" />
            <stop offset="55%" stopColor="#0068dc" />
            <stop offset="100%" stopColor="#0044b8" />
          </linearGradient>

          {/* Main deep electric cobalt silk fold (right of diagonal ridge) */}
          <linearGradient id="tahoeMainCobalt" x1="25%" y1="15%" x2="88%" y2="92%">
            <stop offset="0%" stopColor="#5cc5f2" />
            <stop offset="28%" stopColor="#0a7ef0" />
            <stop offset="65%" stopColor="#0052d4" />
            <stop offset="100%" stopColor="#0038a8" />
          </linearGradient>

          {/* Upper-right seafoam/aqua silk sweep */}
          <linearGradient id="tahoeAquaSweep" x1="88%" y1="8%" x2="36%" y2="62%">
            <stop offset="0%" stopColor="#a7ece0" stopOpacity="0.92" />
            <stop offset="40%" stopColor="#57cde8" stopOpacity="0.82" />
            <stop offset="78%" stopColor="#0d82ea" stopOpacity="0.45" />
            <stop offset="100%" stopColor="#0055d4" stopOpacity="0" />
          </linearGradient>

          {/* Secondary soft cyan-blue mid fold */}
          <linearGradient id="tahoeMidFold" x1="30%" y1="85%" x2="90%" y2="30%">
            <stop offset="0%" stopColor="#004bc4" stopOpacity="0.96" />
            <stop offset="52%" stopColor="#0b7bf0" stopOpacity="0.9" />
            <stop offset="100%" stopColor="#3cb8f6" stopOpacity="0.6" />
          </linearGradient>

          {/* Bottom-right soft sky crescent */}
          <linearGradient id="tahoeBottomRight" x1="95%" y1="95%" x2="55%" y2="48%">
            <stop offset="0%" stopColor="#a6d4f7" stopOpacity="0.95" />
            <stop offset="45%" stopColor="#439ee9" stopOpacity="0.78" />
            <stop offset="100%" stopColor="#0052d4" stopOpacity="0" />
          </linearGradient>

          {/* Specular highlight along the sweeping diagonal glass ridge */}
          <linearGradient id="tahoeRidgeSpecular" x1="4%" y1="96%" x2="72%" y2="0%">
            <stop offset="0%" stopColor="#ffffff" stopOpacity="0.9" />
            <stop offset="45%" stopColor="#c7ecff" stopOpacity="0.85" />
            <stop offset="100%" stopColor="#ffffff" stopOpacity="0.7" />
          </linearGradient>

          <filter id="tahoeSilkBlur" x="-15%" y="-15%" width="130%" height="130%">
            <feGaussianBlur stdDeviation="28" />
          </filter>

          <filter id="tahoeRidgeGlow" x="-10%" y="-10%" width="120%" height="120%">
            <feGaussianBlur stdDeviation="5" />
          </filter>
        </defs>

        {/* 1. Base Upper-Left Sky & Cream Backdrop */}
        <rect width="1440" height="900" fill="url(#tahoeUpperLeftSky)" />
        <rect width="1440" height="900" fill="url(#tahoeWarmSunGlow)" />

        {/* 2. Far-Left Lower Blue Pool Peeking Up */}
        <path
          d="M -60 585 C 45 588 125 655 215 745 C 125 835 30 905 -60 940 Z"
          fill="url(#tahoeLeftPool)"
          filter="url(#tahoeSilkBlur)"
        />
        <path
          d="M -40 600 C 55 602 135 668 210 750 L 40 910 L -40 910 Z"
          fill="url(#tahoeLeftPool)"
          opacity="0.92"
        />

        {/* 3. Main Diagonal Silk Fold Sweeping Bottom-Left to Top-Right */}
        <path
          d="M 42 920 C 310 665 655 270 1015 -20 L 1480 -20 L 1480 920 Z"
          fill="url(#tahoeMainCobalt)"
        />

        {/* 4. Upper-Right Aqua & Seafoam Flowing Silk Streaks */}
        <path
          d="M 465 480 C 660 280 860 95 1045 -20 L 1480 -20 L 1480 390 C 1265 320 1020 355 770 465 C 630 525 520 550 465 480 Z"
          fill="url(#tahoeAquaSweep)"
          filter="url(#tahoeSilkBlur)"
        />
        <path
          d="M 520 420 C 745 210 920 65 1065 -20 L 1460 -20 L 1460 270 C 1270 190 1030 220 790 360 C 665 432 585 460 520 420 Z"
          fill="url(#tahoeAquaSweep)"
          opacity="0.88"
        />

        {/* 5. Deep Cobalt Mid-Lower Silk Wave */}
        <path
          d="M 85 920 C 380 715 710 475 1135 450 C 1295 440 1395 470 1480 515 L 1480 920 Z"
          fill="url(#tahoeMidFold)"
          filter="url(#tahoeSilkBlur)"
        />
        <path
          d="M 110 920 C 425 710 740 490 1175 465 C 1320 456 1405 480 1480 525 L 1480 920 Z"
          fill="url(#tahoeMidFold)"
          opacity="0.9"
        />

        {/* 6. Bottom-Right Soft Powder-Blue Crescent */}
        <path
          d="M 1140 920 C 1225 775 1330 630 1475 520 L 1475 920 Z"
          fill="url(#tahoeBottomRight)"
          filter="url(#tahoeSilkBlur)"
        />
        <path
          d="M 1165 920 C 1245 785 1345 645 1475 538 L 1475 920 Z"
          fill="url(#tahoeBottomRight)"
          opacity="0.82"
        />

        {/* 7. Crisp Specular Diagonal Glass Ridge Highlight */}
        <path
          d="M 38 912 C 308 660 652 268 1012 -18"
          fill="none"
          stroke="url(#tahoeRidgeSpecular)"
          strokeWidth="12"
          filter="url(#tahoeRidgeGlow)"
          opacity="0.55"
        />
        <path
          d="M 42 912 C 310 662 654 270 1014 -18"
          fill="none"
          stroke="url(#tahoeRidgeSpecular)"
          strokeWidth="3.2"
          strokeLinecap="round"
        />
      </svg>
    </div>
  );
}
