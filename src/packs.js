'use strict';
/* One pack per field. The engine knows nothing about warehouses, clinics or factories: everything specific is here.
   unit      what moves            pools   people who serve
   kinds     sorts of unit; share = weight, f = service time factor, route = station ids in order
   stations  n name, s places served at once, sn name of one place, t minutes per unit, cv spread (0 = always the same),
             pool who works there, brk [chance per day, minutes] one place out of order, back [station, chance] sent back once
   rules     type is one of the engine's rule types; the words are the pack's own */
const PACKS = {
  gudang: { id: 'gudang', n: 'Gudang', org: 'Gudang Kalandra, Cikarang', unit: 'truk', Unit: 'Truk', verb: 'selesai dilayani', start: 7, hours: 10, close: 9, arr: 78, arrMax: 160, target: 120, waitCost: 1500,
    profile: [6, 11, 13, 10, 7, 5, 8, 7, 4], brk: [12, 45],
    pools: { satpam: { n: 'Petugas gerbang', c: 2, r: 45000 }, bongkar: { n: 'Tim bongkar', c: 6, r: 55000 }, admin: { n: 'Admin gudang', c: 3, r: 60000 } },
    kinds: [{ id: 'besar', n: 'Truk besar, bongkar', share: 35, f: 1.35, route: ['gerbang', 'timbang', 'dok', 'cek', 'surat'] }, { id: 'kecil', n: 'Truk kecil, bongkar', share: 40, f: .75, route: ['gerbang', 'timbang', 'dok', 'cek', 'surat'] }, { id: 'ambil', n: 'Ambil barang', share: 25, f: .7, route: ['gerbang', 'dok', 'surat'] }],
    stations: [
      { id: 'gerbang', n: 'Gerbang', sn: 'jalur', s: 2, t: 4, cv: .4, pool: 'satpam', d: 'Periksa kendaraan dan surat jalan.' },
      { id: 'timbang', n: 'Timbangan', sn: 'timbangan', s: 1, t: 4, cv: .2, pool: '', brk: [.25, 60], d: 'Timbang berat masuk.' },
      { id: 'dok', n: 'Tempat bongkar', sn: 'dok', s: 6, t: 40, cv: .35, pool: 'bongkar', brk: [.35, 120], d: 'Bongkar atau muat barang dengan forklift.' },
      { id: 'cek', n: 'Pemeriksaan barang', sn: 'meja', s: 2, t: 9, cv: .4, pool: 'admin', back: ['dok', .04], d: 'Cocokkan jumlah dan kondisi barang. Sebagian kecil harus dibongkar ulang.' },
      { id: 'surat', n: 'Surat keluar', sn: 'loket', s: 1, t: 4, cv: .3, pool: 'admin', d: 'Tanda terima dan izin keluar.' }],
    rules: [
      { id: 'janji', type: 'rata', n: 'Janji jam datang', d: 'Pemasok memilih jam kedatangan, jadi truk tidak menumpuk di pagi hari.' },
      { id: 'cepat', type: 'dulu', kind: 'ambil', n: 'Jalur cepat ambil barang', d: 'Truk yang mengambil barang dilayani lebih dulu di setiap titik.' },
      { id: 'gilir', type: 'gilir', n: 'Istirahat bergilir', d: 'Setengah tempat tetap buka saat jam makan, tidak tutup semua.' },
      { id: 'rawat', type: 'rawat', n: 'Perawatan terjadwal', d: 'Forklift dan timbangan diservis di luar jam sibuk, jadi lebih jarang rusak.' }] },
  klinik: { id: 'klinik', n: 'Klinik', org: 'Klinik Sehat Raya, Bandung', unit: 'pasien', Unit: 'Pasien', verb: 'selesai dilayani', start: 8, hours: 9, close: 8, arr: 135, arrMax: 260, target: 75, waitCost: 400,
    profile: [18, 17, 13, 9, 6, 10, 9, 6], brk: [12, 45],
    pools: { depan: { n: 'Petugas pendaftaran', c: 2, r: 40000 }, perawat: { n: 'Perawat', c: 2, r: 65000 }, dokter: { n: 'Dokter', c: 4, r: 250000 }, lab: { n: 'Petugas lab', c: 1, r: 60000 }, apotek: { n: 'Petugas farmasi', c: 2, r: 60000 } },
    kinds: [{ id: 'umum', n: 'Berobat umum', share: 60, f: 1, route: ['daftar', 'awal', 'dokter', 'farmasi', 'kasir'] }, { id: 'kontrol', n: 'Kontrol', share: 25, f: .7, route: ['daftar', 'awal', 'dokter', 'kasir'] }, { id: 'lab', n: 'Dengan lab', share: 15, f: 1.2, route: ['daftar', 'awal', 'lab', 'dokter', 'farmasi', 'kasir'] }],
    stations: [
      { id: 'daftar', n: 'Pendaftaran', sn: 'loket', s: 2, t: 4, cv: .5, pool: 'depan', d: 'Data pasien dan cara bayar.' },
      { id: 'awal', n: 'Periksa awal', sn: 'bilik', s: 2, t: 5, cv: .4, pool: 'perawat', d: 'Tekanan darah, suhu, dan keluhan.' },
      { id: 'lab', n: 'Laboratorium', sn: 'alat', s: 1, t: 13, cv: .3, pool: 'lab', brk: [.15, 60], d: 'Ambil sampel dan tes cepat.' },
      { id: 'dokter', n: 'Ruang dokter', sn: 'ruang', s: 4, t: 12, cv: .5, pool: 'dokter', brk: [.3, 60], d: 'Pemeriksaan dokter. Gangguan di sini berarti satu dokter terlambat.' },
      { id: 'farmasi', n: 'Farmasi', sn: 'loket', s: 2, t: 6, cv: .4, pool: 'apotek', d: 'Siapkan dan jelaskan obat.' },
      { id: 'kasir', n: 'Kasir', sn: 'loket', s: 1, t: 2, cv: .4, pool: 'depan', d: 'Pembayaran dan surat keterangan.' }],
    rules: [
      { id: 'janji', type: 'rata', n: 'Janji temu online', d: 'Pasien memilih jam, jadi pagi tidak terlalu penuh.' },
      { id: 'cepat', type: 'dulu', kind: 'kontrol', n: 'Kontrol didahulukan', d: 'Pasien kontrol dilayani lebih dulu karena pemeriksaannya singkat.' },
      { id: 'gilir', type: 'gilir', n: 'Istirahat bergilir', d: 'Setengah tempat tetap buka saat jam makan siang.' },
      { id: 'bantu', type: 'gabung', pools: ['depan', 'apotek'], n: 'Petugas saling bantu', d: 'Petugas pendaftaran dan farmasi dilatih untuk saling mengisi saat salah satunya penuh.' }] },
  pabrik: { id: 'pabrik', n: 'Pabrik', org: 'Mebel Kayu Lestari, Jepara', unit: 'batch', Unit: 'Batch', verb: 'selesai dikemas', start: 8, hours: 9, close: 7, arr: 34, arrMax: 80, target: 240, waitCost: 900,
    profile: [9, 6, 5, 4, 3, 4, 3], brk: [12, 60],
    pools: { mesin: { n: 'Operator mesin', c: 3, r: 50000 }, rakit: { n: 'Perakit', c: 4, r: 45000 }, cat: { n: 'Tukang cat', c: 2, r: 50000 }, qc: { n: 'Pemeriksa mutu', c: 1, r: 60000 }, kemas: { n: 'Petugas kemas', c: 2, r: 38000 } },
    kinds: [{ id: 'kursi', n: 'Kursi, 10 buah', share: 50, f: .8, route: ['potong', 'rakit', 'cat', 'mutu', 'kemas'] }, { id: 'meja', n: 'Meja, 5 buah', share: 30, f: 1.1, route: ['potong', 'rakit', 'cat', 'mutu', 'kemas'] }, { id: 'rak', n: 'Rak tanpa cat, 10 buah', share: 20, f: 1, route: ['potong', 'rakit', 'mutu', 'kemas'] }],
    stations: [
      { id: 'potong', n: 'Potong kayu', sn: 'mesin', s: 2, t: 22, cv: .2, pool: 'mesin', brk: [.3, 90], d: 'Potong bahan sesuai ukuran.' },
      { id: 'rakit', n: 'Perakitan', sn: 'meja kerja', s: 4, t: 45, cv: .3, pool: 'rakit', d: 'Rakit rangka dan pasang sambungan.' },
      { id: 'cat', n: 'Pengecatan', sn: 'ruang cat', s: 2, t: 34, cv: .15, pool: 'cat', brk: [.2, 60], d: 'Cat dan pengeringan cepat.' },
      { id: 'mutu', n: 'Pemeriksaan mutu', sn: 'meja', s: 1, t: 11, cv: .3, pool: 'qc', back: ['cat', .1], d: 'Satu dari sepuluh batch kembali ke pengecatan.' },
      { id: 'kemas', n: 'Pengemasan', sn: 'meja', s: 2, t: 14, cv: .25, pool: 'kemas', d: 'Bungkus dan beri label.' }],
    rules: [
      { id: 'rata', type: 'rata', n: 'Pesanan dilepas merata', d: 'Batch masuk ke lantai produksi satu per satu, bukan sekaligus di pagi hari.' },
      { id: 'cepat', type: 'dulu', kind: 'kursi', n: 'Kursi didahulukan', d: 'Batch yang paling singkat dikerjakan lebih dulu.' },
      { id: 'gilir', type: 'gilir', n: 'Istirahat bergilir', d: 'Setengah tempat kerja tetap jalan saat istirahat.' },
      { id: 'rawat', type: 'rawat', n: 'Perawatan terjadwal', d: 'Mesin potong dan kompresor diservis sebelum rusak.' }] },
};
