import React, { useState } from 'react';
import { X, MinusCircle, Check } from 'lucide-react';
import { PaymentMode, IUtsav, ITransaction } from '../../types.ts';
import { api } from '../../lib/api.ts';

interface AddExpenseModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: (tx: ITransaction) => void;
  utsavs: IUtsav[];
  activeUtsav: IUtsav | null;
}

const EXPENSE_HEADS = [
  'Decoration (मंडप व सजावट)',
  'Sound & Audio (ध्वनीक्षेपक / DJ)',
  'Lighting & Electricity (विद्युत रोषणाई)',
  'Food & Mahaprasad (महाप्रसाद व भोजन)',
  'Transport & Logistics (वाहतूक)',
  'Printing & Banners (पावती पुस्तक व फ्लेक्स)',
  'Prasad & Flowers (प्रसाद, हार व फुले)',
  'Government & Police Permission (परवानग्या)',
  'Cleaning & Sanitation (स्वच्छता)',
  'Security & Bouncers (सुरक्षा व्यवस्था)',
  'Aarti Samagri & Puja (पूजा साहित्य)',
  'Miscellaneous / इतर खर्च',
];

export const AddExpenseModal: React.FC<AddExpenseModalProps> = ({
  isOpen,
  onClose,
  onSuccess,
  utsavs,
  activeUtsav,
}) => {
  const [selectedUtsavId, setSelectedUtsavId] = useState<string>(activeUtsav?.id || (utsavs[0]?.id || ''));
  const [head, setHead] = useState(EXPENSE_HEADS[0]);
  const [amount, setAmount] = useState<string>('');
  const [vendorName, setVendorName] = useState('');
  const [paymentMode, setPaymentMode] = useState<PaymentMode>(PaymentMode.CASH);
  const [date, setDate] = useState(new Date().toISOString().split('T')[0]);
  const [notes, setNotes] = useState('');
  const [attachmentUrl, setAttachmentUrl] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const numAmount = Number(amount);
    if (!numAmount || numAmount <= 0) {
      setError('Please enter a valid expense amount.');
      return;
    }

    setIsSubmitting(true);
    try {
      const res = await api.createExpense({
        utsavId: selectedUtsavId || (utsavs[0]?.id || 'utsav-default'),
        head,
        amount: numAmount,
        vendorName: vendorName.trim() || undefined,
        paymentMode,
        date: new Date(date).toISOString(),
        notes: notes.trim() || undefined,
        attachmentUrl: attachmentUrl.trim() || undefined,
      });

      setAmount('');
      setVendorName('');
      setNotes('');
      setAttachmentUrl('');

      onSuccess(res.transaction);
      onClose();
    } catch (err: any) {
      setError(err.message || 'Failed to record expense.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#0D0E10]/60 p-4 backdrop-blur-xs">
      <div className="relative w-full max-w-lg rounded-2xl border border-slate-200 bg-white shadow-2xl overflow-hidden max-h-[90vh] flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-800 bg-[#0D0E10] px-6 py-4 text-white">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-red-500/20 text-red-400">
              <MinusCircle className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-base font-extrabold font-heading leading-tight">Add Expense / खर्च नोंदवा</h2>
              <p className="text-xs text-slate-400">Record mandal vendor payment or operational expense</p>
            </div>
          </div>
          <button
            id="btn-close-expense-modal"
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-white/10 hover:text-white cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Scrollable Form Body */}
        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-6 space-y-4">
          {error && (
            <div className="rounded-xl border border-red-200 bg-red-50 p-3 text-xs font-semibold text-red-700">
              {error}
            </div>
          )}

          <div>
            <label className="block text-[11px] font-bold text-slate-500 uppercase tracking-wider mb-1">
              Festival / उत्सव
            </label>
            <select
              value={selectedUtsavId}
              onChange={(e) => setSelectedUtsavId(e.target.value)}
              className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-[#0D0E10] focus:border-[#0D0E10] focus:outline-none"
            >
              {utsavs.map((u) => (
                <option key={u.id} value={u.id}>
                  {u.name} ({u.status})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-[11px] font-bold text-slate-500 uppercase tracking-wider mb-1">
              Expense Category / खर्चाचा प्रकार <span className="text-red-500">*</span>
            </label>
            <select
              value={head}
              onChange={(e) => setHead(e.target.value)}
              className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-[#0D0E10] focus:border-[#0D0E10] focus:outline-none"
            >
              {EXPENSE_HEADS.map((h) => (
                <option key={h} value={h}>
                  {h}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-[11px] font-bold text-slate-500 uppercase tracking-wider mb-1">
              Expense Amount (खर्च रक्कम ₹) <span className="text-red-500">*</span>
            </label>
            <div className="relative">
              <span className="absolute left-3.5 top-2 text-lg font-bold text-slate-400">₹</span>
              <input
                id="input-expense-amount"
                type="number"
                min="1"
                step="1"
                required
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                placeholder="2500"
                className="w-full rounded-lg border border-slate-200 bg-white pl-8 pr-4 py-2 text-base font-extrabold font-heading tabular-nums text-[#0D0E10] focus:border-[#0D0E10] focus:outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="block text-[11px] font-bold text-slate-500 uppercase tracking-wider mb-1">
                Vendor / Payee (दुकानदार / व्यक्ती)
              </label>
              <input
                id="input-expense-vendor"
                type="text"
                value={vendorName}
                onChange={(e) => setVendorName(e.target.value)}
                placeholder="e.g. Omkar Sound System"
                className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-[#0D0E10] focus:border-[#0D0E10] focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-[11px] font-bold text-slate-500 uppercase tracking-wider mb-1">
                Payment Mode (देयक प्रकार)
              </label>
              <select
                value={paymentMode}
                onChange={(e) => setPaymentMode(e.target.value as PaymentMode)}
                className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-[#0D0E10] focus:border-[#0D0E10] focus:outline-none"
              >
                <option value={PaymentMode.CASH}>Cash (रोख)</option>
                <option value={PaymentMode.UPI}>UPI / Online (गुगल पे, फोनपे)</option>
                <option value={PaymentMode.BANK_TRANSFER}>Bank Transfer</option>
                <option value={PaymentMode.CHEQUE}>Cheque</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="block text-[11px] font-bold text-slate-500 uppercase tracking-wider mb-1">
                Date / दिनांक
              </label>
              <input
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-[#0D0E10] focus:border-[#0D0E10] focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-[11px] font-bold text-slate-500 uppercase tracking-wider mb-1">
                Bill / Invoice Link (पावती बिल)
              </label>
              <input
                type="url"
                value={attachmentUrl}
                onChange={(e) => setAttachmentUrl(e.target.value)}
                placeholder="https://... bill image"
                className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-[#0D0E10] focus:border-[#0D0E10] focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="block text-[11px] font-bold text-slate-500 uppercase tracking-wider mb-1">
              Expense Description &amp; Notes / शेरा
            </label>
            <textarea
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="e.g. Sound equipment rental for 5 days of festival"
              className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-[#0D0E10] focus:border-[#0D0E10] focus:outline-none"
            />
          </div>
        </form>

        {/* Footer Actions */}
        <div className="border-t border-slate-200 bg-[#F8FAFC] px-6 py-3.5 flex items-center justify-between">
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
          >
            Cancel
          </button>
          <button
            id="btn-submit-expense"
            type="button"
            onClick={handleSubmit}
            disabled={isSubmitting}
            className="flex items-center gap-2 rounded-lg bg-[#0D0E10] px-5 py-2 text-xs font-bold text-white hover:bg-black disabled:opacity-50 cursor-pointer transition-colors"
          >
            <Check className="h-4 w-4" />
            <span>{isSubmitting ? 'Recording...' : 'Save Expense'}</span>
          </button>
        </div>
      </div>
    </div>
  );
};
