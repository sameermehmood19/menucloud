import Button from './Button';
import Modal, { ModalClose } from './Modal';

// "Are you sure?" dialog for destructive actions.
export default function ConfirmModal({ open, title, message, confirmLabel = 'Delete', busy, onConfirm, onClose }) {
  return (
    <Modal open={open} onClose={onClose}>
      <div className="flex flex-col gap-[21px]">
        <div className="flex items-start justify-between">
          <div className="flex flex-col gap-[5px]">
            <p className="eyebrow text-wine">CONFIRM</p>
            <h2 className="text-h2">{title}</h2>
          </div>
          <ModalClose onClick={onClose} />
        </div>
        <p className="text-body text-charcoal">{message}</p>
        <div className="h-px bg-hairline" />
        <div className="flex items-center justify-end gap-[21px]">
          <button type="button" onClick={onClose} className="text-control font-medium text-forest hover:underline">Cancel</button>
          <button
            type="button"
            disabled={busy}
            onClick={onConfirm}
            className="inline-flex h-[42px] w-[160px] items-center justify-center rounded-pill bg-wine text-control font-medium text-ivory hover:bg-[#832424] disabled:opacity-50"
          >
            {busy ? 'Deleting…' : confirmLabel}
          </button>
        </div>
      </div>
    </Modal>
  );
}
