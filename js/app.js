const cart = Object.create(null);
const productGrid = document.getElementById("product-grid");
const cartItems = document.getElementById("cart-items");
const cartCount = document.getElementById("cart-count");
const cartItemCount = document.getElementById("cart-item-count");
const cartEmptyState = document.getElementById("cart-empty-state");
const cartSummary = document.getElementById("cart-summary");
const cartButton = document.getElementById("cart-button");
const cartPanel = document.getElementById("cart-panel");
const cartCloseButton = document.getElementById("cart-close-button");
const cartDrawerBackdrop = document.getElementById("cart-drawer-backdrop");
const checkoutButton = document.getElementById("checkout-button");
const checkoutDialog = document.getElementById("checkout-dialog");
const previewItems = document.getElementById("preview-items");
const demoMessage = document.getElementById("demo-message");
const cartDrawerMedia = window.matchMedia("(max-width: 899px)");
let cartDrawerOpen = false;

const categoryIconPaths = {
  Stationery: [
    "M7 3.75h7.5L19 8.2v12.05H7a2 2 0 0 1-2-2V5.75a2 2 0 0 1 2-2Z",
    "M14.5 3.9v4.6H19",
    "M8.5 12h7M8.5 15.5h7"
  ],
  Tech: [
    "M7 3.75h10a3 3 0 0 1 3 3v10.5a3 3 0 0 1-3 3H7a3 3 0 0 1-3-3V6.75a3 3 0 0 1 3-3Z",
    "M12 7v5l3 2"
  ],
  Desk: [
    "M12 4v3",
    "M7.5 11h9L14 7H10l-2.5 4Z",
    "M12 11v6",
    "M8 20h8M10 17h4"
  ],
  Lifestyle: [
    "M9 3.75h6v3l1.5 2v10.5a2 2 0 0 1-2 2h-5a2 2 0 0 1-2-2V8.75l1.5-2v-3Z",
    "M9 12h6"
  ]
};

function makeElement(tagName, className, text) {
  const element = document.createElement(tagName);
  if (className) element.className = className;
  if (text !== undefined) element.textContent = text;
  return element;
}

function makeCategoryIcon(category) {
  const namespace = "http://www.w3.org/2000/svg";
  const icon = document.createElementNS(namespace, "svg");
  icon.setAttribute("viewBox", "0 0 24 24");
  icon.setAttribute("fill", "none");
  icon.setAttribute("aria-hidden", "true");

  categoryIconPaths[category].forEach((pathData) => {
    const path = document.createElementNS(namespace, "path");
    path.setAttribute("d", pathData);
    icon.append(path);
  });

  return icon;
}

function formatMoney(amount) {
  return amount.toLocaleString("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0
  });
}

function loadCart() {
  try {
    const storedCart = localStorage.getItem("cart");
    if (storedCart === null) return;

    const parsedCart = JSON.parse(storedCart);
    if (!parsedCart || typeof parsedCart !== "object" || Array.isArray(parsedCart)) return;

    Object.entries(parsedCart).forEach(([id, quantity]) => {
      const isKnownProduct = products.some((product) => String(product.id) === id);
      if (isKnownProduct && Number.isInteger(quantity) && quantity > 0) {
        cart[id] = quantity;
      }
    });
  } catch (error) {
    console.warn("Could not load the CampusCart cart from localStorage.", error);
  }
}

function saveCart() {
  try {
    localStorage.setItem("cart", JSON.stringify(cart));
  } catch (error) {
    console.error("Could not save the CampusCart cart to localStorage.", error);
  }
}

function findProduct(id) {
  const product = products.find((item) => item.id === Number(id));
  if (!product) {
    throw new Error(`Unknown product id: ${id}`);
  }
  return product;
}

function createProductCard(product) {
  const card = makeElement("article", "product-card");
  card.dataset.category = product.category;

  const content = makeElement("div", "product-card-content");
  const art = makeElement("div", `product-art product-art--${product.category.toLowerCase()}`);
  const image = makeElement("img", "product-image");
  image.src = product.image;
  image.alt = product.name;
  image.loading = "lazy";
  image.decoding = "async";
  image.addEventListener("error", () => {
    art.replaceChildren(makeCategoryIcon(product.category));
  }, { once: true });
  art.append(image);

  const details = makeElement("div", "product-details");
  details.append(
    makeElement("span", "product-category", product.category),
    makeElement("h2", "product-name", product.name),
    makeElement("p", "product-price", formatMoney(product.price))
  );
  content.append(art, details);

  const addButton = makeElement("button", "add-button", "Add to cart");
  addButton.type = "button";
  addButton.dataset.action = "add";
  addButton.dataset.id = String(product.id);
  addButton.setAttribute("aria-label", `Add ${product.name} to cart`);

  card.append(content, addButton);
  return card;
}

function renderProducts(category = "All") {
  const visibleProducts = products.filter((product) => category === "All" || product.category === category);
  productGrid.replaceChildren(...visibleProducts.map(createProductCard));
}

