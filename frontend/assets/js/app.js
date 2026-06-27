const CONFIG = window.ATHEEL_CONFIG || {}
function resolveApiBase() {
  const raw = String(CONFIG.API_BASE || 'same-origin').trim()
  if (!raw || raw.toLowerCase() === 'none') return ''
  if (['same-origin', 'auto'].includes(raw.toLowerCase())) {
    return window.location.protocol === 'file:' ? '' : window.location.origin.replace(/\/$/, '')
  }
  return raw.replace(/\/$/, '')
}
const API_BASE = resolveApiBase()
const DEMO_PRODUCTS = window.ATHEEL_DEMO_PRODUCTS || []
const DEMO_POLICIES = window.ATHEEL_POLICIES || {}
const CART_KEY = 'atheel_cart'
const LOCAL_PRODUCTS_KEY = 'atheel_admin_products'
const LOCAL_ORDERS_KEY = 'atheel_orders'
const LOCAL_QUOTES_KEY = 'atheel_quotes'

const state = {
  products: [],
  policies: DEMO_POLICIES,
  cart: safeJson(localStorage.getItem(CART_KEY), []),
  filters: { q: '', category: '', gender: '', sale: false, sort: 'featured' },
  selected: null
}

const $ = (sel, root = document) => root.querySelector(sel)
const $$ = (sel, root = document) => [...root.querySelectorAll(sel)]
const egp = n => new Intl.NumberFormat('en-EG', { style: 'currency', currency: 'EGP', maximumFractionDigits: 0 }).format(Number(n || 0))
const esc = value => String(value ?? '').replace(/[&<>'"]/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', "'": '&#39;', '"': '&quot;' }[ch]))
const enc = encodeURIComponent

function safeJson(raw, fallback) {
  try { return raw ? JSON.parse(raw) : fallback } catch { return fallback }
}

function getLocalProducts() {
  const extra = safeJson(localStorage.getItem(LOCAL_PRODUCTS_KEY), [])
  const merged = [...extra, ...DEMO_PRODUCTS]
  return merged.filter((p, i, arr) => arr.findIndex(x => x.id === p.id) === i)
}

function saveCart() {
  localStorage.setItem(CART_KEY, JSON.stringify(state.cart))
  renderCartCount()
  checkoutSummary()
}

function toast(msg) {
  const t = $('#toast')
  if (!t) return
  t.textContent = msg
  t.classList.add('show')
  clearTimeout(t.dataset.timer)
  t.dataset.timer = setTimeout(() => t.classList.remove('show'), 2600)
}

async function api(path, options = {}) {
  if (!API_BASE) throw new Error('API not configured')
  const res = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers: { 'Content-Type': 'application/json', ...(options.headers || {}) }
  })
  const data = await res.json().catch(() => ({}))
  if (!res.ok || data.ok === false) throw new Error(data.error || 'Request failed')
  return data
}

async function loadProducts() {
  try {
    const data = await api('/api/products')
    state.products = data.products || []
    state.policies = data.policies || DEMO_POLICIES
  } catch {
    state.products = getLocalProducts()
    state.policies = DEMO_POLICIES
  }
  hydrate()
}

function hydrate() {
  renderFeatured()
  renderShop()
  renderPolicies()
  renderCartCount()
  setupWhatsApp()
}

function renderPolicies() {
  const free = state.policies?.shipping?.freeShippingThreshold || 1400
  $$('.free-threshold').forEach(el => { el.textContent = egp(free) })
}

