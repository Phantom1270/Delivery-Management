import http from 'http';
import app from './app.js';
import { logger } from './services/loggerService.js';
import { initSocket } from './services/socketService.js';
import { query } from './config/db.js';
import bcrypt from 'bcryptjs';
import dotenv from 'dotenv';

dotenv.config();

const PORT = process.env.PORT || 5000;
const server = http.createServer(app);

// Initialize socket
initSocket(server);

const seedAdminUser = async () => {
  try {
    const result = await query('SELECT COUNT(*) FROM admins');
    const count = parseInt(result.rows[0].count, 10);
    
    if (count === 0) {
      const email = 'admin@example.com';
      const password = 'admin123';
      const salt = await bcrypt.genSalt(10);
      const hashedPassword = await bcrypt.hash(password, salt);
      const role = 'admin';
      
      await query(
        `INSERT INTO admins (name, email, password, role) VALUES ($1, $2, $3, $4)`,
        ['Super Admin', email, hashedPassword, role]
      );
      
      logger.info('Default admin seeded: admin@example.com / admin123');
    }
  } catch (err) {
    logger.error('Error seeding admin user. Ensure DB schema exists.', err);
  }
};

server.listen(PORT, async () => {
  logger.info(`Server running on port ${PORT}`);
  await seedAdminUser();
});
