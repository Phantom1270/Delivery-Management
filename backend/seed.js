/**
 * Delivery Monitoring System — Demo Data Seeder
 * 
 * Calls the running backend API to populate all tables with realistic data.
 * Run: node seed.js
 */

import fetch from 'node:http';
import https from 'node:https';

const BASE_URL = 'http://localhost:5000/api';
let token = '';

// ── Tiny HTTP client (no axios dependency needed) ──────────────────────────
const request = (method, path, body) =>
  new Promise((resolve, reject) => {
    const data = body ? JSON.stringify(body) : null;
    const url = new URL(BASE_URL + path);
    const options = {
      hostname: url.hostname,
      port: url.port || 5000,
      path: url.pathname,
      method,
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...(data ? { 'Content-Length': Buffer.byteLength(data) } : {}),
      },
    };

    const req = fetch.request(options, (res) => {
      let raw = '';
      res.on('data', (chunk) => (raw += chunk));
      res.on('end', () => {
        try {
          resolve(JSON.parse(raw));
        } catch {
          resolve({ success: false, raw });
        }
      });
    });

    req.on('error', reject);
    if (data) req.write(data);
    req.end();
  });

const get  = (path)        => request('GET',    path, null);
const post = (path, body)  => request('POST',   path, body);
const put  = (path, body)  => request('PUT',    path, body);
const delay = (ms) => new Promise(r => setTimeout(r, ms));

// ── Helpers ────────────────────────────────────────────────────────────────
const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
const rand = (min, max) => Math.floor(Math.random() * (max - min + 1)) + min;

async function created(label, res) {
  if (res?.success) {
    const id = res.data[Object.keys(res.data).find(k => k.endsWith('_id'))];
    console.log(`  ✅ ${label} #${id}`);
    return res.data;
  } else {
    console.warn(`  ⚠️  ${label} failed:`, res?.error || res);
    return null;
  }
}

