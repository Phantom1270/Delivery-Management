/**
 * reset_and_reseed.js
 * Clears orders + shipments (cascading), then re-populates with fresh demo data
 * using the live API so all business logic, socket events, and tracking fire correctly.
 */
import pg from 'pg';
import http from 'node:http';
import dotenv from 'dotenv';
dotenv.config();

// ── DB client for direct truncate (bypasses API auth for cleanup) ────────────
const pool = new pg.Pool({ connectionString: process.env.DATABASE_URL, ssl: { rejectUnauthorized: false } });

// ── Tiny HTTP client ─────────────────────────────────────────────────────────
let token = '';
const request = (method, path, body) =>
  new Promise((resolve, reject) => {
    const data = body ? JSON.stringify(body) : null;
    const options = {
      hostname: 'localhost', port: 5000,
      path: '/api' + path, method,
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...(data ? { 'Content-Length': Buffer.byteLength(data) } : {}),
      },
    };
    const req = http.request(options, (res) => {
      let raw = '';
      res.on('data', c => raw += c);
      res.on('end', () => { try { resolve(JSON.parse(raw)); } catch { resolve({ raw }); } });
    });
    req.on('error', reject);
    if (data) req.write(data);
    req.end();
  });

const get   = p     => request('GET',   p, null);
const post  = (p,b) => request('POST',  p, b);
const patch = (p,b) => request('PATCH', p, b);
const delay = ms    => new Promise(r => setTimeout(r, ms));
const rand  = (a,b) => Math.floor(Math.random() * (b - a + 1)) + a;
const pick  = arr   => arr[Math.floor(Math.random() * arr.length)];

