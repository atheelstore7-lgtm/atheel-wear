const http = require('http')
const fs = require('fs')
const path = require('path')
const crypto = require('crypto')
const { products: seedProducts, policies } = require('./data/seed')

const PORT = Number(process.env.PORT || 4000)
const ADMIN_TOKEN = process.env.ADMIN_TOKEN || 'atheel-admin-2026'
const DB_PATH = process.env.DB_PATH || path.join(__dirname, 'data', 'db.json')
const FRONTEND_DIR = path.resolve(process.env.FRONTEND_DIR || path.join(__dirname, '..', 'frontend'))
const ALLOWED_ORIGIN = process.env.ALLOWED_ORIGIN || '*'
const MAX_BODY_BYTES = Number(process.env.MAX_BODY_BYTES || 1_000_000)

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.svg': 'image/svg+xml',
  '.webp': 'image/webp',
  '.ico': 'image/x-icon',
  '.txt': 'text/plain; charset=utf-8'
}

function allowedOriginFor(req) {
  if (ALLOWED_ORIGIN === '*') return '*'
  const origin = req.headers.origin || ''
  const allowed = ALLOWED_ORIGIN.split(',').map(x => x.trim()).filter(Boolean)
  return allowed.includes(origin) ? origin : (allowed[0] || '*')
}

function baseHeaders(req, contentType = 'application/json; charset=utf-8') {
  return {
    'Content-Type': contentType,
    'Access-Control-Allow-Origin': allowedOriginFor(req),
    'Access-Control-Allow-Methods': 'GET,POST,PUT,DELETE,OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, Authorization, X-Admin-Token',
    'Vary': 'Origin',
    'X-Content-Type-Options': 'nosniff'
  }
}

function sendJson(req, res, status, data, extraHeaders = {}) {
  const body = status === 204 ? '' : JSON.stringify(data)
  res.writeHead(status, {
    ...baseHeaders(req),
    'Cache-Control': 'no-store',
    ...extraHeaders
  })
  res.end(body)
}

function notFound(req, res) {
  sendJson(req, res, 404, { ok: false, error: 'Not found' })
}

function ensureDb() {
  fs.mkdirSync(path.dirname(DB_PATH), { recursive: true })
  if (!fs.existsSync(DB_PATH)) {
    const initial = {
      products: seedProducts,
      orders: [],
      quoteRequests: [],
      newsletter: [],
      policies,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    }
    fs.writeFileSync(DB_PATH, JSON.stringify(initial, null, 2))
  }
}

function readDb() {
  ensureDb()
  try {
    const db = JSON.parse(fs.readFileSync(DB_PATH, 'utf8'))
    db.products ||= []
    db.orders ||= []
    db.quoteRequests ||= []
    db.newsletter ||= []
    db.policies ||= policies
    return db
  } catch (error) {
    const backup = `${DB_PATH}.corrupt-${Date.now()}`
    try { fs.copyFileSync(DB_PATH, backup) } catch {}
    fs.rmSync(DB_PATH, { force: true })
    ensureDb()
    return JSON.parse(fs.readFileSync(DB_PATH, 'utf8'))
  }
}

function writeDb(data) {
  data.updatedAt = new Date().toISOString()
  const temp = `${DB_PATH}.tmp`
  fs.writeFileSync(temp, JSON.stringify(data, null, 2))
  fs.renameSync(temp, DB_PATH)
}

function parseBody(req) {
  return new Promise((resolve, reject) => {
    let body = ''
    req.on('data', chunk => {
      body += chunk.toString()
      if (Buffer.byteLength(body) > MAX_BODY_BYTES) {
        reject(new Error('Payload too large'))
        req.destroy()
      }
    })
    req.on('end', () => {
      if (!body) return resolve({})
      try { resolve(JSON.parse(body)) } catch { reject(new Error('Invalid JSON')) }
    })
    req.on('error', reject)
  })
}

function requireAdmin(req, res) {
  const rawAuth = String(req.headers.authorization || '')
  const headerToken = String(req.headers['x-admin-token'] || rawAuth.replace(/^Bearer\s+/i, ''))
  if (!headerToken || headerToken !== ADMIN_TOKEN) {
    sendJson(req, res, 401, { ok: false, error: 'Admin token required' })
    return false
  }
  return true
}

function text(input, max = 500) {
  return String(input || '').trim().slice(0, max)
}

function slugify(input) {
  return text(input, 120).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '') || `item-${Date.now()}`
}

