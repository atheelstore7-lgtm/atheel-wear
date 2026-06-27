const CONFIG = window.ATHEEL_CONFIG || {}
function resolveApiBase() {
  const raw = String(CONFIG.API_BASE || 'same-origin').trim()
  if (!raw || raw.toLowerCase() === 'none') return ''
  if (['same-origin', 'auto'].includes(raw.toLowerCase())) return window.location.protocol === 'file:' ? '' : window.location.origin.replace(/\/$/, '')
  return raw.replace(/\/$/, '')
}
const API_BASE = resolveApiBase()
const $ = (sel, root = document) => root.querySelector(sel)
const $$ = (sel, root = document) => [...root.querySelectorAll(sel)]
const egp = n => new Intl.NumberFormat('en-EG', { style: 'currency', currency: 'EGP', maximumFractionDigits: 0 }).format(Number(n || 0))
const esc = value => String(value ?? '').replace(/[&<>'"]/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', "'": '&#39;', '"': '&quot;' }[ch]))
const safeJson = (raw, fallback) => { try { return raw ? JSON.parse(raw) : fallback } catch { return fallback } }
const toast = (msg) => { const t = $('#toast'); if (!t) return; t.textContent = msg; t.classList.add('show'); clearTimeout(t.dataset.timer); t.dataset.timer = setTimeout(() => t.classList.remove('show'), 2500) }

const PRODUCTS_KEY = 'atheel_admin_products'
const ORDERS_KEY = 'atheel_orders'
const QUOTES_KEY = 'atheel_quotes'
let token = localStorage.getItem('atheel_admin_token') || ''
let products = []
let orders = []
let quotes = []

async function api(path, options = {}) {
  if (!API_BASE) throw new Error('API not configured. Local demo admin will be used.')
  const res = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers: { 'Content-Type': 'application/json', 'X-Admin-Token': token, ...(options.headers || {}) }
  })
  const data = await res.json().catch(() => ({}))
  if (!res.ok || data.ok === false) throw new Error(data.error || 'Request failed')
  return data
}

function localProducts() {
  const extra = safeJson(localStorage.getItem(PRODUCTS_KEY), [])
  const demo = window.ATHEEL_DEMO_PRODUCTS || []
  return [...extra, ...demo].filter((p, i, arr) => arr.findIndex(x => x.id === p.id) === i)
}
function saveLocalProducts(next) { localStorage.setItem(PRODUCTS_KEY, JSON.stringify(next.filter(p => !String(p.id || '').startsWith('aw-')))) }
function localOrders() { return safeJson(localStorage.getItem(ORDERS_KEY), []) }
function localQuotes() { return safeJson(localStorage.getItem(QUOTES_KEY), []) }

async function login(e) {
  e.preventDefault()
  token = new FormData(e.target).get('token')
  localStorage.setItem('atheel_admin_token', token)
  $('#loginPanel').classList.add('hidden')
  $('#dashboardPanel').classList.remove('hidden')
  await loadAll()
}

async function loadAll() {
  try {
    if (API_BASE) {
      const [summary, o, q, p] = await Promise.all([
        api('/api/admin/summary'),
        api('/api/admin/orders'),
        api('/api/admin/quotes'),
        fetch(`${API_BASE}/api/products`).then(r => r.json())
      ])
      orders = o.orders || []
      quotes = q.quoteRequests || []
      products = p.products || []
      renderSummary(summary.summary)
    } else { throw new Error('local') }
  } catch {
    products = localProducts()
    orders = localOrders()
    quotes = localQuotes()
    renderSummary({ products: products.length, orders: orders.length, quoteRequests: quotes.length, revenue: orders.reduce((s, o) => s + Number(o.total || 0), 0), newsletter: 0 })
  }
  renderOrders()
  renderProducts()
  renderQuotes()
}

function renderSummary(s) {
  $('#summaryCards').innerHTML = [['Products', s.products], ['Orders', s.orders], ['Quote Requests', s.quoteRequests], ['Revenue', egp(s.revenue || 0)]].map(([k, v]) => `<div class="panel"><span class="muted">${esc(k)}</span><h2 style="margin:.25rem 0 0">${esc(v)}</h2></div>`).join('')
}

function renderOrders() {
  $('#ordersTable').innerHTML = orders.length ? `<table class="table"><thead><tr><th>Order</th><th>Customer</th><th>Total</th><th>Status</th><th>Action</th></tr></thead><tbody>${orders.map(o => `<tr><td><b>${esc(o.id)}</b><br><span class="muted">${esc(o.createdAt ? new Date(o.createdAt).toLocaleString() : '')}</span></td><td>${esc(o.customer?.name || '')}<br><span class="muted">${esc(o.customer?.phone || '')}</span></td><td>${egp(o.total)}</td><td><span class="status ${esc(o.status)}">${esc(o.status)}</span></td><td><select data-order-status="${esc(o.id)}"><option value="">Change status</option>${['reviewing', 'confirmed', 'preparing', 'shipped', 'delivered', 'cancelled'].map(s => `<option value="${s}">${s}</option>`).join('')}</select></td></tr>`).join('')}</tbody></table>` : '<div class="empty">No orders yet.</div>'
}

