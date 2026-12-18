const STATUSES = [
  ["Pending", "Në pritje"],
  ["Confirmed", "E konfirmuar"],
  ["Processing", "Në përpunim"],
  ["Shipped", "E dërguar"],
  ["Delivered", "E dorëzuar"],
  ["Cancelled", "E anuluar"],
];

const CATEGORIES = [
  ["mjalt", "Mjaltë"],
  ["ushqim", "Ushqim për bletë"],
  ["materiale", "Materiale bletarie"],
  ["pajisje", "Pajisje"],
];

const state = {
  authenticated: false,
  adminConfigured: true,
  tab: "orders",
  orders: [],
  products: [],
  editing: null,
  message: "",
  error: "",
};

function formatWhen(value) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return String(value || "");
  const months = ["janar", "shkurt", "mars", "prill", "maj", "qershor", "korrik", "gusht", "shtator", "tetor", "nëntor", "dhjetor"];
  const hours = String(date.getHours()).padStart(2, "0");
  const minutes = String(date.getMinutes()).padStart(2, "0");
  return `${date.getDate()} ${months[date.getMonth()]} ${date.getFullYear()}, ${hours}:${minutes}`;
}

function emailLabel(status) {
  if (status === "sent") return "Email-i u dërgua";
  if (status === "failed") return "Email-i dështoi";
  if (status === "skipped_missing_owner_email") return "Email-i nuk u dërgua, mungon OWNER_EMAIL";
  if (status === "skipped_missing_smtp") return "Email-i nuk u dërgua, mungon SMTP";
  if (status === "skipped") return "Email-i nuk u dërgua";
  return status || "Email-i nuk u dërgua";
}