function asArray(input) {
  if (Array.isArray(input)) return input.map(x => text(x, 80)).filter(Boolean)
  if (typeof input === 'string') return input.split(',').map(x => text(x, 80)).filter(Boolean)
  return []
}

function cleanProduct(p) {
  const name = text(p.name, 120)
  if (!name) throw new Error('Product name is required')
  const price = Number(p.price || 0)
  if (!Number.isFinite(price) || price < 0) throw new Error('Valid product price is required')
  return {
    id: p.id || `aw-${crypto.randomUUID().slice(0, 8)}`,
    slug: p.slug ? slugify(p.slug) : slugify(name),
    name,
    category: text(p.category, 60) || 'T-Shirts',
    collection: text(p.collection, 80) || 'New Collection',
    gender: text(p.gender, 40) || 'Unisex',
    price,
    oldPrice: Number(p.oldPrice || 0),
    stock: Math.max(0, Number(p.stock || 0)),
    rating: Math.min(5, Math.max(0, Number(p.rating || 4.5))),
    colors: asArray(p.colors),
    sizes: asArray(p.sizes),
    tags: asArray(p.tags),
    image: text(p.image, 800),
    gallery: asArray(p.gallery),
    description: text(p.description, 1200),
    fabric: text(p.fabric, 300),
    care: text(p.care, 300),
    customisable: Boolean(p.customisable)
  }
}

function publicProduct(p) {
  const { margin, cost, supplier, ...safe } = p
  return safe
}

function validateOrder(payload, db) {
  const customer = payload.customer || {}
  const items = Array.isArray(payload.items) ? payload.items : []
  if (!text(customer.name, 80) || !text(customer.phone, 40) || !text(customer.address, 400) || !text(customer.city, 80)) {
    throw new Error('Customer name, phone, city, and address are required')
  }
  if (!items.length) throw new Error('Cart is empty')
  const normalizedItems = items.map(item => {
    const product = db.products.find(p => p.id === item.productId)
    if (!product) throw new Error(`Invalid product: ${item.productId}`)
    const qty = Math.max(1, Math.min(Number(item.qty || 1), 20))
    if (Number(product.stock) <= 0) throw new Error(`${product.name} is out of stock`)
    if (Number(product.stock) < qty && Number(product.stock) < 900) throw new Error(`Only ${product.stock} left for ${product.name}`)
    return {
      productId: product.id,
      name: product.name,
      price: Number(product.price),
      qty,
      size: text(item.size || product.sizes?.[0] || '', 40),
      color: text(item.color || product.colors?.[0] || '', 40),
      customNote: text(item.customNote || '', 600)
    }
  })
  const subtotal = normalizedItems.reduce((sum, i) => sum + i.price * i.qty, 0)
  const shipping = subtotal >= Number(db.policies.shipping.freeShippingThreshold || 1400) ? 0 : 70
  const total = subtotal + shipping
  return {
    id: `ATW-${Date.now().toString().slice(-7)}-${crypto.randomBytes(2).toString('hex').toUpperCase()}`,
    status: 'new',
    paymentMethod: text(payload.paymentMethod || 'Cash on Delivery', 80),
    paymentStatus: 'pending',
    customer: {
      name: text(customer.name, 80),
      phone: text(customer.phone, 40),
      email: text(customer.email || '', 120),
      city: text(customer.city, 80),
      address: text(customer.address, 400),
      notes: text(customer.notes || '', 600)
    },
    items: normalizedItems,
    subtotal,
    shipping,
    total,
    createdAt: new Date().toISOString(),
    timeline: [{ status: 'new', at: new Date().toISOString(), note: 'Order received.' }]
  }
}

function serveStatic(req, res, pathname) {
  if (req.method !== 'GET' && req.method !== 'HEAD') return false
  if (!fs.existsSync(FRONTEND_DIR)) return false
  const cleaned = decodeURIComponent(pathname.split('?')[0]).replace(/\\/g, '/')
  let target = cleaned === '/' ? '/index.html' : cleaned
  if (target.endsWith('/')) target += 'index.html'
  const absolute = path.resolve(FRONTEND_DIR, `.${target}`)
  const relative = path.relative(FRONTEND_DIR, absolute)
  if (relative.startsWith('..') || path.isAbsolute(relative)) {
    sendJson(req, res, 403, { ok: false, error: 'Forbidden' })
    return true
  }
  const file = fs.existsSync(absolute) && fs.statSync(absolute).isFile() ? absolute : path.join(FRONTEND_DIR, 'index.html')
  if (!fs.existsSync(file)) return false
  const ext = path.extname(file).toLowerCase()
  res.writeHead(200, {
    ...baseHeaders(req, MIME_TYPES[ext] || 'application/octet-stream'),
    'Cache-Control': ext === '.html' ? 'no-cache' : 'public, max-age=3600'
  })
  if (req.method === 'HEAD') return res.end()
  fs.createReadStream(file).pipe(res)
  return true
}

