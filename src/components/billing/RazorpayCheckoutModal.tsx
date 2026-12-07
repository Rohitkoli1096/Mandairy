import React, { useState } from 'react';
import {
  CheckCircle2,
  CreditCard,
  Lock,
  ShieldCheck,
  Smartphone,
  Building2,
  X,
  ArrowRight,
  AlertCircle,
} from 'lucide-react';
import { api } from '../../lib/api.ts';
import { openRazorpayGatewayModal } from '../../utils/razorpayCheckout.ts';
import { MandairyLogo } from '../common/MandairyLogoLoader.tsx';

export interface CheckoutSessionOrder {
  orderId: string;
  amount: number; // in paise
  priceInRupees: number;
  currency: string;
  key: string;
  liveMode: boolean;
  type: 'CREDIT_PACK' | 'TEMPLATE_UNLOCK';
  packageId: string;
  title: string;
  subtitle: string;
  creditsAdded?: number;
  benefits: string[];
  sandboxVerification?: {
    paymentId: string;
    signature: string;
  };
}

interface RazorpayCheckoutModalProps {
  order: CheckoutSessionOrder | null;
  mandalName?: string;
  userName?: string;
  userEmail?: string;
  userContact?: string;
  onClose: () => void;
  onSuccess: (verifyRes: any) => Promise<void> | void;
}

type TestMethod = 'UPI' | 'CARD' | 'NETBANKING';

