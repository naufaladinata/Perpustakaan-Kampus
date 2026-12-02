const Koleksi = require('./Koleksi');
// PEWARISAN: Buku extends Koleksi. Pinjam 7 hari, denda Rp1.000/hari (maksimal Rp50.000).
class Buku extends Koleksi {
  getJenis() { return 'Buku'; }
  getLamaPinjam() { return 7; }
  getDendaPerHari() { return 1000; }
  getLabelInfoTambahan() { return 'ISBN'; }
  hitungDendaNormal(hariTerlambat) { return Math.min(hariTerlambat * 1000, 50000); } // OVERRIDING
}
module.exports = Buku;