function totals() {
  const subtotal = Object.entries(cart).reduce((sum, [id, quantity]) => {
    return sum + findProduct(Number(id)).price * quantity;
  }, 0);
  const quantity = Object.values(cart).reduce((sum, count) => sum + count, 0);
  const delivery = subtotal > 0 && subtotal < 500 ? 40 : 0;

  return { subtotal, delivery, total: subtotal + delivery, quantity };
}

function addToCart(id) {
  const product = findProduct(id);
  cart[product.id] = (cart[product.id] || 0) + 1;
  saveCart();
  renderCart();
}

function removeItem(id) {
  const product = findProduct(id);
  delete cart[product.id];
  saveCart();
  renderCart();
}

function changeQuantity(id, delta) {
  const product = findProduct(id);
  const nextQuantity = (cart[product.id] || 0) + delta;

  if (nextQuantity <= 0) {
    removeItem(product.id);
    return;
  }

  cart[product.id] = nextQuantity;
  saveCart();
  renderCart();
}

function clearCart() {
  Object.keys(cart).forEach((id) => delete cart[id]);
  saveCart();
  renderCart();
}

function createCartRow(product, quantity) {
  const row = makeElement("article", "cart-row");
  const main = makeElement("div", "cart-row-main");
  const nameAndUnit = makeElement("div");
  nameAndUnit.append(
    makeElement("p", "cart-row-name", product.name),
    makeElement("span", "cart-row-unit", `${formatMoney(product.price)} each`)
  );
  main.append(nameAndUnit, makeElement("span", "cart-row-total", formatMoney(product.price * quantity)));

  const controls = makeElement("div", "cart-row-controls");
  const stepper = makeElement("div", "quantity-controls");
  stepper.setAttribute("role", "group");
  stepper.setAttribute("aria-label", `${product.name} quantity`);

  const decrease = makeElement("button", "quantity-button", "−");
  decrease.type = "button";
  decrease.dataset.action = "decrease";
  decrease.dataset.id = String(product.id);
  decrease.setAttribute("aria-label", `Decrease ${product.name} quantity`);

  const quantityLabel = makeElement("span", "quantity-value", String(quantity));

  const increase = makeElement("button", "quantity-button", "+");
  increase.type = "button";
  increase.dataset.action = "increase";
  increase.dataset.id = String(product.id);
  increase.setAttribute("aria-label", `Increase ${product.name} quantity`);

  stepper.append(decrease, quantityLabel, increase);

  const remove = makeElement("button", "remove-button", "Remove");
  remove.type = "button";
  remove.dataset.action = "remove";
  remove.dataset.id = String(product.id);
  remove.setAttribute("aria-label", `Remove ${product.name} from cart`);

  controls.append(stepper, remove);
  row.append(main, controls);
  return row;
}

function renderCart() {
  const summary = totals();
  const entries = Object.entries(cart);
  cartItems.replaceChildren(
    ...entries.map(([id, quantity]) => createCartRow(findProduct(Number(id)), quantity))
  );

  cartCount.textContent = String(summary.quantity);
  cartCount.hidden = summary.quantity === 0;
  cartButton.setAttribute(
    "aria-label",
    `Shopping cart with ${summary.quantity} ${summary.quantity === 1 ? "item" : "items"}`
  );
  cartItemCount.textContent = `${summary.quantity} ${summary.quantity === 1 ? "item" : "items"}`;
  cartEmptyState.hidden = summary.quantity !== 0;
  cartSummary.hidden = summary.quantity === 0;
  checkoutButton.setAttribute("aria-disabled", String(summary.quantity === 0));

  document.getElementById("cart-subtotal").textContent = formatMoney(summary.subtotal);
  document.getElementById("cart-delivery").textContent =
    summary.subtotal >= 500 ? "Free" : formatMoney(summary.delivery);
  document.getElementById("cart-total").textContent = formatMoney(summary.total);
}

function setCartDrawerOpen(isOpen, restoreFocus = true) {
  if (!cartDrawerMedia.matches) return;

  cartDrawerOpen = isOpen;
  cartPanel.classList.toggle("is-open", isOpen);
  cartPanel.setAttribute("aria-hidden", String(!isOpen));
  cartDrawerBackdrop.hidden = !isOpen;
  cartButton.setAttribute("aria-expanded", String(isOpen));
  document.body.classList.toggle("cart-drawer-open", isOpen);

  if (isOpen) {
    cartCloseButton.focus();
  } else if (restoreFocus) {
    cartButton.focus();
  }
}

