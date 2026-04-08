/**
 * Migration runner — runs against your existing PostgreSQL database.
 * Adds columns needed for proper shipment tracking without breaking existing data.
 */
import pg from 'pg';
import dotenv from 'dotenv';
dotenv.config();

const pool = new pg.Pool({ connectionString: process.env.DATABASE_URL, ssl: { rejectUnauthorized: false } });

const migrations = [
  // Address columns on orders
  `ALTER TABLE orders ADD COLUMN IF NOT EXISTS street  TEXT`,
  `ALTER TABLE orders ADD COLUMN IF NOT EXISTS city    TEXT`,
  `ALTER TABLE orders ADD COLUMN IF NOT EXISTS pincode TEXT`,

  // Shipment tracking columns on order_items
  `ALTER TABLE order_items ADD COLUMN IF NOT EXISTS shipped_quantity   INTEGER NOT NULL DEFAULT 0`,
  `ALTER TABLE order_items ADD COLUMN IF NOT EXISTS delivered_quantity INTEGER NOT NULL DEFAULT 0`,
];

console.log('🚀 Running migrations...\n');

for (const sql of migrations) {
  try {
    await pool.query(sql);
    // Show just the meaningful part of the SQL
    const label = sql.replace(/\s+/g, ' ').trim().substring(0, 80);
    console.log(`  ✅ ${label}`);
  } catch (err) {
    console.error(`  ❌ Migration failed: ${err.message}`);
    console.error(`     SQL: ${sql}`);
    process.exit(1);
  }
}

console.log('\n✅ All migrations applied successfully.\n');
await pool.end();
