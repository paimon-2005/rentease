import { useEffect, useState } from 'react';
import { AlertCircle, Banknote, QrCode } from 'lucide-react';
import api, { getErrorMessage } from '../../lib/api.js';
import { useToast } from '../../context/ToastContext.jsx';
import { formatINR } from '../../lib/format.js';
import Modal from '../Modal.jsx';
import { InlineLoader } from '../StateBlocks.jsx';

export default function RefundModal({ open, onClose, payment, onDone }) {
  const { toast } = useToast();
  const [method, setMethod] = useState('upi');
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!open || !payment) return;
    setMethod(payment.method === 'cash' ? 'cash' : 'upi');
    setNote('');
    setError('');
  }, [open, payment]);

  const handleSubmit = async () => {
    if (!payment) return;
    setBusy(true);
    setError('');
    try {
      await api.patch(`/admin/payments/${payment._id}/refund`, { method, note: note.trim() });
      toast(`Deposit refund of ${formatINR(payment.amount)} recorded.`, 'success');
      onClose();
      onDone?.();
    } catch (err) {
      setError(getErrorMessage(err, 'We could not record this refund.'));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal
      open={open && Boolean(payment)}
      onClose={() => (!busy ? onClose() : null)}
      title="Record deposit refund"
      subtitle={payment?.order?.orderNumber ? `Order ${payment.order.orderNumber}` : payment?.label || ''}
      size="max-w-lg"
      zIndex="z-[130]"
      footer={
        <>
          <button type="button" onClick={onClose} disabled={busy} className="btn-ghost">Cancel</button>
          <button type="button" onClick={handleSubmit} disabled={busy} className="btn-primary">
            {busy ? <InlineLoader label="Recording..." /> : `Record refund of ${formatINR(payment?.amount || 0)}`}
          </button>
        </>
      }
    >
      {error && (
        <div role="alert" className="mb-4 flex items-start gap-2.5 rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" /> {error}
        </div>
      )}

      <div className="rounded-2xl bg-white p-4 shadow-card">
        <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-ink-soft">Deposit to refund</p>
        <p className="mt-1 font-display text-3xl font-semibold text-coral">{formatINR(payment?.amount || 0)}</p>
        <p className="mt-1 text-xs text-ink-soft">{payment?.label}</p>
      </div>

      <fieldset className="mt-4">
        <legend className="label">Refund method</legend>
        <div className="grid grid-cols-2 gap-3">
          {[
            { value: 'upi', label: 'UPI transfer', icon: QrCode },
            { value: 'cash', label: 'Cash', icon: Banknote },
          ].map((option) => (
            <label
              key={option.value}
              className={`flex cursor-pointer items-center gap-2.5 rounded-2xl border px-4 py-3 text-sm font-medium transition-all ${
                method === option.value ? 'border-coral bg-[#FFF3EC] text-coral' : 'border-[#EBDAD0] bg-white text-ink-soft hover:border-coral/40'
              }`}
            >
              <input type="radio" name="refund-method" value={option.value} checked={method === option.value} onChange={(event) => setMethod(event.target.value)} className="sr-only" />
              <option.icon className="h-4 w-4" aria-hidden="true" /> {option.label}
            </label>
          ))}
        </div>
      </fieldset>

      <div className="mt-4">
        <label htmlFor="refund-note" className="label">Note <span className="normal-case tracking-normal text-ink-light">(optional)</span></label>
        <textarea
          id="refund-note"
          rows={3}
          maxLength={400}
          value={note}
          onChange={(event) => setNote(event.target.value)}
          className="input resize-none"
          placeholder="e.g. Refunded to UPI ending 4821 after inspection"
        />
      </div>
      <p className="mt-3 text-[11px] leading-relaxed text-ink-light">
        This marks the deposit as refunded and adds a separate refund row to the payment ledger. Make sure the money has been handed over or transferred first.
      </p>
    </Modal>
  );
}
