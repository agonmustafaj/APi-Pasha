import nodemailer from "nodemailer";

export async function sendOrderEmail(config, order) {
  if (!config.ownerEmail) {
    return "skipped_missing_owner_email";
  }
  if (!config.smtp.host) {
    return "skipped_missing_smtp";
  }

  const transporter = nodemailer.createTransport({
    host: config.smtp.host,
    port: config.smtp.port,
    secure: config.smtp.port === 465,
    auth: config.smtp.user ? { user: config.smtp.user, pass: config.smtp.pass } : undefined,
  });

  const lines = order.items
    .map((item) => `- ${item.name} (${item.size}) × ${item.qty} = ${item.price * item.qty} EUR`)
    .join("\n");

  await transporter.sendMail({
    from: config.smtp.from || config.ownerEmail,
    to: config.ownerEmail,
    subject: `Porosi e re ${order.id} — APIPASHA`,
    text: [
      `Porosi e re: ${order.id}`,
      `Klienti: ${order.customerName}`,
      `Telefoni: ${order.phone}`,
      `Adresa: ${order.address}`,
      `Vendndodhja: ${order.location}`,
      `Pagesa: Para në dorëzim`,
      "",
      lines,
      "",
      `Gjithsej: ${order.total} EUR`,
    ].join("\n"),
  });

  return "sent";
}
