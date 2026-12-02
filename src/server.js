require('dotenv').config();
const path = require('path');
const express = require('express');
const session = require('express-session');
const apiRoutes = require('./routes/api');
const AuthController = require('./controllers/AuthController');
const { requirePage, homeByRole } = require('./middleware/auth');
const { jalankanMigrasi } = require('./config/migrasi');
const { ValidasiInputException } = require('./models/ValidasiInputException');

const app = express();
const PORT = process.env.PORT || 3001;
const VIEWS = path.join(__dirname, '..', 'views');

app.use(express.json());
app.use(session({
  secret: process.env.SESSION_SECRET || 'dev-secret-ubah-di-env',
  resave: false, saveUninitialized: false,
  cookie: { httpOnly: true, sameSite: 'lax', maxAge: 1000 * 60 * 60 * 8 }
}));
app.use('/assets', express.static(path.join(__dirname, '..', 'public')));

// ---------- Halaman ----------
const kirim = (file) => (req, res) => res.sendFile(path.join(VIEWS, file));
const tamu = (file) => (req, res) => {
  if (req.session.user) return res.redirect(homeByRole(req.session.user.role));
  res.sendFile(path.join(VIEWS, file));
};
app.get('/', (req, res) => res.redirect(req.session.user ? homeByRole(req.session.user.role) : '/login'));
app.get('/login', tamu('login.html'));
app.get('/daftar', tamu('register.html'));
app.get('/koleksi', requirePage('admin'), kirim('koleksi.html'));
app.get('/peminjaman', requirePage('admin'), kirim('peminjaman.html'));
app.get('/katalog', requirePage('peminjam'), kirim('katalog.html'));
app.get('/pinjam', requirePage('peminjam'), kirim('pinjam.html'));
app.get('/riwayat', requirePage('peminjam'), kirim('riwayat.html'));

// ---------- API ----------
app.use('/api', apiRoutes);
app.use('/api', (req, res) => res.status(404).json({ success: false, message: 'Endpoint tidak ditemukan.', data: null }));

// ---------- Error handler terpusat (detail DB tidak dibocorkan ke user) ----------
app.use((err, req, res, next) => { // eslint-disable-line no-unused-vars
  if (err instanceof ValidasiInputException) {
    return res.status(err.status).json({ success: false, message: err.message, data: null });
  }
  if (err.code === 'ER_DUP_ENTRY') {
    return res.status(409).json({ success: false, message: 'Data dengan kode tersebut sudah ada!', data: null });
  }
  console.error(err);
  const dbDown = ['ECONNREFUSED', 'ER_ACCESS_DENIED_ERROR', 'ER_BAD_DB_ERROR'].includes(err.code);
  res.status(500).json({
    success: false,
    message: dbDown ? 'Gagal terhubung ke database. Periksa konfigurasi .env dan pastikan MySQL berjalan.' : 'Terjadi kesalahan pada server.',
    data: null
  });
});

(async () => {
  try {
    await jalankanMigrasi();
    await new AuthController().pastikanAdminAda(process.env.ADMIN_USERNAME || 'admin', process.env.ADMIN_PASSWORD || 'admin123');
  } catch (e) {
    console.error('\n[GAGAL] Tidak dapat terhubung / menyiapkan database:', e.message);
    console.error('Pastikan MySQL sudah di-Start dan isi file .env (DB_USER, DB_PASSWORD) sudah benar.\n');
    process.exit(1);
  }
  app.listen(PORT, () => console.log(`Server berjalan di http://localhost:${PORT}`));
})();
