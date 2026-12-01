export interface PaymentExecutionResult {
  provider: "WISE" | "STRIPE" | "MANUAL";
  status: "PENDING" | "UNDER_REVIEW" | "COMPLETED" | "FAILED";
  reference: string;
  redirectUrl?: string;
  instructions?: string;
  metadata?: Record<string, any>;
}

export interface PaymentProviderHandler {
  processOrderPayment(orderId: string, amount: number, currency: string, metadata?: Record<string, any>): Promise<PaymentExecutionResult>;
}
