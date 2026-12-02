const pool = require('../config/db');
const { buatKoleksi } = require('../models/KoleksiFactory');

// Baris DB -> objek polimorfik (Buku / Jurnal / Skripsi) lewat Factory
const keKoleksi = (r) => buatKoleksi(r.jenis, r.kode_koleksi, r.judul, r.penulis,
  Number(r.tahun_terbit), r.info_tambahan, Number(r.stok));

class KoleksiDAO {
  async tambah(k) {
    await pool.execute(
      'INSERT INTO koleksi (kode_koleksi, judul, penulis, jenis, tahun_terbit, info_tambahan, stok) VALUES (?, ?, ?, ?, ?, ?, ?)',
      [k.kodeKoleksi, k.judul, k.penulis, k.getJenis(), k.tahunTerbit, k.infoTambahan, k.stok]);
  }
  async ubah(k) {
    const [res] = await pool.execute(
      'UPDATE koleksi SET judul=?, penulis=?, jenis=?, tahun_terbit=?, info_tambahan=?, stok=? WHERE kode_koleksi=?',
      [k.judul, k.penulis, k.getJenis(), k.tahunTerbit, k.infoTambahan, k.stok, k.kodeKoleksi]);
    return res.affectedRows;
  }
  async hapus(kode) {
    const [res] = await pool.execute('DELETE FROM koleksi WHERE kode_koleksi=?', [kode]);
    return res.affectedRows;
  }
  async cariByKode(kode) {
    const [rows] = await pool.execute('SELECT * FROM koleksi WHERE kode_koleksi=?', [kode]);
    return rows.length ? keKoleksi(rows[0]) : null;
  }
  async ambilSemua() { // List<Koleksi>
    const [rows] = await pool.execute('SELECT * FROM koleksi ORDER BY kode_koleksi ASC');
    return rows.map(keKoleksi);
  }
}
module.exports = KoleksiDAO;
