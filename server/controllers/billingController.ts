import crypto from 'crypto';
import { Response } from 'express';
import { db } from '../config/db.ts';
import { AuthenticatedRequest } from '../middleware/auth.ts';
import {
  ICreditPackage,
  ITemplatePackage,
  IPaymentOrder,
  ReceiptTemplateType,
} from '../types/index.ts';
import { logAudit } from '../utils/auditLogger.ts';
import { getPlanEntitlements, getUnlockedFeatureSummary } from '../utils/planEntitlements.ts';

export const CREDIT_PACKAGES: ICreditPackage[] = [
  {
    id: 'FREE',
    name: 'Free Welcome Pack',
    credits: 30,
    priceInRupees: 0,
    badge: 'FREE ONBOARDING',
    description: '30 one-time verified digital receipts for every newly registered Mandal.',
    features: [
      '30 Verified digital receipts (Zero expiry)',
      'Classic template + Mandairy verified logo seal',
      'Auto WhatsApp receipt dispatch & low-credit alert',
      'Donor-named PNG & A5 PDF receipts',
      'Immutable audit log tracking',
    ],
  },
  {
    id: 'STARTER',
    name: 'Starter Recharge',
    credits: 100,
    priceInRupees: 79,
    badge: 'POPULAR FOR SMALL MANDALS',
    description: '100 additional receipts + Automated Pledge Reminders & Styled Excel.',
    features: [
      '100 Verified digital receipts (Never expires)',
      'Auto Overdue Pending Pledge WhatsApp Queue',
      'Styled Excel (.xls) ledger & All-Data Backup',
      'QR verification & 3-theme UPI Counter Standee',
      'Up to 8 committee karyakarta seats',
    ],
  },
  {
    id: 'GROWTH',
    name: 'Growth Pack',
    credits: 300,
    priceInRupees: 199,
    badge: 'BEST VALUE',
    description: '300 receipts + Budget Guardrails, Daily Surplus Digest & Combo Analytics.',
    features: [
      '300 Verified digital receipts (Up to 20 seats)',
      'Automated Daily Surplus & Balance Digest',
      'Utsav Budget Utilization Threshold Guardrail',
      'Dual-Axis Vargani vs Cumulative Spend Analytics',
      'Dedicated Donor Directory & Category Breakdown',
    ],
  },
  {
    id: 'PRO',
    name: 'Pro Pack',
    credits: 1000,
    priceInRupees: 399,
    badge: 'GRAND FESTIVALS',
    description: '1,000 receipts + Collector EOD Settlement & Full 11-Sheet CA Excel Pack.',
    features: [
      '1,000 Verified digital receipts (Unlimited seats)',
      'Automated Collector EOD Cash vs UPI Settlement',
      '11-Sheet Formatted CA Audit Excel Workbook (.xls)',
      'Unlimited festival campaigns & multi-year archives',
      'Priority Trust compliance & void protection',
    ],
  },
  {
    id: 'ENTERPRISE',
    name: 'Enterprise Custom',
    credits: 5000,
    priceInRupees: 1499,
    badge: 'TRUST FEDERATIONS',
    description: '5,000+ receipts with Multi-Branch Federation Automations & Custom Branding.',
    features: [
      '5,000+ Receipts with custom volume scaling',
      'All 7 System Automations unlocked permanently',
      'Multi-Branch Mandal sub-committee management',
      'Custom bilingual trust headers & watermarks',
      '24/7 Priority compliance & support desk',
    ],
  },
];

export const TEMPLATE_PACKAGES: ITemplatePackage[] = [
  {
    id: 'classic',
    name: 'Classic Edition',
    priceInRupees: 0,
    previewColor: '#475569',
    isDefaultFree: true,
    description: 'Clean, professional white layout with standard Mandal information and official borders.',
    features: [
      'Included Free with all Mandals',
      'Clean professional white layout',
      'English & Marathi bilingual amount words',
      'Official printable format',
      'Instant WhatsApp sharing',
    ],
  },
  {
    id: 'celebration',
    name: 'Premium Celebration',
    priceInRupees: 99,
    previewColor: '#ea580c',
    description: 'Elegant saffron-orange and gold Ganeshotsav styling with decorative cultural borders and trust seal.',
    features: [
      '₹99 One-time Mandal lifetime unlock',
      'Saffron-orange & gold festive styling',
      'Decorative Ganeshotsav border motifs',
      'Trust watermark & blessing header',
      'Enhanced donor pride presentation',
    ],
  },
  {
    id: 'signature',
    name: 'Pro Signature',
    priceInRupees: 149,
    previewColor: '#1e3a8a',
    description: 'Premium navy-and-gold styling with advanced Mandal branding, QR verification, and digital signatory badge.',
    features: [
      '₹149 One-time Mandal lifetime unlock',
      'Executive Navy Blue & Gold styling',
      'High-resolution QR verification matrix',
      'Digital signature area & security seal',
      'Govt. Trust compliance print specification',
    ],
  },
];

