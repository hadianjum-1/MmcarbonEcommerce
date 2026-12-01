import nodemailer from "nodemailer";

export interface SendEmailParams {
  to: string;
  subject: string;
  text?: string;
  html: string;
  replyTo?: string;
}

function getGmailSafeTransporter() {
  const service = (process.env.EMAIL_SERVICE || "").toLowerCase().trim();
  const host = (process.env.EMAIL_HOST || "").trim();
  const port = parseInt(process.env.EMAIL_PORT || "587", 10);
  const user = (process.env.EMAIL_USER || "").trim();
  const rawPass = (process.env.EMAIL_PASSWORD || "").trim();

  if (!user || !rawPass) {
    return null;
  }

  const isGmail =
    service === "gmail" ||
    user.toLowerCase().endsWith("@gmail.com") ||
    host.toLowerCase().includes("gmail.com");

  // Gmail App Passwords often contain spaces for readability; strip whitespace for Nodemailer auth
  const pass = isGmail ? rawPass.replace(/\s+/g, "") : rawPass;

  if (isGmail) {
    return {
      transporter: nodemailer.createTransport({
        service: "gmail",
        auth: { user, pass },
      }),
      from: `MM Carbon LLC <${user}>`,
      adminInbox: (process.env.ADMIN_EMAIL || user).trim(),
    };
  }

  if (!host) return null;

  return {
    transporter: nodemailer.createTransport({
      host,
      port,
      secure: port === 465,
      auth: { user, pass },
    }),
    from: process.env.EMAIL_FROM || `MM Carbon LLC <${user}>`,
    adminInbox: (process.env.ADMIN_EMAIL || user).trim(),
  };
}

export async function sendEmail({ to, subject, text, html, replyTo }: SendEmailParams) {
  const config = getGmailSafeTransporter();

  if (!config) {
    console.log(`[EMAIL DEV FALLBACK] To: ${to} | Subject: ${subject}`);
    return { success: true, mocked: true };
  }

  const info = await config.transporter.sendMail({
    from: config.from,
    to,
    replyTo,
    subject,
    text,
    html,
  });

  return { success: true, messageId: info.messageId };
}

export function getAdminEmail(): string {
  return (process.env.ADMIN_EMAIL || process.env.EMAIL_USER || "Saadredot@gmail.com").trim();
}

function wrapEmailLayout(title: string, badge: string, bodyHtml: string) {
  return `
    <!DOCTYPE html>
    <html lang="en">
    <body style="margin:0;padding:0;background-color:#f4f5f6;font-family:'Inter',-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Arial,sans-serif;color:#101418;">
      <div style="max-width:640px;margin:28px auto;background:#ffffff;border:1px solid #e5e7eb;border-radius:16px;overflow:hidden;">
        <div style="background:#101418;padding:24px 32px;display:flex;align-items:center;justify-content:space-between;">
          <div>
            <span style="color:#b52e32;font-weight:900;font-style:italic;font-size:24px;letter-spacing:-1px;">MM</span>
            <span style="color:#ffffff;font-weight:800;font-size:18px;margin-left:6px;letter-spacing:0.5px;">MM CARBON LLC</span>
          </div>
          <span style="background:#b52e32;color:#ffffff;font-size:11px;font-weight:700;padding:5px 10px;border-radius:999px;text-transform:uppercase;letter-spacing:0.8px;">
            ${badge}
          </span>
        </div>
        <div style="padding:32px;">
          <h1 style="margin:0 0 16px;font-size:22px;font-weight:800;color:#101418;">${title}</h1>
          ${bodyHtml}
        </div>
        <div style="background:#f8f9fa;border-top:1px solid #e5e7eb;padding:20px 32px;font-size:12px;color:#6b7280;text-align:center;">
          <p style="margin:0 0 4px;font-weight:700;color:#101418;">MM Carbon LLC — Engineered for Your Drive.</p>
          <p style="margin:0;">Premium Handcrafted Performance Steering Wheels · United States</p>
        </div>
      </div>
    </body>
    </html>
  `;
}

