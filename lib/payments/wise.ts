import { PaymentExecutionResult } from "./payment-provider";

export class WisePaymentProvider {
  static async createOrderPayment(
    orderNumber: string,
    amount: number,
    currency = "USD"
  ): Promise<PaymentExecutionResult> {
    const wisePaymentUrl = process.env.WISE_PAYMENT_URL || "https://wise.com/pay/me/mmcarbonllc";
    const accountHolder = process.env.WISE_ACCOUNT_HOLDER || "MM Carbon LLC";

    const instructions = `
Please transfer exactly $${amount.toFixed(2)} ${currency} via Wise to:
Account Holder: ${accountHolder}
Payment Reference / Reason: ${orderNumber}
Payment URL: ${wisePaymentUrl}

IMPORTANT: Please provide "${orderNumber}" in the transfer reference/note so our system and administrators can rapidly verify your payment.
    `.trim();

    return {
      provider: "WISE",
      status: "PENDING",
      reference: `WISE-${orderNumber}-${Date.now()}`,
      redirectUrl: `${wisePaymentUrl}?amount=${amount}&reference=${encodeURIComponent(orderNumber)}`,
      instructions,
      metadata: {
        accountHolder,
        wisePaymentUrl,
        transferReference: orderNumber,
        requiresAdminVerification: true,
      },
    };
  }
}
