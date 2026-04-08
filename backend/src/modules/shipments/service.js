import { query, getClient } from '../../config/db.js';
import { emitEvent } from '../../services/socketService.js';
import { logger } from '../../services/loggerService.js';
import { recalcOrderStatusAfterShipment, SHIPMENT_STATUSES } from '../orders/service.js';

// ── GET all shipments with enriched join ────────────────────────────────────
export const getAllShipments = async () => {
  const result = await query(
    `SELECT
       s.shipment_id,
       s.shipment_date,
       s.status,
       s.created_at,
       COALESCE(
         json_agg(
           json_build_object(
             'shipment_item_id', si.shipment_item_id,
             'order_id',         si.order_id,
             'product_id',       si.product_id,
             'product_name',     p.name,
             'shipped_quantity', si.shipped_quantity
           )
         ) FILTER (WHERE si.shipment_item_id IS NOT NULL),
         '[]'
       ) AS items
     FROM shipments s
     LEFT JOIN shipment_items si ON s.shipment_id = si.shipment_id
     LEFT JOIN products p        ON si.product_id  = p.product_id
     GROUP BY s.shipment_id, s.shipment_date, s.status, s.created_at
     ORDER BY s.created_at DESC`
  );
  return result.rows;
};

// ── Create shipment ─────────────────────────────────────────────────────────
// items = [{ order_id, product_id, quantity_to_ship }]
export const createShipment = async (items) => {
  if (!items || items.length === 0) throw new Error('Shipment must have at least one item');

  const client = await getClient();
  try {
    await client.query('BEGIN');

    // Validate each item against remaining quantity
    for (const item of items) {
      const { order_id, product_id, quantity_to_ship } = item;

      const oiRes = await client.query(
        `SELECT order_item_id, quantity, shipped_quantity
         FROM order_items
         WHERE order_id = $1 AND product_id = $2`,
        [order_id, product_id]
      );

      if (oiRes.rows.length === 0) {
        throw new Error(`Product ${product_id} is not in order ${order_id}`);
      }

      const oi = oiRes.rows[0];
      const remaining = parseInt(oi.quantity) - parseInt(oi.shipped_quantity);

      if (quantity_to_ship > remaining) {
        throw new Error(
          `Cannot ship ${quantity_to_ship} of product ${product_id} — only ${remaining} remaining`
        );
      }
      if (remaining <= 0) {
        throw new Error(`Product ${product_id} in order ${order_id} is already fully shipped`);
      }
    }

    // Create shipment record (pending)
    const shipRes = await client.query(
      `INSERT INTO shipments (shipment_date, status) VALUES (NOW(), 'pending') RETURNING *`
    );
    const shipment = shipRes.rows[0];
    const shipmentItems = [];
    const affectedOrderIds = new Set();

    for (const item of items) {
      const { order_id, product_id, quantity_to_ship } = item;

      // Create shipment_item record
      const siRes = await client.query(
        `INSERT INTO shipment_items (shipment_id, order_id, product_id, shipped_quantity)
         VALUES ($1, $2, $3, $4) RETURNING *`,
        [shipment.shipment_id, order_id, product_id, quantity_to_ship]
      );
      shipmentItems.push(siRes.rows[0]);

      // Update shipped_quantity on order_items
      await client.query(
        `UPDATE order_items
         SET shipped_quantity = shipped_quantity + $1
         WHERE order_id = $2 AND product_id = $3`,
        [quantity_to_ship, order_id, product_id]
      );

      affectedOrderIds.add(order_id);
    }

    // Recalculate order status for each affected order
    for (const order_id of affectedOrderIds) {
      await recalcOrderStatusAfterShipment(client, order_id);
    }

    await client.query('COMMIT');

    shipment.items = shipmentItems;
    emitEvent('shipment_created', shipment);

    logger.info(`Shipment #${shipment.shipment_id} created`, { items: items.length });
    return shipment;
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
};

// ── Update shipment status ──────────────────────────────────────────────────
// Valid transitions: pending → dispatched → in_transit → delivered
export const updateShipmentStatus = async (shipment_id, status) => {
  if (!SHIPMENT_STATUSES.includes(status)) {
    throw new Error(`Invalid status. Allowed: ${SHIPMENT_STATUSES.join(', ')}`);
  }

  const client = await getClient();
  try {
    await client.query('BEGIN');

    // Fetch current shipment
    const current = await client.query(
      `SELECT * FROM shipments WHERE shipment_id = $1`, [shipment_id]
    );
    if (current.rows.length === 0) throw new Error('Shipment not found');

    if (current.rows[0].status === 'delivered') {
      throw new Error('Shipment is already delivered — cannot update status again');
    }

    // Update status
    const updated = await client.query(
      `UPDATE shipments SET status = $1 WHERE shipment_id = $2 RETURNING *`,
      [status, shipment_id]
    );
    const shipment = updated.rows[0];

    // If delivered → update delivered_quantity on order_items + recalc order status
    if (status === 'delivered') {
      const siRes = await client.query(
        `SELECT order_id, product_id, shipped_quantity
         FROM shipment_items WHERE shipment_id = $1`,
        [shipment_id]
      );

      const affectedOrderIds = new Set();

      for (const si of siRes.rows) {
        await client.query(
          `UPDATE order_items
           SET delivered_quantity = delivered_quantity + $1
           WHERE order_id = $2 AND product_id = $3`,
          [si.shipped_quantity, si.order_id, si.product_id]
        );
        affectedOrderIds.add(si.order_id);
      }

      for (const order_id of affectedOrderIds) {
        await recalcOrderStatusAfterShipment(client, order_id);
      }
    }

    await client.query('COMMIT');

    logger.info(`Shipment #${shipment_id} status → ${status}`);
    emitEvent('shipment_updated', shipment);

    return shipment;
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
};