function productCard(p) {
  const discount = Number(p.oldPrice) > Number(p.price) ? Math.round((1 - Number(p.price) / Number(p.oldPrice)) * 100) : 0
  const badge = discount ? `-${discount}%` : (p.tags?.[0] || 'New')
  return `<article class="product-card" data-id="${esc(p.id)}">
    <span class="badge">${esc(badge)}</span>
    <button class="icon-btn" data-wish="${esc(p.id)}" aria-label="Add to wishlist" style="position:absolute;right:.75rem;top:.75rem;z-index:2">♡</button>
    <div class="product-img"><img loading="lazy" src="${esc(p.image)}" alt="${esc(p.name)}" onerror="this.onerror=null;this.src='https://images.unsplash.com/photo-1523381210434-271e8be1f52b?auto=format&fit=crop&w=1100&q=80'"></div>
    <div class="card-body">
      <div class="meta">${esc(p.collection)} · ★ ${esc(p.rating)}</div>
      <h3>${esc(p.name)}</h3>
      <div class="meta">${esc(p.category)} · ${esc(p.gender)}</div>
      <div class="price-row"><span class="price">${egp(p.price)}</span>${p.oldPrice ? `<span class="old">${egp(p.oldPrice)}</span>` : ''}</div>
      <div class="quick-row"><button class="small-btn black" data-add="${esc(p.id)}">Quick Add</button><button class="small-btn" data-view="${esc(p.id)}">Details</button></div>
    </div>
  </article>`
}

function filteredProducts() {
  let list = [...state.products]
  const { q, category, gender, sale, sort } = state.filters
  if (q) list = list.filter(p => [p.name, p.category, p.collection, p.description, p.gender, ...(p.tags || [])].join(' ').toLowerCase().includes(q.toLowerCase()))
  if (category) list = list.filter(p => p.category === category)
  if (gender) list = list.filter(p => p.gender === gender)
  if (sale) list = list.filter(p => Number(p.oldPrice) > Number(p.price))
  if (sort === 'price-asc') list.sort((a, b) => Number(a.price) - Number(b.price))
  if (sort === 'price-desc') list.sort((a, b) => Number(b.price) - Number(a.price))
  if (sort === 'rating') list.sort((a, b) => Number(b.rating) - Number(a.rating))
  if (sort === 'new') list.sort((a, b) => String(b.id).localeCompare(String(a.id)))
  return list
}

function renderFeatured() {
  const featured = $('#featuredProducts')
  if (featured) featured.innerHTML = state.products.slice(0, 4).map(productCard).join('')
  const sale = $('#saleProducts')
  if (sale) sale.innerHTML = state.products.filter(p => Number(p.oldPrice) > Number(p.price)).slice(0, 4).map(productCard).join('')
}

function renderShop() {
  const el = $('#shopProducts')
  if (!el) return
  const list = filteredProducts()
  const resultCount = $('#resultCount')
  if (resultCount) resultCount.textContent = `${list.length} item${list.length === 1 ? '' : 's'}`
  el.innerHTML = list.length ? list.map(productCard).join('') : '<div class="empty">No products matched your filters.</div>'
}

function findProduct(id) { return state.products.find(p => p.id === id || p.slug === id) }

function addToCart(productId, details = {}) {
  const p = findProduct(productId)
  if (!p) return toast('Product not found')
  if (Number(p.stock) <= 0) return toast('This item is out of stock')
  const qty = Math.max(1, Math.min(Number(details.qty || 1), 20))
  const size = details.size || p.sizes?.[0] || ''
  const color = details.color || p.colors?.[0] || ''
  const customNote = details.customNote || ''
  const key = `${p.id}|${size}|${color}|${customNote}`
  const existing = state.cart.find(i => i.key === key)
  if (existing) existing.qty = Math.min(20, existing.qty + qty)
  else state.cart.push({ key, productId: p.id, name: p.name, price: Number(p.price), image: p.image, size, color, qty, customNote })
  saveCart()
  renderCart()
  openCart()
  toast('Added to cart')
}

function renderCartCount() {
  const count = state.cart.reduce((s, i) => s + Number(i.qty || 0), 0)
  $$('.cart-count').forEach(el => { el.textContent = count })
}

function cartTotals() {
  const subtotal = state.cart.reduce((s, i) => s + Number(i.price || 0) * Number(i.qty || 0), 0)
  const free = state.policies?.shipping?.freeShippingThreshold || 1400
  const shipping = subtotal && subtotal >= free ? 0 : (subtotal ? 70 : 0)
  return { subtotal, shipping, total: subtotal + shipping }
}

