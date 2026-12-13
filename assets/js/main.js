/*const products = [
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
*/
let globalStoreProducts = [];

let cart = [];
const container = document.querySelector(".products-grid");

async function fetchProducts() {
  try {
    const response = await fetch("https://fakestoreapi.com/products?limit=8");

    if (!response.ok) {
      throw new Error(`HTTP помилка: ${response.status}`);
    }

    const realProducts = await response.json();
    return realProducts;
  } catch (error) {
    console.error("Помилка завантаження товарів:", error.message);
    throw error;
  }
}

function renderProducts(items) {
  const htmlString = items
    .map(
      (product) => `
        <article class="product-card" draggable="true" data-id="${product.id}">
          <img src="${product.image}" alt="${product.title}" class="product-img">
          <h3>${product.title}</h3>
          <p class="price">$${product.price}</p>
          <button class="btn btn-buy" data-id="${product.id}">Купити</button>
        </article>
      `
    )
    .join("");

  container.innerHTML = htmlString;
}

async function initShop() {
  const loader = document.getElementById("loader");

  if (loader) {
    loader.classList.remove("hidden");
  }
  container.innerHTML = "";

  try {
    const data = await fetchProducts();
    globalStoreProducts = data;
    if (loader) {
      loader.classList.add("hidden");
    }
    renderProducts(data);
  } catch (error) {
    if (loader) {
      loader.classList.add("hidden");
    }
    container.innerHTML = `<p class="error">Помилка: ${error.message}</p>`;
  }
}

container.addEventListener("click", (event) => {
  if (event.target.classList.contains("btn-buy")) {
    const productId = Number(event.target.dataset.id);
    const selectedProduct = globalStoreProducts.find((p) => p.id === productId);
    if (selectedProduct) {
      addToCart(selectedProduct);
    }
  }
});

function addToCart(product) {
  const existingItem = cart.find((item) => item.id === product.id);

  if (existingItem) {
    existingItem.quantity += 1;
  } else {
    cart.push({ ...product, quantity: 1 });
  }

  updateUI();
}

function calculateTotal() {
  return cart.reduce((total, item) => total + item.price * item.quantity, 0);
}

function updateUI() {
  const cartCounter = document.querySelector(".cart-counter");
  const totalItems = cart.reduce((sum, item) => sum + item.quantity, 0);

  if (cartCounter) {
    cartCounter.textContent = totalItems;
  }

  renderCartItems();

  console.log("Поточний кошик:", cart);
  console.log("Загальна сума:", calculateTotal(), "$");
}

initShop();

const cartButton = document.querySelector(".btn-cart");
const cartOverlay = document.getElementById("cartOverlay");
const closeBtn = document.getElementById("closeCartBtn");

function openCartModal(event) {
  if (event) event.preventDefault();
  cartOverlay.classList.remove("hidden");
  renderCartItems();
}

function closeCartModal() {
  cartOverlay.classList.add("hidden");
}

cartButton.addEventListener("click", openCartModal);
closeBtn.addEventListener("click", closeCartModal);

cartOverlay.addEventListener("click", (event) => {
  if (event.target === cartOverlay) {
    closeCartModal();
  }
});

function renderCartItems() {
  const cartItemsContainer = document.getElementById("cartItemsContainer");
  const cartTotalSum = document.getElementById("cartTotalSum");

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

  cartTotalSum.textContent = calculateTotal();
}

const favoritesZone = document.getElementById("favoritesZone");

container.addEventListener("dragstart", (event) => {
  const card = event.target.closest(".product-card");
  if (card) {
    event.dataTransfer.setData("text/plain", card.dataset.id);
    card.classList.add("dragging");
  }
});

container.addEventListener("dragend", (event) => {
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

    const productId = event.dataTransfer.getData("text/plain");
    if (productId) {
      favoritesZone.innerHTML += `<div class="fav-item">Товар #${productId}</div>`;
    }
  });
}