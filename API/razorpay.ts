import Razorpay from 'razorpay';
import crypto from 'crypto';
import { ENV } from './env.js';

const KEY_ID = ENV.RAZORPAY_KEY_ID;
const KEY_SECRET = ENV.RAZORPAY_KEY_SECRET;
const WEBHOOK_SECRET = ENV.RAZORPAY_WEBHOOK_SECRET;

export const isConfiguredRazorpay = ENV.RAZORPAY_CONFIGURED;
export const isLiveMode = KEY_ID.startsWith('rzp_live_');

let razorpayInstance: Razorpay | null = null;
if (isConfiguredRazorpay) {
  try {
    razorpayInstance = new Razorpay({
      key_id: KEY_ID,
      key_secret: KEY_SECRET,
    });
  } catch (err) {
    console.warn('Failed to initialize Razorpay SDK instance:', err);
  }
}

function timingSafeHexEqual(a: string, b: string): boolean {
  if (!a || !b || a.length !== b.length) return false;
  const bufA = Buffer.from(a, 'utf-8');
  const bufB = Buffer.from(b, 'utf-8');
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

export interface CreateOrderParams {
  amountPaise: number;
  currency: string;
  receipt: string;
  notes?: Record<string, string>;
}

export interface RazorpayOrderResult {
  id: string;
  amount: number;
  currency: string;
  receipt: string;
  status: string;
  isSimulated?: boolean;
}

export const RazorpayService = {
  getKeyId(): string {
    return KEY_ID || 'rzp_test_unconfigured';
  },

  isLive(): boolean {
    return isLiveMode;
  },

  isConfigured(): boolean {
    return isConfiguredRazorpay;
  },

  async createOrder(params: CreateOrderParams): Promise<RazorpayOrderResult> {
    if (isConfiguredRazorpay && razorpayInstance) {
      try {
        const order = await razorpayInstance.orders.create({
          amount: params.amountPaise,
          currency: params.currency || 'INR',
          receipt: params.receipt,
          notes: params.notes || {}
        });
        return {
          id: order.id,
          amount: typeof order.amount === 'number' ? order.amount : Number(order.amount),
          currency: order.currency,
          receipt: String(order.receipt || params.receipt),
          status: order.status,
          isSimulated: false
        };
      } catch (err: any) {
        console.error('Razorpay SDK error creating order:', err);
        throw new Error(err?.error?.description || err?.message || 'Razorpay order creation failed');
      }
    }

    // In test / unconfigured dev mode, return a mock order format compatible with Razorpay Checkout
    const mockOrderId = `order_test_${Date.now()}_${crypto.randomBytes(3).toString('hex')}`;
    console.log(`[RAZORPAY TEST SIMULATOR] Generated order ${mockOrderId} for receipt ${params.receipt} (₹${params.amountPaise / 100})`);
    return {
      id: mockOrderId,
      amount: params.amountPaise,
      currency: params.currency || 'INR',
      receipt: params.receipt,
      status: 'created',
      isSimulated: true
    };
  },

  verifyPaymentSignature(orderId: string, paymentId: string, signature: string): boolean {
    if (ENV.isProduction) {
      if (!isConfiguredRazorpay) {
        console.error('[SECURITY CRITICAL] Razorpay is not configured with production keys in production mode!');
        return false;
      }
      if (orderId.startsWith('order_test_')) {
        console.warn(`[SECURITY] Blocked test order spoof attempt in production: ${orderId}`);
        return false;
      }
    } else {
      if (orderId.startsWith('order_test_') || !isConfiguredRazorpay) {
        return true;
      }
    }

    if (!signature) return false;

    try {
      const generated = crypto
        .createHmac('sha256', KEY_SECRET)
        .update(`${orderId}|${paymentId}`)
        .digest('hex');

      return timingSafeHexEqual(generated, signature);
    } catch (e) {
      console.error('Signature verification error:', e);
      return false;
    }
  },

  verifyWebhookSignature(rawBody: Buffer | string, signature: string): boolean {
    if (!signature || !WEBHOOK_SECRET || WEBHOOK_SECRET === 'placeholder_webhook_secret') {
      return false;
    }

    try {
      const expectedSignature = crypto
        .createHmac('sha256', WEBHOOK_SECRET)
        .update(rawBody)
        .digest('hex');

      return timingSafeHexEqual(expectedSignature, signature);
    } catch (err) {
      console.error('Webhook signature verification error:', err);
      return false;
    }
  }
};
