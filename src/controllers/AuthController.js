const bcrypt = require('bcryptjs');
const UserDAO = require('../dao/UserDAO');
const { ValidasiInputException, DuplikatDataException } = require('../models/ValidasiInputException');

const keSesi = (r) => ({
  id: r.id, username: r.username, role: r.role, nama: r.nama_lengkap || r.username, nomorInduk: r.nomor_induk || null
});

class AuthController {
  constructor() { this.userDAO = new UserDAO(); }

  async login(username, password) {
    const user = String(username || '').trim();
    const pass = String(password || '');
    if (!user || !pass) throw new ValidasiInputException('Username dan Password wajib diisi!');
    const row = await this.userDAO.cariByUsername(user);
    const cocok = row ? await bcrypt.compare(pass, row.password_hash) : false;
    if (!cocok) throw new ValidasiInputException('Username atau password salah!', 401);
    return keSesi(row);
  }

  // Registrasi: role SELALU 'peminjam' (tidak bisa dipilih dari browser)
  async daftarPeminjam({ nama, nomorInduk, username, password, konfirmasi }) {
    const n = String(nama || '').trim();
    const ni = String(nomorInduk || '').trim();
    const u = String(username || '').trim();
    const p = String(password || '');
    if (!n) throw new ValidasiInputException('Nama lengkap wajib diisi!');
    if (n.length > 80) throw new ValidasiInputException('Nama lengkap maksimal 80 karakter!');
    if (!ni) throw new ValidasiInputException('NIM/NIP wajib diisi!');
    if (!/^[0-9A-Za-z.\-]{5,20}$/.test(ni)) throw new ValidasiInputException('NIM/NIP tidak valid!');
    if (!/^[A-Za-z0-9_]{4,20}$/.test(u)) throw new ValidasiInputException('Username 4-20 karakter, hanya huruf, angka, dan underscore!');
    if (p.length < 6) throw new ValidasiInputException('Password minimal 6 karakter!');
    if (p.length > 72) throw new ValidasiInputException('Password maksimal 72 karakter!');
    if (konfirmasi !== undefined && p !== String(konfirmasi)) throw new ValidasiInputException('Konfirmasi password tidak sama!');
    if (await this.userDAO.cariByUsername(u)) throw new DuplikatDataException(`Username '${u}' sudah digunakan!`);
    const id = await this.userDAO.buatPeminjam(u, await bcrypt.hash(p, 10), n, ni);
    return { id, username: u, role: 'peminjam', nama: n, nomorInduk: ni };
  }

  async pastikanAdminAda(username, password) {
    await this.userDAO.buatAdminJikaBelumAda(username, await bcrypt.hash(password, 10));
  }
}
module.exports = AuthController;
