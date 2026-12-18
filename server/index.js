import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import bcrypt from "bcryptjs";
import cookieParser from "cookie-parser";
import express from "express";
import rateLimit from "express-rate-limit";
import session from "express-session";
import helmet from "helmet";
import multer from "multer";
import sharp from "sharp";
import { createServer as createViteServer } from "vite";
import { CATEGORIES, CONTACT } from "../src/products.js";
import { loadConfig } from "./config.js";
import { db, mapProduct, uploadDir } from "./db.js";
import { sendOrderEmail } from "./mail.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(__dirname, "..");

function loadDotEnv() {
  const envPath = path.join(root, ".env");
  if (!fs.existsSync(envPath)) return;
  for (const line of fs.readFileSync(envPath, "utf8").split("\n")) {
    const match = line.match(/^([A-Z0-9_]+)=(.*)$/);
    if (match && process.env[match[1]] === undefined) process.env[match[1]] = match[2];
  }
}

loadDotEnv();

const isProd = process.env.NODE_ENV === "production";
const port = Number(process.env.PORT || 5173);
const config = loadConfig();
const adminPasswordHash = config.adminPassword ? bcrypt.hashSync(config.adminPassword, 12) : null;

const STATUSES = ["Pending", "Confirmed", "Processing", "Shipped", "Delivered", "Cancelled"];
const CATEGORY_LABELS = Object.fromEntries(
  CATEGORIES.filter((category) => category.id !== "all").map((category) => [category.id, category.label])
);

const app = express();
app.set("trust proxy", 1);
app.use(
  helmet({
    contentSecurityPolicy: isProd
      ? {
          directives: {
            defaultSrc: ["'self'"],
            scriptSrc: ["'self'"],
            styleSrc: ["'self'", "'unsafe-inline'", "https://fonts.googleapis.com"],
            fontSrc: ["'self'", "https://fonts.gstatic.com"],
            imgSrc: ["'self'", "data:", "blob:"],
            connectSrc: ["'self'"],
            frameSrc: ["https://www.google.com", "https://maps.google.com"],
            objectSrc: ["'none'"],
            baseUri: ["'self'"],
            formAction: ["'self'"],
          },
        }
      : false,
    crossOriginEmbedderPolicy: false,
  })
);
app.use(express.json({ limit: "200kb" }));
app.use(cookieParser());
app.use(
  session({
    name: "apipasha.sid",
    secret: config.sessionSecret,
    resave: false,
    saveUninitialized: false,
    cookie: {
      httpOnly: true,
      sameSite: "lax",
      secure: isProd,
      maxAge: 1000 * 60 * 60 * 8,
    },
  })
);

const loginLimiter = rateLimit({ windowMs: 15 * 60 * 1000, max: 20, standardHeaders: true, legacyHeaders: false });
const orderLimiter = rateLimit({ windowMs: 15 * 60 * 1000, max: 30, standardHeaders: true, legacyHeaders: false });

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 6 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    if (!file.mimetype.startsWith("image/")) cb(new Error("Lejohen vetëm imazhe."));
    else cb(null, true);
  },
});

function requireAdmin(req, res, next) {
  if (req.session?.admin) next();
  else res.status(401).json({ error: "Kërkohet hyrja e administratorit." });
}

function publicConfig() {
  return {
    whatsappNumber: config.whatsappNumber || CONTACT.whatsappNumber,
    whatsappDisplay: CONTACT.whatsappDisplay,
    instagramUrl: config.instagramUrl || CONTACT.instagramUrl,
    facebookUrl: CONTACT.facebookUrl,
    phones: CONTACT.phones,
    handle: CONTACT.handle,
    location: CONTACT.location,
    siteUrl: config.siteUrl,
    missing: config.missing.filter((name) => name !== "SESSION_SECRET" && name !== "INSTAGRAM_URL" && name !== "WHATSAPP_NUMBER"),
    adminConfigured: Boolean(adminPasswordHash),
  };
}

function cleanText(value, max) {
  return String(value || "").trim().replace(/\s+/g, " ").slice(0, max);
}

function validPhone(phone) {
  return /^[+0-9 ()-]{6,30}$/.test(phone);
}

