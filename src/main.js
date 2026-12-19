import "./styles.css";
import { CATEGORIES, CONTACT, PRODUCTS } from "./products.js";
import {
  LANGUAGES,
  categoryLabel,
  formatLocalizedPrice,
  languageMeta,
  loadLang,
  productDescription,
  saveLang,
  sizeLabel,
  t,
} from "./i18n.js";

const CART_KEY = "apipasha-cart";
const WISH_KEY = "apipasha-wishlist";
const ORDER_KEY = "apipasha-last-order";

const icons = {
  search: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="11" cy="11" r="7"/><path d="M20 20l-3.5-3.5"/></svg>`,
  heart: `<svg class="icon-heart" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 8.25c0-2.485-2.099-4.5-4.688-4.5-1.935 0-3.597 1.126-4.312 2.733-.715-1.607-2.377-2.733-4.313-2.733C5.1 3.75 3 5.765 3 8.25c0 7.22 9 12 9 12s9-4.78 9-12Z"/></svg>`,
  cart: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="9" cy="20" r="1.4"/><circle cx="18" cy="20" r="1.4"/><path d="M3 4h2l2.2 11h11.3L21 7H7"/></svg>`,
  globe: `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c3 3.2 3 14.8 0 18M12 3c-3 3.2-3 14.8 0 18"/></svg>`,
  pin: `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 21s7-6.2 7-11a7 7 0 1 0-14 0c0 4.8 7 11 7 11z"/><circle cx="12" cy="10" r="2.2"/></svg>`,
  grid: `<svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor"><rect x="3" y="3" width="7" height="7" rx="1.4"/><rect x="14" y="3" width="7" height="7" rx="1.4"/><rect x="3" y="14" width="7" height="7" rx="1.4"/><rect x="14" y="14" width="7" height="7" rx="1.4"/></svg>`,
  jar: `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M8 8h8v11a2 2 0 0 1-2 2h-4a2 2 0 0 1-2-2V8z"/><path d="M9 8V6h6v2M8 4h8"/></svg>`,
  bee: `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><ellipse cx="12" cy="13" rx="4" ry="6"/><path d="M8 10c-3-2-5 0-5 2M16 10c3-2 5 0 5 2M12 7V4"/></svg>`,
  box: `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M4 8l8-4 8 4-8 4-8-4z"/><path d="M4 8v8l8 4 8-4V8"/></svg>`,
  tool: `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M14 7l3 3-8.5 8.5a2 2 0 0 1-3-3L14 7z"/><path d="M15 4l5 5"/></svg>`,
  sort: `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M8 6v12M8 18l-3-3M8 18l3-3M16 18V6M16 6l-3 3M16 6l3 3"/></svg>`,
  trash: `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M5 7h14M10 7V5h4v2M8 7l1 13h6l1-13"/></svg>`,
  facebook: `<svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M14.5 8.5V6.8c0-.7.5-1.3 1.3-1.3H17V3h-2.2C12.6 3 11 4.6 11 6.8v1.7H9v2.7h2V21h3.5v-9.8h2.3l.4-2.7h-2.7z"/></svg>`,
  instagram: `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><rect x="3.5" y="3.5" width="17" height="17" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.2" cy="6.8" r="1" fill="currentColor" stroke="none"/></svg>`,
};

const categoryIcons = {
  all: icons.grid,
  mjalt: icons.jar,
  ushqim: icons.bee,
  materiale: icons.box,
  pajisje: icons.tool,
};

const state = {
  products: PRODUCTS,
  config: {
    phones: CONTACT.phones,
    email: CONTACT.email,
    facebookUrl: CONTACT.facebookUrl,
    instagramUrl: CONTACT.instagramUrl,
    handle: CONTACT.handle,
    location: CONTACT.location,
    whatsappNumber: CONTACT.whatsappNumber,
    whatsappDisplay: CONTACT.whatsappDisplay,
    missing: [],
  },
  query: "",
  category: "all",
  sort: "default",
  cart: loadJson(CART_KEY, {}),
  wishlist: loadJson(WISH_KEY, []),
  drawer: null,
  detailId: null,
  order: loadJson(ORDER_KEY, null),
  checkout: { customerName: "", phone: "", address: "", location: "" },
  checkoutError: "",
  emailStatus: "",
  submitting: false,
  toastTimer: null,
  ready: true,
  lang: loadLang(),
  langOpen: false,
};

function tr(key, vars) {
  return t(state.lang, key, vars);
}

function formatPrice(value) {
  return formatLocalizedPrice(value, state.lang);
}

function locationText() {
  return tr("locationName");
}

function viewProduct(product) {
  if (!product) return product;
  return {
    ...product,
    categoryLabel: categoryLabel(state.lang, product.category, product.categoryLabel),
    size: sizeLabel(state.lang, product.size),
    description: productDescription(state.lang, product),
  };
}

