(function () {
  'use strict';

  window.NalarineModuleContent = window.NalarineModuleContent || {};
  window.NalarineModuleContent.pecahan = {
    summary: 'Pecahan membantu kita menyatakan bagian, ukuran, dan hasil pembagian. Kita akan belajar membaca nilainya, membandingkannya, lalu menggunakannya dalam perhitungan.',
    objectives: 'Kamu dapat menjelaskan pecahan melalui beberapa model; membaca pembilang dan penyebut; menempatkan pecahan pada garis bilangan; memahami pecahan senilai; membandingkan dan menyederhanakan pecahan; melakukan empat operasi hitung; serta memakai pecahan untuk menyelesaikan persoalan yang melibatkan bagian dan keseluruhan.',
    prerequisite: 'Kamu sebaiknya sudah mengenal bilangan cacah serta penjumlahan, pengurangan, perkalian, dan pembagian. Pengetahuan tentang faktor, FPB, dan KPK akan membantu, terutama ketika menyederhanakan pecahan dan mencari penyebut yang sama. Namun, kamu tetap bisa mulai memahami arti pecahan meskipun belum lancar menggunakan FPB atau KPK.',
    html: String.raw`
<div class="pl-article-intro">
  <p>Di sebuah meja ada tiga roti yang akan dibagikan kepada empat orang. Kalau semua orang harus mendapat bagian sama banyak, berapa roti yang diterima setiap orang? Kita tidak bisa memberikan satu roti utuh kepada masing-masing orang. Roti perlu dibagi lagi. Setelah pembagian selesai, setiap orang mendapat \(\frac{3}{4}\) roti.</p>
  <p>Di situlah pecahan mulai terasa berguna. Bilangan cacah cukup untuk menghitung roti yang masih utuh: satu, dua, tiga. Namun, begitu satu roti dibagi, kita membutuhkan cara untuk menyatakan bagian yang lebih kecil dari satu. Pecahan memberi kita cara itu.</p>
  <p>Akan tetapi, pecahan bukan sekadar nama untuk potongan kue. \(\frac{3}{4}\) dapat menyatakan panjang pita, bagian dari waktu, isi wadah, hasil pembagian, atau sebuah titik pada garis bilangan. Nilainya tetap tiga perempat, apa pun benda atau besaran yang sedang kita ukur.</p>
  <p>Kita akan mulai dari bagaimana pecahan terbentuk. Setelah itu, kita akan melihat mengapa dua pecahan yang bentuknya berbeda bisa bernilai sama, bagaimana menentukan pecahan yang lebih besar, dan apa alasan di balik aturan penjumlahan, pengurangan, perkalian, serta pembagian. Perhitungan akan terasa jauh lebih masuk akal ketika satuan yang sedang dihitung sudah jelas.</p>
</div>

<section id="pl-pecahan-makna">
  <h3>1. Pecahan muncul ketika satu keseluruhan tidak cukup</h3>
  <p>Bilangan cacah dapat menyatakan banyak benda utuh. Kita bisa menghitung empat gelas, tujuh buku, atau dua meter kain. Masalahnya, pengukuran dan pembagian tidak selalu berhenti pada jumlah yang utuh. Setengah meter tetap merupakan panjang yang nyata, meskipun nilainya tidak sampai satu meter.</p>
  <p>Pecahan adalah bilangan yang dapat menyatakan bagian dari suatu keseluruhan, hasil pembagian, atau ukuran. Ketiga makna ini saling berhubungan. Kita bisa memahaminya lewat situasi yang berbeda.</p>
  <h4>Bagian dari keseluruhan</h4>
  <p>Satu loyang dipotong menjadi empat bagian dengan ukuran sama. Jika kamu mengambil satu potong, bagian yang diambil bernilai \(\frac{1}{4}\) dari seluruh loyang. Angka 4 pada penyebut memberi tahu bahwa satu loyang dibagi menjadi empat bagian sama besar. Angka 1 pada pembilang menunjukkan bahwa satu bagian sedang dihitung.</p>
  <p>Sekarang ambil tiga potong dari loyang yang sama. Bagian yang kamu miliki adalah \(\frac{3}{4}\). Kita tidak sedang menghitung tiga loyang; kita menghitung tiga bagian dari satu loyang.</p>
  <h4>Hasil pembagian</h4>
  <p>Kembali ke tiga roti yang dibagikan kepada empat orang. Setiap orang menerima jumlah yang sama. Artinya, kita menghitung \(3\div4\). Hasil pembagian itu dapat ditulis sebagai \(\frac{3}{4}\). Jadi, pecahan juga menjadi cara menuliskan hasil pembagian yang tidak menghasilkan bilangan bulat.</p>
  <h4>Ukuran</h4>
  <p>Bayangkan sebuah pita sepanjang satu meter. Jika pita itu dibagi menjadi empat bagian sama panjang, satu bagiannya berukuran \(\frac{1}{4}\) meter. Tiga bagian panjangnya \(\frac{3}{4}\) meter. Kali ini kita tidak sedang membicarakan benda yang dibagi untuk dibagikan kepada orang lain. Kita sedang mengukur panjang.</p>
  <p>Ada satu hal yang perlu selalu kamu perhatikan: <strong>keseluruhan acuannya harus jelas</strong>. Setengah dari satu meter adalah setengah meter. Setengah dari empat meter adalah dua meter. Penulisan pecahannya sama-sama \(\frac{1}{2}\), tetapi besaran yang diwakilinya berbeda karena ukuran keseluruhannya berbeda.</p>
  <p>Dalam pembahasan berikutnya, pecahan akan lebih sering diperlakukan sebagai bilangan yang memiliki nilai dan posisi. Makna bagian dari keseluruhan tetap penting, tetapi itu bukan satu-satunya cara untuk memahaminya.</p>
</section>

<section id="pl-pecahan-unit">
  <h3>2. Mengapa bagian pecahan harus sama besar?</h3>
  <p>Ambil selembar kertas, lalu lipat menjadi empat bagian. Jika semua bagian memiliki luas yang sama, satu bagian dapat disebut seperempat. Namun, bila lipatannya membuat satu bagian jauh lebih lebar daripada bagian lain, kita tidak bisa menyebut setiap potongan sebagai \(\frac{1}{4}\). Jumlah potongannya memang empat, tetapi ukurannya tidak sama.</p>
  <p>Inilah syarat penting dalam model bagian dari keseluruhan: satu keseluruhan harus dibagi menjadi bagian-bagian yang sama besar. Bentuk potongannya boleh berbeda. Bagian yang sama besar tidak harus selalu berbentuk persegi panjang atau segitiga; yang harus sama adalah ukurannya.</p>
  <figure class="pl-web-visual">
    <img src="https://upload.wikimedia.org/wikipedia/commons/6/6b/FractionStrips.PNG" alt="Pita pecahan yang menunjukkan satu keseluruhan dibagi menjadi beberapa bagian sama besar" loading="lazy" decoding="async">
    <figcaption>Setiap baris mewakili satu keseluruhan yang sama panjang. Pembagian yang berbeda menghasilkan ukuran bagian yang berbeda pula.</figcaption>
  </figure>
  <h4>Membaca pembilang dan penyebut</h4>
  <p>Pada pecahan \(\frac{a}{b}\), bilangan di atas garis disebut <strong>pembilang</strong>, sedangkan bilangan di bawah garis disebut <strong>penyebut</strong>. Untuk pecahan dengan penyebut positif:</p>
  <ul>
    <li>Penyebut \(b\) menentukan banyaknya bagian sama besar dalam satu keseluruhan.</li>
    <li>Pembilang \(a\) menunjukkan berapa banyak bagian berukuran \(\frac{1}{b}\) yang kita hitung.</li>
  </ul>
  <p>Misalnya, \(\frac{3}{5}\) berarti satu keseluruhan dibagi menjadi lima bagian sama besar, kemudian tiga bagian dihitung. Setiap bagian bernilai \(\frac{1}{5}\). Tiga bagian itu dapat ditulis sebagai \(\frac{1}{5}+\frac{1}{5}+\frac{1}{5}=\frac{3}{5}\).</p>
  <p>Pecahan dengan pembilang 1 disebut <strong>pecahan satuan</strong>. Contohnya \(\frac{1}{2}\), \(\frac{1}{3}\), dan \(\frac{1}{8}\). Pecahan lain dapat dibentuk dari beberapa pecahan satuan yang sama. Lima per delapan, misalnya, terdiri atas lima unit \(\frac{1}{8}\).</p>
  <p>Bandingkan \(\frac{1}{4}\) dan \(\frac{1}{8}\). Jika panjang keseluruhannya sama, pita yang dibagi menjadi delapan bagian menghasilkan potongan lebih pendek daripada pita yang dibagi menjadi empat bagian. Karena itu, \(\frac{1}{8}\) lebih kecil daripada \(\frac{1}{4}\). Penyebut yang lebih besar berarti bagian satuannya lebih kecil, selama keseluruhannya tetap sama.</p>
  <p>Penyebut tidak boleh nol karena pembagian dengan nol tidak memiliki nilai. Itulah alasan \(\frac{3}{0}\) tidak terdefinisi. Pembilang boleh nol: \(\frac{0}{5}=0\), sebab tidak ada satu pun unit seperlima yang diambil.</p>
</section>

<section id="pl-pecahan-garis">
  <h3>3. Membaca pecahan pada garis bilangan</h3>
  <p>Gambar potongan benda membantu kita membayangkan bagian dari keseluruhan. Namun, ada cara lain yang lebih kuat untuk melihat bahwa pecahan benar-benar merupakan bilangan: letakkan pecahan pada garis bilangan.</p>
  <p>Perhatikan jarak dari 0 ke 1. Jarak itu mewakili satu satuan penuh. Jika kita membaginya menjadi empat ruas yang sama panjang, setiap ruas bernilai \(\frac{1}{4}\). Tanda pertama setelah 0 menunjukkan \(\frac{1}{4}\), tanda kedua menunjukkan \(\frac{2}{4}\), dan tanda ketiga menunjukkan \(\frac{3}{4}\). Tanda terakhir tepat berada di angka 1 karena \(\frac{4}{4}=1\).</p>
  <figure class="pl-web-visual">
    <img src="https://upload.wikimedia.org/wikipedia/commons/6/60/Number_line_method.svg" alt="Garis bilangan dengan pembagian jarak yang teratur" loading="lazy" decoding="async">
    <figcaption>Garis bilangan membantu kita membaca posisi dan jarak suatu bilangan, bukan hanya menghitung potongan benda.</figcaption>
  </figure>
  <p>Urutan ini memberi beberapa informasi sekaligus. Pecahan \(\frac{1}{4}\) berada di antara 0 dan 1. Nilai \(\frac{2}{4}\) tepat di tengah, sehingga sama dengan \(\frac{1}{2}\). Sementara itu, \(\frac{3}{4}\) berada lebih dekat ke 1 daripada ke 0.</p>
  <p>Garis bilangan juga membantu ketika pembilang lebih besar daripada penyebut. Untuk mencapai \(\frac{5}{4}\), kita bergerak empat langkah seperempat hingga sampai di 1, lalu maju satu langkah lagi. Nilainya adalah \(1\frac{1}{4}\). Pecahan tidak harus berhenti di antara 0 dan 1.</p>
  <h4>Ada pecahan di antara dua pecahan</h4>
  <p>Misalnya, \(\frac{1}{3}\) berada di antara 0 dan 1, begitu pula \(\frac{1}{2}\). Ternyata masih ada pecahan di antara keduanya. Salah satunya adalah \(\frac{5}{12}\), sebab:</p>
  <p>\(\frac{1}{3}=\frac{4}{12}\), sedangkan \(\frac{1}{2}=\frac{6}{12}\). Maka \(\frac{5}{12}\) terletak tepat di antara keduanya.</p>
  <p>Garis bilangan dapat dibagi lagi menjadi ruas-ruas yang lebih kecil. Kita bisa terus melakukannya untuk menemukan pecahan lain di antara dua titik yang berbeda. Bahkan, di antara dua pecahan yang nilainya tidak sama selalu terdapat pecahan lain dalam jumlah tak terbatas. Gagasan ini dikenal sebagai <strong>kerapatan bilangan rasional</strong>.</p>
  <p>Pecahan negatif juga memiliki tempat pada garis bilangan. Contohnya, \(-\frac{3}{4}\) berada di sebelah kiri nol, sedangkan \(\frac{3}{4}\) berada di sebelah kanan. Keduanya sama jauh dari nol, tetapi arahnya berlawanan. Tanda negatif tidak mengubah ukuran pecahannya; tanda itu menunjukkan posisinya.</p>
</section>

<section id="pl-pecahan-bentuk">
  <h3>4. Pecahan wajar, tidak wajar, dan campuran</h3>
  <p>Cara menulis pecahan bisa berbeda, meskipun nilai yang ditunjukkannya sama. Untuk membaca bentuk-bentuk itu, kita melihat hubungan pembilang dengan penyebut.</p>
  <ul>
    <li><strong>Pecahan wajar</strong> memiliki pembilang lebih kecil daripada penyebut. Nilainya berada di antara 0 dan 1, misalnya \(\frac{3}{5}\).</li>
    <li><strong>Pecahan tidak wajar</strong> memiliki pembilang sama dengan atau lebih besar daripada penyebut, misalnya \(\frac{7}{4}\) atau \(\frac{5}{5}\).</li>
    <li><strong>Pecahan campuran</strong> menuliskan bilangan bulat bersama bagian pecahan, misalnya \(1\frac{3}{4}\).</li>
  </ul>
  <p>Kata “tidak wajar” bukan berarti salah. Pecahan \(\frac{7}{4}\) sah dan nilainya lebih besar daripada 1. Penulisan \(1\frac{3}{4}\) hanya membuat jumlah keseluruhan dan sisanya lebih mudah dibaca.</p>
  <h4>Dari pecahan tidak wajar menjadi pecahan campuran</h4>
  <p>Ambil \(\frac{11}{4}\). Kita tahu bahwa satu keseluruhan terdiri atas empat perempat. Sebelas perempat berarti ada dua kelompok penuh berisi empat perempat, dengan tiga perempat tersisa.</p>
  <p>\(\frac{11}{4}=\frac{8}{4}+\frac{3}{4}=2\frac{3}{4}\)</p>
  <p>Pembagian 11 oleh 4 memberi hasil 2 dan sisa 3. Angka 2 menjadi bagian bulat, sedangkan sisa 3 menjadi pembilang. Penyebut tetap 4 karena ukuran setiap bagian masih seperempat.</p>
  <h4>Dari pecahan campuran menjadi pecahan tidak wajar</h4>
  <p>Sekarang lakukan kebalikannya. Pada \(2\frac{3}{4}\), dua keseluruhan masing-masing berisi empat perempat. Jadi, bagian bulatnya setara dengan delapan perempat. Tambahkan tiga perempat yang tersisa:</p>
  <p>\(2\frac{3}{4}=\frac{8}{4}+\frac{3}{4}=\frac{11}{4}\)</p>
  <p>Karena itu, cara cepatnya adalah mengalikan bilangan bulat dengan penyebut, lalu menambahkan pembilang. Hasilnya ditempatkan di atas penyebut semula. Langkah ini sebenarnya hanya menghitung kembali jumlah unit pecahan yang membentuk keseluruhan.</p>
  <p>Bilangan bulat juga bisa ditulis sebagai pecahan. Tiga sama dengan \(\frac{3}{1}\), \(\frac{6}{2}\), maupun \(\frac{12}{4}\). Ketiganya berada di titik yang sama pada garis bilangan. Bentuk penulisan boleh berubah; nilainya tidak.</p>
</section>

<section id="pl-pecahan-senilai">
  <h3>5. Pecahan senilai: angka berbeda, titiknya sama</h3>
  <p>Ambil sebatang cokelat. Jika kamu memakan satu dari dua bagian yang sama besar, berarti kamu mengambil \(\frac{1}{2}\) batang. Sekarang batang cokelat lain yang ukurannya sama dibagi menjadi empat bagian. Dua bagian dari batang kedua memiliki panjang yang persis sama dengan satu bagian pada batang pertama.</p>
  <p>Dengan demikian, \(\frac{1}{2}\) dan \(\frac{2}{4}\) menunjukkan nilai yang sama. Keduanya disebut <strong>pecahan senilai</strong>. Kita dapat menemukan bentuk lain lagi, seperti \(\frac{3}{6}\), \(\frac{4}{8}\), atau \(\frac{5}{10}\). Semua berada pada posisi yang sama di garis bilangan.</p>
  <p>Mengapa hal ini bisa terjadi? Saat satu keseluruhan dibagi menjadi dua kali lebih banyak bagian, ukuran setiap bagian menjadi setengah dari ukuran sebelumnya. Jika jumlah bagian yang diambil juga dibuat dua kali lipat, panjang atau nilai yang kita miliki tetap sama.</p>
  <p>Aturan tersebut berlaku untuk bilangan apa pun yang sama dan tidak bernilai nol. Jika pembilang dan penyebut dikalikan dengan \(k\), nilai pecahan tidak berubah:</p>
  <p>\(\frac{a}{b}=\frac{a\times k}{b\times k}\), dengan \(b\ne0\) dan \(k\ne0\).</p>
  <p>Contohnya, ubah \(\frac{3}{5}\) menjadi pecahan dengan penyebut 20. Penyebut 5 perlu dikalikan 4. Pembilangnya juga harus dikalikan 4:</p>
  <p>\(\frac{3}{5}=\frac{3\times4}{5\times4}=\frac{12}{20}\)</p>
  <p>Angka 3 berubah menjadi 12 dan angka 5 berubah menjadi 20. Itu bukan berarti nilainya membesar empat kali. Kita memperbanyak jumlah bagian sekaligus memperkecil ukuran setiap bagian dengan perbandingan yang sama.</p>
  <h4>Bagaimana memeriksa dua pecahan senilai?</h4>
  <p>Misalnya, apakah \(\frac{4}{6}\) sama dengan \(\frac{2}{3}\)? Kalikan silang: \(4\times3=12\), dan \(2\times6=12\). Hasilnya sama, sehingga kedua pecahan senilai. Cara ini berguna untuk memeriksa, tetapi akan lebih mudah dipahami setelah kamu terbiasa melihat pecahan sebagai nilai, bukan dua angka yang berdiri sendiri.</p>
  <p>Jangan menambah angka yang sama pada pembilang dan penyebut untuk membuat pecahan senilai. Dari \(\frac{1}{2}\), jika masing-masing ditambah 1, kita mendapat \(\frac{2}{3}\), padahal \(\frac{2}{3}\) lebih besar daripada \(\frac{1}{2}\). Yang menjaga nilai tetap sama adalah mengalikan atau membagi pembilang dan penyebut dengan faktor yang sama.</p>
</section>

<section id="pl-pecahan-banding">
  <h3>6. Menentukan pecahan yang lebih besar</h3>
  <p>Membandingkan pecahan tidak selalu bisa dilakukan dengan melihat angka pembilang atau penyebut secara terpisah. Kita perlu membandingkan nilai keseluruhannya. Ada beberapa cara, dan memilih cara yang tepat biasanya membuat perhitungan lebih singkat.</p>
  <h4>Jika penyebutnya sama</h4>
  <p>Bandingkan \(\frac{3}{8}\) dan \(\frac{5}{8}\). Keduanya dibangun dari unit yang sama, yaitu seperdelapan. Pecahan kedua memiliki lima unit, sedangkan pecahan pertama hanya tiga. Maka \(\frac{5}{8}>\frac{3}{8}\).</p>
  <h4>Jika pembilangnya sama</h4>
  <p>Bagaimana dengan \(\frac{2}{3}\) dan \(\frac{2}{5}\)? Keduanya mengambil dua bagian, tetapi ukuran setiap bagian berbeda. Sepertiga lebih besar daripada seperlima. Dua bagian sepertiga karena itu lebih besar daripada dua bagian seperlima: \(\frac{2}{3}>\frac{2}{5}\).</p>
  <p>Aturan ini berlaku untuk pembilang positif yang sama. Semakin banyak bagian sama besar yang dipakai untuk membagi keseluruhan, semakin kecil ukuran satu bagiannya.</p>
  <h4>Gunakan pecahan acuan</h4>
  <p>Kita sering tidak perlu menghitung sampai tuntas untuk mengetahui letak sebuah pecahan. Angka 0, \(\frac{1}{2}\), dan 1 bisa menjadi patokan.</p>
  <p>Contohnya, \(\frac{3}{10}\) lebih kecil dari \(\frac{1}{2}\), karena setengah dari sepuluh bagian adalah lima bagian. Sementara itu, \(\frac{7}{8}\) lebih besar dari \(\frac{1}{2}\) dan mendekati 1. Perkiraan seperti ini sangat membantu untuk memeriksa apakah hasil perhitungan masuk akal.</p>
  <h4>Jika pembilang dan penyebut sama-sama berbeda</h4>
  <p>Bandingkan \(\frac{5}{8}\) dengan \(\frac{2}{3}\). Kita dapat mengubah keduanya menjadi pecahan berpenyebut 24, sebab 24 merupakan kelipatan terkecil dari 8 dan 3.</p>
  <p>\(\frac{5}{8}=\frac{15}{24}\), sedangkan \(\frac{2}{3}=\frac{16}{24}\).</p>
  <p>Karena 16 bagian per dua puluh empat lebih besar daripada 15 bagian per dua puluh empat, \(\frac{2}{3}\) adalah pecahan yang lebih besar.</p>
  <p>Ada jalan lebih cepat jika hanya dua pecahan yang hendak dibandingkan. Dengan penyebut positif, kita dapat membandingkan hasil perkalian silang: \(5\times3=15\) dan \(2\times8=16\). Karena 15 lebih kecil daripada 16, \(\frac{5}{8}<\frac{2}{3}\). Cara ini berasal dari membandingkan kedua pecahan setelah penyebutnya dibuat sama, bukan aturan ajaib yang perlu dihafalkan begitu saja.</p>
  <p>Untuk mengurutkan banyak pecahan, gunakan satu cara yang membuat semua nilainya mudah dibandingkan. Pecahan acuan cocok untuk perkiraan awal; penyebut bersama cocok ketika kita membutuhkan urutan yang pasti.</p>
</section>

<section id="pl-pecahan-sederhana">
  <h3>7. Menyederhanakan pecahan tanpa mengubah nilainya</h3>
  <p>Pecahan \(\frac{18}{24}\) dan \(\frac{3}{4}\) terlihat berbeda, tetapi menunjukkan nilai yang sama. Kita bisa menyebut bagian yang sama dengan angka yang lebih kecil. Bentuk yang paling ringkas disebut <strong>bentuk paling sederhana</strong>.</p>
  <p>Suatu pecahan sudah sederhana ketika pembilang dan penyebutnya tidak memiliki faktor persekutuan positif selain 1. Untuk menyederhanakan \(\frac{18}{24}\), kita mencari faktor terbesar yang dapat membagi 18 dan 24 sekaligus. Faktor itu adalah 6.</p>
  <p>\(\frac{18}{24}=\frac{18\div6}{24\div6}=\frac{3}{4}\)</p>
  <p>Hasil pembagiannya tidak mengubah nilai pecahan. Kita hanya menulisnya dengan unit yang lebih besar: tiga perempat, bukan delapan belas per dua puluh empat.</p>
  <h4>Gunakan FPB agar lebih cepat</h4>
  <p>Faktor Persekutuan Terbesar (FPB) adalah faktor terbesar yang dimiliki bersama oleh dua bilangan. FPB pembilang dan penyebut dapat langsung digunakan untuk menyederhanakan pecahan.</p>
  <p>Contoh lain: sederhanakan \(\frac{84}{126}\). FPB dari 84 dan 126 adalah 42. Maka:</p>
  <p>\(\frac{84}{126}=\frac{84\div42}{126\div42}=\frac{2}{3}\)</p>
  <p>Jika angka-angkanya cukup besar, faktorisasi prima dapat membantu menemukan FPB. Uraikan pembilang dan penyebut ke dalam perkalian faktor prima, lalu ambil faktor yang sama. Untuk 84 dan 126:</p>
  <p>\(84=2^2\times3\times7\), sedangkan \(126=2\times3^2\times7\).</p>
  <p>Faktor yang sama dengan pangkat terkecil adalah \(2\times3\times7=42\). Itulah FPB keduanya.</p>
  <p>Bagaimana kalau tidak langsung menemukan FPB? Kamu boleh membagi pembilang dan penyebut dengan faktor bersama yang lebih kecil, lalu mengulanginya. Misalnya, \(\frac{18}{24}\) dapat dibagi 2 menjadi \(\frac{9}{12}\), kemudian dibagi 3 menjadi \(\frac{3}{4}\). Cara itu tetap benar, hanya membutuhkan lebih banyak langkah.</p>
  <p>Perlu diingat: pembilang dan penyebut harus dibagi dengan faktor yang sama. Mengurangi keduanya dengan angka yang sama tidak mempertahankan nilai pecahan. Setelah selesai, periksa apakah masih ada faktor bersama selain 1.</p>
  <p>Tidak semua pecahan tidak wajar harus diubah menjadi pecahan campuran saat disederhanakan. Misalnya, \(\frac{14}{8}\) dapat disederhanakan menjadi \(\frac{7}{4}\). Bentuk ini sudah paling sederhana, walaupun nilainya lebih besar dari satu.</p>
</section>

<section id="pl-pecahan-tambah">
  <h3>8. Menjumlahkan dan mengurangkan pecahan berpenyebut sama</h3>
  <p>Bayangkan kamu memiliki \(\frac{2}{7}\) meter pita, lalu mendapat tambahan \(\frac{3}{7}\) meter. Kedua panjang itu memakai satuan yang sama: satu unit seper tujuh meter. Menggabungkannya berarti mengumpulkan dua unit dengan tiga unit lainnya.</p>
  <p>\(\frac{2}{7}+\frac{3}{7}=\frac{2+3}{7}=\frac{5}{7}\)</p>
  <p>Penyebut tetap 7 karena ukuran setiap unit tidak berubah. Yang bertambah hanya jumlah unit yang kita punya.</p>
  <p>Hal yang sama berlaku untuk pengurangan. Jika panjang tali semula \(\frac{6}{9}\) meter dan dipotong \(\frac{2}{9}\) meter, sisanya:</p>
  <p>\(\frac{6}{9}-\frac{2}{9}=\frac{6-2}{9}=\frac{4}{9}\)</p>
  <p>Empat per sembilan sudah dalam bentuk sederhana. Tidak ada faktor yang sama antara 4 dan 9 selain 1.</p>
  <h4>Jumlahnya bisa mencapai atau melewati satu</h4>
  <p>Empat per tujuh ditambah lima per tujuh menghasilkan sembilan per tujuh. Hasilnya lebih dari satu karena kita memiliki sembilan unit seper tujuh, sedangkan satu keseluruhan terdiri atas tujuh unit.</p>
  <p>\(\frac{4}{7}+\frac{5}{7}=\frac{9}{7}=1\frac{2}{7}\)</p>
  <p>Pengurangan juga bisa dimulai dari satu keseluruhan. Karena \(1=\frac{8}{8}\), maka:</p>
  <p>\(1-\frac{3}{8}=\frac{8}{8}-\frac{3}{8}=\frac{5}{8}\)</p>
  <p>Untuk pecahan yang nilainya bertanda, pengurangan dapat menghasilkan bilangan negatif. Contohnya, \(\frac{2}{5}-\frac{4}{5}=-\frac{2}{5}\). Hasil ini masuk akal karena kita mengambil empat unit seperlima, padahal yang tersedia hanya dua.</p>
  <p>Aturannya berasal dari satuan yang sama: kita dapat menjumlahkan atau mengurangkan banyaknya unit, bukan mengubah ukuran unitnya. Itu sebabnya penyebut tidak ikut dijumlahkan atau dikurangkan.</p>
</section>

<section id="pl-pecahan-tambah-beda">
  <h3>9. Menyamakan satuan sebelum menjumlahkan pecahan</h3>
  <p>Satu setengah meter dan satu pertiga meter tidak dapat langsung digabungkan dengan cara menjumlahkan angka atasnya. Satu bagian dari \(\frac{1}{2}\) tidak sama besar dengan satu bagian dari \(\frac{1}{3}\). Kita sedang memakai dua satuan yang berbeda.</p>
  <p>Bayangkan kamu mengukur panjang meja dengan penggaris yang satuannya berbeda. Sebelum menjumlahkan hasil pengukuran, kamu perlu mengubahnya ke satuan yang sama. Pada pecahan, pekerjaan itu dilakukan dengan mencari <strong>penyebut bersama</strong>.</p>
  <h4>Contoh: setengah ditambah sepertiga</h4>
  <p>Kelipatan 2 adalah 2, 4, 6, 8, dan seterusnya. Kelipatan 3 adalah 3, 6, 9, 12, dan seterusnya. Kelipatan positif terkecil yang sama adalah 6. Jadi, kedua pecahan dapat ditulis dalam satuan per enam.</p>
  <p>\(\frac{1}{2}=\frac{3}{6}\), karena pembilang dan penyebut dikalikan 3.</p>
  <p>\(\frac{1}{3}=\frac{2}{6}\), karena pembilang dan penyebut dikalikan 2.</p>
  <p>Sekarang satuannya sama. Kita dapat menjumlahkannya:</p>
  <p>\(\frac{3}{6}+\frac{2}{6}=\frac{5}{6}\)</p>
  <p>Setengah ditambah sepertiga sama dengan lima per enam. Tidak ada bagian yang hilang atau bertambah saat kita mengubah bentuk pecahan. Kita hanya mengubah nama satuannya supaya bisa dihitung bersama.</p>
  <h4>Mengapa KPK digunakan?</h4>
  <p>Kelipatan Persekutuan Terkecil (KPK) dari penyebut memberi penyebut bersama yang paling kecil. Menggunakannya biasanya membuat angka lebih sederhana, meskipun penyebut bersama lain yang merupakan kelipatan keduanya juga boleh dipakai.</p>
  <p>Misalnya, hitung \(\frac{3}{4}+\frac{2}{3}\). KPK dari 4 dan 3 adalah 12. Ubah masing-masing pecahan:</p>
  <p>\(\frac{3}{4}=\frac{9}{12}\quad\text{dan}\quad\frac{2}{3}=\frac{8}{12}\)</p>
  <p>\(\frac{9}{12}+\frac{8}{12}=\frac{17}{12}=1\frac{5}{12}\)</p>
  <p>Hasilnya lebih dari satu. Itu wajar karena tiga perempat sudah cukup dekat dengan satu, lalu masih ditambah dua pertiga.</p>
  <h4>Pengurangan memakai cara yang sama</h4>
  <p>Untuk menghitung \(\frac{5}{6}-\frac{3}{8}\), penyebut bersama terkecilnya adalah 24. Enam perlu dikalikan 4, sementara delapan perlu dikalikan 3.</p>
  <p>\(\frac{5}{6}=\frac{20}{24}\quad\text{dan}\quad\frac{3}{8}=\frac{9}{24}\)</p>
  <p>\(\frac{20}{24}-\frac{9}{24}=\frac{11}{24}\)</p>
  <p>Jangan hanya mengalikan penyebut. Pembilang harus ikut dikalikan dengan faktor yang sama agar nilai pecahan tetap. Jika \(\frac{3}{4}\) diubah menjadi penyebut 12, bentuk yang benar adalah \(\frac{9}{12}\), bukan \(\frac{3}{12}\).</p>
</section>

<section id="pl-pecahan-kali">
  <h3>10. Perkalian pecahan: mengambil bagian dari suatu nilai</h3>
  <p>Kata “dari” sering menjadi petunjuk bahwa kita sedang mencari perkalian. Misalnya, \(\frac{2}{3}\) dari 12 berarti dua pertiga dari jumlah 12. Kita membagi 12 menjadi tiga kelompok sama banyak, kemudian mengambil dua kelompok.</p>
  <p>\(\frac{2}{3}\times12=8\)</p>
  <p>Pada pecahan, gagasan yang sama berlaku walaupun nilai awalnya juga berupa pecahan. Misalnya, berapa \(\frac{2}{3}\) dari \(\frac{3}{4}\)?</p>
  <p>Bayangkan sebuah persegi panjang yang seluruh luasnya bernilai 1. Arsir tiga perempat bagian terlebih dahulu. Untuk mengambil dua pertiga dari daerah itu, bagi daerah yang sudah diarsir menjadi tiga bagian sama besar dan ambil dua di antaranya. Daerah yang terpilih menempati enam dari dua belas bagian kecil.</p>
  <p>\(\frac{2}{3}\times\frac{3}{4}=\frac{6}{12}=\frac{1}{2}\)</p>
  <p>Model luas membantu kita melihat dari mana aturan perkalian berasal: pembilang dikalikan dengan pembilang, penyebut dikalikan dengan penyebut.</p>
  <p>\(\frac{a}{b}\times\frac{c}{d}=\frac{a\times c}{b\times d}\), dengan \(b\ne0\) dan \(d\ne0\).</p>
  <h4>Hasil perkalian tidak selalu lebih besar</h4>
  <p>Ini salah satu hal yang sering terasa aneh saat pertama kali mempelajari pecahan. Pada bilangan cacah positif, perkalian biasanya menghasilkan angka yang lebih besar dari faktor-faktornya. Namun, jika kita mengalikan dengan pecahan antara 0 dan 1, hasilnya justru mengecil.</p>
  <p>Setengah dari 8 adalah 4. Nilai 4 lebih kecil daripada 8 karena kita hanya mengambil separuhnya. Begitu pula \(\frac{1}{2}\times\frac{3}{4}=\frac{3}{8}\), yang lebih kecil daripada \(\frac{3}{4}\).</p>
  <p>Sebaliknya, mengalikan bilangan positif dengan pecahan lebih dari 1 dapat memperbesar nilai. Contohnya, \(\frac{3}{2}\times4=6\). Kita mengambil satu setengah kali dari 4, yaitu 4 ditambah setengahnya lagi.</p>
  <h4>Menyederhanakan sebelum mengalikan</h4>
  <p>Perhitungan dapat dibuat lebih ringan dengan menyederhanakan faktor yang sama antara pembilang dan penyebut sebelum melakukan perkalian. Misalnya:</p>
  <p>\(\frac{6}{35}\times\frac{14}{9}\)</p>
  <p>Angka 6 dan 9 sama-sama dapat dibagi 3. Angka 14 dan 35 sama-sama dapat dibagi 7. Setelah disederhanakan, perhitungannya menjadi:</p>
  <p>\(\frac{2}{5}\times\frac{2}{3}=\frac{4}{15}\)</p>
  <p>Ini hanya cara mempersingkat perhitungan. Nilai pecahannya tetap sama karena kita membagi faktor pembilang dan penyebut dengan bilangan yang sama.</p>
</section>

<section id="pl-pecahan-bagi">
  <h3>11. Pembagian pecahan dan arti kebalikan</h3>
  <p>Pembagian pecahan lebih mudah dipahami jika kita mulai dari pertanyaan yang jelas. Ada dua bentuk pertanyaan pembagian: berapa besar bagian yang diterima setiap orang, atau ada berapa kelompok dengan ukuran tertentu di dalam suatu jumlah?</p>
  <h4>Berapa banyak potongan yang dapat dibuat?</h4>
  <p>Kamu mempunyai pita sepanjang \(\frac{3}{4}\) meter. Pita itu akan dipotong menjadi beberapa bagian, masing-masing sepanjang \(\frac{1}{8}\) meter. Berapa potongan yang bisa dibuat?</p>
  <p>Kita sedang mencari banyaknya unit seperdelapan yang termuat dalam tiga perempat. Ubah \(\frac{3}{4}\) menjadi pecahan berpenyebut 8:</p>
  <p>\(\frac{3}{4}=\frac{6}{8}\)</p>
  <p>Ada enam unit seperdelapan di dalam \(\frac{6}{8}\). Jadi, pita itu dapat menghasilkan 6 potongan.</p>
  <p>\(\frac{3}{4}\div\frac{1}{8}=6\)</p>
  <p>Hasilnya berupa bilangan yang lebih besar daripada \(\frac{3}{4}\). Ini tidak salah. Kita sedang menghitung jumlah potongan kecil, bukan panjang pita. Justru karena setiap potongan hanya seperdelapan meter, jumlah potongannya menjadi enam.</p>
  <h4>Mengapa pecahan pembagi dibalik?</h4>
  <p>Misalkan kita mencari nilai \(x\) yang memenuhi \(x\times\frac{1}{8}=\frac{3}{4}\). Untuk mengetahui berapa \(x\), kita perlu membatalkan perkalian dengan \(\frac{1}{8}\). Bilangan yang jika dikalikan dengan \(\frac{1}{8}\) menghasilkan 1 adalah 8.</p>
  <p>Bilangan seperti itu disebut <strong>kebalikan</strong>. Kebalikan dari \(\frac{1}{8}\) adalah 8, atau \(\frac{8}{1}\), karena:</p>
  <p>\(\frac{1}{8}\times\frac{8}{1}=1\)</p>
  <p>Itulah asal aturan pembagian pecahan. Membagi dengan suatu pecahan bukan nol sama dengan mengalikan dengan kebalikannya.</p>
  <p>\(\frac{a}{b}\div\frac{c}{d}=\frac{a}{b}\times\frac{d}{c}\), dengan \(b\ne0\), \(d\ne0\), dan \(c\ne0\).</p>
  <p>Contoh lain: \(\frac{3}{4}\div\frac{2}{3}\). Balik pecahan kedua, lalu kalikan:</p>
  <p>\(\frac{3}{4}\times\frac{3}{2}=\frac{9}{8}=1\frac{1}{8}\)</p>
  <p>Hanya pecahan pembagi yang dibalik. Pecahan pertama tetap karena ia adalah jumlah yang sedang kita bagi.</p>
  <h4>Hasil pembagian bisa lebih kecil atau lebih besar</h4>
  <p>Jika \(\frac{1}{2}\) meter dibagi menjadi potongan sepanjang \(\frac{1}{4}\) meter, kita memperoleh dua potongan. Maka \(\frac{1}{2}\div\frac{1}{4}=2\). Namun, jika setengah meter dibagi dengan ukuran tiga perempat meter, hasilnya \(\frac{2}{3}\). Artinya, tiga perempat meter tidak muat satu kali penuh di dalam setengah meter.</p>
  <p>Pembagian dengan nol tidak mempunyai hasil. Karena itu, pecahan yang menjadi pembagi tidak boleh bernilai nol.</p>
</section>

<section id="pl-pecahan-campuran">
  <h3>12. Menghitung dengan pecahan campuran</h3>
  <p>Pecahan campuran sering muncul saat kita mengukur panjang, berat, atau bahan resep. Misalnya, sebuah papan panjangnya \(1\frac{1}{2}\) meter. Untuk menghitung dengan pecahan lain, kita dapat mengubahnya menjadi pecahan tidak wajar terlebih dahulu.</p>
  <p>\(1\frac{1}{2}=\frac{3}{2}\)</p>
  <p>Cara ini membuat semua bilangan ditulis dalam bentuk yang sama. Kita tidak perlu menangani bagian bulat dan bagian pecahan secara terpisah.</p>
  <h4>Menjumlahkan dua pecahan campuran</h4>
  <p>Misalnya, hitung \(1\frac{1}{2}+2\frac{1}{3}\). Ubah ke pecahan tidak wajar:</p>
  <p>\(1\frac{1}{2}=\frac{3}{2}\), dan \(2\frac{1}{3}=\frac{7}{3}\).</p>
  <p>KPK dari 2 dan 3 adalah 6. Setelah disamakan penyebutnya:</p>
  <p>\(\frac{3}{2}+\frac{7}{3}=\frac{9}{6}+\frac{14}{6}=\frac{23}{6}\)</p>
  <p>Jika ditulis sebagai pecahan campuran, hasilnya \(3\frac{5}{6}\).</p>
  <h4>Meminjam satu keseluruhan saat mengurangkan</h4>
  <p>Perhatikan \(2\frac{1}{4}-\frac{3}{4}\). Kita tidak memiliki tiga perempat pada bagian pecahannya, jadi satu bilangan bulat perlu diubah menjadi empat perempat.</p>
  <p>\(2\frac{1}{4}=1+\frac{4}{4}+\frac{1}{4}=1+\frac{5}{4}\)</p>
  <p>Sekarang pengurangannya bisa dilakukan:</p>
  <p>\(1+\frac{5}{4}-\frac{3}{4}=1+\frac{2}{4}=1\frac{1}{2}\)</p>
  <p>Satu keseluruhan boleh ditulis sebagai \(\frac{4}{4}\) karena empat perempat tepat membentuk satu utuh. Kita tidak sedang meminjam nilai baru; kita hanya mengganti satu bentuk penulisan dengan bentuk lain yang senilai.</p>
  <p>Untuk perkalian atau pembagian pecahan campuran, mengubahnya menjadi pecahan tidak wajar biasanya lebih praktis. Contohnya, \(1\frac{1}{2}\times\frac{2}{3}=\frac{3}{2}\times\frac{2}{3}=1\).</p>
  <p>Jika sebuah soal memuat lebih dari satu operasi, urutannya tetap perlu dijaga. Kerjakan tanda kurung lebih dahulu, lalu perkalian dan pembagian, kemudian penjumlahan dan pengurangan. Untuk operasi yang tingkatnya sama, hitung dari kiri ke kanan.</p>
</section>

<section id="pl-pecahan-kontekstual">
  <h3>13. Memakai pecahan dalam situasi nyata</h3>
  <p>Pecahan sering muncul ketika kita mengetahui sebagian dari suatu jumlah, lalu ingin mencari jumlah bagian itu atau justru keseluruhannya. Dua pertanyaan ini mirip, tetapi operasi yang digunakan berbeda.</p>
  <h4>Mencari bagian dari suatu jumlah</h4>
  <p>Sebuah kelompok belajar berisi 30 siswa. Dua perlima dari seluruh siswa memilih kegiatan membaca. Berapa siswa yang memilih kegiatan itu?</p>
  <p>Kita mencari \(\frac{2}{5}\) dari 30. Artinya, 30 dibagi menjadi lima kelompok sama banyak, lalu kita mengambil dua kelompok.</p>
  <p>\(30\div5=6\), kemudian \(6\times2=12\).</p>
  <p>Jadi, ada 12 siswa. Dalam bentuk perkalian, perhitungannya adalah \(\frac{2}{5}\times30=12\).</p>
  <h4>Mencari keseluruhan dari bagian yang diketahui</h4>
  <p>Sebuah tangki terisi \(\frac{3}{4}\) dari kapasitasnya. Jumlah air di dalamnya 18 liter. Berapa kapasitas tangki saat penuh?</p>
  <p>Di sini, 18 liter bukan keseluruhan. Angka itu baru mewakili tiga perempat dari kapasitas. Untuk kembali ke satu keseluruhan, kita membagi 18 dengan \(\frac{3}{4}\):</p>
  <p>\(18\div\frac{3}{4}=18\times\frac{4}{3}=24\)</p>
  <p>Kapasitas penuh tangki adalah 24 liter. Kita dapat memeriksanya: tiga perempat dari 24 memang 18.</p>
  <h4>Jangan tertukar antara pecahan dan rasio</h4>
  <p>Dalam sebuah kotak ada dua kelereng merah dan tiga kelereng putih. Pecahan kelereng merah dari seluruh kelereng adalah \(\frac{2}{5}\), karena jumlah seluruhnya lima. Namun, rasio kelereng merah terhadap putih adalah \(2:3\).</p>
  <p>Keduanya saling berkaitan, tetapi tidak menyatakan hal yang persis sama. Pecahan \(\frac{2}{5}\) membandingkan bagian merah dengan seluruh isi kotak. Rasio \(2:3\) membandingkan banyak kelereng merah langsung dengan banyak kelereng putih. Perbedaan ini akan penting ketika kita masuk ke materi rasio dan proporsi.</p>
  <h4>Hubungan pecahan dengan desimal dan persentase</h4>
  <p>Satu nilai dapat ditulis dengan beberapa cara. Setengah sama dengan 0,5 atau 50%. Tiga perempat sama dengan 0,75 atau 75%. Bentuk desimal diperoleh dengan membagi pembilang dengan penyebut, sedangkan persentase menyatakan nilai per seratus.</p>
  <p>\(\frac{1}{2}=0,5=50\%\)</p>
  <p>\(\frac{3}{4}=0,75=75\%\)</p>
  <p>\(\frac{7}{20}=0,35=35\%\)</p>
  <p>Tidak semua pecahan menghasilkan desimal yang berhenti. Satu pertiga menjadi \(0,333\ldots\), dengan angka 3 yang terus berulang. Satu per enam menjadi \(0,1666\ldots\). Ini terjadi karena penyebutnya tidak dapat diubah menjadi 10, 100, 1.000, dan seterusnya dengan mengalikan bilangan bulat.</p>
  <p>Ada aturan yang bisa membantu mengenalinya. Setelah pecahan disederhanakan, desimalnya berhenti jika penyebut hanya memiliki faktor prima 2 dan/atau 5. Penyebut 20, misalnya, terdiri dari \(2^2\times5\), sehingga \(\frac{7}{20}=0,35\). Penyebut 6 memiliki faktor 2 dan 3, sehingga \(\frac{1}{6}\) menghasilkan desimal berulang.</p>
</section>

<section id="pl-pecahan-kesalahan">
  <h3>14. Kekeliruan yang sering muncul</h3>
  <p>Kesalahan pecahan sering berawal dari kebiasaan membaca pembilang dan penyebut sebagai dua bilangan yang terpisah. Padahal, keduanya bekerja bersama untuk membentuk satu nilai. Beberapa contoh berikut bisa menjadi bahan untuk memeriksa cara berpikirmu.</p>
  <div class="pl-place-table-wrap">
    <table class="pl-place-table">
      <thead><tr><th>Kekeliruan</th><th>Letak masalahnya</th><th>Perbaikan</th></tr></thead>
      <tbody>
        <tr><td>Menganggap \(\frac{1}{8}\) lebih besar daripada \(\frac{1}{4}\) karena 8 lebih besar.</td><td>Yang dibandingkan bukan penyebutnya sebagai bilangan cacah, melainkan ukuran bagiannya.</td><td>Gunakan keseluruhan yang sama. Satu dari delapan bagian lebih kecil daripada satu dari empat bagian.</td></tr>
        <tr><td>Menjumlahkan pembilang dan penyebut sekaligus.</td><td>Ukuran satuan pecahan ikut berubah, padahal kedua bagian yang dijumlahkan belum tentu satuan yang sama.</td><td>Ubah dahulu menjadi pecahan senilai dengan penyebut bersama.</td></tr>
        <tr><td>Mengubah penyebut tanpa mengubah pembilang.</td><td>Jumlah bagian berubah, tetapi ukuran bagian tidak disesuaikan.</td><td>Kalikan atau bagi pembilang dan penyebut dengan faktor yang sama.</td></tr>
        <tr><td>Menambah angka yang sama pada pembilang dan penyebut.</td><td>Penambahan tidak menjaga rasio antara keduanya.</td><td>Gunakan perkalian atau pembagian dengan faktor yang sama untuk membuat pecahan senilai.</td></tr>
        <tr><td>Menganggap hasil perkalian pecahan selalu lebih besar.</td><td>Perkalian dengan bilangan antara 0 dan 1 justru memperkecil nilai positif.</td><td>Perkirakan dahulu apakah pecahan pengali lebih kecil atau lebih besar dari 1.</td></tr>
        <tr><td>Membalik pecahan pertama ketika membagi.</td><td>Perubahan menjadi perkalian dengan kebalikan hanya berlaku pada bilangan pembagi.</td><td>Pertahankan pecahan pertama, lalu balik pecahan kedua.</td></tr>
        <tr><td>Menganggap hasil pembagian pecahan harus lebih kecil.</td><td>Pembagian dengan pecahan kecil dapat menghasilkan banyak kelompok.</td><td>Tafsirkan hasilnya. Setengah meter berisi dua potongan seperempat meter.</td></tr>
      </tbody>
    </table>
  </div>
  <p>Ada kebiasaan sederhana yang sangat membantu: sebelum menghitung, perkirakan dulu hasilnya. Jika kamu mengalikan 8 dengan \(\frac{1}{2}\), hasilnya seharusnya sekitar setengah dari 8. Jika menjumlahkan \(\frac{3}{4}\) dan \(\frac{2}{3}\), hasilnya pasti lebih besar dari 1 karena kedua pecahan itu masing-masing sudah lebih dari setengah.</p>
  <p>Perkiraan tidak menggantikan perhitungan. Fungsinya untuk memberi tanda saat jawaban terlalu jauh dari nilai yang masuk akal. Dengan begitu, kamu tidak hanya tahu apakah suatu langkah hitung benar, tetapi juga dapat menilai apakah jawabannya masuk akal.</p>
</section>

<section id="pl-pecahan-ringkasan">
  <h3>15. Menyatukan makna dan cara menghitung</h3>
  <p>Kita sudah melihat bahwa pecahan dapat dibaca sebagai bagian dari keseluruhan, hasil pembagian, dan ukuran pada garis bilangan. Ketiganya membantu menjelaskan satu hal yang sama: pecahan adalah bilangan yang mempunyai nilai tertentu.</p>
  <p>Pembilang dan penyebut bukan dua angka yang berdiri sendiri. Penyebut menentukan ukuran unit, sedangkan pembilang menunjukkan berapa banyak unit yang dihitung. Karena itu, \(\frac{3}{4}\) dan \(\frac{6}{8}\) bisa berada pada titik yang sama, sementara \(\frac{3}{8}\) berada lebih dekat ke nol.</p>
  <p>Hubungan ini juga menjelaskan operasi hitung. Saat menjumlahkan atau mengurangkan, kita perlu memakai unit yang sama. Saat mengalikan, kita dapat menafsirkan operasi sebagai mengambil bagian dari suatu nilai. Saat membagi, kita mencari ukuran kelompok atau banyaknya kelompok yang dapat dibentuk.</p>
  <h4>Satu persoalan, beberapa gagasan</h4>
  <p>Sebuah botol berisi \(\frac{3}{4}\) liter jus. Jus itu akan dituangkan ke gelas-gelas kecil yang masing-masing memuat \(\frac{1}{8}\) liter. Untuk mengetahui jumlah gelas, kita menggunakan pembagian:</p>
  <p>\(\frac{3}{4}\div\frac{1}{8}=\frac{6}{8}\div\frac{1}{8}=6\)</p>
  <p>Di sini, pecahan senilai membantu kita melihat bahwa tiga perempat sama dengan enam per delapan. Setelah satuannya sama, jumlah gelas terlihat langsung: ada enam unit seperdelapan liter di dalam botol.</p>
  <p>Contoh tersebut menghubungkan beberapa hal yang telah kita pelajari. Kita membaca nilai pecahan, mengubah bentuknya tanpa mengubah nilai, lalu menggunakan pembagian untuk menjawab persoalan. Dalam soal lain, urutan berpikirnya mungkin berbeda. Yang terpenting adalah memahami besaran yang diketahui, besaran yang ditanyakan, dan hubungan di antara keduanya.</p>
  <p>Bekal ini akan dipakai lagi ketika kita mempelajari desimal dan persentase. Ketiganya merupakan cara berbeda untuk menyatakan nilai bilangan rasional. Setelah itu, pemahaman pecahan juga membantu saat membahas rasio, proporsi, dan laju.</p>
</section>

<section id="pl-pecahan-istilah">
  <h3>16. Istilah yang akan sering digunakan</h3>
  <dl class="pl-glossary">
    <div><dt>Pecahan</dt><dd>Bilangan yang dapat menyatakan bagian dari keseluruhan, hasil pembagian, atau ukuran.</dd></div>
    <div><dt>Pembilang</dt><dd>Bilangan di atas garis pecahan. Pembilang menunjukkan banyaknya unit pecahan yang sedang dihitung.</dd></div>
    <div><dt>Penyebut</dt><dd>Bilangan di bawah garis pecahan. Penyebut menunjukkan banyaknya bagian sama besar dalam satu keseluruhan dan tidak boleh bernilai nol.</dd></div>
    <div><dt>Pecahan satuan</dt><dd>Pecahan dengan pembilang 1, seperti \(\frac{1}{3}\) atau \(\frac{1}{8}\).</dd></div>
    <div><dt>Pecahan wajar</dt><dd>Pecahan dengan pembilang lebih kecil daripada penyebut; nilainya berada di antara 0 dan 1 untuk pecahan positif.</dd></div>
    <div><dt>Pecahan tidak wajar</dt><dd>Pecahan dengan pembilang sama dengan atau lebih besar daripada penyebut.</dd></div>
    <div><dt>Pecahan campuran</dt><dd>Penulisan yang menggabungkan bilangan bulat dan pecahan, misalnya \(2\frac{1}{3}\).</dd></div>
    <div><dt>Pecahan senilai</dt><dd>Pecahan yang bentuk penulisannya berbeda, tetapi menunjukkan nilai yang sama.</dd></div>
    <div><dt>Garis bilangan</dt><dd>Garis yang menunjukkan urutan dan posisi bilangan. Jarak dari nol menggambarkan besar nilai bilangan.</dd></div>
    <div><dt>Pecahan acuan</dt><dd>Nilai yang digunakan sebagai patokan perbandingan, misalnya 0, \(\frac{1}{2}\), dan 1.</dd></div>
    <div><dt>Bentuk paling sederhana</dt><dd>Penulisan pecahan ketika pembilang dan penyebut tidak memiliki faktor persekutuan positif selain 1.</dd></div>
    <div><dt>FPB</dt><dd>Faktor Persekutuan Terbesar, yaitu faktor terbesar yang membagi dua bilangan atau lebih tanpa sisa.</dd></div>
    <div><dt>KPK</dt><dd>Kelipatan Persekutuan Terkecil, yaitu kelipatan positif terkecil yang dimiliki bersama oleh dua bilangan atau lebih.</dd></div>
    <div><dt>Penyebut bersama</dt><dd>Penyebut yang sama pada dua atau lebih pecahan setelah nilainya ditulis dalam bentuk senilai.</dd></div>
    <div><dt>Kebalikan</dt><dd>Bilangan yang jika dikalikan dengan bilangan asal menghasilkan 1. Kebalikan dari \(\frac{a}{b}\) adalah \(\frac{b}{a}\), selama \(a\) dan \(b\) tidak nol.</dd></div>
    <div><dt>Bilangan rasional</dt><dd>Bilangan yang dapat ditulis sebagai \(\frac{a}{b}\), dengan \(a\) dan \(b\) bilangan bulat serta \(b\ne0\).</dd></div>
    <div><dt>Kerapatan bilangan rasional</dt><dd>Sifat bahwa di antara dua bilangan rasional yang berbeda selalu ada bilangan rasional lain.</dd></div>
  </dl>
</section>
`
  };
})();