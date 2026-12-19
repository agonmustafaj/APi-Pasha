import { CONTACT, PRODUCTS, formatPrice } from "../src/products.js";

export const DEFAULT_GMAIL_USER = "agon.mustafaj.shmlg@gmail.com";
export const OWNER_EMAIL = "api.pasha03@gmail.com";
export const ORDER_EMAIL_PATH = "/api/order-email";

const MAX_BODY_BYTES = 32_768;
const MAX_ITEMS = 40;

function cleanText(value, max) {
  return String(value || "")
    .trim()
    .replace(/\s+/g, " ")
    .slice(0, max);
}

function json(status, body) {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "no-store",
    },
  });
}

function productById(id) {
  return PRODUCTS.find((product) => product.id === id);
}

function hasPrice(product) {
  return product && product.price !== null && product.price !== undefined;
}

function photoUrl(image, origin) {
  const value = String(image || "").trim();
  if (!value) return "";
  if (/^https?:\/\//i.test(value)) return value;
  const path = value.startsWith("/") ? value : `/${value}`;
  const base = String(origin || CONTACT.siteUrl || "").replace(/\/$/, "");
  return base ? `${base}${path}` : path;
}

export function gmailConfig(env) {
  const user = cleanText(env?.GMAIL_USER, 120) || DEFAULT_GMAIL_USER;
  const pass = String(env?.GMAIL_APP_PASSWORD || "").replace(/\s+/g, "");
  return {
    user,
    pass,
    ready: Boolean(pass),
  };
}

export function validateOrderPayload(payload) {
  if (!payload || typeof payload !== "object") {
    return { error: "Porosia nuk është e vlefshme." };
  }

  const id = cleanText(payload.id, 40);
  const customerName = cleanText(payload.customerName, 80);
  const phone = cleanText(payload.phone, 30);
  const address = cleanText(payload.address, 200);
  const location = cleanText(payload.location, 80);
  const items = Array.isArray(payload.items) ? payload.items : [];

  if (!/^AP-\d{8}-[A-F0-9]{6}$/.test(id)) {
    return { error: "Numri i porosisë nuk është i vlefshëm." };
  }
  if (customerName.length < 2 || !/^[+0-9 ()-]{6,30}$/.test(phone) || address.length < 5 || location.length < 2) {
    return { error: "Plotësoni emrin, telefonin, adresën dhe vendndodhjen." };
  }
  if (!items.length || items.length > MAX_ITEMS) {
    return { error: "Shporta është bosh." };
  }

  const resolved = [];
  for (const item of items) {
    const qty = Number(item?.qty);
    const product = productById(String(item?.productId || item?.id || ""));
    if (!product || !hasPrice(product) || !Number.isInteger(qty) || qty < 1 || qty > 99) {
      return { error: "Një produkt në porosi nuk është i vlefshëm." };
    }
    resolved.push({
      productId: product.id,
      name: product.name,
      size: product.size,
      price: product.price,
      qty,
      image: product.image,
      offer: product.offer || "",
    });
  }

  return {
    order: {
      id,
      customerName,
      phone,
      address,
      location,
      paymentMethod: "cash_on_delivery",
      total: resolved.reduce((sum, item) => sum + item.price * item.qty, 0),
      items: resolved,
    },
  };
}

const EMAIL_FONT = "Arial, Helvetica, sans-serif";
const EMAIL_NAVY = "#142447";
const EMAIL_TEXT = "#1a2744";
const EMAIL_MUTED = "#5c677a";
const EMAIL_LINE = "#e4e0d6";
const EMAIL_CREAM = "#f6f4ef";
const EMAIL_HEAD = "#142447";

function productLabel(item) {
  return `${item.name} (${item.size})`;
}

function detailRow(label, value) {
  return `<tr>
          <td width="120" style="width:120px;padding:6px 12px 6px 0;color:${EMAIL_MUTED};font-size:13px;white-space:nowrap;vertical-align:top;">${escapeHtml(label)}</td>
          <td style="padding:6px 0;color:${EMAIL_TEXT};font-size:14px;vertical-align:top;">${escapeHtml(value)}</td>
        </tr>`;
}

export function formatOrderEmail(order, origin) {
  const lines = order.items.flatMap((item, index) => {
    const photo = photoUrl(item.image, origin);
    const block = [
      `${index + 1}. ${productLabel(item)}`,
      `   Sasia: ${item.qty}`,
      `   Shuma: ${formatPrice(item.price * item.qty)}`,
    ];
    if (photo) block.push(`   Foto: ${photo}`);
    return block;
  });

  const text = [
    `Porosi e re: ${order.id}`,
    "",
    `Klienti: ${order.customerName}`,
    `Telefoni: ${order.phone}`,
    `Adresa: ${order.address}`,
    `Vendndodhja: ${order.location}`,
    "Pagesa: Para në dorëzim",
    "",
    "Produktet:",
    ...lines,
    "",
    `Gjithsej: ${formatPrice(order.total)}`,
  ].join("\n");

  const itemRows = order.items
    .map((item, index) => {
      const photo = photoUrl(item.image, origin);
      const stripe = index % 2 === 0 ? "#ffffff" : EMAIL_CREAM;
      const photoCell = photo
        ? `<a href="${escapeHtml(photo)}" style="color:${EMAIL_NAVY};text-decoration:none;">
              <img src="${escapeHtml(photo)}" alt="${escapeHtml(productLabel(item))}" width="64" height="64" style="display:block;width:64px;height:64px;object-fit:cover;border:1px solid ${EMAIL_LINE};border-radius:8px;" />
            </a>
            <div style="margin-top:6px;"><a href="${escapeHtml(photo)}" style="color:${EMAIL_NAVY};font-size:12px;">Hap foton</a></div>`
        : "—";
      return `<tr>
          <td style="padding:12px;border-bottom:1px solid ${EMAIL_LINE};background:${stripe};color:${EMAIL_TEXT};font-size:14px;vertical-align:middle;">${escapeHtml(productLabel(item))}</td>
          <td width="72" style="width:72px;padding:12px 8px;border-bottom:1px solid ${EMAIL_LINE};background:${stripe};color:${EMAIL_TEXT};font-size:14px;text-align:center;vertical-align:middle;white-space:nowrap;">${item.qty}</td>
          <td width="96" style="width:96px;padding:12px 8px;border-bottom:1px solid ${EMAIL_LINE};background:${stripe};color:${EMAIL_TEXT};font-size:14px;text-align:right;vertical-align:middle;white-space:nowrap;">${escapeHtml(formatPrice(item.price * item.qty))}</td>
          <td width="108" style="width:108px;padding:12px 8px 12px 16px;border-bottom:1px solid ${EMAIL_LINE};background:${stripe};vertical-align:middle;">${photoCell}</td>
        </tr>`;
    })
    .join("");

  const html = `<!DOCTYPE html>
<html lang="sq">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>Porosi e re ${escapeHtml(order.id)} — APIPASHA</title>
</head>
<body style="margin:0;padding:0;background:${EMAIL_CREAM};">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background:${EMAIL_CREAM};">
    <tr>
      <td align="center" style="padding:24px 12px;">
        <table role="presentation" width="640" cellpadding="0" cellspacing="0" border="0" style="width:100%;max-width:640px;background:#ffffff;border:1px solid ${EMAIL_LINE};">
          <tr>
            <td style="padding:20px 24px;background:${EMAIL_NAVY};color:#ffffff;font-family:${EMAIL_FONT};">
              <div style="font-size:12px;letter-spacing:0.08em;text-transform:uppercase;color:#f5b400;">APIPASHA</div>
              <div style="margin-top:6px;font-size:22px;font-weight:bold;">Porosi e re</div>
              <div style="margin-top:4px;font-size:14px;color:#d7deea;">${escapeHtml(order.id)}</div>
            </td>
          </tr>
          <tr>
            <td style="padding:20px 24px 8px;font-family:${EMAIL_FONT};">
              <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">
                ${detailRow("Klienti", order.customerName)}
                ${detailRow("Telefoni", order.phone)}
                ${detailRow("Adresa", order.address)}
                ${detailRow("Vendndodhja", order.location)}
                ${detailRow("Pagesa", "Para në dorëzim")}
              </table>
            </td>
          </tr>
          <tr>
            <td style="padding:8px 24px 20px;font-family:${EMAIL_FONT};">
              <div style="margin:0 0 10px;color:${EMAIL_NAVY};font-size:15px;font-weight:bold;">Produktet</div>
              <table width="100%" cellpadding="0" cellspacing="0" border="0" style="width:100%;border-collapse:collapse;border:1px solid ${EMAIL_LINE};">
                <thead>
                  <tr>
                    <th align="left" style="padding:10px 12px;background:${EMAIL_HEAD};color:#ffffff;font-size:12px;font-weight:bold;text-align:left;">Produkti</th>
                    <th align="center" width="72" style="width:72px;padding:10px 8px;background:${EMAIL_HEAD};color:#ffffff;font-size:12px;font-weight:bold;text-align:center;">Sasia</th>
                    <th align="right" width="96" style="width:96px;padding:10px 8px;background:${EMAIL_HEAD};color:#ffffff;font-size:12px;font-weight:bold;text-align:right;">Shuma</th>
                    <th align="left" width="108" style="width:108px;padding:10px 8px 10px 16px;background:${EMAIL_HEAD};color:#ffffff;font-size:12px;font-weight:bold;text-align:left;">Foto</th>
                  </tr>
                </thead>
                <tbody>${itemRows}</tbody>
                <tfoot>
                  <tr>
                    <td colspan="2" style="padding:12px;background:${EMAIL_CREAM};color:${EMAIL_NAVY};font-size:14px;font-weight:bold;">Gjithsej</td>
                    <td style="padding:12px 8px;background:${EMAIL_CREAM};color:${EMAIL_NAVY};font-size:14px;font-weight:bold;text-align:right;white-space:nowrap;">${escapeHtml(formatPrice(order.total))}</td>
                    <td style="padding:12px 8px 12px 16px;background:${EMAIL_CREAM};"></td>
                  </tr>
                </tfoot>
              </table>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;

  return {
    to: OWNER_EMAIL,
    subject: `Porosi e re ${order.id} — APIPASHA`,
    text,
    html,
  };
}

function escapeHtml(value) {
  return String(value ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

export async function handleOrderEmail(request, env, sendMail) {
  if (request.method !== "POST") {
    return json(405, { ok: false, error: "method_not_allowed", message: "Përdorni POST." });
  }

  const contentLength = Number(request.headers.get("content-length") || 0);
  if (contentLength > MAX_BODY_BYTES) {
    return json(413, { ok: false, error: "payload_too_large", message: "Porosia është shumë e madhe." });
  }

  let payload;
  try {
    const raw = await request.text();
    if (raw.length > MAX_BODY_BYTES) {
      return json(413, { ok: false, error: "payload_too_large", message: "Porosia është shumë e madhe." });
    }
    payload = raw ? JSON.parse(raw) : null;
  } catch {
    return json(400, { ok: false, error: "invalid_json", message: "Porosia nuk është e vlefshme." });
  }

  const parsed = validateOrderPayload(payload);
  if (parsed.error) {
    return json(400, { ok: false, error: "invalid_order", message: parsed.error });
  }

  const config = gmailConfig(env);
  if (!config.ready) {
    console.error(
      JSON.stringify({
        message: "order email skipped",
        orderId: parsed.order.id,
        reason: "missing_gmail_config",
      })
    );
    return json(503, {
      ok: false,
      error: "missing_gmail_config",
      message: "Email-i nuk u dërgua sepse konfigurimi i Gmail mungon.",
    });
  }

  const origin = new URL(request.url).origin;
  const mail = formatOrderEmail(parsed.order, origin);

  try {
    await sendMail({
      user: config.user,
      pass: config.pass,
      from: config.user,
      to: mail.to,
      subject: mail.subject,
      text: mail.text,
      html: mail.html,
    });
    console.log(JSON.stringify({ message: "order email sent", orderId: parsed.order.id }));
    return json(200, { ok: true, status: "sent" });
  } catch (error) {
    console.error(
      JSON.stringify({
        message: "order email failed",
        orderId: parsed.order.id,
        reason: error instanceof Error && /^smtp_\d+$/.test(error.message) ? error.message : "send_failed",
      })
    );
    return json(502, {
      ok: false,
      error: "email_failed",
      message: "Email-i nuk u dërgua.",
    });
  }
}
