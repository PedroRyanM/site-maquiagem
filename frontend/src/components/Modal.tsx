import { type ReactNode, useEffect, useRef } from 'react';

interface ModalProps {
  title: string;
  open: boolean;
  onClose(): void;
  children: ReactNode;
}

/** Usa o <dialog> nativo: foco preso, Esc fecha e fundo escurecido sem bibliotecas. */
export function Modal({ title, open, onClose, children }: ModalProps) {
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  return (
    <dialog ref={ref} className="modal" onClose={onClose} aria-labelledby="modal-title">
      <header className="modal__header">
        <h2 id="modal-title">{title}</h2>
        <button type="button" className="btn btn--icon" onClick={onClose} aria-label="Fechar">
          ×
        </button>
      </header>
      {open ? children : null}
    </dialog>
  );
}
