import crypto from "node:crypto";

function clean(value) {
  return String(value || "").trim();
}

export function loadConfig() {
  const adminPassword = clean(process.env.ADMIN_PASSWORD);
  const ownerEmail = clean(process.env.OWNER_EMAIL);
  const whatsappRaw = clean(process.env.WHATSAPP_NUMBER);
  const whatsappNumber = whatsappRaw.replace(/[^\d]/g, "");
  const instagramUrl = clean(process.env.INSTAGRAM_URL);
  const siteUrl = clean(process.env.SITE_URL).replace(/\/$/, "");
  const sessionSecret = clean(process.env.SESSION_SECRET) || crypto.randomBytes(32).toString("hex");
  const smtpHost = clean(process.env.SMTP_HOST);

  const placeholders = {
    adminPassword: !adminPassword || adminPassword === "change-me",
    ownerEmail: !ownerEmail || ownerEmail === "owner@example.com",
    whatsappNumber: !whatsappNumber || /x/i.test(whatsappRaw) || whatsappNumber.length < 8,
    instagramUrl: Boolean(instagramUrl) && instagramUrl.includes("YOUR_HANDLE"),
    siteUrl: !siteUrl || siteUrl.includes("YOUR_DOMAIN"),
    smtp: !smtpHost,
  };

  return {
    adminPassword: placeholders.adminPassword ? "" : adminPassword,
    ownerEmail: placeholders.ownerEmail ? "" : ownerEmail,
    whatsappNumber: placeholders.whatsappNumber ? "" : whatsappNumber,
    instagramUrl: placeholders.instagramUrl ? "" : instagramUrl,
    siteUrl: placeholders.siteUrl ? "" : siteUrl,
    sessionSecret,
    sessionSecretGenerated: !clean(process.env.SESSION_SECRET),
    smtp: {
      host: smtpHost,
      port: Number(process.env.SMTP_PORT || 587),
      user: clean(process.env.SMTP_USER),
      pass: clean(process.env.SMTP_PASS),
      from: clean(process.env.SMTP_FROM) || ownerEmail,
    },
    placeholders,
    missing: [
      placeholders.adminPassword ? "ADMIN_PASSWORD" : null,
      placeholders.ownerEmail ? "OWNER_EMAIL" : null,
      placeholders.instagramUrl ? "INSTAGRAM_URL" : null,
      placeholders.siteUrl ? "SITE_URL" : null,
      placeholders.smtp ? "SMTP_HOST" : null,
    ].filter(Boolean),
  };
}
