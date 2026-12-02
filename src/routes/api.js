const express = require('express');
const PerpustakaanController = require('../controllers/PerpustakaanController');
const AuthController = require('../controllers/AuthController');
const { requireLogin, requireRole } = require('../middleware/auth');

const router = express.Router();
const perpus = new PerpustakaanController();
const auth = new AuthController();
const admin = requireRole('admin');
const peminjam = requireRole('peminjam');

const h = (fn) => (req, res, next) => Promise.resolve(fn(req, res)).catch(next);
const ok = (res, message, data = null, status = 200) => res.status(status).json({ success: true, message, data });
const mulaiSesi = async (req, user) => {
  await new Promise((resolve, reject) => req.session.regenerate((e) => (e ? reject(e) : resolve())));
  req.session.user = user;
};

// ---------- AUTH ----------
router.post('/login', h(async (req, res) => {
  const user = await auth.login(req.body.username, req.body.password);
  await mulaiSesi(req, user);
  ok(res, `Login berhasil! Selamat datang, ${user.nama}.`, user);
}));
router.post('/register', h(async (req, res) => {
  const user = await auth.daftarPeminjam(req.body);
  await mulaiSesi(req, user); // langsung login
  ok(res, `Pendaftaran berhasil! Selamat datang, ${user.nama}.`, user, 201);
}));
router.post('/logout', h(async (req, res) => {
  await new Promise((resolve) => req.session.destroy(() => resolve()));
  res.clearCookie('connect.sid');
  ok(res, 'Logout berhasil.');
}));
router.get('/me', requireLogin, (req, res) => ok(res, 'OK', req.session.user));

// ---------- ADMIN: KOLEKSI ----------
router.get('/koleksi', admin, h(async (req, res) => ok(res, 'OK', await perpus.getDaftarKoleksi())));
router.post('/koleksi', admin, h(async (req, res) => ok(res, 'Data koleksi berhasil ditambahkan!', await perpus.tambahKoleksi(req.body), 201)));
router.put('/koleksi/:kode', admin, h(async (req, res) => ok(res, 'Data koleksi berhasil diperbarui!', await perpus.ubahKoleksi(req.params.kode, req.body))));
router.delete('/koleksi/:kode', admin, h(async (req, res) => { await perpus.hapusKoleksi(req.params.kode); ok(res, 'Data koleksi berhasil dihapus!'); }));

// ---------- ADMIN: PEMINJAMAN ----------
router.get('/peminjaman', admin, h(async (req, res) => ok(res, 'OK', await perpus.getDaftarPeminjaman())));
router.post('/peminjaman/:kode/hitung-denda', admin, h(async (req, res) => ok(res, 'OK', await perpus.hitungDendaPratinjau(req.params.kode, req.body))));
router.post('/peminjaman/:kode/kembali', admin, h(async (req, res) => {
  const p = await perpus.kembalikan(req.params.kode, req.body);
  ok(res, p.denda > 0 ? `Pengembalian dicatat. Denda: Rp${Math.round(p.denda)} (belum lunas).` : 'Pengembalian dicatat tanpa denda.', p);
}));
router.post('/peminjaman/:kode/lunas', admin, h(async (req, res) => ok(res, 'Denda ditandai lunas.', await perpus.tandaiLunas(req.params.kode))));
router.delete('/peminjaman/:kode', admin, h(async (req, res) => { await perpus.hapusPeminjaman(req.params.kode); ok(res, 'Data peminjaman berhasil dihapus!'); }));

// ---------- PEMINJAM ----------
router.get('/peminjam/katalog', peminjam, h(async (req, res) => ok(res, 'OK', await perpus.getKatalog())));     // semua koleksi (termasuk stok 0)
router.get('/peminjam/koleksi', peminjam, h(async (req, res) => ok(res, 'OK', await perpus.getKoleksiTersedia()))); // stok > 0
router.post('/peminjam/pratinjau', peminjam, h(async (req, res) => ok(res, 'OK', await perpus.pratinjauPinjam(req.body))));
router.post('/peminjam/pinjam', peminjam, h(async (req, res) => {
  const p = await perpus.pinjam(req.session.user, req.body);
  ok(res, `Peminjaman berhasil! Kode: ${p.kodePinjam}`, p, 201);
}));
router.get('/peminjam/riwayat', peminjam, h(async (req, res) => ok(res, 'OK', await perpus.getRiwayat(req.session.user.id))));

module.exports = router;