function getRazorpayConfig() {
  const keyId = process.env.RAZORPAY_KEY_ID || '';
  const keySecret = process.env.RAZORPAY_KEY_SECRET || '';
  const isLiveConfigured = Boolean(keyId && keySecret);
  const signingSecret = keySecret || process.env.JWT_SECRET || 'mandairy-sandbox-hmac-secret-2026';
  return { keyId: keyId || 'rzp_sandbox_Mandairy', signingSecret, isLiveConfigured };
}

function timingSafeHexEquals(a: string, b: string): boolean {
  if (!a || !b || a.length !== b.length) return false;
  return crypto.timingSafeEqual(Buffer.from(a, 'utf8'), Buffer.from(b, 'utf8'));
}

export const billingController = {
  getBillingStatus: async (req: AuthenticatedRequest, res: Response): Promise<void> => {
    try {
      const mandalId = req.user?.mandalId;
      if (!mandalId) {
        res.status(400).json({ success: false, message: 'Mandal ID required.' });
        return;
      }

      const mandal = await db.mandals.findById(mandalId);
      if (!mandal) {
        res.status(404).json({ success: false, message: 'Mandal not found.' });
        return;
      }

      const billing = mandal.billing || {
        receiptCredits: 30,
        totalCreditsPurchased: 30,
        creditsUsed: 0,
        activeTemplate: 'classic',
        unlockedTemplates: ['classic'],
        currentPlanId: 'FREE',
      };

      const [ledger, orders] = await Promise.all([
        db.creditLedger.findByMandal(mandalId),
        db.paymentOrders.findByMandal(mandalId),
      ]);

      const usagePercentage =
        billing.totalCreditsPurchased > 0
          ? Math.min(100, Math.round((billing.creditsUsed / billing.totalCreditsPurchased) * 100))
          : 0;

      const { keyId, isLiveConfigured } = getRazorpayConfig();

      res.json({
        success: true,
        billing: {
          ...billing,
          remainingCredits: billing.receiptCredits,
          usagePercentage,
        },
        entitlements: getPlanEntitlements(billing.currentPlanId),
        creditPackages: CREDIT_PACKAGES,
        templatePackages: TEMPLATE_PACKAGES,
        ledger,
        orders,
        razorpayKeyId: keyId,
        razorpayLiveMode: isLiveConfigured,
      });
    } catch (err: any) {
      res.status(500).json({ success: false, message: err.message });
    }
  },

  createOrder: async (req: AuthenticatedRequest, res: Response): Promise<void> => {
    try {
      const mandalId = req.user?.mandalId;
      if (!mandalId) {
        res.status(400).json({ success: false, message: 'Mandal ID required.' });
        return;
      }

      const { type, packageId } = req.body;

      let amountInRupees = 0;
      let creditsToAdd = 0;
      let templateToUnlock: ReceiptTemplateType | undefined;

      if (type === 'CREDIT_PACK') {
        const pack = CREDIT_PACKAGES.find((p) => p.id === packageId);
        if (!pack) {
          res.status(404).json({ success: false, message: 'Invalid credit package selected.' });
          return;
        }
        amountInRupees = pack.priceInRupees;
        creditsToAdd = pack.credits;
      } else if (type === 'TEMPLATE_UNLOCK') {
        const tmpl = TEMPLATE_PACKAGES.find((t) => t.id === packageId);
        if (!tmpl) {
          res.status(404).json({ success: false, message: 'Invalid template selected.' });
          return;
        }
        amountInRupees = tmpl.priceInRupees;
        templateToUnlock = tmpl.id;
      } else {
        res.status(400).json({ success: false, message: 'Invalid order type.' });
        return;
      }

      const orderId = `order_${Date.now().toString(36)}_${Math.random().toString(36).substring(2, 8)}`;
      const amountInPaise = Math.round(amountInRupees * 100);
      const now = new Date().toISOString();

      const order: IPaymentOrder = {
        id: `po-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
        orderId,
        mandalId,
        userId: req.user!.id,
        userName: req.user!.fullName,
        userEmail: req.user!.email,
        type,
        packageId,
        amount: amountInRupees,
        amountInPaise,
        currency: 'INR',
        status: amountInRupees === 0 ? 'PAID' : 'CREATED',
        creditsAdded: creditsToAdd,
        templateUnlocked: templateToUnlock,
        invoiceNumber: `INV-${Date.now().toString().slice(-6)}`,
        createdAt: now,
        updatedAt: now,
      };

      if (amountInRupees === 0) {
        if (creditsToAdd > 0) {
          await db.billing.addCredits(mandalId, creditsToAdd, 'Free Tier Activation', order.id, req.user?.fullName);
        }
        if (templateToUnlock) {
          await db.billing.unlockTemplate(mandalId, templateToUnlock);
        }
        await db.paymentOrders.create(order);

        res.json({
          success: true,
          freeUnlocked: true,
          message: 'Free package applied successfully!',
          order,
        });
        return;
      }

      const { keyId, signingSecret, isLiveConfigured } = getRazorpayConfig();

      // If live Razorpay credentials are present, create a real Razorpay order via REST API
      let finalOrderId = order.orderId;
      if (isLiveConfigured) {
        const authBasic = Buffer.from(`${keyId}:${signingSecret}`).toString('base64');
        const rzpRes = await fetch('https://api.razorpay.com/v1/orders', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Basic ${authBasic}`,
          },
          body: JSON.stringify({
            amount: amountInPaise,
            currency: 'INR',
            receipt: order.invoiceNumber,
            payment_capture: 1,
            notes: { mandalId, type, packageId },
          }),
        });
        if (!rzpRes.ok) {
          const errText = await rzpRes.text();
          throw new Error(`Razorpay order creation failed: ${errText}`);
        }
        const rzpData = await rzpRes.json();
        finalOrderId = rzpData.id;
        order.orderId = finalOrderId;
      }

      await db.paymentOrders.create(order);

      // In sandbox mode (no live Razorpay secret configured), issue a server-signed sandbox payment token for verification
      const sandboxPaymentId = !isLiveConfigured ? `pay_sbx_${Date.now().toString(36)}` : undefined;
      const sandboxSignature =
        !isLiveConfigured && sandboxPaymentId
          ? crypto.createHmac('sha256', signingSecret).update(`${finalOrderId}|${sandboxPaymentId}`).digest('hex')
          : undefined;

      res.status(201).json({
        success: true,
        orderId: order.orderId,
        amount: amountInPaise,
        currency: 'INR',
        key: keyId,
        liveMode: isLiveConfigured,
        sandboxVerification: !isLiveConfigured
          ? { paymentId: sandboxPaymentId, signature: sandboxSignature }
          : undefined,
        order,
      });
    } catch (err: any) {
      res.status(500).json({ success: false, message: err.message });
    }
  },

  verifyPayment: async (req: AuthenticatedRequest, res: Response): Promise<void> => {
    try {
      const mandalId = req.user?.mandalId;
      const { razorpayOrderId, razorpayPaymentId, razorpaySignature } = req.body;

      if (!razorpayOrderId || !razorpayPaymentId || !razorpaySignature) {
        res.status(400).json({
          success: false,
          message: 'Razorpay order ID, payment ID, and cryptographic signature are required.',
        });
        return;
      }

      const order = await db.paymentOrders.findByOrderId(razorpayOrderId);
      if (!order) {
        res.status(404).json({ success: false, message: 'Matching order not found.' });
        return;
      }

      // Enforce Mandal tenant isolation on order verification
      if (order.mandalId !== mandalId) {
        res.status(403).json({ success: false, message: 'Forbidden: Order does not belong to your Mandal.' });
        return;
      }

      // Idempotency guard
      if (order.status === 'PAID') {
        const existingMandal = await db.mandals.findById(order.mandalId);
        res.json({
          success: true,
          message: 'Payment already processed and credited.',
          order,
          billing: existingMandal?.billing,
        });
        return;
      }

      const { keyId, signingSecret, isLiveConfigured } = getRazorpayConfig();
      const expectedSignature = crypto
        .createHmac('sha256', signingSecret)
        .update(`${razorpayOrderId}|${razorpayPaymentId}`)
        .digest('hex');

      const isValidSignature = timingSafeHexEquals(expectedSignature, razorpaySignature);

      if (!isValidSignature) {
        await db.paymentOrders.update(order.id, { status: 'FAILED' });
        res.status(400).json({ success: false, message: 'Invalid payment signature verification failed.' });
        return;
      }

      // In Live Razorpay mode, also confirm payment capture & amount directly with Razorpay Payments API
      if (isLiveConfigured) {
        const authBasic = Buffer.from(`${keyId}:${signingSecret}`).toString('base64');
        const payRes = await fetch(
          `https://api.razorpay.com/v1/payments/${encodeURIComponent(String(razorpayPaymentId))}`,
          {
            method: 'GET',
            headers: {
              Authorization: `Basic ${authBasic}`,
            },
          }
        );
        if (!payRes.ok) {
          res.status(400).json({
            success: false,
            message: 'Unable to confirm payment status with Razorpay gateway.',
          });
          return;
        }
        const rzpPayment = (await payRes.json()) as {
          order_id?: string;
          amount?: number;
          status?: string;
        };
        if (
          rzpPayment.order_id !== razorpayOrderId ||
          Number(rzpPayment.amount) !== Number(order.amountInPaise) ||
          (rzpPayment.status !== 'captured' && rzpPayment.status !== 'authorized')
        ) {
          await db.paymentOrders.update(order.id, { status: 'FAILED' });
          res.status(400).json({
            success: false,
            message: 'Razorpay payment verification mismatch (amount, order, or capture status).',
          });
          return;
        }
      }

      await db.paymentOrders.update(order.id, {
        status: 'PAID',
        razorpayPaymentId,
        razorpaySignature,
      });

      if (order.type === 'CREDIT_PACK' && order.creditsAdded) {
        await db.billing.addCredits(
          order.mandalId,
          order.creditsAdded,
          `Razorpay Verified: ${order.packageId} Subscription & Credits (Order #${order.orderId})`,
          order.id,
          req.user?.fullName,
          order.packageId
        );
      } else if (order.type === 'TEMPLATE_UNLOCK' && order.templateUnlocked) {
        await db.billing.unlockTemplate(order.mandalId, order.templateUnlocked);
      }

      await logAudit({
        mandalId: order.mandalId,
        userId: req.user!.id,
        userName: req.user!.fullName,
        userRole: req.user!.role,
        action: 'PURCHASE_COMPLETE',
        entity: 'PaymentOrder',
        entityId: order.id,
        details: `Payment of ₹${order.amount} verified via Razorpay (${isLiveConfigured ? 'Live' : 'Test'}) for ${order.type} (${order.packageId}).`,
      });

      const [updatedOrder, updatedMandal] = await Promise.all([
        db.paymentOrders.findById(order.id),
        db.mandals.findById(order.mandalId),
      ]);

      const activePlanId = updatedMandal?.billing?.currentPlanId || 'FREE';

      res.json({
        success: true,
        message: 'Payment verified and subscription features assigned successfully!',
        order: updatedOrder,
        billing: updatedMandal?.billing,
        mandal: updatedMandal,
        entitlements: getPlanEntitlements(activePlanId),
        unlockedFeatures: getUnlockedFeatureSummary(activePlanId),
      });
    } catch (err: any) {
      res.status(500).json({ success: false, message: err.message });
    }
  },

  switchTemplate: async (req: AuthenticatedRequest, res: Response): Promise<void> => {
    try {
      const mandalId = req.user?.mandalId;
      const { templateId } = req.body as { templateId: ReceiptTemplateType };

      if (!mandalId) {
        res.status(400).json({ success: false, message: 'Mandal ID required.' });
        return;
      }

      const mandal = await db.mandals.findById(mandalId);
      if (!mandal) {
        res.status(404).json({ success: false, message: 'Mandal not found.' });
        return;
      }

      const unlocked = mandal.billing?.unlockedTemplates || ['classic'];
      if (!unlocked.includes(templateId)) {
        res.status(403).json({
          success: false,
          message: `The template '${templateId}' is locked. Please unlock it for ₹99 or ₹149 one-time to activate.`,
        });
        return;
      }

      const updatedBilling = {
        ...mandal.billing,
        activeTemplate: templateId,
      };

      await db.mandals.update(mandalId, { billing: updatedBilling });

      await logAudit({
        mandalId,
        userId: req.user!.id,
        userName: req.user!.fullName,
        userRole: req.user!.role,
        action: 'SWITCH_TEMPLATE',
        entity: 'Mandal',
        entityId: mandalId,
        details: `${req.user!.fullName} switched active receipt template to ${templateId}.`,
      });

      res.json({
        success: true,
        message: `Active receipt template changed to ${templateId}.`,
        billing: updatedBilling,
      });
    } catch (err: any) {
      res.status(500).json({ success: false, message: err.message });
    }
  },
};