function renderCart() {
  const el = $('#cartItems')
  if (!el) return
  const totals = cartTotals()
  el.innerHTML = state.cart.length ? state.cart.map(item => `<div class="cart-item">
    <img src="${esc(item.image)}" alt="${esc(item.name)}" onerror="this.onerror=null;this.src='https://images.unsplash.com/photo-1523381210434-271e8be1f52b?auto=format&fit=crop&w=400&q=80'">
    <div><b>${esc(item.name)}</b><div class="meta">${esc(item.size)} · ${esc(item.color)}</div>${item.customNote ? `<div class="meta">${esc(item.customNote)}</div>` : ''}<div class="qty mt"><button data-dec="${esc(item.key)}">−</button><span>${esc(item.qty)}</span><button data-inc="${esc(item.key)}">+</button></div></div>
    <div><b>${egp(item.price * item.qty)}</b><button class="small-btn mt" data-remove="${esc(item.key)}">Remove</button></div>
  </div>`).join('') : '<div class="empty">Your bag is empty.</div>'
  $('#cartSubtotal').textContent = egp(totals.subtotal)
  $('#cartShipping').textContent = totals.shipping ? egp(totals.shipping) : 'Free'
  $('#cartTotal').textContent = egp(totals.total)
}

function openCart() { renderCart(); $('#cartDrawer')?.classList.add('open') }
function closeCart() { $('#cartDrawer')?.classList.remove('open') }

function showProduct(id) {
  const p = findProduct(id)
  if (!p) return
  state.selected = { id: p.id, size: p.sizes?.[0] || '', color: p.colors?.[0] || '', qty: 1 }
  const discount = Number(p.oldPrice) > Number(p.price) ? Math.round((1 - Number(p.price) / Number(p.oldPrice)) * 100) : 0
  $('#productModalBody').innerHTML = `<div class="product-detail">
    <div class="detail-img"><img src="${esc(p.image)}" alt="${esc(p.name)}" onerror="this.onerror=null;this.src='https://images.unsplash.com/photo-1523381210434-271e8be1f52b?auto=format&fit=crop&w=1100&q=80'"></div>
    <div class="detail-info">
      <div style="display:flex;justify-content:space-between;gap:1rem"><span class="eyebrow">${esc(p.collection)}</span><button class="close-x" data-close-modal>×</button></div>
      <h2 style="font-size:2.4rem;line-height:1;margin:1rem 0 .5rem">${esc(p.name)}</h2>
      <div class="meta">${esc(p.category)} · ${esc(p.gender)} · ★ ${esc(p.rating)}</div>
      <div class="price-row" style="font-size:1.2rem"><span class="price">${egp(p.price)}</span>${p.oldPrice ? `<span class="old">${egp(p.oldPrice)}</span><span class="status">Save ${discount}%</span>` : ''}</div>
      <p style="line-height:1.75;color:#514c47">${esc(p.description)}</p>
      <div><b>Size</b><div class="option-row">${(p.sizes || []).map((s, i) => `<button class="chip ${i === 0 ? 'active' : ''}" data-opt-size="${esc(s)}">${esc(s)}</button>`).join('')}</div></div>
      <div><b>Color</b><div class="option-row">${(p.colors || []).map((c, i) => `<button class="chip ${i === 0 ? 'active' : ''}" data-opt-color="${esc(c)}">${esc(c)}</button>`).join('')}</div></div>
      <div><b>Quantity</b><div class="qty option-row"><button data-opt-qty-dec>−</button><span id="modalQty">1</span><button data-opt-qty-inc>+</button></div></div>
      ${p.customisable ? '<div class="field"><label>Custom note / print details</label><textarea id="customNote" placeholder="Write print text, logo location, tailoring measurements, or deadline..."></textarea></div>' : ''}
      <div class="two-col"><button class="btn" data-modal-add="${esc(p.id)}">Add to Bag</button><button class="btn secondary" data-quote-from-product="${esc(p.id)}">Request Custom Quote</button></div>
      <div class="panel mt"><b>Fabric & care</b><p class="muted">${esc(p.fabric)}. ${esc(p.care)}</p></div>
      <div class="panel mt"><b>Delivery & returns</b><p class="muted">Delivery in Cairo/Giza 1-3 business days. 14-day return for eligible unused items.</p></div>
    </div>
  </div>`
  $('#productModal').classList.add('open')
}

