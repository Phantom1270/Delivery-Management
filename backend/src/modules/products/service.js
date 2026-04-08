import { query } from '../../config/db.js';

export const getAllProducts = async () => {
  const result = await query('SELECT * FROM products ORDER BY created_at DESC');
  return result.rows;
};

export const getProductById = async (product_id) => {
  const result = await query('SELECT * FROM products WHERE product_id = $1', [product_id]);
  return result.rows[0];
};

export const createProduct = async (name, price, vendor_id) => {
  const result = await query(
    'INSERT INTO products (name, price, vendor_id) VALUES ($1, $2, $3) RETURNING *',
    [name, price, vendor_id]
  );
  return result.rows[0];
};
