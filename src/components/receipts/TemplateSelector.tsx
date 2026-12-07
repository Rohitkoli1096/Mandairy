import React, { useState, useEffect } from 'react';
import {
  Check,
  Lock,
  Palette,
  CreditCard,
  QrCode,
  ShieldCheck,
  CheckCircle2,
  AlertCircle,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext.tsx';
import { api } from '../../lib/api.ts';
import { ITemplatePackage, ReceiptTemplateType } from '../../types.ts';
import { MandairyLogo, MandairyLogoLoader } from '../common/MandairyLogoLoader.tsx';
import { RazorpayCheckoutModal, CheckoutSessionOrder } from '../billing/RazorpayCheckoutModal.tsx';

interface TemplateSelectorProps {
  onOpenBilling?: () => void;
}

export const TemplateSelector: React.FC<TemplateSelectorProps> = ({ onOpenBilling }) => {
  const { user, mandal, refreshMandal } = useAuth();
  const [templatePackages, setTemplatePackages] = useState<ITemplatePackage[]>([]);
  const [activeTemplate, setActiveTemplate] = useState<ReceiptTemplateType>(
    mandal?.billing?.activeTemplate || 'classic'
  );
  const [unlockedTemplates, setUnlockedTemplates] = useState<ReceiptTemplateType[]>(
    mandal?.billing?.unlockedTemplates || ['classic']
  );
  const [selectedPreview, setSelectedPreview] = useState<ReceiptTemplateType>(activeTemplate);
  const [isLoading, setIsLoading] = useState(true);
  const [isProcessing, setIsProcessing] = useState(false);
  const [checkoutOrder, setCheckoutOrder] = useState<CheckoutSessionOrder | null>(null);
  const [feedbackMsg, setFeedbackMsg] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  useEffect(() => {
    setIsLoading(true);
    api
      .getBilling()
      .then((res) => {
        if (res.templatePackages) setTemplatePackages(res.templatePackages);
        if (res.billing) {
          setActiveTemplate(res.billing.activeTemplate || 'classic');
          setUnlockedTemplates(res.billing.unlockedTemplates || ['classic']);
          setSelectedPreview(res.billing.activeTemplate || 'classic');
        }
      })
      .catch((err) => console.error('Failed to load templates:', err))
      .finally(() => setIsLoading(false));
  }, []);

  const handleActivateTemplate = async (templateId: ReceiptTemplateType) => {
    setIsProcessing(true);
    setFeedbackMsg(null);
    try {
      await api.switchReceiptTemplate(templateId);
      setActiveTemplate(templateId);
      await refreshMandal();
      setFeedbackMsg({
        type: 'success',
        text: `Active receipt template changed to ${templateId.toUpperCase()}. All newly printed or shared receipts will reflect this design immediately!`,
      });
    } catch (err: any) {
      setFeedbackMsg({ type: 'error', text: err.message || 'Failed to switch template' });
    } finally {
      setIsProcessing(false);
    }
  };

  const handleBuyTemplate = async (template: ITemplatePackage) => {
    setIsProcessing(true);
    setFeedbackMsg(null);
    try {
      const res = await api.createBillingOrder('TEMPLATE_UNLOCK', template.id);

      if (res.freeUnlocked) {
        setUnlockedTemplates((prev) => (prev.includes(template.id) ? prev : [...prev, template.id]));
        setActiveTemplate(template.id);
        await refreshMandal();
        setFeedbackMsg({
          type: 'success',
          text: `${template.name} is now active for ${mandal?.name || 'your Mandal'}.`,
        });
        return;
      }

      setCheckoutOrder({
        orderId: res.orderId,
        amount: res.amount,
        priceInRupees: template.priceInRupees,
        currency: res.currency || 'INR',
        key: res.key,
        liveMode: Boolean(res.liveMode),
        type: 'TEMPLATE_UNLOCK',
        packageId: template.id,
        title: `Unlock ${template.name}`,
        subtitle: 'Lifetime Receipt Design Unlock for Entire Committee',
        benefits:
          template.features && template.features.length > 0
            ? template.features
            : [
                `${template.name} enabled permanently for all collectors`,
                'Applies to PDF print, PNG downloads, and WhatsApp shares',
              ],
        sandboxVerification: res.sandboxVerification,
      });
    } catch (err: any) {
      setFeedbackMsg({ type: 'error', text: err.message || 'Could not start template checkout' });
    } finally {
      setIsProcessing(false);
    }
  };

  const handleTemplateCheckoutVerified = async () => {
    if (!checkoutOrder) return;
    const tplId = checkoutOrder.packageId as ReceiptTemplateType;
    const tplTitle = checkoutOrder.title;
    setCheckoutOrder(null);
    setUnlockedTemplates((prev) => (prev.includes(tplId) ? prev : [...prev, tplId]));
    setActiveTemplate(tplId);
    await refreshMandal();
    setFeedbackMsg({
      type: 'success',
      text: `${tplTitle} verified via Razorpay and set as active for ${mandal?.name || 'your Mandal'}!`,
    });
  };

  const dummyReceipt = {
    mandalName: mandal?.name || 'Navdurga Ganesh Mandal Trust, Pune',
    regNo: mandal?.registrationNumber || 'MAH/PUN/1998/542',
    address: `${mandal?.address || 'Near Ram Mandir'}, ${mandal?.city || 'Pune'} - ${mandal?.pincode || '411005'}`,
    receiptNumber: 'MD-2026-0184',
    date: '15 September 2026',
    donorName: 'Shri. Rajeshwar V. Deshmukh',
    mobile: '+91 98220 99887',
    amount: 5001,
    amountInWords: 'Five Thousand One Rupees Only (पाच हजार एक रुपये फक्त)',
    purpose: 'Ganeshotsav 2026 / Mahaprasad & Daily Aarti Seva',
    paymentMode: 'UPI (GPay / PhonePe)',
    txRef: 'UPI/2026/8899210045',
    collector: 'Ramesh Kulkarni (Treasurer)',
    footer: mandal?.receiptFooter || '॥ गणपती बाप्पा मोरया, पुढच्या वर्षी लवकर या ॥',
    verificationCode: 'VER-GANESH-2026-X89',
  };

  if (isLoading) {
    return (
      <div className="rounded-xl border border-slate-200 bg-white p-12">
        <MandairyLogoLoader
          size="lg"
          label="Loading Receipt Templates..."
          sublabel="Checking unlocked designs for your Mandal"
        />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {isProcessing && (
        <MandairyLogoLoader
          overlay
          size="md"
          label="Updating Receipt Template..."
          sublabel="Applying design selection across Mandal vouchers"
        />
      )}

      {/* Header Banner */}
      <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-xs">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#0D0E10] text-[#D2F801]">
              <Palette className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-xl font-extrabold text-[#0D0E10] font-heading tracking-tight">
                Official Receipt Templates (पावती डिझाईन दालन)
              </h2>
              <p className="mt-0.5 text-xs text-slate-500">
                Select your Mandal&apos;s official receipt voucher design. Switch freely between unlocked layouts at any time.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <span className="text-xs font-semibold text-slate-500">Active Design:</span>
            <span className="rounded-lg bg-[#0D0E10] px-3.5 py-1 text-xs font-bold text-[#D2F801] uppercase tracking-wider">
              {activeTemplate}
            </span>
          </div>
        </div>

        {feedbackMsg && (
          <div
            className={`mt-4 rounded-2xl p-3 text-xs font-semibold flex items-center gap-2 border ${
              feedbackMsg.type === 'success'
                ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                : 'bg-red-50 border-red-200 text-red-800'
            }`}
          >
            {feedbackMsg.type === 'success' ? (
              <CheckCircle2 className="h-4 w-4 shrink-0 text-[#10B981]" />
            ) : (
              <AlertCircle className="h-4 w-4 shrink-0 text-red-600" />
            )}
            <span>{feedbackMsg.text}</span>
          </div>
        )}

        <div className="mt-4 grid grid-cols-1 sm:grid-cols-3 gap-2.5 border-t border-slate-100 pt-4 text-[11px]">
          <div className="rounded-xl border border-slate-200 bg-[#F8FAFC] px-3.5 py-2.5">
            <span className="font-bold text-[#0D0E10]">Free &amp; Starter:</span>{' '}
            <span className="text-slate-500">Classic Edition (₹0) + optional single-template unlock</span>
          </div>
          <div className="rounded-xl border border-slate-200 bg-[#F8FAFC] px-3.5 py-2.5 flex items-center justify-between gap-2">
            <span>
              <strong className="text-[#0D0E10]">Growth (₹199):</strong>{' '}
              <span className="text-slate-500">Unlocks Celebration automatically</span>
            </span>
            {onOpenBilling && !unlockedTemplates.includes('celebration') && (
              <button
                type="button"
                onClick={onOpenBilling}
                className="font-bold text-[#10B981] hover:underline shrink-0 cursor-pointer"
              >
                Plans →
              </button>
            )}
          </div>
          <div className="rounded-xl border border-slate-200 bg-[#F8FAFC] px-3.5 py-2.5 flex items-center justify-between gap-2">
            <span>
              <strong className="text-[#0D0E10]">Pro &amp; Enterprise:</strong>{' '}
              <span className="text-slate-500">Unlocks Celebration &amp; Pro Signature</span>
            </span>
            {onOpenBilling && !unlockedTemplates.includes('signature') && (
              <button
                type="button"
                onClick={onOpenBilling}
                className="font-bold text-[#10B981] hover:underline shrink-0 cursor-pointer"
              >
                Upgrade →
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Grid: 3 Selectable Template Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* Template 1: Classic Basic Free */}
        <div
          className={`rounded-2xl border bg-white p-6 transition-all flex flex-col justify-between ${
            selectedPreview === 'classic'
              ? 'border-[#0D0E10] ring-2 ring-[#0D0E10]/10'
              : 'border-slate-200 hover:border-slate-300'
          }`}
        >
          <div>
            <div className="flex items-center justify-between mb-3">
              <span className="rounded-md bg-slate-100 border border-slate-200 px-2.5 py-0.5 text-[10px] font-bold text-slate-700 uppercase">
                Free Forever
              </span>
              {activeTemplate === 'classic' ? (
                <span className="flex items-center gap-1 rounded-md bg-emerald-50 border border-emerald-200 px-2 py-0.5 text-[10px] font-bold text-emerald-700">
                  <Check className="h-3 w-3" /> Active Now
                </span>
              ) : (
                <span className="text-[10px] font-bold text-slate-400">Unlocked</span>
              )}
            </div>

            <h3 className="text-base font-extrabold text-[#0D0E10] font-heading">Classic Edition</h3>
            <p className="text-xs text-slate-500 mt-1">
              Clean, professional white layout with standard Mandal information and official twin borders.
            </p>

            <div className="my-4 text-2xl font-extrabold text-[#0D0E10] font-heading tabular-nums">
              ₹0 <span className="text-xs font-medium text-slate-500">/ Included</span>
            </div>

            <ul className="space-y-2 text-xs text-slate-600 mb-6 border-t border-slate-100 pt-3">
              <li className="flex items-center gap-2">
                <Check className="h-3.5 w-3.5 text-[#10B981] shrink-0" /> Clean professional white layout
              </li>
              <li className="flex items-center gap-2">
                <Check className="h-3.5 w-3.5 text-[#10B981] shrink-0" /> English &amp; Marathi bilingual amount words
              </li>
              <li className="flex items-center gap-2">
                <Check className="h-3.5 w-3.5 text-[#10B981] shrink-0" /> Instant PDF download &amp; Print
              </li>
              <li className="flex items-center gap-2">
                <Check className="h-3.5 w-3.5 text-[#10B981] shrink-0" /> WhatsApp 1-click sharing
              </li>
            </ul>
          </div>

          <div className="space-y-2">
            <button
              type="button"
              onClick={() => setSelectedPreview('classic')}
              className="w-full rounded-lg border border-slate-200 bg-slate-50 py-2 text-xs font-bold text-[#0D0E10] hover:bg-slate-100 cursor-pointer transition-colors"
            >
              Preview On Screen
            </button>
            {activeTemplate !== 'classic' && (
              <button
                type="button"
                disabled={isProcessing}
                onClick={() => handleActivateTemplate('classic')}
                className="w-full rounded-lg bg-[#0D0E10] py-2 text-xs font-bold text-white hover:bg-black cursor-pointer transition-colors"
              >
                Set As Active Design
              </button>
            )}
          </div>
        </div>

        {/* Template 2: Premium Celebration ₹99 */}
        <div
          className={`rounded-2xl border bg-white p-6 transition-all flex flex-col justify-between ${
            selectedPreview === 'celebration'
              ? 'border-[#10B981] ring-2 ring-[#10B981]/15'
              : 'border-slate-200 hover:border-slate-300'
          }`}
        >
          <div>
            <div className="flex items-center justify-between mb-3">
              <span className="rounded-md bg-orange-50 border border-orange-200 px-2.5 py-0.5 text-[10px] font-bold text-orange-800 uppercase">
                Festive Saffron
              </span>
              {activeTemplate === 'celebration' ? (
                <span className="flex items-center gap-1 rounded-md bg-emerald-50 border border-emerald-200 px-2 py-0.5 text-[10px] font-bold text-emerald-700">
                  <Check className="h-3 w-3" /> Active Now
                </span>
              ) : unlockedTemplates.includes('celebration') ? (
                <span className="text-[10px] font-bold text-[#10B981]">Unlocked Lifetime</span>
              ) : (
                <span className="flex items-center gap-1 text-[10px] font-bold text-slate-400">
                  <Lock className="h-3 w-3" /> One-Time ₹99
                </span>
              )}
            </div>

            <h3 className="text-base font-extrabold text-[#0D0E10] font-heading">Premium Celebration</h3>
            <p className="text-xs text-slate-500 mt-1">
              Festive saffron-orange &amp; gold Ganeshotsav theme with cultural border motifs and donor blessing seal.
            </p>

            <div className="my-4 text-2xl font-extrabold text-[#0D0E10] font-heading tabular-nums">
              ₹99 <span className="text-xs font-medium text-slate-500">/ One-time per Mandal</span>
            </div>

            <ul className="space-y-2 text-xs text-slate-600 mb-6 border-t border-slate-100 pt-3">
              <li className="flex items-center gap-2">
                <Check className="h-3.5 w-3.5 text-[#10B981] shrink-0" /> Saffron-orange &amp; gold cultural motifs
              </li>
              <li className="flex items-center gap-2">
                <Check className="h-3.5 w-3.5 text-[#10B981] shrink-0" /> Traditional decorative border framing
              </li>
              <li className="flex items-center gap-2">
                <Check className="h-3.5 w-3.5 text-[#10B981] shrink-0" /> Enhanced donor prestige &amp; blessing seal
              </li>
              <li className="flex items-center gap-2">
                <Check className="h-3.5 w-3.5 text-[#10B981] shrink-0" /> Full bilingual Marathi &amp; English formatting
              </li>
            </ul>
          </div>

          <div className="space-y-2">
            <button
              type="button"
              onClick={() => setSelectedPreview('celebration')}
              className="w-full rounded-lg border border-slate-200 bg-slate-50 py-2 text-xs font-bold text-[#0D0E10] hover:bg-slate-100 cursor-pointer transition-colors"
            >
              Preview On Screen
            </button>
            {unlockedTemplates.includes('celebration') ? (
              activeTemplate !== 'celebration' && (
                <button
                  type="button"
                  disabled={isProcessing}
                  onClick={() => handleActivateTemplate('celebration')}
                  className="w-full rounded-lg bg-[#0D0E10] py-2 text-xs font-bold text-white hover:bg-black cursor-pointer transition-colors"
                >
                  Set As Active Design
                </button>
              )
            ) : (
              <button
                type="button"
                disabled={isProcessing}
                onClick={() =>
                  handleBuyTemplate(
                    templatePackages.find((t) => t.id === 'celebration') || {
                      id: 'celebration',
                      name: 'Premium Celebration',
                      priceInRupees: 99,
                      previewColor: '#ea580c',
                      description: 'Saffron & Gold',
                      features: [],
                    }
                  )
                }
                className="w-full flex items-center justify-center gap-1.5 rounded-lg bg-[#D2F801] border border-[#BFE200] py-2 text-xs font-bold text-[#0D0E10] hover:bg-[#C3E800] cursor-pointer transition-colors"
              >
                <CreditCard className="h-3.5 w-3.5" />
                <span>Unlock for ₹99</span>
              </button>
            )}
          </div>
        </div>

        {/* Template 3: Pro Signature ₹149 */}
        <div
          className={`rounded-2xl border bg-white p-6 transition-all flex flex-col justify-between ${
            selectedPreview === 'signature'
              ? 'border-[#0D0E10] ring-2 ring-[#0D0E10]/10'
              : 'border-slate-200 hover:border-slate-300'
          }`}
        >
          <div>
            <div className="flex items-center justify-between mb-3">
              <span className="rounded-md bg-slate-900 px-2.5 py-0.5 text-[10px] font-bold text-amber-300 uppercase">
                Executive Trust
              </span>
              {activeTemplate === 'signature' ? (
                <span className="flex items-center gap-1 rounded-md bg-emerald-50 border border-emerald-200 px-2 py-0.5 text-[10px] font-bold text-emerald-700">
                  <Check className="h-3 w-3" /> Active Now
                </span>
              ) : unlockedTemplates.includes('signature') ? (
                <span className="text-[10px] font-bold text-[#10B981]">Unlocked Lifetime</span>
              ) : (
                <span className="flex items-center gap-1 text-[10px] font-bold text-slate-400">
                  <Lock className="h-3 w-3" /> One-Time ₹149
                </span>
              )}
            </div>

            <h3 className="text-base font-extrabold text-[#0D0E10] font-heading">Pro Signature</h3>
            <p className="text-xs text-slate-500 mt-1">
              Executive navy-and-gold styling with advanced trust branding, QR verification matrix, and digital signature area.
            </p>

            <div className="my-4 text-2xl font-extrabold text-[#0D0E10] font-heading tabular-nums">
              ₹149 <span className="text-xs font-medium text-slate-500">/ One-time per Mandal</span>
            </div>

            <ul className="space-y-2 text-xs text-slate-600 mb-6 border-t border-slate-100 pt-3">
              <li className="flex items-center gap-2">
                <Check className="h-3.5 w-3.5 text-[#10B981] shrink-0" /> Executive Navy Blue &amp; Gold styling
              </li>
              <li className="flex items-center gap-2">
                <Check className="h-3.5 w-3.5 text-[#10B981] shrink-0" /> High-resolution QR verification matrix
              </li>
              <li className="flex items-center gap-2">
                <Check className="h-3.5 w-3.5 text-[#10B981] shrink-0" /> Digital signatory watermark &amp; disclaimer
              </li>
              <li className="flex items-center gap-2">
                <Check className="h-3.5 w-3.5 text-[#10B981] shrink-0" /> Chartered accountant / Audit compliance ready
              </li>
            </ul>
          </div>

          <div className="space-y-2">
            <button
              type="button"
              onClick={() => setSelectedPreview('signature')}
              className="w-full rounded-lg border border-slate-200 bg-slate-50 py-2 text-xs font-bold text-[#0D0E10] hover:bg-slate-100 cursor-pointer transition-colors"
            >
              Preview On Screen
            </button>
            {unlockedTemplates.includes('signature') ? (
              activeTemplate !== 'signature' && (
                <button
                  type="button"
                  disabled={isProcessing}
                  onClick={() => handleActivateTemplate('signature')}
                  className="w-full rounded-lg bg-[#0D0E10] py-2 text-xs font-bold text-white hover:bg-black cursor-pointer transition-colors"
                >
                  Set As Active Design
                </button>
              )
            ) : (
              <button
                type="button"
                disabled={isProcessing}
                onClick={() =>
                  handleBuyTemplate(
                    templatePackages.find((t) => t.id === 'signature') || {
                      id: 'signature',
                      name: 'Pro Signature',
                      priceInRupees: 149,
                      previewColor: '#1e3a8a',
                      description: 'Navy & Gold',
                      features: [],
                    }
                  )
                }
                className="w-full flex items-center justify-center gap-1.5 rounded-lg bg-[#D2F801] border border-[#BFE200] py-2 text-xs font-bold text-[#0D0E10] hover:bg-[#C3E800] cursor-pointer transition-colors"
              >
                <CreditCard className="h-3.5 w-3.5" />
                <span>Unlock for ₹149</span>
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Live Visual Voucher Preview Container */}
      <div className="rounded-xl border border-slate-200 bg-slate-100/70 p-6">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
              Live Visual Voucher Rendering:
            </span>
            <span className="font-bold text-[#0D0E10] capitalize text-sm">{selectedPreview} Template</span>
          </div>
          <span className="text-[11px] text-slate-500">Sample preview data shown below</span>
        </div>

        {/* ============================================================== */}
        {/* TEMPLATE 1: CLASSIC BASIC (Clean white & crisp borders)        */}
        {/* ============================================================== */}
        {selectedPreview === 'classic' && (
          <div className="mx-auto max-w-3xl rounded-xl border-2 border-slate-300 bg-white p-6 shadow-md text-slate-900">
            <div className="border border-slate-200 p-5 rounded-lg">
              <div className="flex flex-col sm:flex-row items-center gap-4 border-b border-slate-200 pb-4 text-center sm:text-left">
                <MandairyLogo className="h-13 w-13 shrink-0" />
                <div className="flex-1">
                  <p className="text-[11px] font-bold text-slate-500">॥ श्री गणेशाय नमः ॥</p>
                  <h3 className="font-heading text-xl font-bold tracking-tight text-slate-900 mt-0.5">
                    {dummyReceipt.mandalName}
                  </h3>
                  <p className="text-[11px] text-slate-500 mt-0.5">{dummyReceipt.address}</p>
                  <p className="text-[10px] text-slate-400">Govt. Reg. No: {dummyReceipt.regNo}</p>
                  <div className="mt-2 inline-block rounded-md bg-slate-100 px-3 py-0.5 text-xs font-bold uppercase text-slate-800">
                    OFFICIAL DONATION RECEIPT (देणगी पावती)
                  </div>
                </div>
              </div>

              <div className="mt-4 grid grid-cols-2 gap-4 text-xs">
                <div>
                  <span className="text-slate-400">Receipt No:</span>{' '}
                  <span className="font-mono font-bold text-slate-900">{dummyReceipt.receiptNumber}</span>
                </div>
                <div className="text-right">
                  <span className="text-slate-400">Date:</span>{' '}
                  <span className="font-semibold text-slate-900">{dummyReceipt.date}</span>
                </div>
              </div>

              <div className="mt-4 rounded-lg bg-slate-50 p-3 text-xs space-y-2 border border-slate-200">
                <div className="flex justify-between">
                  <span className="text-slate-500">Received with thanks from:</span>
                  <span className="font-bold text-slate-900">{dummyReceipt.donorName}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Donor Contact:</span>
                  <span className="font-mono text-slate-800">{dummyReceipt.mobile}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Purpose / Seva:</span>
                  <span className="font-medium text-slate-800">{dummyReceipt.purpose}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Payment Mode:</span>
                  <span className="font-semibold text-slate-800">{dummyReceipt.paymentMode}</span>
                </div>
              </div>

              <div className="mt-4 flex items-center justify-between rounded-xl bg-slate-900 p-4 text-white">
                <div>
                  <span className="text-[10px] uppercase font-bold text-slate-400">Amount Received / जमा रक्कम</span>
                  <p className="text-xs text-slate-300 italic">{dummyReceipt.amountInWords}</p>
                </div>
                <div className="text-2xl font-black font-mono tabular-nums">
                  ₹{dummyReceipt.amount.toLocaleString('en-IN')}
                </div>
              </div>

              <div className="mt-4 pt-3 border-t border-slate-200 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
                <span>{dummyReceipt.footer}</span>
                <span className="inline-flex items-center gap-1.5 px-1.5 py-0.5 text-[10px] font-mono font-bold text-[#0D0E10]">
                  <MandairyLogo className="h-5 w-5" />
                  <span>MANDAIRY VERIFIED</span>
                </span>
                <span className="font-bold text-slate-800">Authorized Signatory</span>
              </div>
            </div>
          </div>
        )}

        {/* ============================================================== */}
        {/* TEMPLATE 2: PREMIUM CELEBRATION (Saffron & Gold)               */}
        {/* ============================================================== */}
        {selectedPreview === 'celebration' && (
          <div className="mx-auto max-w-3xl rounded-2xl border-4 border-amber-500 bg-gradient-to-b from-amber-50/80 via-white to-amber-50/50 p-7 shadow-xl text-slate-900 relative overflow-hidden">
            <div className="absolute top-0 right-0 -mr-6 -mt-6 w-24 h-24 bg-amber-500/10 rounded-full blur-xl pointer-events-none" />
            <div className="border-2 border-dashed border-amber-300 p-5 rounded-xl">
              <div className="flex flex-col sm:flex-row items-center gap-4 pb-4 border-b-2 border-amber-200 text-center sm:text-left">
                <MandairyLogo className="h-13 w-13 shrink-0 rounded-sm" />
                <div className="flex-1">
                  <span className="text-sm font-bold text-amber-700 tracking-wider">॥ ॐ गं गणपतये नमः ॥</span>
                  <h3 className="font-heading text-2xl font-black text-amber-950 mt-1">
                    {dummyReceipt.mandalName}
                  </h3>
                  <p className="text-xs text-amber-900/80 mt-0.5">{dummyReceipt.address}</p>
                  <div className="mt-2.5 inline-flex items-center gap-2 rounded-md border border-amber-400 bg-amber-500/20 px-4 py-1 text-xs font-black text-amber-950">
                    <span className="tracking-wide uppercase">सार्वजनिक गणेशोत्सव अधिकृत देणगी पावती</span>
                  </div>
                </div>
              </div>

              <div className="mt-4 flex justify-between items-center bg-amber-100/60 rounded-xl px-4 py-2 text-xs font-semibold text-amber-950">
                <div>
                  <span className="text-amber-800 font-normal">पावती क्र:</span>{' '}
                  <span className="font-mono font-bold text-amber-950">{dummyReceipt.receiptNumber}</span>
                </div>
                <div>
                  <span className="text-amber-800 font-normal">दिनांक:</span>{' '}
                  <span className="font-bold">{dummyReceipt.date}</span>
                </div>
              </div>

              <div className="mt-4 rounded-xl bg-white border border-amber-200 p-4 space-y-2 text-xs">
                <div className="flex justify-between items-center">
                  <span className="text-amber-900 font-medium">देणगीदार / Donor Name:</span>
                  <span className="font-bold text-amber-950 text-sm font-heading">{dummyReceipt.donorName}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-amber-900">मोबाईल क्रमांक / Mobile:</span>
                  <span className="font-mono font-semibold text-slate-800">{dummyReceipt.mobile}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-amber-900">वर्गणी उद्देश / Purpose:</span>
                  <span className="font-semibold text-slate-900">{dummyReceipt.purpose}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-amber-900">पेमेंट पद्धत / Payment Mode:</span>
                  <span className="font-semibold text-slate-900">{dummyReceipt.paymentMode}</span>
                </div>
              </div>

              <div className="mt-4 flex items-center justify-between rounded-xl bg-gradient-to-r from-amber-600 to-amber-700 p-4 text-white shadow-md">
                <div>
                  <span className="text-[11px] font-bold text-amber-100 uppercase tracking-wider">
                    एकूण देणगी रक्कम / Donation Amount
                  </span>
                  <p className="text-xs text-amber-50 font-medium italic mt-0.5">{dummyReceipt.amountInWords}</p>
                </div>
                <div className="text-3xl font-black font-heading text-amber-200 tabular-nums">
                  ₹{dummyReceipt.amount.toLocaleString('en-IN')}
                </div>
              </div>

              <div className="mt-4 pt-3 border-t border-amber-200 flex items-center justify-between text-xs">
                <span className="font-bold text-amber-900">{dummyReceipt.footer}</span>
                <div className="text-right">
                  <p className="text-[10px] text-amber-800">खजिनदार / अध्यक्ष स्वाक्षरी</p>
                  <p className="font-bold text-slate-900 mt-0.5">{dummyReceipt.collector}</p>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ============================================================== */}
        {/* TEMPLATE 3: PRO SIGNATURE (Navy & Gold Executive Trust)        */}
        {/* ============================================================== */}
        {selectedPreview === 'signature' && (
          <div className="mx-auto max-w-3xl rounded-2xl border-2 border-blue-900 bg-white p-7 shadow-2xl text-slate-900 relative">
            <div className="border border-blue-200 p-5 rounded-xl bg-gradient-to-b from-blue-50/20 via-white to-blue-50/10">
              <div className="flex items-start justify-between gap-4 border-b-2 border-blue-900 pb-4">
                <div className="flex items-start gap-3">
                  <MandairyLogo className="h-13 w-13 shrink-0 rounded-sm" />
                  <div>
                    <span className="text-[10px] uppercase font-bold tracking-widest text-blue-900">
                      GOVERNMENT RECOGNIZED PUBLIC CHARITABLE TRUST
                    </span>
                    <h3 className="font-heading text-2xl font-black text-blue-950 mt-0.5">
                      {dummyReceipt.mandalName}
                    </h3>
                    <p className="text-xs text-slate-600 mt-0.5">{dummyReceipt.address}</p>
                    <p className="text-[11px] font-mono text-blue-800 font-semibold mt-0.5">
                      Registration No: {dummyReceipt.regNo} | PAN: AAACT0091M
                    </p>
                  </div>
                </div>
                <div className="text-right">
                  <div className="flex h-14 w-14 items-center justify-center rounded-xl bg-blue-950 text-amber-400 font-bold border border-amber-400 shadow-sm ml-auto">
                    <QrCode className="h-8 w-8" />
                  </div>
                  <span className="block text-[9px] font-mono font-bold text-slate-400 mt-1">
                    {dummyReceipt.verificationCode}
                  </span>
                </div>
              </div>

              <div className="my-3 flex items-center justify-between bg-blue-950 text-white px-4 py-2 rounded-lg text-xs">
                <span className="font-bold uppercase tracking-wider">OFFICIAL TAX DEDUCTIBLE RECEIPT</span>
                <span className="font-mono font-bold text-amber-300">RECEIPT NO: {dummyReceipt.receiptNumber}</span>
              </div>

              <div className="grid grid-cols-2 gap-3 text-xs bg-slate-50 p-3 rounded-xl border border-slate-200">
                <div>
                  <span className="text-slate-500">Donor Full Name:</span>
                  <p className="font-bold text-slate-950 text-sm mt-0.5">{dummyReceipt.donorName}</p>
                </div>
                <div>
                  <span className="text-slate-500">Date of Deposit:</span>
                  <p className="font-semibold text-slate-900 mt-0.5">{dummyReceipt.date}</p>
                </div>
                <div>
                  <span className="text-slate-500">Transaction Reference:</span>
                  <p className="font-mono text-slate-800 font-medium mt-0.5">{dummyReceipt.txRef}</p>
                </div>
                <div>
                  <span className="text-slate-500">Payment Channel:</span>
                  <p className="font-semibold text-slate-900 mt-0.5">{dummyReceipt.paymentMode}</p>
                </div>
              </div>

              <div className="mt-4 flex items-center justify-between rounded-xl border-2 border-amber-500 bg-blue-950 p-4 text-white">
                <div>
                  <span className="text-[10px] uppercase font-bold text-amber-400 tracking-wider">
                    Total Amount Donated &amp; Reconciled
                  </span>
                  <p className="text-xs text-slate-200 italic mt-0.5">{dummyReceipt.amountInWords}</p>
                </div>
                <div className="text-3xl font-black font-mono text-amber-400 tabular-nums">
                  ₹{dummyReceipt.amount.toLocaleString('en-IN')}
                </div>
              </div>

              <div className="mt-5 pt-3 border-t border-slate-200 grid grid-cols-2 items-end text-xs">
                <div>
                  <div className="flex items-center gap-1.5 text-emerald-700 font-bold text-[11px]">
                    <ShieldCheck className="h-4 w-4" /> Cryptographically Verified Digital Receipt
                  </div>
                  <p className="text-[10px] text-slate-500 mt-0.5">{dummyReceipt.footer}</p>
                </div>
                <div className="text-right">
                  <div className="inline-block border-b border-slate-400 pb-1 px-4 text-center">
                    <span className="font-cursive text-sm text-blue-950 font-bold">R. Kulkarni</span>
                  </div>
                  <p className="text-[10px] text-slate-500 mt-0.5">Authorized Signatory / खजिनदार</p>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>

      <RazorpayCheckoutModal
        order={checkoutOrder}
        mandalName={mandal?.name}
        userName={user?.fullName}
        userEmail={user?.email}
        userContact={user?.mobile || mandal?.contactNumber}
        onClose={() => setCheckoutOrder(null)}
        onSuccess={handleTemplateCheckoutVerified}
      />
    </div>
  );
};
