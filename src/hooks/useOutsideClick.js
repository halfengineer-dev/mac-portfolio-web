import { useEffect } from "react";

export function useOutsideClick(refs, handler, active = true) {
  useEffect(() => {
    if (!active) return undefined;

    const handlePointerDown = (event) => {
      const refList = Array.isArray(refs) ? refs : [refs];
      const clickedInside = refList.some(
        (ref) => ref?.current && ref.current.contains(event.target)
      );
      if (!clickedInside) {
        handler(event);
      }
    };

    document.addEventListener("pointerdown", handlePointerDown);
    return () => {
      document.removeEventListener("pointerdown", handlePointerDown);
    };
  }, [refs, handler, active]);
}
