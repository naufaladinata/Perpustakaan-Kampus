let koleksi = [];

function render() {
  const q = $('cari').value.toLowerCase().trim();
  const j = $('filterJenis').value;
  const rows = koleksi.filter((k) => (!j || k.jenis === j) &&
    (!q || k.judul.toLowerCase().includes(q) || k.penulis.toLowerCase().includes(q)));
  $('grid').innerHTML = rows.length ? rows.map((k) => `
    <div class="col"><div class="card card-pustaka h-100"><div class="card-body d-flex flex-column">
      <div class="d-flex justify-content-between">
        <span class="badge bg-primary">${esc(k.jenis)}</span>
        ${k.stok > 0 ? `<span class="badge bg-success">Stok: ${k.stok}</span>` : '<span class="badge bg-danger">Stok habis</span>'}
      </div>
      <h5 class="mt-3 text-warning">${esc(k.judul)}</h5>
      <div class="small">${esc(k.penulis)} &bull; ${k.tahunTerbit}</div>
      <div class="text-muted small mb-3">${esc(k.labelInfo)}: ${esc(k.infoTambahan) || '-'}</div>
      <div class="small text-muted mt-auto">Lama pinjam <b class="text-light">${k.lamaPinjam} hari</b> &bull;
        Denda <b class="text-light">${Rupiah(k.dendaPerHari)}/hari</b></div>
      ${k.stok > 0
        ? `<a class="btn btn-gold w-100 mt-3" href="/pinjam?koleksi=${encodeURIComponent(k.kodeKoleksi)}">Pinjam</a>`
        : '<button class="btn btn-secondary w-100 mt-3" disabled>Tidak Tersedia</button>'}
    </div></div></div>`).join('')
    : '<div class="col-12 text-center text-muted py-5">Tidak ada koleksi yang cocok.</div>';
}

(async () => {
  renderNavbar('katalog');
  try { koleksi = (await api('/api/peminjam/katalog')).data; render(); }
  catch (e) { toast('Gagal memuat katalog: ' + e.message, 'danger'); }
  $('cari').addEventListener('input', render);
  $('filterJenis').addEventListener('change', render);
})();
