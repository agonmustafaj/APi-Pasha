import path from "node:path";
import { fileURLToPath } from "node:url";
import nodemailer from "nodemailer";
import { uploadDir } from "./db.js";
import { formatOrderHtml, formatOrderMessage, orderImageAttachments } from "./order-message.js";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

export async function sendOrderEmail(config, order) {
  if (!config.ownerEmail) return "skipped_missing_owner_email";
  if (!config.smtp.host) return "skipped_missing_smtp";

  const transporter = nodemailer.createTransport({
    host: config.smtp.host,
    port: config.smtp.port,
    secure: config.smtp.port === 465,
    auth: config.smtp.user ? { user: config.smtp.user, pass: config.smtp.pass } : undefined,
  });

  const attachments = orderImageAttachments(order, root, uploadDir);
  await transporter.sendMail({
    from: config.smtp.from || config.ownerEmail,
    to: config.ownerEmail,
    subject: `Porosi e re ${order.id} — APIPASHA`,
    text: formatOrderMessage(order),
    html: formatOrderHtml(order, attachments),
    attachments,
  });

  return "sent";
}
