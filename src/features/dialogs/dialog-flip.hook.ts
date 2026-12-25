import { createContext, useContext } from "react";

/** Direction of the open dialog and how to change it. */
export interface DialogFlip {
  /** True when the dialog is turned upside down to face Black. */
  flipped: boolean;
  /** True in face-to-face play, where dialogs can be turned. */
  canTurn: boolean;
  /** Turns the open dialog to the other player. */
  turn: () => void;
}

/** Direction of the open dialog in face-to-face play. Provided by the game screen. */
export const DialogFlipContext = createContext<DialogFlip>({
  flipped: false,
  canTurn: false,
  turn: () => {},
});

/** Which way the open dialog faces, and the action to turn it (face-to-face play). */
export function useDialogFlip(): DialogFlip {
  return useContext(DialogFlipContext);
}
