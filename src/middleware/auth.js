const homeByRole = (role) => (role === 'admin' ? '/koleksi' : '/katalog');

function requireLogin(req, res, next) {
  if (req.session && req.session.user) return next();
  return res.status(401).json({ success: false, message: 'Silakan login terlebih dahulu.', data: null });
}
// API: wajib login & role sesuai -> 401 / 403 (JSON)
function requireRole(role) {
  return (req, res, next) => {
    if (!req.session || !req.session.user) {
      return res.status(401).json({ success: false, message: 'Silakan login terlebih dahulu.', data: null });
    }
    if (req.session.user.role !== role) {
      return res.status(403).json({ success: false, message: 'Anda tidak memiliki akses ke fitur ini.', data: null });
    }
    return next();
  };
}
// Halaman HTML: belum login -> /login, salah role -> beranda role-nya
function requirePage(role) {
  return (req, res, next) => {
    const u = req.session && req.session.user;
    if (!u) return res.redirect('/login');
    if (u.role !== role) return res.redirect(homeByRole(u.role));
    return next();
  };
}
module.exports = { requireLogin, requireRole, requirePage, homeByRole };
