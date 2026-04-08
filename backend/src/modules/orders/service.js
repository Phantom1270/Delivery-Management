import { query, getClient } from '../../config/db.js';
import { emitEvent } from '../../services/socketService.js';
import { logger } from '../../services/loggerService.js';

// ── Valid status values from DB CHECK constraints ───────────────────────────
export const ORDER_STATUSES     = ['pending', 'confirmed', 'shipped', 'delivered', 'cancelled'];
export const SHIPMENT_STATUSES  = ['pending', 'dispatched', 'in_transit', 'delivered'];

// ── Rich SELECT used by getAll + getById ────────────────────────────────────
const ORDER_SELECT = `
  SELECT
    o.order_id,
    o.customer_id,
    c.name            AS customer_name,
    o.order_date,
    o.status,
    o.street, o.city, o.pincode,
    o.created_at,
    COALESCE(
      json_agg(
        json_build_object(
          'order_item_id',    oi.order_item_id,
          'product_id',       oi.product_id,
          'product_name',     p.name,
          'price',            p.price,
          'quantity',         oi.quantity,
          'shipped_quantity',   oi.shipped_quantity,
          'delivered_quantity', oi.delivered_quantity
        )
      ) FILTER (WHERE oi.order_item_id IS NOT NULL),
      '[]'
    ) AS items
  FROM orders  o
  LEFT JOIN customers  c  ON o.customer_id = c.customer_id
  LEFT JOIN order_items oi ON o.order_id   = oi.order_id
  LEFT JOIN products   p  ON oi.product_id = p.product_id
`;

export const getAllOrders = async () => {
  const result = await query(
    `${ORDER_SELECT}
     GROUP BY o.order_id, o.customer_id, c.name, o.order_date, o.status,
              o.street, o.city, o.pincode, o.created_at
     ORDER BY o.created_at DESC`
  );
  return result.rows;
};

// Active = not fully delivered or cancelled — shown in shipment form
export const getActiveOrders = async () => {
  const result = await query(
    `${ORDER_SELECT}
     WHERE o.status NOT IN ('delivered', 'cancelled')
     GROUP BY o.order_id, o.customer_id, c.name, o.order_date, o.status,
              o.street, o.city, o.pincode, o.created_at
     ORDER BY o.created_at DESC`
  );
  return result.rows;
};

export const getOrderById = async (order_id) => {
  const result = await query(
    `${ORDER_SELECT}
     WHERE o.order_id = $1
     GROUP BY o.order_id, o.customer_id, c.name, o.order_date, o.status,
              o.street, o.city, o.pincode, o.created_at`,
    [order_id]
  );
  return result.rows[0];
};

// Items for one order, enriched with shipment tracking
export const getOrderItems = async (order_id) => {
  const result = await query(
    `SELECT
       oi.order_item_id,
       oi.order_id,
       oi.product_id,
       p.name            AS product_name,
       p.price,
       oi.quantity,
       oi.shipped_quantity,
       oi.delivered_quantity,
       (oi.quantity - oi.shipped_quantity) AS remaining_quantity
     FROM order_items oi
     JOIN products p ON oi.product_id = p.product_id
     WHERE oi.order_id = $1
     ORDER BY oi.order_item_id`,
    [order_id]
  );
  return result.rows;
};

// ── Inventory deduction helper ──────────────────────────────────────────────
const deductInventory = async (client, product_id, quantity) => {
  const stockRes = await client.query(
    `SELECT SUM(stock_quantity) AS total FROM inventory WHERE product_id = $1`,
    [product_id]
  );
  const total = parseInt(stockRes.rows[0].total || '0', 10);
  if (total < quantity) {
    throw new Error(
      `Insufficient stock for product ${product_id} (available: ${total}, requested: ${quantity})`
    );
  }

  const rows = await client.query(
    `SELECT inventory_id, stock_quantity FROM inventory
     WHERE product_id = $1 AND stock_quantity > 0
     ORDER BY stock_quantity DESC`,
    [product_id]
  );

  let remaining = quantity;
  for (const row of rows.rows) {
    if (remaining <= 0) break;
    const deduct = Math.min(row.stock_quantity, remaining);
    await client.query(
      `UPDATE inventory SET stock_quantity = stock_quantity - $1, updated_at = NOW()
       WHERE inventory_id = $2`,
      [deduct, row.inventory_id]
    );
    remaining -= deduct;
  }
};

