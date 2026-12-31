(function () {
  'use strict';
  window.NalarineModuleContent = window.NalarineModuleContent || {};
  window.NalarineModuleContent.pecahan = {
    summary: 'Memahami pecahan sebagai bilangan dan ukuran, membaca pembilang serta penyebut, menempatkan dan membandingkan pecahan, mengenali pecahan senilai, menyederhanakan, serta melakukan operasi pecahan dengan alasan yang dapat dijelaskan.',
    objectives: 'Setelah mempelajari modul ini, kamu dapat menjelaskan makna pecahan sebagai bagian, hasil pembagian, dan ukuran; menentukan pecahan dari bagian yang sama besar; menempatkan pecahan pada garis bilangan; membedakan pecahan biasa, tidak wajar, dan campuran; menghasilkan pecahan senilai; membandingkan serta mengurutkan pecahan; menyederhanakan pecahan menggunakan FPB; melakukan penjumlahan, pengurangan, perkalian, dan pembagian pecahan; serta menggunakan konsep tersebut untuk menyelesaikan masalah kontekstual.',
    prerequisite: 'Sudah memahami bilangan cacah, penjumlahan, pengurangan, perkalian, dan pembagian. Pemahaman faktor, FPB, dan KPK dari modul sebelumnya akan membantu saat menyederhanakan pecahan serta mencari penyebut yang sama. Jika beberapa bagian itu masih terasa baru, konsep pecahan tetap dapat dipelajari lebih dahulu melalui pembagian yang sama besar dan garis bilangan.',
    html: String.raw`
<div class="pl-article-intro">
  <p>Bayangkan satu roti dibagikan kepada empat orang dengan adil. Setiap orang mendapat bagian yang sama besar. Kita dapat menyebut bagian setiap orang sebagai seperempat, atau menuliskannya dengan simbol \(\frac{1}{4}\). Sekarang bayangkan dua dari empat bagian itu menjadi milikmu. Bagian tersebut dapat ditulis sebagai \(\frac{2}{4}\).</p>
  <p>Pecahan sering pertama kali dikenalkan lewat makanan yang dipotong, benda yang dibagi, atau gambar yang diarsir. Cara itu membantu kita membayangkan bagian dari suatu keseluruhan. Namun, pecahan sebenarnya lebih luas daripada sekadar potongan benda. Pecahan juga merupakan bilangan yang mempunyai nilai, dapat ditempatkan pada garis bilangan, dibandingkan dengan bilangan lain, dan digunakan untuk menyatakan hasil pembagian maupun ukuran.</p>
  <p>Itulah sebabnya \(\frac{1}{2}\) bukan hanya berarti satu dari dua potongan. Nilainya tetap setengah meskipun keseluruhannya berupa panjang pita, waktu, berat, atau jarak. Bahkan, pecahan dapat lebih besar dari satu, misalnya \(\frac{5}{4}\), karena kita bisa memiliki lebih dari satu keseluruhan.</p>
  <p>Dalam modul ini, kita akan bergerak dari makna pecahan menuju cara menggunakannya. Kita akan mempelajari alasan di balik setiap aturan, bukan hanya menghafal langkah perhitungan. Dengan begitu, saat berhadapan dengan penyebut yang berbeda atau operasi yang lebih panjang, kamu tetap tahu apa yang sedang dihitung.</p>
</div>

<section id="pl-pecahan-makna">
  <h3>1. Pecahan menyatakan nilai, bukan sekadar potongan</h3>
  <p>Pecahan digunakan ketika suatu nilai dinyatakan sebagai bagian dari satu keseluruhan, sebagai hasil pembagian, atau sebagai ukuran yang lebih kecil maupun lebih besar daripada satu satuan. Ketiga gagasan ini saling berhubungan.</p>
  <p>Misalnya, satu kue dibagi menjadi empat bagian sama besar. Satu bagian bernilai \(\frac{1}{4}\) dari kue tersebut. Jika dua bagian diambil, jumlahnya \(\frac{2}{4}\). Di sini, satu kue menjadi <em>keseluruhan acuan</em>. Tanpa mengetahui apa yang dianggap sebagai satu keseluruhan, kita belum dapat menafsirkan nilai pecahan dengan tepat.</p>
  <p>Pecahan juga dapat menunjukkan hasil pembagian. Jika tiga roti dibagikan sama rata kepada empat orang, setiap orang memperoleh \(3\div4=\frac{3}{4}\) roti. Artinya, pecahan tidak hanya muncul ketika satu benda dipotong; pecahan juga muncul ketika jumlah benda dibagi rata.</p>
  <p>Gagasan ketiga adalah pecahan sebagai ukuran. Pada garis bilangan, \(\frac{3}{4}\) menunjukkan suatu posisi yang berjarak tiga satuan seperempat dari nol. Posisi ini tetap sama meskipun kita tidak sedang membicarakan roti, kue, atau benda yang dapat dipotong.</p>
  <h4>Tiga cara membaca pecahan</h4>
  <ul>
    <li><strong>Bagian dari keseluruhan:</strong> dua dari lima bagian yang sama besar, yaitu \(\frac{2}{5}\).</li>
    <li><strong>Hasil pembagian:</strong> tiga dibagi empat, yaitu \(3\div4=\frac{3}{4}\).</li>
    <li><strong>Ukuran atau posisi:</strong> nilai yang terletak tiga perempat satuan dari nol, yaitu \(\frac{3}{4}\).</li>
  </ul>
  <p>Ketika membaca soal, tentukan dahulu keseluruhan atau satuan acuannya. Seperempat dari satu meter tentu berbeda dari seperempat dari empat meter. Nilai pecahannya dapat sama, tetapi besaran yang diwakilinya bergantung pada satuan yang digunakan.</p>
</section>

<section id="pl-pecahan-unit">
  <h3>2. Bagian yang sama besar, pembilang, dan penyebut</h3>
  <p>Agar sebuah pembagian dapat dinyatakan dengan pecahan bagian dari keseluruhan, keseluruhan itu harus dibagi menjadi bagian-bagian yang <strong>sama besar</strong>. Jika sebuah kue dibagi menjadi empat bagian yang ukurannya berbeda, satu potong tidak otomatis bernilai \(\frac{1}{4}\). Nama seperempat baru tepat ketika empat bagiannya memiliki ukuran yang sama.</p>
  <p>Pada pecahan \(\frac{a}{b}\), angka di atas garis disebut <strong>pembilang</strong>, sedangkan angka di bawah garis disebut <strong>penyebut</strong>. Untuk pecahan dengan penyebut positif:</p>
  <ul>
    <li><strong>Penyebut \(b\)</strong> menunjukkan berapa banyak bagian sama besar yang membentuk satu keseluruhan.</li>
    <li><strong>Pembilang \(a\)</strong> menunjukkan berapa banyak bagian satuan \(\frac{1}{b}\) yang sedang dihitung.</li>
  </ul>
  <p>Contohnya, pada \(\frac{3}{5}\), satu keseluruhan dibagi menjadi lima bagian yang sama besar. Setiap bagian bernilai \(\frac{1}{5}\), lalu tiga bagian dihitung. Jadi, \(\frac{3}{5}\) tersusun dari tiga unit \(\frac{1}{5}\).</p>
  <p>Pecahan dengan pembilang satu disebut <strong>pecahan satuan</strong>, misalnya \(\frac{1}{2}\), \(\frac{1}{3}\), dan \(\frac{1}{8}\). Pecahan satuan menjadi bahan dasar untuk membentuk pecahan lain. Sebagai contoh, \(\frac{5}{8}\) berarti lima kali unit \(\frac{1}{8}\).</p>
  <figure class="pl-web-visual">
    <img src="https://upload.wikimedia.org/wikipedia/commons/6/6b/FractionStrips.PNG" alt="Deretan pita pecahan dengan satu keseluruhan yang dibagi menjadi dua, tiga, empat, lima, enam, tujuh, dan delapan bagian sama besar" loading="lazy" decoding="async">
    <figcaption>Panjang setiap pita menunjukkan satu keseluruhan yang sama. Semakin banyak bagian sama besar yang dibuat, semakin kecil nilai satu bagiannya. Ilustrasi oleh Zapotz, Wikimedia Commons, lisensi <a href="https://creativecommons.org/publicdomain/zero/1.0/" target="_blank" rel="noopener noreferrer">CC0 1.0</a>.</figcaption>
  </figure>
  <p>Perhatikan bahwa semakin besar penyebut pada pecahan satuan, semakin kecil nilai satu bagiannya. Karena itu, \(\frac{1}{8}\) lebih kecil daripada \(\frac{1}{4}\). Kesimpulan ini berlaku ketika keseluruhannya sama dan bagian-bagiannya dibagi secara merata.</p>
  <p>Penyebut tidak boleh bernilai nol. Pembagian dengan nol tidak terdefinisi, sehingga \(\frac{3}{0}\) bukan pecahan yang sah. Sebaliknya, pembilang boleh nol: \(\frac{0}{5}=0\), karena tidak ada bagian satuan yang diambil.</p>
</section>

<section id="pl-pecahan-garis">
  <h3>3. Pecahan pada garis bilangan</h3>
  <p>Garis bilangan membantu kita melihat pecahan sebagai bilangan yang mempunyai posisi dan jarak. Jika jarak dari 0 ke 1 dibagi menjadi empat bagian sama panjang, setiap langkah bernilai \(\frac{1}{4}\). Titik-titik setelah nol berturut-turut menunjukkan \(\frac{1}{4}\), \(\frac{2}{4}\), \(\frac{3}{4}\), lalu \(\frac{4}{4}=1\).</p>
  <p>Dengan cara ini, kita dapat membaca \(\frac{3}{4}\) sebagai tiga langkah seperempat dari nol. Perhatikan bahwa jarak antara dua tanda yang berdekatan selalu sama. Tanpa pembagian yang sama panjang, posisi pecahan akan sulit dibaca dengan benar.</p>
  <div class="pl-place-table-wrap">
    <table class="pl-place-table">
      <thead><tr><th>Posisi</th><th>Nama pecahan</th><th>Makna</th></tr></thead>
      <tbody>
        <tr><td>0</td><td>\(\frac{0}{4}\)</td><td>Belum bergerak dari nol.</td></tr>
        <tr><td>Langkah pertama</td><td>\(\frac{1}{4}\)</td><td>Satu unit seperempat.</td></tr>
        <tr><td>Langkah kedua</td><td>\(\frac{2}{4}\)</td><td>Dua unit seperempat, sama dengan \(\frac{1}{2}\).</td></tr>
        <tr><td>Langkah ketiga</td><td>\(\frac{3}{4}\)</td><td>Tiga unit seperempat.</td></tr>
        <tr><td>Ujung satu satuan</td><td>\(\frac{4}{4}\)</td><td>Satu keseluruhan.</td></tr>
      </tbody>
    </table>
  </div>
  <p>Garis bilangan juga memperlihatkan bahwa pecahan dapat berada di antara bilangan bulat. Misalnya, \(\frac{1}{2}\) terletak di antara 0 dan 1. Pecahan lain seperti \(\frac{1}{4}\) dan \(\frac{3}{4}\) berada di sisi kiri dan kanan \(\frac{1}{2}\).</p>
  <figure class="pl-web-visual">
    <img src="https://upload.wikimedia.org/wikipedia/commons/f/f9/Mean_on_the_number_line.png" alt="Garis bilangan yang menunjukkan posisi pecahan dua perlima, delapan per lima belas, dan dua pertiga" loading="lazy" decoding="async">
    <figcaption>Dua perlima terletak di sebelah kiri dua pertiga, sedangkan delapan per lima belas berada di antara keduanya. Ilustrasi oleh Hyacinth, Wikimedia Commons, lisensi <a href="https://creativecommons.org/licenses/by-sa/4.0/" target="_blank" rel="noopener noreferrer">CC BY-SA 4.0</a>.</figcaption>
  </figure>
  <p>Jika pembilang lebih besar daripada penyebut, posisi pecahan dapat melewati angka 1. Contohnya, \(\frac{5}{4}\) berarti lima langkah seperempat dari nol. Setelah empat langkah kita sampai di 1, lalu satu langkah lagi membawa kita ke \(1\frac{1}{4}\).</p>
  <p>Pecahan negatif juga dapat ditempatkan pada garis bilangan. Nilai \(-\frac{3}{4}\) berada di sebelah kiri nol, sedangkan \(\frac{3}{4}\) berada di sebelah kanan. Keduanya berjarak sama dari nol, tetapi arahnya berlawanan. Garis bilangan menunjukkan mengapa tanda negatif lebih tepat dipahami sebagai arah atau posisi, bukan sebagai “potongan negatif” dari suatu benda.</p>
</section>

<section id="pl-pecahan-bentuk">
  <h3>4. Pecahan biasa, tidak wajar, dan campuran</h3>
  <p>Pecahan dapat dikelompokkan berdasarkan hubungan antara pembilang dan penyebutnya. Pengelompokan ini membantu kita membaca nilai pecahan, tetapi tidak mengubah hakikatnya sebagai bilangan.</p>
  <ul>
    <li><strong>Pecahan biasa kurang dari satu:</strong> pembilang lebih kecil daripada penyebut, misalnya \(\frac{3}{5}\).</li>
    <li><strong>Pecahan tidak wajar:</strong> pembilang sama dengan atau lebih besar daripada penyebut, misalnya \(\frac{5}{4}\) atau \(\frac{7}{7}\).</li>
    <li><strong>Pecahan campuran:</strong> gabungan bilangan bulat dan pecahan biasa, misalnya \(1\frac{1}{4}\).</li>
  </ul>
  <p>Istilah “tidak wajar” tidak berarti pecahan tersebut salah. Pecahan \(\frac{5}{4}\) tetap benar dan nilainya lebih besar dari satu. Penulisan campuran \(1\frac{1}{4}\) merupakan cara lain untuk menyatakan nilai yang sama.</p>
  <h4>Mengubah pecahan tidak wajar menjadi pecahan campuran</h4>
  <p>Untuk mengubah \(\frac{11}{4}\), kita membagi 11 dengan 4. Hasilnya 2 dengan sisa 3. Artinya, terdapat dua kelompok penuh berisi empat unit seperempat, lalu tersisa tiga unit seperempat.</p>
  <p>\(\frac{11}{4}=2\frac{3}{4}\)</p>
  <h4>Mengubah pecahan campuran menjadi pecahan tidak wajar</h4>
  <p>Untuk mengubah \(2\frac{3}{4}\), setiap satu bilangan bulat setara dengan \(\frac{4}{4}\). Dua keseluruhan berarti \(\frac{8}{4}\), lalu tambahkan \(\frac{3}{4}\).</p>
  <p>\(2\frac{3}{4}=\frac{8}{4}+\frac{3}{4}=\frac{11}{4}\)</p>
  <p>Aturan ringkasnya adalah mengalikan bilangan bulat dengan penyebut, menambahkan pembilang, lalu menempatkan hasilnya di atas penyebut yang sama. Aturan ini berasal dari penguraian setiap keseluruhan menjadi satuan pecahan, bukan dari langkah yang perlu dihafalkan tanpa alasan.</p>
  <p>Bilangan bulat pun dapat ditulis sebagai pecahan. Contohnya, \(3=\frac{3}{1}=\frac{6}{2}=\frac{12}{4}\). Bentuk-bentuk tersebut menunjukkan nilai yang sama, meskipun cara penulisannya berbeda.</p>
</section>

<section id="pl-pecahan-senilai">
  <h3>5. Pecahan senilai: bentuk berbeda, nilai sama</h3>
  <p>Dua pecahan disebut <strong>senilai</strong> jika keduanya menunjukkan nilai atau posisi yang sama. Contohnya, \(\frac{1}{2}\), \(\frac{2}{4}\), dan \(\frac{4}{8}\) semuanya menyatakan setengah dari satu keseluruhan.</p>
  <p>Bayangkan satu pita dibagi menjadi dua bagian sama besar, lalu pita lain yang panjangnya sama dibagi menjadi empat bagian. Setengah pita pertama menutupi tepat dua dari empat bagian pada pita kedua. Jumlah potongannya berbeda, tetapi panjang yang diwakili tetap sama.</p>
  <p>Hal pentingnya adalah ukuran satu bagian berubah ketika penyebut diperbesar. Jika penyebut dikalikan dua, setiap bagian menjadi setengah dari ukuran semula. Agar nilai keseluruhan yang dihitung tetap sama, banyak bagian yang diambil juga harus dikalikan dua.</p>
  <p>Secara umum, untuk \(b\ne0\) dan \(k\ne0\):</p>
  <p>\(\frac{a}{b}=\frac{a\times k}{b\times k}\)</p>
  <p>Pembilang dan penyebut dikalikan dengan bilangan yang sama. Nilai pecahan tidak berubah karena kita memperbanyak jumlah bagian sekaligus memperkecil ukuran setiap bagian dengan faktor yang sama.</p>
  <p>Contoh:</p>
  <p>\(\frac{3}{5}=\frac{3\times2}{5\times2}=\frac{6}{10}\)</p>
  <p>Hubungan ini juga dapat dibalik. Jika pembilang dan penyebut memiliki faktor yang sama, keduanya dapat dibagi dengan faktor tersebut tanpa mengubah nilai pecahan. Proses ini menjadi dasar penyederhanaan pecahan.</p>
  <p>Jangan hanya melihat apakah angka pembilang dan penyebut bertambah. Menambah bilangan yang sama pada pembilang dan penyebut tidak otomatis menghasilkan pecahan senilai. Misalnya, \(\frac{1}{2}\) tidak sama dengan \(\frac{2}{3}\). Kesetaraan harus mempertahankan rasio atau nilai pembagian.</p>
</section>

<section id="pl-pecahan-banding">
  <h3>6. Membandingkan dan mengurutkan pecahan</h3>
  <p>Membandingkan pecahan berarti menentukan mana yang nilainya lebih besar, lebih kecil, atau sama. Strategi yang digunakan bergantung pada bentuk pecahannya. Sebelum melakukan perhitungan, kita dapat memperkirakan posisi pecahan dengan bantuan 0, \(\frac{1}{2}\), dan 1 sebagai nilai acuan.</p>
  <h4>Penyebut sama</h4>
  <p>Jika penyebut sama, ukuran setiap bagian sama. Kita cukup membandingkan banyaknya bagian yang diambil. Karena itu, \(\frac{5}{8}\) lebih besar daripada \(\frac{3}{8}\).</p>
  <h4>Pembilang sama</h4>
  <p>Jika pembilang sama dan positif, pecahan dengan penyebut lebih kecil memiliki bagian yang lebih besar. Contohnya, \(\frac{2}{3}>\frac{2}{5}\). Dua pertiga lebih besar daripada dua perlima karena sepertiga lebih besar daripada seperlima.</p>
  <h4>Penyebut berbeda</h4>
  <p>Salah satu cara adalah mengubah pecahan menjadi bentuk senilai dengan penyebut yang sama. Misalnya, bandingkan \(\frac{5}{8}\) dan \(\frac{2}{3}\). KPK dari 8 dan 3 adalah 24, sehingga:</p>
  <p>\(\frac{5}{8}=\frac{15}{24}\quad\text{dan}\quad\frac{2}{3}=\frac{16}{24}\)</p>
  <p>Karena 16 bagian per dua puluh empat lebih besar daripada 15 bagian per dua puluh empat, maka \(\frac{2}{3}>\frac{5}{8}\).</p>
  <p>Cara lain adalah membandingkan dengan pecahan acuan. Misalnya, \(\frac{3}{10}\) lebih kecil dari \(\frac{1}{2}\), sedangkan \(\frac{4}{5}\) lebih besar dari \(\frac{1}{2}\). Strategi ini berguna ketika selisih nilainya terlihat jelas tanpa harus mencari penyebut bersama.</p>
  <p>Untuk mengurutkan beberapa pecahan, pilih cara yang paling mudah dan konsisten. Pastikan semua nilai dibandingkan terhadap keseluruhan yang sama. Jika konteks satuannya berbeda, ubah dahulu ke satuan acuan yang sama sebelum menentukan urutan.</p>
</section>

<section id="pl-pecahan-sederhana">
  <h3>7. Menyederhanakan pecahan dengan FPB</h3>
  <p>Sebuah pecahan dapat ditulis dalam banyak bentuk yang senilai. Di antara bentuk-bentuk itu, biasanya kita memilih bentuk paling sederhana, yaitu ketika pembilang dan penyebut tidak memiliki faktor persekutuan positif selain 1.</p>
  <p>Misalnya, \(\frac{12}{18}\) dapat disederhanakan karena 12 dan 18 sama-sama habis dibagi 2, 3, dan 6. Faktor persekutuan terbesar (FPB) keduanya adalah 6. Maka:</p>
  <p>\(\frac{12}{18}=\frac{12\div6}{18\div6}=\frac{2}{3}\)</p>
  <p>Nilainya tidak berubah. Kita hanya mengganti satuan pecahan menjadi bagian yang lebih besar, sehingga jumlah bagian yang dihitung menjadi lebih sedikit.</p>
  <h4>Mengapa FPB membantu?</h4>
  <p>FPB adalah bilangan terbesar yang dapat membagi pembilang dan penyebut tanpa sisa. Membagi keduanya dengan FPB sekaligus akan menghasilkan pecahan paling sederhana dalam satu langkah. Jika FPB belum diketahui, kita dapat membagi keduanya dengan faktor persekutuan yang ditemukan, kemudian mengulanginya sampai tidak ada faktor bersama selain 1.</p>
  <p>Contoh lain:</p>
  <p>\(\frac{24}{36}=\frac{24\div12}{36\div12}=\frac{2}{3}\)</p>
  <p>Perlu diingat, menyederhanakan pecahan tidak berarti mengurangi pembilang dan penyebut dengan angka yang sama. Operasi yang benar adalah membagi keduanya dengan faktor yang sama, atau mengalikan keduanya dengan faktor yang sama untuk membuat bentuk senilai yang lebih besar.</p>
  <p>Pecahan yang sudah sederhana belum tentu memiliki penyebut paling kecil untuk semua keperluan. Ketika menjumlahkan pecahan, kita mungkin justru perlu mengubahnya ke bentuk senilai dengan penyebut yang lebih besar. Setelah operasi selesai, hasilnya dapat disederhanakan kembali.</p>
</section>

<section id="pl-pecahan-tambah">
  <h3>8. Penjumlahan dan pengurangan dengan penyebut sama</h3>
  <p>Penjumlahan pecahan menggabungkan bagian-bagian yang ukurannya sama. Pengurangan pecahan menentukan selisih atau bagian yang tersisa. Jika penyebutnya sama, satuan pecahan yang digunakan sudah sama, sehingga kita cukup menjumlahkan atau mengurangkan pembilang.</p>
  <p>Contoh penjumlahan:</p>
  <p>\(\frac{2}{7}+\frac{3}{7}=\frac{2+3}{7}=\frac{5}{7}\)</p>
  <p>Dua unit seper tujuh digabungkan dengan tiga unit seper tujuh. Hasilnya lima unit seper tujuh. Penyebut tetap 7 karena ukuran tiap unit tidak berubah.</p>
  <p>Contoh pengurangan:</p>
  <p>\(\frac{6}{9}-\frac{2}{9}=\frac{6-2}{9}=\frac{4}{9}\)</p>
  <p>Enam unit seper sembilan dikurangi dua unit seper sembilan, sehingga tersisa empat unit seper sembilan. Hasil \(\frac{4}{9}\) sudah sederhana karena 4 dan 9 tidak memiliki faktor persekutuan selain 1.</p>
  <p>Prinsipnya dapat ditulis sebagai berikut, dengan \(c\ne0\):</p>
  <p>\(\frac{a}{c}+\frac{b}{c}=\frac{a+b}{c}\quad\text{dan}\quad\frac{a}{c}-\frac{b}{c}=\frac{a-b}{c}\)</p>
  <p>Kesalahan yang sering muncul adalah menjumlahkan pembilang sekaligus penyebut. Misalnya, \(\frac{1}{4}+\frac{2}{4}\) bukan \(\frac{3}{8}\). Penyebut menyatakan ukuran bagian. Karena ukuran bagiannya tetap seperempat, hasilnya adalah \(\frac{3}{4}\), bukan tiga per delapan.</p>
</section>

<section id="pl-pecahan-tambah-beda">
  <h3>9. Penjumlahan dan pengurangan dengan penyebut berbeda</h3>
  <p>Jika penyebut berbeda, ukuran bagian yang dihitung juga berbeda. Kita tidak dapat langsung menjumlahkan pembilang karena satu unit \(\frac{1}{2}\) tidak sama besar dengan satu unit \(\frac{1}{3}\). Keduanya perlu diubah menjadi satuan pecahan yang sama terlebih dahulu.</p>
  <p>Misalnya, hitung \(\frac{1}{2}+\frac{1}{3}\). Setengah dan sepertiga belum menggunakan satuan yang sama. Penyebut bersama yang paling kecil adalah 6, sebab 6 merupakan kelipatan 2 dan 3.</p>
  <p>\(\frac{1}{2}=\frac{3}{6}\quad\text{dan}\quad\frac{1}{3}=\frac{2}{6}\)</p>
  <p>Sekarang kedua pecahan sudah menggunakan unit seperenam:</p>
  <p>\(\frac{3}{6}+\frac{2}{6}=\frac{5}{6}\)</p>
  <p>Jadi, \(\frac{1}{2}+\frac{1}{3}=\frac{5}{6}\). Perhatikan bahwa kita mengubah bentuk pecahan, bukan nilainya. Setelah unitnya sama, penjumlahan dapat dilakukan seperti pada penyebut yang sama.</p>
  <h4>Mencari penyebut bersama dengan KPK</h4>
  <p>Kelipatan persekutuan terkecil (KPK) dari penyebut dapat digunakan untuk memperoleh penyebut bersama yang paling kecil. Untuk \(\frac{3}{4}+\frac{1}{6}\), KPK dari 4 dan 6 adalah 12.</p>
  <p>\(\frac{3}{4}=\frac{9}{12}\quad\text{dan}\quad\frac{1}{6}=\frac{2}{12}\)</p>
  <p>\(\frac{9}{12}+\frac{2}{12}=\frac{11}{12}\)</p>
  <p>Untuk pengurangan, caranya sama. Contohnya:</p>
  <p>\(\frac{5}{6}-\frac{1}{4}=\frac{10}{12}-\frac{3}{12}=\frac{7}{12}\)</p>
  <p>KPK merupakan cara yang efisien, tetapi bukan satu-satunya cara. Penyebut bersama lain juga boleh digunakan selama setiap pecahan diubah menjadi bentuk senilai. Penyebut yang lebih kecil biasanya membuat perhitungan lebih ringkas.</p>
  <p>Jangan mengubah penyebut saja. Saat penyebut dikalikan dengan suatu bilangan, pembilang harus dikalikan dengan bilangan yang sama agar nilai pecahan tetap terjaga.</p>
</section>

<section id="pl-pecahan-kali">
  <h3>10. Perkalian pecahan</h3>
  <p>Perkalian pecahan dapat dipahami sebagai pengambilan sebagian dari suatu nilai. Misalnya, \(\frac{2}{3}\) dari \(\frac{3}{4}\) berarti mengambil dua pertiga dari ukuran tiga perempat.</p>
  <p>Bayangkan satu keseluruhan dibagi menjadi empat bagian sama besar. Tiga bagian mewakili \(\frac{3}{4}\). Jika ukuran itu dibagi lagi menjadi tiga kelompok yang sama, dua dari tiga kelompok mewakili \(\frac{2}{3}\) dari \(\frac{3}{4}\). Hasilnya adalah \(\frac{6}{12}\), yang sama dengan \(\frac{1}{2}\).</p>
  <p>Aturan perkaliannya adalah mengalikan pembilang dengan pembilang dan penyebut dengan penyebut:</p>
  <p>\(\frac{a}{b}\times\frac{c}{d}=\frac{a\times c}{b\times d}\), dengan \(b\ne0\) dan \(d\ne0\).</p>
  <p>Contoh:</p>
  <p>\(\frac{2}{3}\times\frac{3}{4}=\frac{6}{12}=\frac{1}{2}\)</p>
  <p>Hasil tersebut dapat langsung disederhanakan. Kita juga dapat menyederhanakan faktor yang sama antara pembilang dan penyebut sebelum mengalikan, selama pembagian dilakukan terhadap faktor yang sama pada pecahan yang sedang dikalikan.</p>
  <p>Perkalian dengan bilangan bulat juga mengikuti aturan yang sama. Contohnya, \(3\times\frac{2}{5}=\frac{6}{5}=1\frac{1}{5}\). Hasilnya lebih besar dari \(\frac{2}{5}\) karena kita mengambil tiga kelompok berukuran dua perlima.</p>
  <p>Jangan menganggap perkalian pecahan selalu membuat nilai lebih besar. Mengalikan bilangan positif dengan pecahan antara 0 dan 1 justru menghasilkan nilai yang lebih kecil. Misalnya, \(\frac{1}{2}\times 8=4\). Hasil ini masuk akal karena setengah dari delapan adalah empat.</p>
</section>

<section id="pl-pecahan-bagi">
  <h3>11. Pembagian pecahan</h3>
  <p>Pembagian dapat menjawab dua jenis pertanyaan: bagaimana suatu jumlah dibagi rata, dan berapa banyak kelompok berukuran tertentu yang dapat dibentuk. Memahami pertanyaannya membantu kita menafsirkan hasil pembagian pecahan.</p>
  <p>Misalnya, ada \(\frac{3}{4}\) meter pita. Setiap potongan yang dibuat panjangnya \(\frac{1}{8}\) meter. Berapa potongan yang dapat dibuat? Pertanyaan ini berarti mencari berapa kali seperdelapan terdapat di dalam tiga perempat.</p>
  <p>\(\frac{3}{4}\div\frac{1}{8}=6\)</p>
  <p>Hasilnya 6 karena \(\frac{3}{4}\) sama dengan \(\frac{6}{8}\). Jadi, ada enam potongan yang masing-masing panjangnya \(\frac{1}{8}\) meter.</p>
  <h4>Mengapa pembagian berubah menjadi perkalian dengan kebalikan?</h4>
  <p>Misalkan \(x\) adalah banyak potongan yang dapat dibuat. Karena setiap potongan panjangnya \(\frac{1}{8}\) meter dan seluruh pita panjangnya \(\frac{3}{4}\) meter, hubungan yang harus dipenuhi adalah \(x\times\frac{1}{8}=\frac{3}{4}\). Jadi, untuk mencari banyak potongan, kita perlu menghitung \(\frac{3}{4}\div\frac{1}{8}\).</p>
  <p>\(x=\frac{3}{4}\div\frac{1}{8}=\frac{3}{4}\times8=6\)</p>
  <p>Hasilnya 6 potongan. Dengan demikian, pembagian dengan pecahan dapat dipahami sebagai pertanyaan tentang berapa banyak unit pecahan tertentu yang termuat dalam suatu nilai.</p>
  <p>Karena itulah pembagian dengan pecahan bukan nol dapat diubah menjadi perkalian dengan kebalikannya. Kebalikan dari \(\frac{c}{d}\) adalah \(\frac{d}{c}\), sebab hasil kali keduanya sama dengan 1.</p>
  <p>\(\frac{a}{b}\div\frac{c}{d}=\frac{a}{b}\times\frac{d}{c}\), dengan \(b,d,c\ne0\).</p>
  <p>Contoh:</p>
  <p>\(\frac{3}{4}\div\frac{2}{3}=\frac{3}{4}\times\frac{3}{2}=\frac{9}{8}=1\frac{1}{8}\)</p>
  <p>Aturan ini tidak berlaku jika pecahan pembagi bernilai nol. Pembagian dengan nol tidak terdefinisi. Perhatikan pula bahwa yang dibalik hanya pecahan pembagi, bukan pecahan pertama.</p>
</section>

<section id="pl-pecahan-campuran">
  <h3>12. Mengolah pecahan campuran dan operasi berurutan</h3>
  <p>Pecahan campuran dapat diubah menjadi pecahan tidak wajar sebelum melakukan operasi. Cara ini berguna karena pembilang dan penyebut lebih mudah diproses menggunakan aturan operasi pecahan.</p>
  <p>Contohnya, hitung \(1\frac{1}{2}+2\frac{1}{3}\). Ubah terlebih dahulu menjadi:</p>
  <p>\(1\frac{1}{2}=\frac{3}{2}\quad\text{dan}\quad2\frac{1}{3}=\frac{7}{3}\)</p>
  <p>Kemudian samakan penyebutnya dengan KPK 2 dan 3, yaitu 6:</p>
  <p>\(\frac{3}{2}+\frac{7}{3}=\frac{9}{6}+\frac{14}{6}=\frac{23}{6}=3\frac{5}{6}\)</p>
  <p>Untuk pengurangan, perhatikan kemungkinan meminjam satu keseluruhan. Misalnya, \(2\frac{1}{4}-\frac{3}{4}\). Satu keseluruhan dapat ditulis sebagai \(\frac{4}{4}\), sehingga:</p>
  <p>\(2\frac{1}{4}=1+\frac{5}{4}\)</p>
  <p>\(1+\frac{5}{4}-\frac{3}{4}=1+\frac{2}{4}=1\frac{1}{2}\)</p>
  <p>Jika sebuah soal memuat beberapa operasi, urutan operasi tetap perlu diperhatikan: kerjakan bagian di dalam tanda kurung terlebih dahulu, kemudian perkalian dan pembagian, lalu penjumlahan dan pengurangan. Operasi dengan tingkat yang sama dikerjakan dari kiri ke kanan.</p>
  <p>Sebelum menerima hasil akhir, periksa apakah bentuknya sudah sederhana dan apakah nilainya masuk akal. Misalnya, penjumlahan dua pecahan positif seharusnya tidak menghasilkan nilai negatif.</p>
</section>

<section id="pl-pecahan-kontekstual">
  <h3>13. Menggunakan pecahan untuk memahami persoalan</h3>
  <p>Dalam masalah sehari-hari, pecahan sering muncul bersama satuan atau informasi lain. Langkah pertama bukan mencari rumus, melainkan mengenali keseluruhan yang menjadi acuan dan menentukan besaran yang ditanyakan.</p>
  <h4>Bagian dari suatu jumlah</h4>
  <p>Sebuah kelas memiliki 30 siswa. Sebanyak \(\frac{2}{5}\) dari seluruh siswa mengikuti kegiatan musik. Banyak siswa yang mengikuti kegiatan itu adalah:</p>
  <p>\(\frac{2}{5}\times30=12\)</p>
  <p>Hasilnya 12 siswa. Pecahan \(\frac{2}{5}\) diterapkan pada keseluruhan 30 siswa, bukan pada angka lain yang kebetulan ada di dalam soal.</p>
  <h4>Menentukan keseluruhan</h4>
  <p>Sebanyak \(\frac{3}{4}\) dari sebuah tangki berisi 18 liter air. Jika tangki penuh, kapasitasnya adalah:</p>
  <p>\(18\div\frac{3}{4}=18\times\frac{4}{3}=24\)</p>
  <p>Kapasitas tangki adalah 24 liter. Kita membagi 18 dengan \(\frac{3}{4}\) karena 18 liter mewakili tiga perempat dari kapasitas penuh.</p>
  <h4>Menghubungkan pecahan, desimal, dan persentase</h4>
  <p>Pecahan, desimal, dan persentase merupakan bentuk penulisan yang berbeda untuk suatu nilai. Contohnya:</p>
  <p>\(\frac{1}{2}=0,5=50\%\)</p>
  <p>\(\frac{3}{4}=0,75=75\%\)</p>
  <p>\(\frac{1}{5}=0,2=20\%\)</p>
  <p>Untuk mengubah pecahan menjadi desimal, pembilang dibagi penyebut. Untuk mengubah desimal menjadi persentase, nilainya dikalikan 100%. Tidak semua pecahan menghasilkan desimal yang berhenti. Misalnya, \(\frac{1}{3}=0,333\ldots\), sehingga penulisannya berupa desimal berulang.</p>
  <p>Pada pecahan yang sudah sederhana, desimalnya berhenti jika penyebutnya hanya memiliki faktor prima 2 dan/atau 5. Contohnya, penyebut 8 memiliki faktor 2 saja, sehingga \(\frac{3}{8}=0,375\). Penyebut 6 memiliki faktor 2 dan 3, sehingga \(\frac{1}{6}=0,1666\ldots\).</p>
  <p>Pecahan juga menjadi jembatan menuju rasio dan proporsi. Namun, keduanya tidak selalu mempunyai makna konteks yang sama. Pecahan dapat menyatakan bagian dari satu keseluruhan, sedangkan rasio dapat membandingkan dua besaran, misalnya 2 bagian merah untuk setiap 3 bagian putih. Kita akan mempelajari perbedaan dan hubungan keduanya lebih jauh pada modul Rasio, Proporsi, dan Laju.</p>
</section>

<section id="pl-pecahan-kesalahan">
  <h3>14. Kesalahan yang sering terjadi saat mempelajari pecahan</h3>
  <p>Pecahan dapat terlihat sederhana karena hanya memakai dua bilangan, tetapi hubungan antara keduanya perlu dipahami. Berikut beberapa kekeliruan yang sering muncul beserta cara memeriksanya.</p>
  <div class="pl-place-table-wrap">
    <table class="pl-place-table">
      <thead><tr><th>Kekeliruan</th><th>Mengapa keliru?</th><th>Cara memeriksa</th></tr></thead>
      <tbody>
        <tr><td>Menganggap \(\frac{1}{8}\) lebih besar daripada \(\frac{1}{4}\) karena 8 lebih besar dari 4.</td><td>Penyebut lebih besar membuat ukuran setiap bagian lebih kecil jika keseluruhannya sama.</td><td>Bandingkan posisi pada garis bilangan atau ukuran pita.</td></tr>
        <tr><td>Menjumlahkan pembilang dan penyebut sekaligus.</td><td>Ukuran satuan pecahan berubah, sehingga satuan yang dihitung tidak lagi sama.</td><td>Samakan penyebut terlebih dahulu.</td></tr>
        <tr><td>Mengubah penyebut tanpa mengubah pembilang.</td><td>Nilai pecahan ikut berubah karena ukuran bagiannya berubah.</td><td>Kalikan atau bagi pembilang dan penyebut dengan faktor yang sama.</td></tr>
        <tr><td>Membalik kedua pecahan saat pembagian.</td><td>Yang dibalik hanya pecahan pembagi.</td><td>Tulis ulang pembagian menjadi perkalian dengan kebalikan pecahan kedua.</td></tr>
        <tr><td>Menganggap semua pecahan lebih kecil dari satu.</td><td>Pembilang dapat lebih besar daripada penyebut.</td><td>Tempatkan pecahan pada garis bilangan; \(\frac{5}{4}\) berada di kanan 1.</td></tr>
        <tr><td>Lupa menyederhanakan hasil akhir.</td><td>Nilainya mungkin benar, tetapi belum ditulis dalam bentuk paling sederhana.</td><td>Periksa apakah pembilang dan penyebut masih memiliki faktor persekutuan.</td></tr>
      </tbody>
    </table>
  </div>
  <p>Setiap kali memperoleh hasil, tanyakan apakah nilainya sesuai dengan situasi. Jika mengambil setengah dari suatu jumlah, hasilnya tidak boleh lebih besar daripada jumlah semula. Jika menambahkan dua pecahan positif, hasilnya harus lebih besar daripada masing-masing pecahan. Pemeriksaan kewajaran seperti ini membantu menemukan kesalahan sebelum jawaban digunakan.</p>
</section>

<section id="pl-pecahan-ringkasan">
  <h3>15. Menghubungkan seluruh gagasan</h3>
  <p>Pecahan menyatakan nilai yang dapat dibaca sebagai bagian dari keseluruhan, hasil pembagian, atau ukuran. Nilai ini ditulis dengan pembilang dan penyebut. Penyebut menunjukkan ukuran unit pecahan, sedangkan pembilang menunjukkan banyaknya unit yang dihitung.</p>
  <p>Karena pecahan adalah bilangan, pecahan dapat ditempatkan pada garis bilangan, dibandingkan, dan diurutkan. Pecahan yang berbeda bentuknya bisa memiliki nilai yang sama. Sifat pecahan senilai memungkinkan kita menyederhanakan pecahan, mencari penyebut bersama, dan melakukan operasi hitung dengan benar.</p>
  <p>Empat operasi pada pecahan mengikuti makna operasi yang sudah dipelajari sebelumnya. Penjumlahan dan pengurangan membutuhkan satuan pecahan yang sama. Perkalian menggabungkan faktor atau mengambil bagian dari suatu nilai. Pembagian mencari ukuran kelompok atau banyak kelompok, sehingga pembagian dengan pecahan bukan nol dapat diubah menjadi perkalian dengan kebalikannya.</p>
  <p>Intinya, prosedur hitung akan lebih mudah dipahami ketika kita tahu nilai apa yang sedang diwakili setiap pecahan. Saat mulai mempelajari desimal, persentase, rasio, dan proporsi, pemahaman ini akan menjadi dasar untuk melihat hubungan antara berbagai cara menyatakan bilangan.</p>
  <h4>Periksa pemahaman konsep</h4>
  <ul>
    <li>Mengapa empat bagian yang tidak sama besar tidak dapat langsung disebut seperempat?</li>
    <li>Mengapa \(\frac{2}{4}\) dan \(\frac{1}{2}\) memiliki nilai yang sama?</li>
    <li>Mengapa penyebut perlu disamakan sebelum menjumlahkan dua pecahan dengan penyebut berbeda?</li>
    <li>Dalam pembagian pecahan, mengapa hanya pecahan pembagi yang dibalik?</li>
    <li>Bagaimana kamu dapat memperkirakan apakah hasil suatu operasi pecahan masuk akal?</li>
  </ul>
</section>

<section id="pl-pecahan-istilah">
  <h3>16. Istilah penting</h3>
  <dl class="pl-glossary">
    <div><dt>Pecahan</dt><dd>Bilangan yang dapat menyatakan bagian dari keseluruhan, hasil pembagian, atau suatu ukuran.</dd></div>
    <div><dt>Pembilang</dt><dd>Bilangan di atas garis pecahan yang menyatakan banyaknya unit pecahan yang dihitung.</dd></div>
    <div><dt>Penyebut</dt><dd>Bilangan di bawah garis pecahan yang menunjukkan banyaknya bagian sama besar dalam satu keseluruhan; nilainya tidak boleh nol.</dd></div>
    <div><dt>Pecahan satuan</dt><dd>Pecahan dengan pembilang 1, seperti \(\frac{1}{3}\) atau \(\frac{1}{8}\).</dd></div>
    <div><dt>Pecahan senilai</dt><dd>Pecahan yang ditulis berbeda tetapi memiliki nilai yang sama.</dd></div>
    <div><dt>Pecahan tidak wajar</dt><dd>Pecahan dengan pembilang sama dengan atau lebih besar daripada penyebut.</dd></div>
    <div><dt>Pecahan campuran</dt><dd>Penulisan yang menggabungkan bilangan bulat dan pecahan biasa.</dd></div>
    <div><dt>Penyederhanaan</dt><dd>Proses menulis pecahan dalam bentuk senilai yang paling sederhana.</dd></div>
    <div><dt>FPB</dt><dd>Faktor persekutuan terbesar dari dua bilangan atau lebih; dapat digunakan untuk menyederhanakan pecahan.</dd></div>
    <div><dt>KPK</dt><dd>Kelipatan persekutuan terkecil dari dua bilangan atau lebih; dapat digunakan untuk mencari penyebut bersama.</dd></div>
    <div><dt>Penyebut bersama</dt><dd>Penyebut yang sama pada beberapa pecahan setelah pecahan-pecahan itu diubah menjadi bentuk senilai.</dd></div>
    <div><dt>Pecahan acuan</dt><dd>Pecahan yang digunakan sebagai patokan perbandingan, misalnya 0, \(\frac{1}{2}\), dan 1.</dd></div>
    <div><dt>Kebalikan</dt><dd>Bilangan yang jika dikalikan dengan bilangan asal menghasilkan 1. Kebalikan dari \(\frac{a}{b}\) adalah \(\frac{b}{a}\), selama keduanya terdefinisi.</dd></div>
  </dl>
</section>
`
  };
})();