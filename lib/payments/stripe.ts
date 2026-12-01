import Stripe from "stripe";
import { PaymentExecutionResult } from "./payment-provider";

const stripeSecretKey = process.env.STRIPE_SECRET_KEY;

export const stripe = stripeSecretKey
  ? new Stripe(stripeSecretKey, {
      apiVersion: "2025-02-24.acacia" as any,
    })
  : null;

export class StripePaymentProvider {
  static async createCheckoutSession(
    orderNumber: string,
    amount: number,
    customerEmail: string,
    successUrl: string,
    cancelUrl: string
  ): Promise<PaymentExecutionResult> {
    if (!stripe) {
      throw new Error("Stripe is not configured. Please set STRIPE_SECRET_KEY.");
    }

    const session = await stripe.checkout.sessions.create({
      line_items: [
        {
          price_data: {
            currency: "usd",
            product_data: {
              name: `MM Carbon Order #${orderNumber}`,
              description: "Custom Steering Wheel Order",
            },
            unit_amount: Math.round(amount * 100),
          },
          quantity: 1,
        },
      ],
      mode: "payment",
      customer_email: customerEmail,
      client_reference_id: orderNumber,
      success_url: successUrl,
      cancel_url: cancelUrl,
      metadata: {
        orderNumber,
      },
    });

    return {
      provider: "STRIPE",
      status: "PENDING",
      reference: session.id,
      redirectUrl: session.url || undefined,
      metadata: {
        sessionId: session.id,
      },
    };
  }
}
