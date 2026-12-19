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

export function formatOrderEmail(order, origin) {
  const lines = order.items.flatMap((item) => {
    const photo = photoUrl(item.image, origin);
    const productLine = `- ${item.name} (${item.size}) × ${item.qty} × ${formatPrice(item.price)} = ${formatPrice(item.price * item.qty)}`;
    return photo ? [productLine, `  Foto: ${photo}`] : [productLine];
  });

  const text = [
    `Porosi e re: ${order.id}`,
    "",
    "Produktet:",
    ...lines,
    "",
    `Gjithsej: ${formatPrice(order.total)}`,
    `Klienti: ${order.customerName}`,
    `Telefoni: ${order.phone}`,
    `Adresa: ${order.address}`,
    `Vendndodhja: ${order.location}`,
    "Pagesa: Para në dorëzim",
  ].join("\n");

  const itemRows = order.items
    .map((item) => {
      const photo = photoUrl(item.image, origin);
      const photoCell = photo ? `<a href="${escapeHtml(photo)}">${escapeHtml(photo)}</a>` : "";
      return `<tr>
        <td>${escapeHtml(item.name)} (${escapeHtml(item.size)})</td>
        <td>${item.qty}</td>
        <td>${escapeHtml(formatPrice(item.price * item.qty))}</td>
        <td>${photoCell}</td>
      </tr>`;
    })
    .join("");

  const html = `<p><strong>Porosi e re:</strong> ${escapeHtml(order.id)}</p>
    <p>${escapeHtml(order.customerName)} · ${escapeHtml(order.phone)}<br />
    ${escapeHtml(order.address)}, ${escapeHtml(order.location)}<br />
    Pagesa: Para në dorëzim</p>
    <table>
      <thead><tr><th>Produkti</th><th>Sasia</th><th>Shuma</th><th>Foto</th></tr></thead>
      <tbody>${itemRows}</tbody>
    </table>
    <p><strong>Gjithsej:</strong> ${escapeHtml(formatPrice(order.total))}</p>`;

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
