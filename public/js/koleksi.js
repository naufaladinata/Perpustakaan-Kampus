const LABEL = { Buku: 'ISBN', Jurnal: 'Volume & Nomor', Skripsi: 'Program Studi' };
const ATURAN = {
  Buku: 'Buku: pinjam 7 hari, denda Rp1.000/hari (maks. Rp50.000).',
  Jurnal: 'Jurnal: pinjam 3 hari, denda Rp2.000/hari.',
  Skripsi: 'Skripsi: pinjam 2 hari, denda Rp5.000/hari.'
};
const LAMA = { Buku: 7, Jurnal: 3, Skripsi: 2 };
let daftar = [];
let kodeTerpilih = null;

function setJenis() {
  $('lblInfo').textContent = LABEL[$('jenis').value];
  $('infoAturan').textContent = ATURAN[$('jenis').value];
}

function setMode(kode) {
  kodeTerpilih = kode;
  const ubah = kode !== null;
  $('kodeKoleksi').readOnly = ubah; // kode terkunci saat mode Ubah
  $('btnTambah').disabled = ubah; $('btnUbah').disabled = !ubah; $('btnHapus').disabled = !ubah;
  $('modeLabel').textContent = ubah ? `Mode: Ubah (${kode})` : 'Mode: Tambah';
  $('modeLabel').className = 'badge ms-2 ' + (ubah ? 'bg-warning text-dark' : 'bg-secondary');
}

function bersihkanForm() {
  ['kodeKoleksi', 'judul', 'penulis', 'tahunTerbit', 'infoTambahan'].forEach((id) => { $(id).value = ''; });
  $('jenis').selectedIndex = 0; $('stok').value = 1;
  setJenis(); setMode(null); render();
}

function validasi() {
  if (!$('kodeKoleksi').value.trim()) return 'Kode koleksi tidak boleh kosong!';
  if (!$('judul').value.trim()) return 'Judul koleksi tidak boleh kosong!';
  if (!$('penulis').value.trim()) return 'Penulis tidak boleh kosong!';
  if (!['Buku', 'Jurnal', 'Skripsi'].includes($('jenis').value)) return 'Jenis koleksi harus Buku, Jurnal, atau Skripsi!';
  const th = $('tahunTerbit').value.trim();
  const t = Number(th);
  if (th === '' || !Number.isInteger(t) || t < 1900 || t > new Date().getFullYear()) return 'Tahun terbit tidak valid!';
  const sk = $('stok').value.trim();
  const s = Number(sk);
  if (sk === '' || !Number.isInteger(s) || s < 0 || s > 999) return 'Stok harus berupa angka 0 sampai 999!';
  return null;
}

const payload = () => ({
  kodeKoleksi: $('kodeKoleksi').value, judul: $('judul').value, penulis: $('penulis').value, jenis: $('jenis').value,
  tahunTerbit: $('tahunTerbit').value, infoTambahan: $('infoTambahan').value, stok: $('stok').value
});

async function muat() {
  try { daftar = (await api('/api/koleksi')).data; render(); }
  catch (e) { toast('Gagal memuat koleksi: ' + e.message, 'danger'); }
}

function render() {
  const q = $('cari').value.toLowerCase().trim();
  const j = $('filterJenis').value;
  const rows = daftar.filter((k) => (!j || k.jenis === j) &&
    (!q || [k.kodeKoleksi, k.judul, k.penulis].some((x) => x.toLowerCase().includes(q))));
  $('tbody').innerHTML = rows.length ? rows.map((k) => `
    <tr data-kode="${esc(k.kodeKoleksi)}" class="${k.kodeKoleksi === kodeTerpilih ? 'terpilih' : ''}">
      <td>${esc(k.kodeKoleksi)}</td><td>${esc(k.judul)}</td><td>${esc(k.penulis)}</td>
      <td><span class="badge bg-primary">${esc(k.jenis)}</span></td><td>${k.tahunTerbit}</td>
      <td>${esc(k.infoTambahan) || '-'}</td>
      <td>${k.stok > 0 ? k.stok : '<span class="badge bg-danger">Habis</span>'}</td><td>${k.lamaPinjam} hari</td>
    </tr>`).join('') : '<tr><td colspan="8" class="text-center text-muted py-4">Tidak ada data koleksi.</td></tr>';
}

$('tbody').addEventListener('click', (e) => {
  const tr = e.target.closest('tr[data-kode]'); if (!tr) return;
  const k = daftar.find((x) => x.kodeKoleksi === tr.dataset.kode); if (!k) return;
  $('kodeKoleksi').value = k.kodeKoleksi; $('judul').value = k.judul; $('penulis').value = k.penulis;
  $('jenis').value = k.jenis; $('tahunTerbit').value = k.tahunTerbit; $('infoTambahan').value = k.infoTambahan;
  $('stok').value = k.stok;
  setJenis(); setMode(k.kodeKoleksi); render();
});

async function kirim(aksi) {
  const err = validasi(); if (err) return toast(err, 'warning');
  try {
    const r = aksi === 'tambah'
      ? await api('/api/koleksi', 'POST', payload())
      : await api('/api/koleksi/' + encodeURIComponent(kodeTerpilih), 'PUT', payload());
    toast(r.message); bersihkanForm(); await muat();
  } catch (e) { toast(e.message, 'danger'); }
}
$('btnTambah').onclick = () => kirim('tambah');
$('btnUbah').onclick = () => kirim('ubah');
$('btnHapus').onclick = async () => {
  if (!kodeTerpilih) return toast('Pilih koleksi pada tabel yang ingin dihapus!', 'warning');
  if (!(await konfirmasi(`Apakah Anda yakin ingin menghapus koleksi berkode ${kodeTerpilih}?`, 'Konfirmasi Hapus'))) return;
  try { const r = await api('/api/koleksi/' + encodeURIComponent(kodeTerpilih), 'DELETE'); toast(r.message); bersihkanForm(); await muat(); }
  catch (e) { toast(e.message, 'danger'); }
};
$('btnBersih').onclick = bersihkanForm;
$('jenis').addEventListener('change', setJenis);
$('cari').addEventListener('input', render);
$('filterJenis').addEventListener('change', render);

$('tahunTerbit').max = new Date().getFullYear();
setJenis();
renderNavbar('koleksi');
muat();
