let daftar = [];

function render() {
  const q = $('cari').value.toLowerCase().trim();
  const rows = daftar.filter((p) => !q || p.kodePinjam.toLowerCase().includes(q) || p.judulKoleksi.toLowerCase().includes(q));
  $('tbody').innerHTML = rows.length ? rows.map((p) => `
    <tr class="${p.terlambat ? 'terlambat' : ''}">
      <td>${esc(p.kodePinjam)}</td><td>${esc(p.judulKoleksi)}</td>
      <td><span class="badge bg-primary">${esc(p.jenis)}</span></td>
      <td>${fmtTanggal(p.tanggalPinjam)}</td><td>${fmtTanggal(p.tanggalJatuhTempo)}</td>
      <td>${fmtTanggal(p.tanggalKembali)}</td><td>${badgeStatus(p)}</td>
      <td>${teksDenda(p)}</td><td>${badgeDenda(p.statusDenda)}</td>
      <td><button class="btn btn-sm btn-outline-info" data-kode="${esc(p.kodePinjam)}">Bukti</button></td>
    </tr>`).join('')
    : '<tr><td colspan="10" class="text-center text-muted py-4">Belum ada peminjaman. <a href="/katalog" class="text-warning">Lihat katalog</a></td></tr>';
}

$('tbody').addEventListener('click', (e) => {
  const b = e.target.closest('button[data-kode]'); if (!b) return;
  const p = daftar.find((x) => x.kodePinjam === b.dataset.kode);
  if (p) tampilkanBukti(p);
});
$('cari').addEventListener('input', render);

(async () => {
  renderNavbar('riwayat');
  try { daftar = (await api('/api/peminjam/riwayat')).data; render(); }
  catch (e) { toast('Gagal memuat riwayat: ' + e.message, 'danger'); }
})();
