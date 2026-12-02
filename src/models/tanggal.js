// Util tanggal KALENDER (tanpa jam) berformat 'YYYY-MM-DD'.
// Perhitungan memakai UTC murni, jadi bebas bug zona waktu / daylight saving.
const BULAN = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
const pad = (n) => String(n).padStart(2, '0');
const HARI_MS = 86400000;

function parse(str) {
  if (typeof str !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(str)) return null;
  const [y, m, d] = str.split('-').map(Number);
  const t = Date.UTC(y, m - 1, d);
  const dt = new Date(t);
  if (dt.getUTCFullYear() !== y || dt.getUTCMonth() !== m - 1 || dt.getUTCDate() !== d) return null; // mis. 2026-02-30
  return t;
}
const valid = (str) => parse(str) !== null;

function hariIni() {
  const n = new Date(); // tanggal lokal server
  return `${n.getFullYear()}-${pad(n.getMonth() + 1)}-${pad(n.getDate())}`;
}
function tambahHari(str, n) {
  const d = new Date(parse(str) + n * HARI_MS);
  return `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())}`;
}
const selisihHari = (a, b) => Math.round((parse(a) - parse(b)) / HARI_MS); // a - b (hari)

module.exports = { valid, hariIni, tambahHari, selisihHari, BULAN };
