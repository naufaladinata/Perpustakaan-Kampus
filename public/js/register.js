const pesanError = $('pesanError');
const tampilError = (m) => { pesanError.textContent = m; pesanError.classList.remove('d-none'); };

$('tampilPassword').addEventListener('change', (e) => {
  const t = e.target.checked ? 'text' : 'password';
  $('password').type = t; $('konfirmasi').type = t;
});

function validasi() {
  if (!$('nama').value.trim()) return 'Nama lengkap wajib diisi!';
  const ni = $('nomorInduk').value.trim();
  if (!ni) return 'NIM/NIP wajib diisi!';
  if (!/^[0-9A-Za-z.\-]{5,20}$/.test(ni)) return 'NIM/NIP tidak valid!';
  if (!/^[A-Za-z0-9_]{4,20}$/.test($('username').value.trim())) return 'Username 4-20 karakter, hanya huruf, angka, dan underscore!';
  if ($('password').value.length < 6) return 'Password minimal 6 karakter!';
  if ($('password').value !== $('konfirmasi').value) return 'Konfirmasi password tidak sama!';
  return null;
}

$('formDaftar').addEventListener('submit', async (e) => {
  e.preventDefault();
  pesanError.classList.add('d-none');
  const err = validasi(); if (err) return tampilError(err);
  $('btnDaftar').disabled = true;
  try {
    await api('/api/register', 'POST', {
      nama: $('nama').value, nomorInduk: $('nomorInduk').value, username: $('username').value,
      password: $('password').value, konfirmasi: $('konfirmasi').value
    });
    location.href = '/katalog';
  } catch (ex) { tampilError(ex.message); }
  finally { $('btnDaftar').disabled = false; }
});
