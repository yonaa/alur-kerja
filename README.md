# AlurKerja

Lihat di titik mana pekerjaan paling lama menunggu, lalu coba perubahannya di layar sebelum mencobanya di lapangan.

**[Perkenalan](https://yonaa.github.io/alur-kerja/)** · **[Buka demo](https://yonaa.github.io/alur-kerja/demo/)**

Satu mesin hitung dipakai untuk banyak bidang. Yang berbeda hanya paket datanya: nama, rute, waktu layanan, petugas, dan aturan.

| Paket | Yang bergerak | Contoh titik layanan |
|---|---|---|
| Gudang | Truk | Gerbang, timbangan, tempat bongkar |
| Klinik | Pasien | Pendaftaran, dokter, farmasi |
| Pabrik | Batch | Potong, rakit, cat, periksa mutu |
| Buatan sendiri | Bebas | Dibuat di halaman Data, atau dibuka dari file |

## Yang bisa dilakukan
- Mengubah jumlah tempat, petugas, waktu layanan, dan jumlah kedatangan.
- Menyalakan aturan kerja, misalnya janji jam datang atau istirahat bergilir.
- Membandingkan dua rencana: waktu tunggu, ketepatan, upah, dan biaya.
- Mendapat saran perubahan kecil yang paling banyak mengurangi waktu tunggu.
- Membuat bidang sendiri, lalu mengunduh atau membuka paketnya sebagai file.

## Cara menghitungnya
Simulasi antrean per kejadian. Setiap unit mengikuti rutenya dan menunggu bila tempat atau petugasnya penuh. Hasilnya rata-rata 20 hari. Semua rencana menghadapi kedatangan yang sama, jadi bedanya berasal dari perubahan yang dibuat.

Belum dihitung: orang yang pulang karena terlalu lama menunggu, lembur, dan waktu pindah antar titik. Untuk usaha sungguhan, waktu layanan perlu diisi dari catatan lapangan.

## Kode
`src/packs.js` berisi paket data, `src/engine.js` mesin hitung, `src/app.js` tampilan. Tidak ada server dan tidak ada library. Data tersimpan di browser.

```sh
./build.sh                 # membuat demo/index.html
node engine-test.js        # hitungan, termasuk dibandingkan dengan teori antrean
node smoke.js              # klik di semua halaman (perlu jsdom)
node smoke-density.js      # kerapatan tampilan (perlu jsdom)
```

Semua usaha dan angkanya fiktif.
