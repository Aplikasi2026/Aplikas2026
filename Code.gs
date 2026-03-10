/**
 * KONFIGURASI UTAMA
 */
const SPREADSHEET_ID = '1XGjbPI7_P8KyM7WJOeM1YZCuIO4eqyy6aZ_-m8DSbBU';

function doGet() {
  return HtmlService.createTemplateFromFile('index')
    .evaluate()
    .setTitle('E-SPP SDIT Muhammadiyah')
    .setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL)
    .addMetaTag('viewport', 'width=device-width, initial-scale=1, maximum-scale=1, user-scalable=no');
}

/**
 * Mendapatkan atau membuat sheet jika belum ada
 */
function getSheet(name) {
  const ss = SpreadsheetApp.openById(SPREADSHEET_ID);
  let sheet = ss.getSheetByName(name);
  if (!sheet) {
    sheet = ss.insertSheet(name);
    if (name === "DataSiswa") {
      sheet.appendRow(["NIS", "Nama", "Kelas", "SPP"]);
    } else if (name === "LogTransaksi") {
      // Header sesuai urutan kolom pada Gambar 4
      sheet.appendRow(["Tanggal Input", "NIS", "Nama", "Jenis/Bulan", "Tahun", "Jumlah", "Tgl Transaksi"]);
    }
  }
  return sheet;
}

/**
 * Mengambil database siswa
 */
function getDataSiswa() {
  try {
    const sheet = getSheet("DataSiswa");
    const values = sheet.getDataRange().getValues();
    if (values.length <= 1) return []; 
    values.shift(); 
    return values.map(row => ({
      nis: row[0] ? row[0].toString() : "",
      nama: row[1] ? row[1].toString() : "",
      kelas: row[2] ? row[2].toString() : "",
      spp: row[3] || 0
    }));
  } catch (e) { return []; }
}

/**
 * Mengambil riwayat transaksi master
 * Diperbarui agar pemetaan kolom sesuai dengan LogTransaksi
 */
function getDataTransaksi() {
  try {
    const sheet = getSheet("LogTransaksi");
    const values = sheet.getDataRange().getValues();
    if (values.length <= 1) return [];
    values.shift(); 
    
    // Urutan kolom harus pas: [0]Waktu, [1]NIS, [2]Nama, [3]Jenis, [4]Tahun, [5]Jumlah
    return values.reverse().map(row => ({
      tgl: row[0] instanceof Date ? Utilities.formatDate(row[0], "GMT+7", "dd/MM/yyyy HH:mm") : row[0],
      nis: row[1] ? row[1].toString().trim() : "", // Tambahkan .trim() untuk membuang spasi liar
      nama: row[2] ? row[2].toString() : "",
      bulan: row[3] || "", 
      tahun: row[4] || "",
      jumlah: row[5] || 0,
      tgl_bayar: row[6] || ""
    }));
  } catch (e) { return []; }
}

/**
 * Menyimpan transaksi ke sheet kategori dan sheet master
 */
function tambahTransaksi(data) {
  try {
    const ss = SpreadsheetApp.openById(SPREADSHEET_ID);
    
    // 1. Simpan ke Sheet Kategori Spesifik (Contoh: "Renang" sesuai Gambar 2)
    const specificSheetName = data.jenis;
    let specSheet = ss.getSheetByName(specificSheetName);
    if (!specSheet) {
      specSheet = ss.insertSheet(specificSheetName);
      specSheet.appendRow(["Waktu Input", "Tgl Transaksi", "NIS", "Nama", "Tahun", "Jumlah"]);
    }
    specSheet.appendRow([new Date(), data.tanggal, data.nis, data.nama, data.tahun, data.jumlah]);

    // 2. Simpan ke LogTransaksi (Master Database)
    const logSheet = getSheet("LogTransaksi");
    logSheet.appendRow([
      new Date(), 
      data.nis, 
      data.nama, 
      data.jenis, 
      data.tahun, 
      data.jumlah, // Nominal yang diinput manual (Gambar 2)
      data.tanggal
    ]);
    return true;
  } catch (e) {
    throw new Error("Gagal: " + e.message);
  }
}