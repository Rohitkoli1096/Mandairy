import React, { useState } from 'react';
import { X, Receipt, Phone, User, MapPin } from 'lucide-react';
import { PaymentMode, IUtsav, IReceipt } from '../../types.ts';
import { api } from '../../lib/api.ts';

interface AddIncomeModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: (receipt: IReceipt) => void;
  utsavs: IUtsav[];
  activeUtsav: IUtsav | null;
}

const INCOME_HEADS = [
  'Vargani / वर्गणी',
  'Mahaprasad Sponsor / महाप्रसाद देणगी',
  'Aarti & Puja Sponsor / आरती व पूजा',
  'Murti Sponsor / मूर्ती देणगी',
  'Flower & Decoration / सजावट देणगी',
  'General Donation / सर्वसाधारण देणगी',
  'Member Contribution / सभासद वर्गणी',
];

export const AddIncomeModal: React.FC<AddIncomeModalProps> = ({
  isOpen,
  onClose,
  onSuccess,
  utsavs,
  activeUtsav,
}) => {
  const [selectedUtsavId, setSelectedUtsavId] = useState<string>(activeUtsav?.id || (utsavs[0]?.id || ''));
  const [donorName, setDonorName] = useState('');
  const [donorMobile, setDonorMobile] = useState('');
  const [donorAddress, setDonorAddress] = useState('');
  const [amount, setAmount] = useState<string>('501');
  const [head, setHead] = useState(INCOME_HEADS[0]);
  const [paymentMode, setPaymentMode] = useState<PaymentMode>(PaymentMode.CASH);
  const [date, setDate] = useState(new Date().toISOString().split('T')[0]);
  const [notes, setNotes] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const PRESET_AMOUNTS = [101, 251, 501, 1001, 2101, 5001, 11000];

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const numAmount = Number(amount);
    if (!numAmount || numAmount <= 0) {
      setError('Please enter a valid donation amount.');
      return;
    }

    if (!donorName.trim()) {
      setError('Please enter the donor / varganidar name.');
      return;
    }

    setIsSubmitting(true);
    try {
      const res = await api.createIncome({
        utsavId: selectedUtsavId || (utsavs[0]?.id || 'utsav-default'),
        donorName: donorName.trim(),
        donorMobile: donorMobile.trim(),
        donorAddress: donorAddress.trim(),
        amount: numAmount,
        head,
        paymentMode,
        date: new Date(date).toISOString(),
        notes: notes.trim(),
      });

      setDonorName('');
      setDonorMobile('');
      setDonorAddress('');
      setAmount('501');
      setNotes('');

      onSuccess(res.receipt);
      onClose();
    } catch (err: any) {
      setError(err.message || 'Failed to record donation.');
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
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#D2F801] text-[#0D0E10]">
              <Receipt className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-base font-extrabold font-heading leading-tight">Add Income / नवीन पावती</h2>
              <p className="text-xs text-slate-400">Issue official digital donation receipt</p>
            </div>
          </div>
          <button
            id="btn-close-income-modal"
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
              <div className="flex items-center gap-2">
                <span>{error}</span>
              </div>
              {error.toLowerCase().includes('credit') && (
                <div className="mt-2 pt-2 border-t border-red-200 flex justify-between items-center text-[11px] text-red-800">
                  <span>Mandal receipt credits exhausted. Please top up your package from Billing.</span>
                </div>
              )}
            </div>
          )}

          <div>
            <label className="block text-[11px] font-bold text-slate-500 uppercase tracking-wider mb-1">
              Select Festival / उत्सव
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
              Donation Amount (रक्कम ₹) <span className="text-red-500">*</span>
            </label>
            <div className="relative">
              <span className="absolute left-3.5 top-2 text-lg font-bold text-slate-400">₹</span>
              <input
                id="input-income-amount"
                type="number"
                min="1"
                step="1"
                required
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                placeholder="501"
                className="w-full rounded-lg border border-slate-200 bg-white pl-8 pr-4 py-2 text-base font-extrabold font-heading tabular-nums text-[#0D0E10] focus:border-[#0D0E10] focus:outline-none"
              />
            </div>
            <div className="mt-2 flex flex-wrap gap-1.5">
              {PRESET_AMOUNTS.map((val) => (
                <button
                  type="button"
                  key={val}
                  onClick={() => setAmount(String(val))}
                  className={`rounded-lg px-2.5 py-1 text-xs font-bold tabular-nums transition-colors cursor-pointer ${
                    Number(amount) === val
                      ? 'bg-[#D2F801] border border-[#BFE200] text-[#0D0E10]'
                      : 'bg-slate-100 border border-slate-200 text-slate-700 hover:bg-slate-200'
                  }`}
                >
                  ₹{val.toLocaleString('en-IN')}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="block text-[11px] font-bold text-slate-500 uppercase tracking-wider mb-1">
                Donor Name / वर्गणीदाराचे नाव <span className="text-red-500">*</span>
              </label>
              <div className="relative">
                <User className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
                <input
                  id="input-income-donor-name"
                  type="text"
                  required
                  value={donorName}
                  onChange={(e) => setDonorName(e.target.value)}
                  placeholder="e.g. Ramesh Kulkarni"
                  className="w-full rounded-lg border border-slate-200 bg-white pl-9 pr-3 py-2 text-xs font-medium text-[#0D0E10] focus:border-[#0D0E10] focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label className="block text-[11px] font-bold text-slate-500 uppercase tracking-wider mb-1">
                Mobile (for WhatsApp Receipt)
              </label>
              <div className="relative">
                <Phone className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
                <input
                  id="input-income-donor-mobile"
                  type="tel"
                  value={donorMobile}
                  onChange={(e) => setDonorMobile(e.target.value)}
                  placeholder="98XXXXXXXX"
                  className="w-full rounded-lg border border-slate-200 bg-white pl-9 pr-3 py-2 text-xs font-mono text-[#0D0E10] focus:border-[#0D0E10] focus:outline-none"
                />
              </div>
            </div>
          </div>

          <div>
            <label className="block text-[11px] font-bold text-slate-500 uppercase tracking-wider mb-1">
              Address / Flat No / Area (पत्ता)
            </label>
            <div className="relative">
              <MapPin className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
              <input
                id="input-income-donor-address"
                type="text"
                value={donorAddress}
                onChange={(e) => setDonorAddress(e.target.value)}
                placeholder="e.g. Flat 302, Sai Residency, Pune"
                className="w-full rounded-lg border border-slate-200 bg-white pl-9 pr-3 py-2 text-xs font-medium text-[#0D0E10] focus:border-[#0D0E10] focus:outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="block text-[11px] font-bold text-slate-500 uppercase tracking-wider mb-1">
                Purpose / वर्गणी प्रकार
              </label>
              <select
                value={head}
                onChange={(e) => setHead(e.target.value)}
                className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-[#0D0E10] focus:border-[#0D0E10] focus:outline-none"
              >
                {INCOME_HEADS.map((h) => (
                  <option key={h} value={h}>
                    {h}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-[11px] font-bold text-slate-500 uppercase tracking-wider mb-1">
                Payment Mode / देयक प्रकार
              </label>
              <select
                value={paymentMode}
                onChange={(e) => setPaymentMode(e.target.value as PaymentMode)}
                className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-[#0D0E10] focus:border-[#0D0E10] focus:outline-none"
              >
                <option value={PaymentMode.CASH}>Cash (रोख)</option>
                <option value={PaymentMode.UPI}>UPI / QR (गुगल पे, फोनपे)</option>
                <option value={PaymentMode.BANK_TRANSFER}>Bank Transfer (NEFT/IMPS)</option>
                <option value={PaymentMode.CHEQUE}>Cheque (धनादेश)</option>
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
                Notes / शेरा
              </label>
              <input
                type="text"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Optional remarks"
                className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-[#0D0E10] focus:border-[#0D0E10] focus:outline-none"
              />
            </div>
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
            id="btn-submit-income"
            type="button"
            onClick={handleSubmit}
            disabled={isSubmitting}
            className="flex items-center gap-2 rounded-lg bg-[#D2F801] border border-[#BFE200] px-5 py-2 text-xs font-bold text-[#0D0E10] hover:bg-[#C3E800] disabled:opacity-50 cursor-pointer transition-colors"
          >
            <Receipt className="h-4 w-4" />
            <span>{isSubmitting ? 'Saving...' : 'Save & Issue Receipt'}</span>
          </button>
        </div>
      </div>
    </div>
  );
};
