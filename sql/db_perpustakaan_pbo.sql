-- Skema + data awal. (Opsional: server juga membuat semuanya otomatis saat npm start.)
CREATE DATABASE IF NOT EXISTS db_perpustakaan CHARACTER SET utf8mb4;
USE db_perpustakaan;

CREATE TABLE IF NOT EXISTS users (
  id            INT AUTO_INCREMENT PRIMARY KEY,
  username      VARCHAR(50)  NOT NULL UNIQUE,
  password_hash VARCHAR(255) NOT NULL,
  role          VARCHAR(10)  NOT NULL DEFAULT 'peminjam',
  nama_lengkap  VARCHAR(80)  NULL,
  nomor_induk   VARCHAR(20)  NULL
) DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS koleksi (
  kode_koleksi  VARCHAR(15)  PRIMARY KEY,
  judul         VARCHAR(150) NOT NULL,
  penulis       VARCHAR(100) NOT NULL,
  jenis         VARCHAR(20)  NOT NULL,
  tahun_terbit  INT          NOT NULL,
  info_tambahan VARCHAR(100) NOT NULL DEFAULT '',
  stok          INT          NOT NULL DEFAULT 0
) DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS peminjaman (
  kode_pinjam         VARCHAR(15)  PRIMARY KEY,
  id_user             INT          NOT NULL,
  nama_peminjam       VARCHAR(80)  NOT NULL,
  kode_koleksi        VARCHAR(15)  NOT NULL,
  judul_koleksi       VARCHAR(150) NOT NULL,
  jenis_koleksi       VARCHAR(20)  NOT NULL,
  tanggal_pinjam      DATE         NOT NULL,
  tanggal_jatuh_tempo DATE         NOT NULL,
  tanggal_kembali     DATE         NULL,
  status              VARCHAR(20)  NOT NULL DEFAULT 'Dipinjam',
  denda               DECIMAL(12,2) NOT NULL DEFAULT 0,
  status_denda        VARCHAR(20)  NOT NULL DEFAULT 'Tidak Ada',
  dibuat_pada         TIMESTAMP    NULL DEFAULT CURRENT_TIMESTAMP
) DEFAULT CHARSET=utf8mb4;

INSERT IGNORE INTO koleksi VALUES
('BK-001','Pemrograman Berorientasi Objek dengan Java','Budi Santoso','Buku',2020,'ISBN 978-602-1000-01-1',5),
('BK-002','Basis Data dan SQL untuk Pemula','Dewi Lestari Putri','Buku',2019,'ISBN 978-602-1000-02-8',4),
('JR-001','Jurnal Teknik Komputer Indonesia','Tim Redaksi','Jurnal',2023,'Vol. 10 No. 2',3),
('JR-002','Jurnal Sistem Informasi dan Aplikasi Web','Tim Redaksi','Jurnal',2022,'Vol. 8 No. 1',3),
('SK-001','Rancang Bangun Aplikasi Penjualan Tiket Berbasis Web','Rizky Pratama','Skripsi',2024,'Teknik Komputer',2),
('SK-002','Sistem Pakar Diagnosa Penyakit Tanaman Padi','Anisa Rahmawati','Skripsi',2023,'Teknik Informatika',2);

-- Akun admin dibuat otomatis oleh server (src/server.js) dari ADMIN_USERNAME / ADMIN_PASSWORD di .env.
