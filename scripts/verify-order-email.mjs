import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { handleOrderEmail, formatOrderEmail, validateOrderPayload, gmailConfig } from "../worker/order-email.js";

const sample = {
  id: "AP-20261219-A1B2C3",
  customerName: "Arta Berisha",
  phone: "049111222",
  address: "Rruga e Dëshmorëve 12",
  location: "Klinë",
  items: [{ productId: "mjalt-bagremi", qty: 2 }],
};

function repoFiles() {
  return [
    "README.md",
    ".env.example",
    "wrangler.jsonc",
    "src/main.js",
    "worker/index.js",
    "worker/order-email.js",
    "worker/gmail-smtp.js",
    "server/index.js",
    "server/gmail-mail.js",
  ];
}

assert.equal(gmailConfig({}).ready, false);
assert.equal(gmailConfig({ GMAIL_USER: "" }).user, "agon.mustafaj.shmlg@gmail.com");

const parsed = validateOrderPayload(sample);
assert.equal(parsed.order.total, 28);
assert.equal(parsed.order.items[0].qty, 2);

const mail = formatOrderEmail(parsed.order, "https://api-pasha.agonmustafaj01.workers.dev");
const photoUrl = "https://api-pasha.agonmustafaj01.workers.dev/images/mjalt-bagremi.jpg";
for (const needle of [
  sample.id,
  "Mjaltë bagremi",
  "Sasia: 2",
  "28,00 €",
  sample.customerName,
  sample.phone,
  sample.address,
  sample.location,
  "Para në dorëzim",
  photoUrl,
]) {
  assert.match(mail.text, new RegExp(needle.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")));
}

assert.match(mail.html, /<!DOCTYPE html>/i);
assert.match(mail.html, /<table[\s\S]*<thead>[\s\S]*Produkti[\s\S]*Sasia[\s\S]*Shuma[\s\S]*Foto[\s\S]*<\/thead>/);
assert.match(mail.html, /<tbody>[\s\S]*Mjaltë bagremi \(1 kg\)[\s\S]*<\/tbody>/);
assert.match(mail.html, />2</);
assert.match(mail.html, /28,00 €/);
assert.match(mail.html, new RegExp(`href="${photoUrl.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}"`));
assert.match(mail.html, /Hap foton/);
assert.match(mail.html, /Klienti/);
assert.match(mail.html, /Telefoni/);
assert.match(mail.html, /Adresa/);
assert.match(mail.html, /Vendndodhja/);
assert.match(mail.html, /Para në dorëzim/);
assert.match(mail.html, /Gjithsej/);
assert.equal(mail.html.includes(photoUrl) && !mail.html.includes(`>${photoUrl}<`), true);
assert.doesNotMatch(mail.text, /Produkti\s+Sasia\s+Shuma\s+Foto/);

let sent = false;
const missing = await handleOrderEmail(
  new Request("https://example.test/api/order-email", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(sample),
  }),
  {},
  async () => {
    sent = true;
  }
);
assert.equal(missing.status, 503);
assert.equal((await missing.json()).error, "missing_gmail_config");
assert.equal(sent, false);

for (const file of repoFiles()) {
  const text = readFileSync(new URL(`../${file}`, import.meta.url), "utf8");
  assert.equal(text.includes("GMAIL_APP_PASSWORD=" + "not-a-real-secret"), false);
  assert.doesNotMatch(text, /GMAIL_APP_PASSWORD\s*[:=]\s*["'][^"']+["']/);
}

console.log("order email checks passed");
