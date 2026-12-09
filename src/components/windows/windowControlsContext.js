import { createContext, useContext } from "react";

export const WindowControlsContext = createContext(null);

export function useWindowFrameControls() {
  return useContext(WindowControlsContext);
}
