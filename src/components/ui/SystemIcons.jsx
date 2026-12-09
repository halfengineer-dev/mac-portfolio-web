export function AppleGlyph({ className = "w-3.5 h-4" }) {
  return (
    <svg
      viewBox="0 0 14 17"
      fill="currentColor"
      className={className}
      aria-hidden="true"
    >
      <path d="M9.5085 4.74883C9.61992 4.74883 9.79237 4.76209 10.0258 4.78862C10.2646 4.80985 10.5352 4.86821 10.8376 4.96372C11.1401 5.05923 11.4478 5.2131 11.7609 5.42534C12.0739 5.63758 12.3631 5.93472 12.6284 6.31675C12.6019 6.33267 12.5011 6.4043 12.326 6.53164C12.1562 6.65898 11.9625 6.84469 11.745 7.08877C11.5274 7.32754 11.3364 7.63263 11.1719 8.00405C11.0127 8.37017 10.9332 8.80791 10.9332 9.31729C10.9332 9.90094 11.034 10.3944 11.2356 10.7977C11.4425 11.2009 11.6813 11.5272 11.9519 11.7766C12.2278 12.026 12.4719 12.209 12.6841 12.3258C12.9017 12.4372 13.0184 12.4956 13.0343 12.5009C13.029 12.5221 12.9892 12.6415 12.9149 12.859C12.8407 13.0713 12.7239 13.3472 12.5647 13.6868C12.4109 14.021 12.2092 14.3712 11.9599 14.7374C11.7317 15.061 11.4956 15.3714 11.2515 15.6686C11.0127 15.9657 10.7501 16.2071 10.4636 16.3928C10.1824 16.5838 9.864 16.6793 9.5085 16.6793C9.23789 16.6793 9.00708 16.6475 8.81606 16.5838C8.62505 16.5202 8.44199 16.4459 8.26689 16.361C8.0971 16.2814 7.90874 16.2098 7.70181 16.1461C7.49487 16.0824 7.23753 16.0506 6.92979 16.0506C6.52653 16.0506 6.1896 16.101 5.91899 16.2018C5.65369 16.3079 5.40166 16.414 5.16289 16.5202C4.92412 16.6263 4.6429 16.6793 4.31924 16.6793C3.82578 16.6793 3.39069 16.4857 3.01397 16.0983C2.64255 15.711 2.26051 15.2441 1.86787 14.6976C1.56543 14.2625 1.28952 13.7611 1.04014 13.1933C0.790756 12.6256 0.591781 12.0233 0.443213 11.3866C0.294646 10.7499 0.220362 10.1132 0.220362 9.47647C0.220362 8.45772 0.41403 7.59814 0.801368 6.89775C1.1887 6.19206 1.68481 5.65881 2.2897 5.298C2.89458 4.93189 3.52334 4.74883 4.17598 4.74883C4.52087 4.74883 4.84453 4.80985 5.14697 4.93189C5.45472 5.05392 5.74124 5.17596 6.00654 5.298C6.27184 5.41473 6.51327 5.4731 6.73081 5.4731C6.93774 5.4731 7.18182 5.41473 7.46304 5.298C7.74425 5.17596 8.05466 5.05392 8.39424 4.93189C8.73913 4.80985 9.11055 4.74883 9.5085 4.74883ZM8.95137 3.45947C8.68607 3.78314 8.35179 4.05109 7.94854 4.26333C7.55059 4.47557 7.17386 4.58169 6.81836 4.58169C6.74408 4.58169 6.67244 4.57373 6.60347 4.55781C6.59816 4.53659 6.5902 4.49945 6.57959 4.44639C6.57428 4.39333 6.57163 4.33496 6.57163 4.27129C6.57163 3.86803 6.65918 3.47539 6.83428 3.09336C7.00938 2.71133 7.211 2.39297 7.43916 2.13828C7.72038 1.804 8.07588 1.52544 8.50566 1.30259C8.94076 1.07974 9.35728 0.960352 9.75522 0.944434C9.77114 1.03464 9.7791 1.1381 9.7791 1.25483C9.7791 1.6634 9.70216 2.06135 9.54829 2.44868C9.39442 2.83071 9.19544 3.16764 8.95137 3.45947Z" />
    </svg>
  );
}

export function ControlCenterGlyph({ className = "w-4 h-4" }) {
  return (
    <svg viewBox="0 0 18 16" fill="none" className={className} aria-hidden="true">
      <rect x="1.5" y="1.5" width="15" height="5.5" rx="2.75" stroke="currentColor" strokeWidth="1.3" />
      <circle cx="5.2" cy="4.25" r="1.75" fill="currentColor" />
      <rect x="1.5" y="9" width="15" height="5.5" rx="2.75" stroke="currentColor" strokeWidth="1.3" />
      <circle cx="12.8" cy="11.75" r="1.75" fill="currentColor" />
    </svg>
  );
}