function viewLine(line) {
  const product = productById(line.productId || line.id);
  if (!product) {
    return {
      ...line,
      size: sizeLabel(state.lang, line.size),
    };
  }
  const viewed = viewProduct(product);
  return {
    ...line,
    name: viewed.name,
    size: viewed.size,
    image: viewed.image,
    description: viewed.description,
    categoryLabel: viewed.categoryLabel,
  };
}

function applyDocumentLang() {
  const meta = languageMeta(state.lang);
  document.documentElement.lang = meta.htmlLang;
  document.title = tr("docTitle");
  const description = document.querySelector('meta[name="description"]');
  if (description) description.setAttribute("content", tr("docDescription"));
  const ogTitle = document.querySelector('meta[property="og:title"]');
  if (ogTitle) ogTitle.setAttribute("content", tr("docTitle"));
  const ogDescription = document.querySelector('meta[property="og:description"]');
  if (ogDescription) ogDescription.setAttribute("content", tr("docDescription"));
  const ogLocale = document.querySelector('meta[property="og:locale"]');
  if (ogLocale) ogLocale.setAttribute("content", meta.locale);
}

function loadJson(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

function saveCart() {
  localStorage.setItem(CART_KEY, JSON.stringify(state.cart));
}

function saveWish() {
  localStorage.setItem(WISH_KEY, JSON.stringify(state.wishlist));
}

function productById(id) {
  return state.products.find((product) => product.id === id);
}

function hasPrice(product) {
  return product && product.price !== null && product.price !== undefined;
}

function cartCount() {
  return Object.values(state.cart).reduce((sum, qty) => sum + qty, 0);
}

function wishCount() {
  return state.wishlist.length;
}

function wishlistProducts() {
  return state.wishlist.map((id) => viewProduct(productById(id))).filter(Boolean);
}

function wishLabel(product, wished) {
  return wished ? tr("wishRemove", { name: product.name }) : tr("wishAdd", { name: product.name });
}

function cartLines() {
  return Object.entries(state.cart)
    .map(([id, qty]) => {
      const product = productById(id);
      return product && hasPrice(product) ? { ...viewProduct(product), qty } : null;
    })
    .filter(Boolean);
}

function cartTotal() {
  return cartLines().reduce((sum, line) => sum + line.price * line.qty, 0);
}

function filteredProducts() {
  const query = state.query.trim().toLowerCase();
  let list = state.products.map(viewProduct).filter((product) => {
    const matchesCategory = state.category === "all" || product.category === state.category;
    const matchesQuery =
      !query ||
      product.name.toLowerCase().includes(query) ||
      product.categoryLabel.toLowerCase().includes(query) ||
      (product.description || "").toLowerCase().includes(query);
    return matchesCategory && matchesQuery;
  });

  if (state.sort === "price-asc") {
    list = [...list].sort((a, b) => (a.price ?? 99999) - (b.price ?? 99999));
  }
  if (state.sort === "price-desc") {
    list = [...list].sort((a, b) => (b.price ?? -1) - (a.price ?? -1));
  }
  if (state.sort === "name") list = [...list].sort((a, b) => a.name.localeCompare(b.name, state.lang));
  return list;
}

function escapeAttr(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll('"', "&quot;")
    .replaceAll("<", "&lt;");
}

function escapeHtml(value) {
  return escapeAttr(value).replaceAll(">", "&gt;");
}

function phoneHref(phone) {
  return `tel:${phone.replace(/\s+/g, "")}`;
}

function emailHref(email = state.config.email || CONTACT.email) {
  return `mailto:${email}`;
}

function socialLink(url, label, icon) {
  if (!url) {
    return `<span class="social-icon" aria-label="${escapeAttr(label)}">${icon}</span>`;
  }
  return `<a class="social-icon" href="${escapeAttr(url)}" target="_blank" rel="noopener noreferrer" aria-label="${escapeAttr(label)}">${icon}</a>`;
}

function socialIcons() {
  return `<div class="social-icons">
    ${socialLink(state.config.facebookUrl, "Facebook", icons.facebook)}
    ${socialLink(state.config.instagramUrl, "Instagram", icons.instagram)}
  </div>`;
}

function qtyControl(id, qty) {
  const minus = qty <= 1 ? icons.trash : "−";
  return `<div class="qty">
    <button type="button" data-action="dec" data-id="${id}" aria-label="${qty <= 1 ? tr("remove") : tr("decrease")}">${minus}</button>
    <span>${qty}</span>
    <button type="button" data-action="inc" data-id="${id}" aria-label="${tr("increase")}">+</button>
  </div>`;
}

function renderLangSwitcher() {
  const current = languageMeta(state.lang);
  const options = LANGUAGES.map(
    (language) => `<button type="button" role="option" data-action="set-lang" data-id="${language.id}" aria-selected="${language.id === state.lang ? "true" : "false"}">
      <span>${escapeHtml(language.name)}</span><span>${language.code}</span>
    </button>`
  ).join("");
  return `<div class="lang-wrap">
    <button class="lang" type="button" data-action="toggle-lang" aria-label="${escapeAttr(tr("language"))}" aria-haspopup="listbox" aria-expanded="${state.langOpen ? "true" : "false"}">${icons.globe}<span class="lang-label">${current.code}</span></button>
    ${state.langOpen ? `<div class="lang-menu" role="listbox" aria-label="${escapeAttr(tr("language"))}">${options}</div>` : ""}
  </div>`;
}

function renderHeader() {
  const wishAria = wishCount()
    ? tr("wishlistOpenCount", { count: wishCount() })
    : tr("wishlistOpen");
  return `<header class="header">
    <div class="wrap header-inner">
      <a class="brand" href="/" aria-label="APIPASHA">
        <img src="/images/logo-apipasha.png" alt="APIPASHA" />
      </a>
      <label class="search">
        ${icons.search}
        <input id="search" type="search" placeholder="${escapeAttr(tr("searchPlaceholder"))}" value="${escapeAttr(state.query)}" />
      </label>
      <div class="header-actions">
        ${renderLangSwitcher()}
        <button class="wish-btn ${wishCount() ? "has-items" : ""} ${state.drawer === "wishlist" ? "active" : ""}" type="button" data-action="open-wishlist" aria-label="${escapeAttr(wishAria)}" aria-haspopup="dialog">
          ${icons.heart}
          <span class="wish-label">${escapeHtml(tr("wishlistList"))}</span>
          ${wishCount() ? `<span class="wish-count">${wishCount()}</span>` : ""}
        </button>
        <button class="cart-btn" type="button" data-action="open-cart" aria-label="${escapeAttr(tr("cart"))}">
          ${icons.cart} <span class="cart-label">${escapeHtml(tr("cart"))}</span> <span class="cart-count">${cartCount()}</span>
        </button>
      </div>
    </div>
  </header>`;
}

function renderLanding() {
  const phones = state.config.phones
    .map((phone) => `<a href="${phoneHref(phone)}">${escapeHtml(phone)}</a>`)
    .join("");
  return `<section class="landing" id="top">
    <div class="wrap landing-grid">
      <div class="landing-copy">
        <div class="kicker">${icons.pin} APIPASHA SH.P.K. · ${escapeHtml(tr("kickerPlace"))}</div>
        <h1>${escapeHtml(tr("landingTitle"))}</h1>
        <div class="landing-contact">
          <div class="landing-phones">${phones}</div>
          <a class="landing-whatsapp" href="https://wa.me/${state.config.whatsappNumber}" target="_blank" rel="noopener noreferrer">WhatsApp ${escapeHtml(state.config.whatsappDisplay || CONTACT.whatsappDisplay)}</a>
          ${socialIcons()}
        </div>
      </div>
      <div class="landing-photo" role="img" aria-label="${escapeAttr(tr("landingPhoto"))}"></div>
    </div>
  </section>`;
}

function renderShipping() {
  return `<section class="shipping" id="porosit">
    <div class="wrap shipping-inner">
      <p class="shipping-kicker">${escapeHtml(tr("shippingKicker"))}</p>
      <h2>${escapeHtml(tr("shippingTitle"))}</h2>
      <p class="shipping-lead">${escapeHtml(tr("shippingLead"))}</p>
      <button class="shipping-btn" type="button" data-action="browse">${escapeHtml(tr("shippingCta"))}</button>
      <ol class="shipping-steps">
        <li><span>1</span><strong>${escapeHtml(tr("shippingStep1"))}</strong></li>
        <li><span>2</span><strong>${escapeHtml(tr("shippingStep2"))}</strong></li>
        <li><span>3</span><strong>${escapeHtml(tr("shippingStep3"))}</strong></li>
      </ol>
    </div>
  </section>`;
}

function renderCatalog() {
  const products = filteredProducts();
  const cards = products
    .map((product) => {
      const qty = state.cart[product.id] || 0;
      const wished = state.wishlist.includes(product.id);
      const priced = hasPrice(product);
      return `<article class="card">
        <div class="card-media">
          <button class="card-open" type="button" data-action="detail" data-id="${product.id}" aria-label="${escapeAttr(tr("viewProduct", { name: product.name }))}">
            <img src="${escapeAttr(product.image)}" alt="${escapeAttr(product.name)}" loading="lazy" />
          </button>
          <button class="wish ${wished ? "on" : ""}" type="button" data-action="wish" data-id="${product.id}" aria-pressed="${wished ? "true" : "false"}" aria-label="${escapeAttr(wishLabel(product, wished))}">${icons.heart}</button>
        </div>
        <div class="card-body">
          <div class="meta">${escapeHtml(product.categoryLabel)} · ${escapeHtml(product.size)}</div>
          <h3><button class="card-title" type="button" data-action="detail" data-id="${product.id}">${escapeHtml(product.name)}</button></h3>
          ${product.description ? `<p class="desc">${escapeHtml(product.description)}</p>` : ""}
          <div class="card-foot">
            <div class="price">${formatPrice(product.price)}</div>
            ${
              !priced
                ? `<a class="add-btn call-btn" href="${emailHref()}">${escapeHtml(tr("email"))}</a>`
                : qty
                  ? qtyControl(product.id, qty)
                  : `<button class="add-btn" type="button" data-action="add" data-id="${product.id}">${escapeHtml(tr("add"))}</button>`
            }
          </div>
        </div>
      </article>`;
    })
    .join("");

  return `<section class="wrap" id="catalog">
    <div class="catalog-head">
      <h2>${escapeHtml(tr("products"))} <span>(${products.length})</span></h2>
      <div class="sample-note">${escapeHtml(tr("payOnDelivery"))}</div>
    </div>
    <div class="filters">
      <div class="chips">
        ${CATEGORIES.map(
          (category) => `<button class="chip ${state.category === category.id ? "active" : ""}" type="button" data-action="category" data-id="${category.id}">
            ${categoryIcons[category.id]} ${escapeHtml(categoryLabel(state.lang, category.id, category.label))}
          </button>`
        ).join("")}
      </div>
      <label class="sort">
        ${icons.sort}
        <select id="sort" aria-label="${escapeAttr(tr("sortBy"))}">
          <option value="default" ${state.sort === "default" ? "selected" : ""}>${escapeHtml(tr("sortBy"))}</option>
          <option value="price-asc" ${state.sort === "price-asc" ? "selected" : ""}>${escapeHtml(tr("priceLow"))}</option>
          <option value="price-desc" ${state.sort === "price-desc" ? "selected" : ""}>${escapeHtml(tr("priceHigh"))}</option>
          <option value="name" ${state.sort === "name" ? "selected" : ""}>${escapeHtml(tr("nameAz"))}</option>
        </select>
      </label>
    </div>
    <div class="grid">
      ${state.ready ? cards || `<div class="empty">${escapeHtml(tr("noProducts"))}</div>` : `<div class="empty">${escapeHtml(tr("loadingProducts"))}</div>`}
    </div>
  </section>`;
}

function renderVisit() {
  const phones = state.config.phones
    .map((phone) => `<a href="${phoneHref(phone)}">${escapeHtml(phone)}</a>`)
    .join(" · ");
  return `<section class="wrap visit" id="dyqani">
    <div>
      <h2>${escapeHtml(tr("shopInKline"))}</h2>
      <p>APIPASHA SH.P.K., ${escapeHtml(locationText())}</p>
      <p class="visit-phones">${phones}</p>
      <p><a href="https://wa.me/${state.config.whatsappNumber}" target="_blank" rel="noopener noreferrer">WhatsApp ${escapeHtml(state.config.whatsappDisplay || CONTACT.whatsappDisplay)}</a></p>
      ${socialIcons()}
    </div>
    <iframe
      title="${escapeAttr(tr("mapTitle"))}"
      src="https://maps.google.com/maps?q=Klin%C3%AB%2C%20Kosov%C3%AB&z=13&output=embed"
      loading="lazy"
      referrerpolicy="no-referrer-when-downgrade"
    ></iframe>
  </section>`;
}

function renderFooter() {
  return `<footer class="footer">
    <div class="wrap footer-inner">
      <div><strong>APIPASHA SH.P.K.</strong> ${escapeHtml(locationText())}</div>
      ${socialIcons()}
      <div>${state.config.phones.map((phone) => `<a href="${phoneHref(phone)}">${escapeHtml(phone)}</a>`).join(" · ")}</div>
    </div>
  </footer>`;
}

function lineMarkup(line, { showSize = true, editable = false } = {}) {
  const viewed = viewLine(line);
  return `<div class="line">
    <img src="${escapeAttr(viewed.image || "")}" alt="${escapeAttr(viewed.name)}" />
    <div>
      <h3>${escapeHtml(viewed.name)}</h3>
      <div class="sub">${showSize ? `${escapeHtml(viewed.size)} · ` : ""}${viewed.qty} × ${formatPrice(viewed.price)}</div>
      ${editable ? qtyControl(viewed.productId || viewed.id, viewed.qty) : ""}
    </div>
    <div class="line-side">
      <strong>${formatPrice(viewed.price * viewed.qty)}</strong>
      ${editable ? `<button class="trash" type="button" data-action="remove" data-id="${viewed.id}" aria-label="${escapeAttr(tr("remove"))}">${icons.trash}</button>` : ""}
    </div>
  </div>`;
}

function checkoutErrorText() {
  if (state.checkoutError === "required") return tr("checkoutRequired");
  if (state.checkoutError === "empty") return tr("emptyCart");
  return state.checkoutError;
}

function renderDrawer() {
  const open = Boolean(state.drawer);
  let title = tr("myCart");
  let body = "";
  let foot = "";
  let back = "";

  if (state.drawer === "wishlist") {
    const saved = wishlistProducts();
    title = `${tr("wishlistTitle")} (${wishCount()})`;
    body = saved.length
      ? `<p class="wish-help">${escapeHtml(tr("wishlistHelp"))}</p>${saved.map(wishlistLine).join("")}`
      : `<div class="empty-cart">
          <strong>${escapeHtml(tr("wishlistEmpty"))}</strong>
          <p>${escapeHtml(tr("wishlistEmptyHint"))}</p>
        </div>`;
    foot = `<button class="secondary" type="button" data-action="close-drawer">${escapeHtml(tr("continueShopping"))}</button>`;
  }

  if (state.drawer === "cart") {
    const lines = cartLines();
    title = `${tr("myCart")} (${cartCount()})`;
    body = lines.length
      ? lines.map((line) => lineMarkup(line, { editable: true })).join("")
      : `<div class="empty-cart">${escapeHtml(tr("emptyCart"))}</div>`;
    foot = `<div class="total-row"><span>${escapeHtml(tr("total"))}</span><strong>${formatPrice(cartTotal())}</strong></div>
      <div class="hint">${escapeHtml(tr("payOnDeliveryHint"))}</div>
      <button class="primary" type="button" data-action="checkout" ${lines.length ? "" : "disabled"}>${escapeHtml(tr("continueOrder"))}</button>
      <button class="secondary" type="button" data-action="close-drawer">${escapeHtml(tr("continueShopping"))}</button>`;
  }

  if (state.drawer === "checkout") {
    const lines = cartLines();
    title = tr("order");
    back = `<button class="back" type="button" data-action="open-cart" aria-label="${escapeAttr(tr("back"))}">‹</button>`;
    body = `<div class="notice">${escapeHtml(tr("checkoutNotice"))}</div>
      ${lines.map((line) => lineMarkup(line, { showSize: false })).join("")}
      <form id="checkout-form" class="checkout-form">
        <label>${escapeHtml(tr("fullName"))}<input name="customerName" required minlength="2" value="${escapeAttr(state.checkout.customerName)}" /></label>
        <label>${escapeHtml(tr("phone"))}<input name="phone" required value="${escapeAttr(state.checkout.phone)}" /></label>
        <label>${escapeHtml(tr("deliveryAddress"))}<input name="address" required minlength="5" value="${escapeAttr(state.checkout.address)}" /></label>
        <label>${escapeHtml(tr("location"))}<input name="location" required minlength="2" value="${escapeAttr(state.checkout.location)}" placeholder="${escapeAttr(tr("locationPlaceholder"))}" /></label>
        ${state.checkoutError ? `<p class="form-error">${escapeHtml(checkoutErrorText())}</p>` : ""}
      </form>`;
    foot = `<div class="pay-option selected"><span>${escapeHtml(tr("cashOnDelivery"))}</span><span class="radio"></span></div>
      <div class="total-row"><span>${escapeHtml(tr("total"))}</span><strong>${formatPrice(cartTotal())}</strong></div>
      <div class="hint">${escapeHtml(tr("guestOrder"))}</div>
      <button class="primary" type="button" data-action="submit-order" ${state.submitting ? "disabled" : ""}>${state.submitting ? escapeHtml(tr("sending")) : escapeHtml(tr("sendOrder"))}</button>`;
  }

  if (state.drawer === "product") {
    const product = viewProduct(productById(state.detailId));
    if (product) {
      const qty = state.cart[product.id] || 0;
      const wished = state.wishlist.includes(product.id);
      const priced = hasPrice(product);
      title = tr("productDetails");
      back = `<button class="back" type="button" data-action="close-drawer" aria-label="${escapeAttr(tr("back"))}">‹</button>`;
      body = `<div class="product-detail">
        <div class="product-detail-media">
          <img src="${escapeAttr(product.image)}" alt="${escapeAttr(product.name)}" />
        </div>
        <div class="meta">${escapeHtml(product.categoryLabel)} · ${escapeHtml(product.size)}</div>
        <h3>${escapeHtml(product.name)}</h3>
        ${product.description ? `<p class="desc">${escapeHtml(product.description)}</p>` : ""}
        <div class="product-detail-price">${formatPrice(product.price)}</div>
        <button class="wish-detail ${wished ? "on" : ""}" type="button" data-action="wish" data-id="${product.id}" aria-pressed="${wished ? "true" : "false"}">
          ${icons.heart} ${wished ? escapeHtml(tr("inWishlist")) : escapeHtml(tr("addToWishlist"))}
        </button>
      </div>`;
      foot = priced
        ? qty
          ? `<div class="detail-qty">${qtyControl(product.id, qty)}</div>
             <button class="primary" type="button" data-action="open-cart">${escapeHtml(tr("viewCart"))}</button>`
          : `<button class="primary" type="button" data-action="add" data-id="${product.id}">${escapeHtml(tr("addToCart"))}</button>`
        : `<a class="primary" href="${emailHref()}">${escapeHtml(tr("emailForPrice"))}</a>`;
    }
  }

  if (state.drawer === "confirm" && state.order) {
    title = tr("orderSummary");
    body = `<div class="success">
        <div class="check">✓</div>
        <h3>${escapeHtml(tr("orderSent"))}</h3>
        <div class="order-id">${escapeHtml(state.order.id)}</div>
        <p>${escapeHtml(tr("contactForDelivery"))}</p>
        <p>${escapeHtml(tr("whatsappConfirm"))}</p>
        ${emailStatusMarkup()}
      </div>
      ${state.order.items.map((line) => lineMarkup({ ...line, id: line.productId }, { showSize: false })).join("")}
      <div class="total-row" style="margin-top:14px"><span>${escapeHtml(tr("total"))}</span><strong>${formatPrice(state.order.total)}</strong></div>
      <div class="pay-summary"><div>${escapeHtml(tr("cashOnDelivery"))}<small>${escapeHtml(state.order.customerName)} · ${escapeHtml(state.order.phone)}<br/>${escapeHtml(state.order.address)}, ${escapeHtml(state.order.location)}</small></div></div>`;
    foot = `<a class="primary whatsapp-order" href="${orderWhatsAppUrl(state.order)}" target="_blank" rel="noopener noreferrer">${escapeHtml(tr("sendWhatsAppOrder"))}</a>
      <button class="navy-btn" type="button" data-action="close-drawer">${escapeHtml(tr("continueShopping"))}</button>`;
  }

  return `<div class="overlay ${open ? "show" : ""}" data-action="close-drawer"></div>
    <aside class="drawer ${open ? "show" : ""}" data-drawer="${escapeAttr(state.drawer || "")}" aria-hidden="${open ? "false" : "true"}" role="dialog" aria-modal="${open ? "true" : "false"}" aria-label="${escapeAttr(title)}">
      <div class="drawer-head">
        <div class="left">${back}<h2>${title}</h2></div>
        <button class="close" type="button" data-action="close-drawer" aria-label="${escapeAttr(tr("close"))}">✕</button>
      </div>
      <div class="drawer-body">${body}</div>
      <div class="drawer-foot">${foot}</div>
    </aside>`;
}

function renderContactButtons() {
  const whatsapp = state.config.whatsappNumber
    ? `<a class="whatsapp" href="https://wa.me/${state.config.whatsappNumber}" target="_blank" rel="noopener noreferrer">WhatsApp</a>`
    : "";
  return `<div class="contact-fabs ${state.drawer ? "is-hidden" : ""}">
    ${whatsapp}
    <a class="call-fab" href="${emailHref()}">${escapeHtml(tr("email"))}</a>
  </div>`;
}

function renderToast() {
  return `<div class="toast" id="toast"><span class="ok">✓</span><span>${escapeHtml(tr("addedToCart"))}</span><button type="button" data-action="open-cart">${escapeHtml(tr("viewCart"))}</button></div>`;
}

function wishlistLine(product) {
  const priced = hasPrice(product);
  const qty = state.cart[product.id] || 0;
  return `<div class="line wish-line">
    <img src="${escapeAttr(product.image)}" alt="${escapeAttr(product.name)}" />
    <div>
      <h3>${escapeHtml(product.name)}</h3>
      <div class="sub">${escapeHtml(product.size)} · ${formatPrice(product.price)}</div>
      ${product.offer ? `<div class="offer-badge">${escapeHtml(product.offer)}</div>` : ""}
      ${
        !priced
          ? `<a class="add-btn call-btn" href="${emailHref()}">${escapeHtml(tr("email"))}</a>`
          : qty
            ? qtyControl(product.id, qty)
            : `<button class="add-btn" type="button" data-action="add" data-id="${product.id}">${escapeHtml(tr("add"))}</button>`
      }
    </div>
    <div class="line-side">
      <button class="trash" type="button" data-action="wish" data-id="${product.id}" aria-label="${escapeAttr(wishLabel(product, true))}">${icons.trash}</button>
    </div>
  </div>`;
}

function pageScroller() {
  const scroller = document.querySelector(".page-scroll");
  if (!scroller) return null;
  const overflowY = getComputedStyle(scroller).overflowY;
  return overflowY === "auto" || overflowY === "scroll" ? scroller : null;
}

function render() {
  const app = document.querySelector("#app");
  const active = document.activeElement;
  const focusId = active?.id;
  const focusName = active?.name;
  const cursor = active?.selectionStart;
  const scroller = pageScroller();
  const scrollTop = scroller ? scroller.scrollTop : window.scrollY;
  applyDocumentLang();
  app.innerHTML = `<div class="page ${state.drawer ? "drawer-open" : ""}">
    ${renderHeader()}
    <div class="page-scroll">
      <main>
        ${renderLanding()}
        ${renderShipping()}
        ${renderCatalog()}
        ${renderVisit()}
      </main>
      ${renderFooter()}
    </div>
    ${renderDrawer()}
    ${renderContactButtons()}
    ${renderToast()}
  </div>`;

  const nextScroller = pageScroller();
  if (nextScroller) nextScroller.scrollTop = scrollTop;
  else window.scrollTo(0, scrollTop);

  if (focusId === "search") {
    const input = document.querySelector("#search");
    input.focus();
    input.setSelectionRange(cursor, cursor);
  } else if (focusName) {
    const input = document.querySelector(`[name="${focusName}"]`);
    if (input) {
      input.focus();
      if (typeof cursor === "number") input.setSelectionRange(cursor, cursor);
    }
  }
}

function showToast(message = tr("addedToCart"), action = "open-cart", actionLabel = tr("viewCart")) {
  const toast = document.querySelector("#toast");
  const text = toast.querySelector("span:nth-child(2)");
  const button = toast.querySelector("button");
  if (text) text.textContent = message;
  if (button) {
    button.dataset.action = action;
    button.textContent = actionLabel;
  }
  toast.classList.add("show");
  clearTimeout(state.toastTimer);
  state.toastTimer = setTimeout(() => toast.classList.remove("show"), 3200);
}

function addToCart(id) {
  const product = productById(id);
  if (!hasPrice(product)) return;
  state.cart[id] = (state.cart[id] || 0) + 1;
  saveCart();
  render();
  showToast();
}

function setQty(id, qty) {
  if (qty <= 0) delete state.cart[id];
  else state.cart[id] = qty;
  saveCart();
  if (state.drawer === "checkout" && cartCount() === 0) state.drawer = "cart";
  render();
}

function productPhotoUrl(image) {
  const value = String(image || "").trim();
  if (!value) return "";
  if (/^https?:\/\//i.test(value)) return value;
  const path = value.startsWith("/") ? value : `/${value}`;
  const base = String(CONTACT.siteUrl || "").replace(/\/$/, "");
  return base ? `${base}${path}` : path;
}

function orderWhatsAppText(order) {
  const lines = order.items.flatMap((item) => {
    const viewed = viewLine(item);
    const unit = formatPrice(viewed.price);
    const line = formatPrice(viewed.price * viewed.qty);
    const photo = productPhotoUrl(viewed.image);
    const productLine = `- ${viewed.name} × ${viewed.qty} × ${unit} = ${line}`;
    return photo ? [productLine, `  ${tr("photo")}: ${photo}`] : [productLine];
  });
  return [
    tr("newOrder", { id: order.id }),
    ...lines,
    `${tr("total")}: ${formatPrice(order.total)}`,
    `${tr("customer")}: ${order.customerName}`,
    `${tr("phone")}: ${order.phone}`,
    `${tr("address")}: ${order.address}`,
    `${tr("location")}: ${order.location}`,
    `${tr("payment")}: ${tr("cashOnDelivery")}`,
  ].join("\n");
}

function orderWhatsAppUrl(order) {
  const number = state.config.whatsappNumber || CONTACT.whatsappNumber;
  return `https://wa.me/${number}?text=${encodeURIComponent(orderWhatsAppText(order))}`;
}

function emailStatusMarkup() {
  if (state.emailStatus === "sending") {
    return `<p class="email-status pending">${escapeHtml(tr("emailSending"))}</p>`;
  }
  if (state.emailStatus === "sent") {
    return `<p class="email-status sent">${escapeHtml(tr("emailSent"))}</p>`;
  }
  if (state.emailStatus === "failed") {
    return `<p class="email-status failed">${escapeHtml(tr("emailFailed"))}</p>`;
  }
  return "";
}

async function notifyOrderEmail(order) {
  state.emailStatus = "sending";
  if (state.drawer === "confirm") render();
  try {
    const response = await fetch("/api/order-email", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        id: order.id,
        customerName: order.customerName,
        phone: order.phone,
        address: order.address,
        location: order.location,
        paymentMethod: "cash_on_delivery",
        items: order.items.map((item) => ({ productId: item.productId, qty: item.qty })),
      }),
    });
    const data = await response.json().catch(() => ({}));
    state.emailStatus = response.ok && data.ok ? "sent" : "failed";
  } catch {
    state.emailStatus = "failed";
  }
  if (state.drawer === "confirm" && state.order?.id === order.id) render();
}