const server = http.createServer(async (req, res) => {
  if (req.method === 'OPTIONS') return sendJson(req, res, 204, {})
  const url = new URL(req.url, `http://${req.headers.host}`)
  const pathname = url.pathname

  try {
    if (pathname === '/api/health') {
      return sendJson(req, res, 200, {
        ok: true,
        service: 'Atheel Wear API',
        staticFrontend: fs.existsSync(FRONTEND_DIR),
        time: new Date().toISOString()
      })
    }

    if (pathname === '/api/products' && req.method === 'GET') {
      const db = readDb()
      const q = (url.searchParams.get('q') || '').toLowerCase()
      const category = url.searchParams.get('category')
      const gender = url.searchParams.get('gender')
      const sale = url.searchParams.get('sale') === 'true'
      let list = db.products
      if (q) list = list.filter(p => [p.name, p.category, p.collection, p.description, ...(p.tags || [])].join(' ').toLowerCase().includes(q))
      if (category) list = list.filter(p => p.category.toLowerCase() === category.toLowerCase())
      if (gender) list = list.filter(p => p.gender.toLowerCase() === gender.toLowerCase())
      if (sale) list = list.filter(p => Number(p.oldPrice) > Number(p.price))
      return sendJson(req, res, 200, { ok: true, products: list.map(publicProduct), policies: db.policies })
    }

    if (pathname.startsWith('/api/products/') && req.method === 'GET') {
      const slug = decodeURIComponent(pathname.split('/').pop())
      const db = readDb()
      const product = db.products.find(p => p.slug === slug || p.id === slug)
      if (!product) return notFound(req, res)
      const related = db.products.filter(p => p.id !== product.id && (p.category === product.category || p.collection === product.collection)).slice(0, 4)
      return sendJson(req, res, 200, { ok: true, product: publicProduct(product), related: related.map(publicProduct) })
    }

    if (pathname === '/api/orders' && req.method === 'POST') {
      const db = readDb()
      const payload = await parseBody(req)
      const order = validateOrder(payload, db)
      order.items.forEach(item => {
        const product = db.products.find(p => p.id === item.productId)
        if (product && Number(product.stock) < 900) product.stock = Math.max(0, Number(product.stock) - Number(item.qty))
      })
      db.orders.unshift(order)
      writeDb(db)
      return sendJson(req, res, 201, { ok: true, order })
    }

    if (pathname === '/api/track' && req.method === 'GET') {
      const id = url.searchParams.get('id')
      const phone = url.searchParams.get('phone')
      const db = readDb()
      const order = db.orders.find(o => o.id === id && (!phone || String(o.customer.phone).endsWith(String(phone).slice(-4))))
      if (!order) return notFound(req, res)
      return sendJson(req, res, 200, { ok: true, order })
    }

    if (pathname === '/api/quotes' && req.method === 'POST') {
      const db = readDb()
      const payload = await parseBody(req)
      if (!text(payload.name, 80) || !text(payload.phone, 40) || !text(payload.service, 80)) throw new Error('Name, phone, and service are required')
      const quote = {
        id: `QT-${Date.now().toString().slice(-7)}-${crypto.randomBytes(1).toString('hex').toUpperCase()}`,
        status: 'new',
        name: text(payload.name, 80),
        phone: text(payload.phone, 40),
        email: text(payload.email || '', 120),
        service: text(payload.service, 80),
        qty: Math.max(1, Number(payload.qty || 1)),
        deadline: text(payload.deadline || '', 40),
        details: text(payload.details || '', 1500),
        createdAt: new Date().toISOString()
      }
      db.quoteRequests.unshift(quote)
      writeDb(db)
      return sendJson(req, res, 201, { ok: true, quote })
    }

    if (pathname === '/api/newsletter' && req.method === 'POST') {
      const db = readDb()
      const payload = await parseBody(req)
      const email = text(payload.email || '', 160).toLowerCase()
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new Error('Valid email is required')
      if (!db.newsletter.find(n => n.email === email)) db.newsletter.push({ email, createdAt: new Date().toISOString() })
      writeDb(db)
      return sendJson(req, res, 201, { ok: true })
    }

    if (pathname === '/api/admin/summary' && req.method === 'GET') {
      if (!requireAdmin(req, res)) return
      const db = readDb()
      const revenue = db.orders.reduce((sum, o) => sum + Number(o.total || 0), 0)
      return sendJson(req, res, 200, { ok: true, summary: { products: db.products.length, orders: db.orders.length, quoteRequests: db.quoteRequests.length, revenue, newsletter: db.newsletter.length } })
    }

    if (pathname === '/api/admin/orders' && req.method === 'GET') {
      if (!requireAdmin(req, res)) return
      const db = readDb()
      return sendJson(req, res, 200, { ok: true, orders: db.orders })
    }

    if (pathname.startsWith('/api/admin/orders/') && req.method === 'PUT') {
      if (!requireAdmin(req, res)) return
      const id = decodeURIComponent(pathname.split('/').pop())
      const payload = await parseBody(req)
      const db = readDb()
      const order = db.orders.find(o => o.id === id)
      if (!order) return notFound(req, res)
      const allowed = ['new', 'reviewing', 'confirmed', 'preparing', 'shipped', 'delivered', 'cancelled']
      if (payload.status && allowed.includes(payload.status)) {
        order.status = payload.status
        order.timeline.push({ status: payload.status, at: new Date().toISOString(), note: text(payload.note || '', 300) })
      }
      if (payload.paymentStatus) order.paymentStatus = text(payload.paymentStatus, 40)
      writeDb(db)
      return sendJson(req, res, 200, { ok: true, order })
    }

    if (pathname === '/api/admin/products' && req.method === 'POST') {
      if (!requireAdmin(req, res)) return
      const db = readDb()
      const product = cleanProduct(await parseBody(req))
      if (db.products.find(p => p.slug === product.slug)) product.slug = `${product.slug}-${crypto.randomBytes(2).toString('hex')}`
      db.products.unshift(product)
      writeDb(db)
      return sendJson(req, res, 201, { ok: true, product })
    }

    if (pathname.startsWith('/api/admin/products/') && req.method === 'PUT') {
      if (!requireAdmin(req, res)) return
      const id = decodeURIComponent(pathname.split('/').pop())
      const db = readDb()
      const index = db.products.findIndex(p => p.id === id)
      if (index < 0) return notFound(req, res)
      const product = cleanProduct({ ...db.products[index], ...(await parseBody(req)), id })
      db.products[index] = product
      writeDb(db)
      return sendJson(req, res, 200, { ok: true, product })
    }

    if (pathname.startsWith('/api/admin/products/') && req.method === 'DELETE') {
      if (!requireAdmin(req, res)) return
      const id = decodeURIComponent(pathname.split('/').pop())
      const db = readDb()
      const before = db.products.length
      db.products = db.products.filter(p => p.id !== id)
      writeDb(db)
      return sendJson(req, res, 200, { ok: true, deleted: before - db.products.length })
    }

    if (pathname === '/api/admin/quotes' && req.method === 'GET') {
      if (!requireAdmin(req, res)) return
      const db = readDb()
      return sendJson(req, res, 200, { ok: true, quoteRequests: db.quoteRequests })
    }

    if (pathname.startsWith('/api/admin/quotes/') && req.method === 'PUT') {
      if (!requireAdmin(req, res)) return
      const id = decodeURIComponent(pathname.split('/').pop())
      const db = readDb()
      const quote = db.quoteRequests.find(q => q.id === id)
      if (!quote) return notFound(req, res)
      const allowed = ['new', 'reviewing', 'priced', 'approved', 'rejected', 'completed']
      const payload = await parseBody(req)
      if (payload.status && allowed.includes(payload.status)) quote.status = payload.status
      quote.note = text(payload.note || quote.note || '', 600)
      quote.updatedAt = new Date().toISOString()
      writeDb(db)
      return sendJson(req, res, 200, { ok: true, quote })
    }

    if (!pathname.startsWith('/api/') && serveStatic(req, res, pathname)) return
    return notFound(req, res)
  } catch (error) {
    if (!res.headersSent) return sendJson(req, res, 400, { ok: false, error: error.message || 'Bad request' })
  }
})

ensureDb()
server.listen(PORT, () => {
  console.log(`Atheel Wear running on http://localhost:${PORT}`)
})
