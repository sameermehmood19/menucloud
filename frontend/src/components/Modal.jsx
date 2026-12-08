import { useEffect } from 'react';
import closeIcon from '../assets/icons/close.svg';

// Dialog with a thin gold line on top, over a blurred espresso overlay. Esc / backdrop click closes.
export default function Modal({ open, onClose, children }) {
  useEffect(() => {
    if (!open) return undefined;
    const onKey = (e) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;
  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-espresso/60 backdrop-blur-sm" onClick={onClose} />
      <div
        role="dialog"
        aria-modal="true"
        className="relative w-full max-w-[560px] overflow-hidden rounded-card border border-hairline bg-ivory px-9 py-[34px] shadow-warm"
      >
        <div className="absolute -left-px -top-px h-[2px] w-[calc(100%+2px)] bg-gold" />
        {children}
      </div>
    </div>
  );
}

export function ModalClose({ onClick }) {
  return (
    <button onClick={onClick} aria-label="Close" className="flex h-[33px] w-[33px] items-center justify-center rounded-card bg-linen hover:bg-hairline">
      <img src={closeIcon} alt="" className="h-[17px] w-[17px]" />
    </button>
  );
}
