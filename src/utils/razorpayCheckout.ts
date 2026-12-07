let sdkLoadPromise: Promise<boolean> | null = null;

export function loadRazorpaySdk(): Promise<boolean> {
  if (typeof window === 'undefined') return Promise.resolve(false);
  if ((window as any).Razorpay) return Promise.resolve(true);

  if (sdkLoadPromise) return sdkLoadPromise;

  sdkLoadPromise = new Promise<boolean>((resolve) => {
    const existing = document.querySelector<HTMLScriptElement>(
      'script[src*="checkout.razorpay.com/v1/checkout.js"]'
    );
    if (existing) {
      existing.addEventListener('load', () => resolve(Boolean((window as any).Razorpay)), { once: true });
      existing.addEventListener('error', () => resolve(false), { once: true });
      setTimeout(() => resolve(Boolean((window as any).Razorpay)), 2500);
      return;
    }

    const script = document.createElement('script');
    script.src = 'https://checkout.razorpay.com/v1/checkout.js';
    script.async = true;
    script.onload = () => resolve(Boolean((window as any).Razorpay));
    script.onerror = () => resolve(false);
    document.body.appendChild(script);
  });

  return sdkLoadPromise;
}

export interface RazorpayLaunchOptions {
  key: string;
  amount: number;
  currency: string;
  orderId: string;
  mandalName: string;
  description: string;
  prefill?: {
    name?: string;
    email?: string;
    contact?: string;
  };
  notes?: Record<string, string>;
}

export interface RazorpaySuccessPayload {
  razorpayOrderId: string;
  razorpayPaymentId: string;
  razorpaySignature: string;
}

export async function openRazorpayGatewayModal(
  opts: RazorpayLaunchOptions
): Promise<RazorpaySuccessPayload> {
  const loaded = await loadRazorpaySdk();
  if (!loaded || !(window as any).Razorpay) {
    throw new Error('Could not load Razorpay Checkout SDK. Please check your network connection.');
  }

  return new Promise<RazorpaySuccessPayload>((resolve, reject) => {
    let settled = false;

    const rzp = new (window as any).Razorpay({
      key: opts.key,
      amount: opts.amount,
      currency: opts.currency || 'INR',
      name: 'Mandairy',
      description: opts.description,
      order_id: opts.orderId,
      prefill: opts.prefill,
      notes: opts.notes,
      theme: {
        color: '#1E3A8A',
      },
      handler: (response: any) => {
        if (settled) return;
        settled = true;
        resolve({
          razorpayOrderId: response.razorpay_order_id,
          razorpayPaymentId: response.razorpay_payment_id,
          razorpaySignature: response.razorpay_signature,
        });
      },
      modal: {
        ondismiss: () => {
          if (settled) return;
          settled = true;
          reject(new Error('Razorpay payment window closed before completion.'));
        },
      },
    });

    rzp.on('payment.failed', (failure: any) => {
      if (settled) return;
      settled = true;
      const reason =
        failure?.error?.description ||
        failure?.error?.reason ||
        'Payment could not be authorized by bank/UPI.';
      reject(new Error(reason));
    });

    rzp.open();
  });
}
