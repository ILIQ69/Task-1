const FALLBACK_PRODUCTS = [
  { id: 1, title: "Потужноноутбук 16 Pro", price: 69676, category: "Ноутбуки", image: "https://i.pinimg.com/736x/bb/fb/7f/bbfb7fe28b2bb34337d98a2a4c5508d6.jpg" },
  { id: 2, title: "Потужнофон 16 Pro", price: 67676, category: "Смартфони", image: "https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcTOIWZAK8ueoMCZ7XHj19uyZoEJazWsNdbMXg&s" },
  { id: 3, title: "Потужновушники Ptzhn F3", price: 6767, category: "Навушники", image: "https://i.pinimg.com/736x/e0/dc/68/e0dc684f2b8b387a9ba0756cf8c4628f.jpg" },
  { id: 4, title: "ПотужноПК Ptzhn Station", price: 126767, category: "Комп'ютери", image: "https://i.pinimg.com/736x/e3/16/d1/e316d1eea271886f136efdd3491bd483.jpg" },
  { id: 5, title: "Потужномонітор 67 Vision", price: 26767, category: "Монітори", image: "https://i.pinimg.com/736x/99/08/d1/9908d17481995e266c04dff93723ca7d.jpg" },
  { id: 6, title: "Потужномиша Ptzhn Click", price: 3676, category: "Периферія", image: "https://i.pinimg.com/736x/af/8a/ea/af8aea4de1bcb579f371763d18538117.jpg" },
];

const ui = window.UIPlugins || {};

const THEME_STORAGE_KEY = "techshop_theme";
const CART_STORAGE_KEY = "techshop_cart";
const DRAFT_ORDER_KEY = "techshop_order_draft";
const FAVORITES_STORAGE_KEY = "techshop_favorites";
const PAGE_SIZE = 6;

const themeToggleBtn = document.getElementById("themeToggleBtn");
const container = document.querySelector(".products-grid");
const favoritesZone = document.getElementById("favoritesZone");
const searchInput = document.getElementById("searchInput");
const categoryFilter = document.getElementById("categoryFilter") || document.getElementById("categorySelect");
const sortSelect = document.getElementById("sortSelect");
const resetFiltersBtn = document.getElementById("resetFiltersBtn");
const shareCatalogBtn = document.getElementById("shareCatalogBtn") || document.getElementById("shareLinkBtn");
const searchResultCount = document.getElementById("searchResultCount") || document.getElementById("catalogInfo");
const cartButton = document.querySelector(".btn-cart");
const cartOverlay = document.getElementById("cartOverlay");
const closeBtn = document.getElementById("closeCartBtn");
const orderForm = document.getElementById("checkoutOrderForm");
const dtoPreviewOutput = document.getElementById("dtoPreviewOutput");
const copyDtoBtn = document.getElementById("copyDtoBtn");

// ===================== Сховище =====================
function loadArray(key) {
  try {
    const parsed = JSON.parse(localStorage.getItem(key) || "[]");
    return Array.isArray(parsed) ? parsed : [];
  } catch (error) {
    console.error(`Помилка читання ${key}:`, error);
    return [];
  }
}

function saveArray(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch (error) {
    console.error(`Помилка збереження ${key}:`, error);
  }
}

let products = [];
let cart = loadArray(CART_STORAGE_KEY);
let favoriteProductIds = loadArray(FAVORITES_STORAGE_KEY)
  .map(Number)
  .filter((id) => Number.isInteger(id) && id > 0);

// ===================== Тема =====================
function applyTheme(themeName) {
  const isDark = themeName === "dark";
  document.body.classList.toggle("dark-theme", isDark);

  if (themeToggleBtn) {
    const text = themeToggleBtn.querySelector(".theme-text");
    let icon = themeToggleBtn.querySelector("[data-lucide], .theme-icon");
    if (!icon) {
      icon = document.createElement("i");
      icon.className = "ui-icon theme-icon";
      themeToggleBtn.prepend(icon);
    }
    icon.setAttribute("data-lucide", isDark ? "sun" : "moon");
    if (text) text.textContent = isDark ? "Світла тема" : "Темна тема";
  }

  ui.refreshIcons?.();
}

function initTheme() {
  const saved = localStorage.getItem(THEME_STORAGE_KEY);
  const prefersDark = window.matchMedia("(prefers-color-scheme: dark)").matches;
  applyTheme(saved || (prefersDark ? "dark" : "light"));
}

