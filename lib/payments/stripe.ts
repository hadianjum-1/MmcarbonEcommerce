import Stripe from "stripe";
import { PaymentExecutionResult } from "./payment-provider";

export interface StripeLineItemInput {
  name: string;
  description?: string;
  unitAmount: number;
  quantity: number;
}

let cachedStripe: Stripe | null = null;
let cachedKey: string | undefined;

export function getStripe(): Stripe | null {
  const key = (process.env.STRIPE_SECRET_KEY || "").trim();
  if (!key) return null;
  if (!cachedStripe || cachedKey !== key) {
    cachedStripe = new Stripe(key);
    cachedKey = key;
  }
  return cachedStripe;
}

export const stripe = getStripe();

export class StripePaymentProvider {
  static async createCheckoutSession(
    orderNumber: string,
    amount: number,
    customerEmail: string,
    successUrl: string,
    cancelUrl: string,
    options?: {
      lineItems?: StripeLineItemInput[];
      shippingTotal?: number;
    }
  ): Promise<PaymentExecutionResult> {
    const client = getStripe();
    if (!client) {
      throw new Error("Stripe is not configured. Please set STRIPE_SECRET_KEY.");
    }

    const stripeLineItems: Stripe.Checkout.SessionCreateParams.LineItem[] =
      options?.lineItems && options.lineItems.length > 0
        ? [
            ...options.lineItems.map((item) => ({
              price_data: {
                currency: "usd",
                product_data: {
                  name: item.name,
                  ...(item.description ? { description: item.description } : {}),
                },
                unit_amount: Math.max(50, Math.round(item.unitAmount * 100)),
              },
              quantity: item.quantity,
            })),
            ...(options.shippingTotal && options.shippingTotal > 0
              ? [
                  {
                    price_data: {
                      currency: "usd",
                      product_data: {
                        name: "Shipping & Handling",
                        description: `Order #${orderNumber}`,
                      },
                      unit_amount: Math.round(options.shippingTotal * 100),
                    },
                    quantity: 1,
                  },
                ]
              : []),
          ]
        : [
            {
              price_data: {
                currency: "usd",
                product_data: {
                  name: `MM Carbon Order #${orderNumber}`,
                  description: "MM Carbon LLC Automotive Parts Order",
                },
                unit_amount: Math.max(50, Math.round(amount * 100)),
              },
              quantity: 1,
            },
          ];

    const session = await client.checkout.sessions.create({
      line_items: stripeLineItems,
      mode: "payment",
      customer_email: customerEmail,
      client_reference_id: orderNumber,
      success_url: successUrl,
      cancel_url: cancelUrl,
      metadata: {
        orderNumber,
      },
    });

    if (!session.url) {
      throw new Error("Stripe did not return a checkout redirect URL.");
    }

    return {
      provider: "STRIPE",
      status: "PENDING",
      reference: session.id,
      redirectUrl: session.url,
      metadata: {
        sessionId: session.id,
      },
    };
  }

  static async retrieveCheckoutSession(sessionId: string): Promise<Stripe.Checkout.Session> {
    const client = getStripe();
    if (!client) {
      throw new Error("Stripe is not configured.");
    }
    return client.checkout.sessions.retrieve(sessionId);
  }
}
