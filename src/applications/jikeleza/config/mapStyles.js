// Light map style ported from jikeleza/src/config/mapStyles.ts
export const lightMapStyle = [
  { elementType: "labels.icon", stylers: [{ visibility: "on" }] },
  {
    featureType: "administrative",
    elementType: "labels.text.fill",
    stylers: [{ color: "#334155" }],
  },
  {
    featureType: "landscape",
    elementType: "geometry.fill",
    stylers: [{ color: "#f8f9fa" }],
  },
  {
    featureType: "landscape.man_made",
    elementType: "geometry.fill",
    stylers: [{ color: "#f1f5f9" }],
  },
  { featureType: "poi", elementType: "all", stylers: [{ visibility: "on" }] },
  { featureType: "poi.park", elementType: "geometry.fill", stylers: [{ color: "#dcfce7" }] },
  { featureType: "poi.park", elementType: "labels.text.fill", stylers: [{ color: "#166534" }] },
  { featureType: "poi.business", elementType: "labels.text.fill", stylers: [{ color: "#ea580c" }] },
  { featureType: "poi.shopping_mall", elementType: "labels.text.fill", stylers: [{ color: "#7c3aed" }] },
  { featureType: "poi.medical", elementType: "labels.text.fill", stylers: [{ color: "#dc2626" }] },
  { featureType: "road.highway", elementType: "geometry.fill", stylers: [{ color: "#fed7aa" }] },
  { featureType: "road.highway", elementType: "geometry.stroke", stylers: [{ color: "#fdba74" }] },
  { featureType: "road.highway", elementType: "labels.text.fill", stylers: [{ color: "#334155" }] },
  { featureType: "road.arterial", elementType: "geometry.fill", stylers: [{ color: "#ffffff" }] },
  { featureType: "road.arterial", elementType: "geometry.stroke", stylers: [{ color: "#e2e8f0" }] },
  { featureType: "road.local", elementType: "geometry.fill", stylers: [{ color: "#ffffff" }] },
  { featureType: "road.local", elementType: "geometry.stroke", stylers: [{ color: "#f1f5f9" }] },
  { featureType: "water", elementType: "geometry.fill", stylers: [{ color: "#dbeafe" }] },
];
