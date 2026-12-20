const FALLBACK_PRODUCTS = [
  {
    id: 1,
    title: "Потужноноутбук 16 Pro",
    price: 69676,
    category: "Ноутбуки",
    image: "https://i.pinimg.com/736x/bb/fb/7f/bbfb7fe28b2bb34337d98a2a4c5508d6.jpg",
  },
  {
    id: 2,
    title: "Потужнофон 16 Pro",
    price: 67676,
    category: "Смартфони",
    image: "https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcTOIWZAK8ueoMCZ7XHj19uyZoEJazWsNdbMXg&s",
  },
  {
    id: 3,
    title: "Потужновушники Ptzhn F3",
    price: 6767,
    category: "Навушники",
    image: "https://i.pinimg.com/736x/e0/dc/68/e0dc684f2b8b387a9ba0756cf8c4628f.jpg",
  },
  {
    id: 4,
    title: "ПотужноПК Ptzhn Station",
    price: 126767,
    category: "Комп'ютери",
    image: "https://i.pinimg.com/736x/e3/16/d1/e316d1eea271886f136efdd3491bd483.jpg",
  },
  {
    id: 5,
    title: "Потужномонітор 67 Vision",
    price: 26767,
    category: "Монітори",
    image: "https://i.pinimg.com/736x/99/08/d1/9908d17481995e266c04dff93723ca7d.jpg",
  },
  {
    id: 6,
    title: "Потужномиша Ptzhn Click",
    price: 3676,
    category: "Периферія",
    image: "https://i.pinimg.com/736x/af/8a/ea/af8aea4de1bcb579f371763d18538117.jpg",
  },
];

const ui = window.UIPlugins || {};

const themeToggleBtn = document.getElementById("themeToggleBtn");
const THEME_STORAGE_KEY = "techshop_theme";
const CART_STORAGE_KEY = "techshop_cart";
const DRAFT_ORDER_KEY = "techshop_order_draft";
const FAVORITES_STORAGE_KEY = "techshop_favorites";
const PAGE_SIZE = 6;

function applyTheme(themeName) {
  const themeText = themeToggleBtn?.querySelector(".theme-text");
  let themeIcon = themeToggleBtn?.querySelector("[data-lucide], .theme-icon");

  if (themeToggleBtn && !themeIcon) {
    themeIcon = document.createElement("i");
    themeIcon.className = "ui-icon theme-icon";
    themeToggleBtn.prepend(themeIcon);
  }

  if (themeName === "dark") {
    document.body.classList.add("dark-theme");
    if (themeIcon) themeIcon.setAttribute("data-lucide", "sun");
    if (themeText) themeText.textContent = "Світла тема";
  } else {
    document.body.classList.remove("dark-theme");
    if (themeIcon) themeIcon.setAttribute("data-lucide", "moon");
    if (themeText) themeText.textContent = "Темна тема";
  }

  ui.refreshIcons?.();
}

function initTheme() {
  const savedTheme = localStorage.getItem(THEME_STORAGE_KEY);
  if (savedTheme) {
    applyTheme(savedTheme);
  } else {
    const prefersDark = window.matchMedia("(prefers-color-scheme: dark)").matches;
    applyTheme(prefersDark ? "dark" : "light");
  }
}

if (themeToggleBtn) {
  themeToggleBtn.addEventListener("click", () => {
    const isCurrentlyDark = document.body.classList.contains("dark-theme");
    const newTheme = isCurrentlyDark ? "light" : "dark";
    applyTheme(newTheme);
    localStorage.setItem(THEME_STORAGE_KEY, newTheme);
  });
}

initTheme();

let globalStoreProducts = [];
const container = document.querySelector(".products-grid");
const favoritesZone = document.getElementById("favoritesZone");
const searchInput = document.getElementById("searchInput");
const categoryFilter = document.getElementById("categoryFilter");
const sortSelect = document.getElementById("sortSelect");
const resetFiltersBtn = document.getElementById("resetFiltersBtn");
const shareCatalogBtn = document.getElementById("shareCatalogBtn");
const searchResultCount = document.getElementById("searchResultCount");

function loadCartFromStorage() {
  const rawData = localStorage.getItem(CART_STORAGE_KEY);
  if (!rawData) return [];

  try {
    const parsedCart = JSON.parse(rawData);
    return Array.isArray(parsedCart) ? parsedCart : [];
  } catch (error) {
    console.error("Помилка парсингу кошика з localStorage:", error);
    localStorage.removeItem(CART_STORAGE_KEY);
    return [];
  }
}

