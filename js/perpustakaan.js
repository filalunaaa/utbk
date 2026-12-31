/* Perpustakaan — perjalanan belajar fundamental.
   Artikel modul tetap disimpan; halaman awal kini memakai alur cerita dan peta konsep. */
(function () {
  'use strict';

  function initPerpustakaan() {
    const root = document.getElementById('materi');
    if (!root || root.dataset.perpustakaanReady === 'true') return;

    const browseNodes = Array.from(root.children);
    const browseView = document.createElement('div');
    browseView.id = 'perpustakaan-jelajahi';
    browseView.className = 'pl-browse-view';
    browseView.hidden = true;
    browseNodes.forEach((node) => browseView.appendChild(node));

    const introStorageKey = 'nalarine_library_intro_complete_v1';
    const progressStorageKey = 'nalarine_library_read_progress_v1';
    const storySlides = [
      {
        kicker: 'MULAI DARI KEHIDUPAN MANUSIA',
        title: 'Jauh sebelum menjadi pelajaran, matematika hadir dalam kehidupan',
        paragraphs: [
          'Coba bayangkan kamu harus menyiapkan perjalanan tanpa jam, kalkulator, atau catatan angka. Kamu tetap perlu memperkirakan bekal, membagi makanan, dan menentukan kapan harus mencari persediaan lagi. Orang-orang pada masa lampau menghadapi persoalan serupa, meski cara mereka menyelesaikannya tentu berbeda-beda.',
          'Di balik hal-hal sederhana itu ada pertanyaan matematika: berapa banyak, seberapa jauh, mana yang lebih besar, dan bagaimana sesuatu berubah? Untuk menjawabnya, manusia tidak harus mengenal simbol angka lebih dulu. Mereka cukup mengamati benda, membandingkan jumlah, mengenali ukuran, dan mencari keteraturan.',
          'Jadi, matematika bukan bermula dari halaman buku atau rumus di papan tulis. Ia tumbuh perlahan dari berbagai kebutuhan manusia, lalu berkembang menjadi cara untuk memahami hubungan di sekitar kita. Mari telusuri perjalanannya, dari hal yang paling mendasar.'
        ]
      },
      {
        kicker: 'SEBELUM ADA ANGKA TERTULIS',
        title: 'Manusia lebih dahulu belajar mengenali kuantitas',
        paragraphs: [
          'Sebelum ada angka tertulis, manusia sudah perlu tahu apakah bekal mereka cukup, berapa banyak hasil buruan terkumpul, dan apakah persediaan bisa dibagi untuk semua anggota kelompok. Kemampuan membedakan banyak dan sedikit bukan sekadar urusan hitung-hitungan. Dalam kehidupan sehari-hari, kemampuan itu membantu orang mengambil keputusan.',
          'Jumlah bahkan bisa dibandingkan tanpa menyebut angka. Misalnya, setiap orang dipasangkan dengan satu bagian makanan. Kalau semua orang mendapat pasangan, jumlah orang dan bagian makanan sama banyak. Kalau masih ada orang yang belum mendapat bagian, persediaannya belum cukup. Cara sederhana ini menunjukkan bahwa kita bisa membandingkan kuantitas sebelum mengenal lambang bilangan.',
          'Beberapa benda prasejarah memiliki guratan yang pernah ditafsirkan sebagai catatan hitung. Namun, arti sejumlah artefak masih diperdebatkan. Kita tidak bisa memastikan bahwa setiap guratan adalah angka. Yang lebih jelas, kebutuhan untuk mengenali kuantitas sudah ada jauh sebelum manusia memakai sistem bilangan tertulis.'
        ]
      },
      {
        kicker: 'KETIKA MANUSIA MULAI MENETAP',
        title: 'Pertanian dan perdagangan membuat pencatatan semakin penting',
        paragraphs: [
          'Ketika sebagian masyarakat mulai menetap dan bertani, urusan sehari-hari ikut berubah. Hasil panen perlu disimpan, benih harus disisihkan, ternak perlu dihitung, dan makanan perlu dibagi. Saat barang mulai dipertukarkan, orang juga perlu menyepakati berapa banyak yang diberikan dan diterima. Semua itu membuat catatan semakin berguna.',
          'Ingatan saja tidak selalu cukup ketika persediaan, barang, dan kewajiban terus bertambah. Di Mesopotamia, bukti arkeologis menunjukkan bahwa masyarakat menggunakan benda pencatat, lalu sistem tulisan, untuk merekam barang yang disimpan atau dipertukarkan. Catatan seperti ini membuat orang perlu menghitung dengan lebih teratur, mengelompokkan barang, dan mencocokkan jumlah dengan keadaan sebenarnya.',
          'Ada kebutuhan lain yang ikut mendorong perkembangan matematika: mengukur tanah, membagi hasil panen, membangun tempat tinggal, dan mengatur pekerjaan. Cara menghitung dan mengukur yang awalnya dipakai untuk menyelesaikan urusan praktis kemudian disusun, diajarkan, dan digunakan kembali.'
        ]
      },
      {
        kicker: 'DI BERBAGAI PERADABAN',
        title: 'Setiap masyarakat mengembangkan cara untuk memahami dunianya',
        paragraphs: [
          'Di Mesopotamia, para juru tulis memakai tablet tanah liat untuk mencatat transaksi dan mengerjakan perhitungan. Masyarakat di wilayah ini juga mengembangkan sistem bilangan berbasis enam puluh. Jejaknya masih kita temui sekarang: satu jam dibagi menjadi enam puluh menit, dan satu menit menjadi enam puluh detik.',
          'Di Mesir, masyarakat membutuhkan aritmetika, geometri, dan penanggalan untuk mengelola pertanian di sekitar Sungai Nil, membagi wilayah, serta membangun bangunan. Mengukur dengan lebih teliti membantu mereka menyelesaikan persoalan yang sulit ditangani hanya dengan perkiraan. Masyarakat lain mengembangkan pengetahuan serupa sesuai kebutuhan dan pengalaman mereka sendiri.',
          'India, Tiongkok, Yunani, dan banyak wilayah lain punya sejarah matematika masing-masing. Karena itu, perkembangan matematika bukan cerita satu peradaban yang menemukan semuanya lalu mengajarkannya kepada dunia. Ada gagasan yang berkembang secara mandiri, ada pula yang saling bertemu lewat perdagangan, perjalanan, penerjemahan, dan pertukaran pengetahuan.'
        ]
      },
      {
        kicker: 'DARI CARA MENGHITUNG MENUJU CARA MEMBUKTIKAN',
        title: 'Matematika berkembang ketika manusia mulai mencari alasan',
        paragraphs: [
          'Mendapatkan jawaban untuk sebuah persoalan belum selalu cukup. Kita juga ingin tahu: mengapa cara itu berhasil? Apakah hasilnya tetap benar untuk contoh lain? Bagaimana memastikan bahwa hubungan yang kita temukan bukan sekadar kebetulan?',
          'Pertanyaan seperti ini mendorong matematika berkembang melampaui kegiatan menghitung. Dalam tradisi matematika Yunani kuno, penalaran deduktif dan pembuktian menjadi cara penting untuk menunjukkan mengapa suatu pernyataan berlaku. Geometri, misalnya, bukan hanya soal menggambar bentuk atau mencari ukuran. Kita juga mempelajari hubungan di balik bentuk itu dan alasan mengapa hubungan tersebut benar.',
          'Perkembangan ini tidak membuat matematika menjauh dari kehidupan sehari-hari. Menghitung, mengukur, mengamati, dan membuktikan justru saling melengkapi. Matematika menjadi alat untuk menyelesaikan persoalan sekaligus cara untuk menguji apakah suatu gagasan memang masuk akal.'
        ]
      },
      {
        kicker: 'GAGASAN YANG SALING BERTEMU',
        title: 'Sistem angka yang kita gunakan menyimpan sejarah pertukaran ilmu',
        paragraphs: [
          'Cara kita menulis angka sekarang terbentuk melalui perjalanan panjang. Sistem nilai tempat berbasis sepuluh yang memakai digit 0 sampai 9 berkembang dalam tradisi matematika India. Keunggulannya ada pada posisi: digit yang sama bisa bernilai berbeda, bergantung pada tempatnya. Nol juga membantu menandai posisi yang tidak berisi nilai.',
          'Sistem ini kemudian dipelajari dan dikembangkan oleh para ilmuwan di dunia Islam. Karya berbahasa Arab tentang perhitungan dengan angka India ikut menjelaskan metode tersebut dan menjadi salah satu jalur penyebarannya ke Eropa. Dalam prosesnya, para cendekiawan tidak hanya menerjemahkan pengetahuan, tetapi juga mengolah, mengkritik, dan menambahkan gagasan baru.',
          'Perjalanan angka memperlihatkan bahwa matematika tumbuh melalui hubungan antarmasyarakat. Cara menulis bilangan, aljabar, astronomi, dan teknik hitung terus berkembang ketika orang dari tempat dan masa berbeda saling mempelajari hasil pekerjaan satu sama lain.'
        ]
      },
      {
        kicker: 'MATEMATIKA PADA MASA KINI',
        title: 'Dari kebutuhan sehari-hari hingga memahami dunia modern',
        paragraphs: [
          'Sekarang, kita mungkin tidak merasa sedang memakai matematika saat membuka peta digital, melihat prakiraan cuaca, atau mengirim pesan. Padahal, semua itu melibatkan perhitungan dan model. Sistem navigasi memperkirakan posisi serta jarak, prakiraan cuaca mempelajari perubahan atmosfer, dan komunikasi digital memakai metode untuk menyimpan serta memeriksa informasi.',
          'Di balik teknologi yang rumit itu, gagasannya masih berhubungan dengan kebutuhan manusia sejak dulu: mengenali besaran, mencari pola, mengukur perubahan, dan memahami hubungan. Komputer bisa menghitung dalam jumlah sangat besar, tetapi manusia tetap perlu menentukan model, memilih asumsi, dan memeriksa apakah hasilnya masuk akal.',
          'Dari sini perjalanan belajar kita dimulai. Kita akan mengenali objek, mengelompokkan, memasangkan, membandingkan, dan menemukan pola sebelum masuk ke kuantitas dan bilangan. Dasar-dasar ini mungkin terlihat sederhana, tetapi dari sinilah cara berpikir matematika mulai terbentuk.'
        ]
      }
    ];

    const stages = {
      prabilangan: {
        eyebrow: 'FONDASI AWAL',
        title: 'Sebelum mengenal bilangan',
        summary: 'Mengenali sifat objek, membentuk kelompok, memasangkan anggota, memahami kuantitas, membandingkan, serta membaca pola dan urutan.',
        concepts: [
          { id: 'objek', title: 'Mengenali objek dan sifatnya', detail: 'Mengamati persamaan dan perbedaan.' },
          { id: 'kelompok', title: 'Mengelompokkan objek', detail: 'Menyusun kelompok berdasarkan aturan.' },
          { id: 'pasangan', title: 'Memasangkan satu dengan satu', detail: 'Melihat hubungan antaranggota dua kelompok.' },
          { id: 'kuantitas', title: 'Mengenali banyaknya sesuatu', detail: 'Membangun intuisi tentang kuantitas.' },
          { id: 'perbandingan', title: 'Membandingkan kuantitas', detail: 'Mengenali lebih banyak, lebih sedikit, dan sama banyak.' },
          { id: 'pola', title: 'Mengenali pola dan urutan', detail: 'Menemukan keteraturan dan aturan sederhana.' }
        ]
      },
      bilangan: {
        eyebrow: 'MODUL FUNDAMENTAL',
        title: 'Bilangan',
        summary: 'Memahami makna bilangan, cara penulisannya, nilai tempat, garis bilangan, serta hubungan antara kelompok bilangan.',
        concepts: [
          { id: 'makna-bilangan', sectionId: 'pl-bilangan-konsep', title: 'Makna bilangan', detail: 'Memahami hal yang dapat dinyatakan oleh bilangan.' },
          { id: 'lambang-bilangan', sectionId: 'pl-bilangan-lambang', title: 'Bilangan dan lambangnya', detail: 'Membedakan nilai dengan lambang yang mewakilinya.' },
          { id: 'sistem-desimal', sectionId: 'pl-bilangan-desimal', title: 'Sistem desimal dan nilai tempat', detail: 'Membaca digit berdasarkan posisinya dalam basis sepuluh.' },
          { id: 'kedudukan-nol', sectionId: 'pl-bilangan-nol', title: 'Mengapa nol penting?', detail: 'Memahami nol sebagai kuantitas dan penanda tempat.' },
          { id: 'garis-bilangan', sectionId: 'pl-bilangan-garis', title: 'Garis bilangan', detail: 'Membaca posisi, arah, dan jarak antarnilai.' },
          { id: 'kelompok-bilangan', sectionId: 'pl-bilangan-himpunan', title: 'Kelompok bilangan', detail: 'Mengenali bilangan asli, bulat, rasional, irasional, dan real.' },
          { id: 'tanda-bilangan', sectionId: 'pl-bilangan-tanda', title: 'Bilangan positif dan negatif', detail: 'Memahami arah bilangan dan nilai mutlak.' },
          { id: 'urut-bilangan', sectionId: 'pl-bilangan-urut', title: 'Membandingkan dan mengurutkan', detail: 'Menentukan hubungan dan urutan beberapa bilangan.' },
          { id: 'intuisi-bilangan', sectionId: 'pl-bilangan-intuisi', title: 'Intuisi bilangan', detail: 'Memperkirakan besar nilai dan memeriksa kewajaran hasil.' },
          { id: 'contoh-bilangan', sectionId: 'pl-bilangan-contoh', title: 'Mencoba konsep lewat contoh', detail: 'Melihat cara konsep bilangan digunakan dalam persoalan.' },
          { id: 'kesalahan-bilangan', sectionId: 'pl-bilangan-kesalahan', title: 'Hal yang sering tertukar', detail: 'Membedakan gagasan yang sekilas tampak serupa.' },
          { id: 'ringkasan-bilangan', sectionId: 'pl-bilangan-ringkasan', title: 'Mengikat semua konsep', detail: 'Menghubungkan gagasan utama dalam modul.' },
          { id: 'istilah-bilangan', sectionId: 'pl-bilangan-istilah', title: 'Istilah penting', detail: 'Mengenal istilah yang digunakan sepanjang modul.' }
        ]
      },
      operasi: {
        eyebrow: 'MODUL FUNDAMENTAL',
        title: 'Operasi Hitung',
        summary: 'Memahami makna penjumlahan, pengurangan, perkalian, dan pembagian; hubungan antaroperasi; sifat hitung; serta cara menyusun ekspresi dan persamaan.',
        concepts: [
          { id: 'makna-operasi', sectionId: 'pl-operasi-makna', title: 'Mengapa bilangan perlu dioperasikan?', detail: 'Memahami hubungan yang dinyatakan oleh operasi hitung.' },
          { id: 'penjumlahan', sectionId: 'pl-operasi-tambah', title: 'Penjumlahan', detail: 'Menggabungkan dan menambah kuantitas.' },
          { id: 'pengurangan', sectionId: 'pl-operasi-kurang', title: 'Pengurangan', detail: 'Menentukan sisa, selisih, dan bagian yang belum diketahui.' },
          { id: 'hubungan-tambah-kurang', sectionId: 'pl-operasi-tambah-kurang', title: 'Hubungan penjumlahan dan pengurangan', detail: 'Memahami keduanya sebagai operasi yang saling berkaitan.' },
          { id: 'perkalian', sectionId: 'pl-operasi-kali', title: 'Perkalian', detail: 'Menghitung kelompok-kelompok yang sama banyak.' },
          { id: 'pembagian', sectionId: 'pl-operasi-bagi', title: 'Pembagian', detail: 'Membagi rata dan menentukan banyak kelompok.' },
          { id: 'hubungan-kali-bagi', sectionId: 'pl-operasi-kali-bagi', title: 'Hubungan perkalian dan pembagian', detail: 'Menggunakan operasi kebalikan untuk mencari nilai yang belum diketahui.' },
          { id: 'sifat-operasi', sectionId: 'pl-operasi-sifat', title: 'Sifat-sifat operasi hitung', detail: 'Mengubah urutan dan pengelompokan dengan tetap menjaga nilai.' },
          { id: 'operasi-negatif', sectionId: 'pl-operasi-negatif', title: 'Operasi pada bilangan negatif', detail: 'Memahami perubahan nilai dan aturan tanda.' },
          { id: 'urutan-operasi', sectionId: 'pl-operasi-urutan', title: 'Urutan operasi hitung', detail: 'Membaca ekspresi yang memuat lebih dari satu operasi.' },
          { id: 'ekspresi-persamaan', sectionId: 'pl-operasi-bentuk', title: 'Dari persoalan menjadi ekspresi dan persamaan', detail: 'Menerjemahkan hubungan kuantitas ke dalam bentuk matematika.' }
        ]
      },
      faktor: {
        eyebrow: 'MODUL FUNDAMENTAL',
        title: 'Faktor dan Kelipatan',
        summary: 'Mengenali hubungan perkalian melalui faktor dan kelipatan, bilangan prima, faktorisasi prima, FPB, serta KPK.',
        concepts: [
          { id: 'faktor-makna', sectionId: 'pl-faktor-makna', title: 'Dua cara melihat hubungan perkalian', detail: 'Memahami faktor dan kelipatan sebagai dua arah dari hubungan perkalian.' },
          { id: 'faktor-pasangan', sectionId: 'pl-faktor-pasangan', title: 'Menentukan faktor dan pasangan faktor', detail: 'Menyusun semua pasangan faktor tanpa melewatkan kemungkinan.' },
          { id: 'faktor-kelipatan', sectionId: 'pl-faktor-kelipatan', title: 'Menentukan kelipatan suatu bilangan', detail: 'Mengenali pola kelipatan dan kelipatan persekutuan.' },
          { id: 'faktor-keterbagian', sectionId: 'pl-faktor-keterbagian', title: 'Keterbagian dan aturan pemeriksaan cepat', detail: 'Menggunakan aturan keterbagian untuk memeriksa faktor.' },
          { id: 'faktor-prima', sectionId: 'pl-faktor-prima', title: 'Bilangan prima dan komposit', detail: 'Membedakan bilangan berdasarkan banyaknya faktor positif.' },
          { id: 'faktorisasi-prima', sectionId: 'pl-faktorisasi-prima', title: 'Faktorisasi prima', detail: 'Menguraikan bilangan menjadi perkalian faktor-faktor prima.' },
          { id: 'fpb-konsep', sectionId: 'pl-fpb-konsep', title: 'Faktor Persekutuan Terbesar', detail: 'Menentukan faktor yang sama dan memilih yang terbesar.' },
          { id: 'kpk-konsep', sectionId: 'pl-kpk-konsep', title: 'Kelipatan Persekutuan Terkecil', detail: 'Menemukan kelipatan positif terkecil yang dimiliki bersama.' },
          { id: 'fpb-kpk-prima', sectionId: 'pl-fpb-kpk-prima', title: 'FPB dan KPK melalui faktorisasi prima', detail: 'Memilih pangkat terkecil untuk FPB dan terbesar untuk KPK.' },
          { id: 'fpb-atau-kpk', sectionId: 'pl-fpb-atau-kpk', title: 'Memilih FPB atau KPK dalam masalah', detail: 'Membedakan persoalan pembagian merata dan kejadian berulang.' },
          { id: 'faktor-strategi', sectionId: 'pl-faktor-strategi', title: 'Strategi lain dan hubungan FPB-KPK', detail: 'Mengenal algoritma Euclid dan hubungan hasil kali FPB-KPK.' },
          { id: 'faktor-kesalahan', sectionId: 'pl-faktor-kesalahan', title: 'Kesalahan yang sering terjadi', detail: 'Mengenali kekeliruan konsep dan memperbaiki strategi.' },
          { id: 'faktor-ringkasan', sectionId: 'pl-faktor-ringkasan', title: 'Menghubungkan seluruh gagasan', detail: 'Merangkum hubungan faktor, kelipatan, FPB, dan KPK.' },
          { id: 'faktor-istilah', sectionId: 'pl-faktor-istilah', title: 'Istilah penting dan rujukan belajar', detail: 'Mengenali istilah pokok dan sumber untuk belajar lebih lanjut.' }
        ]
      },
      pecahan: {
        eyebrow: 'MODUL FUNDAMENTAL',
        title: 'Pecahan',
        summary: 'Pecahan membantu kita menyatakan bagian, ukuran, dan hasil pembagian. Kita akan belajar membaca nilainya, membandingkannya, lalu menggunakannya dalam perhitungan.',
        concepts: [
          { id: 'pecahan-makna', sectionId: 'pl-pecahan-makna', title: 'Pecahan menyatakan nilai', detail: 'Mulai dari pembagian roti untuk melihat apa yang sebenarnya dinyatakan pecahan.' },
          { id: 'pecahan-unit', sectionId: 'pl-pecahan-unit', title: 'Bagian sama besar, pembilang, dan penyebut', detail: 'Kenali mengapa bagian harus sama besar dan apa arti angka atas serta bawah.' },
          { id: 'pecahan-garis', sectionId: 'pl-pecahan-garis', title: 'Pecahan pada garis bilangan', detail: 'Tempatkan pecahan di antara bilangan lain, termasuk yang lebih besar dari satu.' },
          { id: 'pecahan-bentuk', sectionId: 'pl-pecahan-bentuk', title: 'Pecahan wajar, tidak wajar, dan campuran', detail: 'Ubah cara penulisan pecahan tanpa mengubah nilai yang ditunjukkan.' },
          { id: 'pecahan-senilai', sectionId: 'pl-pecahan-senilai', title: 'Pecahan senilai', detail: 'Cari tahu mengapa 1/2, 2/4, dan 4/8 bisa menunjukkan nilai yang sama.' },
          { id: 'pecahan-banding', sectionId: 'pl-pecahan-banding', title: 'Membandingkan pecahan', detail: 'Tentukan mana yang lebih besar tanpa terjebak pada angka atas atau bawah.' },
          { id: 'pecahan-sederhana', sectionId: 'pl-pecahan-sederhana', title: 'Menyederhanakan pecahan dengan FPB', detail: 'Tulis nilai yang sama dengan angka yang lebih ringkas.' },
          { id: 'pecahan-tambah', sectionId: 'pl-pecahan-tambah', title: 'Penjumlahan dan pengurangan berpenyebut sama', detail: 'Gabungkan atau kurangi pecahan yang memakai unit sama.' },
          { id: 'pecahan-tambah-beda', sectionId: 'pl-pecahan-tambah-beda', title: 'Operasi dengan penyebut berbeda', detail: 'Samakan satuan terlebih dahulu agar pecahan bisa dihitung bersama.' },
          { id: 'pecahan-kali', sectionId: 'pl-pecahan-kali', title: 'Perkalian pecahan', detail: 'Lihat arti mengambil sebagian dari suatu nilai.' },
          { id: 'pecahan-bagi', sectionId: 'pl-pecahan-bagi', title: 'Pembagian pecahan', detail: 'Hitung berapa kali satu ukuran muat di dalam ukuran lain.' },
          { id: 'pecahan-campuran', sectionId: 'pl-pecahan-campuran', title: 'Pecahan campuran dan operasi berurutan', detail: 'Hitung pecahan campuran tanpa kehilangan bagian utuhnya.' },
          { id: 'pecahan-kontekstual', sectionId: 'pl-pecahan-kontekstual', title: 'Pecahan dalam persoalan', detail: 'Gunakan pecahan untuk mencari bagian, sisa, atau keseluruhan.' },
          { id: 'pecahan-kesalahan', sectionId: 'pl-pecahan-kesalahan', title: 'Kekeliruan yang sering muncul', detail: 'Kenali kesalahan umum dan cara memeriksa hasil hitungan.' },
          { id: 'pecahan-ringkasan', sectionId: 'pl-pecahan-ringkasan', title: 'Menyatukan makna dan cara menghitung', detail: 'Hubungkan gagasan pecahan melalui satu persoalan utuh.' },
          { id: 'pecahan-istilah', sectionId: 'pl-pecahan-istilah', title: 'Istilah yang akan sering digunakan', detail: 'Pahami istilah matematika yang muncul dalam modul ini.' }
        ]
      },
      desimal: {
        eyebrow: 'MODUL FUNDAMENTAL',
        title: 'Desimal',
        summary: 'Memahami desimal sebagai perluasan sistem nilai tempat berbasis sepuluh, lalu menggunakannya untuk membandingkan, membulatkan, mengukur, dan menghitung.',
        concepts: [
          { id: 'desimal-kebutuhan', sectionId: 'pl-desimal-kebutuhan', title: 'Mengapa kita membutuhkan desimal?', detail: 'Melihat bagaimana bilangan dapat menyatakan ukuran yang tidak utuh.' },
          { id: 'desimal-sistem', sectionId: 'pl-desimal-sistem', title: 'Sistem bilangan berbasis sepuluh', detail: 'Memahami hubungan setiap nilai tempat di kiri dan kanan satuan.' },
          { id: 'desimal-nilai-tempat', sectionId: 'pl-desimal-nilai-tempat', title: 'Membaca nilai tempat desimal', detail: 'Mengenali persepuluhan, perseratusan, perseribuan, dan nilai setiap digit.' },
          { id: 'desimal-nol', sectionId: 'pl-desimal-nol', title: 'Nol sebagai penanda tempat', detail: 'Membedakan nol di tengah dan nol di ujung kanan bilangan desimal.' },
          { id: 'desimal-pecahan', sectionId: 'pl-desimal-pecahan', title: 'Hubungan desimal dan pecahan', detail: 'Mengubah bentuk penulisan tanpa mengubah nilai bilangan.' },
          { id: 'desimal-garis', sectionId: 'pl-desimal-garis', title: 'Desimal pada garis bilangan', detail: 'Menentukan posisi persepuluhan, perseratusan, dan perseribuan.' },
          { id: 'desimal-banding', sectionId: 'pl-desimal-banding', title: 'Membandingkan dan mengurutkan desimal', detail: 'Membandingkan nilai tempat dari kiri ke kanan.' },
          { id: 'desimal-pembulatan', sectionId: 'pl-desimal-pembulatan', title: 'Pembulatan dan perkiraan', detail: 'Menentukan nilai pendekatan sesuai ketelitian yang diperlukan.' },
          { id: 'desimal-tambah-kurang', sectionId: 'pl-desimal-tambah-kurang', title: 'Penjumlahan dan pengurangan desimal', detail: 'Menyelaraskan nilai tempat sebelum menghitung.' },
          { id: 'desimal-perkalian', sectionId: 'pl-desimal-perkalian', title: 'Perkalian desimal', detail: 'Memahami hasil perkalian melalui pecahan persepuluhan.' },
          { id: 'desimal-pembagian-bulat', sectionId: 'pl-desimal-pembagian-bulat', title: 'Pembagian desimal dengan bilangan bulat', detail: 'Membagi bagian desimal dengan tetap menjaga nilai tempatnya.' },
          { id: 'desimal-pembagian-desimal', sectionId: 'pl-desimal-pembagian-desimal', title: 'Pembagian desimal dengan desimal', detail: 'Mengubah pembagi menjadi bilangan bulat dengan faktor yang sama.' },
          { id: 'desimal-pangkat-sepuluh', sectionId: 'pl-desimal-pangkat-sepuluh', title: 'Operasi dengan pangkat sepuluh', detail: 'Memahami perubahan nilai tempat saat dikali atau dibagi 10, 100, dan 1.000.' },
          { id: 'desimal-penerapan', sectionId: 'pl-desimal-penerapan', title: 'Desimal dalam pengukuran', detail: 'Menggunakan desimal untuk menyatakan panjang, massa, volume, dan harga.' },
          { id: 'desimal-kesalahan', sectionId: 'pl-desimal-kesalahan', title: 'Kekeliruan yang sering muncul', detail: 'Memeriksa kesalahan membaca digit, nol, dan operasi hitung.' },
          { id: 'desimal-ringkasan', sectionId: 'pl-desimal-ringkasan', title: 'Menyatukan seluruh gagasan', detail: 'Menghubungkan nilai tempat, pecahan, dan operasi desimal.' },
          { id: 'desimal-istilah', sectionId: 'pl-desimal-istilah', title: 'Istilah penting', detail: 'Mengenali istilah yang digunakan sepanjang modul.' }
        ]
      }
    };

    
    const preNumberLessons = window.NalarinePreNumberLessons || {};

    const stageArticleContent = {};
    function collectStageArticle(stageId, moduleId) {
      const moduleContent = window.NalarineModuleContent && window.NalarineModuleContent[moduleId];
      const sections = {};
      let introHtml = '';
      if (moduleContent && moduleContent.html) {
        const template = document.createElement('div');
        template.innerHTML = moduleContent.html;
        const intro = template.querySelector('.pl-article-intro');
        introHtml = intro ? intro.innerHTML : '';
        template.querySelectorAll('section[id]').forEach((section) => {
          sections[section.id] = section.cloneNode(true);
        });
      }
      stageArticleContent[stageId] = { sections, introHtml };
    }
    collectStageArticle('bilangan', 'bilangan');
    collectStageArticle('operasi', 'operasi');
    collectStageArticle('faktor', 'faktor');
    collectStageArticle('pecahan', 'pecahan');
    collectStageArticle('desimal', 'desimal');

const page = document.createElement('div');
    page.className = 'pl-library';
    page.innerHTML = [
      '<header class="pl-page-head">',
        '<div>',
          '<h1 class="pl-page-title">',
            '<svg class="pl-page-title-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v17H6.5A2.5 2.5 0 0 0 4 22.5z"/><path d="M4 5.5v17M8 7h8M8 11h8"/></svg>',
            '<span>Perpustakaan</span>',
          '</h1>',
          '<p>Selalu ada yang menarik untuk dipikirkan.</p>',
        '</div>',
      '</header>',

      '<div class="pl-tabs" role="tablist" aria-label="Bagian Perpustakaan">',
        '<button class="pl-tab" id="pl-tab-terarah" type="button" role="tab" aria-selected="true" aria-controls="pl-view-terarah">Perjalanan Belajar</button>',
        '<button class="pl-tab" id="pl-tab-jelajahi" type="button" role="tab" aria-selected="false" aria-controls="perpustakaan-jelajahi" tabindex="-1">Jelajahi Materi</button>',
      '</div>',

      '<section class="pl-guided" id="pl-view-terarah" role="tabpanel" aria-labelledby="pl-tab-terarah">',
        '<div id="pl-program-view">',
          '<section class="pl-journey-home" id="pl-journey-intro">',
            '<div class="pl-journey-copy">',
              '<p class="pl-kicker">SEBUAH PERJALANAN PANJANG</p>',
              '<h2>Matematika tidak dimulai dari rumus</h2>',
              '<p>Bayangkan hidup tanpa angka tertulis, jam, atau alat ukur. Kita tetap harus tahu kapan harus berangkat, berapa banyak bekal yang tersisa, dan bagaimana membagi hasil dengan adil.</p>',
              '<p class="pl-journey-lead">Pertanyaan sederhana seperti itu telah menyertai manusia jauh sebelum matematika menjadi pelajaran. Ikuti jejak bagaimana manusia belajar menghitung, mengukur, membandingkan, dan menemukan pola—hingga gagasan itu membantu kita memahami dunia modern.</p>',
              '<button class="pl-primary-action" type="button" data-pl-start-story>',
                'Mulai perjalanan',
                '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg>',
              '</button>',
            '</div>',
            '<div class="pl-journey-art" aria-label="Foto artefak tulang Ishango">',
'<img class="pl-journey-photo" src="https://upload.wikimedia.org/wikipedia/commons/4/4f/Ishango_Bone.jpg" alt="Tulang Ishango dengan beberapa deret guratan pada permukaannya" loading="lazy" decoding="async">',
'<div class="pl-art-caption">Guratan pada artefak prasejarah pernah ditafsirkan sebagai penanda hitungan; makna pastinya masih diperdebatkan.',
'<small>Sumber: <a href="https://commons.wikimedia.org/wiki/File:Ishango_Bone.jpg" target="_blank" rel="noopener noreferrer">Claire H.</a> · <a href="https://creativecommons.org/licenses/by-sa/2.0/" target="_blank" rel="noopener noreferrer">CC BY-SA 2.0</a></small></div>',
'</div>',
          '</section>',
          '<section class="pl-story-reader" id="pl-story-reader" hidden aria-label="Cerita perjalanan matematika">',
            '<div class="pl-story-top">',
              '<button class="pl-text-action" type="button" data-pl-story-back>← Kembali ke pembuka</button>',
              '<span class="pl-story-count" id="pl-story-count">01 / 07</span>',
            '</div>',
            '<div class="pl-story-progress" id="pl-story-progress" aria-label="Kemajuan cerita"></div>',
            '<article class="pl-story-slide" id="pl-story-slide" aria-live="polite"></article>',
            '<div class="pl-story-controls">',
              '<button class="pl-secondary-action" type="button" id="pl-story-prev">Sebelumnya</button>',
              '<button class="pl-primary-action" type="button" id="pl-story-next">Lanjutkan',
                '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg>',
              '</button>',
            '</div>',
          '</section>',

          '<section class="pl-journey-map" id="pl-journey-map" hidden>',
            '<header class="pl-map-heading">',
              '<p class="pl-kicker">PETA PERJALANANMU</p>',
              '<h2>Memahami matematika, selangkah demi selangkah</h2>',
              '<p>Mulai dari cara berpikir paling dasar, lalu bangun pemahaman yang saling terhubung.</p>',
            '</header>',
            '<div class="pl-map-section-head"><h3>Urutan perjalanan</h3><button class="pl-text-action" type="button" data-pl-repeat-story>Ulangi pembukaan</button></div>',
            '<div class="pl-path-list">',
              '<article class="pl-path-item" id="pl-path-intro">',
                '<span class="pl-path-index">01</span>',
                '<div class="pl-path-copy"><h3>Pembukaan dan sejarah matematika</h3><p>Mengenal alasan manusia mengembangkan matematika dari masa ke masa</p><span class="pl-path-status" data-pl-path-status="intro">Cerita selesai</span></div>',
                '<button class="pl-path-open pl-path-check" type="button" data-pl-open-story aria-label="Buka kembali pembukaan dan sejarah matematika"><span aria-hidden="true">✓</span></button>',
              '</article>',
              '<article class="pl-path-item pl-path-current" id="pl-path-prabilangan">',
                '<span class="pl-path-index">02</span>',
                '<div class="pl-path-copy"><h3>Pra-Bilangan</h3><p>Membangun intuisi tentang objek, kelompok, kuantitas, dan pola sebelum mengenal bilangan secara formal</p><span class="pl-path-status" data-pl-path-status="prabilangan">Tahap berikutnya</span></div>',
                '<button class="pl-path-open" type="button" data-pl-open-stage="prabilangan" aria-label="Buka tahap Pra-Bilangan"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="m9 18 6-6-6-6"/></svg></button>',
              '</article>',
              '<article class="pl-path-item" id="pl-path-bilangan">',
                '<span class="pl-path-index">03</span>',
                '<div class="pl-path-copy"><h3>Bilangan</h3><p>Memahami makna bilangan, lambang, nilai tempat, garis bilangan, dan kelompok bilangan</p><span class="pl-path-status" data-pl-path-status="bilangan">Setelah Pra-Bilangan</span></div>',
                '<button class="pl-path-open" type="button" data-pl-open-stage="bilangan" aria-label="Buka tahap Bilangan"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="m9 18 6-6-6-6"/></svg></button>',
              '</article>',
              '<article class="pl-path-item pl-path-upcoming" id="pl-path-operasi">',
                '<span class="pl-path-index">04</span>',
                '<div class="pl-path-copy"><h3>Operasi Hitung</h3><p>Memahami bagaimana bilangan digabungkan, dibandingkan, dikalikan, dan dibagi—serta hubungan di antara empat operasi dasar</p><span class="pl-path-status" data-pl-path-status="operasi">Setelah Bilangan</span></div>',
                '<button class="pl-path-open" type="button" data-pl-open-stage="operasi" aria-label="Buka tahap Operasi Hitung"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="m9 18 6-6-6-6"/></svg></button>',
              '</article>',
              '<article class="pl-path-item pl-path-upcoming" id="pl-path-faktor">',
                '<span class="pl-path-index">05</span>',
                '<div class="pl-path-copy"><h3>Faktor dan Kelipatan</h3><p>Memahami keterbagian, bilangan prima, faktorisasi prima, FPB, dan KPK sebagai dasar penguasaan pecahan</p><span class="pl-path-status" data-pl-path-status="faktor">Setelah Operasi Hitung</span></div>',
                '<button class="pl-path-open" type="button" data-pl-open-stage="faktor" aria-label="Buka tahap Faktor dan Kelipatan"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="m9 18 6-6-6-6"/></svg></button>',
              '</article>',
              '<article class="pl-path-item pl-path-upcoming" id="pl-path-pecahan">',
                '<span class="pl-path-index">06</span>',
                '<div class="pl-path-copy"><h3>Pecahan</h3><p>Memahami pecahan sebagai bilangan, membandingkan nilainya, dan menggunakannya dalam operasi serta persoalan sehari-hari</p><span class="pl-path-status" data-pl-path-status="pecahan">Setelah Faktor dan Kelipatan</span></div>',
                '<button class="pl-path-open" type="button" data-pl-open-stage="pecahan" aria-label="Buka tahap Pecahan"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="m9 18 6-6-6-6"/></svg></button>',
              '</article>',
              '<article class="pl-path-item pl-path-upcoming" id="pl-path-desimal">',
                '<span class="pl-path-index">07</span>',
                '<div class="pl-path-copy"><h3>Desimal</h3><p>Memahami nilai tempat berbasis sepuluh, membandingkan dan membulatkan bilangan, serta melakukan operasi desimal</p><span class="pl-path-status" data-pl-path-status="desimal">Setelah Pecahan</span></div>',
                '<button class="pl-path-open" type="button" data-pl-open-stage="desimal" aria-label="Buka tahap Desimal"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="m9 18 6-6-6-6"/></svg></button>',
              '</article>',
            '</div>',
          '</section>',

          '<section class="pl-stage-view" id="pl-stage-view" hidden>',
            '<div class="pl-stage-top"><button class="pl-text-action" type="button" data-pl-map-back>← Kembali ke peta perjalanan</button><span class="pl-stage-position" id="pl-stage-position"></span></div>',
            '<header class="pl-stage-heading"><p class="pl-kicker" id="pl-stage-eyebrow"></p><h2 id="pl-stage-title"></h2><p id="pl-stage-summary"></p></header>',
            '<div class="pl-concept-list" id="pl-concept-list"></div>',
          '</section>',

          '<section class="pl-concept-view" id="pl-concept-view" hidden>',
            '<div class="pl-stage-top"><button class="pl-text-action" type="button" data-pl-stage-back>← Kembali ke daftar konsep</button><span class="pl-stage-position" id="pl-concept-position"></span></div>',
            '<article class="pl-concept-content-card">',
              '<header class="pl-concept-heading">',
                '<p class="pl-kicker" id="pl-concept-kicker">KONSEP DASAR</p>',
                '<h2 id="pl-concept-title"></h2>',
                '<p id="pl-concept-intro"></p>',
              '</header>',
              '<section class="pl-concept-representation" aria-labelledby="pl-concept-representation-title">',
                '<div class="pl-concept-representation-heading">',
                  '<h3 id="pl-concept-representation-title">Representasi konsep</h3>',
                  '<p id="pl-concept-representation-caption">Model untuk membantu membaca hubungan</p>',
                '</div>',
                '<div id="pl-concept-visual-art"></div>',
              '</section>',
              '<section class="pl-concept-explanation" aria-label="Uraian materi">',
                '<h3>Pembahasan</h3>',
                '<div id="pl-concept-explanation-content" class="pl-concept-rich-content"></div>',
              '</section>',
            '</article>',
            '<div class="pl-concept-controls"><button type="button" class="pl-secondary-action" data-pl-concept-prev>Sebelumnya</button><button type="button" class="pl-primary-action" data-pl-concept-next>Konsep berikutnya <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg></button></div>',
          '</section>',
        '</div>',

        '<section class="pl-module-detail" id="pl-module-detail" hidden aria-live="polite">',
          '<div class="pl-detail-top">',
            '<div>',
              '<button class="pl-back" type="button" data-pl-back>',
                '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="m15 18-6-6 6-6"/></svg>',
                'Kembali ke perjalanan belajar',
              '</button>',
              '<h2 id="pl-module-title">Nama modul</h2>',
              '<p id="pl-module-summary"></p>',
            '</div>',
          '</div>',
          '<div class="pl-module-overview" id="pl-module-overview"></div>',
          '<div class="pl-article-shell" id="pl-module-article-shell" hidden>',
            '<nav class="pl-article-toc" aria-label="Daftar isi modul">',
              '<strong>Daftar isi</strong>',
              '<ol id="pl-article-toc"></ol>',
            '</nav>',
            '<article class="pl-article" id="pl-module-article" lang="id"></article>',
          '</div>',
        '</section>',
      '</section>'
    ].join('');

    root.appendChild(page);
    root.appendChild(browseView);
    if (window.NalarineLibraryImageLoading && typeof window.NalarineLibraryImageLoading.observe === 'function') {
      window.NalarineLibraryImageLoading.observe(root);
    }
    root.dataset.perpustakaanReady = 'true';

    const tabs = [
      { button: page.querySelector('#pl-tab-terarah'), view: page.querySelector('#pl-view-terarah'), name: 'terarah' },
      { button: page.querySelector('#pl-tab-jelajahi'), view: browseView, name: 'jelajahi' }
    ];

    let currentScreen = 'intro';
    let currentSlide = 0;
    let activeStage = 'prabilangan';
    let activeConcept = 0;

    function setView(name) {
      tabs.forEach((tab) => {
        const active = tab.name === name;
        tab.button.setAttribute('aria-selected', String(active));
        tab.button.tabIndex = active ? 0 : -1;
        tab.view.hidden = !active;
      });
      page.dataset.activeView = name;
    }

    function showScreen(name) {
      const screens = {
        intro: page.querySelector('#pl-journey-intro'),
        story: page.querySelector('#pl-story-reader'),
        map: page.querySelector('#pl-journey-map'),
        stage: page.querySelector('#pl-stage-view'),
        concept: page.querySelector('#pl-concept-view')
      };
      Object.keys(screens).forEach((key) => { screens[key].hidden = key !== name; });
      page.querySelector('#pl-module-detail').hidden = true;
      page.querySelector('#pl-program-view').hidden = false;
      if (name === 'map') updateJourneyMap();
      currentScreen = name;
      page.dataset.screen = name;
      page.scrollIntoView({ block: 'start', behavior: 'smooth' });
    }

    function hasCompletedIntro() {
      try { return window.localStorage.getItem(introStorageKey) === '1'; }
      catch (error) { return false; }
    }

    function completeIntro() {
      try { window.localStorage.setItem(introStorageKey, '1'); } catch (error) {}
      showScreen('map');
    }

    function readLearningProgress() {
      const empty = {};
      Object.keys(stages).forEach((stageId) => { empty[stageId] = []; });
      try {
        const saved = JSON.parse(window.localStorage.getItem(progressStorageKey) || 'null');
        if (!saved || typeof saved !== 'object') return empty;
        Object.keys(stages).forEach((stageId) => {
          const validIds = stages[stageId].concepts.map((concept) => concept.id);
          empty[stageId] = Array.isArray(saved[stageId])
            ? saved[stageId].filter((id) => validIds.includes(id))
            : [];
        });
        return empty;
      } catch (error) {
        return empty;
      }
    }

    function isConceptRead(stageId, conceptId) {
      const progress = readLearningProgress();
      return Boolean(progress[stageId] && progress[stageId].includes(conceptId));
    }

    function getStageProgress(stageId) {
      const stage = stages[stageId];
      const progress = readLearningProgress();
      const readIds = progress[stageId] || [];
      const count = stage.concepts.filter((concept) => readIds.includes(concept.id)).length;
      return { count, total: stage.concepts.length, complete: count === stage.concepts.length };
    }

    function updateJourneyMap() {
      const introItem = page.querySelector('#pl-path-intro');
      if (introItem) {
        const complete = hasCompletedIntro();
        introItem.classList.toggle('pl-path-complete', complete);
        introItem.classList.toggle('pl-path-current', !complete);
        const status = introItem.querySelector('[data-pl-path-status]');
        if (status) status.textContent = complete ? 'Cerita selesai' : 'Belum dibaca';
      }

      const prabilangan = getStageProgress('prabilangan');
      const bilangan = getStageProgress('bilangan');
      const operasi = getStageProgress('operasi');
      const faktor = getStageProgress('faktor');
      const pecahan = getStageProgress('pecahan');
      const desimal = getStageProgress('desimal');
      const pathStates = [
        { id: 'prabilangan', progress: prabilangan, initial: 'Tahap berikutnya' },
        { id: 'bilangan', progress: bilangan, initial: 'Setelah Pra-Bilangan' },
        { id: 'operasi', progress: operasi, initial: 'Setelah Bilangan' },
        { id: 'faktor', progress: faktor, initial: 'Setelah Operasi Hitung' },
        { id: 'pecahan', progress: pecahan, initial: 'Setelah Faktor dan Kelipatan' },
        { id: 'desimal', progress: desimal, initial: 'Setelah Pecahan' }
      ];
      const stageLabels = {
        prabilangan: 'Pra-Bilangan',
        bilangan: 'Bilangan',
        operasi: 'Operasi Hitung',
        faktor: 'Faktor dan Kelipatan',
        pecahan: 'Pecahan',
        desimal: 'Desimal'
      };
      let currentAssigned = false;
      pathStates.forEach(({ id, progress, initial }) => {
        const item = page.querySelector('#pl-path-' + id);
        if (!item) return;
        item.classList.toggle('pl-path-complete', progress.complete);
        const isCurrent = !progress.complete && !currentAssigned;
        item.classList.toggle('pl-path-current', isCurrent);
        item.classList.toggle('pl-path-upcoming', !progress.complete && !isCurrent);
        if (isCurrent) currentAssigned = true;

        const status = item.querySelector('[data-pl-path-status]');
        if (status) {
          status.textContent = progress.complete
            ? 'Selesai dibaca'
            : progress.count > 0
              ? progress.count + ' dari ' + progress.total + ' konsep dibaca'
              : initial;
        }

        const button = item.querySelector('[data-pl-open-stage]');
        if (button) {
          button.classList.toggle('pl-path-check', progress.complete);
          button.innerHTML = progress.complete
            ? '<span aria-hidden="true">✓</span>'
            : '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="m9 18 6-6-6-6"/></svg>';
          button.setAttribute('aria-label', progress.complete
            ? 'Buka kembali tahap ' + stageLabels[id] + ' yang sudah selesai'
            : 'Buka tahap ' + stageLabels[id]);
        }
      });
    }

    function markConceptRead(stageId, conceptId) {
      if (!stages[stageId] || !stages[stageId].concepts.some((concept) => concept.id === conceptId)) return;
      const progress = readLearningProgress();
      if (!progress[stageId].includes(conceptId)) {
        progress[stageId].push(conceptId);
        try { window.localStorage.setItem(progressStorageKey, JSON.stringify(progress)); } catch (error) {}
      }
      updateJourneyMap();
    }

    function trackFullRead(stageId, conceptId, content) {
      if (!content || isConceptRead(stageId, conceptId)) return;
      const sentinel = document.createElement('div');
      sentinel.className = 'pl-read-completion-sentinel';
      sentinel.setAttribute('aria-hidden', 'true');
      content.appendChild(sentinel);

      const finish = () => markConceptRead(stageId, conceptId);
      if ('IntersectionObserver' in window) {
        const observer = new IntersectionObserver((entries) => {
          if (entries.some((entry) => entry.isIntersecting)) {
            observer.disconnect();
            finish();
          }
        }, { root: null, threshold: 0.1 });
        observer.observe(sentinel);
        return;
      }

      const checkEnd = () => {
        const rect = sentinel.getBoundingClientRect();
        if (rect.top < window.innerHeight && rect.bottom >= 0) {
          window.removeEventListener('scroll', checkEnd);
          finish();
        }
      };
      window.addEventListener('scroll', checkEnd, { passive: true });
      window.requestAnimationFrame(checkEnd);
    }

    function renderStorySlide(index) {
      currentSlide = Math.max(0, Math.min(storySlides.length - 1, index));
      const slide = storySlides[currentSlide];
      const progress = page.querySelector('#pl-story-progress');
      progress.innerHTML = storySlides.map((item, i) => '<span class=\"' + (i <= currentSlide ? 'is-filled' : '') + '\"></span>').join('');
      page.querySelector('#pl-story-count').textContent = String(currentSlide + 1).padStart(2, '0') + ' / ' + String(storySlides.length).padStart(2, '0');
      const storySlideNode = page.querySelector('#pl-story-slide');
      storySlideNode.classList.add('is-text-only');
      storySlideNode.innerHTML = [
        '<div class="pl-story-copy">',
          '<p class="pl-kicker">', slide.kicker, '</p>',
          '<h2>', slide.title, '</h2>',
          slide.paragraphs.map((paragraph) => '<p>' + paragraph + '</p>').join(''),
        '</div>'
      ].join('');
      page.querySelector('#pl-story-prev').disabled = currentSlide === 0;
      page.querySelector('#pl-story-next').innerHTML = currentSlide === storySlides.length - 1
        ? 'Lihat peta perjalanan <svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.8\" aria-hidden=\"true\"><path d=\"M5 12h14M13 6l6 6-6 6\"/></svg>'
        : 'Lanjutkan <svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.8\" aria-hidden=\"true\"><path d=\"M5 12h14M13 6l6 6-6 6\"/></svg>';
      const slideNode = page.querySelector('#pl-story-slide');
      slideNode.classList.remove('pl-motion-in');
      void slideNode.offsetWidth;
      slideNode.classList.add('pl-motion-in');
    }

    function beginStory() {
      renderStorySlide(0);
      showScreen('story');
    }

    function renderStage(stageId) {
      const stage = stages[stageId];
      if (!stage) return;
      activeStage = stageId;
      activeConcept = 0;
      page.querySelector('#pl-stage-eyebrow').textContent = stage.eyebrow;
      page.querySelector('#pl-stage-title').textContent = stage.title;
      page.querySelector('#pl-stage-summary').textContent = stage.summary;
      page.querySelector('#pl-stage-position').textContent = String(stage.concepts.length) + ' konsep';
      page.querySelector('#pl-concept-list').innerHTML = stage.concepts.map((concept, index) => {
        const read = isConceptRead(stageId, concept.id);
        return [
          '<button class="pl-concept-row', read ? ' is-read' : '', '" type="button" data-pl-concept="', index, '" aria-label="', concept.title, read ? ', sudah dibaca' : '', '">',
            '<span class="pl-concept-number">', String(index + 1).padStart(2, '0'), '</span>',
            '<span class="pl-concept-row-copy"><strong>', concept.title, '</strong><span>', concept.detail, '</span></span>',
            read
              ? '<span class="pl-concept-row-check" aria-label="Sudah dibaca">✓</span>'
              : '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="m9 18 6-6-6-6"/></svg>',
          '</button>'
        ].join('');
      }).join('');
      showScreen('stage');
    }

    function renderConcept(index) {
      const stage = stages[activeStage];
      if (!stage) return;
      activeConcept = Math.max(0, Math.min(stage.concepts.length - 1, index));
      const concept = stage.concepts[activeConcept];
      const lesson = activeStage === 'prabilangan' ? preNumberLessons[concept.id] : null;
      const stageArticle = stageArticleContent[activeStage];
      const articleSection = stageArticle && stageArticle.sections[concept.sectionId];
      const representation = page.querySelector('.pl-concept-representation');
      const explanation = page.querySelector('.pl-concept-explanation');
      const explanationContent = page.querySelector('#pl-concept-explanation-content');

      page.querySelector('#pl-concept-position').textContent = String(activeConcept + 1).padStart(2, '0') + ' / ' + String(stage.concepts.length).padStart(2, '0');
      page.querySelector('#pl-concept-title').textContent = concept.title;
      page.querySelector('#pl-concept-kicker').textContent = lesson ? 'PRA-BILANGAN · FONDASI PEMAHAMAN' : 'KONSEP DASAR';
      page.querySelector('#pl-concept-intro').textContent = lesson ? lesson.intro : concept.detail;
      page.querySelector('[data-pl-concept-prev]').disabled = activeConcept === 0;
      page.querySelector('[data-pl-concept-next]').textContent = activeConcept === stage.concepts.length - 1 ? 'Kembali ke daftar konsep' : 'Konsep berikutnya';

      explanationContent.classList.toggle('pl-article', Boolean(articleSection));
      if (lesson) {
        representation.hidden = false;
        explanation.hidden = false;
        page.querySelector('#pl-concept-representation-title').textContent = lesson.representationTitle;
        page.querySelector('#pl-concept-representation-caption').textContent = lesson.representationCaption;
        page.querySelector('#pl-concept-visual-art').innerHTML = lesson.representation;
        explanationContent.innerHTML = lesson.explanation;
      } else if (articleSection) {
        representation.hidden = true;
        explanation.hidden = false;
        const section = articleSection.cloneNode(true);
        if (section.firstElementChild && section.firstElementChild.tagName === 'H3') {
          section.firstElementChild.remove();
        }
        const intro = activeConcept === 0 && stageArticle && stageArticle.introHtml
          ? '<div class="pl-article-intro">' + stageArticle.introHtml + '</div>'
          : '';
        explanationContent.innerHTML = intro + section.innerHTML;
        mountNumberLine(explanationContent);
        typesetModuleArticle(explanationContent);
      } else if (activeStage === 'bilangan') {
        representation.hidden = true;
        explanation.hidden = false;
        explanationContent.innerHTML = '<p>Materi untuk konsep ini belum dapat dimuat. Muat ulang halaman untuk mencoba kembali.</p>';
      } else {
        representation.hidden = false;
        explanation.hidden = false;
        page.querySelector('#pl-concept-representation-title').textContent = 'Representasi konsep';
        page.querySelector('#pl-concept-representation-caption').textContent = 'Model untuk membantu membaca hubungan';
        page.querySelector('#pl-concept-visual-art').innerHTML = '';
        explanationContent.innerHTML = '<div class="pl-content-placeholder" aria-label="Area penjelasan konsep"></div>';
      }
      if (lesson || articleSection) trackFullRead(activeStage, concept.id, explanationContent);
      showScreen('concept');
    }

    function showProgram() {
      page.querySelector('#pl-module-detail').hidden = true;
      if (hasCompletedIntro()) showScreen('map');
      else showScreen('intro');
    }

    function mountNumberLine(article) {
      const lab = article.querySelector('[data-pl-numberline-lab]');
      if (!lab || lab.dataset.ready === 'true') return;
      lab.dataset.ready = 'true';
      const range = lab.querySelector('[data-pl-numberline-input]');
      const ticks = lab.querySelector('[data-pl-numberline-ticks]');
      const point = lab.querySelector('[data-pl-numberline-point]');
      const guide = lab.querySelector('[data-pl-numberline-guide]');
      const label = lab.querySelector('[data-pl-numberline-label]');
      const output = lab.querySelector('[data-pl-numberline-output]');
      if (!range || !ticks || !point || !guide || !label || !output) return;

      const xFor = (value) => 54 + ((value + 10) / 20) * 572;
      ticks.innerHTML = Array.from({ length: 21 }, (_, index) => {
        const value = index - 10;
        const x = xFor(value);
        const major = value % 5 === 0;
        return '<line x1="' + x + '" y1="' + (major ? 67 : 71) + '" x2="' + x + '" y2="85" stroke="#77736D" stroke-width="' + (major ? 1.5 : 1) + '"/>' +
          (major ? '<text x="' + x + '" y="110" text-anchor="middle" fill="#64615B" font-size="13">' + value + '</text>' : '');
      }).join('');

      const format = (value) => {
        const textValue = Number.isInteger(value) ? String(value) : value.toFixed(1).replace('.', ',');
        return textValue.replace('-', '−');
      };
      const update = () => {
        const value = Number(range.value);
        const x = xFor(value);
        const color = value < 0 ? '#A66D36' : value > 0 ? '#2E7D5B' : '#292724';
        point.setAttribute('cx', x);
        point.setAttribute('fill', color);
        guide.setAttribute('x1', x);
        guide.setAttribute('x2', x);
        label.setAttribute('x', x);
        label.setAttribute('fill', color);
        label.textContent = format(value);
        output.textContent = format(value);
        range.setAttribute('aria-valuetext', format(value));
      };
      range.addEventListener('input', update);
      update();
    }

    function typesetModuleArticle(article) {
      if (!article) return;
      const mathjax = window.MathJax;
      if (mathjax && typeof mathjax.typesetPromise === 'function') {
        Promise.resolve(mathjax.startup && mathjax.startup.promise)
          .then(() => {
            if (!article.isConnected) return null;
            if (mathjax.typesetClear) mathjax.typesetClear([article]);
            return mathjax.typesetPromise([article]);
          })
          .then(() => {
            if (typeof window.tandaiRumusMandiri === 'function') window.tandaiRumusMandiri(article);
          })
          .catch((error) => console.warn('MathJax gagal merender modul:', error));
        return;
      }
      const script = document.getElementById('MathJax-script');
      if (script && article.dataset.mathjaxWaiting !== 'true') {
        article.dataset.mathjaxWaiting = 'true';
        script.addEventListener('load', () => {
          delete article.dataset.mathjaxWaiting;
          typesetModuleArticle(article);
        }, { once: true });
      }
    }

    function openModule(id) {
      const modules = [
        { id: 'bilangan', name: 'Mengenal Bilangan' },
        { id: 'operasi', name: 'Operasi Hitung' },
        { id: 'pecahan', name: 'Pecahan' },
        { id: 'desimal', name: 'Desimal' },
        { id: 'faktor', name: 'Faktor dan Kelipatan' },
        { id: 'rasio', name: 'Perbandingan dan Proporsi' },
        { id: 'pangkat', name: 'Pangkat dan Akar' },
        { id: 'pengukuran', name: 'Pengukuran' },
        { id: 'aljabar', name: 'Dasar Aljabar' }
      ];
      const index = modules.findIndex((item) => item.id === id);
      if (index < 0) return;
      const module = modules[index];
      const content = window.NalarineModuleContent && window.NalarineModuleContent[id];
      const articleShell = page.querySelector('#pl-module-article-shell');
      const article = page.querySelector('#pl-module-article');
      const overview = page.querySelector('#pl-module-overview');
      page.querySelector('#pl-module-title').textContent = module.name;
      if (content) {
        page.querySelector('#pl-module-summary').textContent = content.summary;
        overview.innerHTML =
          '<article class="pl-slot"><b>Tujuan pembelajaran</b><p>' + content.objectives + '</p></article>' +
          '<article class="pl-slot"><b>Prasyarat</b><p>' + content.prerequisite + '</p></article>';
        overview.hidden = false;
        article.innerHTML = content.html;
        const headings = Array.from(article.querySelectorAll('section[id] > h3'));
        page.querySelector('#pl-article-toc').innerHTML = headings.map((heading) => {
          const section = heading.closest('section[id]');
          return '<li><a href="#' + section.id + '">' + heading.textContent + '</a></li>';
        }).join('');
        articleShell.hidden = false;
        mountNumberLine(article);
        typesetModuleArticle(article);
      } else {
        page.querySelector('#pl-module-summary').textContent = 'Materi modul ini belum tersedia.';
        overview.hidden = true;
        articleShell.hidden = true;
      }
      page.querySelector('#pl-program-view').hidden = true;
      page.querySelector('#pl-module-detail').hidden = false;
      page.querySelector('#pl-module-detail').scrollIntoView({ block: 'start', behavior: 'smooth' });
    }

    tabs.forEach((tab) => tab.button.addEventListener('click', () => setView(tab.name)));
    page.querySelector('.pl-tabs').addEventListener('keydown', (event) => {
      if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
      event.preventDefault();
      const current = tabs.findIndex((tab) => tab.button === document.activeElement);
      const next = (current + (event.key === 'ArrowRight' ? 1 : tabs.length - 1)) % tabs.length;
      tabs[next].button.focus();
      setView(tabs[next].name);
    });

    page.addEventListener('click', (event) => {
      const target = event.target.closest('button');
      if (!target) return;
      if (target.matches('[data-pl-start-story]')) beginStory();
      else if (target.matches('[data-pl-story-back]')) showScreen('intro');
      else if (target.matches('#pl-story-prev')) {
        if (currentSlide > 0) renderStorySlide(currentSlide - 1);
        else showScreen('intro');
      } else if (target.matches('#pl-story-next')) {
        if (currentSlide < storySlides.length - 1) renderStorySlide(currentSlide + 1);
        else completeIntro();
      } else if (target.matches('[data-pl-repeat-story]')) showScreen('intro');
      else if (target.matches('[data-pl-open-story]')) beginStory();
      else if (target.matches('[data-pl-open-stage]')) renderStage(target.dataset.plOpenStage);
      else if (target.matches('[data-pl-map-back]')) showScreen('map');
      else if (target.matches('[data-pl-concept]')) renderConcept(Number(target.dataset.plConcept));
      else if (target.matches('[data-pl-stage-back]')) renderStage(activeStage);
      else if (target.matches('[data-pl-concept-prev]')) renderConcept(activeConcept - 1);
      else if (target.matches('[data-pl-concept-next]')) {
        if (activeConcept < stages[activeStage].concepts.length - 1) renderConcept(activeConcept + 1);
        else renderStage(activeStage);
      } else if (target.matches('[data-pl-back]')) showProgram();
      else if (target.matches('[data-pl-module]') && !target.disabled) openModule(target.dataset.plModule);
    });

    page.addEventListener('keydown', (event) => {
      if (currentScreen !== 'story' || page.querySelector('#pl-story-reader').hidden) return;
      if (event.key === 'ArrowRight' && !event.altKey && !event.ctrlKey && !event.metaKey) {
        event.preventDefault();
        page.querySelector('#pl-story-next').click();
      } else if (event.key === 'ArrowLeft' && !event.altKey && !event.ctrlKey && !event.metaKey) {
        event.preventDefault();
        page.querySelector('#pl-story-prev').click();
      }
    });

    window.Perpustakaan = {
      showBrowse: function () { setView('jelajahi'); },
      showGuided: function () { setView('terarah'); },
      showProgram: showProgram,
      showMap: function () { setView('terarah'); showScreen('map'); },
      openModule: openModule
    };

    updateJourneyMap();
    setView('terarah');
    showScreen(hasCompletedIntro() ? 'map' : 'intro');
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initPerpustakaan, { once: true });
  } else {
    initPerpustakaan();
  }
})();