themeToggleBtn?.addEventListener("click", () => {
  const newTheme = document.body.classList.contains("dark-theme") ? "light" : "dark";
  applyTheme(newTheme);
  localStorage.setItem(THEME_STORAGE_KEY, newTheme);
});

// ===================== Каталог =====================
function renderProducts(items) {
  if (!container) return;

  container.innerHTML = items
    .map(
      (product, idx) => `
        <article class="product-card" draggable="true" data-id="${product.id}" data-aos="fade-up" data-aos-delay="${(idx % 3) * 80}">
          <img src="${product.image}" alt="${product.title}" class="product-img" loading="lazy">
          <h3>${product.title}</h3>
          <p class="price">$${product.price}</p>
          <button type="button" class="btn btn-buy" data-id="${product.id}">
            <i data-lucide="shopping-cart" class="ui-icon"></i>
            <span>Купити</span>
          </button>
        </article>
      `
    )
    .join("");

  ui.refreshIcons?.();
  ui.refreshScrollAnimations?.();
}

function populateCategories() {
  if (!categoryFilter) return;
  const categories = [...new Set(products.map((p) => p.category))];
  categoryFilter.innerHTML =
    '<option value="all">Усі категорії</option>' +
    categories.map((c) => `<option value="${c}">${c}</option>`).join("");
}

function restoreCatalogStateFromUrl() {
  const params = new URLSearchParams(window.location.search);
  if (searchInput) searchInput.value = params.get("q") || "";

  [[categoryFilter, "category", "all"], [sortSelect, "sort", "default"]].forEach(
    ([select, name, fallback]) => {
      if (!select) return;
      const value = params.get(name);
      const exists = [...select.options].some((o) => o.value === value);
      select.value = exists ? value : fallback;
    }
  );
}

function syncUrlFromControls() {
  const params = new URLSearchParams(window.location.search);
  const values = {
    q: [searchInput?.value.trim() || "", ""],
    category: [categoryFilter?.value || "all", "all"],
    sort: [sortSelect?.value || "default", "default"],
  };

  Object.entries(values).forEach(([name, [value, fallback]]) => {
    if (value === fallback) params.delete(name);
    else params.set(name, value);
  });

  const query = params.toString();
  history.replaceState(null, "", `${location.pathname}${query ? `?${query}` : ""}`);
}

function applyCatalogState() {
  const query = searchInput?.value.trim().toLowerCase() || "";
  const category = categoryFilter?.value || "all";
  const sort = sortSelect?.value || "default";

  const filtered = products.filter(
    (p) => p.title.toLowerCase().includes(query) && (category === "all" || p.category === category)
  );

  if (sort.endsWith("asc")) filtered.sort((a, b) => a.price - b.price);
  if (sort.endsWith("desc")) filtered.sort((a, b) => b.price - a.price);

  const visible = filtered.slice(0, PAGE_SIZE);

  if (searchResultCount) {
    searchResultCount.textContent = filtered.length
      ? `Показано ${visible.length} з ${filtered.length} товарів`
      : "Товарів не знайдено";
  }

  syncUrlFromControls();
  renderProducts(visible);
}

searchInput?.addEventListener("input", applyCatalogState);
categoryFilter?.addEventListener("change", applyCatalogState);
sortSelect?.addEventListener("change", applyCatalogState);

resetFiltersBtn?.addEventListener("click", () => {
  if (searchInput) searchInput.value = "";
  if (categoryFilter) categoryFilter.value = "all";
  if (sortSelect) sortSelect.value = "default";
  applyCatalogState();
  ui.showToast?.("Фільтри скинуто", "info");
});

shareCatalogBtn?.addEventListener("click", async () => {
  syncUrlFromControls();
  await ui.copyTextWithToast?.(window.location.href, "Посилання на каталог скопійовано!");
});

// ===================== Кошик =====================
function addToCart(product) {
  if (cart.some((item) => item.id === product.id)) {
    cart = cart.map((item) =>
      item.id === product.id ? { ...item, quantity: item.quantity + 1 } : item
    );
  } else {
    cart = [...cart, { ...product, quantity: 1 }];
  }

  saveArray(CART_STORAGE_KEY, cart);
  updateUI();
  ui.showToast?.(`Додано до кошика: ${product.title}`, "success");
}

function calculateTotal() {
  return cart.reduce((total, item) => total + item.price * item.quantity, 0);
}