function saveCartToStorage() {
  try {
    localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(cart));
  } catch (error) {
    console.error("Помилка збереження кошика у Web Storage:", error);
  }
}

let cart = loadCartFromStorage();

// ===================== ЛР №18: імутабельне оновлення кошика =====================
function toCartItemSnapshot(product) {
  const { description, rating, ...cleanFields } = product;
  return {
    ...cleanFields,
    quantity: 1,
  };
}

function updateCartQuantityImmutable(currentCart, productId, delta) {
  return currentCart
    .map((item) => {
      if (item.id !== productId) {
        return item;
      }
      return {
        ...item,
        quantity: item.quantity + delta,
      };
    })
    .filter((item) => item.quantity > 0);
}

function loadFavoritesFromStorage() {
  try {
    const rawData = localStorage.getItem(FAVORITES_STORAGE_KEY);
    const parsed = rawData ? JSON.parse(rawData) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch (error) {
    console.error("Помилка завантаження Favorites:", error);
    return [];
  }
}

let favoriteProductIds = loadFavoritesFromStorage();

function saveFavoritesToStorage() {
  localStorage.setItem(FAVORITES_STORAGE_KEY, JSON.stringify(favoriteProductIds));
}

function renderFavoritesZone() {
  if (!favoritesZone) return;

  if (favoriteProductIds.length === 0) {
    favoritesZone.innerHTML = `
      <i data-lucide="heart" class="ui-icon"></i>
      <p class="empty-fav">Перетягніть сюди товари в Улюблене</p>
    `;
    ui.refreshIcons?.();
    return;
  }

  const favoriteItems = globalStoreProducts.filter((product) =>
    favoriteProductIds.includes(product.id)
  );

  favoritesZone.innerHTML = `
    <h4>Обрані товари (${favoriteItems.length}):</h4>
    <div class="fav-chips" style="display: flex; gap: 8px; flex-wrap: wrap; margin-top: 8px; justify-content: center;">
      ${favoriteItems
        .map(
          (item) => `
        <span class="fav-chip" style="background: var(--bg-primary); border: 1px solid var(--border-color); padding: 4px 10px; border-radius: 20px; font-size: 13px; display: inline-flex; align-items: center; gap: 6px;">
          ${item.title.substring(0, 18)}...
          <button type="button" class="btn-remove-fav" data-id="${item.id}" style="border:none; background:none; cursor:pointer; color:red;">×</button>
        </span>
      `
        )
        .join("")}
    </div>
  `;
  ui.refreshIcons?.();
}

async function fetchProducts() {
  return FALLBACK_PRODUCTS;
}

function renderProducts(items) {
  if (!container) return;

  const htmlString = items
    .map(
      (product, idx) => `
        <article class="product-card" draggable="true" data-id="${product.id}" data-aos="fade-up" data-aos-delay="${(idx % 3) * 80}">
          <img src="${product.image}" alt="${product.title}" class="product-img">
          <h3>${product.title}</h3>
          <p class="price">$${product.price}</p>
          <button class="btn btn-buy" data-id="${product.id}">
            <i data-lucide="shopping-cart" class="ui-icon"></i>
            <span>Купити</span>
          </button>
        </article>
      `
    )
    .join("");

  container.innerHTML = htmlString;
  ui.refreshIcons?.();
  ui.refreshScrollAnimations?.();
}

function populateCategories(items) {
  if (!categoryFilter) return;
  const categories = [...new Set(items.map((item) => item.category).filter(Boolean))];
  const params = new URLSearchParams(window.location.search);
  const urlCategory = params.get("category") || "all";

  categoryFilter.innerHTML =
    '<option value="all">Усі категорії</option>' +
    categories.map((cat) => `<option value="${cat}">${cat}</option>`).join("");

  categoryFilter.value = categories.includes(urlCategory) ? urlCategory : "all";
}

function syncUrlFromControls() {
  const params = new URLSearchParams(window.location.search);
  const q = searchInput?.value.trim() || "";
  const cat = categoryFilter?.value || "all";
  const sort = sortSelect?.value || "default";

  q ? params.set("q", q) : params.delete("q");
  cat !== "all" ? params.set("category", cat) : params.delete("category");
  sort !== "default" ? params.set("sort", sort) : params.delete("sort");

  const nextUrl = `${window.location.pathname}${params.toString() ? `?${params}` : ""}`;
  window.history.replaceState(null, "", nextUrl);
}

function applyCatalogState() {
  const query = searchInput?.value.trim().toLowerCase() || "";
  const selectedCategory = categoryFilter?.value || "all";
  const sortMode = sortSelect?.value || "default";

  let filtered = globalStoreProducts.filter((product) => {
    const matchesQuery = product.title.toLowerCase().includes(query);
    const matchesCategory = selectedCategory === "all" || product.category === selectedCategory;
    return matchesQuery && matchesCategory;
  });

  if (sortMode === "price-asc") {
    filtered = [...filtered].sort((a, b) => a.price - b.price);
  } else if (sortMode === "price-desc") {
    filtered = [...filtered].sort((a, b) => b.price - a.price);
  }

  const totalFiltered = filtered.length;
  const visibleItems = filtered.slice(0, PAGE_SIZE);

  if (searchResultCount) {
    searchResultCount.textContent =
      totalFiltered === 0
        ? "Товарів не знайдено"
        : `Показано 1–${visibleItems.length} з ${totalFiltered} товарів`;
  }

  syncUrlFromControls();
  renderProducts(visibleItems);
}

function restoreCatalogStateFromUrl() {
  const params = new URLSearchParams(window.location.search);
  if (searchInput && params.has("q")) searchInput.value = params.get("q") || "";
  if (sortSelect && params.has("sort")) {
    const sortVal = params.get("sort");
    if (["default", "price-asc", "price-desc"].includes(sortVal)) {
      sortSelect.value = sortVal;
    }
  }
}

async function initShop() {
  const loader = document.getElementById("loader");

  if (loader) {
    loader.classList.remove("hidden");
  }
  if (container) container.innerHTML = "";

  try {
    const data = await fetchProducts();
    globalStoreProducts = data;
    if (loader) {
      loader.classList.add("hidden");
    }
    populateCategories(data);
    applyCatalogState();
    renderFavoritesZone();
  } catch (error) {
    if (loader) {
      loader.classList.add("hidden");
    }
    if (container) {
      container.innerHTML = `<p class="error">Помилка: ${error.message}</p>`;
    }
    ui.showToast?.(`Помилка: ${error.message}`, "error");
  }
}

container?.addEventListener("click", (event) => {
  const buyBtn = event.target.closest(".btn-buy");
  if (buyBtn) {
    const productId = Number(buyBtn.dataset.id);
    const selectedProduct = globalStoreProducts.find((p) => p.id === productId);
    if (selectedProduct) {
      addToCart(selectedProduct);
    }
  }
});

document.addEventListener("click", (event) => {
  const promoBtn = event.target.closest(".btn-promo-buy");
  if (!promoBtn) return;

  const id = Number(promoBtn.dataset.productId);
  const found =
    globalStoreProducts.find((p) => p.id === id) ||
    FALLBACK_PRODUCTS.find((p) => p.id === id);

  if (found) {
    addToCart(found);
  } else {
    ui.showToast?.("Акційний товар тимчасово недоступний", "error");
  }
});

function addToCart(product) {
  const existingItem = cart.find((item) => item.id === product.id);

  if (existingItem) {
    cart = updateCartQuantityImmutable(cart, product.id, 1);
  } else {
    cart = [...cart, toCartItemSnapshot(product)];
  }

  saveCartToStorage();
  updateUI();
  ui.showToast?.(`Додано до кошика: ${product.title}`, "success");
}

function calculateTotal() {
  return cart.reduce((total, item) => total + item.price * item.quantity, 0);
}

function updateCartSummary() {
  const totalItems = cart.reduce((total, item) => total + item.quantity, 0);
  const subtotalSum = calculateTotal();

  const cartCounter = document.querySelector(".cart-counter");
  const modalTotalElement = document.getElementById("cartTotalSum");

  if (cartCounter) cartCounter.textContent = totalItems;
  if (modalTotalElement) modalTotalElement.textContent = subtotalSum.toFixed(2);

  return subtotalSum;
}

function updateUI() {
  updateCartSummary();
  renderCartItems();
  console.log("Поточний кошик:", cart);
  console.log("Загальна сума:", calculateTotal().toFixed(2), "$");
}

restoreCatalogStateFromUrl();
initShop();

const cartButton = document.querySelector(".btn-cart");
const cartOverlay = document.getElementById("cartOverlay");
const closeBtn = document.getElementById("closeCartBtn");

function openCartModal(event) {
  if (event) event.preventDefault();
  cartOverlay?.classList.remove("hidden");
  renderCartItems();
}

function closeCartModal() {
  cartOverlay?.classList.add("hidden");
}

cartButton?.addEventListener("click", openCartModal);
closeBtn?.addEventListener("click", closeCartModal);

cartOverlay?.addEventListener("click", (event) => {
  if (event.target === cartOverlay) {
    closeCartModal();
  }
});

function renderCartItems() {
  const cartItemsContainer = document.getElementById("cartItemsContainer");
  const cartTotalSum = document.getElementById("cartTotalSum");

  if (!cartItemsContainer) return;

  if (cart.length === 0) {
    cartItemsContainer.innerHTML = "<p>Кошик порожній.</p>";
  } else {
    cartItemsContainer.innerHTML = cart
      .map(
        (item) => `
          <div class="cart-item">
            <img src="${item.image}" alt="${item.title}" style="width: 50px; height: 50px; object-fit: cover;">
            <span>${item.title}</span>
            <span>$${item.price} × ${item.quantity}</span>
          </div>
        `
      )
      .join("");
  }

  if (cartTotalSum) {
    cartTotalSum.textContent = calculateTotal().toFixed(2);
  }

  ui.refreshIcons?.();
}

// ===================== ЛР №18: інтеграція сервісу замовлення =====================
const orderService = new window.OrderProcessingService();
const dtoPreviewOutput = document.getElementById("dtoPreviewOutput");
const copyDtoBtn = document.getElementById("copyDtoBtn");
const orderForm = document.getElementById("checkoutOrderForm");

copyDtoBtn?.addEventListener("click", () => {
  ui.copyTextWithToast?.(dtoPreviewOutput?.textContent || "", "DTO скопійовано в буфер обміну");
});

if (orderForm) {
  orderForm.addEventListener("submit", (event) => {
    event.preventDefault();

    const rawFormObj = Object.fromEntries(new FormData(orderForm).entries());
    const normalizedFormData = {
      ...rawFormObj,
      client_name: rawFormObj.clientName ?? "",
      client_phone: rawFormObj.clientPhone ?? "",
      client_email: rawFormObj.clientEmail ?? "",
      promo_code: rawFormObj.orderPromo ?? "",
    };

    const cleanName = String(normalizedFormData.client_name).trim().replace(/\s+/g, " ");
    const cleanPhone = String(normalizedFormData.client_phone).replaceAll(/[\s\(\)\-]/g, "");
    const cleanEmail = String(normalizedFormData.client_email).trim().toLowerCase();

    if (!validateCheckoutForm(cleanName, cleanPhone, cleanEmail)) {
      ui.showToast?.("Перевірте коректність заповнення полів форми", "error");
      return;
    }

    try {
      const orderDTO = orderService.buildOrderDTO(normalizedFormData, cart);
      window.lastOrderDTO = orderDTO;

      const requestConfig = orderService.prepareRequestPayload(orderDTO);
      const formattedJson = JSON.stringify(orderDTO, null, 2);

      console.log("ЛР №18 — Заморожений DTO:", orderDTO);
      console.log("ЛР №18 — Payload для fetch():", requestConfig);

      if (dtoPreviewOutput) {
        dtoPreviewOutput.textContent = formattedJson;
        const previewBox = dtoPreviewOutput.closest("details");
        if (previewBox) previewBox.open = true;
      }

      const mockServerResponse = {
        success: true,
        status: 201,
        data: {
          order_id: `ORD-${Date.now()}`,
          created_at: new Date().toISOString(),
        },
      };

      const result = orderService.parseServerResponse(mockServerResponse);

      if (result.success) {
        ui.showToast?.(result.confirmationMessage, "success");
        cart = [];
        saveCartToStorage();
        updateUI();
        sessionStorage.removeItem(DRAFT_ORDER_KEY);
        orderForm.reset();
        ui.refreshIcons?.();
      } else {
        ui.showToast?.(result.error, "error");
      }
    } catch (error) {
      console.error("Помилка підготовки замовлення:", error.message);
      ui.showToast?.(error.message, "error");
    }
  });
}

function validateCheckoutForm(name, phone, email) {
  let isValid = true;

  const nameError = document.getElementById("nameError");
  const phoneError = document.getElementById("phoneError");
  const emailError = document.getElementById("emailError");

  if (nameError) nameError.textContent = "";
  if (phoneError) phoneError.textContent = "";
  if (emailError) emailError.textContent = "";

  const words = name.split(" ").filter(Boolean);
  if (words.length < 2 || name.length < 5) {
    if (nameError) {
      nameError.textContent = "Введіть повне ім'я та прізвище (щонайменше 2 слова).";
    }
    isValid = false;
  }

  const phonePattern = /^\+?380\d{9}$/;
  if (!phonePattern.test(phone)) {
    if (phoneError) {
      phoneError.textContent = "Введіть коректний номер у форматі +380XXXXXXXXX.";
    }
    isValid = false;
  }

  const emailPattern = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;
  if (!emailPattern.test(email)) {
    if (emailError) {
      emailError.textContent = "Введіть дійсну поштову адресу (наприклад, user@mail.com).";
    }
    isValid = false;
  }

  return isValid;
}

container?.addEventListener("dragstart", (event) => {
  const card = event.target.closest(".product-card");
  if (card) {
    event.dataTransfer.setData("text/plain", card.dataset.id);
    card.classList.add("dragging");
  }
});

container?.addEventListener("dragend", (event) => {
  const card = event.target.closest(".product-card");
  if (card) {
    card.classList.remove("dragging");
  }
});

if (favoritesZone) {
  favoritesZone.addEventListener("dragover", (event) => {
    event.preventDefault();
    favoritesZone.classList.add("drag-over");
  });

  favoritesZone.addEventListener("dragleave", () => {
    favoritesZone.classList.remove("drag-over");
  });

  favoritesZone.addEventListener("drop", (event) => {
    event.preventDefault();
    favoritesZone.classList.remove("drag-over");

    const productId = Number(event.dataTransfer.getData("text/plain"));
    if (productId && !favoriteProductIds.includes(productId)) {
      favoriteProductIds = [...favoriteProductIds, productId];
      saveFavoritesToStorage();
      renderFavoritesZone();
      ui.showToast?.("Додано в Улюблене", "info");
    }
  });

  favoritesZone.addEventListener("click", (event) => {
    if (event.target.classList.contains("btn-remove-fav")) {
      const idToRemove = Number(event.target.dataset.id);
      favoriteProductIds = favoriteProductIds.filter((id) => id !== idToRemove);
      saveFavoritesToStorage();
      renderFavoritesZone();
    }
  });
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

function saveOrderFormDraft() {
  if (!orderForm) return;

  const draftData = {
    clientName: document.getElementById("clientName")?.value || "",
    clientPhone: document.getElementById("clientPhone")?.value || "",
    clientEmail: document.getElementById("clientEmail")?.value || "",
    orderPromo: document.getElementById("orderPromo")?.value || "",
  };

  sessionStorage.setItem(DRAFT_ORDER_KEY, JSON.stringify(draftData));
}

function restoreOrderFormDraft() {
  const rawDraft = sessionStorage.getItem(DRAFT_ORDER_KEY);
  if (!rawDraft || !orderForm) return;

  try {
    const draft = JSON.parse(rawDraft);
    const clientNameEl = document.getElementById("clientName");
    const clientPhoneEl = document.getElementById("clientPhone");
    const clientEmailEl = document.getElementById("clientEmail");
    const orderPromoEl = document.getElementById("orderPromo");

    if (draft.clientName && clientNameEl) clientNameEl.value = draft.clientName;
    if (draft.clientPhone && clientPhoneEl) clientPhoneEl.value = draft.clientPhone;
    if (draft.clientEmail && clientEmailEl) clientEmailEl.value = draft.clientEmail;
    if (draft.orderPromo && orderPromoEl) orderPromoEl.value = draft.orderPromo;
  } catch (error) {
    console.error("Помилка відновлення чернетки замовлення:", error);
  }
}

if (orderForm) {
  orderForm.addEventListener("input", () => {
    saveOrderFormDraft();
  });
}

document.addEventListener("DOMContentLoaded", () => {
  updateUI();
  restoreOrderFormDraft();
  ui.initPromoSlider?.();
  ui.initScrollAnimations?.();
  ui.refreshIcons?.();
});

window.addEventListener("storage", (event) => {
  if (event.key === CART_STORAGE_KEY) {
    cart = loadCartFromStorage();
    updateUI();
  }

  if (event.key === THEME_STORAGE_KEY) {
    applyTheme(event.newValue || "light");
  }

  if (event.key === FAVORITES_STORAGE_KEY) {
    favoriteProductIds = loadFavoritesFromStorage();
    renderFavoritesZone();
  }
});