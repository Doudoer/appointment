#!/usr/bin/env node
import db from '../db/db.js';

const table = 'dispatch_items';
const column = 'delivered_qty';

const run = async () => {
  const conn = await db.getConnection();
  try {
    // Check if column exists
    const [rows] = await conn.query("SHOW COLUMNS FROM `" + table + "` LIKE ?", [column]);
    if (rows.length > 0) {
      console.log(`${column} already exists on ${table}.`);
      return process.exit(0);
    }

    console.log(`Adding column ${column} to ${table} ...`);
    await conn.query(`ALTER TABLE \`${table}\` ADD COLUMN \`${column}\` INT NOT NULL DEFAULT 0`);
    console.log('Column added successfully.');
  } catch (err) {
    console.error('Migration failed:', err.message || err);
    process.exit(1);
  } finally {
    conn.release();
  }
};

run();
