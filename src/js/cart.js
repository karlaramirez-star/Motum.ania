// Carrito de compra en línea (solo productos de TIENDA).
// Guarda el contenido en localStorage. El pago en línea aún no está conectado.
import { TIENDA, precioUnitario, formatoMXN } from '../data/tienda.js';

const KEY = 'motum-carrito';
const MAX_QTY = 999;

function leer() {
  try {
    const data = JSON.parse(localStorage.getItem(KEY) || '{}');
    return Object.fromEntries(Object.entries(data).filter(([id, q]) => TIENDA[id] && Number.isInteger(q) && q > 0));
  } catch {
    return {};
  }
}
function guardar(items) {
  try { localStorage.setItem(KEY, JSON.stringify(items)); } catch { /* almacenamiento no disponible */ }
}

let items = leer();
let drawer, lastFocus;

const totalPiezas = () => Object.values(items).reduce((a, b) => a + b, 0);

function setQty(id, qty) {
  const q = Math.max(0, Math.min(MAX_QTY, Math.round(qty) || 0));
  if (q === 0) delete items[id]; else items[id] = q;
  guardar(items);
  render();
}

export function addToCart(id, qty = 1) {
  if (!TIENDA[id]) return;
  setQty(id, (items[id] || 0) + qty);
  const p = TIENDA[id];
  anunciar(`${p.nombre} agregado al carrito. ${totalPiezas()} ${totalPiezas() === 1 ? 'pieza' : 'piezas'} en total.`);
  openCart();
}

function anunciar(msg) {
  const live = document.getElementById('cart-live');
  if (live) { live.textContent = ''; setTimeout(() => { live.textContent = msg; }, 30); }
}

function renderBadges() {
  const n = totalPiezas();
  document.querySelectorAll('[data-cart-count]').forEach(el => {
    el.textContent = n > 99 ? '99+' : String(n);
    el.hidden = n === 0;
  });
  document.querySelectorAll('[data-cart-open]').forEach(btn => {
    btn.setAttribute('aria-label', n ? `Carrito, ${n} ${n === 1 ? 'pieza' : 'piezas'}` : 'Carrito, vacío');
  });
}

function render() {
  renderBadges();
  if (!drawer) return;
  const list = drawer.querySelector('.cart-items');
  const ids = Object.keys(items);
  let subtotal = 0;
  if (!ids.length) {
    list.innerHTML = `
      <div class="cart-empty">
        <i data-lucide="shopping-cart"></i>
        <p><strong>Tu carrito está vacío</strong></p>
        <p>Algunos equipos Motum se pueden comprar en línea.</p>
        <a class="cart-link" href="productos.html#card-tag" data-cart-close>Ver productos en línea <i data-lucide="arrow-right"></i></a>
      </div>`;
  } else {
    list.innerHTML = ids.map(id => {
      const p = TIENDA[id];
      const q = items[id];
      const unit = precioUnitario(p, q);
      subtotal += unit * q;
      const promoOn = unit < p.precio;
      const faltan = p.promo && !promoOn ? p.promo.minimo - q : 0;
      return `
        <article class="cart-item">
          <img src="${p.imagen}" alt="" class="cart-item__img" />
          <div class="cart-item__info">
            <p class="cart-item__name">${p.nombre}</p>
            <p class="cart-item__price">${formatoMXN(unit)} c/u${promoOn ? ' <span class="cart-item__promo">Precio por volumen</span>' : ''}</p>
            <p class="cart-item__note">${p.incluye}</p>
            ${faltan > 0 && faltan <= 9 ? `<p class="cart-item__hint">Agrega ${faltan} más y paga ${formatoMXN(p.promo.precio)} c/u.</p>` : ''}
            <div class="cart-item__row">
              <div class="qty" role="group" aria-label="Cantidad de ${p.nombre}">
                <button type="button" class="qty__btn" data-qty="${id}" data-delta="-1" aria-label="Quitar una pieza"><i data-lucide="minus"></i></button>
                <input class="qty__input" type="number" inputmode="numeric" min="1" max="${MAX_QTY}" value="${q}" data-qty-input="${id}" aria-label="Cantidad" />
                <button type="button" class="qty__btn" data-qty="${id}" data-delta="1" aria-label="Agregar una pieza"><i data-lucide="plus"></i></button>
              </div>
              <button type="button" class="cart-item__remove" data-remove="${id}">Quitar</button>
            </div>
          </div>
        </article>`;
    }).join('');
  }
  drawer.querySelector('.cart-foot').hidden = !ids.length;
  drawer.querySelector('[data-cart-subtotal]').textContent = formatoMXN(subtotal);
  if (window.refreshIcons) window.refreshIcons();
}

