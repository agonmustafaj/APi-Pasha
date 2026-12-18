function clean(value) {
  return String(value || "").trim();
}

const DEFAULT_OWNER_EMAIL = "agon.mustafaj.shmlg@gmail.com";

export function whatsappDisplay(number) {
  const digits = String(number || "").replace(/\D/g, "");
  if (digits.startsWith("383") && digits.length === 11) {
    return `+383 ${digits.slice(3, 5)} ${digits.slice(5, 8)} ${digits.slice(8)}`;
  }
  return digits ? `+${digits}` : "";
}

export function loadConfig() {
  const ownerEmail = clean(process.env.OWNER_EMAIL) || DEFAULT_OWNER_EMAIL;
  const whatsappRaw = clean(process.env.WHATSAPP_NUMBER);
  const whatsappNumber = whatsappRaw.replace(/[^\d]/g, "");
  const instagramUrl = clean(process.env.INSTAGRAM_URL);
  const siteUrl = clean(process.env.SITE_URL).replace(/\/$/, "");
  const smtpHost = clean(process.env.SMTP_HOST);

  const placeholders = {
    ownerEmail: !ownerEmail || ownerEmail === "owner@example.com",
    whatsappNumber: !whatsappNumber || /x/i.test(whatsappRaw) || whatsappNumber.length < 8,
    instagramUrl: Boolean(instagramUrl) && instagramUrl.includes("YOUR_HANDLE"),
    siteUrl: !siteUrl || siteUrl.includes("YOUR_DOMAIN"),
    smtp: !smtpHost,
  };

  return {
    ownerEmail: placeholders.ownerEmail ? "" : ownerEmail,
    whatsappNumber: placeholders.whatsappNumber ? "" : whatsappNumber,
    instagramUrl: placeholders.instagramUrl ? "" : instagramUrl,
    siteUrl: placeholders.siteUrl ? "" : siteUrl,
    smtp: {
      host: smtpHost,
      port: Number(process.env.SMTP_PORT || 587),
      user: clean(process.env.SMTP_USER),
      pass: clean(process.env.SMTP_PASS),
      from: clean(process.env.SMTP_FROM) || ownerEmail,
    },
    placeholders,
    missing: [
      placeholders.ownerEmail ? "OWNER_EMAIL" : null,
      placeholders.smtp ? "SMTP_HOST" : null,
      placeholders.siteUrl ? "SITE_URL" : null,
    ].filter(Boolean),
  };
}
