const http = require('http')
const { spawn } = require('child_process')
const path = require('path')
const fs = require('fs')

const PORT = 4100
const TEST_DB = path.join(__dirname, 'test-db.json')
fs.rmSync(TEST_DB, { force: true })

const server = spawn('node', ['server.js'], {
  cwd: path.join(__dirname, '..'),
  env: { ...process.env, PORT: String(PORT), ADMIN_TOKEN: 'test-token', DB_PATH: TEST_DB, ALLOWED_ORIGIN: '*' },
  stdio: ['ignore', 'pipe', 'pipe']
})

function request(method, route, body, headers = {}) {
  return new Promise((resolve, reject) => {
    const data = body ? JSON.stringify(body) : null
    const req = http.request({ hostname: 'localhost', port: PORT, path: route, method, headers: { 'Content-Type': 'application/json', ...(data ? { 'Content-Length': Buffer.byteLength(data) } : {}), ...headers } }, res => {
      let chunks = ''
      res.on('data', c => chunks += c)
      res.on('end', () => {
        const isJson = String(res.headers['content-type'] || '').includes('application/json')
        resolve({ status: res.statusCode, text: chunks, json: isJson ? JSON.parse(chunks || '{}') : null })
      })
    })
    req.on('error', reject)
    if (data) req.write(data)
    req.end()
  })
}

;(async () => {
  await new Promise(r => setTimeout(r, 650))

  const home = await request('GET', '/')
  if (home.status !== 200 || !home.text.includes('Atheel Wear')) throw new Error('Static storefront failed')

  const health = await request('GET', '/api/health')
  if (!health.json.ok) throw new Error('Health check failed')

  const products = await request('GET', '/api/products')
  if (!products.json.products?.length) throw new Error('Products missing')

  const newProduct = await request('POST', '/api/admin/products', {
    name: 'Smoke Test Hoodie', category: 'Hoodies', price: 100, stock: 3, image: 'https://example.com/image.jpg', sizes: ['M'], colors: ['Black']
  }, { 'X-Admin-Token': 'test-token' })
  if (newProduct.status !== 201 || !newProduct.json.product?.id) throw new Error('Admin product creation failed')

  const order = await request('POST', '/api/orders', {
    customer: { name: 'Test User', phone: '01000000000', city: 'Cairo', address: 'Test address' },
    items: [{ productId: newProduct.json.product.id, qty: 1, size: 'M', color: 'Black' }]
  })
  if (order.status !== 201 || !order.json.order?.id) throw new Error('Order creation failed')

  const track = await request('GET', `/api/track?id=${encodeURIComponent(order.json.order.id)}&phone=0000`)
  if (!track.json.order?.id) throw new Error('Order tracking failed')

  const quote = await request('POST', '/api/quotes', { name: 'Test', phone: '010', service: 'Custom Printing', details: 'Logo on hoodie' })
  if (quote.status !== 201 || !quote.json.quote?.id) throw new Error('Quote creation failed')

  const newsletter = await request('POST', '/api/newsletter', { email: 'test@example.com' })
  if (newsletter.status !== 201) throw new Error('Newsletter failed')

  const admin = await request('GET', '/api/admin/orders', null, { 'X-Admin-Token': 'test-token' })
  if (!admin.json.orders?.length) throw new Error('Admin orders failed')

  const updated = await request('PUT', `/api/admin/orders/${encodeURIComponent(order.json.order.id)}`, { status: 'confirmed' }, { 'X-Admin-Token': 'test-token' })
  if (updated.json.order.status !== 'confirmed') throw new Error('Order status update failed')

  console.log('Smoke tests passed')
})().catch(err => {
  console.error(err)
  process.exitCode = 1
}).finally(() => {
  server.kill()
  fs.rmSync(TEST_DB, { force: true })
})
