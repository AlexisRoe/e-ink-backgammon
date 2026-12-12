import { createContext, useContext } from "react";

/**
 * True when the open dialog belongs to Black in face-to-face play and is
 * turned upside down to face Black. Provided by the game screen.
 */
export const DialogFlipContext = createContext(false);

/** Whether the open dialog is turned towards Black (face-to-face play). */
export function useDialogFlip(): boolean {
  return useContext(DialogFlipContext);
}
