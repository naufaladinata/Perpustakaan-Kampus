let daftar = [];
let kodeTerpilih = null;
let timer = null;
const modalKembali = new bootstrap.Modal($('modalKembali'));
const terpilih = () => daftar.find((p) => p.kodePinjam === kodeTerpilih) || null;

function perbaruiAksi() {
  const p = terpilih();
  $('infoTerpilih').innerHTML = p
    ? `<b class="text-warning">${esc(p.kodePinjam)}</b> &mdash; ${esc(p.namaPeminjam)} meminjam <b>${esc(p.judulKoleksi)}</b> (${esc(p.jenis)})`
    : 'Belum ada peminjaman dipilih.';
  $('btnKembali').disabled = !p || p.status !== 'Dipinjam';
  $('btnLunas').disabled = !p || p.statusDenda !== 'Belum Lunas';
  $('btnHapus').disabled = !p || p.status !== 'Dikembalikan';
  $('btnBatal').disabled = !p;
}

function render() {
  const q = $('cari').value.toLowerCase().trim();
  const f = $('filterStatus').value;
  const rows = daftar.filter((p) => {
    if (f === 'Dipinjam' && p.status !== 'Dipinjam') return false;
    if (f === 'Dikembalikan' && p.status !== 'Dikembalikan') return false;
    if (f === 'Terlambat' && !p.terlambat) return false;
    if (f === 'BelumLunas' && p.statusDenda !== 'Belum Lunas') return false;
    return !q || [p.kodePinjam, p.namaPeminjam, p.judulKoleksi].some((x) => x.toLowerCase().includes(q));
  });
  $('tbody').innerHTML = rows.length ? rows.map((p) => `
    <tr data-kode="${esc(p.kodePinjam)}" class="${p.terlambat ? 'terlambat' : ''} ${p.kodePinjam === kodeTerpilih ? 'terpilih' : ''}">
      <td>${esc(p.kodePinjam)}</td><td>${esc(p.namaPeminjam)}</td><td>${esc(p.judulKoleksi)}</td>
      <td><span class="badge bg-primary">${esc(p.jenis)}</span></td>
      <td>${fmtTanggal(p.tanggalPinjam)}</td><td>${fmtTanggal(p.tanggalJatuhTempo)}</td>
      <td>${fmtTanggal(p.tanggalKembali)}</td><td>${badgeStatus(p)}</td>
      <td>${teksDenda(p)}</td><td>${badgeDenda(p.statusDenda)}</td>
    </tr>`).join('') : '<tr><td colspan="10" class="text-center text-muted py-4">Belum ada data peminjaman.</td></tr>';
  perbaruiAksi();
}

async function muat() {
  try { daftar = (await api('/api/peminjaman')).data; if (!terpilih()) kodeTerpilih = null; render(); }
  catch (e) { toast('Gagal memuat peminjaman: ' + e.message, 'danger'); }
}

$('tbody').addEventListener('click', (e) => {
  const tr = e.target.closest('tr[data-kode]'); if (!tr) return;
  kodeTerpilih = tr.dataset.kode; render();
});
$('btnBatal').onclick = () => { kodeTerpilih = null; render(); };
$('cari').addEventListener('input', render);
$('filterStatus').addEventListener('change', render);

// ---------- Pengembalian ----------
function validasiKembali() {
  const p = terpilih();
  const t = $('tglKembali').value;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(t) || (p && t < p.tanggalPinjam)) return 'Tanggal kembali tidak valid!';
  const pot = $('potongan').value.trim();
  if (pot !== '' && isNaN(Number(pot))) return 'Potongan denda harus berupa angka yang valid!';
  if (pot !== '' && Number(pot) < 0) return 'Potongan denda tidak boleh negatif!';
  return null;
}
const dataKembali = () => ({ tanggalKembali: $('tglKembali').value, potongan: $('potongan').value });

function jadwalkanPratinjau() { clearTimeout(timer); timer = setTimeout(pratinjau, 250); }
async function pratinjau() {
  const err = validasiKembali();
  if (err) { $('pvTotal').textContent = '—'; $('pvRincian').textContent = err; return; }
  try {
    const r = (await api(`/api/peminjaman/${encodeURIComponent(kodeTerpilih)}/hitung-denda`, 'POST', dataKembali())).data;
    $('pvTotal').textContent = Rupiah(r.dendaAkhir);
    $('pvRincian').innerHTML = `Jatuh tempo ${fmtTanggal(r.tanggalJatuhTempo)} &bull; terlambat <b>${r.hariTerlambat}</b> hari<br>` +
      `Denda normal ${Rupiah(r.dendaNormal)} &minus; potongan ${Rupiah(r.potongan)}`;
  } catch (e) { $('pvTotal').textContent = '—'; $('pvRincian').textContent = e.message; }
}

$('btnKembali').onclick = () => {
  const p = terpilih(); if (!p) return;
  $('infoKembali').innerHTML = `<b>${esc(p.kodePinjam)}</b> &mdash; ${esc(p.namaPeminjam)}<br>${esc(p.judulKoleksi)} (${esc(p.jenis)}), pinjam ${fmtTanggal(p.tanggalPinjam)}`;
  $('tglKembali').value = hariIniStr(); $('tglKembali').min = p.tanggalPinjam; $('potongan').value = 0;
  modalKembali.show(); pratinjau();
};
['tglKembali', 'potongan'].forEach((id) => { $(id).addEventListener('input', jadwalkanPratinjau); $(id).addEventListener('change', jadwalkanPratinjau); });

$('btnSimpanKembali').onclick = async () => {
  const err = validasiKembali(); if (err) return toast(err, 'warning');
  try {
    const r = await api(`/api/peminjaman/${encodeURIComponent(kodeTerpilih)}/kembali`, 'POST', dataKembali());
    modalKembali.hide(); toast(r.message); await muat();
  } catch (e) { toast(e.message, 'danger'); }
};

$('btnLunas').onclick = async () => {
  const p = terpilih(); if (!p) return;
  if (!(await konfirmasi(`Tandai denda ${Rupiah(p.denda)} milik ${p.namaPeminjam} (${p.kodePinjam}) sebagai LUNAS?`, 'Konfirmasi Pelunasan'))) return;
  try { const r = await api(`/api/peminjaman/${encodeURIComponent(p.kodePinjam)}/lunas`, 'POST'); toast(r.message); await muat(); }
  catch (e) { toast(e.message, 'danger'); }
};

$('btnHapus').onclick = async () => {
  const p = terpilih(); if (!p) return;
  if (!(await konfirmasi(`Hapus data peminjaman ${p.kodePinjam}? Tindakan ini tidak dapat dibatalkan.`, 'Konfirmasi Hapus'))) return;
  try { const r = await api('/api/peminjaman/' + encodeURIComponent(p.kodePinjam), 'DELETE'); toast(r.message); kodeTerpilih = null; await muat(); }
  catch (e) { toast(e.message, 'danger'); }
};

renderNavbar('peminjaman');
muat();
