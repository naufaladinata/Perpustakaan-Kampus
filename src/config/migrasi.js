// Migrasi otomatis: membuat database/tabel yang belum ada dan menambah kolom yang kurang.
// Aman dijalankan berulang kali, sehingga database lama TIDAK perlu di-import ulang.
const mysql = require('mysql2/promise');
const pool = require('./db');

const NAMA_DB = process.env.DB_NAME || 'db_perpustakaan_pbo';

const TABEL = {
  users: `CREATE TABLE users (
    id INT AUTO_INCREMENT PRIMARY KEY,
    username VARCHAR(50) NOT NULL UNIQUE,
    password_hash VARCHAR(255) NOT NULL,
    role VARCHAR(10) NOT NULL DEFAULT 'peminjam',
    nama_lengkap VARCHAR(80) NULL,
    nomor_induk VARCHAR(20) NULL
  ) DEFAULT CHARSET=utf8mb4`,
  koleksi: `CREATE TABLE koleksi (
    kode_koleksi VARCHAR(15) PRIMARY KEY,
    judul VARCHAR(150) NOT NULL,
    penulis VARCHAR(100) NOT NULL,
    jenis VARCHAR(20) NOT NULL,
    tahun_terbit INT NOT NULL,
    info_tambahan VARCHAR(100) NOT NULL DEFAULT '',
    stok INT NOT NULL DEFAULT 0
  ) DEFAULT CHARSET=utf8mb4`,
  peminjaman: `CREATE TABLE peminjaman (
    kode_pinjam VARCHAR(15) PRIMARY KEY,
    id_user INT NOT NULL,
    nama_peminjam VARCHAR(80) NOT NULL,
    kode_koleksi VARCHAR(15) NOT NULL,
    judul_koleksi VARCHAR(150) NOT NULL,
    jenis_koleksi VARCHAR(20) NOT NULL,
    tanggal_pinjam DATE NOT NULL,
    tanggal_jatuh_tempo DATE NOT NULL,
    tanggal_kembali DATE NULL,
    status VARCHAR(20) NOT NULL DEFAULT 'Dipinjam',
    denda DECIMAL(12,2) NOT NULL DEFAULT 0,
    status_denda VARCHAR(20) NOT NULL DEFAULT 'Tidak Ada',
    dibuat_pada TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP
  ) DEFAULT CHARSET=utf8mb4`
};

// [tabel, kolom, definisi] -> ditambahkan bila kolom belum ada (untuk database versi lama)
const KOLOM = [
  ['users', 'role', "VARCHAR(10) NOT NULL DEFAULT 'peminjam'"],
  ['users', 'nama_lengkap', 'VARCHAR(80) NULL'],
  ['users', 'nomor_induk', 'VARCHAR(20) NULL'],
  ['koleksi', 'info_tambahan', "VARCHAR(100) NOT NULL DEFAULT ''"],
  ['koleksi', 'stok', 'INT NOT NULL DEFAULT 0'],
  ['peminjaman', 'id_user', 'INT NOT NULL DEFAULT 0'],
  ['peminjaman', 'nama_peminjam', "VARCHAR(80) NOT NULL DEFAULT ''"],
  ['peminjaman', 'judul_koleksi', "VARCHAR(150) NOT NULL DEFAULT ''"],
  ['peminjaman', 'jenis_koleksi', "VARCHAR(20) NOT NULL DEFAULT 'Buku'"],
  ['peminjaman', 'tanggal_kembali', 'DATE NULL'],
  ['peminjaman', 'status', "VARCHAR(20) NOT NULL DEFAULT 'Dipinjam'"],
  ['peminjaman', 'denda', 'DECIMAL(12,2) NOT NULL DEFAULT 0'],
  ['peminjaman', 'status_denda', "VARCHAR(20) NOT NULL DEFAULT 'Tidak Ada'"],
  ['peminjaman', 'dibuat_pada', 'TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP']
];

const SEED_KOLEKSI = [
  ['BK-001', 'Pemrograman Berorientasi Objek dengan Java', 'Budi Santoso', 'Buku', 2020, 'ISBN 978-602-1000-01-1', 5],
  ['BK-002', 'Basis Data dan SQL untuk Pemula', 'Dewi Lestari Putri', 'Buku', 2019, 'ISBN 978-602-1000-02-8', 4],
  ['JR-001', 'Jurnal Teknik Komputer Indonesia', 'Tim Redaksi', 'Jurnal', 2023, 'Vol. 10 No. 2', 3],
  ['JR-002', 'Jurnal Sistem Informasi dan Aplikasi Web', 'Tim Redaksi', 'Jurnal', 2022, 'Vol. 8 No. 1', 3],
  ['SK-001', 'Rancang Bangun Aplikasi Penjualan Tiket Berbasis Web', 'Rizky Pratama', 'Skripsi', 2024, 'Teknik Komputer', 2],
  ['SK-002', 'Sistem Pakar Diagnosa Penyakit Tanaman Padi', 'Anisa Rahmawati', 'Skripsi', 2023, 'Teknik Informatika', 2]
];

async function tabelAda(t) {
  const [r] = await pool.execute(
    'SELECT COUNT(*) AS n FROM information_schema.TABLES WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = ?', [t]);
  return Number(r[0].n) > 0;
}
async function kolomAda(t, k) {
  const [r] = await pool.execute(
    'SELECT COUNT(*) AS n FROM information_schema.COLUMNS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = ? AND COLUMN_NAME = ?', [t, k]);
  return Number(r[0].n) > 0;
}

async function jalankanMigrasi() {
  if (!/^[A-Za-z0-9_]+$/.test(NAMA_DB)) throw new Error('DB_NAME hanya boleh huruf, angka, dan underscore.');
  // 1) Buat database bila belum ada
  const conn = await mysql.createConnection({
    host: process.env.DB_HOST || 'localhost', port: Number(process.env.DB_PORT || 3306),
    user: process.env.DB_USER || 'root', password: process.env.DB_PASSWORD || ''
  });
  try { await conn.query(`CREATE DATABASE IF NOT EXISTS \`${NAMA_DB}\` CHARACTER SET utf8mb4`); }
  finally { await conn.end(); }

  // 2) Buat tabel yang belum ada (koleksi baru diberi data awal)
  for (const [nama, ddl] of Object.entries(TABEL)) {
    if (await tabelAda(nama)) continue;
    await pool.query(ddl);
    if (nama === 'koleksi') {
      for (const row of SEED_KOLEKSI) {
        await pool.execute('INSERT IGNORE INTO koleksi VALUES (?, ?, ?, ?, ?, ?, ?)', row);
      }
    }
  }
  // 3) Tambah kolom yang kurang pada tabel versi lama
  for (const [t, k, def] of KOLOM) {
    if (!(await kolomAda(t, k))) await pool.query(`ALTER TABLE \`${t}\` ADD COLUMN \`${k}\` ${def}`);
  }
  // 4) Akun lama tanpa role dianggap peminjam, kecuali username admin
  await pool.query("UPDATE users SET role='peminjam' WHERE role IS NULL OR role=''");
}
module.exports = { jalankanMigrasi };