function renderProducts() {
  $('#productsTable').innerHTML = products.length ? `<table class="table"><thead><tr><th>Product</th><th>Category</th><th>Price</th><th>Stock</th><th>Action</th></tr></thead><tbody>${products.map(p => {
    const canDelete = API_BASE || String(p.id || '').startsWith('local-')
    return `<tr><td><b>${esc(p.name)}</b><br><span class="muted">${esc(p.slug || p.id)}</span></td><td>${esc(p.category)}</td><td>${egp(p.price)}</td><td>${esc(p.stock)}</td><td>${canDelete ? `<button class="small-btn" data-delete-product="${esc(p.id)}">Delete</button>` : '<span class="muted">Demo seed</span>'}</td></tr>`
  }).join('')}</tbody></table>` : '<div class="empty">No products yet.</div>'
}

function renderQuotes() {
  $('#quotesTable').innerHTML = quotes.length ? `<table class="table"><thead><tr><th>Request</th><th>Customer</th><th>Service</th><th>Status</th><th>Details</th></tr></thead><tbody>${quotes.map(q => `<tr><td><b>${esc(q.id || 'Local quote')}</b><br><span class="muted">${esc(q.createdAt ? new Date(q.createdAt).toLocaleString() : '')}</span></td><td>${esc(q.name)}<br><span class="muted">${esc(q.phone)}</span></td><td>${esc(q.service)}</td><td><span class="status ${esc(q.status || 'new')}">${esc(q.status || 'new')}</span></td><td>${esc(q.details || '')}</td></tr>`).join('')}</tbody></table>` : '<div class="empty">No custom quote requests yet.</div>'
}

async function addProduct(e) {
  e.preventDefault()
  const raw = Object.fromEntries(new FormData(e.target).entries())
  const product = {
    ...raw,
    price: Number(raw.price),
    oldPrice: Number(raw.oldPrice || 0),
    stock: Number(raw.stock || 0),
    colors: String(raw.colors || '').split(',').map(x => x.trim()).filter(Boolean),
    sizes: String(raw.sizes || '').split(',').map(x => x.trim()).filter(Boolean),
    tags: String(raw.tags || '').split(',').map(x => x.trim()).filter(Boolean),
    customisable: raw.customisable === 'on'
  }
  try {
    if (API_BASE) await api('/api/admin/products', { method: 'POST', body: JSON.stringify(product) })
    else {
      const arr = safeJson(localStorage.getItem(PRODUCTS_KEY), [])
      arr.unshift({ ...product, id: `local-${Date.now()}`, slug: product.name.toLowerCase().replace(/[^a-z0-9]+/g, '-') })
      localStorage.setItem(PRODUCTS_KEY, JSON.stringify(arr))
    }
    e.target.reset()
    toast('Product saved')
    await loadAll()
  } catch (err) { toast(err.message) }
}

async function deleteProduct(id) {
  if (!confirm('Delete this product?')) return
  try {
    if (API_BASE) await api(`/api/admin/products/${encodeURIComponent(id)}`, { method: 'DELETE' })
    else {
      const arr = safeJson(localStorage.getItem(PRODUCTS_KEY), []).filter(p => p.id !== id)
      localStorage.setItem(PRODUCTS_KEY, JSON.stringify(arr))
    }
    toast('Product deleted')
    await loadAll()
  } catch (err) { toast(err.message) }
}

function showTab(id) {
  $$('.admin-section').forEach(s => s.classList.add('hidden'))
  $(`#${id}`)?.classList.remove('hidden')
}

document.addEventListener('DOMContentLoaded', () => {
  $('#adminHint').textContent = CONFIG.ADMIN_TOKEN_HINT || ''
  $('#tokenInput').value = token
  $('#adminLoginForm').addEventListener('submit', login)
  $('#addProductForm').addEventListener('submit', addProduct)
  document.addEventListener('change', async e => {
    if (e.target.matches('[data-order-status]') && e.target.value) {
      const id = e.target.dataset.orderStatus
      try {
        if (API_BASE) await api(`/api/admin/orders/${encodeURIComponent(id)}`, { method: 'PUT', body: JSON.stringify({ status: e.target.value }) })
        else { const arr = localOrders(); const o = arr.find(x => x.id === id); if (o) o.status = e.target.value; localStorage.setItem(ORDERS_KEY, JSON.stringify(arr)) }
        toast('Order updated')
        await loadAll()
      } catch (err) { toast(err.message) }
    }
  })
  document.addEventListener('click', e => {
    const tab = e.target.closest('[data-tab]')
    if (tab) showTab(tab.dataset.tab)
    const del = e.target.closest('[data-delete-product]')
    if (del) deleteProduct(del.dataset.deleteProduct)
  })
  if (token) {
    $('#loginPanel').classList.add('hidden')
    $('#dashboardPanel').classList.remove('hidden')
    loadAll()
  }
})