// ─────────────────────────────────────────────────────────────────────────────
async function main() {
  console.log('\n🧹 STEP 1 — Clearing existing orders & shipments...\n');

  // Delete in FK-safe order
  await pool.query('DELETE FROM shipment_items');
  console.log('  ✅ shipment_items cleared');
  await pool.query('DELETE FROM shipments');
  console.log('  ✅ shipments cleared');
  await pool.query('DELETE FROM order_items');
  console.log('  ✅ order_items cleared');
  await pool.query('DELETE FROM orders');
  console.log('  ✅ orders cleared');

  // Reset sequences so IDs restart from 1
  await pool.query(`ALTER SEQUENCE IF EXISTS shipments_shipment_id_seq  RESTART WITH 1`);
  await pool.query(`ALTER SEQUENCE IF EXISTS shipment_items_shipment_item_id_seq RESTART WITH 1`);
  await pool.query(`ALTER SEQUENCE IF EXISTS orders_order_id_seq        RESTART WITH 1`);
  await pool.query(`ALTER SEQUENCE IF EXISTS order_items_order_item_id_seq RESTART WITH 1`);
  console.log('  ✅ ID sequences reset to 1\n');

  // ── Auth ──────────────────────────────────────────────────────────────────
  console.log('🔐 Authenticating...');
  const auth = await post('/auth/login', { email: 'admin@example.com', password: 'admin123' });
  if (!auth?.success) { console.error('❌ Login failed — is backend running?'); process.exit(1); }
  token = auth.data.token;
  console.log('  ✅ Logged in\n');

  // ── Fetch existing base data ─────────────────────────────────────────────
  const [custRes, prodRes] = await Promise.all([get('/customers'), get('/products')]);
  const customers = custRes.data;
  const products  = prodRes.data;

  if (!customers.length) { console.error('❌ No customers found — run seed.js first'); process.exit(1); }
  if (!products.length)  { console.error('❌ No products found — run seed.js first');  process.exit(1); }

  console.log(`📊 Using ${customers.length} customers and ${products.length} products\n`);

  // ── STEP 2: Create Orders ─────────────────────────────────────────────────
  console.log('🧾 Creating 20 fresh orders...');

  const addresses = [
    { street: '12 MG Road',       city: 'Chennai',    pincode: '600001' },
    { street: '45 Brigade Road',  city: 'Bengaluru',  pincode: '560001' },
    { street: '8 Park Street',    city: 'Kolkata',    pincode: '700016' },
    { street: '22 Linking Road',  city: 'Mumbai',     pincode: '400050' },
    { street: '71 Connaught Pl',  city: 'New Delhi',  pincode: '110001' },
    { street: '3 Anna Salai',     city: 'Chennai',    pincode: '600002' },
    { street: '90 FC Road',       city: 'Pune',       pincode: '411004' },
    { street: '15 GN Chetty Rd',  city: 'Hyderabad',  pincode: '500001' },
  ];

  const orders = [];
  for (let i = 0; i < 20; i++) {
    const customer = pick(customers);
    const numItems = rand(2, 4);
    const shuffled = [...products].sort(() => Math.random() - 0.5).slice(0, numItems);
    const items = shuffled.map(p => ({ product_id: p.product_id, quantity: rand(2, 6) }));
    const address = pick(addresses);

    const res = await post('/orders', { customer_id: customer.customer_id, items, address });
    if (res?.success) {
      orders.push(res.data);
      console.log(`  ✅ Order #${res.data.order_id} — ${customer.name} (${items.length} items, ${address.city})`);
    } else {
      console.warn(`  ⚠️  Order failed: ${res?.error}`);
    }
    await delay(100);
  }

  console.log(`\n📦 ${orders.length} orders created\n`);

  // ── STEP 3: Create Shipments for first 14 orders ──────────────────────────
  console.log('🚚 Creating shipments...');

  // Fetch full order items for each order we want to ship
  const shipments = [];
  const ordersToShip = orders.slice(0, 14);

  for (const order of ordersToShip) {
    const itemsRes = await get(`/orders/${order.order_id}/items`);
    if (!itemsRes?.success) { console.warn(`  ⚠️  Could not fetch items for order #${order.order_id}`); continue; }

    const orderItems = itemsRes.data.filter(it => parseInt(it.remaining_quantity) > 0);
    if (!orderItems.length) continue;

    // Randomly do a PARTIAL or FULL shipment
    const partial = Math.random() < 0.4; // 40% chance of partial
    const itemsToShip = partial
      ? orderItems.slice(0, rand(1, Math.max(1, orderItems.length - 1)))
      : orderItems;

    const shipItems = itemsToShip.map(it => {
      const remaining = parseInt(it.remaining_quantity);
      const qtyToShip = partial ? rand(1, remaining) : remaining;
      return {
        order_id:        order.order_id,
        product_id:      it.product_id,
        quantity_to_ship: qtyToShip,
      };
    });

    const res = await post('/shipments', { items: shipItems });
    if (res?.success) {
      shipments.push(res.data);
      console.log(
        `  ✅ Shipment #${res.data.shipment_id} → Order #${order.order_id}` +
        (partial ? ' [PARTIAL]' : ' [FULL]')
      );
    } else {
      console.warn(`  ⚠️  Shipment failed for order #${order.order_id}: ${res?.error}`);
    }
    await delay(120);
  }

  console.log(`\n🚚 ${shipments.length} shipments created\n`);

  // ── STEP 4: Progress shipment statuses ────────────────────────────────────
  console.log('🔄 Updating shipment statuses...');

  const statusFlow = ['dispatched', 'in_transit', 'delivered'];

  for (let i = 0; i < shipments.length; i++) {
    const ship = shipments[i];
    let targetStatus;
    if (i < 4)       targetStatus = 'delivered';  // 4 completely delivered
    else if (i < 8)  targetStatus = 'in_transit'; // 4 in transit
    else if (i < 11) targetStatus = 'dispatched'; // 3 dispatched
    else             targetStatus = 'pending';    // rest stay pending

    if (targetStatus === 'pending') continue;

    const stepsNeeded = statusFlow.slice(0, statusFlow.indexOf(targetStatus) + 1);
    for (const step of stepsNeeded) {
      const res = await patch(`/shipments/${ship.shipment_id}/status`, { status: step });
      if (res?.success) {
        console.log(`  ✅ Shipment #${ship.shipment_id} → ${step}`);
      } else {
        console.warn(`  ⚠️  ${res?.error}`);
        break;
      }
      await delay(100);
    }
  }

  // ── Final Summary ──────────────────────────────────────────────────────────
  console.log('\n═══════════════════════════════════════════════');
  console.log('🎉 Reset & Reseed complete!');
  console.log(`  🧾 Orders created    : ${orders.length}`);
  console.log(`  🚚 Shipments created : ${shipments.length}`);
  console.log('  📊 Status distribution:');
  console.log('     • 4 shipments → delivered  (orders may be completed)');
  console.log('     • 4 shipments → in_transit');
  console.log('     • 3 shipments → dispatched');
  console.log('     • rest        → pending');
  console.log('═══════════════════════════════════════════════\n');
  console.log('✨ Open http://localhost:5173 to see fresh data\n');

  await pool.end();
}

main().catch(err => {
  console.error('❌ Script crashed:', err);
  pool.end();
  process.exit(1);
});
