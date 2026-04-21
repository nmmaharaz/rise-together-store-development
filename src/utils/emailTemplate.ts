
export const buildBroadcastEmailTemplate = (payload: {
  subject: string;
  message: string;
  name?: string | null;
}) => {
  return `
  <div style="font-family:Arial,sans-serif;max-width:720px;margin:auto;line-height:1.6;color:#0f172a">
    <div style="padding:18px 20px;border:1px solid #e2e8f0;border-radius:12px">
      <h2 style="margin:0;color:#2EB0D9">${payload.subject}</h2>
      <p style="margin:10px 0 0">Hi ${payload.name ?? "there"},</p>
      <div style="margin-top:12px;padding:12px;background:#f8fafc;border-radius:10px">
        ${payload.message}
      </div>
      <hr style="margin:18px 0;border:none;border-top:1px solid #e2e8f0"/>
      <small>Rise Together Store</small>
    </div>
  </div>
  `;
};
export const buildInvoiceEmailTemplate = (payload: {
  customerName?: string | null;
  customerEmail?: string | null;
  orderId: string;
  createdAt: Date | string;
  totalAmount: number;
  storeName?: string | null;
  storeAddress?: string | null;
  deliveryAddress?: string | null;
  items: Array<{
    name: string;
    quantity: number;
    price: number;
    lineTotal: number;
  }>;
}) => {
  const dateStr =
    typeof payload.createdAt === "string"
      ? payload.createdAt
      : new Date(payload.createdAt).toLocaleString();

  const rows = payload.items
    .map(
      (it) => `
      <tr>
        <td style="padding:10px;border-bottom:1px solid #eee">${it.name}</td>
        <td style="padding:10px;border-bottom:1px solid #eee;text-align:center">${it.quantity}</td>
        <td style="padding:10px;border-bottom:1px solid #eee;text-align:right">৳${it.price.toFixed(2)}</td>
        <td style="padding:10px;border-bottom:1px solid #eee;text-align:right">৳${it.lineTotal.toFixed(2)}</td>
      </tr>
    `,
    )
    .join("");

  return `
  <div style="font-family:Arial,sans-serif;max-width:720px;margin:auto;line-height:1.6;color:#0f172a">
    <div style="padding:18px 20px;border:1px solid #e2e8f0;border-radius:12px">
      <h2 style="margin:0;color:#2EB0D9">Invoice</h2>
      <p style="margin:8px 0 0">Hi ${payload.customerName ?? "there"},</p>
      <p style="margin:0">Thanks for your payment. Here is your invoice.</p>

      <div style="margin-top:14px;padding:12px;background:#f8fafc;border-radius:10px">
        <p style="margin:0"><b>Order ID:</b> ${payload.orderId}</p>
        <p style="margin:0"><b>Date:</b> ${dateStr}</p>
        <p style="margin:0"><b>Email:</b> ${payload.customerEmail ?? "-"}</p>
      </div>

      <h3 style="margin:18px 0 8px">Items</h3>
      <table style="width:100%;border-collapse:collapse;border:1px solid #e2e8f0;border-radius:10px;overflow:hidden">
        <thead>
          <tr style="background:#f1f5f9">
            <th style="padding:10px;text-align:left">Product</th>
            <th style="padding:10px;text-align:center">Qty</th>
            <th style="padding:10px;text-align:right">Price</th>
            <th style="padding:10px;text-align:right">Total</th>
          </tr>
        </thead>
        <tbody>${rows}</tbody>
      </table>

      <div style="margin-top:14px;display:flex;justify-content:flex-end">
        <div style="min-width:260px;padding:12px;background:#f8fafc;border-radius:10px">
          <p style="margin:0;display:flex;justify-content:space-between">
            <span><b>Grand Total</b></span>
            <span><b>৳${Number(payload.totalAmount).toFixed(2)}</b></span>
          </p>
        </div>
      </div>

      <div style="margin-top:16px;padding:12px;border:1px dashed #e2e8f0;border-radius:10px">
        <p style="margin:0"><b>Store:</b> ${payload.storeName ?? "-"}</p>
        <p style="margin:0"><b>Store Address:</b> ${payload.storeAddress ?? "-"}</p>
        <p style="margin:0"><b>Delivery Address:</b> ${payload.deliveryAddress ?? "-"}</p>
      </div>

      <hr style="margin:18px 0;border:none;border-top:1px solid #e2e8f0"/>
      <small>Rise Together Store</small>
    </div>
  </div>
  `;
};

export const buildSubscriptionInvoiceTemplate = (payload: {
  name?: string | null;
  email: string;
  planTitle: string;
  amount: number;
  transactionId: string;
  startDate: Date;
  endDate: Date;
}) => {
  const start = new Date(payload.startDate).toLocaleDateString();
  const end = new Date(payload.endDate).toLocaleDateString();

  return `
    <div style="font-family:Arial,sans-serif;max-width:720px;margin:auto;line-height:1.6;color:#0f172a">
      <div style="padding:18px 20px;border:1px solid #e2e8f0;border-radius:12px">
        <h2 style="margin:0;color:#2EB0D9">Subscription Invoice</h2>
        <p style="margin:8px 0 0">Hi ${payload.name ?? "there"},</p>
        <p style="margin:0">Thanks for your subscription payment. Here are the details:</p>

        <div style="margin-top:14px;padding:12px;background:#f8fafc;border-radius:10px">
          <p style="margin:0"><b>Plan:</b> ${payload.planTitle}</p>
          <p style="margin:0"><b>Amount:</b> Tk${payload.amount}</p>
          <p style="margin:0"><b>Transaction ID:</b> ${payload.transactionId}</p>
          <p style="margin:0"><b>Valid From:</b> ${start}</p>
          <p style="margin:0"><b>Valid Till:</b> ${end}</p>
        </div>

        <hr style="margin:18px 0;border:none;border-top:1px solid #e2e8f0"/>
        <small>Rise Together Store</small>
      </div>
    </div>
  `;
};