// ── Create order ────────────────────────────────────────────────────────────
export const createOrder = async (customer_id, items, address = {}) => {
  const client = await getClient();
  try {
    await client.query('BEGIN');

    // Validate customer
    const custRes = await client.query(
      'SELECT customer_id FROM customers WHERE customer_id = $1', [customer_id]
    );
    if (custRes.rows.length === 0) throw new Error('Customer not found');

    // Validate products + check stock
    for (const item of items) {
      const prodRes = await client.query(
        'SELECT product_id FROM products WHERE product_id = $1', [item.product_id]
      );
      if (prodRes.rows.length === 0) throw new Error(`Product ${item.product_id} does not exist`);

      const stockRes = await client.query(
        `SELECT SUM(stock_quantity) AS total FROM inventory WHERE product_id = $1`,
        [item.product_id]
      );
      const total = parseInt(stockRes.rows[0].total || '0', 10);
      if (total < item.quantity) {
        throw new Error(
          `Insufficient stock for product ${item.product_id} (available: ${total}, requested: ${item.quantity})`
        );
      }
    }

    // Insert order — status: confirmed, with address columns
    const orderRes = await client.query(
      `INSERT INTO orders (customer_id, status, street, city, pincode)
       VALUES ($1, 'confirmed', $2, $3, $4) RETURNING *`,
      [customer_id, address.street || null, address.city || null, address.pincode || null]
    );
    const order = orderRes.rows[0];
    const orderItems = [];

    for (const item of items) {
      const oiRes = await client.query(
        `INSERT INTO order_items (order_id, product_id, quantity)
         VALUES ($1, $2, $3) RETURNING *`,
        [order.order_id, item.product_id, item.quantity]
      );
      orderItems.push(oiRes.rows[0]);
      await deductInventory(client, item.product_id, item.quantity);
    }

    await client.query('COMMIT');
    order.items = orderItems;

    logger.info(`Order #${order.order_id} confirmed`, { customer_id, items: items.length });
    emitEvent('order_created', order);
    emitEvent('inventory_updated', { triggered_by: `order_${order.order_id}` });

    return order;
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
};

// ── Manual status update ────────────────────────────────────────────────────
export const updateOrderStatus = async (order_id, status) => {
  if (!ORDER_STATUSES.includes(status)) {
    throw new Error(`Invalid status. Allowed: ${ORDER_STATUSES.join(', ')}`);
  }
  const result = await query(
    `UPDATE orders SET status = $1 WHERE order_id = $2 RETURNING *`,
    [status, order_id]
  );
  return result.rows[0];
};

// ── Delete order (restore stock for confirmed orders) ───────────────────────
export const deleteOrder = async (order_id) => {
  const client = await getClient();
  try {
    await client.query('BEGIN');

    const orderRes = await client.query(
      `SELECT status FROM orders WHERE order_id = $1`, [order_id]
    );
    if (orderRes.rows.length === 0) throw new Error('Order not found');

    const { status } = orderRes.rows[0];
    if (['confirmed', 'pending'].includes(status)) {
      const items = await client.query(
        `SELECT product_id, quantity FROM order_items WHERE order_id = $1`, [order_id]
      );
      for (const item of items.rows) {
        await client.query(
          `UPDATE inventory SET stock_quantity = stock_quantity + $1, updated_at = NOW()
           WHERE inventory_id = (
             SELECT inventory_id FROM inventory WHERE product_id = $2
             ORDER BY stock_quantity DESC LIMIT 1
           )`,
          [item.quantity, item.product_id]
        );
      }
      logger.info(`Stock restored for deleted order #${order_id}`);
    }

    await client.query(`DELETE FROM order_items WHERE order_id = $1`, [order_id]);
    await client.query(`DELETE FROM orders     WHERE order_id = $1`, [order_id]);
    await client.query('COMMIT');
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
};

// ── Recalculate + update order status after shipping events ─────────────────
// Called internally from shipments service so it lives here alongside order logic.
export const recalcOrderStatusAfterShipment = async (client, order_id) => {
  const res = await client.query(
    `SELECT quantity, shipped_quantity, delivered_quantity
     FROM order_items WHERE order_id = $1`,
    [order_id]
  );
  const rows = res.rows;
  if (rows.length === 0) return;

  const allShipped   = rows.every(r => parseInt(r.shipped_quantity)   >= parseInt(r.quantity));
  const allDelivered = rows.every(r => parseInt(r.delivered_quantity) >= parseInt(r.quantity));

  let newStatus;
  if (allDelivered)    newStatus = 'delivered';
  else if (allShipped) newStatus = 'shipped';
  else                 newStatus = 'confirmed'; // partial / processing

  await client.query(
    `UPDATE orders SET status = $1 WHERE order_id = $2`, [newStatus, order_id]
  );
  logger.info(`Order #${order_id} status → ${newStatus}`);
  return newStatus;
};