// ═══════════════════════════════════════════════════════════════════════════
async function seed() {
  console.log('\n🌱 Delivery Monitoring System — Seeder\n');

  // ── Step 0: Login ──────────────────────────────────────────────────────
  console.log('🔐 Authenticating...');
  const auth = await post('/auth/login', { email: 'admin@example.com', password: 'admin123' });
  if (!auth?.success) { console.error('❌ Login failed. Is the backend running?', auth); process.exit(1); }
  token = auth.data.token;
  console.log('  ✅ Logged in as admin\n');

  // ── Step 1a: Customers ─────────────────────────────────────────────────
  console.log('👤 Creating customers...');
  const customerNames = [
    'Arjun Mehta', 'Priya Sharma', 'Rahul Nair', 'Sneha Patel', 'Vikram Joshi',
    'Ananya Iyer', 'Karan Malhotra', 'Divya Reddy', 'Rohan Verma', 'Pooja Gupta',
    'Amit Kumar', 'Lakshmi Pillai', 'Siddharth Rao', 'Meera Bose', 'Harish Choudhary'
  ];
  const customers = [];
  for (const name of customerNames) {
    const r = await post('/customers', { name });
    const c = await created(`Customer: ${name}`, r);
    if (c) customers.push(c);
    await delay(80);
  }

  // ── Step 1b: Vendors ───────────────────────────────────────────────────
  console.log('\n🏢 Creating vendors...');
  const vendorNames = [
    'TechZone Electronics', 'FreshMart Groceries', 'StyleHub Apparel',
    'HomePlus Furnishings', 'QuickMed Pharmaceuticals', 'AutoParts India'
  ];
  const vendors = [];
  for (const name of vendorNames) {
    const r = await post('/vendors', { name });
    const v = await created(`Vendor: ${name}`, r);
    if (v) vendors.push(v);
    await delay(80);
  }

  // ── Step 1c: Warehouses ────────────────────────────────────────────────
  console.log('\n🏬 Creating warehouses...');
  const warehouseLocations = [
    'Mumbai Central Hub', 'Delhi North Depot', 'Bengaluru Tech Park Store',
    'Chennai Port Facility', 'Kolkata East Warehouse'
  ];
  const warehouses = [];
  for (const location of warehouseLocations) {
    const r = await post('/warehouses', { location });
    const w = await created(`Warehouse: ${location}`, r);
    if (w) warehouses.push(w);
    await delay(80);
  }

  // ── Step 1d: Products ──────────────────────────────────────────────────
  console.log('\n📦 Creating products...');
  const productDefs = [
    // Electronics → TechZone
    { name: 'Wireless Bluetooth Headphones', price: 2499, vendor: 0 },
    { name: 'USB-C Fast Charger 65W', price: 899, vendor: 0 },
    { name: 'Mechanical Keyboard RGB', price: 3299, vendor: 0 },
    { name: 'Portable SSD 1TB', price: 5499, vendor: 0 },
    // Groceries → FreshMart
    { name: 'Organic Basmati Rice 5kg', price: 450, vendor: 1 },
    { name: 'Cold-Pressed Coconut Oil 1L', price: 380, vendor: 1 },
    { name: 'Premium Green Tea (100 bags)', price: 320, vendor: 1 },
    { name: 'Whole Grain Oats 1kg', price: 199, vendor: 1 },
    // Apparel → StyleHub
    { name: 'Men\'s Formal Shirt (White)', price: 1299, vendor: 2 },
    { name: 'Women\'s Cotton Kurti', price: 899, vendor: 2 },
    { name: 'Sports Running Shoes', price: 2899, vendor: 2 },
    // Home → HomePlus
    { name: 'Memory Foam Pillow', price: 1499, vendor: 3 },
    { name: 'Stainless Steel Water Bottle 1L', price: 599, vendor: 3 },
    { name: 'Bamboo Cutting Board Set', price: 749, vendor: 3 },
    // Pharma → QuickMed
    { name: 'Vitamin D3 + K2 60 Capsules', price: 549, vendor: 4 },
    { name: 'Whey Protein Isolate 1kg', price: 2199, vendor: 4 },
    // AutoParts → AutoParts India
    { name: 'Microfiber Car Cleaning Kit', price: 799, vendor: 5 },
    { name: 'Car Dashboard Phone Mount', price: 349, vendor: 5 },
  ];

  const products = [];
  for (const pd of productDefs) {
    const vendor_id = vendors[pd.vendor]?.vendor_id;
    if (!vendor_id) continue;
    const r = await post('/products', { name: pd.name, price: pd.price, vendor_id });
    const p = await created(`Product: ${pd.name}`, r);
    if (p) products.push(p);
    await delay(80);
  }

  // ── Step 2: Inventory ──────────────────────────────────────────────────
  console.log('\n📊 Stocking inventory...');
  for (const product of products) {
    // Assign each product to 2–3 random warehouses
    const whSet = new Set();
    while (whSet.size < Math.min(2, warehouses.length)) whSet.add(pick(warehouses));
    for (const wh of whSet) {
      const qty = rand(50, 200);
      const r = await put('/inventory/update-stock', {
        product_id: product.product_id,
        warehouse_id: wh.warehouse_id,
        change_quantity: qty,
      });
      await created(`Stock: ${product.name} @ ${wh.location} (qty ${qty})`, r);
      await delay(80);
    }
  }

  // ── Step 3: Orders ─────────────────────────────────────────────────────
  console.log('\n🧾 Creating orders...');
  const orders = [];
  for (let i = 0; i < 20; i++) {
    const customer = pick(customers);
    // 2–4 distinct products per order
    const numItems = rand(2, 4);
    const shuffled = [...products].sort(() => Math.random() - 0.5).slice(0, numItems);
    const items = shuffled.map(p => ({ product_id: p.product_id, quantity: rand(1, 5) }));

    const r = await post('/orders', { customer_id: customer.customer_id, items });
    const o = await created(`Order for ${customer.name} (${items.length} items)`, r);
    if (o) orders.push(o);
    await delay(120);
  }

  // ── Step 4: Shipments ──────────────────────────────────────────────────
  console.log('\n🚚 Creating shipments...');
  const shipments = [];

  // We'll ship the first 14 orders (leaving some unshipped for realism)
  const ordersToShip = orders.slice(0, 14);

  for (const order of ordersToShip) {
    // Build shipment items from this order's items (filter null items from json_agg)
    const orderItems = (order.items || []).filter(Boolean);
    if (orderItems.length === 0) continue;

    // Partially ship (pick 1 to all items)
    const numToShip = rand(1, orderItems.length);
    const itemsToShip = orderItems.slice(0, numToShip);

    const shipmentPayload = itemsToShip.map(oi => ({
      order_id: oi.order_id,
      product_id: oi.product_id,
      shipped_quantity: Math.min(oi.quantity, rand(1, oi.quantity)),
    }));

    const r = await post('/shipments', { items: shipmentPayload });
    const s = await created(`Shipment for Order #${order.order_id}`, r);
    if (s) shipments.push(s);
    await delay(120);
  }

  // ── Step 5: Update shipment statuses ──────────────────────────────────
  console.log('\n🔄 Updating shipment statuses...');
  const statusProgression = ['shipped', 'delivered'];

  for (let i = 0; i < shipments.length; i++) {
    const ship = shipments[i];
    let targetStatus;
    if (i < 5)       targetStatus = 'delivered'; // first 5 → delivered
    else if (i < 10) targetStatus = 'shipped';   // next 5 → shipped
    else             targetStatus = 'pending';   // rest → pending

    if (targetStatus === 'pending') continue; // already pending by default

    // pending → shipped
    await put(`/shipments/${ship.shipment_id}/status`, { status: 'shipped' });
    console.log(`  ✅ Shipment #${ship.shipment_id} → shipped`);
    await delay(100);

    if (targetStatus === 'delivered') {
      await put(`/shipments/${ship.shipment_id}/status`, { status: 'delivered' });
      console.log(`  ✅ Shipment #${ship.shipment_id} → delivered`);
      await delay(100);
    }
  }

  // ── Done ───────────────────────────────────────────────────────────────
  console.log('\n═══════════════════════════════════════════');
  console.log('🎉 Seeding complete! Summary:');
  console.log(`  👤 Customers  : ${customers.length}`);
  console.log(`  🏢 Vendors    : ${vendors.length}`);
  console.log(`  📦 Products   : ${products.length}`);
  console.log(`  🏬 Warehouses : ${warehouses.length}`);
  console.log(`  🧾 Orders     : ${orders.length}`);
  console.log(`  🚚 Shipments  : ${shipments.length}`);
  console.log('═══════════════════════════════════════════\n');
  console.log('✨ Open http://localhost:5173 — the dashboard should be fully populated.\n');
}

seed().catch((err) => {
  console.error('❌ Seeder crashed:', err);
  process.exit(1);
});
