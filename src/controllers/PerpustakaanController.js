const KoleksiDAO = require('../dao/KoleksiDAO');
const PeminjamanDAO = require('../dao/PeminjamanDAO');
const Peminjaman = require('../models/Peminjaman');
const T = require('../models/tanggal');
const { buatKoleksi } = require('../models/KoleksiFactory');
const { MAKS_PINJAM_AKTIF } = require('../config/aturan');
const {
  ValidasiInputException, DataTidakDitemukanException, DuplikatDataException
} = require('../models/ValidasiInputException');

// Angka dari input: kosong / bukan angka -> NaN (nanti ditolak oleh setter model)
const angka = (v) => (v === null || v === undefined || String(v).trim() === '' ? NaN : Number(v));

class PerpustakaanController {
  constructor() {
    this.koleksiDAO = new KoleksiDAO();
    this.peminjamanDAO = new PeminjamanDAO();
  }

  // ======================= KOLEKSI (ADMIN) =======================
  bangunKoleksi(kode, d) {
    return buatKoleksi(d.jenis, kode, d.judul, d.penulis, angka(d.tahunTerbit), d.infoTambahan, angka(d.stok));
  }

  async tambahKoleksi(d) {
    const k = this.bangunKoleksi(d.kodeKoleksi, d);
    if (await this.koleksiDAO.cariByKode(k.kodeKoleksi)) {
      throw new DuplikatDataException(`Kode koleksi '${k.kodeKoleksi}' sudah digunakan!`);
    }
    await this.koleksiDAO.tambah(k);
    return k;
  }

  async ubahKoleksi(kode, d) {
    const lama = await this.koleksiDAO.cariByKode(kode);
    if (!lama) throw new DataTidakDitemukanException(`Koleksi dengan kode '${kode}' tidak ditemukan!`);
    const baru = this.bangunKoleksi(kode, d);
    if (baru.getJenis() !== lama.getJenis() && (await this.peminjamanDAO.hitungSemuaByKoleksi(kode)) > 0) {
      throw new ValidasiInputException('Jenis koleksi tidak dapat diubah karena koleksi ini sudah pernah dipinjam.', 409);
    }
    await this.koleksiDAO.ubah(baru);
    return baru;
  }

  async hapusKoleksi(kode) {
    const k = await this.koleksiDAO.cariByKode(kode);
    if (!k) throw new DataTidakDitemukanException(`Koleksi dengan kode '${kode}' tidak ditemukan!`);
    const aktif = await this.peminjamanDAO.hitungAktifByKoleksi(kode);
    if (aktif > 0) {
      throw new ValidasiInputException(
        `Koleksi '${k.judul}' tidak dapat dihapus karena masih dipinjam pada ${aktif} peminjaman aktif.`, 409);
    }
    await this.koleksiDAO.hapus(kode);
  }

  async getDaftarKoleksi() { return this.koleksiDAO.ambilSemua(); } // List<Koleksi>

  // Map<kodeKoleksi, Koleksi> khusus koleksi yang stoknya > 0 (lookup cepat saat meminjam)
  async getMapKoleksiTersedia() {
    const map = new Map();
    for (const k of await this.koleksiDAO.ambilSemua()) if (k.stok > 0) map.set(k.kodeKoleksi, k);
    return map;
  }

  // ======================= PEMINJAMAN (ADMIN) =======================
  async getDaftarPeminjaman() { return (await this.peminjamanDAO.ambilSemua()).map((p) => p.toJSON()); }

  async ambilPeminjaman(kode) {
    const p = await this.peminjamanDAO.cariByKode(kode);
    if (!p) throw new DataTidakDitemukanException(`Peminjaman '${kode}' tidak ditemukan!`);
    return p;
  }

  parsePotongan(v) {
    if (v === null || v === undefined || String(v).trim() === '') return 0;
    const n = angka(v);
    if (Number.isNaN(n)) throw new ValidasiInputException('Potongan denda harus berupa angka yang valid!');
    return n; // nilai negatif ditolak oleh model
  }