function buildDrawer() {
  drawer = document.createElement('div');
  drawer.className = 'cart-layer';
  drawer.innerHTML = `
    <div class="cart-scrim" data-cart-close></div>
    <aside class="cart-drawer" role="dialog" aria-modal="true" aria-labelledby="cart-title" tabindex="-1">
      <header class="cart-head">
        <h2 id="cart-title">Tu carrito</h2>
        <button type="button" class="cart-close" data-cart-close aria-label="Cerrar carrito"><i data-lucide="x"></i></button>
      </header>
      <div class="cart-items"></div>
      <footer class="cart-foot">
        <div class="cart-total"><span>Subtotal</span><strong data-cart-subtotal>$0</strong></div>
        <p class="cart-legal">Precios en pesos mexicanos.</p>
        <!-- PENDIENTE: conectar pasarela de pago -->
        <button type="button" class="cart-checkout" disabled>Pago en línea próximamente</button>
        <a class="cart-link cart-link--center" href="cotizador.html">¿Compras para tu flota? Cotiza la solución completa</a>
      </footer>
    </aside>
    <p id="cart-live" class="visually-hidden" aria-live="polite"></p>`;
  document.body.appendChild(drawer);

  drawer.addEventListener('click', (e) => {
    if (e.target.closest('[data-cart-close]')) { closeCart(); return; }
    const step = e.target.closest('[data-qty]');
    if (step) { const id = step.dataset.qty; setQty(id, (items[id] || 0) + Number(step.dataset.delta)); return; }
    const rm = e.target.closest('[data-remove]');
    if (rm) { const p = TIENDA[rm.dataset.remove]; setQty(rm.dataset.remove, 0); anunciar(`${p.nombre} se quitó del carrito.`); }
  });
  drawer.addEventListener('change', (e) => {
    const input = e.target.closest('[data-qty-input]');
    if (input) setQty(input.dataset.qtyInput, Math.max(1, Number(input.value)));
  });
  drawer.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') closeCart();
    if (e.key !== 'Tab') return;
    const f = Array.from(drawer.querySelectorAll('.cart-drawer button:not([disabled]), .cart-drawer a, .cart-drawer input'));
    if (!f.length) return;
    if (e.shiftKey && document.activeElement === f[0]) { e.preventDefault(); f[f.length - 1].focus(); }
    else if (!e.shiftKey && document.activeElement === f[f.length - 1]) { e.preventDefault(); f[0].focus(); }
  });
}

export function openCart() {
  if (!drawer) buildDrawer();
  render();
  lastFocus = document.activeElement;
  drawer.classList.add('is-open');
  document.body.classList.add('cart-locked');
  drawer.querySelector('.cart-close').focus();
}
export function closeCart() {
  if (!drawer || !drawer.classList.contains('is-open')) return;
  drawer.classList.remove('is-open');
  document.body.classList.remove('cart-locked');
  if (lastFocus && lastFocus.focus) lastFocus.focus();
}

export function initCart() {
  renderBadges();
  document.addEventListener('click', (e) => {
    const open = e.target.closest('[data-cart-open]');
    if (open) { e.preventDefault(); openCart(); return; }
    const add = e.target.closest('[data-add-to-cart]');
    if (add) {
      e.preventDefault();
      const src = add.dataset.qtyFrom ? document.querySelector(add.dataset.qtyFrom) : null;
      const qty = src ? Math.max(1, Math.min(MAX_QTY, Math.round(Number(src.value)) || 1)) : 1;
      addToCart(add.dataset.addToCart, qty);
    }
  });
  // Sincroniza entre pestañas
  window.addEventListener('storage', (e) => { if (e.key === KEY) { items = leer(); render(); } });
  window.motumCart = { add: addToCart, open: openCart, close: closeCart };
}
