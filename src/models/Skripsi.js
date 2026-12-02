const Koleksi = require('./Koleksi');
// Skripsi extends Koleksi. Pinjam 2 hari, denda Rp5.000/hari (tanpa batas maksimal).
class Skripsi extends Koleksi {
  getJenis() { return 'Skripsi'; }
  getLamaPinjam() { return 2; }
  getDendaPerHari() { return 5000; }
  getLabelInfoTambahan() { return 'Program Studi'; }
  hitungDendaNormal(hariTerlambat) { return hariTerlambat * 5000; } // OVERRIDING
}
module.exports = Skripsi;
