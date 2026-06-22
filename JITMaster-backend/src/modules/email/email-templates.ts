const baseLayout = (content: string) => `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
</head>
<body style="margin:0;padding:0;background-color:#f1f5f9;font-family:'Segoe UI',Roboto,'Helvetica Neue',Arial,sans-serif;">
  <table width="100%" cellpadding="0" cellspacing="0" style="background-color:#f1f5f9;padding:40px 20px;">
    <tr>
      <td align="center">
        <table width="600" cellpadding="0" cellspacing="0" style="background-color:#ffffff;border-radius:16px;overflow:hidden;box-shadow:0 4px 6px rgba(0,0,0,0.05);">
          <!-- Header -->
          <tr>
            <td style="background:linear-gradient(135deg,#2563eb,#4f46e5);padding:32px 40px;text-align:center;">
              <table cellpadding="0" cellspacing="0" style="margin:0 auto;">
                <tr>
                  <td style="background-color:rgba(255,255,255,0.15);border-radius:12px;padding:8px 12px;margin-right:12px;">
                    <img src="https://img.icons8.com/fluency/32/package.png" alt="" width="28" height="28" style="display:block;" />
                  </td>
                  <td style="padding-left:12px;">
                    <span style="color:#ffffff;font-size:24px;font-weight:700;letter-spacing:-0.5px;">JITMaster</span>
                  </td>
                </tr>
              </table>
              <p style="color:rgba(255,255,255,0.8);font-size:13px;margin:8px 0 0 0;">Smart Inventory Management System</p>
            </td>
          </tr>
          <!-- Content -->
          <tr>
            <td style="padding:32px 40px;">
              ${content}
            </td>
          </tr>
          <!-- Footer -->
          <tr>
            <td style="background-color:#f8fafc;padding:24px 40px;border-top:1px solid #e2e8f0;">
              <p style="color:#94a3b8;font-size:12px;margin:0;text-align:center;">
                This is an automated notification from JITMaster Inventory System.<br/>
                Please do not reply to this email.
              </p>
              <p style="color:#cbd5e1;font-size:11px;margin:8px 0 0 0;text-align:center;">
                &copy; 2026 JITMaster - Group IIT 12, Uva Wellassa University
              </p>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;

export const EmailTemplates = {
  lowStockAlert(data: {
    productName: string;
    sku: string;
    currentQuantity: number;
    reorderLevel: number;
    category: string;
    recipientName: string;
  }) {
    const urgencyColor = data.currentQuantity === 0 ? '#dc2626' : '#f59e0b';
    const urgencyLabel = data.currentQuantity === 0 ? 'OUT OF STOCK' : 'LOW STOCK';
    const urgencyBg = data.currentQuantity === 0 ? '#fef2f2' : '#fffbeb';

    return {
      subject: `⚠️ ${urgencyLabel}: ${data.productName} (${data.sku})`,
      html: baseLayout(`
        <p style="color:#1e293b;font-size:16px;margin:0 0 8px 0;">Hello <strong>${data.recipientName}</strong>,</p>
        <p style="color:#64748b;font-size:14px;margin:0 0 24px 0;line-height:1.6;">
          This is an automated alert from JITMaster to notify you about a stock level that requires your attention.
        </p>

        <!-- Alert Badge -->
        <table width="100%" cellpadding="0" cellspacing="0" style="background-color:${urgencyBg};border-radius:12px;border-left:4px solid ${urgencyColor};margin-bottom:24px;">
          <tr>
            <td style="padding:16px 20px;">
              <p style="color:${urgencyColor};font-size:13px;font-weight:700;text-transform:uppercase;letter-spacing:1px;margin:0 0 4px 0;">${urgencyLabel} ALERT</p>
              <p style="color:#1e293b;font-size:18px;font-weight:600;margin:0;">${data.productName}</p>
            </td>
          </tr>
        </table>

        <!-- Product Details -->
        <table width="100%" cellpadding="0" cellspacing="0" style="background-color:#f8fafc;border-radius:12px;margin-bottom:24px;">
          <tr>
            <td style="padding:20px;">
              <table width="100%" cellpadding="0" cellspacing="0">
                <tr>
                  <td width="50%" style="padding:8px 0;">
                    <p style="color:#94a3b8;font-size:12px;text-transform:uppercase;letter-spacing:0.5px;margin:0;">Product SKU</p>
                    <p style="color:#1e293b;font-size:15px;font-weight:600;margin:4px 0 0 0;">${data.sku}</p>
                  </td>
                  <td width="50%" style="padding:8px 0;">
                    <p style="color:#94a3b8;font-size:12px;text-transform:uppercase;letter-spacing:0.5px;margin:0;">Category</p>
                    <p style="color:#1e293b;font-size:15px;font-weight:600;margin:4px 0 0 0;">${data.category}</p>
                  </td>
                </tr>
                <tr>
                  <td width="50%" style="padding:8px 0;">
                    <p style="color:#94a3b8;font-size:12px;text-transform:uppercase;letter-spacing:0.5px;margin:0;">Current Stock</p>
                    <p style="color:${urgencyColor};font-size:22px;font-weight:700;margin:4px 0 0 0;">${data.currentQuantity} units</p>
                  </td>
                  <td width="50%" style="padding:8px 0;">
                    <p style="color:#94a3b8;font-size:12px;text-transform:uppercase;letter-spacing:0.5px;margin:0;">Reorder Level</p>
                    <p style="color:#1e293b;font-size:22px;font-weight:700;margin:4px 0 0 0;">${data.reorderLevel} units</p>
                  </td>
                </tr>
              </table>
            </td>
          </tr>
        </table>

        <p style="color:#64748b;font-size:14px;line-height:1.6;margin:0 0 24px 0;">
          ${data.currentQuantity === 0
            ? 'This product is completely out of stock. Immediate restocking action is required to avoid disruptions.'
            : 'Stock has fallen below the configured reorder level. Please arrange for restocking at your earliest convenience.'}
        </p>

        <!-- CTA Button -->
        <table cellpadding="0" cellspacing="0" style="margin:0 auto;">
          <tr>
            <td style="background-color:#2563eb;border-radius:10px;">
              <a href="#" style="display:inline-block;padding:14px 32px;color:#ffffff;font-size:14px;font-weight:600;text-decoration:none;">
                View in JITMaster Dashboard
              </a>
            </td>
          </tr>
        </table>
      `),
    };
  },

  purchaseRequestApproved(data: {
    requestNumber: string;
    productName: string;
    quantity: number;
    recipientName: string;
    reviewNotes?: string;
  }) {
    return {
      subject: `✅ Purchase Request ${data.requestNumber} Approved`,
      html: baseLayout(`
        <p style="color:#1e293b;font-size:16px;margin:0 0 8px 0;">Hello <strong>${data.recipientName}</strong>,</p>
        <p style="color:#64748b;font-size:14px;margin:0 0 24px 0;line-height:1.6;">
          Your purchase request has been approved.
        </p>

        <table width="100%" cellpadding="0" cellspacing="0" style="background-color:#f0fdf4;border-radius:12px;border-left:4px solid #22c55e;margin-bottom:24px;">
          <tr>
            <td style="padding:16px 20px;">
              <p style="color:#22c55e;font-size:13px;font-weight:700;text-transform:uppercase;letter-spacing:1px;margin:0 0 4px 0;">APPROVED</p>
              <p style="color:#1e293b;font-size:18px;font-weight:600;margin:0;">${data.requestNumber}</p>
            </td>
          </tr>
        </table>

        <table width="100%" cellpadding="0" cellspacing="0" style="background-color:#f8fafc;border-radius:12px;margin-bottom:24px;">
          <tr>
            <td style="padding:20px;">
              <table width="100%" cellpadding="0" cellspacing="0">
                <tr>
                  <td width="50%" style="padding:8px 0;">
                    <p style="color:#94a3b8;font-size:12px;text-transform:uppercase;margin:0;">Product</p>
                    <p style="color:#1e293b;font-size:15px;font-weight:600;margin:4px 0 0 0;">${data.productName}</p>
                  </td>
                  <td width="50%" style="padding:8px 0;">
                    <p style="color:#94a3b8;font-size:12px;text-transform:uppercase;margin:0;">Quantity</p>
                    <p style="color:#1e293b;font-size:15px;font-weight:600;margin:4px 0 0 0;">${data.quantity} units</p>
                  </td>
                </tr>
              </table>
              ${data.reviewNotes ? `
              <div style="margin-top:12px;padding-top:12px;border-top:1px solid #e2e8f0;">
                <p style="color:#94a3b8;font-size:12px;text-transform:uppercase;margin:0;">Review Notes</p>
                <p style="color:#1e293b;font-size:14px;margin:4px 0 0 0;">${data.reviewNotes}</p>
              </div>` : ''}
            </td>
          </tr>
        </table>

        <p style="color:#64748b;font-size:14px;line-height:1.6;margin:0;">
          A purchasing officer can now create a purchase order based on this approved request.
        </p>
      `),
    };
  },

  purchaseRequestRejected(data: {
    requestNumber: string;
    productName: string;
    quantity: number;
    recipientName: string;
    reviewNotes: string;
  }) {
    return {
      subject: `❌ Purchase Request ${data.requestNumber} Rejected`,
      html: baseLayout(`
        <p style="color:#1e293b;font-size:16px;margin:0 0 8px 0;">Hello <strong>${data.recipientName}</strong>,</p>
        <p style="color:#64748b;font-size:14px;margin:0 0 24px 0;line-height:1.6;">
          Your purchase request has been reviewed and was not approved at this time.
        </p>

        <table width="100%" cellpadding="0" cellspacing="0" style="background-color:#fef2f2;border-radius:12px;border-left:4px solid #ef4444;margin-bottom:24px;">
          <tr>
            <td style="padding:16px 20px;">
              <p style="color:#ef4444;font-size:13px;font-weight:700;text-transform:uppercase;letter-spacing:1px;margin:0 0 4px 0;">REJECTED</p>
              <p style="color:#1e293b;font-size:18px;font-weight:600;margin:0;">${data.requestNumber}</p>
            </td>
          </tr>
        </table>

        <table width="100%" cellpadding="0" cellspacing="0" style="background-color:#f8fafc;border-radius:12px;margin-bottom:24px;">
          <tr>
            <td style="padding:20px;">
              <table width="100%" cellpadding="0" cellspacing="0">
                <tr>
                  <td width="50%" style="padding:8px 0;">
                    <p style="color:#94a3b8;font-size:12px;text-transform:uppercase;margin:0;">Product</p>
                    <p style="color:#1e293b;font-size:15px;font-weight:600;margin:4px 0 0 0;">${data.productName}</p>
                  </td>
                  <td width="50%" style="padding:8px 0;">
                    <p style="color:#94a3b8;font-size:12px;text-transform:uppercase;margin:0;">Quantity</p>
                    <p style="color:#1e293b;font-size:15px;font-weight:600;margin:4px 0 0 0;">${data.quantity} units</p>
                  </td>
                </tr>
              </table>
              <div style="margin-top:12px;padding-top:12px;border-top:1px solid #e2e8f0;">
                <p style="color:#94a3b8;font-size:12px;text-transform:uppercase;margin:0;">Reason for Rejection</p>
                <p style="color:#1e293b;font-size:14px;margin:4px 0 0 0;">${data.reviewNotes}</p>
              </div>
            </td>
          </tr>
        </table>

        <p style="color:#64748b;font-size:14px;line-height:1.6;margin:0;">
          You may modify and resubmit the request if needed. Contact the administrator for further details.
        </p>
      `),
    };
  },

  supplierOrderNotification(data: {
    orderNumber: string;
    supplierName: string;
    items: { productName: string; quantity: number; unitPrice: number }[];
    totalAmount: number;
    expectedDelivery?: string;
  }) {
    const itemRows = data.items.map((item) => `
      <tr>
        <td style="padding:10px 12px;border-bottom:1px solid #e2e8f0;color:#1e293b;font-size:13px;">${item.productName}</td>
        <td style="padding:10px 12px;border-bottom:1px solid #e2e8f0;color:#1e293b;font-size:13px;text-align:center;">${item.quantity}</td>
        <td style="padding:10px 12px;border-bottom:1px solid #e2e8f0;color:#1e293b;font-size:13px;text-align:right;">Rs ${item.unitPrice.toLocaleString()}</td>
        <td style="padding:10px 12px;border-bottom:1px solid #e2e8f0;color:#1e293b;font-size:13px;text-align:right;font-weight:600;">Rs ${(item.quantity * item.unitPrice).toLocaleString()}</td>
      </tr>
    `).join('');

    return {
      subject: `📦 New Purchase Order ${data.orderNumber} - Action Required`,
      html: baseLayout(`
        <p style="color:#1e293b;font-size:16px;margin:0 0 8px 0;">Hello <strong>${data.supplierName}</strong>,</p>
        <p style="color:#64748b;font-size:14px;margin:0 0 24px 0;line-height:1.6;">
          A new purchase order has been placed with your company. Please review the details below and confirm delivery.
        </p>

        <table width="100%" cellpadding="0" cellspacing="0" style="background-color:#eff6ff;border-radius:12px;border-left:4px solid #2563eb;margin-bottom:24px;">
          <tr>
            <td style="padding:16px 20px;">
              <p style="color:#2563eb;font-size:13px;font-weight:700;text-transform:uppercase;letter-spacing:1px;margin:0 0 4px 0;">NEW PURCHASE ORDER</p>
              <p style="color:#1e293b;font-size:18px;font-weight:600;margin:0;">${data.orderNumber}</p>
              ${data.expectedDelivery ? `<p style="color:#64748b;font-size:13px;margin:6px 0 0 0;">Expected Delivery: <strong>${data.expectedDelivery}</strong></p>` : ''}
            </td>
          </tr>
        </table>

        <!-- Items Table -->
        <table width="100%" cellpadding="0" cellspacing="0" style="border:1px solid #e2e8f0;border-radius:12px;overflow:hidden;margin-bottom:24px;">
          <tr style="background-color:#f8fafc;">
            <th style="padding:10px 12px;text-align:left;color:#64748b;font-size:12px;text-transform:uppercase;font-weight:600;">Product</th>
            <th style="padding:10px 12px;text-align:center;color:#64748b;font-size:12px;text-transform:uppercase;font-weight:600;">Qty</th>
            <th style="padding:10px 12px;text-align:right;color:#64748b;font-size:12px;text-transform:uppercase;font-weight:600;">Unit Price</th>
            <th style="padding:10px 12px;text-align:right;color:#64748b;font-size:12px;text-transform:uppercase;font-weight:600;">Total</th>
          </tr>
          ${itemRows}
          <tr style="background-color:#f8fafc;">
            <td colspan="3" style="padding:12px;text-align:right;font-weight:700;color:#1e293b;font-size:14px;">Grand Total</td>
            <td style="padding:12px;text-align:right;font-weight:700;color:#2563eb;font-size:16px;">Rs ${data.totalAmount.toLocaleString()}</td>
          </tr>
        </table>

        <p style="color:#64748b;font-size:14px;line-height:1.6;margin:0;">
          Please confirm receipt of this order and provide an estimated delivery date if not already specified. Contact us for any queries.
        </p>
      `),
    };
  },
};
