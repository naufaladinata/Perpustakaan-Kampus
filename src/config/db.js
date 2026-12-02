require('dotenv').config();
const mysql = require('mysql2/promise');

// Connection pool + prepared statement (execute) -> aman dari SQL injection
const pool = mysql.createPool({
  host: process.env.DB_HOST || 'localhost',
  port: Number(process.env.DB_PORT || 3306),
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD || '',
  database: process.env.DB_NAME || 'db_perpustakaan_pbo',
  waitForConnections: true,
  connectionLimit: 10,
  decimalNumbers: true, // DECIMAL -> number
  dateStrings: true     // DATE -> 'YYYY-MM-DD' (tanpa konversi zona waktu)
});
module.exports = pool;
