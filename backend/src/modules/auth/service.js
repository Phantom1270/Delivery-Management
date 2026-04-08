import { query } from '../../config/db.js';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';

export const loginAdmin = async (email, password) => {
  const result = await query('SELECT * FROM admins WHERE email = $1', [email]);
  
  if (result.rows.length === 0) {
    throw new Error('Invalid email or password');
  }

  const admin = result.rows[0];
  const validPassword = await bcrypt.compare(password, admin.password);
  
  if (!validPassword) {
    throw new Error('Invalid email or password');
  }

  const token = jwt.sign(
    { admin_id: admin.admin_id, email: admin.email, role: admin.role },
    process.env.JWT_SECRET,
    { expiresIn: '24h' }
  );

  return { token, admin: { admin_id: admin.admin_id, name: admin.name, email: admin.email, role: admin.role } };
};
