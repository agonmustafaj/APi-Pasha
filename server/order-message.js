import fs from "node:fs";
import path from "node:path";

export function formatOrderMessage(order) {
  const lines = order.items.map((item) => {
    const unit = Number(item.price).toFixed(2);
    const line = (item.price * item.qty).toFixed(2);
    return `- ${item.name} (${item.size}) x ${item.qty} × ${unit} EUR = ${line} EUR`;
  });

  return [
    `Porosi e re: ${order.id}`,
    `Klienti: ${order.customerName}`,
    `Telefoni: ${order.phone}`,
    `Adresa: ${order.address}`,
    `Vendndodhja: ${order.location}`,
    "Pagesa: Para në dorëzim",
    "",
    "Produktet:",
    ...lines,
    "",
    `Gjithsej: ${Number(order.total).toFixed(2)} EUR`,
    "",
    "Fotot e produkteve janë bashkëngjitur në këtë email.",
  ].join("\n");
}

function localImagePath(image, root, uploadDir) {
  const value = String(image || "");
  if (value.startsWith("/images/")) return path.join(root, "public", value);
  if (value.startsWith("/uploads/")) return path.join(uploadDir, path.basename(value));
  return "";
}

export function orderImageAttachments(order, root, uploadDir) {
  return order.items.flatMap((item, index) => {
    const filePath = localImagePath(item.image, root, uploadDir);
    if (!filePath || !fs.existsSync(filePath)) return [];
    const extension = path.extname(filePath) || ".jpg";
    return [
      {
        filename: `${index + 1}-${item.name.replace(/[^\p{L}\p{N}]+/gu, "-")}${extension}`,
        path: filePath,
        cid: `product-${index}@apipasha`,
      },
    ];
  });
}

export function formatOrderHtml(order, attachments) {
  const rows = order.items
    .map((item, index) => {
      const attachment = attachments.find((entry) => entry.cid === `product-${index}@apipasha`);
      const photo = attachment ? `<img src="cid:${attachment.cid}" alt="" width="96" />` : "";
      return `<tr>
        <td>${photo}</td>
        <td>${escapeHtml(item.name)} (${escapeHtml(item.size)})<br />${item.qty} × ${Number(item.price).toFixed(2)} EUR</td>
        <td>${(item.price * item.qty).toFixed(2)} EUR</td>
      </tr>`;
    })
    .join("");

  return `<p><strong>Porosi e re:</strong> ${escapeHtml(order.id)}</p>
    <p>${escapeHtml(order.customerName)} · ${escapeHtml(order.phone)}<br />
    ${escapeHtml(order.address)}, ${escapeHtml(order.location)}<br />
    Pagesa: Para në dorëzim</p>
    <table>${rows}</table>
    <p><strong>Gjithsej:</strong> ${Number(order.total).toFixed(2)} EUR</p>`;
}

function escapeHtml(value) {
  return String(value ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;");
}