function escapeHtml(value) {
  return String(value ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

async function api(path, options = {}) {
  const response = await fetch(path, {
    credentials: "same-origin",
    headers: options.body instanceof FormData ? undefined : { "Content-Type": "application/json" },
    ...options,
  });
  const payload = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(payload.error || "Kërkesa dështoi.");
  return payload;
}

function renderLogin() {
  return `<main class="admin-login">
    <form id="login-form" class="admin-card">
      <img src="/images/logo-apipasha.png" alt="APIPASHA" />
      <h1>Hyrja e administratorit</h1>
      ${state.adminConfigured ? "" : `<p class="form-error">ADMIN_PASSWORD nuk është konfiguruar. Dyqani punon, por paneli mbetet i mbyllur.</p>`}
      <label>Fjalëkalimi<input name="password" type="password" required ${state.adminConfigured ? "" : "disabled"} /></label>
      ${state.error ? `<p class="form-error">${escapeHtml(state.error)}</p>` : ""}
      <button class="primary" type="submit" ${state.adminConfigured ? "" : "disabled"}>Hyr</button>
      <a href="/">Kthehu te dyqani</a>
    </form>
  </main>`;
}

function productForm(product = {}) {
  return `<form id="product-form" class="admin-card">
    <h2>${product.id ? "Ndrysho produktin" : "Shto produkt"}</h2>
    <input type="hidden" name="id" value="${escapeHtml(product.id || "")}" />
    <label>Emri<input name="name" required value="${escapeHtml(product.name || "")}" /></label>
    <label>Kategoria
      <select name="category">
        ${CATEGORIES.map(([id, label]) => `<option value="${id}" ${product.category === id ? "selected" : ""}>${label}</option>`).join("")}
      </select>
    </label>
    <label>Madhësia<input name="size" required value="${escapeHtml(product.size || "")}" /></label>
    <label>Çmimi në euro<input name="price" type="number" min="0" step="0.01" value="${product.price ?? ""}" placeholder="Bosh nëse çmimi jepet me telefon" /></label>
    <label>Oferta<input name="offer" value="${escapeHtml(product.offer || "")}" /></label>
    <label>Përshkrimi<textarea name="description">${escapeHtml(product.description || "")}</textarea></label>
    <button class="primary" type="submit">Ruaj</button>
    ${product.id ? `<label class="upload">Ngarko imazh<input id="image-input" type="file" accept="image/*" /></label>` : `<p>Ruajeni produktin, pastaj ngarkoni imazhin.</p>`}
  </form>`;
}

function renderProducts() {
  return `<section>
    ${productForm(state.editing || {})}
    <div class="admin-list">
      ${state.products
        .map(
          (product) => `<article class="admin-row">
            <img src="${escapeHtml(product.image)}" alt="" />
            <div>
              <strong>${escapeHtml(product.name)}</strong>
              <div>${escapeHtml(product.categoryLabel)} · ${escapeHtml(product.size)} · ${product.price == null ? "Çmimi me telefon" : `${product.price} €`}</div>
              <div>${escapeHtml(product.description)}</div>
            </div>
            <div class="admin-actions">
              <button type="button" data-action="edit" data-id="${product.id}">Ndrysho</button>
              <button type="button" data-action="delete" data-id="${product.id}">Fshi</button>
            </div>
          </article>`
        )
        .join("")}
    </div>
  </section>`;
}

function renderOrders() {
  if (!state.orders.length) return `<p>Nuk ka porosi ende.</p>`;
  return state.orders
    .map(
      (order) => `<article class="admin-card">
        <div class="admin-order-head">
          <strong>${escapeHtml(order.id)}</strong>
          <span>${escapeHtml(formatWhen(order.createdAt))}</span>
        </div>
        <p>${escapeHtml(order.customerName)} · ${escapeHtml(order.phone)}</p>
        <p>${escapeHtml(order.address)}, ${escapeHtml(order.location)}</p>
        <p>Para në dorëzim · ${order.total} € · ${escapeHtml(emailLabel(order.emailStatus))}</p>
        <ul>${order.items.map((item) => `<li>${escapeHtml(item.name)} × ${item.qty}</li>`).join("")}</ul>
        <label>Statusi
          <select data-action="status" data-id="${order.id}">
            ${STATUSES.map(([id, label]) => `<option value="${id}" ${order.status === id ? "selected" : ""}>${label}</option>`).join("")}
          </select>
        </label>
      </article>`
    )
    .join("");
}

function render() {
  const app = document.querySelector("#app");
  if (!state.authenticated) {
    app.innerHTML = renderLogin();
    return;
  }
  app.innerHTML = `<div class="admin-page">
    <header class="admin-top">
      <a href="/"><img src="/images/logo-apipasha.png" alt="APIPASHA" /></a>
      <nav>
        <button type="button" data-action="tab" data-id="orders" class="${state.tab === "orders" ? "active" : ""}">Porositë</button>
        <button type="button" data-action="tab" data-id="products" class="${state.tab === "products" ? "active" : ""}">Produktet</button>
        <button type="button" data-action="logout">Dil</button>
      </nav>
    </header>
    ${state.message ? `<p class="admin-message">${escapeHtml(state.message)}</p>` : ""}
    ${state.error ? `<p class="form-error">${escapeHtml(state.error)}</p>` : ""}
    ${state.tab === "orders" ? renderOrders() : renderProducts()}
  </div>`;
}

async function refresh() {
  const session = await api("/api/admin/session");
  state.authenticated = session.authenticated;
  state.adminConfigured = session.adminConfigured;
  if (state.authenticated) {
    state.orders = await api("/api/admin/orders");
    state.products = await api("/api/admin/products");
  }
  render();
}

async function onSubmit(event) {
  const formId = event.target.getAttribute("id");
  if (formId === "login-form") {
    event.preventDefault();
    state.error = "";
    try {
      await api("/api/admin/login", {
        method: "POST",
        body: JSON.stringify({ password: new FormData(event.target).get("password") }),
      });
      await refresh();
    } catch (error) {
      state.error = error.message;
      render();
    }
  }

  if (formId === "product-form") {
    event.preventDefault();
    const data = Object.fromEntries(new FormData(event.target).entries());
    state.error = "";
    try {
      if (data.id) {
        await api(`/api/admin/products/${data.id}`, { method: "PUT", body: JSON.stringify(data) });
      } else {
        const created = await api("/api/admin/products", { method: "POST", body: JSON.stringify(data) });
        state.editing = created;
      }
      state.message = "Produkti u ruajt.";
      await refresh();
    } catch (error) {
      state.error = error.message;
      render();
    }
  }
}

async function onClick(event) {
  const target = event.target.closest("[data-action]");
  if (!target) return;
  const action = target.dataset.action;
  const id = target.dataset.id;
  state.error = "";
  try {
    if (action === "tab") {
      state.tab = id;
      state.editing = null;
      render();
    }
    if (action === "logout") {
      await api("/api/admin/logout", { method: "POST", body: "{}" });
      state.authenticated = false;
      render();
    }
    if (action === "edit") {
      state.editing = state.products.find((product) => product.id === id);
      state.tab = "products";
      render();
    }
    if (action === "delete" && confirm("Ta fshij këtë produkt?")) {
      await api(`/api/admin/products/${id}`, { method: "DELETE" });
      state.message = "Produkti u fshi.";
      await refresh();
    }
  } catch (error) {
    state.error = error.message;
    render();
  }
}

async function onChange(event) {
  if (event.target.dataset.action === "status") {
    try {
      await api(`/api/admin/orders/${event.target.dataset.id}`, {
        method: "PATCH",
        body: JSON.stringify({ status: event.target.value }),
      });
      state.message = "Statusi u përditësua.";
      await refresh();
    } catch (error) {
      state.error = error.message;
      render();
    }
  }

  if (event.target.id === "image-input" && state.editing?.id) {
    const file = event.target.files?.[0];
    if (!file) return;
    const body = new FormData();
    body.append("image", file);
    try {
      state.editing = await api(`/api/admin/products/${state.editing.id}/image`, { method: "POST", body });
      state.message = "Imazhi u ngarkua.";
      await refresh();
    } catch (error) {
      state.error = error.message;
      render();
    }
  }
}

export async function renderAdmin() {
  document.title = "Admin — APIPASHA";
  document.addEventListener("submit", onSubmit);
  document.addEventListener("click", onClick);
  document.addEventListener("change", onChange);
  try {
    await refresh();
  } catch (error) {
    state.error = error.message;
    render();
  }
}
