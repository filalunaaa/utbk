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
    const storySlides = [
      {
        kicker: 'MULAI DARI KEHIDUPAN MANUSIA',
        title: 'Jauh sebelum menjadi pelajaran, matematika hadir dalam kehidupan',
        paragraphs: [
          'Bayangkan sekelompok manusia harus menyimpan bekal untuk perjalanan beberapa hari. Mereka perlu memperkirakan persediaan yang tersisa, membagi makanan untuk setiap anggota, dan menentukan kapan harus kembali mencari sumber makanan. Tidak ada buku rumus untuk membantu mereka. Mereka mengandalkan pengamatan, ingatan, pengalaman, dan kesepakatan dengan orang lain.',
          'Pertanyaan sederhana seperti itu sesungguhnya memuat gagasan matematika: berapa banyak, seberapa jauh, berapa lama, mana yang lebih besar, dan bagaimana sesuatu berubah. Manusia tidak harus mengenal simbol angka untuk mulai berhadapan dengan persoalan tersebut. Mereka hanya perlu menyadari bahwa keadaan di sekelilingnya memiliki jumlah, ukuran, pola, dan hubungan yang dapat dibandingkan.',
          'Matematika tumbuh dari usaha panjang untuk memahami hubungan-hubungan itu. Ia tidak ditemukan oleh satu orang dalam satu masa, melainkan berkembang melalui pengalaman dan pemikiran banyak masyarakat. Untuk melihat bagaimana prosesnya berlangsung, kita perlu kembali ke masa ketika angka belum ditulis seperti sekarang.',
        ]
      },
      {
        kicker: 'SEBELUM ADA ANGKA TERTULIS',
        title: 'Manusia lebih dahulu belajar mengenali kuantitas',
        paragraphs: [
          'Kelompok manusia yang hidup dengan berburu, meramu, dan berpindah tempat harus memperhatikan jumlah anggota, bekal, hasil buruan, serta persediaan yang dapat dibawa. Mereka perlu mengetahui apakah makanan cukup untuk dibagikan, apakah hasil yang terkumpul bertambah, dan apakah satu kelompok memiliki lebih banyak daripada kelompok lain. Kemampuan membedakan banyak dan sedikit mempunyai arti langsung bagi kehidupan sehari-hari.',
          'Perbandingan bahkan dapat dilakukan tanpa menyebut angka. Bayangkan setiap orang dalam suatu kelompok dipasangkan dengan satu bagian makanan. Jika semua orang mendapat pasangan, jumlah bagian dan jumlah orang sama banyak. Jika masih ada orang yang belum mendapat pasangan, persediaannya lebih sedikit daripada kebutuhan. Cara memasangkan satu dengan satu ini merupakan salah satu cara memahami kesetaraan kuantitas.',
          'Sejumlah benda prasejarah memiliki guratan yang pernah ditafsirkan sebagai penanda hitungan. Namun, kegunaan beberapa artefak masih diperdebatkan; guratan tidak selalu membuktikan adanya sistem bilangan. Bukti yang tersedia mengingatkan kita bahwa perkembangan matematika awal berlangsung jauh sebelum catatan tertulis, dan tidak seluruh tahapannya dapat diketahui dengan pasti.',
        ]
      },
      {
        kicker: 'KETIKA MANUSIA MULAI MENETAP',
        title: 'Pertanian dan perdagangan membuat pencatatan semakin penting',
        paragraphs: [
          'Ketika sebagian masyarakat mulai menetap dan mengembangkan pertanian, cara mereka mengelola sumber daya ikut berubah. Hasil panen perlu disimpan untuk masa berikutnya, benih harus disisihkan, hewan ternak perlu dihitung, dan hasil produksi harus dibagikan. Pertukaran barang juga menuntut kesepakatan tentang jumlah dan nilai. Urusan semacam ini melibatkan banyak orang serta berlangsung dari satu musim ke musim berikutnya.',
          'Ingatan tetap berguna, tetapi tidak selalu cukup untuk mencatat persediaan dan kewajiban yang terus bertambah. Di wilayah Mesopotamia, bukti arkeologis menunjukkan penggunaan benda pencatat dan kemudian sistem tulisan untuk merekam barang yang disimpan atau dipertukarkan. Pencatatan tersebut mendorong cara berhitung yang lebih teratur karena seseorang harus membandingkan jumlah, mengelompokkan barang, dan memastikan catatan sesuai dengan keadaan.',
          'Kebutuhan mengukur tanah, membagi hasil, membangun tempat tinggal, dan mengatur pekerjaan juga memperluas penggunaan pengetahuan matematis. Dari persoalan praktis inilah banyak teknik perhitungan dan pengukuran berkembang menjadi pengetahuan yang dapat diajarkan serta digunakan kembali.',
        ]
      },
      {
        kicker: 'DI BERBAGAI PERADABAN',
        title: 'Setiap masyarakat mengembangkan cara untuk memahami dunianya',
        paragraphs: [
          'Di Mesopotamia, para juru tulis menggunakan tablet tanah liat untuk mencatat transaksi, mengerjakan perhitungan, dan menyusun pengetahuan tentang bilangan. Sistem bilangan berbasis enam puluh yang berkembang di kawasan itu meninggalkan jejak hingga sekarang, antara lain pada pembagian satu jam menjadi enam puluh menit dan satu menit menjadi enam puluh detik.',
          'Di Mesir, pengelolaan pertanian di sekitar Sungai Nil, pembagian wilayah, pembangunan, dan pengamatan musim memerlukan aritmetika, geometri, serta penanggalan. Pengukuran membantu masyarakat menangani persoalan yang tidak dapat diselesaikan hanya dengan perkiraan. Pengetahuan serupa juga berkembang di wilayah lain, dengan bentuk, lambang, dan tujuan yang mengikuti kebutuhan masing-masing masyarakat.',
          'India, Tiongkok, Yunani, dan berbagai pusat pengetahuan lain memiliki sejarah matematika yang berbeda-beda. Karena itu, sejarah matematika tidak tepat jika diceritakan seolah-olah hanya bergerak dari satu peradaban menuju peradaban berikutnya. Banyak gagasan tumbuh secara mandiri, sementara sebagian lainnya bertemu melalui perdagangan, perjalanan, penerjemahan, dan pertukaran ilmu.',
        ]
      },
      {
        kicker: 'DARI CARA MENGHITUNG MENUJU CARA MEMBUKTIKAN',
        title: 'Matematika berkembang ketika manusia mencari alasan',
        paragraphs: [
          'Teknik menghitung dapat membantu seseorang memperoleh jawaban untuk suatu persoalan. Namun, muncul pertanyaan yang lebih luas: apakah cara tersebut selalu berlaku? Mengapa hubungan antara dua ukuran tetap benar? Bagaimana kita dapat memastikan bahwa suatu hasil bukan sekadar kebetulan dari satu contoh?',
          'Pertanyaan semacam itu mendorong matematika bergerak melampaui penyelesaian kasus tertentu. Dalam tradisi matematika Yunani kuno, penalaran deduktif dan pembuktian berkembang menjadi cara penting untuk menunjukkan mengapa suatu pernyataan berlaku. Geometri, misalnya, tidak hanya membahas cara menggambar bentuk atau mengukur bidang, tetapi juga hubungan yang dapat dijelaskan dan dibuktikan secara umum.',
          'Perubahan ini tidak menghapus kegunaan praktis matematika. Sebaliknya, perhitungan, pengukuran, pengamatan, dan pembuktian saling memperkaya. Matematika menjadi sekaligus alat untuk menyelesaikan persoalan dan cara untuk menguji apakah suatu gagasan benar.',
        ]
      },
      {
        kicker: 'GAGASAN YANG SALING BERTEMU',
        title: 'Sistem angka yang kita gunakan menyimpan sejarah pertukaran ilmu',
        paragraphs: [
          'Lambang angka yang kita gunakan sehari-hari merupakan hasil perjalanan panjang. Sistem nilai tempat berbasis sepuluh, yang menggunakan sembilan digit dan nol, berkembang dalam tradisi matematika India. Keistimewaannya terletak pada posisi: digit yang sama dapat menunjukkan nilai berbeda bergantung pada tempatnya, sementara nol dapat menandai posisi yang kosong.',
          'Sistem tersebut dipelajari dan dikembangkan lebih lanjut oleh para ilmuwan di dunia Islam. Karya berbahasa Arab tentang perhitungan dengan angka India membantu menjelaskan metode itu dan menjadi salah satu jalur penyebarannya ke Eropa. Dalam proses tersebut, pengetahuan tidak sekadar dipindahkan; para cendekiawan menerjemahkan, mengolah, mengkritik, dan menambahkan gagasan baru.',
          'Perjalanan ini memperlihatkan bahwa matematika dibentuk oleh hubungan antarmasyarakat. Cara menulis bilangan, metode aljabar, astronomi, dan berbagai teknik hitung terus berubah ketika orang dari tempat dan masa berbeda saling mempelajari hasil pekerjaan satu sama lain.',
        ]
      },
      {
        kicker: 'MATEMATIKA PADA MASA KINI',
        title: 'Dari kebutuhan sehari-hari hingga memahami dunia modern',
        paragraphs: [
          'Matematika sekarang hadir dalam banyak kegiatan yang mungkin tidak langsung terlihat sebagai kegiatan berhitung. Prakiraan cuaca menggunakan model untuk mempelajari perubahan atmosfer. Sistem navigasi memperhitungkan posisi dan jarak. Pemeriksaan medis dapat mengolah sinyal dan citra, sedangkan komunikasi digital mengandalkan metode untuk menyimpan, mengirim, dan memeriksa informasi.',
          'Di balik penerapannya, terdapat gagasan yang sama dengan persoalan manusia pada masa lampau: mengenali besaran, mencari pola, mengukur perubahan, dan memahami hubungan. Perbedaannya terletak pada tingkat kerumitan, ketelitian, serta alat yang tersedia. Komputer dapat mengerjakan perhitungan dalam jumlah sangat besar, tetapi manusia tetap perlu menyusun model, menentukan asumsi, dan menilai apakah hasilnya masuk akal.',
          'Perjalanan belajar kita dimulai dari dasar yang sering dianggap sederhana: mengenali objek, mengelompokkan, memasangkan, membandingkan, dan menemukan pola. Dari fondasi itu, kita akan memahami kuantitas dan bilangan, lalu mempelajari bagaimana gagasan matematika saling terhubung. Tujuannya bukan sekadar menghafal rumus, melainkan membangun cara berpikir yang dapat digunakan untuk memahami persoalan baru.',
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
          { id: 'makna-bilangan', title: 'Makna bilangan', detail: 'Apa yang sebenarnya dinyatakan oleh bilangan?' },
          { id: 'lambang-bilangan', title: 'Bilangan dan lambangnya', detail: 'Membedakan nilai dengan simbol yang mewakilinya.' },
          { id: 'sistem-desimal', title: 'Sistem desimal', detail: 'Mengenali digit dan sistem basis sepuluh.' },
          { id: 'nilai-tempat', title: 'Nilai tempat', detail: 'Memahami nilai digit berdasarkan posisinya.' },
          { id: 'kedudukan-nol', title: 'Kedudukan nol', detail: 'Memahami nol sebagai kuantitas dan penanda tempat.' },
          { id: 'garis-bilangan', title: 'Garis bilangan', detail: 'Memahami posisi dan jarak.' },
          { id: 'membandingkan-bilangan', title: 'Membandingkan bilangan', detail: 'Menentukan hubungan antara dua nilai.' },
          { id: 'kelompok-bilangan', title: 'Kelompok bilangan', detail: 'Mengenali klasifikasi dan hubungan himpunan bilangan.' }
        ]
      }
    };

    
    const preNumberLessons = window.NalarinePreNumberLessons || {};
    const preNumberProgressKey = 'nalarine_library_prabilangan_progress_v1';
    let preNumberProgress = {};
    try {
      const savedProgress = JSON.parse(window.localStorage.getItem(preNumberProgressKey) || '{}');
      if (savedProgress && typeof savedProgress === 'object' && !Array.isArray(savedProgress)) preNumberProgress = savedProgress;
    } catch (error) {}

    const page = document.createElement('div');
    page.className = 'pl-library';
    page.innerHTML = [
      '<header class="pl-page-head">',
        '<div>',
          '<h1>Perpustakaan</h1>',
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
            '<div class="pl-journey-art" aria-label="Gambaran perjalanan gagasan matematika dari masa ke masa">',
              '<svg viewBox="0 0 660 360" role="img" aria-labelledby="pl-journey-art-title">',
                '<title id="pl-journey-art-title">Jejak gagasan manusia dari penanda sederhana hingga pola dan teknologi</title>',
                '<path class="pl-art-route" d="M54 185 C130 185 132 108 222 108 S318 250 398 250 S500 128 606 128"/>',
                '<g class="pl-art-node pl-art-node-one"><circle cx="76" cy="185" r="35"/><path d="M60 194l13-27M72 197l13-30M84 194l11-22"/></g>',
                '<g class="pl-art-node pl-art-node-two"><circle cx="222" cy="108" r="43"/><path d="M196 89h52M196 101h52M196 113h52M196 125h35"/></g>',
                '<g class="pl-art-node pl-art-node-three"><circle cx="398" cy="250" r="43"/><path d="M371 232h54M371 244h54M371 256h54M371 268h54M385 221v58M412 221v58"/></g>',
                '<g class="pl-art-node pl-art-node-four"><circle cx="606" cy="128" r="35"/><path d="M586 141l13-17 11 8 18-25"/></g>',
                '<g class="pl-art-label"><text x="76" y="246" text-anchor="middle">Tanda</text><text x="222" y="174" text-anchor="middle">Catatan</text><text x="398" y="316" text-anchor="middle">Pola</text><text x="606" y="187" text-anchor="middle">Teknologi</text></g>',
              '</svg>',
              '<div class="pl-art-caption">Dari mengamati hal sederhana hingga memahami dunia yang kompleks</div>',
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
            '<section class="pl-understanding-progress" aria-labelledby="pl-understanding-title">',
              '<div class="pl-progress-heading">',
                '<div><h3 id="pl-understanding-title">Pemahaman Pra-Bilangan</h3><p>Dihitung dari keenam konsep fondasi yang berhasil dipahami.</p></div>',
                '<strong id="pl-understanding-value">0%</strong>',
              '</div>',
              '<div class="pl-progress-track" role="progressbar" aria-label="Progress pemahaman konsep" aria-valuemin="0" aria-valuemax="100" aria-valuenow="0" id="pl-understanding-bar"><span id="pl-understanding-fill" style="width:0%"></span></div>',
              '<p class="pl-progress-note" id="pl-understanding-note">0 dari 6 konsep Pra-Bilangan dipahami</p>',
            '</section>',
            '<div class="pl-map-section-head"><h3>Urutan perjalanan</h3><button class="pl-text-action" type="button" data-pl-repeat-story>Ulangi pembukaan</button></div>',
            '<div class="pl-path-list">',
              '<article class="pl-path-item pl-path-complete">',
                '<span class="pl-path-index">01</span>',
                '<div class="pl-path-copy"><h3>Pembukaan dan sejarah matematika</h3><p>Mengenal alasan manusia mengembangkan matematika dari masa ke masa</p><span class="pl-path-status">Cerita selesai</span></div>',
                '<span class="pl-path-check" aria-hidden="true">✓</span>',
              '</article>',
              '<article class="pl-path-item pl-path-current">',
                '<span class="pl-path-index">02</span>',
                '<div class="pl-path-copy"><h3>Pra-Bilangan</h3><p>Membangun intuisi tentang objek, kelompok, kuantitas, dan pola sebelum mengenal bilangan secara formal</p><span class="pl-path-status">Tahap berikutnya</span></div>',
                '<button class="pl-path-open" type="button" data-pl-open-stage="prabilangan" aria-label="Buka tahap Pra-Bilangan"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="m9 18 6-6-6-6"/></svg></button>',
              '</article>',
              '<article class="pl-path-item">',
                '<span class="pl-path-index">03</span>',
                '<div class="pl-path-copy"><h3>Bilangan</h3><p>Memahami makna bilangan, lambang, nilai tempat, garis bilangan, dan kelompok bilangan</p><span class="pl-path-status">Setelah Pra-Bilangan</span></div>',
                '<button class="pl-path-open" type="button" data-pl-open-stage="bilangan" aria-label="Lihat rancangan modul Bilangan"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="m9 18 6-6-6-6"/></svg></button>',
              '</article>',
              '<article class="pl-path-item pl-path-upcoming">',
                '<span class="pl-path-index">04</span>',
                '<div class="pl-path-copy"><h3>Operasi Hitung dan konsep berikutnya</h3><p>Perjalanan berlanjut menuju hubungan dan operasi antarbilangan</p><span class="pl-path-status">Akan dipelajari berikutnya</span></div>',
              '</article>',
            '</div>',
          '</section>',

          '<section class="pl-stage-view" id="pl-stage-view" hidden>',
            '<div class="pl-stage-top"><button class="pl-text-action" type="button" data-pl-map-back>← Kembali ke peta perjalanan</button><span class="pl-stage-position" id="pl-stage-position"></span></div>',
            '<header class="pl-stage-heading"><p class="pl-kicker" id="pl-stage-eyebrow"></p><h2 id="pl-stage-title"></h2><p id="pl-stage-summary"></p></header>',
            '<div class="pl-concept-list" id="pl-concept-list"></div>',
            '<div class="pl-deep-reading-gate" id="pl-deep-reading-gate" hidden>',
              '<div><h3>Pembahasan lengkap</h3><p>Uraian mendalam akan tersedia setelah rangkaian konsep dan pemeriksaan pemahaman diselesaikan.</p></div>',
              '<button type="button" class="pl-secondary-action" disabled aria-disabled="true">Belum terbuka</button>',
            '</div>',
          '</section>',

          '<section class="pl-concept-view" id="pl-concept-view" hidden>',
            '<div class="pl-stage-top"><button class="pl-text-action" type="button" data-pl-stage-back>← Kembali ke daftar konsep</button><span class="pl-stage-position" id="pl-concept-position"></span></div>',
            '<header class="pl-concept-heading"><p class="pl-kicker" id="pl-concept-kicker">KONSEP DASAR</p><h2 id="pl-concept-title"></h2><p id="pl-concept-intro"></p></header>',
            '<div class="pl-concept-layout">',
              '<section class="pl-concept-visual"><div id="pl-concept-visual-art"></div><h3 id="pl-concept-representation-title">Representasi konsep</h3><p id="pl-concept-representation-caption">Model untuk membantu membaca hubungan</p></section>',
              '<div class="pl-concept-support">',
                '<section class="pl-concept-explanation"><h3>Pembahasan</h3><div id="pl-concept-explanation-content" class="pl-concept-rich-content"></div></section>',
                '<section class="pl-concept-experiment"><h3>Eksplorasi</h3><div id="pl-concept-experiment-content"></div></section>',
                '<section class="pl-concept-check"><h3>Pemeriksaan pemahaman</h3><div id="pl-concept-check-content"></div></section>',
              '</div>',
            '</div>',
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

    function svgForScene(type) {
      const art = {
        objects: '<g fill=\"#3B556E\"><circle cx=\"95\" cy=\"92\" r=\"15\"/><circle cx=\"143\" cy=\"92\" r=\"15\"/><circle cx=\"191\" cy=\"92\" r=\"15\"/><circle cx=\"239\" cy=\"92\" r=\"15\"/></g><g fill=\"#A66D36\"><rect x=\"340\" y=\"76\" width=\"32\" height=\"32\" rx=\"4\"/><rect x=\"388\" y=\"76\" width=\"32\" height=\"32\" rx=\"4\"/><rect x=\"436\" y=\"76\" width=\"32\" height=\"32\" rx=\"4\"/><rect x=\"484\" y=\"76\" width=\"32\" height=\"32\" rx=\"4\"/></g><path d=\"M95 150H516\" stroke=\"#A8A49C\" stroke-width=\"2\" stroke-dasharray=\"5 8\"/><text x=\"167\" y=\"188\" text-anchor=\"middle\">Satu kumpulan</text><text x=\"428\" y=\"188\" text-anchor=\"middle\">Kumpulan lain</text>',
        tally: '<path d=\"M118 66l-28 92M153 66l-28 92M188 66l-28 92M223 66l-28 92M245 66l-28 92\" stroke=\"#3B556E\" stroke-width=\"7\" stroke-linecap=\"round\"/><path d=\"M360 74h155v105H360z\" fill=\"#E7E3DC\" stroke=\"#BDB8AE\" stroke-width=\"2\"/><path d=\"M386 102h103M386 126h103M386 150h72\" stroke=\"#8A857C\" stroke-width=\"4\" stroke-linecap=\"round\"/>',
        fields: '<path d=\"M80 172L206 70l126 102M206 70v102M143 121h126M332 172l126-102 126 102M458 70v102M395 121h126\" fill=\"none\" stroke=\"#7D8B68\" stroke-width=\"4\"/><path d=\"M80 194h504\" stroke=\"#A8A49C\" stroke-width=\"2\"/><path d=\"M111 182v-22M143 182v-22M175 182v-22M207 182v-22M239 182v-22M271 182v-22M303 182v-22\" stroke=\"#A66D36\" stroke-width=\"4\"/>',
        tablet: '<rect x=\"180\" y=\"40\" width=\"300\" height=\"200\" rx=\"20\" fill=\"#D9C5A6\" stroke=\"#9A8060\" stroke-width=\"3\"/><g fill=\"none\" stroke=\"#806747\" stroke-width=\"5\" stroke-linecap=\"round\"><path d=\"M220 88h180M220 119h225M220 150h155M220 181h205\"/></g><g fill=\"#806747\"><circle cx=\"418\" cy=\"88\" r=\"6\"/><circle cx=\"456\" cy=\"119\" r=\"6\"/><circle cx=\"392\" cy=\"150\" r=\"6\"/><circle cx=\"432\" cy=\"181\" r=\"6\"/></g>',
        orbit: '<circle cx=\"330\" cy=\"128\" r=\"84\" fill=\"none\" stroke=\"#A8A49C\" stroke-width=\"2\"/><ellipse cx=\"330\" cy=\"128\" rx=\"145\" ry=\"48\" fill=\"none\" stroke=\"#3B556E\" stroke-width=\"3\" transform=\"rotate(-24 330 128)\"/><ellipse cx=\"330\" cy=\"128\" rx=\"145\" ry=\"48\" fill=\"none\" stroke=\"#A66D36\" stroke-width=\"3\" transform=\"rotate(35 330 128)\"/><circle cx=\"330\" cy=\"128\" r=\"18\" fill=\"#3B556E\"/><circle cx=\"450\" cy=\"80\" r=\"9\" fill=\"#A66D36\"/><circle cx=\"216\" cy=\"68\" r=\"7\" fill=\"#7D8B68\"/>',
        network: '<path d=\"M115 195L220 72l112 98 112-92 102 116M115 195l217-25 224 24M220 72l224 6M332 170l-112-98\" fill=\"none\" stroke=\"#9D9A92\" stroke-width=\"2.5\"/><g fill=\"#3B556E\"><circle cx=\"115\" cy=\"195\" r=\"12\"/><circle cx=\"220\" cy=\"72\" r=\"12\"/><circle cx=\"332\" cy=\"170\" r=\"12\"/><circle cx=\"444\" cy=\"78\" r=\"12\"/><circle cx=\"546\" cy=\"193\" r=\"12\"/></g><path d=\"M115 235H546\" stroke=\"#A8A49C\" stroke-width=\"2\" stroke-dasharray=\"4 8\"/>',
        path: '<path d=\"M78 162C152 162 150 78 246 78S348 202 424 202 497 105 586 105\" fill=\"none\" stroke=\"#3B556E\" stroke-width=\"4\" stroke-linecap=\"round\"/><g fill=\"#F9F8F6\" stroke=\"#3B556E\" stroke-width=\"4\"><circle cx=\"78\" cy=\"162\" r=\"12\"/><circle cx=\"246\" cy=\"78\" r=\"12\"/><circle cx=\"424\" cy=\"202\" r=\"12\"/><circle cx=\"586\" cy=\"105\" r=\"12\"/></g>'
      };
      return '<svg viewBox=\"0 0 660 280\" role=\"img\" aria-label=\"Ilustrasi konsep ' + type + '\"><g font-family=\"Fredoka, sans-serif\" font-size=\"16\" fill=\"#6E6D68\">' + (art[type] || art.path) + '</g></svg>';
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
        const isUnderstood = stageId === 'prabilangan' && preNumberProgress[concept.id] === true;
        return [
          '<button class="pl-concept-row', isUnderstood ? ' is-understood' : '', '" type="button" data-pl-concept="', index, '">',
            '<span class="pl-concept-number">', String(index + 1).padStart(2, '0'), '</span>',
            '<span class="pl-concept-row-copy"><strong>', concept.title, '</strong><span>', concept.detail, '</span></span>',
            '<span class="pl-concept-row-status">', isUnderstood ? 'Dipahami' : 'Belum dipahami', '</span>',
            '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="m9 18 6-6-6-6"/></svg>',
          '</button>'
        ].join('');
      }).join('');
      page.querySelector('#pl-deep-reading-gate').hidden = stageId !== 'bilangan';
      showScreen('stage');
    }

    function renderUnderstandingProgress() {
      const total = Object.keys(preNumberLessons).length;
      const completed = Object.keys(preNumberLessons).filter((id) => preNumberProgress[id] === true).length;
      const percent = Math.round((completed / total) * 100);
      const value = page.querySelector('#pl-understanding-value');
      const bar = page.querySelector('#pl-understanding-bar');
      const fill = page.querySelector('#pl-understanding-fill');
      const note = page.querySelector('#pl-understanding-note');
      if (value) value.textContent = percent + '%';
      if (bar) bar.setAttribute('aria-valuenow', String(percent));
      if (fill) fill.style.width = percent + '%';
      if (note) note.textContent = completed + ' dari ' + total + ' konsep Pra-Bilangan dipahami';
    }

    function renderPreNumberCheck(check) {
      const conceptId = stages.prabilangan.concepts[activeConcept].id;
      const alreadyUnderstood = preNumberProgress[conceptId] === true;
      return [
        '<div class="pl-prelab-check" data-prelab-check>',
          '<p class="pl-prelab-question">', check.question, '</p>',
          '<div class="pl-prelab-answers">',
            check.options.map((option) => [
              '<button type="button" class="pl-prelab-answer" data-prelab-answer data-correct="', option.correct ? 'true' : 'false',
              '" data-feedback="', option.feedback.replace(/"/g, '&quot;'), '">', option.label, '</button>'
            ].join('')).join(''),
          '</div>',
          '<p class="pl-prelab-feedback', alreadyUnderstood ? ' is-success' : '', '" data-prelab-check-feedback aria-live="polite">',
            alreadyUnderstood ? 'Konsep ini sudah ditandai dipahami.' : 'Pilih satu jawaban untuk memeriksa pemahamanmu.',
          '</p>',
        '</div>'
      ].join('');
    }

    function renderConcept(index) {
      const stage = stages[activeStage];
      if (!stage) return;
      activeConcept = Math.max(0, Math.min(stage.concepts.length - 1, index));
      const concept = stage.concepts[activeConcept];
      const lesson = activeStage === 'prabilangan' ? preNumberLessons[concept.id] : null;
      page.querySelector('#pl-concept-position').textContent = String(activeConcept + 1).padStart(2, '0') + ' / ' + String(stage.concepts.length).padStart(2, '0');
      page.querySelector('#pl-concept-title').textContent = concept.title;
      page.querySelector('#pl-concept-kicker').textContent = lesson ? 'PRA-BILANGAN · FONDASI PEMAHAMAN' : 'KONSEP DASAR';
      page.querySelector('#pl-concept-intro').textContent = lesson ? lesson.intro : concept.detail;
      page.querySelector('[data-pl-concept-prev]').disabled = activeConcept === 0;
      page.querySelector('[data-pl-concept-next]').textContent = activeConcept === stage.concepts.length - 1 ? 'Kembali ke daftar konsep' : 'Konsep berikutnya';

      if (lesson) {
        page.querySelector('#pl-concept-representation-title').textContent = lesson.representationTitle;
        page.querySelector('#pl-concept-representation-caption').textContent = lesson.representationCaption;
        page.querySelector('#pl-concept-visual-art').innerHTML = lesson.representation;
        page.querySelector('#pl-concept-explanation-content').innerHTML = lesson.explanation;
        page.querySelector('#pl-concept-experiment-content').innerHTML = lesson.experiment;
        page.querySelector('#pl-concept-check-content').innerHTML = renderPreNumberCheck(lesson.check);
      } else {
        page.querySelector('#pl-concept-representation-title').textContent = 'Representasi konsep';
        page.querySelector('#pl-concept-representation-caption').textContent = 'Model untuk membantu membaca hubungan';
        page.querySelector('#pl-concept-visual-art').innerHTML = svgForScene(['objects', 'tablet', 'network', 'fields', 'tally', 'path', 'orbit', 'network'][activeConcept]);
        page.querySelector('#pl-concept-explanation-content').innerHTML = '<div class="pl-content-placeholder" aria-label="Area penjelasan konsep"></div>';
        page.querySelector('#pl-concept-experiment-content').innerHTML = '<div class="pl-content-placeholder pl-content-placeholder-short" aria-label="Area interaksi konsep"></div>';
        page.querySelector('#pl-concept-check-content').innerHTML = '<div class="pl-content-placeholder pl-content-placeholder-short" aria-label="Area pemeriksaan pemahaman"></div>';
      }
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
        { id: 'pecahan', name: 'Pecahan, Desimal, dan Persen' },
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

    renderUnderstandingProgress();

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
      else if (target.matches('[data-pl-open-stage]')) renderStage(target.dataset.plOpenStage);
      else if (target.matches('[data-pl-map-back]')) showScreen('map');
      else if (target.matches('[data-pl-concept]')) renderConcept(Number(target.dataset.plConcept));
      else if (target.matches('[data-pl-stage-back]')) renderStage(activeStage);
      else if (target.matches('[data-pl-concept-prev]')) renderConcept(activeConcept - 1);
      else if (target.matches('[data-pl-concept-next]')) {
        if (activeConcept < stages[activeStage].concepts.length - 1) renderConcept(activeConcept + 1);
        else renderStage(activeStage);
      } else if (target.matches('[data-prelab-demo]')) {
        const experiment = target.closest('.pl-concept-experiment');
        if (!experiment) return;
        experiment.querySelectorAll('[data-prelab-demo]').forEach((button) => button.classList.toggle('is-selected', button === target));
        const output = experiment.querySelector('[data-prelab-demo-output]');
        if (output) output.textContent = target.dataset.output || '';
      } else if (target.matches('[data-prelab-answer]')) {
        const check = target.closest('[data-prelab-check]');
        if (!check || activeStage !== 'prabilangan') return;
        const feedback = check.querySelector('[data-prelab-check-feedback]');
        const correct = target.dataset.correct === 'true';
        check.querySelectorAll('[data-prelab-answer]').forEach((button) => {
          button.classList.remove('is-selected', 'is-correct', 'is-incorrect');
          if (button === target) button.classList.add(correct ? 'is-correct' : 'is-incorrect');
        });
        if (feedback) {
          feedback.textContent = target.dataset.feedback || '';
          feedback.classList.toggle('is-success', correct);
        }
        if (correct) {
          const conceptId = stages.prabilangan.concepts[activeConcept].id;
          preNumberProgress[conceptId] = true;
          try { window.localStorage.setItem(preNumberProgressKey, JSON.stringify(preNumberProgress)); } catch (error) {}
          renderUnderstandingProgress();
        }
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

    setView('terarah');
    showScreen(hasCompletedIntro() ? 'map' : 'intro');
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initPerpustakaan, { once: true });
  } else {
    initPerpustakaan();
  }
})();