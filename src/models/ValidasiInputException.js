// Custom exception -> dikembalikan sebagai JSON { success:false, message }
class ValidasiInputException extends Error {
  constructor(pesan, status = 400) { super(pesan); this.name = 'ValidasiInputException'; this.status = status; }
}
class DataTidakDitemukanException extends ValidasiInputException {
  constructor(pesan) { super(pesan, 404); this.name = 'DataTidakDitemukanException'; }
}
class DuplikatDataException extends ValidasiInputException {
  constructor(pesan) { super(pesan, 409); this.name = 'DuplikatDataException'; }
}
module.exports = { ValidasiInputException, DataTidakDitemukanException, DuplikatDataException };