function checkoutSummary() {
  const el = $('#checkoutSummary')
  if (!el) return
  if (!state.cart.length) {
    el.innerHTML = '<div class="empty">Your order summary will appear after adding products.</div>'
    return
  }
  const totals = cartTotals()
  el.innerHTML = `${state.cart.map(i => `<div class="summary-row"><span>${esc(i.qty)}× ${esc(i.name)}</span><b>${egp(i.qty * i.price)}</b></div>`).join('')}<div class="summary-row"><span>Shipping</span><b>${totals.shipping ? egp(totals.shipping) : 'Free'}</b></div><div class="summary-row total"><span>Total</span><b>${egp(totals.total)}</b></div>`
}

async function submitOrder(e) {
  e.preventDefault()
  if (!state.cart.length) return toast('Cart is empty')
  const form = new FormData(e.target)
  const payload = { customer: Object.fromEntries(form.entries()), paymentMethod: form.get('paymentMethod') || 'Cash on Delivery', items: state.cart }
  const btn = e.target.querySelector('button[type="submit"]')
  btn?.classList.add('loading')
  try {
    let order
    try { order = (await api('/api/orders', { method: 'POST', body: JSON.stringify(payload) })).order }
    catch { order = createLocalOrder(payload) }
    state.cart = []
    saveCart()
    renderCart()
    e.target.reset()
    $('#orderSuccess').classList.remove('hidden')
    $('#orderSuccess').innerHTML = `<h3>Order received</h3><p>Your order number is <b>${esc(order.id)}</b>. We will confirm by phone or WhatsApp before preparation.</p><a class="btn" href="https://wa.me/${enc(CONFIG.WHATSAPP_NUMBER || '')}?text=${enc(`Hello Atheel Wear, I want to confirm order ${order.id}`)}" target="_blank" rel="noreferrer">Send WhatsApp confirmation</a>`
    toast('Order submitted')
  } catch (err) { toast(err.message) } finally { btn?.classList.remove('loading') }
}

function createLocalOrder(payload) {
  const totals = cartTotals()
  const order = { id: `ATW-DEMO-${Date.now().toString().slice(-6)}`, status: 'new', customer: payload.customer, items: payload.items, ...totals, createdAt: new Date().toISOString() }
  const orders = safeJson(localStorage.getItem(LOCAL_ORDERS_KEY), [])
  orders.unshift(order)
  localStorage.setItem(LOCAL_ORDERS_KEY, JSON.stringify(orders))
  return order
}

async function submitQuote(e) {
  e.preventDefault()
  const payload = Object.fromEntries(new FormData(e.target).entries())
  try {
    if (API_BASE) await api('/api/quotes', { method: 'POST', body: JSON.stringify(payload) })
    else storeLocalQuote(payload)
    e.target.reset()
    toast('Quote request submitted')
  } catch (err) { toast(err.message) }
}

function storeLocalQuote(payload) {
  const arr = safeJson(localStorage.getItem(LOCAL_QUOTES_KEY), [])
  arr.unshift({ ...payload, id: `QT-DEMO-${Date.now().toString().slice(-6)}`, createdAt: new Date().toISOString(), status: 'new' })
  localStorage.setItem(LOCAL_QUOTES_KEY, JSON.stringify(arr))
}

async function submitNewsletter(e) {
  e.preventDefault()
  const email = new FormData(e.target).get('email')
  try {
    if (API_BASE) await api('/api/newsletter', { method: 'POST', body: JSON.stringify({ email }) })
    e.target.reset()
    toast('Subscribed')
  } catch (err) { toast(err.message) }
}

function setupWhatsApp() {
  const w = $('#whatsappFloat')
  if (w) w.href = `https://wa.me/${enc(CONFIG.WHATSAPP_NUMBER || '')}?text=${enc('Hello Atheel Wear, I need help with an order/custom print.')}`
}

function setSaleFilter() {
  state.filters.sale = true
  const saleOnly = $('#saleOnly')
  if (saleOnly) saleOnly.checked = true
  renderShop()
  location.hash = 'shop'
}