  async hitungDendaPratinjau(kode, d) {
    const p = await this.ambilPeminjaman(kode);
    if (p.status === 'Dikembalikan') throw new ValidasiInputException('Peminjaman ini sudah dikembalikan!');
    const tgl = d.tanggalKembali ? String(d.tanggalKembali) : T.hariIni();
    const potongan = this.parsePotongan(d.potongan);
    const dendaNormal = p.hitungDenda(tgl);
    const dendaAkhir = p.hitungDenda(tgl, potongan);
    return { tanggalKembali: tgl, tanggalJatuhTempo: p.tanggalJatuhTempo, hariTerlambat: p.hariTerlambat(tgl),
      dendaNormal, potongan, dendaAkhir };
  }

  async kembalikan(kode, d) {
    const p = await this.ambilPeminjaman(kode);
    const tgl = d.tanggalKembali ? String(d.tanggalKembali) : T.hariIni();
    p.kembalikan(tgl, this.parsePotongan(d.potongan));
    await this.peminjamanDAO.simpanPengembalian(p);
    return p.toJSON();
  }

  async tandaiLunas(kode) {
    const p = await this.ambilPeminjaman(kode);
    p.tandaiLunas();
    await this.peminjamanDAO.simpanLunas(p);
    return p.toJSON();
  }

  async hapusPeminjaman(kode) {
    const p = await this.ambilPeminjaman(kode);
    if (p.status !== 'Dikembalikan') {
      throw new ValidasiInputException('Peminjaman yang masih dipinjam tidak dapat dihapus!', 409);
    }
    await this.peminjamanDAO.hapus(kode);
  }

  // ======================= PEMINJAM =======================
  async getKatalog() { return (await this.koleksiDAO.ambilSemua()).map((k) => k.toJSON()); }
  async getKoleksiTersedia() { return [...(await this.getMapKoleksiTersedia()).values()].map((k) => k.toJSON()); }

  async ambilKoleksiUntukPinjam(kode) {
    const k = await this.koleksiDAO.cariByKode(String(kode || '').trim());
    if (!k) throw new DataTidakDitemukanException('Koleksi tidak ditemukan!');
    if (k.stok <= 0) throw new ValidasiInputException('Stok koleksi habis!');
    return k;
  }

  // Tanggal, lama pinjam, dsb. SELALU ditentukan server
  async pratinjauPinjam(d) {
    const k = await this.ambilKoleksiUntukPinjam(d.kodeKoleksi);
    const tglPinjam = T.hariIni();
    return { koleksi: k.toJSON(), tanggalPinjam: tglPinjam,
      tanggalJatuhTempo: T.tambahHari(tglPinjam, k.getLamaPinjam()),
      lamaPinjam: k.getLamaPinjam(), dendaPerHari: k.getDendaPerHari() };
  }

  async buatKodePinjamUnik() {
    for (let i = 0; i < 10; i++) {
      const kode = 'PJM-' + String(Math.floor(Math.random() * 1e6)).padStart(6, '0');
      if (!(await this.peminjamanDAO.cariByKode(kode))) return kode;
    }
    throw new Error('Gagal membuat kode peminjaman, silakan coba lagi.');
  }

  async pinjam(user, d) {
    // Aturan dicek berurutan; nama, kode, tanggal & jenis TIDAK diambil dari input browser
    if (await this.peminjamanDAO.hitungDendaBelumLunas(user.id) > 0) {
      throw new ValidasiInputException('Anda masih memiliki denda yang belum lunas!', 409);
    }
    if (await this.peminjamanDAO.hitungAktifByUser(user.id) >= MAKS_PINJAM_AKTIF) {
      throw new ValidasiInputException(`Batas peminjaman aktif maksimal ${MAKS_PINJAM_AKTIF} koleksi!`, 409);
    }
    const k = await this.ambilKoleksiUntukPinjam(d.kodeKoleksi);
    if (await this.peminjamanDAO.hitungAktifUserKoleksi(user.id, k.kodeKoleksi) > 0) {
      throw new ValidasiInputException('Anda masih meminjam koleksi ini!', 409);
    }
    const p = Peminjaman.buatBaru({
      kodePinjam: await this.buatKodePinjamUnik(), idUser: user.id, namaPeminjam: user.nama,
      koleksi: k, tanggalPinjam: T.hariIni()
    });
    await this.peminjamanDAO.pinjamAtomik(p); // stok -1 + simpan dalam satu transaksi
    return p.toJSON();
  }

  async getRiwayat(idUser) { return (await this.peminjamanDAO.ambilByUser(idUser)).map((p) => p.toJSON()); }
}
module.exports = PerpustakaanController;
