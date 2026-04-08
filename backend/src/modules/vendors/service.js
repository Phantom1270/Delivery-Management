import { query } from '../../config/db.js';

export const getAllVendors = async () => {
  const result = await query('SELECT * FROM vendors ORDER BY created_at DESC');
  return result.rows;
};

export const createVendor = async (name) => {
  const result = await query(
    'INSERT INTO vendors (name) VALUES ($1) RETURNING *',
    [name]
  );
  return result.rows[0];
};
