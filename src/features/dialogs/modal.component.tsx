import { Modal as LibraryModal, type ModalSize } from "e-ink-ui-lib";
import type { ReactNode } from "react";
import { useDialogFlip } from "./dialog-flip.hook";

/** Props of {@link Modal}. */
interface ModalProps {
  /** Heading, also the dialog's accessible name. */
  title: string;
  /** Called on Escape and by `Modal.CloseButton`. */
  onClose: () => void;
  /** Called by `Modal.ActionButton`; closes the dialog by default. */
  onAccept?: () => void;
  /** Dialog content, with the footer buttons as direct children. */
  children: ReactNode;
  /** Width of the dialog, `"md"` by default. */
  size?: ModalSize;
}

/**
 * Library modal with this game's behaviour: taps beside it are ignored, and it
 * faces Black when flipped; in face-to-face play a button turns it to the other player.
 */
export function Modal({ title, onClose, onAccept = onClose, children, size = "md" }: ModalProps) {
  const { flipped, canTurn, turn } = useDialogFlip();

  return (
    <LibraryModal
      open
      title={title}
      size={size}
      onClosed={onClose}
      onAccept={onAccept}
      closeOnEscape
      closeOnOverlayClick={false}
      scrollBody
      flipped={flipped}
      {...(canTurn && { onTurn: turn })}
      turnLabel="Turn to the other player"
    >
      {children}
    </LibraryModal>
  );
}
