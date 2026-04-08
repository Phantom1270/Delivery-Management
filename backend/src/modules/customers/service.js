import { query } from '../../config/db.js';

export const getAllCustomers = async () => {
  const result = await query('SELECT * FROM customers ORDER BY created_at DESC');
  return result.rows;
};

export const getCustomerById = async (customer_id) => {
  const result = await query('SELECT * FROM customers WHERE customer_id = $1', [customer_id]);
  return result.rows[0];
};

export const createCustomer = async (name) => {
  const result = await query(
    'INSERT INTO customers (name) VALUES ($1) RETURNING *',
    [name]
  );
  return result.rows[0];
};

export const updateCustomer = async (customer_id, name) => {
  const result = await query(
    'UPDATE customers SET name = $1 WHERE customer_id = $2 RETURNING *',
    [name, customer_id]
  );
  return result.rows[0];
};

export const deleteCustomer = async (customer_id) => {
  await query('DELETE FROM customers WHERE customer_id = $1', [customer_id]);
};
