const InformasiCetak = require('./InformasiCetak');
const { ValidasiInputException } = require('./ValidasiInputException');

// ABSTRACT CLASS Koleksi (implements InformasiCetak)
// - ENKAPSULASI : semua atribut #private, diakses lewat getter/setter ber-validasi
// - ABSTRAKSI   : method abstrak WAJIB di-override Buku / Jurnal / Skripsi
class Koleksi extends InformasiCetak {
  #kodeKoleksi; #judul; #penulis; #tahunTerbit; #infoTambahan; #stok;

  constructor(kodeKoleksi, judul, penulis, tahunTerbit, infoTambahan, stok) {
    super();
    if (new.target === Koleksi) {
      throw new TypeError('Koleksi adalah abstract class dan tidak boleh diinstansiasi langsung.');
    }
    this.kodeKoleksi = kodeKoleksi;
    this.judul = judul;
    this.penulis = penulis;
    this.tahunTerbit = tahunTerbit;
    this.infoTambahan = infoTambahan;
    this.stok = stok;
  }

  // ---------- Getter & setter ber-validasi ----------
  get kodeKoleksi() { return this.#kodeKoleksi; }
  set kodeKoleksi(v) {
    if (v == null || String(v).trim() === '') throw new ValidasiInputException('Kode koleksi tidak boleh kosong!');
    if (String(v).trim().length > 15) throw new ValidasiInputException('Kode koleksi maksimal 15 karakter!');
    this.#kodeKoleksi = String(v).trim();
  }

  get judul() { return this.#judul; }
  set judul(v) {
    if (v == null || String(v).trim() === '') throw new ValidasiInputException('Judul koleksi tidak boleh kosong!');
    if (String(v).trim().length > 150) throw new ValidasiInputException('Judul koleksi maksimal 150 karakter!');
    this.#judul = String(v).trim();
  }

  get penulis() { return this.#penulis; }
  set penulis(v) {
    if (v == null || String(v).trim() === '') throw new ValidasiInputException('Penulis tidak boleh kosong!');
    if (String(v).trim().length > 100) throw new ValidasiInputException('Penulis maksimal 100 karakter!');
    this.#penulis = String(v).trim();
  }

  get tahunTerbit() { return this.#tahunTerbit; }
  set tahunTerbit(v) {
    if (!Number.isInteger(v) || v < 1900 || v > new Date().getFullYear()) {
      throw new ValidasiInputException('Tahun terbit tidak valid!');
    }
    this.#tahunTerbit = v;
  }

  get infoTambahan() { return this.#infoTambahan; }
  set infoTambahan(v) {
    const s = v == null ? '' : String(v).trim();
    if (s.length > 100) throw new ValidasiInputException('Info tambahan maksimal 100 karakter!');
    this.#infoTambahan = s;
  }

  get stok() { return this.#stok; }
  set stok(v) {
    if (!Number.isInteger(v) || v < 0 || v > 999) throw new ValidasiInputException('Stok harus berupa angka 0 sampai 999!');
    this.#stok = v;
  }

  // ---------- Method ABSTRAK (override di subclass) ----------
  getJenis() { throw new Error('getJenis() harus di-override'); }
  getLamaPinjam() { throw new Error('getLamaPinjam() harus di-override'); }
  getDendaPerHari() { throw new Error('getDendaPerHari() harus di-override'); }
  getLabelInfoTambahan() { throw new Error('getLabelInfoTambahan() harus di-override'); }
  hitungDendaNormal(hariTerlambat) { throw new Error('hitungDendaNormal() harus di-override'); } // eslint-disable-line no-unused-vars

  // ---------- METHOD OVERLOADING (diemulasikan) ----------
  // JavaScript tidak punya overloading sungguhan (satu nama = satu method), jadi dua "versi" digabung
  // dan dibedakan lewat jumlah/keberadaan argumen:
  //   hitungDenda(hariTerlambat)                  -> denda normal
  //   hitungDenda(hariTerlambat, potonganDenda)   -> denda setelah dikurangi potongan (min. 0)
  // Rumus denda sebenarnya berbeda per jenis -> POLIMORFISME lewat hitungDendaNormal() milik subclass.
  hitungDenda(hariTerlambat, potonganDenda) {
    const normal = this.hitungDendaNormal(Math.max(0, hariTerlambat));
    if (potonganDenda === undefined) return normal;
    if (typeof potonganDenda !== 'number' || !Number.isFinite(potonganDenda)) {
      throw new ValidasiInputException('Potongan denda harus berupa angka yang valid!');
    }
    if (potonganDenda < 0) throw new ValidasiInputException('Potongan denda tidak boleh negatif!');
    return Math.max(normal - potonganDenda, 0);
  }

  // ---------- Implementasi interface InformasiCetak ----------
  getKategoriItem() { return `Koleksi Perpustakaan (${this.getJenis()})`; }
  getRingkasanInfo() {
    return `[${this.#kodeKoleksi}] ${this.#judul} - ${this.#penulis} (${this.#tahunTerbit}) | Stok: ${this.#stok}`;
  }

  toJSON() {
    return {
      kodeKoleksi: this.#kodeKoleksi, judul: this.#judul, penulis: this.#penulis, jenis: this.getJenis(),
      tahunTerbit: this.#tahunTerbit, infoTambahan: this.#infoTambahan, labelInfo: this.getLabelInfoTambahan(),
      stok: this.#stok, lamaPinjam: this.getLamaPinjam(), dendaPerHari: this.getDendaPerHari(),
      kategori: this.getKategoriItem()
    };
  }
}
module.exports = Koleksi;
