import { type ReactNode, useEffect, useRef } from "react";
import { TurnIcon } from "@/features/panel/icons.component";
import { useDialogFlip } from "./dialog-flip.hook";

/** Props of {@link Modal}. */
interface ModalProps {
  /** Heading, also the dialog's accessible name. */
  title: string;
  /** Called on Escape. */
  onClose: () => void;
  /** Dialog content. */
  children: ReactNode;
  /** Use the wide box, e.g. for two-column content. */
  wide?: boolean;
  /** Keep everything but the `.scroll` area in place, e.g. for a long list. */
  list?: boolean;
}

/**
 * Modal dialog shell: veil, framed box, focus on open, Escape closes. Faces
 * Black when flipped; in face-to-face play a button turns it to the other player.
 */
export function Modal({ title, onClose, children, wide = false, list = false }: ModalProps) {
  const boxRef = useRef<HTMLDivElement>(null);
  const { flipped, canTurn, turn } = useDialogFlip();

  useEffect(() => {
    boxRef.current?.focus();
  }, []);

  useEffect(() => {
    /** Closes the dialog on Escape. */
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    document.addEventListener("keydown", onKey);

    return () => document.removeEventListener("keydown", onKey);
  }, [onClose]);

  const boxClass = ["box", wide && "wide", list && "list"].filter(Boolean).join(" ");

  return (
    <div className={flipped ? "dlg flip" : "dlg"}>
      <div
        className={boxClass}
        role="dialog"
        aria-modal="true"
        aria-labelledby="dlg-title"
        tabIndex={-1}
        ref={boxRef}
      >
        {canTurn && (
          <button
            type="button"
            className="turn"
            aria-label="Turn to the other player"
            onClick={turn}
          >
            <TurnIcon />
          </button>
        )}
        <h2 id="dlg-title">{title}</h2>
        {children}
      </div>
    </div>
  );
}
