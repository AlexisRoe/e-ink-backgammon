import { type ReactNode, useEffect, useRef } from "react";

interface ModalProps {
  title: string;
  onClose: () => void;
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
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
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
