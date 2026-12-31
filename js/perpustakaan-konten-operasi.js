(function () {
  'use strict';

  window.NalarineModuleContent = window.NalarineModuleContent || {};
  window.NalarineModuleContent.operasi = {
    summary: 'Memahami makna empat operasi dasar, hubungan antaroperasi, sifat-sifatnya, serta cara memilih operasi untuk menyelesaikan persoalan.',
    objectives: 'Setelah mempelajari modul ini, kamu dapat menjelaskan makna penjumlahan, pengurangan, perkalian, dan pembagian; melihat hubungan kebalikan antaroperasi; menggunakan sifat operasi untuk menyederhanakan perhitungan; mengoperasikan bilangan bulat positif dan negatif; serta menerjemahkan persoalan menjadi ekspresi dan persamaan.',
    prerequisite: 'Sudah mengenal bilangan, nilai tempat, garis bilangan, bilangan bulat, serta cara membandingkan nilai.',
    html: String.raw\`
<div class="pl-article-intro">
  <p>Setelah mengenal bilangan, kita sudah bisa menyatakan banyaknya benda, menunjukkan posisi, membandingkan nilai, dan membaca ukuran. Namun, kehidupan tidak berhenti pada pertanyaan “berapa banyak?”. Kita juga perlu mengetahui berapa jumlah seluruhnya, berapa yang tersisa, berapa kali suatu kelompok diulang, atau bagaimana sebuah jumlah dibagi menjadi bagian yang sama.</p>
  <p>Untuk menjawab pertanyaan seperti itu, kita menggunakan operasi hitung. Ada empat operasi dasar: penjumlahan, pengurangan, perkalian, dan pembagian. Keempatnya bukan sekadar simbol atau langkah yang harus dihafal. Setiap operasi mewakili hubungan tertentu antarkuantitas, dan hubungan itulah yang membantu kita menentukan cara menghitung.</p>
  <p>Kita akan mempelajarinya dari situasi yang bisa dibayangkan, lalu menghubungkannya dengan lambang dan aturan matematika. Dengan begitu, ketika berhadapan dengan soal yang bentuk ceritanya berbeda, kita tetap dapat mengenali hubungan yang sedang terjadi.</p>
</div>

<section id="pl-operasi-makna">
  <h3>1. Mengapa bilangan perlu dioperasikan?</h3>
  <p>Bayangkan sebuah rak memiliki 12 buku. Kemudian, seseorang meletakkan 5 buku lagi di rak yang sama. Bilangan 12 dan 5 menyatakan dua kuantitas. Akan tetapi, pertanyaan yang ingin kita jawab adalah jumlah buku setelah keduanya digabungkan. Kita membutuhkan suatu proses yang menghubungkan kedua bilangan itu.</p>
  <p>Proses tersebut adalah penjumlahan. Kita menulisnya sebagai \`\(12+5=17\)\`. Tanda tambah menunjukkan bahwa dua kuantitas digabungkan, sedangkan angka 17 menyatakan jumlah akhirnya. Pada keadaan lain, jika 5 buku diambil dari rak, hubungan yang digunakan berbeda: kita mengurangi jumlah semula.</p>
  <p>Operasi hitung dapat dipahami sebagai aturan untuk membentuk nilai baru dari satu atau beberapa nilai yang diketahui. Penjumlahan menggabungkan atau menambah kuantitas, pengurangan mencari sisa atau selisih, perkalian menghubungkan kelompok-kelompok yang sama banyak, dan pembagian membagi suatu jumlah atau menentukan banyak kelompok yang dapat dibentuk.</p>
  <p>Dalam penulisan matematika, susunan bilangan dan tanda operasi disebut <em>ekspresi</em>. Contohnya, \`\(12+5\)\` adalah ekspresi. Ketika kita menuliskan \`\(12+5=17\)\`, kita menyatakan bahwa nilai di sebelah kiri sama dengan nilai di sebelah kanan. Pernyataan yang menunjukkan kesamaan seperti ini disebut <em>persamaan</em>.</p>
  <p>Karena itu, langkah pertama ketika membaca persoalan bukan langsung mencari tanda tambah, kurang, kali, atau bagi. Perhatikan dahulu apa yang diketahui, apa yang berubah, dan apa yang ditanyakan. Setelah hubungan antarkuantitas jelas, operasi yang sesuai akan lebih mudah dipilih.</p>
</section>

<section id="pl-operasi-tambah">
  <h3>2. Penjumlahan: menggabungkan dan menambah</h3>
  <p>Penjumlahan sering muncul ketika dua kelompok digabungkan atau ketika jumlah yang sudah ada bertambah. Misalnya, ada 18 buku di meja. Lalu, 7 buku diletakkan di sana. Untuk mengetahui jumlah seluruhnya, kita menggabungkan 18 dan 7.</p>
  <p>\[
  18+7=25
  \]</p>
  <p>Bilangan 18 dan 7 disebut <em>suku yang dijumlahkan</em> atau <em>penjumlah</em> (addend), sedangkan 25 disebut <em>jumlah</em> (sum). Istilah ini membantu kita membedakan bilangan yang sedang dihitung dari hasil perhitungannya.</p>
  <p>Penjumlahan tidak harus dilakukan dengan menghitung satu per satu dari awal. Kita dapat memanfaatkan hubungan nilai tempat. Pada contoh tadi, 7 dapat dipecah menjadi 2 dan 5. Dua ditambahkan lebih dahulu ke 18 agar mencapai 20, lalu lima sisanya ditambahkan.</p>
  \[
  \begin{aligned}
  18+7&=18+(2+5)\\
      &=(18+2)+5\\
      &=20+5\\
      &=25
  \end{aligned}
  \]
  <p>Cara tersebut disebut <em>membentuk puluhan</em>. Intinya bukan mencari trik khusus, melainkan mengubah susunan perhitungan menjadi lebih mudah tanpa mengubah nilainya. Saat bilangan semakin besar, pemahaman nilai tempat membantu kita menjumlahkan satuan dengan satuan, puluhan dengan puluhan, ratusan dengan ratusan, dan seterusnya.</p>
  <p>Contohnya, \(236+142\) dapat dipahami sebagai penjumlahan tiga ratusan? Bukan. Kita menguraikan nilai masing-masing bilangan terlebih dahulu:</p>
  \[
  \begin{aligned}
  236+142
  &=(200+30+6)+(100+40+2)\\
  &=300+70+8\\
  &=378
  \end{aligned}
  \]
  <p>Dengan menguraikan bilangan, kita dapat melihat alasan hasilnya 378. Cara bersusun juga mengikuti gagasan yang sama: setiap digit dijumlahkan berdasarkan nilai tempatnya. Jika jumlah pada satu tempat mencapai sepuluh atau lebih, sepuluh satuan pada tempat itu dapat dikelompokkan menjadi satu satuan pada tempat di sebelah kirinya.</p>
  <p>Penjumlahan juga dapat menyatakan hubungan yang tidak selalu berbentuk “menambahkan benda”. Misalnya, selisih suhu, perubahan jarak, atau total biaya. Yang menentukan adalah hubungan kuantitas yang sedang digambarkan, bukan kata tertentu dalam kalimat.</p>
</section>

<section id="pl-operasi-kurang">
  <h3>3. Pengurangan: mengambil, membandingkan, dan mencari bagian</h3>
  <p>Pengurangan sering dikenalkan sebagai mengambil sebagian dari jumlah yang tersedia. Jika ada 25 buku dan 7 di antaranya dipinjam, banyak buku yang masih tersisa adalah \(25-7=18\). Namun, makna pengurangan lebih luas daripada sekadar mengambil sesuatu.</p>
  <p>Pengurangan juga dapat digunakan untuk membandingkan dua kuantitas. Jika satu rak berisi 25 buku dan rak lain berisi 18 buku, pertanyaannya dapat berbunyi: berapa buku lebih banyak pada rak pertama? Kita mencari jarak antara 25 dan 18. Hasilnya tetap 7, meskipun tidak ada benda yang benar-benar diambil.</p>
  <p>Makna lainnya adalah mencari bagian yang belum diketahui. Jika jumlah seluruh buku adalah 25 dan 18 di antaranya sudah diketahui, kita dapat menghitung bagian yang belum disebutkan dengan \(25-18=7\). Dalam situasi ini, pengurangan membantu menemukan bagian yang melengkapi suatu keseluruhan.</p>
  <p>Untuk menghitung \(32-18\), kita dapat bergerak dari 18 menuju 32 pada garis bilangan. Dari 18 ke 20 perlu 2 langkah, dari 20 ke 30 perlu 10 langkah, dan dari 30 ke 32 perlu 2 langkah lagi. Total jaraknya adalah 14.</p>
  \[
  32-18=(20-18)+(30-20)+(32-30)=2+10+2=14
  \]
  <p>Cara lain adalah menguraikan 18 menjadi 10 dan 8, lalu mengurangi secara bertahap: \(32-10=22\), kemudian \(22-8=14\). Kedua cara menghasilkan jawaban yang sama karena keduanya menggambarkan hubungan pengurangan yang sama.</p>
  <p>Dalam pengurangan bersusun, nilai tempat tetap menjadi dasar. Jika digit pada suatu tempat tidak cukup untuk dikurangi, kita dapat menukar satu kelompok dari tempat di sebelah kiri menjadi sepuluh kelompok pada tempat tersebut. Proses ini sering disebut meminjam, tetapi secara nilai sebenarnya kita sedang menukar satu puluhan menjadi sepuluh satuan, satu ratusan menjadi sepuluh puluhan, dan seterusnya.</p>
</section>

<section id="pl-operasi-tambah-kurang">
  <h3>4. Penjumlahan dan pengurangan saling berkaitan</h3>
  <p>Penjumlahan dan pengurangan bukan dua prosedur yang berjalan sendiri-sendiri. Keduanya saling berhubungan: penjumlahan menggabungkan bagian menjadi keseluruhan, sedangkan pengurangan dapat digunakan untuk menemukan salah satu bagian ketika keseluruhannya sudah diketahui.</p>
  <p>Perhatikan hubungan berikut. Jika 18 buku digabungkan dengan 7 buku, jumlahnya 25 buku. Dari informasi yang sama, kita juga dapat mengetahui bahwa 25 dikurangi 18 adalah 7, atau 25 dikurangi 7 adalah 18.</p>
  \[
  \begin{aligned}
  18+7&=25\\
  25-18&=7\\
  25-7&=18
  \end{aligned}
  \]
  <p>Tiga persamaan tersebut memakai tiga bilangan yang sama, tetapi menanyakan hubungan yang berbeda. Kumpulan persamaan seperti ini sering disebut <em>keluarga fakta</em> (fact family). Melihat hubungan ini membantu kita memeriksa hasil hitungan tanpa harus mengulang prosedur dari awal.</p>
  <p>Misalnya, kita menghitung \(43-16\) dan memperoleh 27. Untuk memeriksanya, tambahkan kembali hasil tersebut dengan bilangan yang dikurangkan: \(27+16=43\). Jika hasilnya kembali menjadi 43, perhitungan pengurangan kita konsisten.</p>
  <p>Hubungan ini juga berguna saat salah satu bilangan belum diketahui. Jika \(18+\square=25\), kita dapat mencari kotak kosong dengan mengurangkan \(25-18\). Jadi, mencari penjumlah yang belum diketahui dapat dilakukan melalui operasi kebalikannya.</p>
  \[
  18+\square=25
  \qquad\Rightarrow\qquad
  \square=25-18=7
  \]
  <p>Gagasan operasi kebalikan akan muncul lagi ketika kita mempelajari perkalian dan pembagian. Memahami hubungan seperti ini membuat perhitungan lebih mudah diperiksa dan membuka jalan menuju persamaan dalam aljabar.</p>
</section>

<section id="pl-operasi-kali">
  <h3>5. Perkalian: kelompok yang sama banyak</h3>
  <p>Bayangkan ada 3 kotak pensil. Setiap kotak berisi 8 pensil. Kita bisa menghitung semuanya dengan menjumlahkan 8 sebanyak tiga kali: \(8+8+8=24\). Akan tetapi, ketika jumlah kelompok bertambah, penjumlahan berulang menjadi panjang. Perkalian memberi cara yang lebih ringkas untuk menyatakan kelompok-kelompok yang sama banyak.</p>
  <p>\[
  3\times8=24
  \]</p>
  <p>Angka 3 menyatakan banyak kelompok, sedangkan 8 menyatakan banyak benda pada setiap kelompok. Keduanya disebut <em>faktor</em>, dan hasil perkaliannya disebut <em>hasil kali</em> atau <em>produk</em>. Pada contoh ini, ada tiga kelompok yang masing-masing berisi delapan pensil, sehingga jumlah seluruhnya 24.</p>
  <figure class="pl-web-visual">
    <img src="https://openstax.org/apps/image-cdn/v1/f=webp/apps/archive/20260604.144757/resources/a6eeea2e1a1b85c5fe9df43352cf7e6a57265f70" alt="Dua puluh empat keping disusun dalam tiga baris yang masing-masing berisi delapan keping" loading="lazy" decoding="async">
    <figcaption>Susunan tiga baris dengan delapan benda pada setiap baris memperlihatkan \(3\times8=24\). Jumlahnya dapat dilihat sebagai tiga kelompok yang sama banyak. <small class="pl-image-credit">Sumber: OpenStax, <em>Prealgebra</em>, Figure 1.11 · <a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noopener noreferrer">CC BY 4.0</a> · <a href="https://openstax.org/books/prealgebra/pages/1-4-multiply-whole-numbers" target="_blank" rel="noopener noreferrer">Buku sumber</a></small></figcaption>
  </figure>
  <p>Susunan benda dalam baris dan kolom disebut <em>array</em> atau susunan persegi panjang. Model ini memperlihatkan dua faktor sekaligus: jumlah baris dan jumlah benda dalam setiap baris. Karena susunannya dapat diputar, tiga baris berisi delapan benda memiliki jumlah yang sama dengan delapan baris berisi tiga benda.</p>
  \[
  3\times8=8\times3=24
  \]
  <p>Perkalian juga berhubungan dengan luas. Sebuah persegi panjang yang memiliki 3 baris persegi satuan dan 8 kolom memuat 24 persegi satuan. Dengan demikian, perkalian tidak hanya digunakan untuk menghitung benda dalam kelompok, tetapi juga untuk menentukan luas dan mengukur susunan berulang.</p>
  <p>Untuk bilangan yang lebih besar, sifat nilai tempat membantu kita memecah faktor menjadi bagian yang lebih mudah dihitung. Misalnya, \(6\times14\) dapat diuraikan menjadi \(6\times(10+4)\), yaitu \(60+24=84\). Cara ini akan kita pelajari lagi ketika membahas sifat distributif.</p>
</section>

<section id="pl-operasi-bagi">
  <h3>6. Pembagian: membagi rata dan membentuk kelompok</h3>
  <p>Pembagian berangkat dari sebuah keseluruhan yang perlu diatur. Misalnya, ada 24 kue yang akan dibagikan kepada 6 orang dengan jumlah yang sama. Pertanyaannya adalah berapa kue yang diterima setiap orang. Karena 24 dibagi menjadi 6 bagian sama besar, setiap orang menerima 4 kue.</p>
  \[
  24\div6=4
  \]
  <p>Ada pertanyaan lain yang menggunakan bilangan yang sama. Jika 24 kue dimasukkan ke dalam kantong yang masing-masing berisi 4 kue, berapa kantong yang dapat dibuat? Kali ini kita mengetahui ukuran setiap kelompok dan ingin mengetahui banyak kelompoknya. Hasilnya 6 kantong.</p>
  \[
  24\div4=6
  \]
  <p>Kedua situasi tersebut sama-sama menggunakan pembagian, tetapi hal yang belum diketahui berbeda. Pada pembagian sebagai <em>berbagi rata</em>, kita mencari banyak isi setiap bagian. Pada pembagian sebagai <em>pengelompokan</em>, kita mencari banyak kelompok yang dapat dibentuk. Membedakan dua pertanyaan ini membantu kita membaca soal cerita dengan lebih tepat.</p>
  <figure class="pl-web-visual">
    <img src="https://openstax.org/apps/image-cdn/v1/f=webp/apps/archive/20260604.144757/resources/0ba3e1d563033f8d620113c03e7833de9e36ee3c" alt="Dua puluh empat benda dikelompokkan menjadi tiga kelompok yang masing-masing berisi delapan benda" loading="lazy" decoding="async">
    <figcaption>Model pengelompokan: 24 benda disusun menjadi kelompok-kelompok yang masing-masing berisi 8 benda. Ada 3 kelompok, sehingga \(24\div8=3\). <small class="pl-image-credit">Sumber: OpenStax, <em>Prealgebra</em>, Example 1.57 · <a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noopener noreferrer">CC BY 4.0</a> · <a href="https://openstax.org/books/prealgebra/pages/1-5-divide-whole-numbers" target="_blank" rel="noopener noreferrer">Buku sumber</a></small></figcaption>
  </figure>
  <p>Dalam pembagian, bilangan yang dibagi disebut <em>dividen</em>, bilangan pembagi disebut <em>pembagi</em> atau <em>divisor</em>, dan hasilnya disebut <em>hasil bagi</em> atau <em>kuotien</em>. Pada \(24\div8=3\), bilangan 24 adalah dividen, 8 adalah divisor, dan 3 adalah kuotien.</p>
  <p>Tidak semua pembagian menghasilkan bilangan bulat. Contohnya, \(7\div2=3{,}5\). Jika kita membagikan 7 liter air ke dalam 2 wadah dengan jumlah sama, setiap wadah menerima 3,5 liter. Dalam persoalan lain, pembagian dapat menghasilkan sisa. Misalnya, 25 benda dimasukkan ke dalam kelompok yang masing-masing berisi 4 benda. Kita memperoleh 6 kelompok penuh dan tersisa 1 benda.</p>
  <p>Pembagian dengan nol tidak didefinisikan. Tidak ada bilangan yang jika dikalikan dengan nol menghasilkan bilangan bukan nol. Karena itu, \(8\div0\) tidak memiliki hasil yang memenuhi makna pembagian.</p>
</section>

<section id="pl-operasi-kali-bagi">
  <h3>7. Perkalian dan pembagian saling berkaitan</h3>
  <p>Jika perkalian menyusun kelompok-kelompok yang sama banyak, pembagian dapat digunakan untuk menguraikan kembali keseluruhan menjadi kelompok. Keduanya merupakan operasi kebalikan. Hubungan ini terlihat ketika kita mengetahui bahwa \(6\times4=24\). Dari persamaan itu, kita dapat langsung memperoleh dua pembagian yang terkait.</p>
  \[
  \begin{aligned}
  6\times4&=24\\
  24\div6&=4\\
  24\div4&=6
  \end{aligned}
  \]
  <p>Perkalian dan pembagian membahas tiga kuantitas yang sama: faktor pertama, faktor kedua, dan hasil kali. Pada perkalian, dua faktor digunakan untuk mencari hasil kali. Pada pembagian, hasil kali dan salah satu faktor digunakan untuk mencari faktor yang belum diketahui.</p>
  <p>Misalnya, \(7\times\square=56\). Kita dapat mencari nilai kotak dengan membagi 56 dengan 7. Hasilnya 8, karena \(56\div7=8\). Pemeriksaannya dilakukan dengan mengalikan kembali \(7\times8\) dan memastikan hasilnya 56.</p>
  <p>Hubungan kebalikan ini sangat berguna ketika menghitung bilangan yang lebih besar. Jika hasil perkalian belum yakin, pembagian dapat membantu memeriksa faktor. Sebaliknya, jika hasil pembagian diragukan, kalikan kembali hasil bagi dengan pembaginya. Untuk pembagian yang memiliki sisa, hasil bagi dikalikan pembagi lalu ditambah sisa akan menghasilkan bilangan semula.</p>
  \[
  25=(6\times4)+1
  \]
  <p>Persamaan tersebut menunjukkan bahwa 25 dapat dibagi menjadi 6 kelompok berisi 4 benda, dengan sisa 1 benda. Operasi tidak hanya menghasilkan angka; ia menjelaskan bagaimana bagian-bagian dari suatu kuantitas saling berhubungan.</p>
</section>

<section id="pl-operasi-sifat">
  <h3>8. Sifat operasi: mengubah cara tanpa mengubah hasil</h3>
  <p>Ketika menghitung, kita sering mengubah urutan atau pengelompokan bilangan agar pekerjaan menjadi lebih mudah. Hal ini dapat dilakukan karena operasi hitung memiliki sifat tertentu. Sifat-sifat tersebut bukan aturan yang dibuat untuk dihafal tanpa alasan. Setiap sifat menyatakan hubungan yang tetap benar ketika bilangan disusun dengan cara tertentu.</p>
  <h4>8.1 Sifat komutatif</h4>
  <p>Sifat komutatif berarti urutan bilangan dapat ditukar tanpa mengubah hasil pada penjumlahan dan perkalian. Misalnya, \(7+13=13+7\) dan \(4\times6=6\times4\). Pada kedua operasi itu, urutan faktor atau penjumlah tidak mengubah nilai akhirnya.</p>
  \[
  a+b=b+a
  \qquad\qquad
  a\times b=b\times a
  \]
  <p>Sifat ini tidak berlaku untuk pengurangan dan pembagian. \(15-8\) tidak sama dengan \(8-15\), dan \(24\div6\) tidak sama dengan \(6\div24\). Karena itu, kita tidak boleh menukar urutan bilangan pada semua operasi secara sembarangan.</p>
  <h4>8.2 Sifat asosiatif</h4>
  <p>Sifat asosiatif membahas pengelompokan tiga bilangan atau lebih. Pada penjumlahan, kita boleh menjumlahkan dua bilangan pertama lebih dahulu atau dua bilangan terakhir lebih dahulu. Hasilnya tetap sama.</p>
  \[
  (2+8)+5=2+(8+5)=15
  \]
  <p>Hal serupa berlaku pada perkalian. Namun, pengelompokan tidak dapat diubah begitu saja pada pengurangan dan pembagian. Contohnya, \((20-5)-3=12\), sedangkan \(20-(5-3)=18\). Kedua hasilnya berbeda.</p>
  <h4>8.3 Unsur identitas dan sifat nol</h4>
  <p>Menambahkan nol tidak mengubah suatu bilangan. Karena itu, nol disebut identitas penjumlahan. Mengalikan bilangan dengan satu juga tidak mengubah nilainya, sehingga satu disebut identitas perkalian.</p>
  \[
  a+0=a
  \qquad\qquad
  a\times1=a
  \]
  <p>Nol memiliki sifat lain pada perkalian: setiap bilangan yang dikalikan nol menghasilkan nol. Hal ini berbeda dari identitas. Jika \(a\times0=0\), hasilnya bukan bilangan semula kecuali ketika \(a=0\).</p>
  <h4>8.4 Sifat distributif</h4>
  <p>Sifat distributif menghubungkan perkalian dengan penjumlahan. Kita dapat mengalikan suatu bilangan dengan setiap bagian dari penjumlahan, kemudian menjumlahkan hasilnya.</p>
  \[
  a\times(b+c)=(a\times b)+(a\times c)
  \]
  <p>Contohnya, \(7\times12\) dapat dihitung dengan memecah 12 menjadi 10 dan 2. Kita mendapatkan \(7\times10=70\) dan \(7\times2=14\). Setelah dijumlahkan, hasilnya 84.</p>
  \[
  \begin{aligned}
  7\times12
  &=7\times(10+2)\\
  &=(7\times10)+(7\times2)\\
  &=70+14\\
  &=84
  \end{aligned}
  \]
  <p>Sifat distributif menjelaskan mengapa perkalian bersusun dan strategi menguraikan bilangan dapat bekerja. Kita memecah bilangan menjadi bagian yang lebih mudah dihitung, tetapi tetap menjaga hubungan nilainya.</p>
</section>

<section id="pl-operasi-negatif">
  <h3>9. Operasi pada bilangan negatif</h3>
  <p>Bilangan negatif sudah kita kenal sebagai bilangan yang berada di sebelah kiri nol pada garis bilangan. Sekarang kita akan melihat bagaimana bilangan tersebut terlibat dalam operasi hitung. Kuncinya adalah memperhatikan arah perubahan, bukan sekadar menghafal tanda.</p>
  <p>Menambahkan bilangan positif berarti bergerak ke kanan pada garis bilangan. Menambahkan bilangan negatif berarti bergerak ke kiri. Jika kita mulai dari \(-4\) lalu menambahkan 7, kita bergerak tujuh satuan ke kanan dan sampai di 3.</p>
  \[
  -4+7=3
  \]
  <p>Jika dari \(-4\) kita menambahkan \(-3\), kita justru bergerak tiga satuan ke kiri sehingga tiba di \(-7\). Dengan demikian, penjumlahan bilangan negatif tidak berarti mengurangi nilai secara simbolis; ia menambahkan nilai yang arahnya berada di bawah nol.</p>
  \[
  -4+(-3)=-7
  \]
  <p>Pengurangan dapat dipahami sebagai penjumlahan dengan bilangan lawan. Bilangan lawan dari 3 adalah \(-3\), sedangkan lawan dari \(-3\) adalah 3. Karena itu, mengurangi bilangan negatif sama dengan menambahkan bilangan positif.</p>
  \[
  5-(-3)=5+3=8
  \]
  <p>Untuk perkalian dan pembagian, pola tanda dapat diringkas sebagai berikut: dua bilangan dengan tanda sama menghasilkan nilai positif, sedangkan dua bilangan dengan tanda berbeda menghasilkan nilai negatif. Nilai mutlak kedua bilangan tetap menentukan besar hasilnya.</p>
  \[
  \begin{aligned}
  (-3)\times4&=-12\\
  (-3)\times(-4)&=12\\
  12\div(-3)&=-4\\
  (-12)\div(-3)&=4
  \end{aligned}
  \]
  <p>Pola ini konsisten dengan hubungan antara perkalian dan pembagian sebagai operasi kebalikan. Jika \((-3)\times(-4)=12\), maka \(12\div(-3)=-4\) dan \(12\div(-4)=-3\). Memahami pola dan hubungan tersebut lebih kuat daripada hanya mengingat bahwa tanda “minus ketemu minus” menjadi plus.</p>
</section>

<section id="pl-operasi-urutan">
  <h3>10. Urutan operasi hitung</h3>
  <p>Dalam satu ekspresi, beberapa operasi dapat muncul sekaligus. Agar setiap orang memperoleh hasil yang sama, matematika menggunakan kesepakatan mengenai urutan pengerjaan. Tanpa kesepakatan ini, satu ekspresi dapat ditafsirkan dengan lebih dari satu cara.</p>
  <p>Perhatikan ekspresi \(8+3\times4\). Jika penjumlahan dilakukan lebih dahulu, hasilnya menjadi \(11\times4=44\). Jika perkalian dilakukan lebih dahulu, hasilnya menjadi \(8+12=20\). Keduanya berbeda, sehingga urutan operasi perlu ditetapkan.</p>
  <p>Untuk empat operasi dasar, urutannya adalah:</p>
  <ol>
    <li>Kerjakan operasi di dalam tanda kurung terlebih dahulu.</li>
    <li>Kerjakan perkalian dan pembagian dari kiri ke kanan.</li>
    <li>Kerjakan penjumlahan dan pengurangan dari kiri ke kanan.</li>
  </ol>
  <p>Perkalian tidak selalu harus dikerjakan sebelum pembagian. Keduanya memiliki tingkat prioritas yang sama. Begitu pula penjumlahan dan pengurangan. Jika dua operasi yang setingkat muncul berurutan, kita mengerjakannya dari kiri ke kanan.</p>
  \[
  \begin{aligned}
  8+3\times4&=8+12\\
             &=20
  \end{aligned}
  \]
  <p>Tanda kurung mengubah bagian yang harus dikerjakan lebih dahulu. Jika ekspresinya menjadi \((8+3)\times4\), penjumlahan di dalam kurung dilakukan terlebih dahulu sehingga hasilnya 44. Tanda kurung bukan hiasan; ia memberi tahu bagaimana bagian-bagian ekspresi dikelompokkan.</p>
  \[
  (8+3)\times4=11\times4=44
  \]
  <p>Ketika bilangan berpangkat dipelajari nanti, urutan operasi akan memiliki satu tingkat tambahan. Untuk saat ini, pastikan terlebih dahulu bahwa tanda kurung, perkalian, pembagian, penjumlahan, dan pengurangan sudah dapat dibaca dengan benar.</p>
</section>

<section id="pl-operasi-bentuk">
  <h3>11. Dari persoalan menjadi ekspresi dan persamaan</h3>
  <p>Operasi hitung menjadi berguna ketika kita dapat menerjemahkan persoalan sehari-hari ke dalam bentuk matematika. Prosesnya dimulai dengan memahami hubungan yang diceritakan, menentukan kuantitas yang diketahui, lalu mencari kuantitas yang belum diketahui.</p>
  <p>Misalnya, sebuah toko menyiapkan 4 kotak pensil. Setiap kotak berisi 6 pensil. Jika pertanyaannya adalah jumlah seluruh pensil, hubungan yang digunakan adalah empat kelompok dengan enam benda pada setiap kelompok. Bentuk matematikanya adalah \(4\times6=24\).</p>
  <p>Sekarang, bayangkan jumlah pensilnya sudah diketahui, yaitu 24, dan setiap kotak harus berisi 6 pensil. Pertanyaannya berubah menjadi berapa kotak yang diperlukan. Bentuk matematikanya menjadi \(24\div6=4\). Ceritanya hampir sama, tetapi posisi kuantitas yang belum diketahui berubah, sehingga operasi yang digunakan juga berubah.</p>
  <p>Ekspresi dan persamaan membantu kita mencatat hubungan tersebut. Ekspresi \(4\times6\) menyatakan operasi yang harus dihitung. Persamaan \(4\times6=24\) menyatakan bahwa nilai ekspresi itu sama dengan 24. Jika salah satu kuantitas belum diketahui, kita dapat menggunakan kotak atau huruf untuk mewakilinya.</p>
  \[
  15+\square=23
  \]
  <p>Untuk menemukan nilai kotak, kita mencari bilangan yang jika ditambahkan dengan 15 menghasilkan 23. Hubungan kebalikan memberi cara untuk menemukannya: \(23-15=8\). Jadi, kotak tersebut bernilai 8.</p>
  \[
  15+8=23
  \]
  <p>Satu hal perlu diperhatikan ketika menerjemahkan kalimat menjadi operasi: jangan hanya bergantung pada kata kunci. Kata “lebih” misalnya, bisa muncul dalam persoalan membandingkan selisih maupun menambahkan jumlah. Hubungan kuantitaslah yang menentukan operasi yang tepat. Setelah hubungan dipahami, simbol matematika menjadi cara ringkas untuk mencatatnya.</p>
  <p>Inilah salah satu jembatan menuju aljabar. Kita tidak lagi hanya menghitung bilangan yang semuanya sudah diketahui. Kita mulai menuliskan hubungan yang melibatkan nilai yang belum diketahui, lalu mencari nilai tersebut dengan menggunakan sifat dan hubungan operasi hitung.</p>
  <h4>Istilah yang digunakan</h4>
  <ul>
    <li><strong>Penjumlahan:</strong> proses menggabungkan atau menambah kuantitas; hasilnya disebut jumlah.</li>
    <li><strong>Pengurangan:</strong> proses mencari sisa, selisih, atau bagian yang belum diketahui.</li>
    <li><strong>Perkalian:</strong> proses menghitung kelompok-kelompok yang sama banyak; hasilnya disebut hasil kali atau produk.</li>
    <li><strong>Pembagian:</strong> proses membagi suatu jumlah atau menentukan banyak kelompok; hasilnya disebut hasil bagi atau kuotien.</li>
    <li><strong>Faktor:</strong> bilangan yang dikalikan dalam suatu operasi perkalian.</li>
    <li><strong>Ekspresi:</strong> susunan bilangan, variabel, dan operasi yang menyatakan suatu nilai.</li>
    <li><strong>Persamaan:</strong> pernyataan bahwa dua ekspresi memiliki nilai yang sama.</li>
  </ul>
</section>
\`
  };
})();