export const RazorpayCheckoutModal: React.FC<RazorpayCheckoutModalProps> = ({
  order,
  mandalName,
  userName,
  userEmail,
  userContact,
  onClose,
  onSuccess,
}) => {
  const [selectedMethod, setSelectedMethod] = useState<TestMethod>('UPI');
  const [isPaying, setIsPaying] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  if (!order) return null;

  const handleConfirmPayment = async () => {
    setIsPaying(true);
    setErrorMsg(null);
    try {
      let verifyPayload: {
        razorpayOrderId: string;
        razorpayPaymentId: string;
        razorpaySignature: string;
      };

      if (order.liveMode) {
        verifyPayload = await openRazorpayGatewayModal({
          key: order.key,
          amount: order.amount,
          currency: order.currency || 'INR',
          orderId: order.orderId,
          mandalName: mandalName || 'Mandairy',
          description: `${order.title} — ${order.subtitle}`,
          prefill: {
            name: userName,
            email: userEmail,
            contact: userContact,
          },
          notes: {
            packageId: order.packageId,
            type: order.type,
          },
        });
      } else if (order.sandboxVerification?.paymentId && order.sandboxVerification?.signature) {
        verifyPayload = {
          razorpayOrderId: order.orderId,
          razorpayPaymentId: order.sandboxVerification.paymentId,
          razorpaySignature: order.sandboxVerification.signature,
        };
      } else {
        throw new Error('Checkout verification token missing for this order.');
      }

      const verifyRes = await api.verifyPayment(verifyPayload);
      await onSuccess(verifyRes);
    } catch (err: any) {
      setErrorMsg(err?.message || 'Payment verification failed. No amount was charged.');
    } finally {
      setIsPaying(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-[#0D0E10]/65 p-0 sm:p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="razorpay-checkout-title"
    >
      <div className="w-full max-w-lg rounded-t-3xl sm:rounded-3xl border border-slate-200 bg-white shadow-2xl overflow-hidden max-h-[92vh] flex flex-col">
        {/* Top brand bar */}
        <div className="h-1.5 w-full bg-gradient-to-r from-[#1E3A8A] via-[#0D9488] to-[#F59E0B] shrink-0" />

        {/* Header */}
        <div className="flex items-center justify-between gap-3 border-b border-slate-200 px-5 py-4 bg-[#F8FAFC] shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <MandairyLogo className="h-9 w-9 shrink-0" />
            <div className="min-w-0">
              <div className="flex items-center gap-2 text-[10px] font-bold uppercase tracking-wider text-slate-500">
                <span>Razorpay Subscription Checkout</span>
                <span aria-hidden="true">·</span>
                <span className={order.liveMode ? 'text-[#10B981]' : 'text-amber-700'}>
                  {order.liveMode ? 'Live Gateway' : 'Test Mode'}
                </span>
              </div>
              <h3
                id="razorpay-checkout-title"
                className="font-heading text-base font-extrabold text-[#0D0E10] truncate"
              >
                {order.title}
              </h3>
            </div>
          </div>

          <button
            type="button"
            disabled={isPaying}
            onClick={onClose}
            aria-label="Close checkout"
            className="rounded-full p-2 text-slate-400 hover:bg-slate-200 hover:text-[#0D0E10] cursor-pointer disabled:opacity-40"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="overflow-y-auto p-5 space-y-4">
          {/* Amount & Order Summary Strip */}
          <div className="flex items-center justify-between gap-4 rounded-2xl border border-slate-200 bg-[#0D0E10] px-4 py-3.5 text-white">
            <div className="min-w-0">
              <p className="text-[11px] text-slate-400 truncate">
                {mandalName || 'Mandal Workspace'} · Order {order.orderId}
              </p>
              <p className="text-xs font-bold text-white mt-0.5 truncate">{order.subtitle}</p>
            </div>
            <div className="text-right shrink-0">
              <p className="font-heading text-2xl font-extrabold text-[#D2F801] tabular-nums">
                ₹{order.priceInRupees.toLocaleString('en-IN')}
              </p>
              <p className="text-[10px] text-slate-400">One-time · Zero renewal</p>
            </div>
          </div>

          {/* Features & Quotas Immediately Assigned */}
          <div className="rounded-2xl border border-slate-200 bg-[#F8FAFC] p-4">
            <p className="text-[11px] font-bold uppercase tracking-wider text-[#10B981] mb-2.5">
              Assigned Automatically After Verification
            </p>
            <ul className="space-y-2 text-xs text-slate-700">
              {order.benefits.map((item) => (
                <li key={item} className="flex items-start gap-2">
                  <CheckCircle2 className="h-4 w-4 text-[#10B981] shrink-0 mt-0.5" />
                  <span className="font-medium leading-snug">{item}</span>
                </li>
              ))}
            </ul>
          </div>

          {/* Mode Details & Payment Method Preview (Test mode vs Live Razorpay) */}
          {order.liveMode ? (
            <div className="rounded-2xl border border-emerald-200 bg-emerald-50 px-3.5 py-3 text-xs text-emerald-900 flex items-start gap-2.5">
              <ShieldCheck className="h-4 w-4 text-[#10B981] shrink-0 mt-0.5" />
              <div>
                <p className="font-bold">Live Razorpay Gateway Connected</p>
                <p className="text-[11px] text-emerald-800 mt-0.5 leading-relaxed">
                  Clicking Pay opens the official Razorpay popup for UPI (GPay, PhonePe, Paytm), Cards, or NetBanking. Your plan and features assign automatically after HMAC signature verification.
                </p>
              </div>
            </div>
          ) : (
            <div className="space-y-3">
              <div className="rounded-2xl border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-[11px] text-amber-950">
                <span className="font-bold">Sandbox Verification Mode:</span> Set{' '}
                <code className="font-mono font-bold">RAZORPAY_KEY_ID</code> and{' '}
                <code className="font-mono font-bold">RAZORPAY_KEY_SECRET</code> in server environment for live Razorpay settlement. In test mode, signature verification activates your subscription immediately.
              </div>

              <div>
                <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-2">
                  Select Test Payment Instrument
                </p>
                <div className="grid grid-cols-3 gap-2">
                  {[
                    { id: 'UPI' as const, label: 'UPI / QR', Icon: Smartphone },
                    { id: 'CARD' as const, label: 'Card', Icon: CreditCard },
                    { id: 'NETBANKING' as const, label: 'NetBanking', Icon: Building2 },
                  ].map(({ id, label, Icon }) => {
                    const active = selectedMethod === id;
                    return (
                      <button
                        key={id}
                        type="button"
                        onClick={() => setSelectedMethod(id)}
                        className={`flex min-h-[42px] items-center justify-center gap-1.5 rounded-xl border py-2.5 px-2 text-xs font-bold transition-colors cursor-pointer ${
                          active
                            ? 'border-[#0D0E10] bg-[#0D0E10] text-[#D2F801]'
                            : 'border-slate-200 bg-white text-slate-600 hover:border-slate-300'
                        }`}
                      >
                        <Icon className="h-3.5 w-3.5 shrink-0" />
                        <span>{label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {errorMsg && (
            <div className="flex items-start gap-2 rounded-2xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-semibold text-red-800">
              <AlertCircle className="h-4 w-4 text-red-600 shrink-0 mt-0.5" />
              <span>{errorMsg}</span>
            </div>
          )}
        </div>

        {/* Footer Action */}
        <div className="border-t border-slate-200 bg-white px-5 py-4 flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-1.5 text-[11px] text-slate-500">
            <Lock className="h-3.5 w-3.5 text-[#10B981]" />
            <span>HMAC-SHA256 Verified</span>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={isPaying}
              onClick={onClose}
              className="min-h-[40px] rounded-lg border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50 cursor-pointer disabled:opacity-40"
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={isPaying}
              onClick={handleConfirmPayment}
              className="inline-flex min-h-[40px] items-center gap-2 rounded-lg bg-[#D2F801] border border-[#BFE200] px-5 py-2 text-xs font-extrabold text-[#0D0E10] hover:bg-[#C3E800] transition-colors cursor-pointer disabled:opacity-60 whitespace-nowrap"
            >
              <span>
                {isPaying
                  ? 'Verifying Payment...'
                  : order.liveMode
                  ? `Pay ₹${order.priceInRupees} via Razorpay`
                  : `Verify & Activate ₹${order.priceInRupees}`}
              </span>
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
