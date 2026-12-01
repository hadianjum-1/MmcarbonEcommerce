export interface StoredOrderItem {
  productId?: string | null;
  productName: string;
  productSku: string;
  unitPrice: number;
  quantity: number;
  totalPrice: number;
  customizationLabels?: Record<string, string>;
}

export interface StoredShipment {
  carrier: string;
  trackingNumber: string;
  trackingUrl?: string | null;
  shippedAt?: string;
}

export interface BrowserStoredOrder {
  orderId?: string;
  orderNumber: string;
  trackingToken: string;
  customerName: string;
  customerEmail: string;
  customerPhone?: string;
  shippingAddress: {
    street1: string;
    street2?: string;
    city: string;
    state: string;
    postalCode: string;
    country: string;
  };
  items: StoredOrderItem[];
  subtotal: number;
  shippingTotal: number;
  grandTotal: number;
  paymentMethod: string;
  paymentInstructions?: string;
  status: string;
  paymentStatus: string;
  customerNotes?: string | null;
  shipments?: StoredShipment[];
  createdAt: string;
  updatedAt: string;
}

const ORDERS_STORAGE_KEY = "mm_carbon_orders";

export function getStoredOrders(): BrowserStoredOrder[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(ORDERS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveStoredOrder(order: BrowserStoredOrder): BrowserStoredOrder[] {
  if (typeof window === "undefined") return [];
  const existing = getStoredOrders();
  const idx = existing.findIndex(
    (o) => o.orderNumber.toUpperCase() === order.orderNumber.toUpperCase()
  );

  let updated: BrowserStoredOrder[];
  if (idx >= 0) {
    updated = [...existing];
    updated[idx] = { ...existing[idx], ...order };
  } else {
    updated = [order, ...existing];
  }

  try {
    window.localStorage.setItem(ORDERS_STORAGE_KEY, JSON.stringify(updated));
    window.dispatchEvent(new CustomEvent("mm-orders-updated", { detail: updated }));
  } catch (err) {
    console.error("Failed to persist order to localStorage:", err);
  }

  return updated;
}

export function replaceStoredOrders(orders: BrowserStoredOrder[]) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(ORDERS_STORAGE_KEY, JSON.stringify(orders));
    window.dispatchEvent(new CustomEvent("mm-orders-updated", { detail: orders }));
  } catch (err) {
    console.error("Failed to update orders in localStorage:", err);
  }
}