function bindEvents() {
  document.addEventListener('click', e => {
    const t = e.target.closest('button,a')
    if (!t) return
    if (t.matches('[data-add]')) addToCart(t.dataset.add)
    if (t.matches('[data-view]')) showProduct(t.dataset.view)
    if (t.matches('[data-cart-open]')) openCart()
    if (t.matches('[data-cart-close]')) closeCart()
    if (t.matches('[data-close-modal]')) $('#productModal').classList.remove('open')
    if (t.matches('[data-wish]')) toast('Saved for later')
    if (t.matches('[data-modal-add]')) addToCart(t.dataset.modalAdd, { ...state.selected, customNote: $('#customNote')?.value || '' })
    if (t.matches('[data-opt-size]')) { state.selected.size = t.dataset.optSize; $$('#productModal [data-opt-size]').forEach(b => b.classList.remove('active')); t.classList.add('active') }
    if (t.matches('[data-opt-color]')) { state.selected.color = t.dataset.optColor; $$('#productModal [data-opt-color]').forEach(b => b.classList.remove('active')); t.classList.add('active') }
    if (t.matches('[data-opt-qty-inc]')) { state.selected.qty = Math.min(20, Number(state.selected.qty || 1) + 1); $('#modalQty').textContent = state.selected.qty }
    if (t.matches('[data-opt-qty-dec]')) { state.selected.qty = Math.max(1, Number(state.selected.qty || 1) - 1); $('#modalQty').textContent = state.selected.qty }
    if (t.matches('[data-inc]')) { const i = state.cart.find(x => x.key === t.dataset.inc); if (i) i.qty = Math.min(20, Number(i.qty) + 1); saveCart(); renderCart() }
    if (t.matches('[data-dec]')) { const i = state.cart.find(x => x.key === t.dataset.dec); if (i) i.qty = Math.max(1, Number(i.qty) - 1); saveCart(); renderCart() }
    if (t.matches('[data-remove]')) { state.cart = state.cart.filter(x => x.key !== t.dataset.remove); saveCart(); renderCart() }
    if (t.matches('[data-mobile-toggle]')) $('#navLinks')?.classList.toggle('open')
    if (t.matches('[data-filter-category]')) { state.filters.category = t.dataset.filterCategory; renderShop(); location.hash = 'shop'; $('#navLinks')?.classList.remove('open') }
    if (t.matches('[data-filter-sale]')) { e.preventDefault(); setSaleFilter() }
    if (t.matches('[data-quote-from-product]')) { $('#productModal').classList.remove('open'); location.hash = 'custom'; if ($('#quoteDetails')) $('#quoteDetails').value = `Interested in: ${findProduct(t.dataset.quoteFromProduct)?.name || ''}` }
  })
  $('#cartDrawer')?.addEventListener('click', e => { if (e.target.classList.contains('drawer-backdrop')) closeCart() })
  $('#productModal')?.addEventListener('click', e => { if (e.target.id === 'productModal') $('#productModal').classList.remove('open') })
  $('#searchInput')?.addEventListener('input', e => { state.filters.q = e.target.value; renderShop() })
  $('#categoryFilter')?.addEventListener('change', e => { state.filters.category = e.target.value; renderShop() })
  $('#genderFilter')?.addEventListener('change', e => { state.filters.gender = e.target.value; renderShop() })
  $('#sortFilter')?.addEventListener('change', e => { state.filters.sort = e.target.value; renderShop() })
  $('#saleOnly')?.addEventListener('change', e => { state.filters.sale = e.target.checked; renderShop() })
  $('#checkoutForm')?.addEventListener('submit', submitOrder)
  $('#quoteForm')?.addEventListener('submit', submitQuote)
  $('#newsletterForm')?.addEventListener('submit', submitNewsletter)
  window.addEventListener('hashchange', () => { checkoutSummary(); renderShop() })
}

function init() {
  bindEvents()
  loadProducts()
  checkoutSummary()
  renderCart()
}

document.addEventListener('DOMContentLoaded', init)
