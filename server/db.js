import fs from "node:fs";
import path from "node:path";
import Database from "better-sqlite3";
import { PRODUCTS } from "../src/products.js";

const dataDir = path.resolve("data");
const uploadDir = path.join(dataDir, "uploads");

fs.mkdirSync(uploadDir, { recursive: true });

export const db = new Database(path.join(dataDir, "apipasha.db"));
db.pragma("journal_mode = WAL");
db.pragma("foreign_keys = ON");

db.exec(`
  CREATE TABLE IF NOT EXISTS products (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    category TEXT NOT NULL,
    category_label TEXT NOT NULL,
    size TEXT NOT NULL,
    price REAL,
    offer TEXT NOT NULL DEFAULT '',
    description TEXT NOT NULL DEFAULT '',
    image TEXT NOT NULL,
    sort_order INTEGER NOT NULL DEFAULT 0,
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS orders (
    id TEXT PRIMARY KEY,
    status TEXT NOT NULL,
    customer_name TEXT NOT NULL,
    phone TEXT NOT NULL,
    address TEXT NOT NULL,
    location TEXT NOT NULL,
    payment_method TEXT NOT NULL,
    total REAL NOT NULL,
    email_status TEXT NOT NULL,
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS order_items (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    order_id TEXT NOT NULL,
    product_id TEXT NOT NULL,
    name TEXT NOT NULL,
    size TEXT NOT NULL,
    price REAL NOT NULL,
    qty INTEGER NOT NULL,
    image TEXT NOT NULL DEFAULT '',
    offer TEXT NOT NULL DEFAULT '',
    FOREIGN KEY (order_id) REFERENCES orders(id)
  );
`);

const productColumns = db.prepare("PRAGMA table_info(products)").all().map((column) => column.name);
if (!productColumns.includes("offer")) {
  db.exec("ALTER TABLE products ADD COLUMN offer TEXT NOT NULL DEFAULT ''");
}

const itemColumns = db.prepare("PRAGMA table_info(order_items)").all().map((column) => column.name);
if (!itemColumns.includes("image")) db.exec("ALTER TABLE order_items ADD COLUMN image TEXT NOT NULL DEFAULT ''");
if (!itemColumns.includes("offer")) db.exec("ALTER TABLE order_items ADD COLUMN offer TEXT NOT NULL DEFAULT ''");

const insert = db.prepare(`
  INSERT INTO products (
    id, name, category, category_label, size, price, offer, description, image, sort_order, created_at, updated_at
  ) VALUES (
    @id, @name, @category, @categoryLabel, @size, @price, @offer, @description, @image, @sortOrder, @now, @now
  )
`);

const existingIds = new Set(db.prepare("SELECT id FROM products").all().map((row) => row.id));
const now = new Date().toISOString();
const seedMissing = db.transaction(() => {
  PRODUCTS.forEach((product, index) => {
    if (existingIds.has(product.id)) return;
    insert.run({
      ...product,
      offer: product.offer || "",
      description: product.description || "",
      price: product.price,
      sortOrder: index,
      now,
    });
  });
});
seedMissing();

export function mapProduct(row) {
  return {
    id: row.id,
    name: row.name,
    category: row.category,
    categoryLabel: row.category_label,
    size: row.size,
    price: row.price,
    offer: row.offer || "",
    description: row.description,
    image: row.image,
  };
}

export { uploadDir };
