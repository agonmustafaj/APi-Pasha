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
for (const needle of [
  sample.id,
  "Mjaltë bagremi",
  "× 2",
  "28,00 €",
  sample.customerName,
  sample.phone,
  sample.address,
  sample.location,
  "Para në dorëzim",
  "https://api-pasha.agonmustafaj01.workers.dev/images/mjalt-bagremi.jpg",
]) {
  assert.match(mail.text, new RegExp(needle.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")));
}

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
