const Koleksi = require('./Koleksi');
// Jurnal extends Koleksi. Pinjam 3 hari, denda Rp2.000/hari (tanpa batas maksimal).
class Jurnal extends Koleksi {
  getJenis() { return 'Jurnal'; }
  getLamaPinjam() { return 3; }
  getDendaPerHari() { return 2000; }
  getLabelInfoTambahan() { return 'Volume & Nomor'; }
  hitungDendaNormal(hariTerlambat) { return hariTerlambat * 2000; } // OVERRIDING
}
module.exports = Jurnal;
