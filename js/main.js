/* Shared behaviour for the Seedlys Naturals static website. */
(() => {
  "use strict";

  const products = window.SEEDLYS_PRODUCTS || [];
  const WHATSAPP_NUMBER = "917058241275"; // Seedlys contact number from the supplied business material.
  const CART_KEY = "seedlys-natural-cart-v1";
  const pageName = document.body.dataset.page;
  const money = new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 2 });

  function formatPrice(price) {
    return typeof price === "number" && Number.isFinite(price) && price >= 0 ? money.format(price) : "₹ Price on request";
  }

  function readCart() {
    try {
      const value = JSON.parse(localStorage.getItem(CART_KEY) || "[]");
      if (!Array.isArray(value)) return [];
      return value.filter((item) => products.some((product) => product.id === String(item.id)) && Number.isInteger(item.quantity) && item.quantity > 0)
        .map((item) => { const product = products.find((entry) => entry.id === String(item.id)); return { id: String(item.id), size: product.sizes.includes(item.size) ? item.size : product.sizes[0], quantity: item.quantity }; });
    } catch {
      return [];
    }
  }

  let cart = readCart();

  function writeCart() {
    try {
      localStorage.setItem(CART_KEY, JSON.stringify(cart));
    } catch {
      // The cart still works for this browser visit if storage is unavailable.
    }
    updateCartCounts();
    if (pageName === "cart") renderCartPage();
  }

  function itemCount() {
    return cart.reduce((total, item) => total + item.quantity, 0);
  }

  function updateCartCounts() {
    document.querySelectorAll("[data-cart-count]").forEach((node) => { node.textContent = itemCount(); });
  }

  function productCard(product, index = 0) {
    return `<article class="product-card" data-category="${product.category}" style="--card-delay:${index * 95}ms">
      <a class="product-image" href="product.html?id=${encodeURIComponent(product.id)}" aria-label="View ${product.name} details">
        <span class="product-category">${product.categoryLabel}</span>
        <img src="${product.image}" alt="${product.imageAlt}" loading="lazy" />
        <span class="image-arrow" aria-hidden="true">↗</span>
      </a>
      <div class="product-card-copy"><div class="product-name-row"><div><p class="eyebrow-small">SEEDLYS NATURALS</p><h3><a href="product.html?id=${encodeURIComponent(product.id)}">${product.name}</a></h3></div></div>
        <p class="product-summary">${product.description}</p><p class="shipping-note">Shipping cost excluded.</p><div class="card-order-controls"><label>Pack size<select aria-label="Pack size for ${product.name}" data-size-for="${product.id}">${product.sizes.map((size) => `<option>${size}</option>`).join("")}</select></label><label>Packs<input type="number" min="1" max="99" value="1" inputmode="numeric" aria-label="Number of packs of ${product.name}" data-quantity-for="${product.id}" /></label></div><div class="product-card-foot"><button class="button button-primary card-enquire" type="button" data-add-to-cart="${product.id}">Add selection <span aria-hidden="true">↗</span></button><a class="product-view" href="product.html?id=${encodeURIComponent(product.id)}">Details <span aria-hidden="true">→</span></a></div></div>
    </article>`;
  }

  function renderProductGrids() {
    document.querySelectorAll("[data-product-grid]").forEach((grid) => {
      const kind = grid.dataset.productGrid;
      let list = [...products];
      if (kind === "related") list = list.filter((item) => item.id !== new URLSearchParams(location.search).get("id")).slice(0, 3);
      grid.innerHTML = list.map((product, index) => productCard(product, index)).join("");
    });
  }

  function addToCart(id, size, quantity = 1) {
    const product = products.find((item) => item.id === String(id));
    if (!product) return;
    const current = cart.find((item) => item.id === product.id && item.size === size);
    if (current) current.quantity += quantity;
    else cart.push({ id: product.id, size, quantity });
    writeCart();
    showToast(`${product.name} selection added`);
  }

  function changeQuantity(id, delta, size) {
    const item = cart.find((entry) => entry.id === String(id) && entry.size === size);
    if (!item) return;
    item.quantity += delta;
    if (item.quantity < 1) cart = cart.filter((entry) => !(entry.id === item.id && entry.size === item.size));
    writeCart();
  }

  function removeFromCart(id, size) {
    cart = cart.filter((item) => !(item.id === String(id) && item.size === size));
    writeCart();
  }

  function calculateTotal() {
    const entries = cart.map((item) => ({ item, product: products.find((product) => product.id === item.id) })).filter((entry) => entry.product);
    if (entries.length !== cart.length || entries.some(({ product }) => typeof product.price !== "number" || !Number.isFinite(product.price) || product.price < 0)) return null;
    return entries.reduce((sum, { item, product }) => sum + product.price * item.quantity, 0);
  }

  function renderCartPage() {
    const list = document.querySelector("[data-cart-items]");
    if (!list) return;
    const entries = cart.map((item) => ({ item, product: products.find((product) => product.id === item.id) })).filter((entry) => entry.product);
    if (!entries.length) {
      list.innerHTML = `<div class="empty-cart"><span class="empty-cart-mark" aria-hidden="true">✳</span><h2>Your basket is waiting.</h2><p>Add a favourite from the collection and send us an enquiry.</p><a class="button button-primary" href="shop.html">Browse the shop <span aria-hidden="true">↗</span></a></div>`;
    } else {
      list.innerHTML = entries.map(({ item, product }) => `<article class="cart-item">
        <a class="cart-item-image" href="product.html?id=${encodeURIComponent(product.id)}"><img src="${product.image}" alt="${product.imageAlt}" /></a>
        <div class="cart-item-info"><p class="eyebrow-small">${product.categoryLabel}</p><h3><a href="product.html?id=${encodeURIComponent(product.id)}">${product.name}</a></h3><span class="cart-item-price">Pack size: ${item.size}</span>
          <div class="quantity-control" aria-label="Quantity for ${product.name}, ${item.size}"><button type="button" data-cart-change="-1" data-id="${product.id}" data-size="${item.size}" aria-label="Remove one ${product.name}, ${item.size}">−</button><span>${item.quantity}</span><button type="button" data-cart-change="1" data-id="${product.id}" data-size="${item.size}" aria-label="Add one ${product.name}, ${item.size}">+</button></div>
        </div><div class="cart-item-end"><strong>WhatsApp price</strong><button class="remove-link" type="button" data-cart-remove="${product.id}" data-size="${item.size}">Remove</button></div>
      </article>`).join("");
    }

    const total = calculateTotal();
    const totalNode = document.querySelector("[data-cart-total]");
    const itemCountNode = document.querySelector("[data-cart-item-count]");
    const priceNote = document.querySelector("[data-price-note]");
    const checkoutButton = document.querySelector("[data-checkout-button]");
    if (totalNode) totalNode.textContent = "Price confirmed on WhatsApp";
    if (itemCountNode) itemCountNode.textContent = itemCount();
    if (priceNote) priceNote.textContent = "We’ll confirm current prices, delivery and payment with you on WhatsApp.";
    if (checkoutButton) checkoutButton.disabled = entries.length === 0;
  }

  function renderProductPage() {
    const panel = document.querySelector("[data-product-detail]");
    if (!panel) return;
    const requestedId = new URLSearchParams(location.search).get("id");
    const product = products.find((item) => item.id === requestedId || item.slug === requestedId);
    if (!product) {
      panel.innerHTML = `<div class="not-found"><p class="eyebrow">PRODUCT NOT FOUND</p><h1>Let’s find you something.</h1><p>This product link may have changed. Explore the full collection instead.</p><a class="button button-primary" href="shop.html">Visit the shop <span aria-hidden="true">↗</span></a></div>`;
      document.title = "Product not found | Seedlys Naturals";
      return;
    }
    document.title = `${product.name} | Seedlys Naturals`;
    const description = document.querySelector('meta[name="description"]');
    const ogTitle = document.querySelector('meta[property="og:title"]');
    const ogDescription = document.querySelector('meta[property="og:description"]');
    if (description) description.content = `${product.name} from Seedlys Naturals. ${product.description} Ask us about current prices on WhatsApp.`;
    if (ogTitle) ogTitle.content = `${product.name} | Seedlys Naturals`;
    if (ogDescription) ogDescription.content = product.description;
    const crumb = document.querySelector("[data-product-breadcrumb]");
    if (crumb) crumb.textContent = product.name;
    panel.innerHTML = `<div class="detail-image"><img src="${product.image}" alt="${product.imageAlt}" /></div><div class="detail-copy"><p class="eyebrow"><span></span> SEEDLYS NATURALS</p><h1>${product.name}</h1><p class="detail-lead">${product.description}</p><p class="detail-description">${product.detail}</p><div class="detail-selectors"><label>Choose pack size<select data-detail-size>${product.sizes.map((size) => `<option>${size}</option>`).join("")}</select></label><label>Number of packs<input type="number" min="1" max="99" value="1" inputmode="numeric" data-detail-quantity /></label></div><button class="button button-primary detail-add" type="button" data-add-to-cart="${product.id}">Add selection to basket <span aria-hidden="true">↗</span></button><p class="detail-price-note">Price will be confirmed with you on WhatsApp. Shipping cost excluded.</p><div class="detail-divider"></div><h2>Ingredients</h2><p class="detail-description">${product.ingredients}</p><div class="detail-divider"></div><h2>Why choose it</h2><ul class="idea-list">${product.benefits.map((idea) => `<li><span aria-hidden="true">✳</span>${idea}</li>`).join("")}</ul><div class="detail-divider"></div><h2>Ways to enjoy it</h2><ul class="idea-list">${product.ideas.map((idea) => `<li><span aria-hidden="true">✳</span>${idea}</li>`).join("")}</ul></div>`;
  }

  function openWhatsApp(message) {
    const url = `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(message)}`;
    window.open(url, "_blank", "noopener,noreferrer");
  }

  function handleHomeOrderForm(event) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const message = [
      "Hello Seedlys Naturals! I’d like to enquire about an order.",
      `Name: ${form.get("name").trim()}`,
      `Phone: ${form.get("phone").trim()}`,
      `Delivery address: ${form.get("address").trim()}`,
      `Interested in: ${form.get("product")}`,
      "Please confirm availability, price and delivery. Thank you!"
    ].join("\n");
    // Continue in the same tab so the form really redirects to WhatsApp.
    window.location.href = `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(message)}`;
  }

  function handleCheckout(event) {
    event.preventDefault();
    if (!cart.length) return;
    const form = new FormData(event.currentTarget);
    const lines = ["Hello Seedlys Naturals! I’d like to place an order enquiry:"];
    cart.forEach((item) => {
      const product = products.find((entry) => entry.id === item.id);
      if (product) lines.push(`• ${product.name} — ${item.size}, ${item.quantity} pack${item.quantity === 1 ? "" : "s"}`);
    });
    const total = calculateTotal();
    lines.push(`Name: ${form.get("name").trim()}`, `Phone: ${form.get("phone").trim()}`, `Address: ${form.get("address").trim()}`);
    lines.push(total === null ? "Please confirm the current product prices and total." : `Estimated product total: ${money.format(total)}`);
    lines.push("Please confirm delivery and share the available payment details. Thank you!");
    openWhatsApp(lines.join("\n"));
  }

  function handleContactForm(event) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const message = `Hello Seedlys Naturals!\nName: ${form.get("name").trim()}\nPhone: ${form.get("phone").trim()}\nMessage: ${form.get("message").trim()}`;
    openWhatsApp(message);
  }

  function showToast(message) {
    let toast = document.querySelector("[data-toast]");
    if (!toast) {
      toast = document.createElement("div");
      toast.className = "toast";
      toast.dataset.toast = "";
      toast.setAttribute("role", "status");
      toast.setAttribute("aria-live", "polite");
      document.body.append(toast);
    }
    toast.textContent = message;
    toast.classList.add("is-visible");
    window.clearTimeout(showToast.timer);
    showToast.timer = window.setTimeout(() => toast.classList.remove("is-visible"), 2200);
  }

  function setUpFilters() {
    const buttons = document.querySelectorAll("[data-filter]");
    if (!buttons.length) return;
    buttons.forEach((button) => button.addEventListener("click", () => {
      buttons.forEach((chip) => chip.classList.toggle("is-active", chip === button));
      const filter = button.dataset.filter;
      document.querySelectorAll("[data-product-grid='shop'] .product-card").forEach((card) => {
        card.hidden = filter !== "all" && card.dataset.category !== filter;
      });
    }));
  }

  function setUpHeroSlider() {
    const slider = document.querySelector("[data-hero-slider]");
    const track = slider?.querySelector("[data-hero-track]");
    if (!slider || !track) return;
    const slides = [...track.querySelectorAll(".hero-slide")];
    const dots = [...slider.querySelectorAll("[data-hero-dot]")];
    const current = slider.querySelector("[data-hero-current]");
    if (slides.length < 2) return;

    let activeIndex = Math.max(0, slides.findIndex((slide) => !slide.hasAttribute("aria-hidden")));
    let touchStartX = null;

    function showSlide(index) {
      activeIndex = (index + slides.length) % slides.length;
      track.style.transform = `translateX(-${activeIndex * 100}%)`;
      slides.forEach((slide, slideIndex) => {
        const active = slideIndex === activeIndex;
        slide.toggleAttribute("aria-hidden", !active);
        slide.inert = !active;
      });
      dots.forEach((dot, dotIndex) => {
        const active = dotIndex === activeIndex;
        dot.classList.toggle("is-active", active);
        if (active) dot.setAttribute("aria-current", "true");
        else dot.removeAttribute("aria-current");
      });
      if (current) current.textContent = String(activeIndex + 1).padStart(2, "0");
    }

    slider.querySelector("[data-hero-prev]")?.addEventListener("click", () => showSlide(activeIndex - 1));
    slider.querySelector("[data-hero-next]")?.addEventListener("click", () => showSlide(activeIndex + 1));
    dots.forEach((dot, dotIndex) => dot.addEventListener("click", () => showSlide(dotIndex)));
    slider.addEventListener("keydown", (event) => {
      if (event.key === "ArrowLeft") { event.preventDefault(); showSlide(activeIndex - 1); }
      if (event.key === "ArrowRight") { event.preventDefault(); showSlide(activeIndex + 1); }
    });
    slider.addEventListener("touchstart", (event) => { touchStartX = event.changedTouches[0]?.clientX ?? null; }, { passive: true });
    slider.addEventListener("touchend", (event) => {
      if (touchStartX === null) return;
      const delta = (event.changedTouches[0]?.clientX ?? touchStartX) - touchStartX;
      touchStartX = null;
      if (Math.abs(delta) > 48) showSlide(activeIndex + (delta < 0 ? 1 : -1));
    }, { passive: true });
    showSlide(activeIndex);
  }

  function setUpProductSlider() {
    const slider = document.querySelector("[data-product-slider]");
    const track = slider?.querySelector("[data-product-slider-track]");
    if (!slider || !track) return;
    const cards = [...track.querySelectorAll(".product-card")];
    const dots = [...slider.querySelectorAll("[data-product-dot]")];
    if (cards.length < 2) return;

    let activeIndex = 0;
    let touchStartX = null;
    function showProduct(index) {
      activeIndex = (index + cards.length) % cards.length;
      cards.forEach((card, cardIndex) => {
        let offset = cardIndex - activeIndex;
        if (offset > cards.length / 2) offset -= cards.length;
        if (offset < -cards.length / 2) offset += cards.length;
        card.style.setProperty("--slide-offset", `${offset * 32}%`);
        card.classList.toggle("is-active", cardIndex === activeIndex);
        card.dataset.position = String(offset);
        card.setAttribute("aria-hidden", String(Math.abs(offset) > 1));
        card.inert = Math.abs(offset) > 1;
      });
      dots.forEach((dot, dotIndex) => {
        const active = dotIndex === activeIndex;
        dot.classList.toggle("is-active", active);
        if (active) dot.setAttribute("aria-current", "true");
        else dot.removeAttribute("aria-current");
      });
    }

    slider.querySelector("[data-product-prev]")?.addEventListener("click", () => showProduct(activeIndex - 1));
    slider.querySelector("[data-product-next]")?.addEventListener("click", () => showProduct(activeIndex + 1));
    dots.forEach((dot, dotIndex) => dot.addEventListener("click", () => showProduct(dotIndex)));
    slider.addEventListener("keydown", (event) => {
      if (event.key === "ArrowLeft") { event.preventDefault(); showProduct(activeIndex - 1); }
      if (event.key === "ArrowRight") { event.preventDefault(); showProduct(activeIndex + 1); }
    });
    slider.addEventListener("touchstart", (event) => { touchStartX = event.changedTouches[0]?.clientX ?? null; }, { passive: true });
    slider.addEventListener("touchend", (event) => {
      if (touchStartX === null) return;
      const delta = (event.changedTouches[0]?.clientX ?? touchStartX) - touchStartX;
      touchStartX = null;
      if (Math.abs(delta) > 48) showProduct(activeIndex + (delta < 0 ? 1 : -1));
    }, { passive: true });
    showProduct(activeIndex);
  }

  function setUpNavigation() {
    const toggle = document.querySelector(".menu-toggle");
    const nav = document.querySelector(".primary-nav");
    if (!toggle || !nav) return;
    toggle.addEventListener("click", () => {
      const open = toggle.getAttribute("aria-expanded") === "true";
      toggle.setAttribute("aria-expanded", String(!open));
      nav.classList.toggle("is-open", !open);
    });
    nav.addEventListener("click", (event) => {
      if (!event.target.closest("a")) return;
      toggle.setAttribute("aria-expanded", "false");
      nav.classList.remove("is-open");
    });
  }

  // On larger screens, the soft glass highlight follows the link under the pointer or keyboard focus.
  function setUpGlassNavigation() {
    const nav = document.querySelector(".primary-nav");
    if (!nav) return;
    const links = [...nav.querySelectorAll("a")];
    if (!links.length) return;
    const current = nav.querySelector("a.is-current") || links[0];
    const desktop = window.matchMedia("(min-width: 900px)");

    function moveGlassTo(link) {
      if (!desktop.matches || !link) return;
      const navBounds = nav.getBoundingClientRect();
      const linkBounds = link.getBoundingClientRect();
      nav.style.setProperty("--glass-left", `${linkBounds.left - navBounds.left - 12}px`);
      nav.style.setProperty("--glass-width", `${linkBounds.width + 24}px`);
      nav.style.setProperty("--glass-opacity", "1");
    }

    function syncGlass() {
      if (desktop.matches) moveGlassTo(nav.querySelector("a:focus") || current);
      else nav.style.setProperty("--glass-opacity", "0");
    }

    links.forEach((link) => {
      link.addEventListener("pointerenter", () => moveGlassTo(link));
      link.addEventListener("focus", () => moveGlassTo(link));
    });
    nav.addEventListener("pointerleave", () => moveGlassTo(nav.querySelector("a:focus") || current));
    window.addEventListener("resize", syncGlass);
    desktop.addEventListener?.("change", syncGlass);
    requestAnimationFrame(syncGlass);
  }

  function setUpClicks() {
    document.addEventListener("click", (event) => {
      const addButton = event.target.closest("[data-add-to-cart]");
      if (addButton) {
        const id = addButton.dataset.addToCart;
        const product = products.find((entry) => entry.id === id);
        const card = addButton.closest(".product-card");
        const size = card?.querySelector(`[data-size-for="${id}"]`)?.value || document.querySelector("[data-detail-size]")?.value || product?.sizes[0];
        const quantityField = card?.querySelector(`[data-quantity-for="${id}"]`) || document.querySelector("[data-detail-quantity]");
        const quantity = Math.max(1, Math.min(99, Number.parseInt(quantityField?.value || "1", 10) || 1));
        addToCart(id, size, quantity);
      }
      const quantityButton = event.target.closest("[data-cart-change]");
      if (quantityButton) changeQuantity(quantityButton.dataset.id, Number(quantityButton.dataset.cartChange), quantityButton.dataset.size);
      const removeButton = event.target.closest("[data-cart-remove]");
      if (removeButton) removeFromCart(removeButton.dataset.cartRemove, removeButton.dataset.size);
    });
  }

  document.querySelectorAll("[data-year]").forEach((node) => { node.textContent = new Date().getFullYear(); });
  renderProductGrids();
  setUpProductSlider();
  renderProductPage();
  updateCartCounts();
  renderCartPage();
  setUpHeroSlider();
  setUpFilters();
  setUpNavigation();
  setUpGlassNavigation();
  setUpClicks();
  document.querySelector("[data-checkout-form]")?.addEventListener("submit", handleCheckout);
  document.querySelector("[data-contact-form]")?.addEventListener("submit", handleContactForm);
  document.querySelector("[data-home-order-form]")?.addEventListener("submit", handleHomeOrderForm);
  window.addEventListener("storage", () => { cart = readCart(); updateCartCounts(); renderCartPage(); });
})();
