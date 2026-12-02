// ===== Helper bersama semua halaman =====
const $ = (id) => document.getElementById(id);
const Rupiah = (n) => 'Rp ' + new Intl.NumberFormat('id-ID', { maximumFractionDigits: 0 }).format(Number(n) || 0);
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const BULAN = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
// 'YYYY-MM-DD' -> '24 Nov 2026' (tanpa Date, jadi bebas masalah zona waktu)
function fmtTanggal(s) {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(s || '');
  return m ? `${Number(m[3])} ${BULAN[Number(m[2]) - 1]} ${m[1]}` : '-';
}
function hariIniStr() {
  const n = new Date(), p = (x) => String(x).padStart(2, '0');
  return `${n.getFullYear()}-${p(n.getMonth() + 1)}-${p(n.getDate())}`;
}

async function api(url, method = 'GET', body = null) {
  const opt = { method, headers: { 'Content-Type': 'application/json' }, credentials: 'same-origin' };
  if (body) opt.body = JSON.stringify(body);
  let res;
  try { res = await fetch(url, opt); } catch { throw new Error('Tidak dapat terhubung ke server.'); }
  let json = null;
  try { json = await res.json(); } catch { /* abaikan */ }
  if (res.status === 401 && !url.endsWith('/api/login')) { location.href = '/login'; throw new Error('Sesi berakhir.'); }
  if (!json || !json.success) throw new Error((json && json.message) || 'Terjadi kesalahan.');
  return json;
}

// ----- Toast (pengganti alert) -----
function toast(pesan, tipe = 'success') {
  let wrap = $('toastWrap');
  if (!wrap) {
    wrap = document.createElement('div');
    wrap.id = 'toastWrap';
    wrap.className = 'toast-container position-fixed top-0 end-0 p-3';
    wrap.style.zIndex = 2000;
    document.body.appendChild(wrap);
  }
  const warna = { success: 'text-bg-success', danger: 'text-bg-danger', warning: 'text-bg-warning', info: 'text-bg-info' }[tipe];
  const el = document.createElement('div');
  el.className = `toast align-items-center border-0 ${warna}`;
  el.setAttribute('role', 'alert');
  el.innerHTML = `<div class="d-flex"><div class="toast-body">${esc(pesan)}</div>
    <button type="button" class="btn-close me-2 m-auto" data-bs-dismiss="toast"></button></div>`;
  wrap.appendChild(el);
  const t = new bootstrap.Toast(el, { delay: tipe === 'danger' ? 5500 : 3200 });
  el.addEventListener('hidden.bs.toast', () => el.remove());
  t.show();
}

// ----- Dialog konfirmasi (pengganti confirm) -----
function konfirmasi(pesan, judul = 'Konfirmasi') {
  return new Promise((resolve) => {
    const el = document.createElement('div');
    el.className = 'modal fade'; el.tabIndex = -1;
    el.innerHTML = `<div class="modal-dialog modal-dialog-centered"><div class="modal-content">
      <div class="modal-header"><h5 class="modal-title text-warning">${esc(judul)}</h5>
        <button class="btn-close btn-close-white" data-bs-dismiss="modal"></button></div>
      <div class="modal-body">${esc(pesan)}</div>
      <div class="modal-footer"><button class="btn btn-secondary" data-bs-dismiss="modal">Batal</button>
        <button class="btn btn-gold" id="btnYa">Ya, Lanjutkan</button></div></div></div>`;
    document.body.appendChild(el);
    const modal = new bootstrap.Modal(el);
    let hasil = false;
    el.querySelector('#btnYa').onclick = () => { hasil = true; modal.hide(); };
    el.addEventListener('hidden.bs.modal', () => { el.remove(); resolve(hasil); });
    modal.show();
  });
}

// ----- Navbar konsisten (menu menyesuaikan role) -----
async function renderNavbar(aktif) {
  let me;
  try { me = (await api('/api/me')).data; } catch { return null; }
  const admin = me.role === 'admin';
  const menu = admin
    ? [['koleksi', 'Manajemen Koleksi', '/koleksi'], ['peminjaman', 'Kelola Peminjaman', '/peminjaman']]
    : [['katalog', 'Katalog', '/katalog'], ['pinjam', 'Pinjam', '/pinjam'], ['riwayat', 'Riwayat', '/riwayat']];
  $('navbar').innerHTML = `
  <nav class="navbar navbar-expand-md navbar-pustaka navbar-dark">
    <div class="container-xxl">
      <a class="navbar-brand" href="${admin ? '/koleksi' : '/katalog'}">📚 PERPUSTAKAAN KAMPUS</a>
      <button class="navbar-toggler" data-bs-toggle="collapse" data-bs-target="#menuNav"><span class="navbar-toggler-icon"></span></button>
      <div class="collapse navbar-collapse" id="menuNav">
        <ul class="navbar-nav me-auto gap-1">
          ${menu.map(([k, t, u]) => `<li class="nav-item"><a class="nav-link ${aktif === k ? 'active' : ''}" href="${u}">${t}</a></li>`).join('')}
        </ul>
        <span class="text-muted me-3 small">👤 ${esc(me.nama || me.username)}${admin ? ' (Admin)' : ''}</span>
        <button class="btn btn-sm btn-outline-warning" id="btnLogout">Logout</button>
      </div>
    </div>
  </nav>`;
  $('btnLogout').onclick = async () => { try { await api('/api/logout', 'POST'); } finally { location.href = '/login'; } };
  return me;
}

const angkaBersih = (n) => String(Number(n));
const badgeStatus = (p) => p.status === 'Dikembalikan'
  ? '<span class="badge bg-success">Dikembalikan</span>'
  : (p.terlambat ? '<span class="badge bg-danger">Terlambat</span>' : '<span class="badge bg-primary">Dipinjam</span>');
const badgeDenda = (s) => ({ 'Belum Lunas': '<span class="badge bg-warning text-dark">Belum Lunas</span>',
  Lunas: '<span class="badge bg-success">Lunas</span>' }[s] || '<span class="badge bg-secondary">Tidak Ada</span>');
// Kolom denda: untuk yang masih dipinjam & terlambat tampilkan estimasi berjalan
const teksDenda = (p) => (p.status === 'Dipinjam'
  ? (p.estimasiDenda > 0 ? `<span class="text-warning">est. ${Rupiah(p.estimasiDenda)}</span><div class="small text-muted">${p.hariTerlambatBerjalan} hari terlambat</div>` : '-')
  : Rupiah(p.denda));
