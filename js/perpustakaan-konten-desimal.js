(function () {
  'use strict';

  window.NalarineModuleContent = window.NalarineModuleContent || {};
  window.NalarineModuleContent.desimal = {
    summary: 'Memahami desimal sebagai cara menuliskan bilangan berbasis sepuluh, membaca nilai tempat, membandingkan dan membulatkan nilai, serta melakukan operasi hitung dalam berbagai konteks.',
    objectives: 'Setelah mempelajari modul ini, kamu dapat menjelaskan hubungan desimal dengan pecahan berpenyebut 10, 100, dan 1.000; membaca nilai setiap digit; memahami fungsi nol; menempatkan dan membandingkan desimal; mengubah pecahan menjadi desimal dan sebaliknya; membulatkan bilangan; melakukan penjumlahan, pengurangan, perkalian, dan pembagian desimal; serta menilai kewajaran hasil perhitungan.',
    prerequisite: 'Sebaiknya kamu sudah memahami nilai tempat bilangan cacah, operasi hitung dasar, dan makna pecahan. Terutama, pahami bahwa satu keseluruhan dapat dibagi menjadi sepuluh bagian sama besar, lalu setiap bagian dapat dibagi lagi menjadi sepuluh bagian yang lebih kecil.',
    html: String.raw`
<div class="pl-article-intro">
  <p>Bayangkan kamu mengukur panjang sebuah pensil. Panjangnya ternyata lebih dari 14 sentimeter, tetapi belum mencapai 15 sentimeter. Menuliskan panjangnya sebagai 14 sentimeter saja belum cukup teliti. Kita membutuhkan bilangan yang dapat menyatakan bagian di antara dua bilangan bulat.</p>
  <p>Di sinilah desimal digunakan. Penulisan 14,6 sentimeter berarti panjang pensil itu 14 sentimeter dan 6 persepuluh sentimeter. Angka 6 di belakang koma bukan angka tambahan tanpa arti. Posisinya menunjukkan ukuran bagian yang sedang kita hitung.</p>
  <p>Desimal bukan jenis bilangan yang terpisah dari pecahan. Keduanya dapat menyatakan nilai yang sama dengan cara penulisan berbeda. Misalnya, 0,5 sama dengan \\(\frac{5}{10}\\), yang juga sama dengan \\(\frac{1}{2}\\). Perbedaannya terletak pada cara kita menuliskan nilai tersebut.</p>
  <p>Kita akan mempelajari desimal dari dasar: bagaimana sistem nilai tempat bekerja, mengapa nol bisa mengubah nilai ketika diletakkan di posisi yang berbeda, bagaimana menentukan posisi desimal pada garis bilangan, serta bagaimana operasi hitung desimal sebenarnya mengikuti gagasan yang sudah kita kenal dari bilangan bulat dan pecahan.</p>
</div>

<section id="pl-desimal-kebutuhan">
  <h3>1. Mengapa kita membutuhkan desimal?</h3>
  <p>Bilangan bulat sangat baik untuk menghitung benda yang utuh. Kita dapat menyebut ada 3 buku, 12 kursi, atau 25 siswa. Namun, pengukuran tidak selalu menghasilkan bilangan bulat. Tinggi sebuah benda bisa berada di antara 20 dan 21 sentimeter. Waktu tempuh bisa lebih dari 5 menit, tetapi kurang dari 6 menit. Massa sebuah benda juga dapat berada di antara dua angka pada timbangan.</p>
  <p>Pecahan sudah memberi kita cara untuk menuliskan bagian dari satu keseluruhan. Desimal menawarkan cara lain yang sangat teratur: satu keseluruhan dibagi menjadi sepuluh bagian, lalu bagian itu dapat dibagi lagi menjadi sepuluh bagian, dan seterusnya.</p>
  <p>Misalnya, satu meter terdiri atas 100 sentimeter. Jika satu meter dibagi menjadi sepuluh bagian sama panjang, setiap bagian adalah 10 sentimeter atau \\(\frac{1}{10}\\) meter. Jika satu bagian itu dibagi lagi menjadi sepuluh bagian, setiap bagian kecil bernilai \\(\frac{1}{100}\\) meter, yaitu satu sentimeter.</p>
  <p>Desimal memudahkan kita menuliskan ukuran seperti 0,1 meter, 0,01 meter, atau 1,25 meter tanpa harus selalu menggunakan bentuk pecahan. Sistem ini sangat berguna dalam pengukuran, perhitungan, sains, teknologi, dan kegiatan sehari-hari.</p>
  <p>Jadi, desimal tidak hanya muncul dalam harga barang. Justru pengukuran panjang, massa, volume, dan waktu membantu kita melihat bahwa desimal merupakan cara umum untuk menyatakan besaran yang tidak selalu utuh.</p>
</section>

<section id="pl-desimal-sistem">
  <h3>2. Desimal merupakan perluasan sistem bilangan berbasis sepuluh</h3>
  <p>Dalam sistem bilangan yang kita gunakan, setiap posisi di sebelah kiri bernilai sepuluh kali posisi di sebelah kanannya. Pada bilangan 4.582, angka 4 menempati ribuan, angka 5 menempati ratusan, angka 8 menempati puluhan, dan angka 2 menempati satuan.</p>
  <p>Prinsip yang sama berlanjut ke sebelah kanan satuan. Bedanya, setiap posisi di sebelah kanan bernilai sepersepuluh dari posisi di sebelah kirinya. Setelah satuan, kita mengenal persepuluhan, perseratusan, perseribuan, dan seterusnya.</p>
  <p>Hubungan antartempat dapat dituliskan sebagai berikut:</p>
  \[
  1 = 10\times0{,}1
  = 100\times0{,}01
  = 1.000\times0{,}001
  \]
  <p>Satu satuan dapat dibagi menjadi 10 persepuluhan. Satu persepuluhan dapat dibagi menjadi 10 perseratusan. Satu perseratusan dapat dibagi menjadi 10 perseribuan. Pola pembagian sepuluh ini terus berlanjut.</p>
  <p>Itulah alasan sistem ini disebut sistem desimal atau sistem berbasis sepuluh. Kata desimal berkaitan dengan sepuluh. Nilai tempat di sebelah kanan satuan merupakan pecahan satuan yang penyebutnya berupa pangkat sepuluh.</p>
  <p>Perhatikan bahwa tanda koma hanya menjadi pemisah antara bagian bilangan bulat dan bagian pecahan desimal. Tanda koma itu sendiri bukan nilai tempat. Digit di sebelah kiri koma menunjukkan satuan dan kelipatannya; digit di sebelah kanan menunjukkan bagian dari satu satuan.</p>
</section>

<section id="pl-desimal-nilai-tempat">
  <h3>3. Membaca nilai tempat pada bilangan desimal</h3>
  <p>Perhatikan bilangan 12,345. Setiap digit mempunyai nilai berbeda karena menempati posisi yang berbeda. Angka 1 berarti satu puluhan, angka 2 berarti dua satuan, angka 3 berarti tiga persepuluhan, angka 4 berarti empat perseratusan, dan angka 5 berarti lima perseribuan.</p>
  <figure class="pl-web-visual">
    <img src="https://upload.wikimedia.org/wikipedia/commons/3/33/Decimal_Place_Value_Chart_%28emphasizing_the_One%27s_Column%29.jpg" alt="Bagan nilai tempat bilangan yang menunjukkan hubungan posisi satuan, persepuluhan, perseratusan, dan seterusnya" loading="lazy" decoding="async">
    <figcaption>Bagan ini menempatkan satuan sebagai titik acuan. Setiap posisi ke kanan bernilai sepersepuluh dari posisi sebelumnya. Ilustrasi: GregWelch8, CC0 1.0.</figcaption>
  </figure>
  <p>Nilai setiap digit dapat dituliskan sebagai penjumlahan:</p>
  \[
  12{,}345
  = 10 + 2 + 0{,}3 + 0{,}04 + 0{,}005
  \]
  <p>Untuk membantu membacanya, perhatikan nama dan nilai tempat berikut.</p>
  <div class="pl-place-table-wrap">
    <table class="pl-place-table">
      <thead><tr><th>Posisi</th><th>Nilai satu digit 1</th><th>Nama nilai tempat</th></tr></thead>
      <tbody>
        <tr><td>Satuan</td><td>1</td><td>Satu</td></tr>
        <tr><td>Di kanan satuan</td><td>0,1</td><td>Sepersepuluh / persepuluhan</td></tr>
        <tr><td>Dua tempat di kanan satuan</td><td>0,01</td><td>Seperseratus / perseratusan</td></tr>
        <tr><td>Tiga tempat di kanan satuan</td><td>0,001</td><td>Seperseribu / perseribuan</td></tr>
        <tr><td>Empat tempat di kanan satuan</td><td>0,0001</td><td>Sepersepuluh ribu</td></tr>
      </tbody>
    </table>
  </div>
  <p>Nama bilangan biasanya mengikuti posisi digit paling kanan yang masih memiliki nilai. Karena digit terakhir pada 12,345 berada di tempat perseribuan, bilangan itu dapat dibaca sebagai dua belas dan tiga ratus empat puluh lima perseribu.</p>
  <p>Jangan membaca 12,345 sebagai “dua belas koma tiga empat lima” ketika sedang menjelaskan nilainya. Cara membaca digit satu per satu memang berguna saat menyebut kode atau nomor, tetapi untuk memahami nilai matematika, kita perlu mengenali bahwa 345 di belakang koma berarti 345 perseribu.</p>
</section>

<section id="pl-desimal-nol">
  <h3>4. Mengapa nol di belakang dan di tengah memiliki arti berbeda?</h3>
  <p>Nol berfungsi sebagai penanda tempat. Ia dapat menjaga agar digit lain tetap berada pada posisi yang benar, meskipun pada posisi tersebut tidak ada nilai yang dihitung.</p>
  <p>Bandingkan 0,7 dengan 0,07. Pada 0,7, angka 7 menempati posisi persepuluhan sehingga nilainya tujuh persepuluh. Pada 0,07, angka 7 berada dua tempat di kanan satuan sehingga nilainya tujuh perseratus. Karena itu:</p>
  \[
  0{,}7 = \frac{7}{10}
  \qquad\text{sedangkan}\qquad
  0{,}07 = \frac{7}{100}
  \]
  <p>Nol di antara koma dan angka 7 pada 0,07 bukan hiasan. Nol itu menjaga posisi 7 agar tetap di perseratusan. Jika nol tersebut dihapus, nilainya berubah sepuluh kali lebih besar.</p>
  <p>Sebaliknya, nol yang ditambahkan di ujung kanan bagian desimal tidak mengubah nilai bilangan:</p>
  \[
  0{,}5 = 0{,}50 = 0{,}500
  \]
  <p>Ketiganya sama dengan setengah. Menambahkan nol di ujung kanan berarti membagi satuan menjadi bagian yang lebih kecil sekaligus menghitung lebih banyak bagian dengan perbandingan yang sama. Lima persepuluh sama dengan lima puluh perseratus.</p>
  <p>Namun, kebiasaan ini tidak berlaku untuk nol yang berada di awal atau di tengah angka desimal. Misalnya, 0,05 tidak sama dengan 0,5; 2,05 tidak sama dengan 2,5; dan 0,004 tidak sama dengan 0,04.</p>
  <p>Pada pengukuran, nol di akhir juga bisa menyampaikan ketelitian pencatatan. Panjang 2,3 meter dan 2,30 meter mempunyai nilai yang sama, tetapi penulisan 2,30 meter dapat menunjukkan bahwa pengukuran dicatat sampai ketelitian perseratus meter. Nilainya sama, informasi ketelitiannya dapat berbeda.</p>
</section>

<section id="pl-desimal-pecahan">
  <h3>5. Menghubungkan desimal dengan pecahan</h3>
  <p>Setiap bilangan desimal yang berhenti dapat ditulis sebagai pecahan dengan penyebut 10, 100, 1.000, dan seterusnya. Banyaknya digit di belakang koma menunjukkan penyebut yang digunakan.</p>
  <div class="pl-place-table-wrap">
    <table class="pl-place-table">
      <thead><tr><th>Desimal</th><th>Bentuk pecahan</th><th>Makna</th></tr></thead>
      <tbody>
        <tr><td>0,4</td><td>\\(\frac{4}{10}\\)</td><td>Empat persepuluh</td></tr>
        <tr><td>0,27</td><td>\\(\frac{27}{100}\\)</td><td>Dua puluh tujuh perseratus</td></tr>
        <tr><td>0,125</td><td>\\(\frac{125}{1.000}\\)</td><td>Seratus dua puluh lima perseribu</td></tr>
        <tr><td>2,35</td><td>\\(2\frac{35}{100}\\)</td><td>Dua satuan dan tiga puluh lima perseratus</td></tr>
      </tbody>
    </table>
  </div>
  <p>Untuk mengubah 0,36 menjadi pecahan, ada dua digit di belakang koma. Jadi, penyebut awalnya 100:</p>
  \[
  0{,}36 = \frac{36}{100} = \frac{9}{25}
  \]
  <p>Pecahan terakhir merupakan bentuk paling sederhana. Pembilang dan penyebut sama-sama dibagi 4. Nilainya tetap sama karena kita membagi keduanya dengan faktor yang sama.</p>
  <h4>Mengubah pecahan menjadi desimal</h4>
  <p>Untuk mengubah pecahan menjadi desimal, kita dapat membagi pembilang dengan penyebut. Misalnya:</p>
  \[
  \frac{3}{4}=3\div4=0{,}75
  \]
  <p>Karena pembagian 3 oleh 4 tidak menghasilkan bilangan bulat, kita dapat menambahkan nol di belakang koma dan melanjutkan pembagian. Hasilnya 0,75.</p>
  <p>Tidak semua pecahan menghasilkan desimal yang berhenti. Satu per tiga menghasilkan 0,333... dengan angka 3 yang terus berulang. Nilai seperti ini disebut desimal berulang. Pecahan \\(\frac{1}{6}\\), misalnya, menghasilkan 0,1666... . Tiga titik menunjukkan bahwa pola angka tersebut berlanjut tanpa akhir.</p>
  <p>Untuk pecahan yang sudah disederhanakan, desimalnya berhenti jika penyebut hanya mempunyai faktor prima 2 dan 5. Contohnya, penyebut 20 dapat ditulis sebagai \\(2^2\times5\\), sehingga pecahan berpenyebut 20 dapat diubah menjadi desimal yang berhenti. Jika penyebut mengandung faktor prima lain, hasilnya akan berulang.</p>
</section>

<section id="pl-desimal-garis">
  <h3>6. Menempatkan desimal pada garis bilangan</h3>
  <p>Garis bilangan menunjukkan bahwa desimal memiliki posisi yang pasti. Nilai 0,4 berada di antara 0 dan 1. Jika jarak dari 0 ke 1 dibagi menjadi sepuluh bagian sama panjang, 0,4 berada pada tanda keempat setelah nol.</p>
  <p>Setiap langkah di antara dua tanda berurutan bernilai 0,1. Dengan demikian, 0,3 berada di sebelah kiri 0,4, sedangkan 0,5 berada di sebelah kanannya. Semakin ke kanan, nilai bilangan semakin besar.</p>
  <p>Untuk menempatkan 0,43, kita perlu memperbesar satu interval persepuluhan. Jarak dari 0,4 ke 0,5 dapat dibagi lagi menjadi sepuluh bagian sama panjang. Setiap bagian kecil bernilai 0,01. Nilai 0,43 berada tiga langkah perseratus setelah 0,4.</p>
  <p>Gagasan ini dapat dilanjutkan ke perseribuan. Jarak antara 0,43 dan 0,44 dapat dibagi menjadi sepuluh bagian lagi. Setiap bagian bernilai 0,001. Semakin banyak tempat desimal, semakin teliti posisi yang dapat kita nyatakan.</p>
  <figure class="pl-web-visual">
    <img src="https://upload.wikimedia.org/wikipedia/commons/6/60/Number_line_method.svg" alt="Garis bilangan yang menampilkan urutan posisi bilangan pada satu garis" loading="lazy" decoding="async">
    <figcaption>Garis bilangan oleh Phlsph7, CC0 1.0. Interval antara dua bilangan dapat dibagi lagi menjadi sepuluh bagian untuk menandai persepuluhan, perseratusan, dan nilai yang lebih teliti.</figcaption>
  </figure>
  <p>Garis bilangan juga membantu memahami desimal yang lebih besar dari 1. Bilangan 2,6 berada di antara 2 dan 3, sedangkan 12,6 berada di antara 12 dan 13. Bagian di belakang koma menunjukkan pecahan dari satu satuan pada posisi bilangan bulat tersebut.</p>
  <p>Jangan menganggap angka di belakang koma sebagai deretan bilangan baru yang terpisah. 0,8 bukan “delapan” yang ditempel setelah koma. Nilainya delapan persepuluh, sehingga berada lebih dekat ke 1 daripada ke 0.</p>
</section>

<section id="pl-desimal-banding">
  <h3>7. Membandingkan dan mengurutkan bilangan desimal</h3>
  <p>Untuk membandingkan dua desimal positif, mulailah dari bagian bilangan bulatnya. Jika bagian bulat berbeda, bilangan dengan bagian bulat lebih besar otomatis memiliki nilai lebih besar. Jika bagian bulat sama, bandingkan digit desimal dari kiri ke kanan: persepuluhan terlebih dahulu, lalu perseratusan, kemudian perseribuan.</p>
  <p>Misalnya, bandingkan 3,5 dengan 3,458. Bagian bulat keduanya sama-sama 3. Agar mudah dibandingkan, tulis 3,5 sebagai 3,500. Sekarang kita dapat membandingkan bagian desimalnya: 500 perseribu lebih besar daripada 458 perseribu.</p>
  \[
  3{,}500 > 3{,}458
  \]
  <p>Contoh lain adalah 4,08 dan 4,8. Tulis 4,8 sebagai 4,80. Karena 8 perseratus lebih kecil daripada 80 perseratus, maka 4,08 lebih kecil daripada 4,8.</p>
  \[
  4{,}08 < 4{,}80
  \]
  <p>Menambahkan nol di ujung kanan membantu menyamakan banyaknya tempat desimal tanpa mengubah nilai. Setelah itu, kita membandingkan digit sesuai posisinya, bukan sekadar menghitung berapa banyak digit yang dimiliki.</p>
  <h4>Bagaimana dengan bilangan negatif?</h4>
  <p>Untuk bilangan negatif, urutannya berlawanan dengan besar nilai mutlaknya. Misalnya, −0,8 lebih kecil daripada −0,3 karena −0,8 berada lebih jauh ke kiri pada garis bilangan. Jadi, jangan menggunakan aturan membandingkan bilangan positif tanpa memperhatikan tanda negatif.</p>
</section>

<section id="pl-desimal-pembulatan">
  <h3>8. Membulatkan desimal untuk mendapatkan perkiraan</h3>
  <p>Pembulatan digunakan ketika kita membutuhkan nilai pendekatan, bukan seluruh digit yang tersedia. Saat memperkirakan panjang, waktu, atau hasil perhitungan, kita dapat membulatkan sampai satuan, persepuluhan, atau perseratusan terdekat.</p>
  <p>Untuk membulatkan ke suatu nilai tempat, perhatikan digit tepat di sebelah kanannya. Jika digit itu 0, 1, 2, 3, atau 4, digit yang dipertahankan tetap. Jika digit itu 5, 6, 7, 8, atau 9, digit yang dipertahankan naik satu. Setelah itu, digit di sebelah kanan dihilangkan dari hasil pembulatan.</p>
  <h4>Contoh membulatkan ke perseratusan</h4>
  <p>Bilangan 7,346 akan dibulatkan ke perseratusan terdekat. Digit perseratusannya adalah 4, sedangkan digit di sebelah kanannya adalah 6. Karena 6 lebih besar atau sama dengan 5, angka 4 naik menjadi 5.</p>
  \[
  7{,}346 \approx 7{,}35
  \]
  <p>Bandingkan dengan 7,342. Digit perseratusannya tetap 4 karena digit berikutnya adalah 2. Jadi, pembulatannya menjadi 7,34.</p>
  \[
  7{,}342 \approx 7{,}34
  \]
  <p>Simbol \\(\approx\\) berarti “kira-kira sama dengan”, bukan sama persis. Pembulatan mengubah nilai menjadi pendekatan yang lebih sederhana. Karena itu, kita perlu tahu seberapa teliti hasil yang dibutuhkan sebelum menentukan tempat pembulatannya.</p>
  <p>Garis bilangan dapat digunakan untuk memeriksa hasil. Bilangan 2,72 lebih dekat ke 3 daripada ke 2, sehingga pembulatan ke satuan terdekat adalah 3. Untuk pembulatan ke persepuluhan, 2,72 lebih dekat ke 2,7 daripada ke 2,8, sehingga hasilnya 2,7.</p>
</section>

<section id="pl-desimal-tambah-kurang">
  <h3>9. Penjumlahan dan pengurangan desimal</h3>
  <p>Penjumlahan dan pengurangan desimal mengikuti prinsip yang sama seperti operasi pada bilangan bulat: kita hanya boleh menjumlahkan atau mengurangkan nilai tempat yang sejenis. Satuan harus disejajarkan dengan satuan, persepuluhan dengan persepuluhan, dan perseratusan dengan perseratusan.</p>
  <p>Karena itu, ketika menuliskan perhitungan secara bersusun, sejajarkan tanda koma. Jika banyak digit di belakang koma berbeda, tambahkan nol di ujung kanan agar nilai tempat yang bersesuaian terlihat jelas.</p>
  <h4>Contoh penjumlahan</h4>
  \[
  \begin{array}{r}
  12{,}40\\\\
  \phantom{0}+\\;3{,}75\\\\
  \hline
  16{,}15
  \end{array}
  \]
  <p>Bilangan 12,4 ditulis sebagai 12,40. Penambahan nol tidak mengubah nilainya, tetapi membuat kolom perseratusan sejajar. Hasilnya adalah 16,15.</p>
  <h4>Contoh pengurangan</h4>
  \[
  14{,}20 - 3{,}75 = 10{,}45
  \]
  <p>Menulis 14,2 sebagai 14,20 membantu kita meminjam dari tempat yang benar ketika melakukan pengurangan bersusun. Prinsipnya tetap sama seperti pengurangan bilangan cacah, tetapi sekarang setiap kolom mewakili satuan yang lebih kecil.</p>
  <p>Kesalahan yang sering terjadi adalah menyusun angka dari kanan tanpa memperhatikan posisi koma. Misalnya, menempatkan angka satuan pada kolom perseratusan akan mengubah nilai yang sedang dihitung. Menyejajarkan koma adalah cara untuk memastikan setiap digit berada di tempat yang tepat.</p>
</section>

<section id="pl-desimal-perkalian">
  <h3>10. Perkalian desimal</h3>
  <p>Perkalian desimal lebih mudah dipahami jika kita menghubungkannya dengan perkalian pecahan. Contohnya, 0,3 sama dengan tiga persepuluh, sedangkan 0,7 sama dengan tujuh persepuluh.</p>
  \[
  0{,}3\times0{,}7
  = \frac{3}{10}\times\frac{7}{10}
  = \frac{21}{100}
  = 0{,}21
  \]
  <p>Hasilnya adalah 21 perseratus, bukan 21 persepuluh. Dua bilangan yang masing-masing memiliki satu digit di belakang koma menghasilkan dua tempat desimal pada perkalian ini, karena persepuluhan dikalikan persepuluhan menghasilkan perseratusan.</p>
  <h4>Contoh dengan bilangan lebih dari satu</h4>
  \[
  1{,}2\times0{,}3
  = \frac{12}{10}\times\frac{3}{10}
  = \frac{36}{100}
  = 0{,}36
  \]
  <p>Setelah memahami maknanya, kita dapat memakai prosedur yang lebih cepat. Kalikan digit seolah-olah bilangan bulat. Kemudian, hitung jumlah seluruh digit di belakang koma pada kedua faktor. Tempatkan koma pada hasil sehingga jumlah tempat desimalnya sesuai.</p>
  <p>Misalnya, 2,4 memiliki satu tempat desimal dan 1,25 memiliki dua tempat desimal. Hasil perkaliannya harus memiliki tiga tempat desimal:</p>
  \[
  2{,}4\times1{,}25 = 3{,}000 = 3
  \]
  <p>Perkalian dengan 10, 100, atau 1.000 juga mengikuti nilai tempat. Mengalikan 2,35 dengan 10 menghasilkan 23,5 karena setiap digit berpindah satu posisi ke nilai tempat yang sepuluh kali lebih besar. Koma tampak bergeser ke kanan, tetapi yang sebenarnya berubah adalah nilai tempat digit-digitnya.</p>
</section>

<section id="pl-desimal-pembagian-bulat">
  <h3>11. Membagi desimal dengan bilangan bulat</h3>
  <p>Pembagian desimal dengan bilangan bulat dapat dimaknai sebagai membagi sejumlah bagian desimal ke dalam beberapa kelompok sama banyak. Misalnya, 0,8 dibagi menjadi empat bagian sama besar. Setiap bagian bernilai 0,2.</p>
  \[
  0{,}8\div4=0{,}2
  \]
  <p>Perhatikan bahwa delapan persepuluh dibagi empat menghasilkan dua persepuluh. Nilai tempat pada hasil tetap dipertahankan. Hal ini sama seperti membagi 8 satuan menjadi empat kelompok, hanya saja unit yang dihitung sekarang adalah persepuluhan.</p>
  <p>Contoh lain adalah 0,12 dibagi 3. Bilangan 0,12 sama dengan 12 perseratus. Jika dibagi menjadi tiga bagian sama besar, setiap bagian berisi empat perseratus.</p>
  \[
  0{,}12\div3=0{,}04
  \]
  <p>Dalam pembagian bersusun, tanda koma pada hasil ditempatkan sejajar secara vertikal dengan tanda koma pada bilangan yang dibagi. Jika pembagian perlu dilanjutkan, nol dapat ditambahkan di ujung kanan bilangan desimal tanpa mengubah nilainya.</p>
</section>

<section id="pl-desimal-pembagian-desimal">
  <h3>12. Membagi desimal dengan desimal</h3>
  <p>Ketika pembaginya berupa desimal, kita dapat mengubahnya menjadi bilangan bulat. Caranya adalah mengalikan bilangan yang dibagi dan pembagi dengan pangkat sepuluh yang sama. Karena kedua bilangan dikalikan dengan faktor yang sama, hasil pembagian tidak berubah.</p>
  <p>Misalnya:</p>
  \[
  4{,}2\div0{,}6
  = 42\div6
  = 7
  \]
  <p>Bilangan 0,6 dikalikan 10 menjadi 6. Agar nilai pembagian tetap sama, 4,2 juga harus dikalikan 10 menjadi 42. Sekarang pembaginya sudah berupa bilangan bulat, sehingga pembagian lebih mudah dilakukan.</p>
  <p>Contoh lain memperlihatkan bahwa membagi dengan bilangan yang lebih kecil dari 1 dapat menghasilkan nilai yang lebih besar:</p>
  \[
  0{,}8\div0{,}2=8\div2=4
  \]
  <p>Hasilnya 4 karena kita sedang mencari berapa banyak kelompok berukuran 0,2 yang dapat dibentuk dari 0,8. Ada empat kelompok. Jangan menganggap hasil pembagian selalu lebih kecil daripada bilangan yang dibagi; hasilnya bergantung pada ukuran pembagi.</p>
  <p>Jika pembagi memiliki dua digit di belakang koma, kalikan kedua bilangan dengan 100. Jika memiliki tiga digit di belakang koma, kalikan keduanya dengan 1.000. Pastikan jumlah tempat yang digunakan sama untuk bilangan yang dibagi dan pembaginya.</p>
</section>

<section id="pl-desimal-pangkat-sepuluh">
  <h3>13. Mengalikan dan membagi dengan pangkat sepuluh</h3>
  <p>Pangkat sepuluh merupakan bilangan seperti 10, 100, 1.000, dan seterusnya. Operasi dengan bilangan-bilangan ini sangat berkaitan dengan sistem nilai tempat.</p>
  <p>Ketika sebuah bilangan dikalikan 10, setiap digit berpindah satu tempat ke kiri dalam susunan nilai tempat. Ketika dikalikan 100, setiap digit berpindah dua tempat ke kiri. Sebaliknya, pembagian dengan 10 atau 100 membuat setiap digit berpindah satu atau dua tempat ke kanan.</p>
  <div class="pl-place-table-wrap">
    <table class="pl-place-table">
      <thead><tr><th>Operasi</th><th>Contoh</th><th>Hasil</th></tr></thead>
      <tbody>
        <tr><td>Dikali 10</td><td>3,47 × 10</td><td>34,7</td></tr>
        <tr><td>Dikali 100</td><td>3,47 × 100</td><td>347</td></tr>
        <tr><td>Dibagi 10</td><td>3,47 ÷ 10</td><td>0,347</td></tr>
        <tr><td>Dibagi 100</td><td>3,47 ÷ 100</td><td>0,0347</td></tr>
      </tbody>
    </table>
  </div>
  <p>Ungkapan “koma bergeser” sering digunakan sebagai cara singkat untuk mengingat prosedur. Namun, pemahaman utamanya tetap perpindahan nilai tempat. Digit 3 pada 3,47 bernilai 3 satuan. Setelah dibagi 10, digit yang sama bernilai 3 persepuluhan. Nilainya menjadi sepersepuluh dari semula.</p>
  <p>Jika tempat yang dibutuhkan belum memiliki digit, kita menambahkan nol sebagai penanda tempat. Contohnya, 4,2 dibagi 100 menjadi 0,042. Nol di antara koma dan 4 diperlukan agar angka 4 tetap berada di perseratusan.</p>
</section>

<section id="pl-desimal-penerapan">
  <h3>14. Desimal dalam pengukuran dan kehidupan sehari-hari</h3>
  <p>Desimal sering digunakan ketika hasil pengukuran tidak tepat berupa bilangan bulat. Dalam sistem metrik, hubungan antarsatuan memudahkan kita mengubah ukuran. Satu meter sama dengan 100 sentimeter, sehingga 1,25 meter setara dengan 125 sentimeter.</p>
  \[
  1{,}25\text{ m}=125\text{ cm}
  \]
  <p>Dalam pengukuran massa, 0,75 kilogram sama dengan 750 gram. Dalam pengukuran volume, 1,5 liter sama dengan 1.500 mililiter. Perubahan satuan ini sebenarnya menggunakan hubungan perkalian dan pembagian dengan 10, 100, atau 1.000.</p>
  <p>Desimal juga sering muncul pada harga. Namun, ketelitian harga tidak selalu sama dengan ketelitian alat ukur. Harga uang biasanya dibatasi oleh satuan mata uang yang berlaku, sedangkan alat ukur dapat menampilkan beberapa digit sesuai kemampuan dan ketelitiannya.</p>
  <p>Ketika membaca angka hasil pengukuran, jangan hanya melihat digit terakhir. Perhatikan juga satuan dan ketelitian yang digunakan. Nilai 2,30 meter dan 2,3 meter sama secara matematis, tetapi pencatatan 2,30 dapat menunjukkan bahwa hasil pengukuran dibaca sampai perseratus meter.</p>
  <p>Biasakan memperkirakan hasil sebelum menghitung secara tepat. Jika panjang dua benda masing-masing sekitar 1,5 meter, jumlah panjangnya seharusnya mendekati 3 meter. Perkiraan semacam ini dapat membantu menemukan kesalahan penempatan koma atau kesalahan operasi.</p>
</section>

<section id="pl-desimal-kesalahan">
  <h3>15. Kekeliruan yang sering muncul</h3>
  <p>Kesalahan dalam desimal sering terjadi ketika kita menganggap digit di belakang koma sebagai deretan angka biasa. Padahal, setiap digit mempunyai nilai tempat seperti digit di sebelah kiri koma. Tabel berikut merangkum beberapa kekeliruan yang perlu dihindari.</p>
  <div class="pl-place-table-wrap">
    <table class="pl-place-table">
      <thead><tr><th>Kekeliruan</th><th>Mengapa salah?</th><th>Cara memeriksa</th></tr></thead>
      <tbody>
        <tr><td>Menganggap 0,08 lebih besar daripada 0,7 karena 8 lebih besar daripada 7.</td><td>Angka 8 berada di perseratusan, sedangkan 7 berada di persepuluhan.</td><td>Tulis 0,70 dan 0,08, lalu bandingkan nilai tempatnya.</td></tr>
        <tr><td>Menghapus nol pada 2,05 sehingga menjadi 2,5.</td><td>Nol di tengah menjaga posisi digit 5 pada perseratusan.</td><td>Ubah ke pecahan: 2,05 = 205/100, sedangkan 2,5 = 25/10.</td></tr>
        <tr><td>Menjajarkan angka dari kanan tanpa menyamakan koma.</td><td>Digit yang dijumlahkan dapat berasal dari nilai tempat berbeda.</td><td>Sejajarkan tanda koma terlebih dahulu.</td></tr>
        <tr><td>Mengalikan desimal dengan menggeser koma tanpa menghitung tempatnya.</td><td>Nilai hasil bergantung pada jumlah tempat desimal seluruh faktor.</td><td>Ubah sementara ke pecahan berpenyebut 10, 100, atau 1.000.</td></tr>
        <tr><td>Menganggap pembagian selalu memperkecil nilai.</td><td>Membagi dengan bilangan antara 0 dan 1 dapat memperbesar hasil.</td><td>Tafsirkan pembagian sebagai banyak kelompok yang dapat dibentuk.</td></tr>
        <tr><td>Mengira nol di ujung kanan selalu mengubah nilai.</td><td>Nol akhir hanya menambah posisi kosong setelah digit terakhir.</td><td>Bandingkan 0,4; 0,40; dan 0,400 dalam bentuk pecahan.</td></tr>
      </tbody>
    </table>
  </div>
  <p>Satu kebiasaan sederhana dapat membantu mengurangi kesalahan: perkirakan dahulu ukuran hasil. Jika 0,3 dikalikan 0,2, hasilnya harus lebih kecil dari 0,3 dan 0,2. Jika 5 dibagi 0,5, hasilnya harus lebih besar daripada 5 karena kita menghitung banyaknya setengah yang dapat dimuat dalam 5.</p>
</section>

<section id="pl-desimal-ringkasan">
  <h3>16. Menyatukan seluruh gagasan tentang desimal</h3>
  <p>Desimal adalah cara menuliskan nilai bilangan dengan sistem berbasis sepuluh. Setiap posisi di sebelah kanan satuan bernilai sepersepuluh dari posisi sebelumnya: persepuluhan, perseratusan, perseribuan, dan seterusnya.</p>
  <p>Nilai sebuah digit ditentukan oleh posisinya, bukan hanya oleh bentuk angkanya. Karena itu, 0,7 berbeda dari 0,07. Nol dapat menjadi penanda tempat, sedangkan nol yang ditambahkan di ujung kanan desimal tidak mengubah nilai.</p>
  <p>Pecahan dan desimal dapat menyatakan nilai yang sama. Hubungan ini membantu kita membandingkan, mengubah bentuk, dan melakukan operasi hitung. Penjumlahan dan pengurangan membutuhkan nilai tempat yang sejajar. Perkalian mengikuti perkalian pecahan, sedangkan pembagian desimal dapat diubah menjadi pembagian bilangan bulat dengan mengalikan pembilang dan pembagi menggunakan faktor yang sama.</p>
  <p>Yang paling penting bukan menghafal ke mana koma harus digeser. Pahami perubahan nilai tempat di balik setiap operasi. Dengan begitu, kamu dapat memeriksa apakah sebuah hasil masuk akal, sekalipun bentuk soalnya berbeda dari contoh yang pernah dikerjakan.</p>
  <h4>Satu contoh yang menghubungkan beberapa konsep</h4>
  <p>Sebuah pita memiliki panjang 2,4 meter. Pita itu dipotong menjadi 6 bagian sama panjang. Untuk mencari panjang setiap bagian, kita menghitung:</p>
  \[
  2{,}4\div6=0{,}4\text{ meter}
  \]
  <p>Hasilnya 0,4 meter atau 40 sentimeter. Kita menggunakan pembagian desimal, membaca nilai tempat, lalu mengubah satuan metrik. Ketiga langkah itu saling terhubung karena semuanya menyatakan besaran yang sama dengan cara berbeda.</p>
  <p>Bekal ini akan digunakan saat mempelajari persentase, rasio, proporsi, dan pengukuran. Desimal membantu kita berpindah dari bentuk pecahan menuju perhitungan yang lebih ringkas dan mudah diterapkan.</p>
</section>

<section id="pl-desimal-istilah">
  <h3>17. Istilah penting</h3>
  <dl class="pl-glossary">
    <div><dt>Desimal</dt><dd>Cara menuliskan bilangan berbasis sepuluh, termasuk bagian dari satuan.</dd></div>
    <div><dt>Koma desimal</dt><dd>Tanda pemisah antara bagian bilangan bulat dan bagian pecahan desimal. Dalam penulisan Indonesia digunakan tanda koma.</dd></div>
    <div><dt>Nilai tempat</dt><dd>Nilai suatu digit berdasarkan posisi yang ditempatinya dalam bilangan.</dd></div>
    <div><dt>Persepuluhan</dt><dd>Nilai tempat pertama di kanan satuan; satu digit pada posisi ini menyatakan persepuluh.</dd></div>
    <div><dt>Perseratusan</dt><dd>Nilai tempat kedua di kanan satuan; satu digit pada posisi ini menyatakan perseratus.</dd></div>
    <div><dt>Perseribuan</dt><dd>Nilai tempat ketiga di kanan satuan; satu digit pada posisi ini menyatakan perseribu.</dd></div>
    <div><dt>Desimal berhenti</dt><dd>Desimal yang memiliki jumlah digit terbatas di belakang koma.</dd></div>
    <div><dt>Desimal berulang</dt><dd>Desimal dengan satu digit atau kelompok digit yang terus berulang tanpa akhir.</dd></div>
    <div><dt>Bilangan senilai</dt><dd>Dua penulisan bilangan yang menunjukkan nilai sama, seperti 0,5 dan 0,50.</dd></div>
    <div><dt>Pembulatan</dt><dd>Proses mengganti suatu bilangan dengan nilai pendekatan pada tingkat ketelitian tertentu.</dd></div>
    <div><dt>Pangkat sepuluh</dt><dd>Bilangan berbentuk 10, 100, 1.000, dan seterusnya yang digunakan dalam sistem nilai tempat.</dd></div>
    <div><dt>Ketelitian pengukuran</dt><dd>Tingkat detail nilai yang dapat ditunjukkan atau dicatat oleh suatu hasil pengukuran.</dd></div>
  </dl>
</section>
`
  };
})();