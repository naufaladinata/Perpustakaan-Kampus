// ABSTRAKSI (interface): JavaScript tidak punya interface, jadi dibuat sebagai kontrak.
// Kelas yang "mengimplementasikan" WAJIB meng-override kedua method ini.
class InformasiCetak {
  getKategoriItem() { throw new Error('getKategoriItem() harus diimplementasikan'); }
  getRingkasanInfo() { throw new Error('getRingkasanInfo() harus diimplementasikan'); }
}
module.exports = InformasiCetak;
