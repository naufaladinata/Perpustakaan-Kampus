const pesanError = $('pesanError');
const tampilError = (m) => { pesanError.textContent = m; pesanError.classList.remove('d-none'); };

$('tampilPassword').addEventListener('change', (e) => { $('password').type = e.target.checked ? 'text' : 'password'; });
$('btnReset').addEventListener('click', () => {
  $('username').value = ''; $('password').value = '';
  $('tampilPassword').checked = false; $('password').type = 'password';
  pesanError.classList.add('d-none'); $('username').focus();
});

$('formLogin').addEventListener('submit', async (e) => {
  e.preventDefault();
  pesanError.classList.add('d-none');
  const username = $('username').value.trim(), password = $('password').value;
  if (!username || !password) return tampilError('Username dan Password wajib diisi!');
  $('btnLogin').disabled = true;
  try {
    const r = await api('/api/login', 'POST', { username, password });
    location.href = r.data.role === 'admin' ? '/koleksi' : '/katalog';
  } catch (err) { tampilError(err.message); }
  finally { $('btnLogin').disabled = false; }
});
