(function () {
  'use strict';
  window.NalarineModuleContent = window.NalarineModuleContent || {};
  window.NalarineModuleContent.faktor = {
    summary: 'Memahami faktor dan kelipatan sebagai dua hubungan dasar perkalian, mengenali bilangan prima, menguraikan bilangan ke faktor prima, serta menggunakan FPB dan KPK untuk menyelesaikan persoalan.',
    objectives: 'Setelah mempelajari modul ini, kamu dapat menentukan faktor dan kelipatan suatu bilangan; menjelaskan hubungan faktor dengan perkalian dan pembagian; mengenali bilangan prima dan komposit; melakukan faktorisasi prima; menentukan FPB dan KPK dengan beberapa strategi; serta memilih konsep yang tepat untuk menyelesaikan masalah pengelompokan dan kejadian berulang.',
    prerequisite: 'Sudah memahami bilangan cacah, perkalian sebagai kelompok yang sama banyak, pembagian, serta hubungan bahwa perkalian dan pembagian merupakan operasi yang saling berkebalikan.',
    html: String.raw`
<div class="pl-article-intro">
  <p>Bayangkan sebuah sekolah menerima 24 buku tulis. Buku-buku itu harus disusun ke dalam beberapa tumpukan dengan isi yang sama banyak. Berapa tumpukan yang mungkin dibuat? Apakah 24 buku bisa dibagi menjadi 5 tumpukan sama banyak tanpa sisa? Pertanyaan seperti ini membawa kita pada gagasan tentang faktor.</p>
  <p>Sekarang bayangkan sebuah bel berbunyi setiap 6 menit, sedangkan bel lain berbunyi setiap 8 menit. Jika keduanya berbunyi bersama pada awal pengamatan, kapan keduanya akan berbunyi bersama lagi? Pertanyaan ini membawa kita pada gagasan tentang kelipatan.</p>
  <p>Faktor dan kelipatan tampak seperti dua topik yang berbeda, padahal keduanya berangkat dari hubungan perkalian yang sama. Faktor membantu kita menguraikan suatu bilangan menjadi kelompok-kelompok yang tepat, sedangkan kelipatan menunjukkan hasil ketika suatu bilangan dikalikan dengan bilangan bulat positif. Dari dua gagasan ini, kita dapat memahami bilangan prima, faktorisasi prima, Faktor Persekutuan Terbesar (FPB), dan Kelipatan Persekutuan Terkecil (KPK).</p>
  <p>Tujuan kita bukan hanya menemukan jawaban dengan cepat. Kita akan melihat mengapa suatu bilangan disebut faktor, bagaimana pola kelipatan terbentuk, dan mengapa FPB cocok untuk persoalan pembagian merata sementara KPK cocok untuk kejadian yang berulang.</p>
</div>

<section id="pl-faktor-makna">
  <h3>1. Dua cara melihat hubungan perkalian</h3>
  <p>Perkalian dapat dibaca dari dua arah. Pada satu arah, kita menggabungkan beberapa kelompok yang memiliki isi sama. Pada arah lain, kita membongkar suatu jumlah menjadi kelompok-kelompok yang sama besar. Faktor dan kelipatan lahir dari dua cara pandang tersebut.</p>
  <p>Misalnya, 24 dapat dibentuk dari 3 kelompok yang masing-masing berisi 8 benda. Hubungan itu ditulis sebagai:</p>
  \[
  3\times 8=24
  \]
  <p>Dari persamaan yang sama, kita memperoleh dua pernyataan. Angka 3 dan 8 merupakan faktor dari 24 karena keduanya dapat dikalikan untuk menghasilkan 24. Sebaliknya, 24 merupakan kelipatan dari 3 dan juga kelipatan dari 8.</p>
  <p>Hubungan ini dapat dibalik menggunakan pembagian:</p>
  \[
  24\div 3=8
  \qquad\text{dan}\qquad
  24\div 8=3
  \]
  <p>Karena pembagian tersebut menghasilkan bilangan bulat tanpa sisa, 3 dan 8 adalah faktor 24. Jadi, suatu bilangan positif \(a\) disebut faktor dari bilangan positif \(b\) apabila terdapat bilangan bulat positif \(c\) sehingga \(a\times c=b\). Pernyataan yang sama dapat dibaca sebagai \(b\) habis dibagi \(a\).</p>
  <p>Kelipatan bergerak dari bilangan asal menuju hasil perkalian yang lebih besar atau sama dengan bilangan asal. Faktor bergerak sebaliknya: dari suatu bilangan menuju bilangan-bilangan yang dapat membentuknya melalui perkalian. Keduanya selalu dapat diperiksa dengan hubungan perkalian dan pembagian.</p>
</section>

<section id="pl-faktor-pasangan">
  <h3>2. Menentukan faktor dan pasangan faktor</h3>
  <p>Faktor positif dari suatu bilangan adalah bilangan bulat positif yang membagi bilangan tersebut tanpa sisa. Cara yang teratur untuk menemukannya adalah mencari pasangan faktor: dua bilangan yang hasil kalinya sama dengan bilangan yang sedang diperiksa.</p>
  <p>Ambil bilangan 24. Kita mencari pasangan bilangan yang jika dikalikan menghasilkan 24. Mulailah dari 1, kemudian lanjutkan dengan bilangan berikutnya. Tidak perlu mencoba semua bilangan sampai 24 secara acak. Pasangan faktor akan berbalik setelah melewati akar kuadrat dari 24.</p>
  <div class="pl-place-table-wrap">
    <table class="pl-place-table">
      <thead><tr><th>Pasangan faktor</th><th>Perkalian</th></tr></thead>
      <tbody>
        <tr><td>1 dan 24</td><td>\(1\times24=24\)</td></tr>
        <tr><td>2 dan 12</td><td>\(2\times12=24\)</td></tr>
        <tr><td>3 dan 8</td><td>\(3\times8=24\)</td></tr>
        <tr><td>4 dan 6</td><td>\(4\times6=24\)</td></tr>
      </tbody>
    </table>
  </div>
  <p>Setelah pasangan 4 dan 6 ditemukan, pasangan berikutnya akan mengulang urutan dari sisi sebaliknya: 6 dan 4, 8 dan 3, 12 dan 2, lalu 24 dan 1. Karena itu, pencarian dapat dihentikan ketika bilangan yang dicoba sudah melewati pasangan pasangannya.</p>
  <p>Dari tabel tersebut, faktor positif 24 adalah:</p>
  \[
  1,\ 2,\ 3,\ 4,\ 6,\ 8,\ 12,\ 24
  \]
  <p>Perhatikan bahwa setiap faktor muncul sebagai salah satu anggota pasangan. Sebuah bilangan selalu memiliki faktor 1 dan dirinya sendiri. Selain itu, jika \(a\) merupakan faktor dari \(n\), maka pasangan pembaginya, yaitu \(n\div a\), juga merupakan faktor dari \(n\).</p>
  <h4>Mengapa pencarian cukup sampai akar kuadrat?</h4>
  <p>Misalkan \(n=a\times b\). Jika \(a\) lebih besar daripada \(\sqrt n\), maka \(b\) harus lebih kecil daripada \(\sqrt n\). Jika keduanya lebih besar daripada akar tersebut, hasil kalinya akan melebihi \(n\). Artinya, setiap pasangan faktor memiliki setidaknya satu anggota yang tidak lebih besar daripada \(\sqrt n\).</p>
  <p>Untuk tahap awal, kamu tidak harus memakai akar kuadrat sebagai prosedur. Cukup cari pasangan secara berurutan dan hentikan saat pasangan mulai berbalik. Gagasan akar kuadrat menjelaskan mengapa strategi itu bekerja.</p>
</section>

<section id="pl-faktor-kelipatan">
  <h3>3. Menentukan kelipatan suatu bilangan</h3>
  <p>Kelipatan positif diperoleh dengan mengalikan suatu bilangan dengan 1, 2, 3, 4, dan seterusnya. Kelipatan positif 6, misalnya, adalah:</p>
  \[
  6,\ 12,\ 18,\ 24,\ 30,\ 36,\ 42,\ 48,\ldots
  \]
  <p>Setiap suku bertambah 6 karena kita terus menambahkan 6 pada hasil sebelumnya. Barisan tersebut juga dapat ditulis sebagai \(6\times1\), \(6\times2\), \(6\times3\), dan seterusnya.</p>
  <p>Tanda titik-titik menunjukkan bahwa daftar kelipatan positif tidak berakhir. Berbeda dengan faktor, yang jumlahnya terbatas untuk suatu bilangan positif, kelipatan positif selalu dapat diteruskan.</p>
  <p>Dalam beberapa buku, nol juga dimasukkan sebagai kelipatan karena \(6\times0=0\). Pada pembahasan KPK di modul ini, kita menggunakan kelipatan positif agar istilah “kelipatan persekutuan terkecil” menunjuk pada bilangan positif terkecil yang sama-sama menjadi kelipatan. Memasukkan nol tidak mengubah hasil KPK positif.</p>
  <p>Suatu bilangan dapat menjadi kelipatan dari beberapa bilangan sekaligus. Contohnya, 24 adalah kelipatan 6 karena \(6\times4=24\), dan juga kelipatan 8 karena \(8\times3=24\). Inilah dasar untuk mengenali kelipatan persekutuan.</p>
</section>

<section id="pl-faktor-keterbagian">
  <h3>4. Keterbagian dan aturan pemeriksaan cepat</h3>
  <p>Keterbagian adalah hubungan ketika suatu bilangan dapat dibagi oleh bilangan lain dan menghasilkan bilangan bulat tanpa sisa. Jika 42 habis dibagi 6, kita dapat menulis bahwa 6 membagi 42 atau 42 merupakan kelipatan 6.</p>
  <p>Beberapa aturan keterbagian membantu memeriksa bilangan tanpa melakukan pembagian bersusun. Aturan ini berasal dari struktur sistem desimal, bukan sekadar hafalan.</p>
  <div class="pl-place-table-wrap">
    <table class="pl-place-table">
      <thead><tr><th>Pembagi</th><th>Aturan pemeriksaan</th><th>Contoh</th></tr></thead>
      <tbody>
        <tr><td>2</td><td>Digit terakhir genap: 0, 2, 4, 6, atau 8.</td><td>438 habis dibagi 2.</td></tr>
        <tr><td>3</td><td>Jumlah seluruh digit habis dibagi 3.</td><td>372: \(3+7+2=12\).</td></tr>
        <tr><td>4</td><td>Dua digit terakhir membentuk bilangan yang habis dibagi 4.</td><td>1.236: 36 habis dibagi 4.</td></tr>
        <tr><td>5</td><td>Digit terakhir 0 atau 5.</td><td>1.245 habis dibagi 5.</td></tr>
        <tr><td>6</td><td>Bilangan habis dibagi 2 dan 3 sekaligus.</td><td>234 genap dan jumlah digitnya 9.</td></tr>
        <tr><td>8</td><td>Tiga digit terakhir membentuk bilangan yang habis dibagi 8.</td><td>5.120: 120 habis dibagi 8.</td></tr>
        <tr><td>9</td><td>Jumlah seluruh digit habis dibagi 9.</td><td>7.281: \(7+2+8+1=18\).</td></tr>
        <tr><td>10</td><td>Digit terakhir 0.</td><td>4.570 habis dibagi 10.</td></tr>
      </tbody>
    </table>
  </div>
  <h4>Mengapa aturan jumlah digit berlaku untuk 3 dan 9?</h4>
  <p>Dalam sistem desimal, setiap bilangan tersusun dari satuan, puluhan, ratusan, ribuan, dan seterusnya. Nilai tempat itu merupakan pangkat 10. Ketika dibagi 3 atau 9, bilangan 10 memiliki sisa yang sama dengan 1. Karena itu, \(10\), \(100\), \(1.000\), dan seterusnya juga memiliki sisa 1 saat dibagi 3 maupun 9.</p>
  <p>Akibatnya, sisa pembagian suatu bilangan oleh 3 atau 9 sama dengan sisa pembagian jumlah digit-digitnya. Itulah alasan aturan jumlah digit bekerja. Contohnya, 372 memiliki jumlah digit 12. Karena 12 habis dibagi 3, 372 juga habis dibagi 3.</p>
  <p>Aturan keterbagian adalah alat pemeriksaan, bukan pengganti pemahaman faktor. Jika sebuah aturan tidak tersedia atau sulit digunakan, pembagian langsung tetap dapat dipakai untuk memastikan hasilnya.</p>
</section>

<section id="pl-faktor-prima">
  <h3>5. Bilangan prima dan bilangan komposit</h3>
  <p>Setelah dapat menemukan faktor, kita bisa mengelompokkan bilangan berdasarkan banyaknya faktor positif. Bilangan prima adalah bilangan bulat positif yang lebih besar dari 1 dan memiliki tepat dua faktor positif, yaitu 1 dan bilangan itu sendiri.</p>
  <p>Contohnya, 7 hanya memiliki faktor 1 dan 7. Karena hanya ada dua faktor, 7 merupakan bilangan prima. Begitu pula 2, 3, 5, 11, 13, dan 17.</p>
  <p>Bilangan komposit adalah bilangan bulat positif lebih besar dari 1 yang memiliki lebih dari dua faktor positif. Bilangan 12, misalnya, mempunyai faktor 1, 2, 3, 4, 6, dan 12. Karena jumlah faktornya lebih dari dua, 12 termasuk bilangan komposit.</p>
  <p>Bilangan 1 memiliki tepat satu faktor positif, yaitu 1. Oleh sebab itu, 1 bukan bilangan prima dan bukan pula bilangan komposit. Bilangan 0 juga tidak termasuk prima atau komposit karena setiap bilangan positif membagi 0, sehingga 0 tidak memiliki daftar faktor positif yang terbatas seperti bilangan positif lainnya.</p>
  <p>Bilangan prima sering disebut bahan penyusun dasar bilangan bulat positif lebih dari 1. Alasannya, setiap bilangan komposit dapat diuraikan menjadi perkalian bilangan prima. Gagasan inilah yang akan kita gunakan pada faktorisasi prima.</p>
  <h4>Bagaimana menguji bilangan prima?</h4>
  <p>Untuk memastikan apakah \(n\) prima, kita cukup memeriksa apakah \(n\) memiliki pembagi prima yang tidak lebih besar dari \(\sqrt n\). Jika tidak ada pembagi seperti itu, \(n\) prima. Jika ditemukan pembagi selain 1 dan dirinya sendiri, \(n\) komposit.</p>
  <p>Misalnya, untuk menguji 29, akar kuadratnya sedikit lebih besar dari 5. Jadi, kita hanya perlu memeriksa pembagian oleh bilangan prima 2, 3, dan 5. Angka 29 tidak habis dibagi ketiganya, sehingga 29 adalah prima. Untuk angka yang lebih kecil, pemeriksaan daftar faktor secara langsung juga cukup.</p>
</section>

<section id="pl-faktorisasi-prima">
  <h3>6. Faktorisasi prima: menguraikan bilangan sampai ke penyusunnya</h3>
  <p>Faktorisasi prima adalah penulisan suatu bilangan bulat positif lebih dari 1 sebagai hasil kali bilangan-bilangan prima. Prosesnya dilakukan dengan menguraikan faktor komposit secara berulang sampai semua faktor yang tersisa merupakan bilangan prima.</p>
  <p>Misalnya, 60 dapat diuraikan menjadi \(6\times10\). Kedua faktor masih komposit, sehingga dapat diuraikan lagi menjadi \(2\times3\) dan \(2\times5\). Hasil akhirnya adalah:</p>
  \[
  60=2\times3\times2\times5=2^2\times3\times5
  \]
  <p>Bilangan 2 muncul dua kali, sehingga dapat ditulis sebagai \(2^2\). Pangkat menunjukkan berapa kali faktor prima yang sama muncul dalam perkalian. Dengan cara ini, uraian menjadi lebih ringkas.</p>
  <h4>Metode pohon faktor</h4>
  <p>Pohon faktor dimulai dengan memilih sepasang faktor dari bilangan yang akan diuraikan. Jika sebuah faktor masih komposit, uraikan lagi menjadi pasangan faktor. Cabang selesai ketika mencapai bilangan prima. Kalikan semua bilangan prima pada ujung cabang untuk memperoleh faktorisasi prima.</p>
  <p>Contoh 36 dapat dimulai dari \(4\times9\). Kemudian, 4 diuraikan menjadi \(2\times2\), dan 9 diuraikan menjadi \(3\times3\). Maka:</p>
  \[
  36=2\times2\times3\times3=2^2\times3^2
  \]
  <p>Pohon yang berbeda dapat menghasilkan pasangan awal yang berbeda. Misalnya, 36 juga dapat dimulai dari \(6\times6\). Walaupun langkah awalnya tidak sama, hasil faktorisasi primanya tetap \(2^2\times3^2\).</p>
  <h4>Metode pembagian bertingkat</h4>
  <p>Metode pembagian bertingkat menggunakan pembagian oleh bilangan prima secara berurutan. Bagi bilangan dengan faktor prima terkecil yang dapat membaginya tanpa sisa. Lanjutkan pada hasil baginya, dan ulangi sampai hasil terakhir menjadi 1.</p>
  <div class="pl-place-table-wrap">
    <table class="pl-place-table">
      <thead><tr><th>Pembagi prima</th><th>Bilangan yang dibagi</th><th>Hasil bagi</th></tr></thead>
      <tbody>
        <tr><td>2</td><td>60</td><td>30</td></tr>
        <tr><td>2</td><td>30</td><td>15</td></tr>
        <tr><td>3</td><td>15</td><td>5</td></tr>
        <tr><td>5</td><td>5</td><td>1</td></tr>
      </tbody>
    </table>
  </div>
  <p>Semua pembagi di sisi kiri adalah faktor prima dari 60. Jadi, \(60=2\times2\times3\times5=2^2\times3\times5\). Metode pohon faktor dan pembagian bertingkat hanya berbeda cara menata langkah; hasil akhirnya harus sama.</p>
  <p>Setiap bilangan bulat positif lebih dari 1 mempunyai faktorisasi prima yang tunggal jika urutan faktor tidak diperhatikan. Pernyataan ini dikenal sebagai teorema dasar aritmetika. Keunikan tersebut menjadi alasan mengapa faktorisasi prima dapat digunakan untuk menentukan FPB dan KPK dengan sistematis.</p>
</section>

<section id="pl-fpb-konsep">
  <h3>7. Faktor persekutuan dan Faktor Persekutuan Terbesar</h3>
  <p>Dua bilangan dapat memiliki faktor yang sama. Faktor yang dimiliki bersama disebut faktor persekutuan. Misalnya, faktor positif 12 adalah 1, 2, 3, 4, 6, dan 12. Faktor positif 18 adalah 1, 2, 3, 6, 9, dan 18.</p>
  <p>Faktor yang muncul pada kedua daftar adalah 1, 2, 3, dan 6. Dari semua faktor persekutuan itu, yang paling besar adalah 6. Maka, Faktor Persekutuan Terbesar (FPB) dari 12 dan 18 adalah 6.</p>
  \[
  \operatorname{FPB}(12,18)=6
  \]
  <p>FPB dapat dimaknai sebagai ukuran kelompok terbesar yang dapat digunakan untuk membagi beberapa jumlah menjadi kelompok-kelompok sama banyak tanpa sisa. Namun, konteks masalah harus diperiksa: jumlah kelompok atau isi setiap kelompok yang diminta dapat membuat interpretasi berbeda.</p>
  <h4>Menentukan FPB dengan daftar faktor</h4>
  <p>Untuk bilangan yang relatif kecil, daftar faktor sering menjadi metode paling mudah dipahami. Tulis semua faktor dari masing-masing bilangan, cari faktor yang sama, lalu pilih yang terbesar.</p>
  <p>Contoh: tentukan FPB dari 18 dan 30. Faktor 18 adalah \(1,2,3,6,9,18\). Faktor 30 adalah \(1,2,3,5,6,10,15,30\). Faktor persekutuannya adalah \(1,2,3,6\), sehingga FPB-nya 6.</p>
  <h4>Memeriksa hasil</h4>
  <p>FPB harus membagi setiap bilangan yang diberikan tanpa sisa. Selain itu, tidak boleh ada faktor persekutuan yang lebih besar. Untuk contoh 18 dan 30, angka 6 membagi keduanya, sedangkan faktor persekutuan lain tidak ada yang lebih besar dari 6.</p>
</section>

<section id="pl-kpk-konsep">
  <h3>8. Kelipatan persekutuan dan Kelipatan Persekutuan Terkecil</h3>
  <p>Kelipatan persekutuan adalah kelipatan yang dimiliki bersama oleh dua bilangan atau lebih. KPK adalah kelipatan persekutuan positif yang paling kecil.</p>
  <p>Ambil 4 dan 6. Kelipatan positif 4 adalah \(4,8,12,16,20,24,\ldots\). Kelipatan positif 6 adalah \(6,12,18,24,30,\ldots\). Beberapa kelipatan yang muncul di kedua daftar adalah 12, 24, 36, dan seterusnya. Yang terkecil adalah 12.</p>
  \[
  \operatorname{KPK}(4,6)=12
  \]
  <p>Berbeda dengan faktor, daftar kelipatan tidak berakhir. Oleh karena itu, mencari KPK dengan daftar dapat dilakukan dengan menuliskan kelipatan dari bilangan yang lebih besar sampai ditemukan angka yang juga menjadi kelipatan bilangan lainnya.</p>
  <h4>Memahami KPK melalui garis waktu</h4>
  <p>Jika dua kegiatan berulang dimulai pada waktu yang sama, kelipatan masing-masing periode menunjukkan waktu ketika kegiatan itu terjadi. Titik pertemuan pertama setelah waktu awal adalah KPK dari kedua periode tersebut.</p>
  <p>Misalnya, satu lampu berkedip setiap 4 detik dan lampu lain setiap 6 detik. Keduanya berkedip bersama pada awal pengamatan. Lampu pertama berkedip pada detik 4, 8, 12, 16, dan seterusnya. Lampu kedua berkedip pada detik 6, 12, 18, dan seterusnya. Pertemuan berikutnya terjadi pada detik ke-12, yaitu KPK dari 4 dan 6.</p>
  <p>KPK juga berguna pada ukuran berulang, misalnya menentukan panjang terkecil yang dapat dibagi menjadi potongan dengan ukuran tertentu tanpa sisa. Jadi, KPK tidak terbatas pada persoalan jadwal.</p>
</section>

<section id="pl-fpb-kpk-prima">
  <h3>9. Menentukan FPB dan KPK melalui faktorisasi prima</h3>
  <p>Daftar faktor dan daftar kelipatan cukup praktis untuk bilangan kecil. Untuk bilangan yang lebih besar, faktorisasi prima memberikan cara yang lebih ringkas. Kuncinya adalah membandingkan faktor prima yang muncul pada setiap bilangan beserta pangkatnya.</p>
  <p>Misalkan kita ingin menentukan FPB dan KPK dari 72 dan 90. Faktorisasi prima keduanya adalah:</p>
  \[
  \begin{aligned}
  72&=2^3\times3^2\\
  90&=2\times3^2\times5
  \end{aligned}
  \]
  <h4>Aturan untuk FPB</h4>
  <p>FPB mengambil faktor prima yang sama-sama muncul pada semua bilangan, dengan pangkat terkecil. Faktor yang tidak dimiliki bersama tidak dimasukkan. Pada 72 dan 90, faktor prima yang sama adalah 2 dan 3. Pangkat terkecil untuk 2 adalah 1, sedangkan pangkat terkecil untuk 3 adalah 2.</p>
  \[
  \operatorname{FPB}(72,90)=2^1\times3^2=18
  \]
  <h4>Aturan untuk KPK</h4>
  <p>KPK harus dapat dibagi oleh setiap bilangan asal. Karena itu, ia harus memuat seluruh faktor prima yang muncul, dengan pangkat terbesar. Pada contoh yang sama, pangkat terbesar untuk 2 adalah 3, untuk 3 adalah 2, dan faktor 5 juga harus dimasukkan.</p>
  \[
  \operatorname{KPK}(72,90)=2^3\times3^2\times5=360
  \]
  <p>Alasan pemilihan pangkat dapat dipahami dari kebutuhan masing-masing hasil. FPB harus menjadi faktor dari semua bilangan, sehingga hanya mengambil bagian yang pasti dimiliki bersama. KPK harus menjadi kelipatan dari semua bilangan, sehingga harus menyediakan setiap faktor prima yang dibutuhkan oleh salah satu bilangan, termasuk jumlah kemunculan terbanyaknya.</p>
  <div class="pl-place-table-wrap">
    <table class="pl-place-table">
      <thead><tr><th>Faktor prima</th><th>72</th><th>90</th><th>Untuk FPB</th><th>Untuk KPK</th></tr></thead>
      <tbody>
        <tr><td>2</td><td>\(2^3\)</td><td>\(2^1\)</td><td>\(2^1\)</td><td>\(2^3\)</td></tr>
        <tr><td>3</td><td>\(3^2\)</td><td>\(3^2\)</td><td>\(3^2\)</td><td>\(3^2\)</td></tr>
        <tr><td>5</td><td>Tidak ada</td><td>\(5^1\)</td><td>Tidak diambil</td><td>\(5^1\)</td></tr>
      </tbody>
    </table>
  </div>
  <p>Setelah hasil diperoleh, periksa dua syarat: FPB harus membagi 72 dan 90, sedangkan KPK harus habis dibagi 72 dan juga 90. Pemeriksaan ini membantu menemukan kesalahan ketika memilih pangkat.</p>
</section>

<section id="pl-fpb-atau-kpk">
  <h3>10. Kapan menggunakan FPB dan kapan menggunakan KPK?</h3>
  <p>Kesalahan yang sering terjadi bukan pada perhitungannya, melainkan pada pemilihan konsep. FPB dan KPK sama-sama melibatkan faktor atau kelipatan persekutuan, tetapi keduanya menjawab pertanyaan yang berbeda.</p>
  <p>Gunakan FPB ketika persoalan meminta ukuran kelompok terbesar atau potongan terbesar yang sama, dengan seluruh benda terbagi habis dan tidak ada sisa. Gunakan KPK ketika persoalan meminta waktu atau jumlah terkecil ketika beberapa pola berulang bertemu kembali.</p>
  <h4>Contoh penggunaan FPB: mengemas persediaan</h4>
  <p>Sebuah koperasi memiliki 48 pensil dan 60 penghapus. Semua barang akan dibagi menjadi paket-paket yang identik. Setiap paket harus berisi jumlah pensil yang sama dengan paket lain dan jumlah penghapus yang sama dengan paket lain, tanpa sisa. Berapa paket terbanyak yang dapat dibuat?</p>
  <p>Jumlah paket harus membagi 48 dan 60 sekaligus. Karena yang diminta jumlah paket terbanyak, kita mencari FPB:</p>
  \[
  \operatorname{FPB}(48,60)=12
  \]
  <p>Jadi, paket terbanyak adalah 12. Setiap paket berisi \(48\div12=4\) pensil dan \(60\div12=5\) penghapus. Pemeriksaan: 12 paket memuat 48 pensil dan 60 penghapus, tanpa ada barang tersisa.</p>
  <h4>Contoh penggunaan KPK: jadwal kegiatan</h4>
  <p>Bus A berangkat dari terminal setiap 12 menit dan bus B setiap 18 menit. Keduanya berangkat bersama pada pukul 07.00. Jika pola keberangkatan tetap, berapa menit lagi keduanya berangkat bersama?</p>
  <p>Kita mencari waktu positif terkecil yang merupakan kelipatan 12 dan 18:</p>
  \[
  \operatorname{KPK}(12,18)=36
  \]
  <p>Kedua bus akan berangkat bersama lagi 36 menit setelah pukul 07.00, yaitu pukul 07.36.</p>
  <h4>Jangan hanya mengandalkan kata kunci</h4>
  <p>Kata “terbesar” tidak selalu berarti FPB dan kata “terkecil” tidak selalu berarti KPK. Baca apa yang sedang dibuat atau dicari. Jika yang dicari adalah jumlah wadah terbesar yang membagi persediaan tanpa sisa, hubungan yang dibutuhkan adalah faktor persekutuan. Jika yang dicari adalah waktu pertemuan dari beberapa periode berulang, hubungan yang dibutuhkan adalah kelipatan persekutuan.</p>
</section>

<section id="pl-faktor-strategi">
  <h3>11. Strategi lain dan hubungan FPB dengan KPK</h3>
  <p>Faktorisasi prima merupakan metode umum yang sistematis, tetapi bukan satu-satunya cara. Untuk bilangan kecil, daftar faktor atau kelipatan sering lebih mudah dijelaskan. Untuk FPB, ada pula algoritma Euclid yang memanfaatkan sisa pembagian secara berulang.</p>
  <h4>Algoritma Euclid untuk FPB</h4>
  <p>Jika suatu bilangan membagi dua bilangan lain, faktor persekutuan kedua bilangan itu sama dengan faktor persekutuan pembagi dan sisanya. Kita dapat mengulangi pembagian sampai sisanya nol. Pembagi terakhir yang tidak nol adalah FPB.</p>
  <p>Contohnya, tentukan FPB dari 252 dan 105:</p>
  \[
  \begin{aligned}
  252&=2\times105+42\\
  105&=2\times42+21\\
  42&=2\times21+0
  \end{aligned}
  \]
  <p>Karena sisa terakhir yang tidak nol adalah 21, maka \(\operatorname{FPB}(252,105)=21\). Cara ini sangat efisien untuk bilangan besar. Untuk pengenalan awal, memahami daftar faktor dan faktorisasi prima tetap lebih penting.</p>
  <h4>Hubungan hasil kali FPB dan KPK</h4>
  <p>Untuk dua bilangan bulat positif \(a\) dan \(b\), berlaku hubungan:</p>
  \[
  \operatorname{FPB}(a,b)\times\operatorname{KPK}(a,b)=a\times b
  \]
  <p>Contohnya, untuk 12 dan 18, FPB-nya 6 dan KPK-nya 36. Hasil kali keduanya adalah \(6\times36=216\), sama dengan \(12\times18=216\).</p>
  <p>Hubungan ini dapat dijelaskan melalui faktorisasi prima. Pada FPB, pangkat terkecil dari setiap faktor prima dipilih. Pada KPK, pangkat terbesar dipilih. Jika kedua hasil dikalikan, setiap faktor prima akan muncul dengan jumlah pangkat yang sama seperti ketika kedua bilangan asal dikalikan. Hubungan tersebut berlaku untuk dua bilangan positif dan dapat dipakai sebagai pemeriksaan hasil, bukan sebagai pengganti pemahaman konsep.</p>
</section>

<section id="pl-faktor-kesalahan">
  <h3>12. Kesalahan yang sering terjadi</h3>
  <ul>
    <li><strong>Menganggap setiap pembagi sebagai faktor tanpa memeriksa sisanya.</strong> Faktor harus membagi bilangan secara tepat. Karena \(24\div5=4{,}8\), 5 bukan faktor dari 24.</li>
    <li><strong>Menyamakan faktor dengan kelipatan.</strong> Faktor 24 adalah pembagi yang membentuk 24, sedangkan kelipatan 24 diperoleh dari 24 dikalikan bilangan bulat positif.</li>
    <li><strong>Menganggap 1 sebagai bilangan prima.</strong> Bilangan prima harus mempunyai tepat dua faktor positif. Angka 1 hanya mempunyai satu faktor positif.</li>
    <li><strong>Menganggap semua bilangan ganjil sebagai prima.</strong> Angka 9, 15, dan 21 adalah ganjil tetapi komposit. Bilangan ganjil masih dapat memiliki faktor selain 1 dan dirinya sendiri.</li>
    <li><strong>Menghentikan faktorisasi ketika menemukan faktor ganjil atau kecil.</strong> Setiap cabang harus diuraikan sampai seluruh faktor akhirnya merupakan bilangan prima.</li>
    <li><strong>Mengambil pangkat terbesar saat mencari FPB.</strong> FPB memakai pangkat terkecil dari faktor prima yang sama-sama muncul. Pangkat terbesar digunakan untuk KPK.</li>
    <li><strong>Mengambil hanya faktor yang sama saat mencari KPK.</strong> KPK harus memuat semua faktor prima yang dibutuhkan oleh bilangan-bilangan asal, termasuk faktor yang hanya muncul pada salah satunya.</li>
    <li><strong>Memilih FPB atau KPK hanya dari kata “terbesar” atau “terkecil”.</strong> Tentukan dulu apakah persoalan berbicara tentang pembagian merata atau pola berulang.</li>
    <li><strong>Tidak memeriksa hasil.</strong> FPB harus membagi semua bilangan asal. KPK harus habis dibagi oleh semua bilangan asal.</li>
  </ul>
</section>

<section id="pl-faktor-ringkasan">
  <h3>13. Menghubungkan seluruh gagasan</h3>
  <p>Faktor dan kelipatan merupakan dua cara membaca hubungan perkalian. Faktor adalah bilangan yang dapat membagi suatu bilangan tanpa sisa. Kelipatan diperoleh dengan mengalikan bilangan asal dengan bilangan bulat positif.</p>
  <p>Bilangan prima mempunyai tepat dua faktor positif, sedangkan bilangan komposit mempunyai lebih dari dua faktor positif. Angka 1 bukan prima maupun komposit. Setiap bilangan bulat positif yang lebih besar dari 1 dapat ditulis secara tunggal sebagai hasil kali bilangan-bilangan prima, jika urutan faktor tidak diperhatikan.</p>
  <p>Faktor persekutuan adalah faktor yang sama-sama dimiliki beberapa bilangan. Faktor persekutuan yang paling besar disebut FPB. Kelipatan persekutuan adalah kelipatan yang sama-sama dimiliki beberapa bilangan. Kelipatan persekutuan positif yang paling kecil disebut KPK.</p>
  <p>Dalam persoalan, FPB sering digunakan untuk membagi atau mengelompokkan beberapa jumlah secara merata dengan ukuran terbesar. KPK sering digunakan untuk menentukan pertemuan pertama dari beberapa pola berulang. Kedua konsep dapat dihitung melalui daftar, faktorisasi prima, dan—untuk FPB—algoritma Euclid.</p>
  <p>Penguasaan faktor dan kelipatan akan membantu saat mempelajari pecahan. FPB dapat digunakan untuk menyederhanakan pecahan, sedangkan KPK membantu mencari penyebut persekutuan terkecil ketika menjumlahkan atau mengurangkan pecahan dengan penyebut berbeda. Hubungan inilah yang membuat modul ini menjadi jembatan penting dari Operasi Hitung menuju Pecahan dan Desimal.</p>
</section>

<section id="pl-faktor-istilah">
  <h3>Istilah penting dan rujukan belajar</h3>
  <dl class="pl-glossary">
    <div><dt>Faktor</dt><dd>Bilangan bulat positif yang membagi suatu bilangan bulat positif tanpa sisa.</dd></div>
    <div><dt>Pasangan faktor</dt><dd>Dua bilangan yang hasil kalinya sama dengan bilangan yang sedang diuraikan.</dd></div>
    <div><dt>Kelipatan</dt><dd>Hasil perkalian suatu bilangan dengan bilangan bulat positif.</dd></div>
    <div><dt>Keterbagian</dt><dd>Hubungan ketika suatu bilangan dapat dibagi oleh bilangan lain tanpa menghasilkan sisa.</dd></div>
    <div><dt>Bilangan prima</dt><dd>Bilangan bulat positif lebih dari 1 yang mempunyai tepat dua faktor positif.</dd></div>
    <div><dt>Bilangan komposit</dt><dd>Bilangan bulat positif lebih dari 1 yang mempunyai lebih dari dua faktor positif.</dd></div>
    <div><dt>Faktorisasi prima</dt><dd>Penulisan bilangan bulat positif lebih dari 1 sebagai perkalian faktor-faktor prima.</dd></div>
    <div><dt>Teorema dasar aritmetika</dt><dd>Pernyataan bahwa setiap bilangan bulat positif lebih dari 1 mempunyai faktorisasi prima yang tunggal jika urutan faktor tidak diperhatikan.</dd></div>
    <div><dt>Faktor persekutuan</dt><dd>Faktor yang dimiliki bersama oleh dua bilangan atau lebih.</dd></div>
    <div><dt>FPB</dt><dd>Faktor persekutuan positif yang paling besar dari dua bilangan atau lebih.</dd></div>
    <div><dt>Kelipatan persekutuan</dt><dd>Kelipatan yang sama-sama dimiliki oleh dua bilangan atau lebih.</dd></div>
    <div><dt>KPK</dt><dd>Kelipatan persekutuan positif yang paling kecil dari dua bilangan atau lebih.</dd></div>
    <div><dt>Algoritma Euclid</dt><dd>Metode menentukan FPB dengan melakukan pembagian berulang menggunakan sisa pembagian.</dd></div>
  </dl>
  <h4>Rujukan untuk memperdalam materi</h4>
  <ul class="pl-reference-list">
    <li><a href="https://repositori.kemendikdasmen.go.id/33608/1/5.%20Final%20Panduan%20Mata%20Pelajaran%20Matematika_12_09_2025_Revisi%203.pdf" target="_blank" rel="noopener noreferrer">Panduan Mata Pelajaran Matematika 2025 — Kemendikdasmen</a>. Acuan konteks pembelajaran KPK dan FPB pada Fase C.</li>
    <li><a href="https://www.khanacademy.org/math/algebra-home/pre-algebra/factors-multiples" target="_blank" rel="noopener noreferrer">Factors and multiples — Khan Academy</a>. Latihan pasangan faktor, kelipatan, bilangan prima, bilangan komposit, dan faktorisasi prima.</li>
    <li><a href="https://openstax.org/books/prealgebra-2e/pages/2-5-prime-factorization-and-the-least-common-multiple" target="_blank" rel="noopener noreferrer">Prime Factorization and the Least Common Multiple — OpenStax</a>. Penjelasan faktorisasi prima, pohon faktor, pembagian bertingkat, dan KPK.</li>
  </ul>
</section>
`
  };
})();