function readCheckoutForm() {
  const form = document.querySelector("#checkout-form");
  if (!form) return;
  const data = new FormData(form);
  state.checkout = {
    customerName: String(data.get("customerName") || ""),
    phone: String(data.get("phone") || ""),
    address: String(data.get("address") || ""),
    location: String(data.get("location") || ""),
  };
}

function newOrderId() {
  const day = new Date().toISOString().slice(0, 10).replaceAll("-", "");
  const bytes = new Uint8Array(3);
  crypto.getRandomValues(bytes);
  const suffix = [...bytes].map((byte) => byte.toString(16).padStart(2, "0")).join("").toUpperCase();
  return `AP-${day}-${suffix}`;
}

function submitOrder() {
  readCheckoutForm();
  const { customerName, phone, address, location } = state.checkout;
  if (customerName.trim().length < 2 || phone.trim().length < 6 || address.trim().length < 5 || location.trim().length < 2) {
    state.checkoutError = "required";
    render();
    return;
  }
  const lines = cartLines();
  if (!lines.length) {
    state.checkoutError = "empty";
    state.drawer = "cart";
    render();
    return;
  }
  const order = {
    id: newOrderId(),
    customerName: customerName.trim(),
    phone: phone.trim(),
    address: address.trim(),
    location: location.trim(),
    paymentMethod: "cash_on_delivery",
    total: lines.reduce((sum, line) => sum + line.price * line.qty, 0),
    items: lines.map((line) => ({
      productId: line.id,
      name: line.name,
      size: line.size,
      price: line.price,
      qty: line.qty,
      image: line.image,
    })),
  };
  state.order = order;
  localStorage.setItem(ORDER_KEY, JSON.stringify(order));
  state.cart = {};
  saveCart();
  state.drawer = "confirm";
  state.checkoutError = "";
  state.emailStatus = "sending";
  state.submitting = false;
  window.open(orderWhatsAppUrl(order), "_blank", "noopener");
  render();
  notifyOrderEmail(order);
}

