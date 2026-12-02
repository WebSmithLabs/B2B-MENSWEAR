import { Resend } from 'resend';
import { Order } from '@/types';

export interface EmailSendResult {
  ok: boolean;
  id?: string;
  skipped?: boolean;
  sandboxBlocked?: boolean;
  error?: string;
}

function escapeHtml(value: string | number | null | undefined): string {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function getAdminNotificationEmail(): string {
  return (
    process.env.ADMIN_NOTIFICATION_EMAIL ||
    process.env.ADMIN_EMAIL ||
    process.env.NEXT_PUBLIC_ADMIN_EMAIL ||
    'b2bmenswear0001@gmail.com'
  )
    .trim()
    .toLowerCase();
}

export function getResendFromEmail(): string {
  return (process.env.RESEND_FROM_EMAIL || 'onboarding@resend.dev').trim();
}

export function isResendSandboxSender(): boolean {
  return /@resend\.dev$/i.test(getResendFromEmail());
}

function getResendClient(): Resend | null {
  const apiKey = (process.env.RESEND_API_KEY || '').trim();
  if (!apiKey) return null;
  return new Resend(apiKey);
}

function wrapEmailLayout(title: string, badge: string, bodyHtml: string): string {
  return `<!DOCTYPE html>
<html>
  <body style="margin:0;padding:0;background-color:#f5f5f5;font-family:Arial,Helvetica,sans-serif;color:#111111;">
    <table width="100%" cellpadding="0" cellspacing="0" style="background-color:#f5f5f5;padding:24px 12px;">
      <tr>
        <td align="center">
          <table width="600" cellpadding="0" cellspacing="0" style="max-width:600px;width:100%;background-color:#ffffff;border:1px solid #e5e5e5;">
            <tr>
              <td style="background-color:#0A0A0A;padding:20px 24px;border-bottom:3px solid #E50914;">
                <span style="font-size:18px;font-weight:900;letter-spacing:1.5px;color:#ffffff;text-transform:uppercase;">B2B MENSWEAR</span>
                <span style="display:inline-block;margin-left:10px;background-color:#E50914;color:#ffffff;font-size:10px;font-weight:700;padding:3px 8px;text-transform:uppercase;letter-spacing:1px;">${escapeHtml(
                  badge
                )}</span>
              </td>
            </tr>
            <tr>
              <td style="padding:24px;">
                <h2 style="margin:0 0 14px 0;font-size:18px;text-transform:uppercase;letter-spacing:0.5px;color:#111111;">${escapeHtml(
                  title
                )}</h2>
                ${bodyHtml}
              </td>
            </tr>
            <tr>
              <td style="background-color:#fafafa;padding:16px 24px;border-top:1px solid #e5e5e5;font-size:11px;color:#737373;">
                B2B MENSWEAR · 95/1, S Car St, Tenkasi, Tamil Nadu 627811 · +91 95859 87055
              </td>
            </tr>
          </table>
        </td>
      </tr>
    </table>
  </body>
</html>`;
}

export async function sendEmail(params: {
  to: string;
  subject: string;
  html: string;
  replyTo?: string;
}): Promise<EmailSendResult> {
  const client = getResendClient();
  if (!client) {
    return { ok: false, skipped: true, error: 'RESEND_API_KEY is not configured.' };
  }

  const toEmail = params.to.trim();
  const fromEmail = getResendFromEmail();
  const adminEmail = getAdminNotificationEmail();

  if (isResendSandboxSender() && toEmail.toLowerCase() !== adminEmail) {
    return {
      ok: false,
      sandboxBlocked: true,
      error: `Resend onboarding sender (${fromEmail}) can only deliver to ${adminEmail} until your custom domain is verified in Resend.`,
    };
  }

  const from = fromEmail.includes('<') ? fromEmail : `B2B MENSWEAR <${fromEmail}>`;

  try {
    const { data, error } = await client.emails.send({
      from,
      to: [toEmail],
      subject: params.subject,
      html: params.html,
      ...(params.replyTo ? { replyTo: params.replyTo } : {}),
    });

    if (error) {
      console.error('Resend API error:', error);
      return { ok: false, error: error.message || 'Resend rejected email send.' };
    }

    return { ok: true, id: data?.id };
  } catch (err: any) {
    console.error('Resend request failed:', err);
    return { ok: false, error: err?.message || 'Failed to send email via Resend.' };
  }
}

export async function sendContactInquiryEmail(input: {
  name: string;
  email: string;
  phone?: string;
  subject: string;
  message: string;
}): Promise<EmailSendResult> {
  const adminEmail = getAdminNotificationEmail();
  const html = wrapEmailLayout(
    `New Store Inquiry: ${input.subject}`,
    'Contact Form',
    `
      <p style="margin:0 0 12px 0;font-size:13px;color:#404040;">A customer submitted an inquiry on the Contact Us page:</p>
      <table width="100%" cellpadding="6" cellspacing="0" style="font-size:13px;border-collapse:collapse;border:1px solid #e5e5e5;margin-bottom:16px;">
        <tr><td style="background:#fafafa;font-weight:bold;width:130px;border:1px solid #e5e5e5;">Name</td><td style="border:1px solid #e5e5e5;">${escapeHtml(input.name)}</td></tr>
        <tr><td style="background:#fafafa;font-weight:bold;border:1px solid #e5e5e5;">Email</td><td style="border:1px solid #e5e5e5;">${escapeHtml(input.email)}</td></tr>
        <tr><td style="background:#fafafa;font-weight:bold;border:1px solid #e5e5e5;">Phone</td><td style="border:1px solid #e5e5e5;">${escapeHtml(input.phone || 'Not provided')}</td></tr>
        <tr><td style="background:#fafafa;font-weight:bold;border:1px solid #e5e5e5;">Topic</td><td style="border:1px solid #e5e5e5;">${escapeHtml(input.subject)}</td></tr>
      </table>
      <div style="padding:14px;background:#fafafa;border-left:3px solid #E50914;font-size:13px;line-height:1.6;white-space:pre-line;">${escapeHtml(
        input.message
      )}</div>
      <p style="margin:14px 0 0 0;font-size:11px;color:#737373;">Tip: Hit Reply in your inbox to respond directly to ${escapeHtml(
        input.email
      )}.</p>
    `
  );

  return sendEmail({
    to: adminEmail,
    subject: `[Inquiry] ${input.subject} — ${input.name}`,
    html,
    replyTo: input.email,
  });
}

export async function sendNewsletterNotificationEmails(subscriberEmail: string): Promise<{
  adminResult: EmailSendResult;
  customerResult: EmailSendResult;
}> {
  const adminEmail = getAdminNotificationEmail();

  const adminHtml = wrapEmailLayout(
    'New Privilege Club Subscriber',
    'Newsletter',
    `<p style="font-size:13px;color:#404040;">A customer subscribed to the Privilege Club:</p>
     <p style="font-size:14px;font-weight:bold;color:#111111;">${escapeHtml(subscriberEmail)}</p>`
  );

  const welcomeHtml = wrapEmailLayout(
    'Welcome to the B2B MENSWEAR Privilege Club',
    'Welcome',
    `<p style="font-size:13px;color:#404040;line-height:1.6;">Thank you for joining the B2B MENSWEAR Privilege Club.</p>
     <p style="font-size:13px;color:#404040;line-height:1.6;">Enjoy <strong>15% off</strong> your welcome order using coupon code:</p>
     <div style="display:inline-block;padding:10px 18px;background:#0A0A0A;color:#ffffff;font-family:monospace;font-size:16px;font-weight:bold;letter-spacing:1.5px;">B2BFIRST15</div>`
  );

  const [adminResult, customerResult] = await Promise.all([
    sendEmail({
      to: adminEmail,
      subject: `[Privilege Club] New subscriber: ${subscriberEmail}`,
      html: adminHtml,
      replyTo: subscriberEmail,
    }),
    sendEmail({
      to: subscriberEmail,
      subject: 'Welcome to B2B MENSWEAR — Your 15% Welcome Code (B2BFIRST15)',
      html: welcomeHtml,
    }),
  ]);

  return { adminResult, customerResult };
}

export async function sendNewReviewAlertEmail(input: {
  productId: string;
  productName?: string;
  userName: string;
  rating: number;
  title: string;
  comment: string;
  verifiedPurchase: boolean;
}): Promise<EmailSendResult> {
  const adminEmail = getAdminNotificationEmail();
  const siteUrl = (process.env.NEXT_PUBLIC_SITE_URL || '').trim().replace(/\/$/, '');
  const adminLink = siteUrl ? `${siteUrl}/admin` : '/admin';

  const html = wrapEmailLayout(
    'Customer Review Awaiting Approval',
    'Moderation',
    `
      <p style="margin:0 0 12px 0;font-size:13px;color:#404040;">A new customer review has been submitted and is waiting in your Admin Panel approval queue:</p>
      <table width="100%" cellpadding="6" cellspacing="0" style="font-size:13px;border-collapse:collapse;border:1px solid #e5e5e5;margin-bottom:14px;">
        <tr><td style="background:#fafafa;font-weight:bold;width:130px;border:1px solid #e5e5e5;">Product</td><td style="border:1px solid #e5e5e5;">${escapeHtml(input.productName || input.productId)}</td></tr>
        <tr><td style="background:#fafafa;font-weight:bold;border:1px solid #e5e5e5;">Reviewer</td><td style="border:1px solid #e5e5e5;">${escapeHtml(input.userName)}${input.verifiedPurchase ? ' (Verified Buyer)' : ''}</td></tr>
        <tr><td style="background:#fafafa;font-weight:bold;border:1px solid #e5e5e5;">Rating</td><td style="border:1px solid #e5e5e5;">${escapeHtml(input.rating)} / 5</td></tr>
        <tr><td style="background:#fafafa;font-weight:bold;border:1px solid #e5e5e5;">Headline</td><td style="border:1px solid #e5e5e5;">${escapeHtml(input.title)}</td></tr>
      </table>
      <div style="padding:12px;background:#fafafa;border-left:3px solid #E50914;font-size:13px;line-height:1.5;">${escapeHtml(input.comment)}</div>
      <p style="margin:14px 0 0 0;font-size:12px;"><a href="${escapeHtml(adminLink)}" style="color:#E50914;font-weight:bold;">Review &amp; Moderate in Admin Panel &rarr;</a></p>
    `
  );

  return sendEmail({
    to: adminEmail,
    subject: `[Review Pending] ${input.rating}★ on ${input.productName || input.productId} by ${input.userName}`,
    html,
  });
}

function buildOrderItemsHtml(order: Order): string {
  return order.items
    .map(
      (item) => `
      <tr>
        <td style="padding:8px;border:1px solid #e5e5e5;font-size:12px;">${escapeHtml(item.name)} (${escapeHtml(item.size)} / ${escapeHtml(item.color)})</td>
        <td style="padding:8px;border:1px solid #e5e5e5;font-size:12px;text-align:center;">${escapeHtml(item.quantity)}</td>
        <td style="padding:8px;border:1px solid #e5e5e5;font-size:12px;text-align:right;">&#8377;${escapeHtml((item.price * item.quantity).toLocaleString('en-IN'))}</td>
      </tr>`
    )
    .join('');
}

export async function sendOrderLifecycleEmails(
  order: Order,
  event: 'created' | 'payment_confirmed' | 'status_updated' | 'shipped'
): Promise<void> {
  const adminEmail = getAdminNotificationEmail();
  const itemsRows = buildOrderItemsHtml(order);
  const trackingNumber = order.shipment?.trackingNumber || '';
  const trackingUrl = order.shipment?.trackingUrl || '';

  const summaryHtml = `
    <table width="100%" cellpadding="6" cellspacing="0" style="font-size:12px;border-collapse:collapse;border:1px solid #e5e5e5;margin:12px 0;">
      <tr style="background:#fafafa;font-weight:bold;">
        <td style="border:1px solid #e5e5e5;">Garment</td>
        <td style="border:1px solid #e5e5e5;text-align:center;">Qty</td>
        <td style="border:1px solid #e5e5e5;text-align:right;">Total</td>
      </tr>
      ${itemsRows}
    </table>
    <p style="font-size:13px;margin:8px 0;">
      <strong>Order Total:</strong> &#8377;${escapeHtml(order.total.toLocaleString('en-IN'))}<br/>
      <strong>Delivery:</strong> ${escapeHtml(order.deliveryMethodName || order.deliveryMethodCode || 'Standard')}<br/>
      <strong>Order Status:</strong> ${escapeHtml(order.orderStatus)} · <strong>Payment:</strong> ${escapeHtml(order.paymentMethod.toUpperCase())} (${escapeHtml(order.paymentStatus)})
    </p>
    ${
      trackingNumber
        ? `<p style="font-size:13px;margin:8px 0;padding:10px;background:#fafafa;border-left:3px solid #E50914;">
             <strong>Tracking / AWB:</strong> ${escapeHtml(trackingNumber)}
             ${trackingUrl ? `<br/><a href="${escapeHtml(trackingUrl)}" style="color:#E50914;font-weight:bold;">Track Shipment &rarr;</a>` : ''}
           </p>`
        : ''
    }
  `;

  if (event === 'created' || event === 'payment_confirmed') {
    const adminSubject =
      event === 'payment_confirmed'
        ? `[Paid Order ${order.orderNumber}] ₹${order.total.toLocaleString('en-IN')} confirmed`
        : `[New Order ${order.orderNumber}] ₹${order.total.toLocaleString('en-IN')} from ${order.customer.name}`;

    const adminHtml = wrapEmailLayout(
      event === 'payment_confirmed'
        ? `Online Payment Confirmed: ${order.orderNumber}`
        : `New Order Placed: ${order.orderNumber}`,
      event === 'payment_confirmed' ? 'Paid' : 'New Order',
      `
        <p style="font-size:13px;color:#404040;">
          <strong>Customer:</strong> ${escapeHtml(order.customer.name)} (${escapeHtml(order.customer.email)}, ${escapeHtml(order.customer.phone)})<br/>
          <strong>Address:</strong> ${escapeHtml(order.shippingAddress.street)}, ${escapeHtml(order.shippingAddress.city)}, ${escapeHtml(order.shippingAddress.state)} ${escapeHtml(order.shippingAddress.pincode)}
        </p>
        ${summaryHtml}
      `
    );

    await sendEmail({
      to: adminEmail,
      subject: adminSubject,
      html: adminHtml,
      replyTo: order.customer.email,
    });
  }

  if (order.customer.email) {
    const customerTitle =
      event === 'shipped'
        ? `Your Order ${order.orderNumber} Has Shipped`
        : event === 'status_updated'
          ? `Order ${order.orderNumber} Update: ${order.orderStatus}`
          : event === 'payment_confirmed'
            ? `Payment Confirmed for Order ${order.orderNumber}`
            : `Thank You for Your Order (${order.orderNumber})`;

    const customerHtml = wrapEmailLayout(
      customerTitle,
      order.orderStatus,
      `
        <p style="font-size:13px;color:#404040;">Hi ${escapeHtml(order.customer.name)},</p>
        <p style="font-size:13px;color:#404040;">Here is the latest update on your B2B MENSWEAR order:</p>
        ${summaryHtml}
      `
    );

    await sendEmail({
      to: order.customer.email,
      subject: customerTitle,
      html: customerHtml,
    });
  }
}
