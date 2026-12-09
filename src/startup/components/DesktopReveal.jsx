export default function DesktopReveal({ active }) {
  if (!active) return null;

  return (
    <div
      aria-hidden="true"
      className="fixed inset-0 z-0 pointer-events-none bg-transparent"
    />
  );
}
