import { type ReactNode, useEffect, useRef } from "react";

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
}

/** Modal dialog shell: veil, framed box, focus on open, Escape closes. */
export function Modal({ title, onClose, children, wide = false }: ModalProps) {
  const boxRef = useRef<HTMLDivElement>(null);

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

  return (
    <div className="dlg">
      <div
        className={wide ? "box wide" : "box"}
        role="dialog"
        aria-modal="true"
        aria-labelledby="dlg-title"
        tabIndex={-1}
        ref={boxRef}
      >
        <h2 id="dlg-title">{title}</h2>
        {children}
      </div>
    </div>
  );
}