function updateUI() {
  const counter = document.querySelector(".cart-counter");
  const totalElement = document.getElementById("cartTotalSum");
  const itemsElement = document.getElementById("cartItemsContainer");

  if (counter) counter.textContent = cart.reduce((sum, item) => sum + item.quantity, 0);
  if (totalElement) totalElement.textContent = calculateTotal().toFixed(2);
  if (!itemsElement) return;

  itemsElement.innerHTML = cart.length
    ? cart
        .map(
          (item) => `
            <div class="cart-item">
              <img src="${item.image}" alt="${item.title}" style="width: 50px; height: 50px; object-fit: cover;">
              <span>${item.title}</span>
              <span>$${item.price} × ${item.quantity}</span>
            </div>
          `
        )
        .join("")
    : "<p>Кошик порожній.</p>";
}

document.addEventListener("click", (event) => {
  const button = event.target.closest(".btn-buy, .btn-promo-buy");
  if (!button) return;

  const id = Number(button.dataset.id || button.dataset.productId);
  const product = products.find((p) => p.id === id);

  if (product) addToCart(product);
  else ui.showToast?.("Товар тимчасово недоступний", "error");
});

cartButton?.addEventListener("click", (event) => {
  event.preventDefault();
  cartOverlay?.classList.remove("hidden");
  updateUI();
});

closeBtn?.addEventListener("click", () => cartOverlay?.classList.add("hidden"));

cartOverlay?.addEventListener("click", (event) => {
  if (event.target === cartOverlay) cartOverlay.classList.add("hidden");
});

// ===================== Улюблене =====================
function renderFavoritesZone() {
  if (!favoritesZone) return;

  const items = products.filter((p) => favoriteProductIds.includes(p.id));

  favoritesZone.innerHTML = items.length
    ? `
      <h4>Обрані товари (${items.length}):</h4>
      <div class="fav-chips" style="display: flex; gap: 8px; flex-wrap: wrap; margin-top: 8px; justify-content: center;">
        ${items
          .map(
            (item) => `
          <span class="fav-chip" style="background: var(--bg-primary); border: 1px solid var(--border-color); padding: 4px 10px; border-radius: 20px; font-size: 13px; display: inline-flex; align-items: center; gap: 6px;">
            ${item.title}
            <button type="button" class="btn-remove-fav" data-id="${item.id}" style="border:none; background:none; cursor:pointer; color:red;">×</button>
          </span>
        `
          )
          .join("")}
      </div>
    `
    : `
      <i data-lucide="heart" class="ui-icon"></i>
      <p class="empty-fav">Перетягніть сюди товари в Улюблене</p>
    `;

  ui.refreshIcons?.();
}

container?.addEventListener("dragstart", (event) => {
  const card = event.target.closest(".product-card");
  if (!card) return;
  event.dataTransfer.setData("text/plain", String(card.dataset.id || ""));
  event.dataTransfer.effectAllowed = "copy";
  card.classList.add("dragging");
});

container?.addEventListener("dragend", (event) => {
  event.target.closest(".product-card")?.classList.remove("dragging");
});

favoritesZone?.addEventListener("dragover", (event) => {
  event.preventDefault();
  event.dataTransfer.dropEffect = "copy";
  favoritesZone.classList.add("drag-over");
});

favoritesZone?.addEventListener("dragleave", (event) => {
  if (!favoritesZone.contains(event.relatedTarget)) {
    favoritesZone.classList.remove("drag-over");
  }
});

favoritesZone?.addEventListener("drop", (event) => {
  event.preventDefault();
  favoritesZone.classList.remove("drag-over");

  const id = Number(event.dataTransfer.getData("text/plain"));
  const product = products.find((p) => p.id === id);
  if (!product) return;

  if (favoriteProductIds.includes(id)) {
    ui.showToast?.("Товар уже в Улюбленому", "info");
    return;
  }

  favoriteProductIds = [...favoriteProductIds, id];
  saveArray(FAVORITES_STORAGE_KEY, favoriteProductIds);
  renderFavoritesZone();
  ui.showToast?.(`Додано в Улюблене: ${product.title}`, "info");
});

favoritesZone?.addEventListener("click", (event) => {
  const button = event.target.closest(".btn-remove-fav");
  if (!button) return;

  const id = Number(button.dataset.id);
  favoriteProductIds = favoriteProductIds.filter((itemId) => itemId !== id);
  saveArray(FAVORITES_STORAGE_KEY, favoriteProductIds);
  renderFavoritesZone();
});

