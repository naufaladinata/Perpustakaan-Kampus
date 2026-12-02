const pool = require('../config/db');

class UserDAO {
  async cariByUsername(username) {
    const [rows] = await pool.execute(
      'SELECT id, username, password_hash, role, nama_lengkap, nomor_induk FROM users WHERE username=?', [username]);
    return rows[0] || null;
  }
  async buatAdminJikaBelumAda(username, passwordHash) {
    await pool.execute(
      "INSERT IGNORE INTO users (username, password_hash, role, nama_lengkap) VALUES (?, ?, 'admin', 'Pustakawan')",
      [username, passwordHash]);
  }
  async buatPeminjam(username, passwordHash, namaLengkap, nomorInduk) {
    const [res] = await pool.execute(
      "INSERT INTO users (username, password_hash, role, nama_lengkap, nomor_induk) VALUES (?, ?, 'peminjam', ?, ?)",
      [username, passwordHash, namaLengkap, nomorInduk]);
    return res.insertId;
  }
}
module.exports = UserDAO;