function orderWithItems(id) {
  const order = db.prepare("SELECT * FROM orders WHERE id = ?").get(id);
  if (!order) return null;
  const items = db.prepare("SELECT product_id AS productId, name, size, price, qty, image, offer FROM order_items WHERE order_id = ?").all(id);
  return {
    id: order.id,
    status: order.status,
    customerName: order.customer_name,
    phone: order.phone,
    address: order.address,
    location: order.location,
    paymentMethod: order.payment_method,
    total: order.total,
    emailStatus: order.email_status,
    createdAt: order.created_at,
    updatedAt: order.updated_at,
    items,
  };
}

app.get("/api/health", (_req, res) => {
  res.json({ ok: true });
});

app.get("/api/config", (_req, res) => {
  res.json(publicConfig());
});

app.get("/api/products", (_req, res) => {
  const rows = db.prepare("SELECT * FROM products ORDER BY sort_order ASC, name ASC").all();
  res.json(rows.map(mapProduct));
});

app.post("/api/orders", orderLimiter, async (req, res) => {
  const customerName = cleanText(req.body?.customerName, 80);
  const phone = cleanText(req.body?.phone, 30);
  const address = cleanText(req.body?.address, 200);
  const location = cleanText(req.body?.location, 80);
  const items = Array.isArray(req.body?.items) ? req.body.items : [];

  if (customerName.length < 2 || !validPhone(phone) || address.length < 5 || location.length < 2) {
    return res.status(400).json({ error: "Plotësoni emrin, telefonin, adresën dhe vendndodhjen." });
  }
  if (!items.length) return res.status(400).json({ error: "Shporta është bosh." });

  const resolved = [];
  for (const item of items) {
    const qty = Number(item.qty);
    if (!item.id || !Number.isInteger(qty) || qty < 1 || qty > 99) {
      return res.status(400).json({ error: "Sasia e produktit nuk është e vlefshme." });
    }
    const product = db.prepare("SELECT * FROM products WHERE id = ?").get(String(item.id));
    if (!product) return res.status(400).json({ error: "Një produkt nuk ekziston më." });
    if (product.price === null || product.price === undefined) {
      return res.status(400).json({ error: `${product.name} nuk ka çmim të publikuar. Telefononi dyqanin.` });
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

  const total = resolved.reduce((sum, item) => sum + item.price * item.qty, 0);
  const id = `AP-${new Date().toISOString().slice(0, 10).replaceAll("-", "")}-${crypto.randomBytes(3).toString("hex").toUpperCase()}`;
  const now = new Date().toISOString();

  const insertOrder = db.transaction(() => {
    db.prepare(`
      INSERT INTO orders (
        id, status, customer_name, phone, address, location, payment_method, total, email_status, created_at, updated_at
      ) VALUES (?, 'Pending', ?, ?, ?, ?, 'cash_on_delivery', ?, 'pending', ?, ?)
    `).run(id, customerName, phone, address, location, total, now, now);

    const insertItem = db.prepare(`
      INSERT INTO order_items (order_id, product_id, name, size, price, qty, image, offer)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `);
    for (const item of resolved) {
      insertItem.run(id, item.productId, item.name, item.size, item.price, item.qty, item.image, item.offer);
    }
  });
  insertOrder();

  const order = orderWithItems(id);
  let emailStatus = "skipped";
  try {
    emailStatus = await sendOrderEmail(config, order);
  } catch (error) {
    console.error("Order email failed", error.message);
    emailStatus = "failed";
  }
  db.prepare("UPDATE orders SET email_status = ?, updated_at = ? WHERE id = ?").run(emailStatus, new Date().toISOString(), id);

  res.status(201).json({ ...orderWithItems(id), emailStatus });
});

app.get("/api/admin/session", (req, res) => {
  res.json({ authenticated: Boolean(req.session?.admin), adminConfigured: Boolean(adminPasswordHash) });
});

app.post("/api/admin/login", loginLimiter, (req, res) => {
  if (!adminPasswordHash) {
    return res.status(503).json({ error: "ADMIN_PASSWORD nuk është konfiguruar." });
  }
  const password = String(req.body?.password || "");
  if (!bcrypt.compareSync(password, adminPasswordHash)) {
    return res.status(401).json({ error: "Fjalëkalimi nuk është i saktë." });
  }
  req.session.admin = true;
  res.json({ ok: true });
});

app.post("/api/admin/logout", (req, res) => {
  req.session.destroy(() => {
    res.clearCookie("apipasha.sid");
    res.json({ ok: true });
  });
});

app.get("/api/admin/orders", requireAdmin, (_req, res) => {
  const rows = db.prepare("SELECT id FROM orders ORDER BY created_at DESC").all();
  res.json(rows.map((row) => orderWithItems(row.id)));
});

app.patch("/api/admin/orders/:id", requireAdmin, (req, res) => {
  const status = String(req.body?.status || "");
  if (!STATUSES.includes(status)) return res.status(400).json({ error: "Statusi nuk është i vlefshëm." });
  const existing = db.prepare("SELECT id FROM orders WHERE id = ?").get(req.params.id);
  if (!existing) return res.status(404).json({ error: "Porosia nuk u gjet." });
  db.prepare("UPDATE orders SET status = ?, updated_at = ? WHERE id = ?").run(status, new Date().toISOString(), req.params.id);
  res.json(orderWithItems(req.params.id));
});

app.get("/api/admin/products", requireAdmin, (_req, res) => {
  const rows = db.prepare("SELECT * FROM products ORDER BY sort_order ASC, name ASC").all();
  res.json(rows.map(mapProduct));
});

function readProductInput(body) {
  const name = cleanText(body?.name, 80);
  const category = String(body?.category || "");
  const size = cleanText(body?.size, 40);
  const description = cleanText(body?.description, 400);
  const offer = cleanText(body?.offer, 80);
  const priceRaw = body?.price;
  const price = priceRaw === "" || priceRaw === null || priceRaw === undefined ? null : Number(priceRaw);
  if (name.length < 2 || !CATEGORY_LABELS[category] || !size || (price !== null && (!Number.isFinite(price) || price < 0))) {
    return null;
  }
  return {
    name,
    category,
    categoryLabel: CATEGORY_LABELS[category],
    size,
    description,
    offer,
    price: price === null ? null : Math.round(price * 100) / 100,
  };
}

app.post("/api/admin/products", requireAdmin, (req, res) => {
  const input = readProductInput(req.body);
  if (!input) return res.status(400).json({ error: "Të dhënat e produktit nuk janë të vlefshme." });
  const id = `p-${crypto.randomBytes(4).toString("hex")}`;
  const now = new Date().toISOString();
  const sort = db.prepare("SELECT COALESCE(MAX(sort_order), 0) + 1 AS next FROM products").get().next;
  db.prepare(`
    INSERT INTO products (id, name, category, category_label, size, price, offer, description, image, sort_order, created_at, updated_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(id, input.name, input.category, input.categoryLabel, input.size, input.price, input.offer, input.description, "/images/hero-apiary.jpg", sort, now, now);
  res.status(201).json(mapProduct(db.prepare("SELECT * FROM products WHERE id = ?").get(id)));
});

app.put("/api/admin/products/:id", requireAdmin, (req, res) => {
  const existing = db.prepare("SELECT * FROM products WHERE id = ?").get(req.params.id);
  if (!existing) return res.status(404).json({ error: "Produkti nuk u gjet." });
  const input = readProductInput(req.body);
  if (!input) return res.status(400).json({ error: "Të dhënat e produktit nuk janë të vlefshme." });
  db.prepare(`
    UPDATE products
    SET name = ?, category = ?, category_label = ?, size = ?, price = ?, offer = ?, description = ?, updated_at = ?
    WHERE id = ?
  `).run(input.name, input.category, input.categoryLabel, input.size, input.price, input.offer, input.description, new Date().toISOString(), req.params.id);
  res.json(mapProduct(db.prepare("SELECT * FROM products WHERE id = ?").get(req.params.id)));
});

app.delete("/api/admin/products/:id", requireAdmin, (req, res) => {
  const existing = db.prepare("SELECT * FROM products WHERE id = ?").get(req.params.id);
  if (!existing) return res.status(404).json({ error: "Produkti nuk u gjet." });
  db.prepare("DELETE FROM products WHERE id = ?").run(req.params.id);
  res.json({ ok: true });
});

app.post("/api/admin/products/:id/image", requireAdmin, upload.single("image"), async (req, res) => {
  const existing = db.prepare("SELECT * FROM products WHERE id = ?").get(req.params.id);
  if (!existing) return res.status(404).json({ error: "Produkti nuk u gjet." });
  if (!req.file) return res.status(400).json({ error: "Zgjidhni një imazh." });

  const filename = `${req.params.id}-${Date.now()}.jpg`;
  const output = path.join(uploadDir, filename);
  await sharp(req.file.buffer)
    .rotate()
    .resize(1000, 1000, { fit: "inside", withoutEnlargement: true })
    .jpeg({ quality: 78, mozjpeg: true })
    .toFile(output);

  const image = `/uploads/${filename}`;
  db.prepare("UPDATE products SET image = ?, updated_at = ? WHERE id = ?").run(image, new Date().toISOString(), req.params.id);
  res.json(mapProduct(db.prepare("SELECT * FROM products WHERE id = ?").get(req.params.id)));
});

app.use("/uploads", express.static(uploadDir, { maxAge: "7d", fallthrough: false }));

app.get("/robots.txt", (_req, res) => {
  const sitemap = config.siteUrl ? `Sitemap: ${config.siteUrl}/sitemap.xml\n` : "";
  res.type("text/plain").send(`User-agent: *\nAllow: /\nDisallow: /admin\n${sitemap}`);
});

app.get("/sitemap.xml", (_req, res) => {
  const base = config.siteUrl || "";
  res.type("application/xml").send(`<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
  <url><loc>${base || "/"}</loc></url>
</urlset>`);
});

function seoHtml(html) {
  const siteUrl = config.siteUrl;
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Store",
    name: "APIPASHA",
    legalName: "APIPASHA SH.P.K.",
    description: "Dyqan bletarie në Klinë, Kosovë. Mjaltë, ushqim për bletë, materiale dhe pajisje.",
    address: {
      "@type": "PostalAddress",
      addressLocality: "Klinë",
      addressRegion: "Klinë",
      addressCountry: "XK",
    },
    areaServed: "Klinë",
    ...(siteUrl ? { url: siteUrl } : {}),
    telephone: CONTACT.phones,
    sameAs: [config.instagramUrl || CONTACT.instagramUrl, CONTACT.facebookUrl],
  };
  const canonical = siteUrl ? `<link rel="canonical" href="${siteUrl}/" />` : "";
  const tags = `
    ${canonical}
    <meta property="og:title" content="APIPASHA — Gjithçka për bletarinë" />
    <meta property="og:description" content="Dyqan bletarie në Klinë, Kosovë." />
    <meta property="og:type" content="website" />
    <meta property="og:locale" content="sq_AL" />
    ${siteUrl ? `<meta property="og:url" content="${siteUrl}/" />` : ""}
    <script type="application/ld+json">${JSON.stringify(jsonLd)}</script>
  `;
  return html.replace("</head>", `${tags}</head>`);
}

async function start() {
  if (!isProd) {
    const vite = await createViteServer({
      root,
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const dist = path.join(root, "dist");
    app.use(express.static(dist, { index: false, maxAge: "7d" }));
    app.use((req, res) => {
      const html = fs.readFileSync(path.join(dist, "index.html"), "utf8");
      res.status(200).set({ "Content-Type": "text/html" }).end(seoHtml(html));
    });
  }

  app.use((error, _req, res, _next) => {
    console.error(error);
    res.status(400).json({ error: error.message || "Kërkesa dështoi." });
  });

  app.listen(port, "127.0.0.1", () => {
    console.log(`APIPASHA listening on http://127.0.0.1:${port}`);
    if (config.missing.length) {
      console.log(`Configuration still needed: ${config.missing.join(", ")}`);
    }
    if (config.sessionSecretGenerated) {
      console.log("SESSION_SECRET is not set; using a temporary secret for this process.");
    }
  });
}

start();