// ===================== Оформлення замовлення =====================
function validateCheckoutForm(name, phone, email) {
  const checks = [
    ["nameError", name.split(" ").filter(Boolean).length >= 2 && name.length >= 5,
      "Введіть повне ім'я та прізвище (щонайменше 2 слова)."],
    ["phoneError", /^\+?380\d{9}$/.test(phone),
      "Введіть коректний номер у форматі +380XXXXXXXXX."],
    ["emailError", /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/.test(email),
      "Введіть дійсну поштову адресу (наприклад, user@mail.com)."],
  ];

  checks.forEach(([id, ok, message]) => {
    const element = document.getElementById(id);
    if (element) element.textContent = ok ? "" : message;
  });

  return checks.every(([, ok]) => ok);
}

orderForm?.addEventListener("submit", (event) => {
  event.preventDefault();

  const raw = Object.fromEntries(new FormData(orderForm).entries());
  const data = {
    ...raw,
    client_name: raw.clientName ?? "",
    client_phone: raw.clientPhone ?? "",
    client_email: raw.clientEmail ?? "",
    promo_code: raw.orderPromo ?? "",
  };

  const name = String(data.client_name).trim().replace(/\s+/g, " ");
  const phone = String(data.client_phone).replace(/[\s()-]/g, "");
  const email = String(data.client_email).trim().toLowerCase();

  if (!validateCheckoutForm(name, phone, email)) {
    ui.showToast?.("Перевірте коректність заповнення полів форми", "error");
    return;
  }

  try {
    if (!window.OrderProcessingService) {
      throw new Error("Сервіс замовлень не підключено");
    }

    const orderService = new window.OrderProcessingService();
    const orderDTO = orderService.buildOrderDTO(data, cart);
    window.lastOrderDTO = orderDTO;
    console.log("Payload для fetch():", orderService.prepareRequestPayload(orderDTO));

    if (dtoPreviewOutput) {
      dtoPreviewOutput.textContent = JSON.stringify(orderDTO, null, 2);
      const details = dtoPreviewOutput.closest("details");
      if (details) details.open = true;
    }

    const result = orderService.parseServerResponse({
      success: true,
      status: 201,
      data: { order_id: `ORD-${Date.now()}`, created_at: new Date().toISOString() },
    });

    if (!result.success) {
      ui.showToast?.(result.error, "error");
      return;
    }

    ui.showToast?.(result.confirmationMessage, "success");
    cart = [];
    saveArray(CART_STORAGE_KEY, cart);
    updateUI();
    sessionStorage.removeItem(DRAFT_ORDER_KEY);
    orderForm.reset();
  } catch (error) {
    console.error("Помилка підготовки замовлення:", error);
    ui.showToast?.(error.message, "error");
  }
});

copyDtoBtn?.addEventListener("click", () => {
  ui.copyTextWithToast?.(dtoPreviewOutput?.textContent || "", "DTO скопійовано в буфер обміну");
});

// ===================== Чернетка форми =====================
const DRAFT_FIELDS = ["clientName", "clientPhone", "clientEmail", "orderPromo"];

orderForm?.addEventListener("input", () => {
  const draft = Object.fromEntries(
    DRAFT_FIELDS.map((id) => [id, document.getElementById(id)?.value || ""])
  );
  sessionStorage.setItem(DRAFT_ORDER_KEY, JSON.stringify(draft));
});

function restoreOrderFormDraft() {
  try {
    const draft = JSON.parse(sessionStorage.getItem(DRAFT_ORDER_KEY) || "{}");
    DRAFT_FIELDS.forEach((id) => {
      const field = document.getElementById(id);
      if (field && draft[id]) field.value = draft[id];
    });
  } catch (error) {
    console.error("Помилка відновлення чернетки:", error);
  }
}

// ===================== Синхронізація вкладок =====================
window.addEventListener("storage", (event) => {
  if (event.key === CART_STORAGE_KEY) {
    cart = loadArray(CART_STORAGE_KEY);
    updateUI();
  }
  if (event.key === THEME_STORAGE_KEY) {
    applyTheme(event.newValue || "light");
  }
  if (event.key === FAVORITES_STORAGE_KEY) {
    favoriteProductIds = loadArray(FAVORITES_STORAGE_KEY)
      .map(Number)
      .filter((id) => Number.isInteger(id) && id > 0);
    renderFavoritesZone();
  }
});

// ===================== Запуск =====================
function init() {
  initTheme();
  products = FALLBACK_PRODUCTS;
  document.getElementById("loader")?.classList.add("hidden");
  populateCategories();
  restoreCatalogStateFromUrl();
  applyCatalogState();
  renderFavoritesZone();
  updateUI();
  restoreOrderFormDraft();
  ui.initPromoSlider?.();
  ui.initScrollAnimations?.();
  ui.refreshIcons?.();
}

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", init);
} else {
  init();
}