function setLanguage(lang) {
  const next = LANGUAGES.some((language) => language.id === lang) ? lang : state.lang;
  state.lang = next;
  state.langOpen = false;
  saveLang(next);
  render();
}

function onClick(event) {
  const langWrap = event.target.closest(".lang-wrap");
  if (state.langOpen && !langWrap) {
    state.langOpen = false;
    if (!event.target.closest("[data-action]")) {
      render();
      return;
    }
  }

  const target = event.target.closest("[data-action]");
  if (!target) return;
  const action = target.dataset.action;
  const id = target.dataset.id;

  if (action === "toggle-lang") {
    state.langOpen = !state.langOpen;
    render();
    return;
  }
  if (action === "set-lang") {
    setLanguage(id);
    return;
  }
  if (action === "browse") {
    const catalog = document.querySelector("#catalog");
    const scroller = pageScroller();
    if (catalog && scroller) {
      const top = catalog.getBoundingClientRect().top - scroller.getBoundingClientRect().top + scroller.scrollTop;
      scroller.scrollTo({ top, behavior: "smooth" });
    } else {
      catalog?.scrollIntoView({ behavior: "smooth" });
    }
  }
  if (action === "category") {
    state.category = id;
    render();
  }
  if (action === "open-wishlist") {
    state.langOpen = false;
    state.drawer = "wishlist";
    render();
  }
  if (action === "wish") {
    const product = productById(id);
    const removing = state.wishlist.includes(id);
    state.wishlist = removing
      ? state.wishlist.filter((item) => item !== id)
      : [...state.wishlist, id];
    saveWish();
    render();
    if (product && !removing && state.drawer !== "wishlist") {
      showToast(tr("savedToWishlist"), "open-wishlist", tr("viewWishlist"));
    }
  }
  if (action === "detail") {
    state.langOpen = false;
    state.detailId = id;
    state.drawer = "product";
    render();
  }
  if (action === "add") addToCart(id);
  if (action === "inc") setQty(id, (state.cart[id] || 0) + 1);
  if (action === "dec") setQty(id, (state.cart[id] || 0) - 1);
  if (action === "remove") setQty(id, 0);
  if (action === "open-cart") {
    state.langOpen = false;
    state.drawer = "cart";
    render();
  }
  if (action === "checkout" && cartCount()) {
    state.drawer = "checkout";
    render();
  }
  if (action === "submit-order") submitOrder();
  if (action === "close-drawer") {
    state.drawer = null;
    state.detailId = null;
    render();
  }
}

