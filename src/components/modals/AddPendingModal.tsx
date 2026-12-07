import React, { useState } from 'react';
import { X, Clock, Check, User, Phone } from 'lucide-react';
import { IUtsav, IPendingVargani } from '../../types.ts';
import { api } from '../../lib/api.ts';

interface AddPendingModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: (item: IPendingVargani) => void;
  utsavs: IUtsav[];
  activeUtsav: IUtsav | null;
}

export const AddPendingModal: React.FC<AddPendingModalProps> = ({
  isOpen,
  onClose,
  onSuccess,
  utsavs,
  activeUtsav,
}) => {
  const [selectedUtsavId] = useState<string>(activeUtsav?.id || (utsavs[0]?.id || ''));
  const [personName, setPersonName] = useState('');
  const [mobile, setMobile] = useState('');
  const [expectedAmount, setExpectedAmount] = useState('1001');
  const [dueDate, setDueDate] = useState('');
  const [notes, setNotes] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const numAmount = Number(expectedAmount);
    if (!numAmount || numAmount <= 0) {
      setError('Please enter a valid expected donation amount.');
      return;
    }

    if (!personName.trim()) {
      setError('Please enter person / sponsor name.');
      return;
    }

    setIsSubmitting(true);
    try {
      const res = await api.createPendingVargani({
        utsavId: selectedUtsavId || (utsavs[0]?.id || 'utsav-default'),
        personName: personName.trim(),
        mobile: mobile.trim(),
        expectedAmount: numAmount,
        dueDate: dueDate || undefined,
        notes: notes.trim() || undefined,
      });

      setPersonName('');
      setMobile('');
      setExpectedAmount('1001');
      setDueDate('');
      setNotes('');

      onSuccess(res.pendingVargani);
      onClose();
    } catch (err: any) {
      setError(err.message || 'Failed to record pending pledge.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#0D0E10]/60 p-4 backdrop-blur-xs">
      <div className="relative w-full max-w-md rounded-2xl border border-slate-200 bg-white shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-800 bg-[#0D0E10] px-6 py-4 text-white">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#D2F801] text-[#0D0E10]">
              <Clock className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-base font-extrabold font-heading leading-tight">
                Record Pending Pledge / बाकी वर्गणी
              </h2>
              <p className="text-xs text-slate-400">Track promised donations before festival</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-white/10 hover:text-white cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {error && (
            <div className="rounded-xl border border-red-200 bg-red-50 p-3 text-xs font-semibold text-red-700">
              {error}
            </div>
          )}

          <div>
            <label className="block text-[11px] font-bold text-slate-500 uppercase tracking-wider mb-1">
              Person / Sponsor Name <span className="text-red-500">*</span>
            </label>
            <div className="relative">
              <User className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
              <input
                type="text"
                required
                value={personName}
                onChange={(e) => setPersonName(e.target.value)}
                placeholder="e.g. Anand Builders / Amit Deshmukh"
                className="w-full rounded-lg border border-slate-200 bg-white pl-9 pr-3 py-2 text-xs font-medium text-[#0D0E10] focus:border-[#0D0E10] focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="block text-[11px] font-bold text-slate-500 uppercase tracking-wider mb-1">
              Contact Mobile
            </label>
            <div className="relative">
              <Phone className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
              <input
                type="tel"
                value={mobile}
                onChange={(e) => setMobile(e.target.value)}
                placeholder="98XXXXXXXX"
                className="w-full rounded-lg border border-slate-200 bg-white pl-9 pr-3 py-2 text-xs font-mono text-[#0D0E10] focus:border-[#0D0E10] focus:outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-[11px] font-bold text-slate-500 uppercase tracking-wider mb-1">
                Expected Amount (₹) <span className="text-red-500">*</span>
              </label>
              <input
                type="number"
                min="1"
                required
                value={expectedAmount}
                onChange={(e) => setExpectedAmount(e.target.value)}
                className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm font-extrabold font-heading tabular-nums text-[#0D0E10] focus:border-[#0D0E10] focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-[11px] font-bold text-slate-500 uppercase tracking-wider mb-1">
                Expected Collection Date
              </label>
              <input
                type="date"
                value={dueDate}
                onChange={(e) => setDueDate(e.target.value)}
                className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-[#0D0E10] focus:border-[#0D0E10] focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="block text-[11px] font-bold text-slate-500 uppercase tracking-wider mb-1">
              Notes / Sponsorship detail
            </label>
            <input
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="e.g. Promised for Aarti on 3rd Day"
              className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-[#0D0E10] focus:border-[#0D0E10] focus:outline-none"
            />
          </div>

          <div className="pt-2 flex items-center justify-between">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="flex items-center gap-2 rounded-lg bg-[#D2F801] border border-[#BFE200] px-5 py-2 text-xs font-bold text-[#0D0E10] hover:bg-[#C3E800] disabled:opacity-50 cursor-pointer transition-colors"
            >
              <Check className="h-4 w-4" />
              <span>{isSubmitting ? 'Saving...' : 'Save Pledge'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