export async function sendOrderConfirmationEmail(params: {
  orderNumber: string;
  customerName: string;
  customerEmail: string;
  customerPhone?: string | null;
  shippingAddress: {
    street1: string;
    street2?: string | null;
    city: string;
    state: string;
    postalCode: string;
    country?: string;
  };
  items: Array<{
    productName: string;
    productSku: string;
    quantity: number;
    unitPrice: number;
    totalPrice: number;
    customizationLabels?: Record<string, string>;
  }>;
  subtotal: number;
  shippingTotal: number;
  grandTotal: number;
  paymentMethod: string;
  paymentInstructions?: string;
  trackingUrl: string;
}) {
  const itemsRows = params.items
    .map((item) => {
      const opts = item.customizationLabels
        ? Object.entries(item.customizationLabels)
            .map(([k, v]) => `<div style="font-size:11px;color:#6b7280;">${k}: <strong>${v}</strong></div>`)
            .join("")
        : "";
      return `
        <tr>
          <td style="padding:12px 0;border-bottom:1px solid #e5e7eb;">
            <div style="font-weight:700;color:#101418;font-size:14px;">${item.productName}</div>
            <div style="font-size:11px;color:#6b7280;">SKU: ${item.productSku}</div>
            ${opts}
          </td>
          <td style="padding:12px 8px;border-bottom:1px solid #e5e7eb;text-align:center;font-size:13px;font-weight:600;">
            x${item.quantity}
          </td>
          <td style="padding:12px 0;border-bottom:1px solid #e5e7eb;text-align:right;font-weight:700;font-size:14px;color:#101418;">
            $${item.totalPrice.toFixed(2)}
          </td>
        </tr>
      `;
    })
    .join("");

  const addressBlock = `${params.shippingAddress.street1}${
    params.shippingAddress.street2 ? `, ${params.shippingAddress.street2}` : ""
  }, ${params.shippingAddress.city}, ${params.shippingAddress.state} ${params.shippingAddress.postalCode}, ${
    params.shippingAddress.country || "US"
  }`;

  const body = `
    <p style="margin:0 0 20px;font-size:14px;line-height:1.6;color:#343a40;">
      Hi <strong>${params.customerName}</strong>, thank you for ordering from MM Carbon LLC! Your order has been recorded and all details are summarized below. You can also track live order updates directly in your browser at any time.
    </p>

    <div style="background:#f8f9fa;border:1px solid #e5e7eb;border-radius:12px;padding:16px 20px;margin-bottom:24px;">
      <div style="font-size:11px;text-transform:uppercase;letter-spacing:0.8px;color:#6b7280;font-weight:700;">Order Reference</div>
      <div style="font-size:20px;font-weight:800;color:#b52e32;margin-top:4px;">#${params.orderNumber}</div>
      <div style="font-size:12px;color:#343a40;margin-top:8px;">
        <strong>Ship To:</strong> ${addressBlock}
        ${params.customerPhone ? `<br/><strong>Phone:</strong> ${params.customerPhone}` : ""}
      </div>
    </div>

    <table style="width:100%;border-collapse:collapse;margin-bottom:20px;">
      <thead>
        <tr>
          <th style="text-align:left;font-size:11px;text-transform:uppercase;color:#6b7280;padding-bottom:8px;border-bottom:2px solid #101418;">Item</th>
          <th style="text-align:center;font-size:11px;text-transform:uppercase;color:#6b7280;padding-bottom:8px;border-bottom:2px solid #101418;">Qty</th>
          <th style="text-align:right;font-size:11px;text-transform:uppercase;color:#6b7280;padding-bottom:8px;border-bottom:2px solid #101418;">Total</th>
        </tr>
      </thead>
      <tbody>
        ${itemsRows}
      </tbody>
    </table>

    <div style="border-top:1px solid #e5e7eb;padding-top:12px;margin-bottom:24px;font-size:14px;">
      <div style="display:flex;justify-content:space-between;margin-bottom:6px;">
        <span style="color:#6b7280;">Subtotal:</span>
        <strong>$${params.subtotal.toFixed(2)}</strong>
      </div>
      <div style="display:flex;justify-content:space-between;margin-bottom:8px;">
        <span style="color:#6b7280;">Shipping:</span>
        <strong>${params.shippingTotal === 0 ? "FREE" : `$${params.shippingTotal.toFixed(2)}`}</strong>
      </div>
      <div style="display:flex;justify-content:space-between;font-size:17px;font-weight:800;color:#101418;border-top:1px solid #e5e7eb;padding-top:10px;">
        <span>Grand Total:</span>
        <span style="color:#b52e32;">$${params.grandTotal.toFixed(2)} USD</span>
      </div>
    </div>

    ${
      params.paymentInstructions
        ? `<div style="background:#101418;color:#ffffff;padding:18px 20px;border-radius:12px;margin-bottom:24px;font-size:13px;line-height:1.6;">
            <div style="color:#b52e32;font-weight:800;text-transform:uppercase;font-size:11px;letter-spacing:0.8px;margin-bottom:6px;">
              ${params.paymentMethod} Payment Instructions
            </div>
            ${params.paymentInstructions.replace(/\n/g, "<br/>")}
          </div>`
        : ""
    }

    <div style="text-align:center;margin-top:24px;">
      <a href="${params.trackingUrl}" style="display:inline-block;background:#b52e32;color:#ffffff;text-decoration:none;font-weight:700;font-size:14px;padding:13px 28px;border-radius:999px;">
        View Live Order Status
      </a>
    </div>
  `;

  await sendEmail({
    to: params.customerEmail,
    subject: `Order Confirmed #${params.orderNumber} — MM Carbon LLC`,
    html: wrapEmailLayout("Thank You for Your Order!", "Order Confirmed", body),
  });

  // Also alert Admin inbox
  const adminEmail = getAdminEmail();
  if (adminEmail && adminEmail.toLowerCase() !== params.customerEmail.toLowerCase()) {
    await sendEmail({
      to: adminEmail,
      replyTo: params.customerEmail,
      subject: `[New Order #${params.orderNumber}] $${params.grandTotal.toFixed(2)} from ${params.customerName}`,
      html: wrapEmailLayout(
        `New Customer Order #${params.orderNumber}`,
        "Admin Alert",
        `<p style="font-size:14px;color:#343a40;"><strong>Customer:</strong> ${params.customerName} (${params.customerEmail})</p>` +
          body
      ),
    }).catch((err) => console.error("Admin order alert email failed:", err));
  }
}

