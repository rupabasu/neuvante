import type { Order, OrderItem } from "@/actions/orders";
import jsPDF from "jspdf";

function fmt(n: number | string) {
  return `৳ ${Number(n).toLocaleString("en-BD", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

function fmtDate(dateStr: string) {
  try {
    return new Date(dateStr).toLocaleDateString("en-US", {
      day: "numeric",
      month: "long",
      year: "numeric",
    });
  } catch {
    return dateStr;
  }
}

function fmtOrderId(id: string) {
  return id.startsWith("ORD-") ? id : `ORD-${id.slice(0, 8).toUpperCase()}`;
}

export async function generateInvoicePdf(params: {
  order: Order;
  items: OrderItem[];
  customerName: string;
  customerPhone: string;
  customerEmail: string;
  shippingAddress: string;
  deliveryCharge: number;
  discountApplied: number;
  amountPaid: number;
  couponCode: string;
  subtotal: number;
  amountPayable: number;
  dueAmount: number;
  paymentType: string;
  paymentMethod: string;
  bkashNumber: string;
  trxId: string;
  siteName?: string;
  siteSlogan?: string;
  siteAddress?: string;
  sitePhone?: string;
  siteEmail?: string;
}) {
  const {
    order,
    items,
    customerName,
    customerPhone,
    customerEmail,
    shippingAddress,
    deliveryCharge,
    discountApplied,
    amountPaid,
    couponCode,
    subtotal,
    amountPayable,
    dueAmount,
    paymentType,
    paymentMethod,
    bkashNumber,
    trxId,
    siteName = "NEUVANTE",
    siteSlogan = "Premium Fragrances",
    siteAddress = "Dhaka, Bangladesh",
    sitePhone = "+880 1700-000000",
    siteEmail = "support@neuvante.com",
  } = params;

  // ── Load Bengali font via FontFace API so the browser uses it during rendering ──
  const FONT_FAMILY = "HindSiliguriInvoice";
  const fontAlreadyLoaded = [...document.fonts].some(
    (f) => f.family === FONT_FAMILY,
  );
  if (!fontAlreadyLoaded) {
    try {
      const regularFace = new FontFace(
        FONT_FAMILY,
        "url(https://fonts.gstatic.com/s/hindsiliguri/v12/ujUI-KpqnBKMxsDs2DkMdZTe.woff2)",
      );
      const boldFace = new FontFace(
        FONT_FAMILY,
        "url(https://fonts.gstatic.com/s/hindsiliguri/v12/ujUI-KpqnBKMxsDs2DkMdZTe.woff2)",
        { weight: "700" },
      );
      const [r, b] = await Promise.all([regularFace.load(), boldFace.load()]);
      document.fonts.add(r);
      document.fonts.add(b);
    } catch {
      // font load failed — browser will fall back to system sans-serif
    }
  }
  await document.fonts.ready;

  const mfsLabel =
    paymentMethod === "BKASH"
      ? "bKash"
      : paymentMethod === "NAGAD"
        ? "Nagad"
        : paymentMethod === "ROCKET"
          ? "Rocket"
          : "MFS";
  const isMfs = ["MFS", "BKASH", "NAGAD", "ROCKET"].includes(paymentMethod);

  const itemsHtml = items
    .map(
      (item, idx) => `
    <tr style="border-bottom:1px solid #e5e7eb;background:${idx % 2 === 0 ? "#fff" : "#fafafa"}">
      <td style="padding:10px 6px;font-size:14px;color:#1f2937;line-height:1.5;">${item.productName}</td>
      <td style="padding:10px 6px;font-size:14px;color:#1f2937;text-align:center;">${item.quantity}</td>
      <td style="padding:10px 6px;font-size:14px;color:#1f2937;text-align:right;white-space:nowrap;">${fmt(item.price)}</td>
      <td style="padding:10px 6px;font-size:14px;color:#111827;font-weight:700;text-align:right;white-space:nowrap;">${fmt(Number(item.price) * item.quantity)}</td>
    </tr>`,
    )
    .join("");

  const invoiceEl = document.createElement("div");
  invoiceEl.id = "invoice-render";
  invoiceEl.style.cssText = [
    "position:fixed",
    "left:-9999px",
    "top:0",
    "z-index:-9999",
    "width:794px",
    "background:#fff",
    "padding:48px 56px",
    `font-family:'${FONT_FAMILY}',sans-serif`,
    "font-size:12px",
    "line-height:1.5",
    "color:#111827",
  ].join(";");

  invoiceEl.innerHTML = `
    <!-- Header -->
    <div style="display:flex;justify-content:space-between;align-items:flex-start;margin-bottom:24px;">
      <div>
        <div style="font-size:20px;font-weight:800;color:#0f0f0f;letter-spacing:1.5px;">${siteName}</div>
        <div style="font-size:11px;color:#6b7280;margin-top:2px;">${siteSlogan}</div>
        <div style="font-size:10px;color:#9ca3af;margin-top:4px;">${siteAddress} &middot; ${sitePhone} &middot; ${siteEmail}</div>
      </div>
      <div style="font-size:36px;font-weight:800;color:#0f0f0f;letter-spacing:-1px;">Invoice</div>
    </div>

    <div style="border-top:1px solid #d1d5db;margin-bottom:24px;"></div>

    <!-- Billed To + Meta -->
    <div style="display:flex;justify-content:space-between;margin-bottom:28px;">
      <div>
        <div style="font-size:11px;font-weight:700;color:#0f0f0f;text-transform:uppercase;letter-spacing:0.5px;margin-bottom:6px;">Billed to</div>
        <div style="font-size:14px;font-weight:600;color:#1f2937;margin-bottom:3px;">${customerName}</div>
        <div style="font-size:12px;color:#4b5563;margin-bottom:2px;">${customerPhone}</div>
        ${customerEmail ? `<div style="font-size:12px;color:#4b5563;margin-bottom:2px;">${customerEmail}</div>` : ""}
        <div style="font-size:12px;color:#4b5563;max-width:280px;margin-top:4px;">${shippingAddress}</div>
      </div>
      <div style="text-align:right;">
        <div style="font-size:12px;font-weight:700;color:#0f0f0f;margin-bottom:4px;">Invoice No. ${fmtOrderId(order.id)}</div>
        <div style="font-size:12px;color:#4b5563;margin-bottom:2px;">${fmtDate(order.createdAt)}</div>
        <div style="font-size:11px;color:#6b7280;">Print Date: ${fmtDate(new Date().toISOString())}</div>
      </div>
    </div>

    <!-- Items Table -->
    <table style="width:100%;border-collapse:collapse;margin-bottom:20px;">
      <thead>
        <tr style="border-bottom:2px solid #111827;">
          <th style="padding:10px 6px;text-align:left;font-size:14px;font-weight:700;">Item</th>
          <th style="padding:10px 6px;text-align:center;font-size:14px;font-weight:700;">Qty</th>
          <th style="padding:10px 6px;text-align:right;font-size:14px;font-weight:700;">Unit Price</th>
          <th style="padding:10px 6px;text-align:right;font-size:14px;font-weight:700;">Total</th>
        </tr>
      </thead>
      <tbody>${itemsHtml}</tbody>
    </table>

    <!-- Totals -->
    <div style="display:flex;justify-content:flex-end;margin-bottom:28px;">
      <div style="min-width:280px;">
        <div style="display:flex;justify-content:space-between;padding:6px 0;font-size:14px;color:#4b5563;border-bottom:1px solid #f3f4f6;"><span>Items Subtotal</span><span>${fmt(subtotal)}</span></div>
        <div style="display:flex;justify-content:space-between;padding:6px 0;font-size:14px;color:#4b5563;border-bottom:1px solid #f3f4f6;"><span>Delivery Charge</span><span>${fmt(deliveryCharge)}</span></div>
        ${discountApplied > 0 ? `<div style="display:flex;justify-content:space-between;padding:6px 0;font-size:14px;color:#4b5563;border-bottom:1px solid #f3f4f6;"><span>Discount${couponCode ? ` (${couponCode})` : ""}</span><span>-${fmt(discountApplied)}</span></div>` : ""}
        <div style="display:flex;justify-content:space-between;padding:6px 0;font-size:14px;color:#4b5563;border-bottom:1px solid #f3f4f6;"><span>Amount Paid</span><span>${fmt(amountPaid)}</span></div>
        <div style="display:flex;justify-content:space-between;padding:10px 0;font-size:16px;font-weight:800;color:#0f0f0f;border-top:2px solid #111827;margin-top:4px;"><span>Amount Payable</span><span>${fmt(amountPayable)}</span></div>
      </div>
    </div>

    <!-- Payment -->
    <div style="margin-bottom:32px;">
      <div style="font-size:14px;font-weight:700;color:#0f0f0f;margin-bottom:8px;">Payment Information</div>
      <div style="font-size:13px;color:#4b5563;margin-bottom:3px;">Payment Status: ${paymentType}</div>
      <div style="font-size:13px;color:#4b5563;margin-bottom:3px;">Payment Method: ${paymentMethod}</div>
      ${isMfs && bkashNumber ? `<div style="font-size:13px;color:#4b5563;margin-bottom:3px;">${mfsLabel} Number: ${bkashNumber}</div>` : ""}
      ${isMfs && trxId ? `<div style="font-size:13px;color:#4b5563;">Transaction ID: ${trxId}</div>` : ""}
    </div>

    <div style="border-top:1px solid #d1d5db;margin-bottom:24px;"></div>

    <!-- Signatures -->
    <div style="display:flex;justify-content:space-between;margin-bottom:24px;">
      <div style="text-align:center;min-width:140px;">
        <div style="border-top:1px solid #9ca3af;padding-top:6px;font-size:12px;color:#6b7280;">Customer Signature</div>
      </div>
      <div style="text-align:center;min-width:140px;">
        <div style="border-top:1px solid #9ca3af;padding-top:6px;font-size:12px;color:#6b7280;">Authorized Signature</div>
      </div>
    </div>

    <!-- Footer -->
    <div style="text-align:center;font-size:12px;color:#9ca3af;font-style:italic;">
      This is a computer-generated invoice. Goods once sold cannot be returned.
    </div>
  `;

  document.body.appendChild(invoiceEl);

  try {
    const { default: html2canvas } = await import("html2canvas");

    const canvas = await html2canvas(invoiceEl, {
      scale: 2,
      useCORS: true,
      allowTaint: true,
      backgroundColor: "#ffffff",
      logging: false,
      onclone: (clonedDoc) => {
        // Remove ALL external stylesheets and <style> tags from the cloned document.
        // html2canvas cannot parse modern CSS color functions like lab() used by
        // Tailwind and other app styles. Our invoice uses only inline styles so this is safe.
        clonedDoc
          .querySelectorAll('link[rel="stylesheet"], style')
          .forEach((el) => el.remove());

        // Ensure the font family is applied in the cloned document
        const el = clonedDoc.getElementById("invoice-render");
        if (el) {
          (el as HTMLElement).style.fontFamily = `'${FONT_FAMILY}', sans-serif`;
        }
      },
    });

    const imgData = canvas.toDataURL("image/png");
    const pdf = new jsPDF({
      unit: "mm",
      format: "a4",
      orientation: "portrait",
    });
    const pdfW = pdf.internal.pageSize.getWidth();
    const pdfH = pdf.internal.pageSize.getHeight();
    const imgW = canvas.width;
    const imgH = canvas.height;
    const renderedH = pdfW * (imgH / imgW);

    if (renderedH <= pdfH) {
      pdf.addImage(imgData, "PNG", 0, 0, pdfW, renderedH);
    } else {
      // Multi-page support
      let srcY = 0;
      const pagePixelH = Math.floor(imgW * (pdfH / pdfW));
      let first = true;
      while (srcY < imgH) {
        if (!first) pdf.addPage();
        const sliceH = Math.min(pagePixelH, imgH - srcY);
        const sliceCanvas = document.createElement("canvas");
        sliceCanvas.width = imgW;
        sliceCanvas.height = sliceH;
        sliceCanvas
          .getContext("2d")
          ?.drawImage(canvas, 0, srcY, imgW, sliceH, 0, 0, imgW, sliceH);
        const sliceRenderedH = pdfW * (sliceH / imgW);
        pdf.addImage(
          sliceCanvas.toDataURL("image/png"),
          "PNG",
          0,
          0,
          pdfW,
          sliceRenderedH,
        );
        srcY += sliceH;
        first = false;
      }
    }

    pdf.save(`invoice-${fmtOrderId(order.id)}.pdf`);
  } finally {
    document.body.removeChild(invoiceEl);
  }
}
