# Design — Redesign Menu Latihan

## Intent
Membuat halaman Latihan terasa seperti ruang pengaturan sesi belajar yang terarah: pengguna dapat memilih sumber, mata pelajaran, topik, mode, kesulitan, dan jumlah soal sebelum memulai.

## Product direction
- Product: halaman untuk menyiapkan latihan matematika UTBK secara terkontrol sebelum sesi dimulai.
- Character: fokus, terstruktur, bersahabat.
- World: lembar latihan dan tinta; gunakan putih, netral hangat, dan aksen slate/navy yang sudah menjadi bagian dari Pytago.
- Moments: hierarki rumpun-topik-subtopik dan ringkasan sesi yang benar-benar merangkum pilihan.
- Signature: struktur materi bertingkat dengan garis penghubung ringan dan indikator pilihan yang jelas.

## Audit
- Pilihan sumber, mata pelajaran, topik, mode, kesulitan, dan jumlah soal terpecah dalam beberapa kartu tanpa satu alur visual yang kuat.
- Kartu jumlah soal tidak memiliki label visual meskipun kontrolnya memiliki aria-label.
- Ringkasan desktop berisi rincian yang berguna, tetapi pada mobile rincian disembunyikan dan tindakan dipindahkan ke bilah ringkas.
- Aturan CSS lama untuk halaman ini tersebar di style.css dan saling menimpa. Perubahan baru harus berada pada satu stylesheet yang hanya menargetkan #setup.

## Goals
- Mengelompokkan sumber dan mata pelajaran di area awal, kemudian daftar topik, lalu pengaturan sesi.
- Menampilkan panel ringkasan di samping pada desktop dan tindakan mulai yang mudah dijangkau pada mobile.
- Memperjelas hitungan topik/soal, kontrol folder, pilihan mode, kesulitan, dan jumlah soal.
- Mempertahankan pilihan lengkap, hirarki topik, perilaku folder, dan seluruh ID yang dipakai JavaScript.

## Non-goals
- Tidak mengubah bank soal, algoritma filter, default sesi, autentikasi, navigasi, isi tryout, atau logika mulai sesi.
- Tidak mengubah halaman lain atau sistem desain global.
- Tidak menambah fitur/opsi baru.

## Approaches
1. Memoles kartu lama saja — tidak dipilih karena fragmentasi dan ringkasan mobile tetap tidak terselesaikan.
2. Merapikan struktur visual melalui satu stylesheet khusus #setup, dengan satu label HTML yang hilang — dipilih karena perubahan terlokalisasi, risiko fungsional rendah, dan mudah diverifikasi.
3. Mengubah render path dan JavaScript menjadi komponen baru — tidak dipilih karena tidak diperlukan untuk tujuan visual ini dan menambah risiko pada filter topik/folder.

## Layout decisions
- Desktop: kolom utama untuk konfigurasi, panel Ringkasan Sesi sticky di sisi kanan.
- Kolom utama: kartu Materi & Topik; dua panel pengaturan sejajar untuk Mode/Kesulitan dan Jumlah Soal.
- Dalam kartu Materi & Topik, sumber dan mata pelajaran berada berdampingan; pemilih topik memakai seluruh lebar.
- Mobile: semua panel menjadi satu kolom, pilihan tetap dapat dibaca dan ditekan, ringkasan berubah menjadi action bar ringkas yang tidak menutupi bottom navigation.
- Gunakan Fredoka dan token yang sudah ada: tinta #141413, permukaan putih, netral #F2F0EC/#F4F2ED, garis #EAE7E1, aksen slate #3B556E. Tidak memakai gradien, glow, ornamen, atau animasi dekoratif.

## Accessibility and compatibility
- Tambahkan label visual yang terhubung ke #pilih-jumlah.
- Pertahankan role, aria-label, radio/checkbox, button IDs, dan seluruh data attributes yang digunakan app.js.
- Target sentuh minimal 40–44 px; fokus keyboard harus tetap terlihat.
- Dark mode mengikuti token yang tersedia.
