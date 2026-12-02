// FACTORY: memilih subclass Koleksi berdasarkan jenis (POLIMORFISME).
// Dipakai controller & DAO sehingga kode lain cukup memegang referensi tipe Koleksi.
const Buku = require('./Buku');
const Jurnal = require('./Jurnal');
const Skripsi = require('./Skripsi');
const { ValidasiInputException } = require('./ValidasiInputException');

const JENIS_VALID = ['Buku', 'Jurnal', 'Skripsi'];

function buatKoleksi(jenis, kode, judul, penulis, tahun, info, stok) {
  switch (String(jenis || '').trim().toLowerCase()) {
    case 'buku': return new Buku(kode, judul, penulis, tahun, info, stok);
    case 'jurnal': return new Jurnal(kode, judul, penulis, tahun, info, stok);
    case 'skripsi': return new Skripsi(kode, judul, penulis, tahun, info, stok);
    default: throw new ValidasiInputException('Jenis koleksi harus Buku, Jurnal, atau Skripsi!');
  }
}
module.exports = { buatKoleksi, JENIS_VALID };
