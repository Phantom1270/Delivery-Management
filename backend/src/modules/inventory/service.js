import { query } from '../../config/db.js';
import { emitEvent } from '../../services/socketService.js';

export const getInventory = async (product_id, warehouse_id) => {
  let qText = 'SELECT * FROM inventory';
  const params = [];
  
  if (product_id && warehouse_id) {
    qText += ' WHERE product_id = $1 AND warehouse_id = $2';
    params.push(product_id, warehouse_id);
  } else if (product_id) {
    qText += ' WHERE product_id = $1';
    params.push(product_id);
  } else if (warehouse_id) {
    qText += ' WHERE warehouse_id = $1';
    params.push(warehouse_id);
  }
  
  const result = await query(qText, params);
  return result.rows;
};

export const updateStock = async (warehouse_id, product_id, change_quantity) => {
  // Check if mapping exists
  const existing = await query(
    'SELECT stock_quantity FROM inventory WHERE warehouse_id = $1 AND product_id = $2',
    [warehouse_id, product_id]
  );

  let updatedRow;
  
  if (existing.rows.length === 0) {
    if (change_quantity < 0) {
      throw new Error('Stock cannot be negative');
    }
    const res = await query(
      'INSERT INTO inventory (warehouse_id, product_id, stock_quantity, updated_at) VALUES ($1, $2, $3, NOW()) RETURNING *',
      [warehouse_id, product_id, change_quantity]
    );
    updatedRow = res.rows[0];
  } else {
    const currentStock = existing.rows[0].stock_quantity;
    const newStock = currentStock + change_quantity;
    
    if (newStock < 0) {
      throw new Error('Stock cannot be negative');
    }
    
    const res = await query(
      'UPDATE inventory SET stock_quantity = $1, updated_at = NOW() WHERE warehouse_id = $2 AND product_id = $3 RETURNING *',
      [newStock, warehouse_id, product_id]
    );
    updatedRow = res.rows[0];
  }

  // Socket event
  emitEvent('inventory_updated', updatedRow);

  return updatedRow;
};
