const products = [
  {
    id: 'aw-hd-001', slug: 'urban-fleece-hoodie-black', name: 'Urban Fleece Hoodie', category: 'Hoodies', collection: 'Street Essentials', gender: 'Unisex', price: 899, oldPrice: 1099, stock: 24, rating: 4.8,
    colors: ['Black','Charcoal','Sand'], sizes: ['S','M','L','XL','XXL'], tags: ['Best Seller','Winter Drop'],
    image: 'https://images.unsplash.com/photo-1556821840-3a63f95609a7?auto=format&fit=crop&w=1100&q=80',
    gallery: ['https://images.unsplash.com/photo-1556821840-3a63f95609a7?auto=format&fit=crop&w=1100&q=80','https://images.unsplash.com/photo-1618354691373-d851c5c3a990?auto=format&fit=crop&w=1100&q=80'],
    description: 'Heavyweight fleece hoodie designed for daily wear, printing, and custom branding.',
    fabric: '70% cotton, 30% polyester fleece', care: 'Wash inside out at 30°C. Do not iron directly on print.', customisable: true
  },
  {
    id: 'aw-ts-002', slug: 'premium-cotton-tshirt-white', name: 'Premium Cotton T-Shirt', category: 'T-Shirts', collection: 'Basics', gender: 'Unisex', price: 349, oldPrice: 449, stock: 60, rating: 4.7,
    colors: ['White','Black','Navy','Olive'], sizes: ['XS','S','M','L','XL','XXL'], tags: ['Print Ready','Essential'],
    image: 'https://images.unsplash.com/photo-1521572163474-6864f9cf17ab?auto=format&fit=crop&w=1100&q=80',
    gallery: ['https://images.unsplash.com/photo-1521572163474-6864f9cf17ab?auto=format&fit=crop&w=1100&q=80','https://images.unsplash.com/photo-1503341504253-dff4815485f1?auto=format&fit=crop&w=1100&q=80'],
    description: 'Soft combed cotton tee with clean fit, built for everyday looks and custom prints.',
    fabric: '100% combed cotton, 180 GSM', care: 'Cold wash. Dry in shade. Iron inside out.', customisable: true
  },
  {
    id: 'aw-sh-003', slug: 'linen-blend-shirt-sky', name: 'Linen Blend Shirt', category: 'Shirts', collection: 'Smart Casual', gender: 'Men', price: 749, oldPrice: 0, stock: 32, rating: 4.6,
    colors: ['Sky','White','Beige'], sizes: ['S','M','L','XL','XXL'], tags: ['New Arrival'],
    image: 'https://images.unsplash.com/photo-1596755094514-f87e34085b2c?auto=format&fit=crop&w=1100&q=80',
    gallery: ['https://images.unsplash.com/photo-1596755094514-f87e34085b2c?auto=format&fit=crop&w=1100&q=80','https://images.unsplash.com/photo-1602810318383-e386cc2a3ccf?auto=format&fit=crop&w=1100&q=80'],
    description: 'Breathable linen-blend shirt for work, events, and smart daily outfits.',
    fabric: '55% linen, 45% cotton', care: 'Gentle wash. Steam iron recommended.', customisable: false
  },
  {
    id: 'aw-hd-004', slug: 'oversized-graphic-hoodie-cream', name: 'Oversized Graphic Hoodie', category: 'Hoodies', collection: 'Printed Studio', gender: 'Unisex', price: 999, oldPrice: 1299, stock: 18, rating: 4.9,
    colors: ['Cream','Black','Mocha'], sizes: ['S','M','L','XL'], tags: ['Custom Print','Limited'],
    image: 'https://images.unsplash.com/photo-1578587018452-892bacefd3f2?auto=format&fit=crop&w=1100&q=80',
    gallery: ['https://images.unsplash.com/photo-1578587018452-892bacefd3f2?auto=format&fit=crop&w=1100&q=80','https://images.unsplash.com/photo-1611312449408-fcece27cdbb7?auto=format&fit=crop&w=1100&q=80'],
    description: 'Oversized hoodie prepared for back prints, embroidery patches, and streetwear drops.',
    fabric: 'Brushed fleece, 320 GSM', care: 'Wash inside out. Avoid tumble dry.', customisable: true
  },
  {
    id: 'aw-ts-005', slug: 'boxy-fit-tee-graphite', name: 'Boxy Fit Tee', category: 'T-Shirts', collection: 'Street Essentials', gender: 'Unisex', price: 429, oldPrice: 0, stock: 38, rating: 4.5,
    colors: ['Graphite','Bone','Black'], sizes: ['S','M','L','XL'], tags: ['New Arrival'],
    image: 'https://images.unsplash.com/photo-1622445275576-721325763afe?auto=format&fit=crop&w=1100&q=80',
    gallery: ['https://images.unsplash.com/photo-1622445275576-721325763afe?auto=format&fit=crop&w=1100&q=80','https://images.unsplash.com/photo-1503341455253-b2e723bb3dbb?auto=format&fit=crop&w=1100&q=80'],
    description: 'Modern boxy silhouette with premium neck rib and durable stitching.',
    fabric: '100% cotton, 220 GSM', care: 'Machine wash cold.', customisable: true
  },
  {
    id: 'aw-sh-006', slug: 'classic-oxford-shirt-white', name: 'Classic Oxford Shirt', category: 'Shirts', collection: 'Office Ready', gender: 'Men', price: 799, oldPrice: 950, stock: 21, rating: 4.7,
    colors: ['White','Light Blue'], sizes: ['S','M','L','XL','XXL'], tags: ['Smart'],
    image: 'https://images.unsplash.com/photo-1603252109303-2751441dd157?auto=format&fit=crop&w=1100&q=80',
    gallery: ['https://images.unsplash.com/photo-1603252109303-2751441dd157?auto=format&fit=crop&w=1100&q=80','https://images.unsplash.com/photo-1589310243389-96a5483213a8?auto=format&fit=crop&w=1100&q=80'],
    description: 'Structured Oxford shirt for workwear and semi-formal styling.',
    fabric: 'Oxford cotton blend', care: 'Wash similar colors. Medium iron.', customisable: false
  },
  {
    id: 'aw-pr-007', slug: 'custom-print-tshirt-package', name: 'Custom Print T-Shirt Package', category: 'Printing', collection: 'Custom Studio', gender: 'Unisex', price: 499, oldPrice: 0, stock: 100, rating: 4.8,
    colors: ['White','Black','Any available color'], sizes: ['S','M','L','XL','Bulk'], tags: ['Custom Order','Print Service'],
    image: 'https://images.unsplash.com/photo-1620799140408-edc6dcb6d633?auto=format&fit=crop&w=1100&q=80',
    gallery: ['https://images.unsplash.com/photo-1620799140408-edc6dcb6d633?auto=format&fit=crop&w=1100&q=80','https://images.unsplash.com/photo-1627225925683-1da7021732ea?auto=format&fit=crop&w=1100&q=80'],
    description: 'T-shirt printing service for personal designs, events, teams, and small brands.',
    fabric: 'Cotton tee + DTF/heat press/embroidery options', care: 'Depends on print method.', customisable: true
  },
  {
    id: 'aw-tl-008', slug: 'tailoring-adjustment-service', name: 'Tailoring & Alteration Service', category: 'Tailoring', collection: 'Atheel Studio', gender: 'Service', price: 150, oldPrice: 0, stock: 999, rating: 4.6,
    colors: ['Consultation'], sizes: ['By measurement'], tags: ['Tailoring','Alteration'],
    image: 'https://images.unsplash.com/photo-1556905055-8f358a7a47b2?auto=format&fit=crop&w=1100&q=80',
    gallery: ['https://images.unsplash.com/photo-1556905055-8f358a7a47b2?auto=format&fit=crop&w=1100&q=80','https://images.unsplash.com/photo-1592878904946-b3cd8ae243d0?auto=format&fit=crop&w=1100&q=80'],
    description: 'General tailoring: shortening, resizing, repair, custom fitting, and measurement consultation.',
    fabric: 'Service depends on item', care: 'Bring/send measurement details clearly.', customisable: true
  },
  {
    id: 'aw-ts-009', slug: 'women-relaxed-tee-lilac', name: 'Women Relaxed Tee', category: 'T-Shirts', collection: 'Everyday Comfort', gender: 'Women', price: 379, oldPrice: 499, stock: 34, rating: 4.6,
    colors: ['Lilac','White','Dusty Pink'], sizes: ['XS','S','M','L','XL'], tags: ['Soft Cotton'],
    image: 'https://images.unsplash.com/photo-1562157873-818bc0726f68?auto=format&fit=crop&w=1100&q=80',
    gallery: ['https://images.unsplash.com/photo-1562157873-818bc0726f68?auto=format&fit=crop&w=1100&q=80','https://images.unsplash.com/photo-1581044777550-4cfa60707c03?auto=format&fit=crop&w=1100&q=80'],
    description: 'Relaxed fit tee with smooth hand-feel for daily outfits.',
    fabric: 'Cotton jersey', care: 'Cold wash, low iron.', customisable: true
  },
  {
    id: 'aw-sh-010', slug: 'women-cropped-shirt-white', name: 'Women Cropped Shirt', category: 'Shirts', collection: 'Summer Edit', gender: 'Women', price: 649, oldPrice: 799, stock: 19, rating: 4.5,
    colors: ['White','Sage'], sizes: ['XS','S','M','L'], tags: ['Summer'],
    image: 'https://images.unsplash.com/photo-1618244972963-dbee1a7edc95?auto=format&fit=crop&w=1100&q=80',
    gallery: ['https://images.unsplash.com/photo-1618244972963-dbee1a7edc95?auto=format&fit=crop&w=1100&q=80','https://images.unsplash.com/photo-1515886657613-9f3515b0c78f?auto=format&fit=crop&w=1100&q=80'],
    description: 'Light cropped shirt for summer styling and layered looks.',
    fabric: 'Cotton poplin', care: 'Gentle wash.', customisable: false
  }
]

const policies = {
  shipping: { cairoGiza: '1-3 business days', governorates: '3-5 business days', freeShippingThreshold: 1400, cod: true },
  returns: { days: 14, condition: 'Original condition, unused, tags attached, invoice/order number required.' },
  customOrders: { printing: 'Printing orders are confirmed after reviewing artwork and deposit.', tailoring: 'Tailoring orders require measurements and confirmation before processing.' }
}

module.exports = { products, policies }