export function WifiGlyph({ enabled = true, className = "w-4 h-3.5" }) {
  return (
    <svg viewBox="0 0 20 16" fill="none" className={className} aria-hidden="true">
      <path
        d="M2.2 5.4C6.6 1.6 13.4 1.6 17.8 5.4"
        stroke="currentColor"
        strokeWidth="1.7"
        strokeLinecap="round"
        opacity={enabled ? 1 : 0.35}
      />
      <path
        d="M5.1 8.5C7.9 6.1 12.1 6.1 14.9 8.5"
        stroke="currentColor"
        strokeWidth="1.7"
        strokeLinecap="round"
        opacity={enabled ? 1 : 0.35}
      />
      <path
        d="M8.1 11.6C9.2 10.6 10.8 10.6 11.9 11.6"
        stroke="currentColor"
        strokeWidth="1.7"
        strokeLinecap="round"
        opacity={enabled ? 1 : 0.35}
      />
      <circle cx="10" cy="14" r="1.2" fill="currentColor" opacity={enabled ? 1 : 0.35} />
      {!enabled && (
        <path d="M3 14L17 2" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
      )}
    </svg>
  );
}

export function BluetoothGlyph({ enabled = true, className = "w-3.5 h-3.5" }) {
  return (
    <svg viewBox="0 0 16 18" fill="none" className={className} aria-hidden="true">
      <path
        d="M8 1.8V16.2L12.8 12.2L4.2 5.5M8 1.8L12.8 5.8L4.2 12.5"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
        opacity={enabled ? 1 : 0.4}
      />
      {!enabled && (
        <path d="M2.5 14.5L13.5 3.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
      )}
    </svg>
  );
}

export function BatteryGlyph({ level = 94, charging = true, className = "w-6 h-3.5" }) {
  const clamped = Math.max(4, Math.min(100, level));
  const fillWidth = (clamped / 100) * 16.5;
  const low = level <= 20 && !charging;

  return (
    <svg viewBox="0 0 26 13" fill="none" className={className} aria-hidden="true">
      <rect
        x="0.8"
        y="1"
        width="21"
        height="11"
        rx="2.8"
        stroke="currentColor"
        strokeOpacity="0.6"
        strokeWidth="1.2"
      />
      <path
        d="M23.2 4.3V8.7C24 8.4 24.5 7.5 24.5 6.5C24.5 5.5 24 4.6 23.2 4.3Z"
        fill="currentColor"
        fillOpacity="0.5"
      />
      <rect
        x="2.6"
        y="2.7"
        width={fillWidth}
        height="7.6"
        rx="1.5"
        fill={low ? "#ff3b30" : charging ? "#34c759" : "currentColor"}
      />
      {charging && (
        <path
          d="M11.8 2.4L8.8 6.8H11.1L10.3 10.6L13.6 6.1H11.3L11.8 2.4Z"
          fill="#ffffff"
          stroke="rgba(0,0,0,0.35)"
          strokeWidth="0.4"
        />
      )}
    </svg>
  );
}

export function SpotlightGlyph({ className = "w-3.5 h-3.5" }) {
  return (
    <svg viewBox="0 0 16 16" fill="none" className={className} aria-hidden="true">
      <circle cx="7" cy="7" r="4.8" stroke="currentColor" strokeWidth="1.5" />
      <path d="M10.7 10.7L14 14" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
    </svg>
  );
}

export function FocusMoonGlyph({ active = false, className = "w-3.5 h-3.5" }) {
  return (
    <svg viewBox="0 0 16 16" fill={active ? "currentColor" : "none"} className={className} aria-hidden="true">
      <path
        d="M12.9 10.3A5.3 5.3 0 0 1 5.7 3.1a5.4 5.4 0 1 0 7.2 7.2Z"
        stroke="currentColor"
        strokeWidth="1.4"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function AirDropGlyph({ className = "w-4 h-4" }) {
  return (
    <svg viewBox="0 0 18 18" fill="none" className={className} aria-hidden="true">
      <circle cx="9" cy="9" r="1.7" fill="currentColor" />
      <path d="M5.6 12.2a4.6 4.6 0 1 1 6.8 0" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
      <path d="M3.2 14.3a7.8 7.8 0 1 1 11.6 0" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
    </svg>
  );
}
