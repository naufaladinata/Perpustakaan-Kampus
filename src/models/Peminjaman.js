const InformasiCetak = require('./InformasiCetak');
const Koleksi = require('./Koleksi');
const T = require('./tanggal');
const { ValidasiInputException } = require('./ValidasiInputException');

// Kelas transaksi. Memegang objek Koleksi (tipe abstrak) dan memanggil koleksi.hitungDenda(...)
// -> POLIMORFISME: rumus denda ditentukan subclass (Buku/Jurnal/Skripsi) saat runtime.
class Peminjaman extends InformasiCetak {
  #kodePinjam; #idUser; #namaPeminjam; #koleksi; #tanggalPinjam; #tanggalJatuhTempo;
  #tanggalKembali; #status; #denda; #statusDenda;

  constructor({ kodePinjam, idUser, namaPeminjam, koleksi, tanggalPinjam, tanggalJatuhTempo,
    tanggalKembali = null, status = 'Dipinjam', denda = 0, statusDenda = 'Tidak Ada' }) {
    super();
    if (!(koleksi instanceof Koleksi)) throw new TypeError('koleksi harus berupa objek Koleksi');
    this.#kodePinjam = kodePinjam; this.#idUser = idUser; this.#namaPeminjam = namaPeminjam;
    this.#koleksi = koleksi; this.#tanggalPinjam = tanggalPinjam; this.#tanggalJatuhTempo = tanggalJatuhTempo;
    this.#tanggalKembali = tanggalKembali; this.#status = status; this.#denda = denda; this.#statusDenda = statusDenda;
  }

  // Peminjaman baru: jatuh tempo = tanggal pinjam + lama pinjam milik jenis koleksinya
  static buatBaru({ kodePinjam, idUser, namaPeminjam, koleksi, tanggalPinjam }) {
    return new Peminjaman({
      kodePinjam, idUser, namaPeminjam, koleksi, tanggalPinjam,
      tanggalJatuhTempo: T.tambahHari(tanggalPinjam, koleksi.getLamaPinjam())
    });
  }

  get kodePinjam() { return this.#kodePinjam; }
  get idUser() { return this.#idUser; }
  get namaPeminjam() { return this.#namaPeminjam; }
  get koleksi() { return this.#koleksi; }
  get tanggalPinjam() { return this.#tanggalPinjam; }
  get tanggalJatuhTempo() { return this.#tanggalJatuhTempo; }
  get tanggalKembali() { return this.#tanggalKembali; }
  get status() { return this.#status; }
  get denda() { return this.#denda; }
  get statusDenda() { return this.#statusDenda; }

  validasiTanggalKembali(tanggalKembali) {
    if (!T.valid(tanggalKembali) || T.selisihHari(tanggalKembali, this.#tanggalPinjam) < 0) {
      throw new ValidasiInputException('Tanggal kembali tidak valid!');
    }
  }
  hariTerlambat(tanggalKembali) { return Math.max(0, T.selisihHari(tanggalKembali, this.#tanggalJatuhTempo)); }

  // OVERLOADING (emulasi): hitungDenda(tglKembali) atau hitungDenda(tglKembali, potongan)
  hitungDenda(tanggalKembali, potonganDenda) {
    this.validasiTanggalKembali(tanggalKembali);
    const hari = this.hariTerlambat(tanggalKembali);
    return potonganDenda === undefined
      ? this.#koleksi.hitungDenda(hari)                  // polimorfik
      : this.#koleksi.hitungDenda(hari, potonganDenda);  // polimorfik + overload
  }

  kembalikan(tanggalKembali, potonganDenda = 0) {
    if (this.#status === 'Dikembalikan') throw new ValidasiInputException('Peminjaman ini sudah dikembalikan!');
    const denda = this.hitungDenda(tanggalKembali, potonganDenda);
    this.#tanggalKembali = tanggalKembali;
    this.#status = 'Dikembalikan';
    this.#denda = denda;
    this.#statusDenda = denda > 0 ? 'Belum Lunas' : 'Tidak Ada';
    return denda;
  }

  tandaiLunas() {
    if (this.#statusDenda !== 'Belum Lunas') throw new ValidasiInputException('Denda ini tidak berstatus Belum Lunas!');
    this.#statusDenda = 'Lunas';
  }

  isTerlambat(hariIni = T.hariIni()) { return this.#status === 'Dipinjam' && T.selisihHari(hariIni, this.#tanggalJatuhTempo) > 0; }
  hariTerlambatBerjalan(hariIni = T.hariIni()) {
    return this.#status === 'Dipinjam' ? Math.max(0, T.selisihHari(hariIni, this.#tanggalJatuhTempo)) : 0;
  }
  estimasiDendaBerjalan(hariIni = T.hariIni()) {
    if (this.#status !== 'Dipinjam' || T.selisihHari(hariIni, this.#tanggalPinjam) < 0) return 0;
    return this.hitungDenda(hariIni);
  }

  // ---- Implementasi interface InformasiCetak ----
  getKategoriItem() { return this.#koleksi.getKategoriItem(); }
  getRingkasanInfo() {
    return `Kode: ${this.#kodePinjam} | Peminjam: ${this.#namaPeminjam} | ` +
      `Koleksi: ${this.#koleksi.judul} (${this.#koleksi.getJenis()}) | Pinjam: ${this.#tanggalPinjam} | ` +
      `Jatuh Tempo: ${this.#tanggalJatuhTempo} | Denda: Rp${Math.round(this.#denda)}`;
  }

  toJSON() {
    const k = this.#koleksi;
    return {
      kodePinjam: this.#kodePinjam, namaPeminjam: this.#namaPeminjam,
      kodeKoleksi: k.kodeKoleksi, judulKoleksi: k.judul, jenis: k.getJenis(), kategori: this.getKategoriItem(),
      lamaPinjam: k.getLamaPinjam(), dendaPerHari: k.getDendaPerHari(),
      tanggalPinjam: this.#tanggalPinjam, tanggalJatuhTempo: this.#tanggalJatuhTempo,
      tanggalKembali: this.#tanggalKembali, status: this.#status, denda: this.#denda,
      statusDenda: this.#statusDenda, terlambat: this.isTerlambat(),
      hariTerlambatBerjalan: this.hariTerlambatBerjalan(), estimasiDenda: this.estimasiDendaBerjalan(),
      ringkasan: this.getRingkasanInfo()
    };
  }
}
module.exports = Peminjaman;
