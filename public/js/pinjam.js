const KET = { Buku: 'Denda maksimal Rp50.000 per peminjaman.', Jurnal: 'Denda terus bertambah setiap hari keterlambatan.',
  Skripsi: 'Denda terus bertambah setiap hari keterlambatan.' };

function kosongkanRincian(pesan = '') {
  ['vLama', 'vPinjam', 'vTempo', 'vDenda'].forEach((id) => { $(id).textContent = '-'; });
  $('infoJenis').innerHTML = ''; $('vKet').textContent = pesan;
}

async function pratinjau() {
  if (!$('kodeKoleksi').value) return kosongkanRincian('Belum ada koleksi yang bisa dipinjam.');
  try {
    const r = (await api('/api/peminjam/pratinjau', 'POST', { kodeKoleksi: $('kodeKoleksi').value })).data;
    $('vLama').textContent = r.lamaPinjam + ' hari';
    $('vPinjam').textContent = fmtTanggal(r.tanggalPinjam);
    $('vTempo').textContent = fmtTanggal(r.tanggalJatuhTempo);
    $('vDenda').textContent = Rupiah(r.dendaPerHari);
    $('infoJenis').innerHTML = `<span class="badge bg-primary">${esc(r.koleksi.jenis)}</span>`;
    $('vKet').textContent = KET[r.koleksi.jenis] || '';
  } catch (e) { kosongkanRincian(e.message); }
}

async function muatKoleksi(pilih) {
  const list = (await api('/api/peminjam/koleksi')).data;
  $('kodeKoleksi').innerHTML = list.map((k) =>
    `<option value="${esc(k.kodeKoleksi)}">${esc(k.judul)} (${esc(k.jenis)}) - stok ${k.stok}</option>`).join('');
  if (pilih && list.some((k) => k.kodeKoleksi === pilih)) $('kodeKoleksi').value = pilih;
  if (!list.length) toast('Belum ada koleksi dengan stok tersedia.', 'warning');
  return list;
}

$('kodeKoleksi').addEventListener('change', pratinjau);

$('btnPinjam').onclick = async () => {
  const kode = $('kodeKoleksi').value;
  if (!kode) return toast('Koleksi harus dipilih!', 'warning');
  const opsi = $('kodeKoleksi').selectedOptions[0].textContent;
  if (!(await konfirmasi(`Pinjam "${opsi}"? Jatuh tempo ${$('vTempo').textContent}.`, 'Konfirmasi Peminjaman'))) return;
  try {
    const r = await api('/api/peminjam/pinjam', 'POST', { kodeKoleksi: kode });
    toast(r.message);
    tampilkanBukti(r.data);
    await muatKoleksi(); await pratinjau(); // stok berubah
  } catch (e) { toast(e.message, 'danger'); }
};

(async () => {
  const me = await renderNavbar('pinjam');
  if (me) $('namaPeminjam').value = me.nama;
  try { await muatKoleksi(new URLSearchParams(location.search).get('koleksi')); }
  catch (e) { toast('Gagal memuat koleksi: ' + e.message, 'danger'); }
  pratinjau();
})();