export async function sendOrderStatusUpdateEmail(params: {
  orderNumber: string;
  customerName: string;
  customerEmail: string;
  status: string;
  paymentStatus: string;
  grandTotal: number;
  trackingNumber?: string | null;
  carrier?: string | null;
  customerNote?: string | null;
  trackingUrl: string;
}) {
  const formattedStatus = params.status.replace(/_/g, " ");
  const formattedPayment = params.paymentStatus.replace(/_/g, " ");

  const body = `
    <p style="margin:0 0 18px;font-size:14px;line-height:1.6;color:#343a40;">
      Hi <strong>${params.customerName}</strong>, there is a new update on your MM Carbon LLC order <strong>#${params.orderNumber}</strong>.
    </p>

    <div style="background:#f8f9fa;border:1px solid #e5e7eb;border-radius:12px;padding:20px;margin-bottom:22px;">
      <div style="margin-bottom:12px;">
        <span style="font-size:11px;text-transform:uppercase;color:#6b7280;font-weight:700;display:block;">Current Order Status</span>
        <span style="display:inline-block;margin-top:4px;background:#101418;color:#ffffff;font-size:13px;font-weight:800;padding:6px 14px;border-radius:8px;">
          ${formattedStatus}
        </span>
      </div>
      <div>
        <span style="font-size:11px;text-transform:uppercase;color:#6b7280;font-weight:700;display:block;">Payment Status</span>
        <span style="display:inline-block;margin-top:4px;background:#fef2f2;color:#b52e32;border:1px solid #fecaca;font-size:12px;font-weight:700;padding:4px 12px;border-radius:8px;">
          ${formattedPayment}
        </span>
      </div>
      ${
        params.trackingNumber
          ? `<div style="margin-top:14px;padding-top:14px;border-top:1px solid #e5e7eb;font-size:13px;">
              <strong>Carrier:</strong> ${params.carrier || "Standard Express"}<br/>
              <strong>Tracking Number:</strong> <code style="background:#ffffff;padding:2px 6px;border-radius:4px;border:1px solid #d1d5db;">${params.trackingNumber}</code>
            </div>`
          : ""
      }
      ${
        params.customerNote
          ? `<div style="margin-top:14px;padding-top:14px;border-top:1px solid #e5e7eb;font-size:13px;color:#343a40;">
              <strong>Update Note:</strong> ${params.customerNote}
            </div>`
          : ""
      }
    </div>

    <div style="text-align:center;margin-top:24px;">
      <a href="${params.trackingUrl}" style="display:inline-block;background:#b52e32;color:#ffffff;text-decoration:none;font-weight:700;font-size:14px;padding:13px 28px;border-radius:999px;">
        Open Live Order Tracker
      </a>
    </div>
  `;

  return sendEmail({
    to: params.customerEmail,
    subject: `Order Update #${params.orderNumber}: ${formattedStatus} — MM Carbon LLC`,
    html: wrapEmailLayout(`Order #${params.orderNumber} Updated`, formattedStatus, body),
  });
}

export async function sendAdminOtpEmail(email: string, code: string) {
  const body = `
    <p style="margin:0 0 16px;font-size:14px;color:#343a40;line-height:1.6;">
      Use the one-time security verification code below to sign in to the <strong>MM Carbon LLC Admin Portal</strong>. This code expires in 10 minutes.
    </p>
    <div style="background:#101418;color:#ffffff;text-align:center;padding:24px;border-radius:12px;margin:20px 0;">
      <div style="font-size:11px;text-transform:uppercase;letter-spacing:1.5px;color:#9ca3af;margin-bottom:8px;">Verification Code</div>
      <div style="font-size:32px;font-weight:900;letter-spacing:8px;color:#ffffff;font-family:monospace;">${code}</div>
    </div>
    <p style="margin:0;font-size:12px;color:#6b7280;">
      If you did not request this login code, you can safely ignore this message. Your admin account remains protected by rate limiting and JWT session binding.
    </p>
  `;

  return sendEmail({
    to: email,
    subject: `${code} is your MM Carbon Admin Security Code`,
    html: wrapEmailLayout("Admin Sign-In Verification", "Security OTP", body),
  });
}
