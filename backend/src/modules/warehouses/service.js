import { query } from '../../config/db.js';

export const getAllWarehouses = async () => {
  const result = await query('SELECT * FROM warehouses ORDER BY created_at DESC');
  return result.rows;
};

export const createWarehouse = async (location) => {
  const result = await query(
    'INSERT INTO warehouses (location) VALUES ($1) RETURNING *',
    [location]
  );
  return result.rows[0];
};
