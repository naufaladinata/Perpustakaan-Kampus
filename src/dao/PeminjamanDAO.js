const pool = require('../config/db');
const Peminjaman = require('../models/Peminjaman');
const { buatKoleksi } = require('../models/KoleksiFactory');
const { ValidasiInputException } = require('../models/ValidasiInputException');
const { MAKS_PINJAM_AKTIF } = require('../config/aturan');

// Baris DB -> objek Peminjaman. Koleksi direkonstruksi dari "snapshot" (kode, judul, jenis) yang
// tersimpan di tabel peminjaman, sehingga riwayat tetap utuh walau koleksi aslinya sudah dihapus.
const kePeminjaman = (r) => new Peminjaman({
  kodePinjam: r.kode_pinjam, idUser: Number(r.id_user), namaPeminjam: r.nama_peminjam,
  koleksi: buatKoleksi(r.jenis_koleksi, r.kode_koleksi, r.judul_koleksi, '-', new Date().getFullYear(), '', 0),
  tanggalPinjam: r.tanggal_pinjam, tanggalJatuhTempo: r.tanggal_jatuh_tempo,
  tanggalKembali: r.tanggal_kembali || null, status: r.status,
  denda: Number(r.denda), statusDenda: r.status_denda
});

const hitung = async (sql, params) => Number((await pool.execute(sql, params))[0][0].n);

class PeminjamanDAO {
  async ambilSemua() {
    const [rows] = await pool.execute('SELECT * FROM peminjaman ORDER BY dibuat_pada DESC, kode_pinjam DESC');
    return rows.map(kePeminjaman);
  }
  async ambilByUser(idUser) { // hanya milik satu peminjam
    const [rows] = await pool.execute(
      'SELECT * FROM peminjaman WHERE id_user=? ORDER BY dibuat_pada DESC, kode_pinjam DESC', [idUser]);
    return rows.map(kePeminjaman);
  }
  async cariByKode(kode) {
    const [rows] = await pool.execute('SELECT * FROM peminjaman WHERE kode_pinjam=?', [kode]);
    return rows.length ? kePeminjaman(rows[0]) : null;
  }
  async hapus(kode) {
    const [res] = await pool.execute('DELETE FROM peminjaman WHERE kode_pinjam=?', [kode]);
    return res.affectedRows;
  }

  // ---- pencacah untuk aturan bisnis ----
  hitungAktifByUser(idUser) {
    return hitung("SELECT COUNT(*) AS n FROM peminjaman WHERE id_user=? AND status='Dipinjam'", [idUser]);
  }
  hitungDendaBelumLunas(idUser) {
    return hitung("SELECT COUNT(*) AS n FROM peminjaman WHERE id_user=? AND status_denda='Belum Lunas'", [idUser]);
  }
  hitungAktifUserKoleksi(idUser, kode) {
    return hitung("SELECT COUNT(*) AS n FROM peminjaman WHERE id_user=? AND kode_koleksi=? AND status='Dipinjam'", [idUser, kode]);
  }
  hitungAktifByKoleksi(kode) {
    return hitung("SELECT COUNT(*) AS n FROM peminjaman WHERE kode_koleksi=? AND status='Dipinjam'", [kode]);
  }
  hitungSemuaByKoleksi(kode) {
    return hitung('SELECT COUNT(*) AS n FROM peminjaman WHERE kode_koleksi=?', [kode]);
  }

  // ---- TRANSAKSI: pinjam. Stok dikurangi atomik (UPDATE ... WHERE stok>0) + guard anti-balapan ----
  async pinjamAtomik(p) {
    const conn = await pool.getConnection();
    try {
      await conn.beginTransaction();
      await conn.execute('SELECT id FROM users WHERE id=? FOR UPDATE', [p.idUser]); // serialisasi per peminjam
      const [a] = await conn.execute("SELECT COUNT(*) AS n FROM peminjaman WHERE id_user=? AND status='Dipinjam'", [p.idUser]);
      if (Number(a[0].n) >= MAKS_PINJAM_AKTIF) throw new ValidasiInputException(`Batas peminjaman aktif maksimal ${MAKS_PINJAM_AKTIF} koleksi!`);
      const [b] = await conn.execute(
        "SELECT COUNT(*) AS n FROM peminjaman WHERE id_user=? AND kode_koleksi=? AND status='Dipinjam'",
        [p.idUser, p.koleksi.kodeKoleksi]);
      if (Number(b[0].n) > 0) throw new ValidasiInputException('Anda masih meminjam koleksi ini!');
      const [u] = await conn.execute('UPDATE koleksi SET stok=stok-1 WHERE kode_koleksi=? AND stok>0', [p.koleksi.kodeKoleksi]);
      if (u.affectedRows === 0) throw new ValidasiInputException('Stok koleksi habis!');
      await conn.execute(
        `INSERT INTO peminjaman (kode_pinjam, id_user, nama_peminjam, kode_koleksi, judul_koleksi, jenis_koleksi,
          tanggal_pinjam, tanggal_jatuh_tempo, tanggal_kembali, status, denda, status_denda)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, NULL, 'Dipinjam', 0, 'Tidak Ada')`,
        [p.kodePinjam, p.idUser, p.namaPeminjam, p.koleksi.kodeKoleksi, p.koleksi.judul,
          p.koleksi.getJenis(), p.tanggalPinjam, p.tanggalJatuhTempo]);
      await conn.commit();
    } catch (e) { await conn.rollback(); throw e; } finally { conn.release(); }
  }

  // ---- TRANSAKSI: pengembalian (status + denda tersimpan, stok +1) ----
  async simpanPengembalian(p) {
    const conn = await pool.getConnection();
    try {
      await conn.beginTransaction();
      const [u] = await conn.execute(
        "UPDATE peminjaman SET tanggal_kembali=?, status='Dikembalikan', denda=?, status_denda=? WHERE kode_pinjam=? AND status='Dipinjam'",
        [p.tanggalKembali, p.denda, p.statusDenda, p.kodePinjam]);
      if (u.affectedRows === 0) throw new ValidasiInputException('Peminjaman ini sudah dikembalikan!');
      await conn.execute('UPDATE koleksi SET stok=stok+1 WHERE kode_koleksi=?', [p.koleksi.kodeKoleksi]);
      await conn.commit();
    } catch (e) { await conn.rollback(); throw e; } finally { conn.release(); }
  }

  async simpanLunas(p) {
    await pool.execute("UPDATE peminjaman SET status_denda=? WHERE kode_pinjam=? AND status_denda='Belum Lunas'",
      [p.statusDenda, p.kodePinjam]);
  }
}
module.exports = PeminjamanDAO;