function configureCartDrawerMode() {
  const isDrawerLayout = cartDrawerMedia.matches;
  const wasDrawerOpen = cartDrawerOpen;
  cartCloseButton.hidden = !isDrawerLayout;

  if (isDrawerLayout) {
    cartPanel.setAttribute("role", "dialog");
    cartPanel.setAttribute("aria-modal", "true");
    cartPanel.setAttribute("aria-hidden", String(!cartDrawerOpen));
    cartPanel.classList.toggle("is-open", cartDrawerOpen);
    cartDrawerBackdrop.hidden = !cartDrawerOpen;
    cartButton.setAttribute("aria-expanded", String(cartDrawerOpen));
    document.body.classList.toggle("cart-drawer-open", cartDrawerOpen);
    return;
  }

  cartDrawerOpen = false;
  cartPanel.classList.remove("is-open");
  cartPanel.removeAttribute("role");
  cartPanel.removeAttribute("aria-modal");
  cartPanel.removeAttribute("aria-hidden");
  cartDrawerBackdrop.hidden = true;
  cartButton.setAttribute("aria-expanded", "false");
  document.body.classList.remove("cart-drawer-open");
  if (wasDrawerOpen) cartButton.focus();
}

function renderCheckoutPreview() {
  const summary = totals();
  const rows = Object.entries(cart).map(([id, quantity]) => {
    const product = findProduct(Number(id));
    const row = document.createElement("tr");
    const nameCell = makeElement("td", "preview-product-name", product.name);
    const quantityCell = makeElement("td", "preview-product-quantity", String(quantity));
    const totalCell = makeElement("td", "preview-product-total", formatMoney(product.price * quantity));
    row.append(
      nameCell,
      quantityCell,
      totalCell
    );
    return row;
  });
  previewItems.replaceChildren(...rows);
  document.getElementById("preview-subtotal").textContent = formatMoney(summary.subtotal);
  document.getElementById("preview-delivery").textContent =
    summary.subtotal >= 500 ? "Free" : formatMoney(summary.delivery);
  document.getElementById("preview-total").textContent = formatMoney(summary.total);
}

productGrid.addEventListener("click", (event) => {
  const button = event.target.closest('button[data-action="add"]');
  if (button && productGrid.contains(button)) {
    addToCart(button.dataset.id);
  }
});

document.querySelector(".category-filters").addEventListener("click", (event) => {
  const chip = event.target.closest("button[data-category]");
  if (!chip) return;

  document.querySelectorAll(".category-chip").forEach((button) => {
    const isActive = button === chip;
    button.classList.toggle("is-active", isActive);
    button.setAttribute("aria-pressed", String(isActive));
  });

  renderProducts(chip.dataset.category);
});

document.getElementById("cart-panel").addEventListener("click", (event) => {
  const button = event.target.closest("button[data-action]");
  if (!button || !button.dataset.id) return;

  if (button.dataset.action === "increase") {
    changeQuantity(button.dataset.id, 1);
  } else if (button.dataset.action === "decrease") {
    changeQuantity(button.dataset.id, -1);
  } else if (button.dataset.action === "remove") {
    removeItem(button.dataset.id);
  }
});

cartButton.addEventListener("click", () => {
  if (cartDrawerMedia.matches) {
    setCartDrawerOpen(!cartDrawerOpen);
    return;
  }

  cartPanel.scrollIntoView({ behavior: "smooth", block: "nearest" });
});

cartCloseButton.addEventListener("click", () => setCartDrawerOpen(false));
cartDrawerBackdrop.addEventListener("click", () => setCartDrawerOpen(false));
cartPanel.addEventListener("keydown", (event) => {
  if (!cartDrawerOpen || event.key !== "Tab") return;

  const focusableElements = Array.from(
    cartPanel.querySelectorAll('button:not([hidden]), [href], [tabindex]:not([tabindex="-1"])')
  ).filter((element) => element.getClientRects().length > 0);
  const firstElement = focusableElements[0];
  const lastElement = focusableElements[focusableElements.length - 1];

  if (event.shiftKey && document.activeElement === firstElement) {
    event.preventDefault();
    lastElement.focus();
  } else if (!event.shiftKey && document.activeElement === lastElement) {
    event.preventDefault();
    firstElement.focus();
  }
});

document.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && cartDrawerOpen && !checkoutDialog.open && !event.defaultPrevented) {
    setCartDrawerOpen(false);
  }
});

checkoutButton.addEventListener("click", () => {
  if (checkoutButton.getAttribute("aria-disabled") === "true") return;

  renderCheckoutPreview();
  demoMessage.hidden = true;
  checkoutDialog.showModal();
});

document.getElementById("close-dialog").addEventListener("click", () => checkoutDialog.close());
document.getElementById("back-to-cart").addEventListener("click", () => checkoutDialog.close());
checkoutDialog.addEventListener("click", (event) => {
  if (event.target === checkoutDialog) checkoutDialog.close();
});
checkoutDialog.addEventListener("keydown", (event) => {
  if (event.key === "Escape") {
    event.preventDefault();
    checkoutDialog.close();
  }
});
checkoutDialog.addEventListener("close", () => checkoutButton.focus());
document.getElementById("confirm-demo-order").addEventListener("click", () => {
  checkoutDialog.close();
  clearCart();
  demoMessage.textContent = "Demo order placed. No payment was taken.";
  demoMessage.hidden = false;
});

window.addEventListener("resize", configureCartDrawerMode);
configureCartDrawerMode();
loadCart();
renderProducts();
renderCart();
