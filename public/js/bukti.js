// Modal bukti peminjaman (dipakai halaman Pinjam & Riwayat). Input: objek Peminjaman.toJSON()
function tampilkanBukti(p) {
  let el = $('modalBukti');
  if (!el) {
    el = document.createElement('div');
    el.className = 'modal fade'; el.id = 'modalBukti'; el.tabIndex = -1;
    el.innerHTML = `<div class="modal-dialog modal-dialog-centered"><div class="modal-content">
      <div class="modal-header"><h5 class="modal-title text-warning">Bukti Peminjaman</h5>
        <button class="btn-close btn-close-white" data-bs-dismiss="modal"></button></div>
      <div class="modal-body"><div class="struk" id="isiBukti"></div></div>
      <div class="modal-footer">
        <button class="btn btn-outline-light" onclick="window.print()">Cetak</button>
        <button class="btn btn-secondary" data-bs-dismiss="modal">Tutup</button></div></div></div>`;
    document.body.appendChild(el);
  }
  const denda = p.status === 'Dipinjam' && p.estimasiDenda > 0
    ? `${Rupiah(p.estimasiDenda)} (estimasi)` : Rupiah(p.denda);
  $('isiBukti').innerHTML = `
    <div class="text-center fw-bold">PERPUSTAKAAN KAMPUS</div>
    <div class="text-center small">Bukti Peminjaman &bull; ${esc(p.kategori)}</div><hr>
    <div class="baris"><span>Kode</span><span>${esc(p.kodePinjam)}</span></div>
    <div class="baris"><span>Peminjam</span><span>${esc(p.namaPeminjam)}</span></div>
    <div class="baris"><span>Koleksi</span><span style="text-align:right">${esc(p.judulKoleksi)}</span></div>
    <div class="baris"><span>Jenis</span><span>${esc(p.jenis)}</span></div>
    <div class="baris"><span>Tgl Pinjam</span><span>${fmtTanggal(p.tanggalPinjam)}</span></div>
    <div class="baris"><span>Jatuh Tempo</span><span>${fmtTanggal(p.tanggalJatuhTempo)}</span></div>
    <div class="baris"><span>Tgl Kembali</span><span>${p.tanggalKembali ? fmtTanggal(p.tanggalKembali) : '-'}</span></div>
    <div class="baris"><span>Status</span><span>${esc(p.status)}</span></div><hr>
    <div class="baris fw-bold"><span>Denda</span><span>${denda}</span></div>
    <div class="small mt-2">Denda keterlambatan: ${Rupiah(p.dendaPerHari)}/hari.</div><hr>
    <div class="small" style="word-break:break-word">${esc(p.ringkasan)}</div>`;
  bootstrap.Modal.getOrCreateInstance(el).show();
}