function renderCatalogOnly() {
  const catalog = document.querySelector("#catalog");
  if (!catalog) {
    render();
    return;
  }
  catalog.outerHTML = renderCatalog();
}

function onInput(event) {
  if (event.target.id === "search") {
    state.query = event.target.value;
    renderCatalogOnly();
  }
  if (event.target.closest("#checkout-form")) {
    readCheckoutForm();
    if (state.checkoutError) {
      state.checkoutError = "";
      event.target.closest("#checkout-form")?.querySelector(".form-error")?.remove();
    }
  }
}

function onChange(event) {
  if (event.target.id === "sort") {
    state.sort = event.target.value;
    render();
  }
}

function onKeydown(event) {
  if (event.key === "Escape" && state.langOpen) {
    state.langOpen = false;
    render();
  }
}

function bootShop() {
  document.addEventListener("click", onClick);
  document.addEventListener("input", onInput);
  document.addEventListener("change", onChange);
  document.addEventListener("keydown", onKeydown);
  state.products = PRODUCTS;
  state.lang = loadLang();
  state.config = {
    ...state.config,
    phones: CONTACT.phones,
    email: CONTACT.email,
    facebookUrl: CONTACT.facebookUrl,
    instagramUrl: CONTACT.instagramUrl,
    handle: CONTACT.handle,
    location: CONTACT.location,
    whatsappNumber: CONTACT.whatsappNumber,
    whatsappDisplay: CONTACT.whatsappDisplay,
  };
  const validIds = new Set(PRODUCTS.filter(hasPrice).map((product) => product.id));
  const knownIds = new Set(PRODUCTS.map((product) => product.id));
  state.cart = Object.fromEntries(Object.entries(state.cart).filter(([id]) => validIds.has(id)));
  state.wishlist = [...new Set(state.wishlist.filter((id) => knownIds.has(id)))];
  saveCart();
  saveWish();
  state.ready = true;
  render();
}

bootShop();
