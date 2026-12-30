// Tampilkan shortcut Koleksi Soal hanya pada perangkat Android.
if (/Android/i.test(navigator.userAgent)) document.documentElement.classList.add('perangkat-android');

// Simpan & baca statistik di localStorage
const Penyimpanan = {
  KEY: 'utbk_testing_stats',
  kosong() { return { total: 0, benar: 0, mapel: {}, topik: {} }; },
  ambil() {
    try { return JSON.parse(localStorage.getItem(this.KEY)) || this.kosong(); }
    catch (e) { return this.kosong(); }
  },
  simpan(data) {
    try { localStorage.setItem(this.KEY, JSON.stringify(data)); } catch (e) {}
  },
  catat(soal, skor) {
    if (!AkunApp.sesi()) return;
    const d = this.ambil();
    d.total++;
    d.benar = bulatSkor((d.benar || 0) + skor);
    // Mapel tetap dihitung untuk semua soal, tetapi statistik topik hanya
    // menerima soal yang benar-benar terhubung ke taksonomi resmi.
    const agregasi = [['mapel', soal.mataPelajaran]];
    const topikTax = topikTaxById(soal.topikId) || topikTaxById(soal.subtopikId) ||
      cariTopikTax(soal.mataPelajaran, soal.topik);
    if (topikTax && topikTax.topik && topikTax.topik.nama) {
      agregasi.push(['topik', topikTax.topik.nama]);
    }
    agregasi.forEach(([k, nama]) => {
      if (!nama) return;
      d[k][nama] = d[k][nama] || { total: 0, benar: 0 };
      d[k][nama].total++;
      d[k][nama].benar = bulatSkor((d[k][nama].benar || 0) + skor);
    });
    this.simpan(d);
  },
  reset() {
    try { localStorage.removeItem(this.KEY); } catch (e) {}
  }
};

// Catat pilihan jawaban yang dipilih murid, per soal (untuk analisis pengecoh)
const PilihanStat = {
  KEY: 'utbk_pilihan_stat',
  ambil() {
    try { return JSON.parse(localStorage.getItem(this.KEY)) || {}; }
    catch (e) { return {}; }
  },
  simpan(d) {
    try { localStorage.setItem(this.KEY, JSON.stringify(d)); } catch (e) {}
  },
  catat(soal, pilihan) {
    if (!AkunApp.sesi() || adaIsian(soal)) return; // soal isian tidak punya pilihan untuk dianalisis
    const d = this.ambil();
    const k = String(soal.id);
    d[k] = d[k] || { total: 0, pilih: [0, 0, 0, 0, 0] };
    d[k].total++;
    [].concat(pilihan).forEach((p) => { d[k].pilih[p]++; });
    this.simpan(d);
  },
  hapusSoal(id) {
    const d = this.ambil();
    delete d[String(id)];
    this.simpan(d);
  },
  reset() {
    try { localStorage.removeItem(this.KEY); } catch (e) {}
  }
};

// ADMIN: akun ini terdaftar di tabel admin_users (hanya mengatur tampilan; izin sebenarnya dijaga RLS di server)
// modeAdmin: form dan daftar bank sedang mengelola soal bawaan, bukan bank pribadi
let ADMIN = false;
let modeAdmin = false;

// Riwayat pengerjaan: tiap soal yang dijawab dicatat (untuk melihat kembali per topik beserta pembahasannya)
const Riwayat = {
  KEY: 'utbk_riwayat',
  MAKS: 600, // simpan 600 catatan terbaru saja agar penyimpanan browser tidak penuh
  ambil() {
    try { const a = JSON.parse(localStorage.getItem(this.KEY)); return Array.isArray(a) ? a : []; }
    catch (e) { return []; }
  },
  simpan(a) {
    try { localStorage.setItem(this.KEY, JSON.stringify(a)); } catch (e) {}
  },
  catat(soal, jawaban, skor) {
    if (!AkunApp.sesi()) return;
    const a = this.ambil();
    a.push({ id: String(soal.id), topik: soal.topik, mapel: soal.mataPelajaran,
      j: jawaban === undefined ? null : jawaban, b: skor === 1, sc: skor, t: Date.now() });
    this.simpan(a.slice(-this.MAKS));
  },
  reset() {
    try { localStorage.removeItem(this.KEY); } catch (e) {}
  }
};

// Riwayat sesi: setiap latihan/try out yang selesai disimpan sebagai satu catatan (ringkasan + hasil tiap soal)
const RiwayatSesi = {
  KEY: 'utbk_riwayat_sesi',
  MAKS: 60, // 60 sesi terbaru
  ambil() {
    try { const a = JSON.parse(localStorage.getItem(this.KEY)); return Array.isArray(a) ? a : []; }
    catch (e) { return []; }
  },
  simpan(a) {
    try { localStorage.setItem(this.KEY, JSON.stringify(a)); } catch (e) {}
  },
  catat(e) {
    if (!AkunApp.sesi()) return;
    const a = this.ambil();
    a.push(e);
    this.simpan(a.slice(-this.MAKS));
  },
  reset() {
    try { localStorage.removeItem(this.KEY); } catch (e) {}
  }
};

// Bank soal buatan pengajar (disimpan di localStorage browser)
const BankSoal = {
  KEY: 'utbk_bank_custom',
  ambil() {
    if (modeAdmin) return SOAL;
    try { return JSON.parse(localStorage.getItem(this.KEY)) || []; }
    catch (e) { return []; }
  },
  // Mengembalikan false jika penyimpanan browser penuh
  simpan(list) {
    if (modeAdmin) { SOAL = list; DefaultSoal.kirim(); return true; }
    try { localStorage.setItem(this.KEY, JSON.stringify(list)); return true; }
    catch (e) { return false; }
  }
};

// Folder untuk mengelompokkan soal di bank (disimpan di localStorage browser)
const BankFolder = {
  KEY: 'utbk_bank_folder',
  ambil() {
    if (modeAdmin) return []; // soal bawaan tidak memakai folder
    try { return JSON.parse(localStorage.getItem(this.KEY)) || []; }
    catch (e) { return []; }
  },
  simpan(list) {
    if (modeAdmin) return true;
    try { localStorage.setItem(this.KEY, JSON.stringify(list)); return true; }
    catch (e) { return false; }
  }
};

// Bank soal bawaan. Backslash LaTeX ditulis dobel (\\frac), indeks jawaban: A=0 ... E=4
const SOAL_BAWAAN = [
  { id: 1, mataPelajaran: "PK", topik: "Aljabar", tingkatKesulitan: "mudah",
    soal: "Jika $x + y = 10$ dan $xy = 21$, maka nilai $x^2 + y^2$ adalah ...",
    opsi: ["$42$", "$49$", "$58$", "$64$", "$79$"], jawaban: 2,
    pembahasan: "$x^2 + y^2 = (x+y)^2 - 2xy = 100 - 42 = 58$." },
  { id: 2, mataPelajaran: "PK", topik: "Persen", tingkatKesulitan: "mudah",
    soal: "Jika $\\frac{3}{5}$ dari suatu bilangan adalah $24$, maka 25% dari bilangan tersebut adalah ...",
    opsi: ["$6$", "$8$", "$10$", "$12$", "$15$"], jawaban: 2,
    pembahasan: "Bilangan $= 24 \\times \\frac{5}{3} = 40$, sehingga $25\\% \\times 40 = 10$." },
  { id: 3, mataPelajaran: "PK", topik: "Deret", tingkatKesulitan: "sulit",
    soal: "Nilai dari $\\frac{1}{1\\cdot 2}+\\frac{1}{2\\cdot 3}+\\dots+\\frac{1}{9\\cdot 10}$ adalah ...",
    opsi: ["$\\frac{8}{9}$", "$\\frac{9}{10}$", "$\\frac{10}{11}$", "$\\frac{11}{12}$", "$1$"], jawaban: 1,
    pembahasan: "Pecah tiap suku jadi selisih, lalu saling habis (teleskopik): $$\\sum_{k=1}^{9}\\left(\\frac{1}{k}-\\frac{1}{k+1}\\right)=1-\\frac{1}{10}=\\frac{9}{10}$$" },
  { id: 4, mataPelajaran: "PK", topik: "Geometri", tingkatKesulitan: "sedang",
    soal: "Sebuah persegi panjang memiliki luas $48$ dan keliling $28$. Panjang diagonalnya adalah ...",
    opsi: ["$8$", "$9$", "$10$", "$12$", "$14$"], jawaban: 2,
    pembahasan: "$p + l = 14$ dan $pl = 48$, jadi $p^2 + l^2 = 14^2 - 2\\cdot 48 = 100$. Diagonal $= \\sqrt{100} = 10$." },
  { id: 5, mataPelajaran: "PK", topik: "Peluang", tingkatKesulitan: "sedang",
    soal: "Dua dadu dilempar bersamaan. Peluang munculnya jumlah mata dadu $8$ adalah ...",
    opsi: ["$\\frac{1}{9}$", "$\\frac{5}{36}$", "$\\frac{1}{6}$", "$\\frac{7}{36}$", "$\\frac{1}{4}$"], jawaban: 1,
    pembahasan: "Pasangan berjumlah 8: $(2,6),(3,5),(4,4),(5,3),(6,2)$, yaitu 5 dari $36$ kemungkinan, jadi peluangnya $\\frac{5}{36}$." },
  { id: 6, mataPelajaran: "PM", topik: "Barisan dan Deret", tingkatKesulitan: "sedang",
    soal: "Pada barisan aritmetika, $U_3 = 11$ dan $U_7 = 27$. Nilai $U_{10}$ adalah ...",
    opsi: ["$31$", "$35$", "$37$", "$39$", "$43$"], jawaban: 3,
    pembahasan: "Beda $b = \\frac{27-11}{7-3} = 4$, lalu $a = 11 - 2\\cdot 4 = 3$. Jadi $U_{10} = 3 + 9\\cdot 4 = 39$." },
  { id: 7, mataPelajaran: "PM", topik: "Fungsi", tingkatKesulitan: "mudah",
    soal: "Jika $f(x) = 2x + 3$, maka $f^{-1}(7)$ adalah ...",
    opsi: ["$1$", "$2$", "$3$", "$4$", "$5$"], jawaban: 1,
    pembahasan: "$f^{-1}(7) = a$ berarti $f(a) = 7$, yaitu $2a + 3 = 7$, sehingga $a = 2$." },
  { id: 8, mataPelajaran: "PM", topik: "Persamaan Kuadrat", tingkatKesulitan: "sedang",
    soal: "Akar-akar persamaan $x^2 - 5x + 6 = 0$ adalah $\\alpha$ dan $\\beta$. Nilai $\\alpha^2 + \\beta^2$ adalah ...",
    opsi: ["$11$", "$12$", "$13$", "$14$", "$15$"], jawaban: 2,
    pembahasan: "$\\alpha + \\beta = 5$ dan $\\alpha\\beta = 6$, maka $\\alpha^2 + \\beta^2 = 25 - 12 = 13$." },
  { id: 9, mataPelajaran: "PM", topik: "Logaritma", tingkatKesulitan: "sulit",
    soal: "Jika $\\log_2 3 = a$, maka $\\log_6 24$ adalah ...",
    opsi: ["$\\frac{a+3}{a+1}$", "$\\frac{a+2}{a+1}$", "$\\frac{3a+1}{a+1}$", "$\\frac{a+3}{a}$", "$\\frac{2a+3}{a+1}$"], jawaban: 0,
    pembahasan: "$\\log_6 24 = \\frac{\\log_2 24}{\\log_2 6}$. Karena $24 = 8\\cdot 3$ dan $6 = 2\\cdot 3$, hasilnya $\\frac{3 + a}{1 + a}$." },
  { id: 10, mataPelajaran: "PM", topik: "Trigonometri", tingkatKesulitan: "mudah",
    soal: "Nilai dari $\\sin 30^\\circ + \\cos 60^\\circ + \\tan 45^\\circ$ adalah ...",
    opsi: ["$1$", "$\\frac{3}{2}$", "$2$", "$\\frac{5}{2}$", "$3$"], jawaban: 2,
    pembahasan: "$\\frac{1}{2} + \\frac{1}{2} + 1 = 2$." },
  { id: 11, mataPelajaran: "PK", topik: "Perbandingan", tingkatKesulitan: "mudah",
    soal: "Perbandingan uang Andi dan Budi adalah $3 : 5$. Jika jumlah uang keduanya Rp240.000, selisih uang mereka adalah ...",
    opsi: ["Rp30.000", "Rp45.000", "Rp60.000", "Rp75.000", "Rp90.000"], jawaban: 2,
    pembahasan: "Total bagian $= 3 + 5 = 8$, sehingga satu bagian $= \\frac{240.000}{8} = 30.000$. Uang Andi $= 3 \\times 30.000 = 90.000$ dan uang Budi $= 5 \\times 30.000 = 150.000$. Selisihnya $150.000 - 90.000 = 60.000$." },
  { id: 12, mataPelajaran: "PK", topik: "Statistika", tingkatKesulitan: "mudah",
    soal: "Rata-rata lima bilangan adalah $12$. Jika satu bilangan dikeluarkan, rata-rata empat bilangan sisanya menjadi $10$. Bilangan yang dikeluarkan adalah ...",
    opsi: ["$16$", "$18$", "$20$", "$22$", "$24$"], jawaban: 2,
    pembahasan: "Jumlah lima bilangan $= 5 \\times 12 = 60$. Jumlah empat bilangan sisa $= 4 \\times 10 = 40$. Bilangan yang dikeluarkan $= 60 - 40 = 20$." },
  { id: 13, mataPelajaran: "PM", topik: "Bangun Ruang", tingkatKesulitan: "mudah",
    soal: "Volume kubus dengan panjang rusuk $6$ cm adalah ...",
    opsi: ["$36 \\text{ cm}^3$", "$108 \\text{ cm}^3$", "$180 \\text{ cm}^3$", "$216 \\text{ cm}^3$", "$432 \\text{ cm}^3$"], jawaban: 3,
    pembahasan: "$V = s^3 = 6^3 = 216 \\text{ cm}^3$." },
  { id: 14, mataPelajaran: "PM", topik: "Bangun Ruang", tingkatKesulitan: "sedang",
    soal: "Sebuah tabung memiliki jari-jari $7$ cm dan tinggi $10$ cm. Jika $\\pi = \\frac{22}{7}$, volume tabung tersebut adalah ...",
    opsi: ["$770 \\text{ cm}^3$", "$1.100 \\text{ cm}^3$", "$1.540 \\text{ cm}^3$", "$2.200 \\text{ cm}^3$", "$3.080 \\text{ cm}^3$"], jawaban: 2,
    pembahasan: "$V = \\pi r^2 t = \\frac{22}{7} \\times 7^2 \\times 10 = 22 \\times 7 \\times 10 = 1.540 \\text{ cm}^3$." },
  { id: 15, mataPelajaran: "PM", topik: "Turunan", tingkatKesulitan: "mudah",
    soal: "Jika $f(x) = x^3 - 3x^2 + 2$, maka nilai $f'(3)$ adalah ...",
    opsi: ["$0$", "$3$", "$6$", "$9$", "$12$"], jawaban: 3,
    pembahasan: "$f'(x) = 3x^2 - 6x$, sehingga $f'(3) = 27 - 18 = 9$." },
  { id: 16, mataPelajaran: "PM", topik: "Turunan", tingkatKesulitan: "sulit",
    soal: "Nilai maksimum fungsi $f(x) = x^3 - 3x$ pada interval $-2 \\le x \\le 2$ adalah ...",
    opsi: ["$-2$", "$0$", "$2$", "$4$", "$8$"], jawaban: 2,
    pembahasan: "$f'(x) = 3x^2 - 3 = 0$ memberi $x = \\pm 1$. Nilai di titik kritis dan ujung interval: $f(-2) = -2$, $f(-1) = 2$, $f(1) = -2$, $f(2) = 2$. Jadi nilai maksimumnya $2$." },
  { id: 17, mataPelajaran: "PM", topik: "Integral", tingkatKesulitan: "mudah",
    soal: "Nilai dari $\\int_0^2 (3x^2 + 1)\\, dx$ adalah ...",
    opsi: ["$6$", "$8$", "$10$", "$12$", "$14$"], jawaban: 2,
    pembahasan: "$\\int_0^2 (3x^2 + 1)\\, dx = \\left[x^3 + x\\right]_0^2 = (8 + 2) - 0 = 10$." },
  { id: 18, mataPelajaran: "PM", topik: "Limit", tingkatKesulitan: "mudah",
    soal: "Nilai dari $\\lim_{x \\to 2} \\frac{x^2 - 4}{x - 2}$ adalah ...",
    opsi: ["$0$", "$2$", "$4$", "$\\infty$", "$\\frac{1}{4}$"], jawaban: 2,
    pembahasan: "Untuk $x \\neq 2$, $\\frac{x^2 - 4}{x - 2} = \\frac{(x-2)(x+2)}{x-2} = x + 2$. Jadi limitnya $2 + 2 = 4$." },
  { id: 19, mataPelajaran: "PK", topik: "Peluang", tingkatKesulitan: "mudah",
    soal: "Dua koin dilempar bersamaan satu kali. Peluang muncul paling sedikit satu gambar (G) adalah ...",
    opsi: ["$\\frac{1}{4}$", "$\\frac{1}{2}$", "$\\frac{3}{4}$", "$1$", "$\\frac{1}{8}$"], jawaban: 2,
    pembahasan: "Ruang sampel: AA, AG, GA, GG (4 kejadian). Yang memuat paling sedikit satu gambar: AG, GA, GG (3 kejadian). Peluangnya $\\frac{3}{4}$." },
  { id: 20, mataPelajaran: "PK", topik: "Persen", tingkatKesulitan: "sedang",
    soal: "Harga sebuah barang naik $20\\%$, kemudian turun $20\\%$ dari harga barunya. Perubahan harga terhadap harga awal adalah ...",
    opsi: ["Tetap sama", "Turun 4%", "Naik 4%", "Turun 20%", "Naik 2%"], jawaban: 1,
    pembahasan: "Misalkan harga awal $100$. Setelah naik $20\\%$ menjadi $120$. Setelah turun $20\\%$ dari $120$ menjadi $120 \\times 0.8 = 96$. Jadi harga turun $100 - 96 = 4$, yaitu turun $4\\%$." },
  { id: 21, mataPelajaran: "PK", topik: "Barisan dan Deret", tingkatKesulitan: "mudah",
    soal: "Jumlah semua bilangan asli dari $1$ sampai $50$ adalah ...",
    opsi: ["$1.225$", "$1.250$", "$1.275$", "$1.300$", "$1.325$"], jawaban: 2,
    pembahasan: "$1 + 2 + \\dots + 50 = \\frac{50 \\times 51}{2} = 1.275$." },
  { id: 22, mataPelajaran: "PK", topik: "Aljabar", tingkatKesulitan: "mudah",
    soal: "Nilai $x$ yang memenuhi $2x - 5 = 3x + 1$ adalah ...",
    opsi: ["$-6$", "$-3$", "$3$", "$6$", "$9$"], jawaban: 0,
    pembahasan: "$2x - 3x = 1 + 5$, sehingga $-x = 6$ dan $x = -6$." },
  { id: 23, mataPelajaran: "PK", topik: "Aljabar", tingkatKesulitan: "sulit",
    soal: "Jika $x + \\frac{1}{x} = 3$, maka nilai $x^2 + \\frac{1}{x^2}$ adalah ...",
    opsi: ["$3$", "$5$", "$7$", "$9$", "$11$"], jawaban: 2,
    pembahasan: "$\\left(x + \\frac{1}{x}\\right)^2 = x^2 + 2 + \\frac{1}{x^2} = 9$, sehingga $x^2 + \\frac{1}{x^2} = 9 - 2 = 7$." },
  { id: 24, mataPelajaran: "PM", topik: "Persamaan Kuadrat", tingkatKesulitan: "mudah",
    soal: "Nilai minimum fungsi $f(x) = x^2 - 4x + 7$ adalah ...",
    opsi: ["$1$", "$2$", "$3$", "$4$", "$7$"], jawaban: 2,
    pembahasan: "Nilai minimum terjadi di $x = \\frac{-b}{2a} = 2$. Maka $f(2) = 4 - 8 + 7 = 3$." },
  { id: 25, mataPelajaran: "PM", topik: "Trigonometri", tingkatKesulitan: "mudah",
    soal: "Nilai dari $\\cos 60^\\circ + \\sin 90^\\circ$ adalah ...",
    opsi: ["$\\frac{1}{2}$", "$1$", "$\\frac{3}{2}$", "$2$", "$\\frac{5}{2}$"], jawaban: 2,
    pembahasan: "$\\cos 60^\\circ = \\frac{1}{2}$ dan $\\sin 90^\\circ = 1$, sehingga hasilnya $\\frac{1}{2} + 1 = \\frac{3}{2}$." },
  { id: 26, mataPelajaran: "PM", topik: "Logaritma", tingkatKesulitan: "mudah",
    soal: "Nilai dari $\\log_3 81$ adalah ...",
    opsi: ["$2$", "$3$", "$4$", "$5$", "$9$"], jawaban: 2,
    pembahasan: "$81 = 3^4$, sehingga $\\log_3 81 = 4$." },
  { id: 27, mataPelajaran: "PM", topik: "Geometri", tingkatKesulitan: "mudah",
    soal: "Luas lingkaran dengan jari-jari $10$ cm, jika $\\pi = 3.14$, adalah ...",
    opsi: ["$62.8 \\text{ cm}^2$", "$157 \\text{ cm}^2$", "$314 \\text{ cm}^2$", "$628 \\text{ cm}^2$", "$100 \\text{ cm}^2$"], jawaban: 2,
    pembahasan: "$L = \\pi r^2 = 3.14 \\times 10^2 = 314 \\text{ cm}^2$." },
  { id: 28, mataPelajaran: "PK", topik: "Geometri", tingkatKesulitan: "mudah",
    soal: "Sebuah segitiga siku-siku memiliki sisi siku-siku $6$ cm dan $8$ cm. Panjang sisi miringnya adalah ...",
    opsi: ["$7$ cm", "$9$ cm", "$10$ cm", "$12$ cm", "$14$ cm"], jawaban: 2,
    pembahasan: "$c = \\sqrt{6^2 + 8^2} = \\sqrt{100} = 10$ cm." },
  { id: 29, mataPelajaran: "PK", topik: "Peluang", tingkatKesulitan: "sedang",
    soal: "Dua dadu dilempar bersamaan. Peluang munculnya jumlah mata dadu paling sedikit $10$ adalah ...",
    opsi: ["$\\frac{1}{12}$", "$\\frac{1}{9}$", "$\\frac{1}{6}$", "$\\frac{1}{4}$", "$\\frac{5}{36}$"], jawaban: 2,
    pembahasan: "Pasangan dengan jumlah $\\ge 10$: $(4,6), (5,5), (5,6), (6,4), (6,5), (6,6)$, ada $6$ dari $36$ kemungkinan. Peluangnya $\\frac{6}{36} = \\frac{1}{6}$." },
  { id: 30, mataPelajaran: "PK", topik: "Statistika", tingkatKesulitan: "sedang",
    soal: "Median dari data $3, 9, 4, 7, 1, 8$ adalah ...",
    opsi: ["$4$", "$5$", "$5.5$", "$6$", "$7$"], jawaban: 2,
    pembahasan: "Urutan data: $1, 3, 4, 7, 8, 9$. Dua data tengah adalah $4$ dan $7$, sehingga median $= \\frac{4 + 7}{2} = 5.5$." },
  { id: 31, mataPelajaran: "PM", topik: "Himpunan", tingkatKesulitan: "mudah",
    soal: "<p>Diketahui himpunan $K$, $L$, dan $M$ sebagai berikut.</p><p>$K = \\{x \\mid 2 \\le x < 10,\\ x \\text{ bilangan genap}\\}$</p><p>$L = \\{x \\mid x < 5,\\ x \\text{ bilangan asli}\\}$</p><p>$M = \\{x \\mid x \\text{ faktor dari } 12\\}$</p><p>Anggota himpunan $(K \\cap M) \\cup L$ adalah ....</p>",
    opsi: ["$\\{1,2,3,4\\}$", "$\\{2,4,6,8\\}$", "$\\{1,2,3,4,6\\}$", "$\\{1,2,3,4,6,12\\}$", "$\\{1,2,3,4,6,8\\}$"], jawaban: 2,
    pembahasan: "<p>$K=\\{2,4,6,8\\}$, $L=\\{1,2,3,4\\}$, dan $M=\\{1,2,3,4,6,12\\}$.</p><p>Irisan $K \\cap M=\\{2,4,6\\}$, sehingga $(K \\cap M) \\cup L=\\{1,2,3,4,6\\}$.</p>" },
  { id: 32, mataPelajaran: "PK", topik: "Aljabar", tingkatKesulitan: "sedang",
    soal: "<p>Suatu operasi bilangan didefinisikan sebagai $x \\odot y = \\frac{x^2 - y^2 + xy}{2}$ untuk setiap bilangan real positif $x$ dan $y$, serta $x > y$.</p><p>Jika $x \\odot 2 = 10$, tentukan Benar atau Salah untuk setiap pernyataan berikut terkait dengan informasi yang diberikan!</p><ul><li>$x$ adalah bilangan prima.</li><li>$x$ merupakan faktor dari 15.</li><li>Nilai $x \\odot 2$ lebih dari 4.</li></ul>",
    opsi: ["Benar, Benar, Salah", "Salah, Salah, Benar", "Benar, Salah, Benar", "Salah, Benar, Benar", "Semua benar"], jawaban: 1,
    pembahasan: "<p>$\\frac{x^2 - 4 + 2x}{2} = 10 \\Rightarrow x^2 + 2x - 24 = 0 \\Rightarrow (x+6)(x-4) = 0$.</p><p>Karena $x$ positif, $x = 4$ (memenuhi $x > 2$).</p><p>Pernyataan 1: 4 bukan bilangan prima (Salah).</p><p>Pernyataan 2: 4 bukan faktor dari 15 (Salah).</p><p>Pernyataan 3: $x \\odot 2 = 10 > 4$ (Benar).</p>" },
  { id: 33, mataPelajaran: "PM", topik: "Eksponen", tingkatKesulitan: "sedang",
    soal: "<p>Jika nilai $b = 27$, maka bentuk sederhana dari $\\frac{\\left(a^3 \\times b^{5/3}\\right)^6}{81 \\times a^5}$ adalah ....</p>",
    opsi: ["$\\frac{a^{23}}{3^{12}}$", "$\\frac{3^{26}}{a^{13}}$", "$3^{4}a^{13}$", "$3^{13}a^{26}$", "$3^{26}a^{13}$"], jawaban: 4,
    pembahasan: "<p>$b^{5/3} = 27^{5/3} = 3^5$.</p><p>Pembilang: $(a^3 \\cdot 3^5)^6 = a^{18} \\cdot 3^{30}$.</p><p>Penyebut: $81a^5 = 3^4 a^5$.</p><p>Hasilnya $3^{30-4}\\, a^{18-5} = 3^{26}a^{13}$.</p>" },
  { id: 34, mataPelajaran: "PM", topik: "Program Linear", tingkatKesulitan: "sedang",
    soal: "<p>Bu Ratih ingin memberikan hadiah untuk murid-muridnya di sekolah. Ia akan membeli donat dan es cokelat di Toko ER. Toko tersebut menyediakan dua menu paket sebagai berikut.</p><table><thead><tr><th>Paket A</th><th>Paket B</th></tr></thead><tbody><tr><td>3 donat dan 4 es cokelat</td><td>3 donat dan 2 es cokelat</td></tr></tbody></table><p>Agar semua muridnya mendapat bagian, Bu Ratih harus membeli minimal 30 donat dan 20 es cokelat. Jika banyak Paket A yang dipesan dinyatakan dengan $a$ dan banyak Paket B yang dipesan dinyatakan dengan $b$, maka model matematika yang menggambarkan ilustrasi tersebut adalah ....</p>",
    opsi: ["$a + b \\ge 10;\\ a + 2b \\ge 10;\\ a, b \\ge 0$", "$a + b \\ge 10;\\ 2a + b \\ge 10;\\ a, b \\ge 0$", "$a - b \\ge 10;\\ 2a + b \\le 10;\\ a, b \\ge 0$", "$a + b \\le 0;\\ 2a + b \\ge 10;\\ a, b \\ge 0$", "$a + b \\le 0;\\ 2a + b \\ge 10;\\ a, b \\ge 0$"], jawaban: 1,
    pembahasan: "<p>Donat: $3a + 3b \\ge 30 \\Rightarrow a + b \\ge 10$.</p><p>Es cokelat: $4a + 2b \\ge 20 \\Rightarrow 2a + b \\ge 10$.</p><p>Banyak paket tidak mungkin negatif, sehingga $a, b \\ge 0$.</p>" },
  { id: 35, mataPelajaran: "PK", topik: "Sistem Persamaan Linear", tingkatKesulitan: "sedang",
    soal: "<p>Sebuah toko kue menawarkan paket hampers kue kering lebaran. Setiap paket terdiri dari beberapa jenis kue kering, yaitu nastar, kastengel, dan palm cheese, dengan komposisi dan harga sebagai berikut.</p><table><thead><tr><th>Paket</th><th>Harga</th><th>Isi</th></tr></thead><tbody><tr><td>Paket Raya</td><td>Rp184.000,00</td><td>1 nastar, 1 kastengel, dan 2 palm cheese</td></tr><tr><td>Paket Fitri</td><td>Rp136.000,00</td><td>1 nastar, 1 kastengel, dan 1 palm cheese</td></tr><tr><td>Paket Ketupat</td><td>Rp128.000,00</td><td>2 nastar dan 1 kastengel</td></tr></tbody></table><p>Jika ibu ingin membeli 1 Paket Ketupat dan ingin menambah 1 kastengel dan 1 palm cheese dengan harga satuan, maka harga yang harus dibayar ibu adalah ....</p>",
    opsi: ["Rp128.000,00", "Rp224.000,00", "Rp184.000,00", "Rp264.000,00", "Rp216.000,00"], jawaban: 1,
    pembahasan: "<p>Misalkan harga nastar $n$, kastengel $k$, palm cheese $p$.</p><p>Paket Raya dikurangi Paket Fitri: $p = 48.000$.</p><p>Dari Paket Fitri, $n + k = 88.000$.</p><p>Dari Paket Ketupat, $2n + k = 128.000$, sehingga $n = 40.000$ dan $k = 48.000$.</p><p>Harga yang dibayar: $128.000 + 48.000 + 48.000 = 224.000$.</p>" },
  { id: 36, mataPelajaran: "PK", topik: "Fungsi", tingkatKesulitan: "mudah",
    soal: "<p>Hubungan antara jarak tempuh dan jumlah bahan bakar yang dibutuhkan sebuah mobil dinyatakan secara linear sebagai berikut.</p><p>$y = 0{,}08x + 2$</p><p>Dengan $x$ menyatakan jarak tempuh (dalam km) dan $y$ menyatakan jumlah bahan bakar (dalam liter). Jika jumlah bahan bakar yang digunakan adalah 10 liter, maka jarak tempuh mobil tersebut adalah ... km</p>",
    opsi: ["90", "95", "100", "110", "120"], jawaban: 2,
    pembahasan: "$10 = 0{,}08x + 2 \\Rightarrow 0{,}08x = 8 \\Rightarrow x = 100$." },
  { id: 37, mataPelajaran: "PK", topik: "Fungsi", tingkatKesulitan: "mudah",
    soal: "<p>Tarif parkir di sebuah gedung dinyatakan sebagai fungsi:</p><p>$P(t) = 3.000 + 2.000t$</p><p>dengan $t$ lama parkir (dalam jam) dan $P(t)$ dalam rupiah.</p><p>Pilihlah semua pernyataan yang benar terkait dengan informasi di atas! Jawaban benar lebih dari satu.</p>",
    opsi: ["Fungsi tersebut merupakan fungsi linear.", "Biaya awal parkir sebesar Rp2.000,00.", "Setiap tambahan 1 jam parkir, menambah biaya Rp2.000,00.", "Jika parkir selama 3 jam, maka biaya parkirnya Rp6.000,00.", "Grafik fungsi tersebut membentuk sebuah kurva."], jawaban: [0, 2],
    pembahasan: "<p>A benar: bentuknya $at + b$, yaitu fungsi linear.</p><p>B salah: biaya awal ($t = 0$) adalah Rp3.000,00.</p><p>C benar: koefisien $t$ adalah 2.000.</p><p>D salah: $P(3) = 3.000 + 6.000 = 9.000$.</p><p>E salah: grafik fungsi linear berupa garis lurus.</p>" },
  { id: 38, mataPelajaran: "PM", topik: "Persamaan Kuadrat", tingkatKesulitan: "sulit",
    soal: "<p>Diberikan fungsi parabola $f(x) = x^2 - 6x + c$ menyinggung garis $y = -2x + 3$. Tentukan Tepat atau Tidak Tepat untuk setiap pernyataan berikut terkait dengan fungsi kuadrat dan garis tersebut!</p><ul><li>Nilai $c$ sama dengan 4.</li><li>Parabola menyinggung garis di titik $(2, -1)$.</li><li>Jika parabola memotong sumbu X di titik $(a, 0)$ dan $(b, 0)$, maka nilai $a + b$ sama dengan 7.</li></ul>",
    opsi: ["Tepat, Tepat, Tidak Tepat", "Tidak Tepat, Tidak Tepat, Tepat", "Tidak Tepat, Tepat, Tidak Tepat", "Tepat, Tidak Tepat, Tepat", "Semua tepat"], jawaban: 2,
    pembahasan: "<p>Samakan: $x^2 - 6x + c = -2x + 3 \\Rightarrow x^2 - 4x + (c - 3) = 0$.</p><p>Menyinggung berarti $D = 0$: $16 - 4(c - 3) = 0 \\Rightarrow c = 7$ (pernyataan 1 tidak tepat).</p><p>Titik singgung di $x = 2$, $y = -2(2) + 3 = -1$, yaitu $(2, -1)$ (pernyataan 2 tepat).</p><p>Untuk $x^2 - 6x + 7 = 0$, $a + b = 6$, bukan 7 (pernyataan 3 tidak tepat).</p>" },
  { id: 39, mataPelajaran: "PM", topik: "Fungsi", tingkatKesulitan: "sedang",
    soal: "<p>Diketahui fungsi $f(x) = x - 2$ dan $g(x) = x^2 - 3x + 6$.</p><p>Jika $(g \\circ f)(x) = 10$, maka pilihlah semua nilai $x$ yang memenuhi! Jawaban benar lebih dari satu.</p>",
    opsi: ["1", "2", "3", "6", "7"], jawaban: [0, 3],
    pembahasan: "<p>$(g \\circ f)(x) = (x-2)^2 - 3(x-2) + 6 = x^2 - 7x + 16$.</p><p>Dari $x^2 - 7x + 16 = 10$ diperoleh $x^2 - 7x + 6 = 0$, yaitu $(x-1)(x-6) = 0$, jadi $x = 1$ atau $x = 6$.</p>" },
  { id: 40, mataPelajaran: "PK", topik: "Fungsi", tingkatKesulitan: "sedang",
    soal: "<p>Diberikan fungsi $f(x) = ax + b$ dengan $a \\neq 0$. Berapakah nilai $f^{-1}(2)$?</p><p>Putuskan apakah dengan tambahan informasi pernyataan (1) dan pernyataan (2) berikut cukup untuk menjawab pertanyaan tersebut!</p><p>(1) Grafik fungsi $f(x)$ memotong garis $x = 2$ di titik $(2, 8)$.</p><p>(2) Nilai dari $f^{-1}(0)$ sama dengan $-1$.</p>",
    opsi: ["Pernyataan (1) SAJA cukup untuk menjawab pertanyaan, tetapi pernyataan (2) SAJA tidak cukup.", "Pernyataan (2) SAJA cukup untuk menjawab pertanyaan, tetapi pernyataan (1) SAJA tidak cukup.", "DUA pernyataan BERSAMA-SAMA cukup untuk menjawab pertanyaan, tetapi SATU pernyataan SAJA tidak cukup.", "Pernyataan (1) SAJA cukup untuk menjawab pertanyaan dan pernyataan (2) SAJA cukup.", "Pernyataan (1) dan pernyataan (2) tidak cukup untuk menjawab pertanyaan."], jawaban: 2,
    pembahasan: "<p>(1) memberi $2a + b = 8$, satu persamaan untuk dua variabel, belum cukup.</p><p>(2) memberi $f(-1) = 0$, yaitu $-a + b = 0$, belum cukup.</p><p>Bersama-sama: $a = b = \\frac{8}{3}$.</p><p>Maka $f^{-1}(2)$ memenuhi $\\frac{8}{3}x + \\frac{8}{3} = 2$, yaitu $x = -\\frac{1}{4}$.</p><p>Jadi kedua pernyataan bersama-sama cukup.</p>" },
  { id: 41, mataPelajaran: "PK", topik: "Barisan dan Deret", tingkatKesulitan: "mudah",
    soal: "<p>Pada bulan Januari, seorang penjual sayuran menjual wortel sebanyak 80 kg, pada bulan Februari sebanyak 95 kg, pada bulan Maret sebanyak 110 kg, dan selalu menunjukkan pertambahan dengan pola yang sama untuk satu tahun. Banyaknya wortel yang terjual pada bulan kedelapan adalah ....</p>",
    opsi: ["185 kg", "155 kg", "170 kg", "140 kg", "125 kg"], jawaban: 0,
    pembahasan: "<p>Barisan aritmetika dengan $a = 80$ dan beda $b = 15$.</p><p>$U_8 = 80 + 7 \\times 15 = 185$ kg.</p>" },
  { id: 42, mataPelajaran: "PM", topik: "Barisan dan Deret", tingkatKesulitan: "sedang",
    soal: "<p>Seorang mahasiswa akan mengamati suatu jenis virus. Pada pukul 10.00 mulai diamati terdapat 8 virus. Setiap 3 jam virus akan membelah diri menjadi dua. Diketahui bahwa:</p><ul><li>Jumlah virus dianggap stabil jika jumlahnya lebih dari 64.</li><li>Jumlahnya dianggap terlalu padat jika sama dengan atau melebihi 1.024, sehingga perlu dimusnahkan sebagian.</li></ul><p>Pada pukul berapa jumlah virus berada dalam kondisi yang stabil tetapi belum perlu dimusnahkan sebagian? Pilihlah semua jawaban benar! Jawaban benar lebih dari satu.</p>",
    opsi: ["19.00", "22.00", "01.00", "04.00", "07.00"], jawaban: [1, 2, 3],
    pembahasan: "<p>Setelah $t$ jam (kelipatan 3), jumlah virus $= 8 \\cdot 2^{t/3}$.</p><p>Stabil: $8 \\cdot 2^{t/3} > 64 \\Rightarrow t > 9$.</p><p>Belum padat: $8 \\cdot 2^{t/3} < 1.024 \\Rightarrow t < 21$.</p><p>Jadi $t = 12, 15, 18$ jam, yaitu pukul 22.00, 01.00, dan 04.00.</p><p>Pukul 19.00 ($t = 9$) jumlahnya tepat 64 sehingga belum stabil, dan pukul 07.00 ($t = 21$) jumlahnya 1.024 sehingga sudah terlalu padat.</p>" },
  { id: 43, mataPelajaran: "PM", topik: "Trigonometri", tingkatKesulitan: "sedang",
    soal: "<p>Diberikan segitiga siku-siku sebagai berikut.</p><img src=\"data:image/jpeg;base64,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\" alt=\"Gambar soal\" style=\"display:block;margin:14px auto;width:70%\"><p>Jika $\\tan \\beta = \\sqrt{3}$, maka tentukan Benar atau Salah untuk setiap pernyataan berikut!</p><ul><li>$\\sin \\beta = \\frac{1}{2}\\sqrt{3}$</li><li>$\\tan \\alpha = \\frac{1}{2}\\sqrt{3}$</li><li>$\\cos \\alpha = \\frac{1}{3}\\sqrt{3}$</li></ul>",
    opsi: ["Salah, Benar, Benar", "Salah, Benar, Salah", "Salah, Salah, Benar", "Benar, Salah, Salah", "Semua salah"], jawaban: 3,
    pembahasan: "<p>$\\tan \\beta = \\sqrt{3}$ berarti $\\beta = 60^\\circ$, sehingga $\\sin \\beta = \\frac{1}{2}\\sqrt{3}$ (Benar).</p><p>Dengan $AB = 1$ dan $BC = 2$: $AD = \\sqrt{3}$, $AC = 3$, $DC = \\sqrt{9 + 3} = 2\\sqrt{3}$.</p><p>Maka $\\tan \\alpha = \\frac{AD}{AC} = \\frac{1}{3}\\sqrt{3}$ dan $\\cos \\alpha = \\frac{AC}{DC} = \\frac{1}{2}\\sqrt{3}$, sehingga pernyataan 2 dan 3 Salah.</p>" },
  { id: 44, mataPelajaran: "PK", topik: "Geometri", tingkatKesulitan: "sedang",
    soal: "<p>Diberikan sebuah segitiga sama kaki sebagai berikut.</p><img src=\"data:image/jpeg;base64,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\" alt=\"Gambar soal\" style=\"display:block;margin:14px auto;width:70%\"><p>Apakah luas segitiga tersebut lebih dari 12?</p><p>Putuskan apakah dengan tambahan informasi pernyataan (1) dan pernyataan (2) berikut cukup untuk menjawab pertanyaan tersebut!</p><p>(1) Keliling segitiga adalah 18 dan tinggi sama dengan 3.</p><p>(2) Jika setengah alas segitiga sama dengan 4, maka jumlah alas dan tingginya sama dengan 11.</p>",
    opsi: ["Pernyataan (1) SAJA cukup untuk menjawab pertanyaan, tetapi pernyataan (2) SAJA tidak cukup.", "Pernyataan (2) SAJA cukup untuk menjawab pertanyaan, tetapi pernyataan (1) SAJA tidak cukup.", "DUA pernyataan BERSAMA-SAMA cukup untuk menjawab pertanyaan, tetapi SATU pernyataan SAJA tidak cukup.", "Pernyataan (1) SAJA cukup untuk menjawab pertanyaan dan pernyataan (2) SAJA cukup.", "Pernyataan (1) dan pernyataan (2) tidak cukup untuk menjawab pertanyaan."], jawaban: 3,
    pembahasan: "<p>(1) Sisi sama kaki $s$: $2s + a = 18$ dan $s^2 = 3^2 + \\left(\\frac{a}{2}\\right)^2$.</p><p>Dengan $s = \\frac{18 - a}{2}$ diperoleh $(18 - a)^2 = 36 + a^2$, jadi $a = 8$ dan luas $= \\frac{1}{2} \\cdot 8 \\cdot 3 = 12$, tidak lebih dari 12.</p><p>Cukup.</p><p>(2) Setengah alas 4 berarti $a = 8$, dan $a + t = 11$ berarti $t = 3$.</p><p>Luas $= 12$, tidak lebih dari 12.</p><p>Cukup.</p><p>Jadi masing-masing pernyataan saja sudah cukup.</p>" },
  { id: 45, mataPelajaran: "PM", topik: "Geometri", tingkatKesulitan: "sedang",
    soal: "<p>Perhatikan gambar berikut!</p><img src=\"data:image/jpeg;base64,/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAAUDBAQEAwUEBAQFBQUGBwwIBwcHBw8LCwkMEQ8SEhEPERETFhwXExQaFRERGCEYGh0dHx8fExciJCIeJBweHx7/2wBDAQUFBQcGBw4ICA4eFBEUHh4eHh4eHh4eHh4eHh4eHh4eHh4eHh4eHh4eHh4eHh4eHh4eHh4eHh4eHh4eHh4eHh7/wAARCAG9AeADASIAAhEBAxEB/8QAHQABAQADAQEBAQEAAAAAAAAAAAcBBggFBAMCCf/EAEEQAAEDAwICBwUGBAQGAwAAAAABAgMEBQYHEQghEjE3QVF0sRMXIleSFDJCYXGBIzhSYpGhwdEJFTN2s/AWJOH/xAAUAQEAAAAAAAAAAAAAAAAAAAAA/8QAFBEBAAAAAAAAAAAAAAAAAAAAAP/aAAwDAQACEQMRAD8A7LAAE14jWMk0/p2SMa9jrvRIrXJuip7ZD4tbbLabTiNNkdro6egvFDVU60s1OxI3OVz2tVi7feRUVeSm5ak4nHmeMusr7hPb19vHOyohaiuY5jukmyLy60PCtumsj7pS12UZVdck+xu6dNBVNjjiY9Op3RY1N1T8wN7oHvloYJJE2e6NrnJ+aom5+4REREROpAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAADxs3yOgxLFbhkVzSRaShiWWRI03cqfkeyTbie7CMs8ivqgH26Xat4TqLRNmx+6x/aNvjpJlRkrf27/2N8OALjone6XSXG9UNPaqqhr20qSV8EDlR/Jf+o3br270N/wBJeI7KMettJHqPbZLlZZFSOO9Ubd1iXwlb4/5gdgA8bEcpsGWWqO54/dKevpnpv0on7qn5Kncp7IAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAm3E92EZZ5FfVCkk24nuwfLPIr6oB/PDK1r9CcYY9qOa6i2VFTkqbqaDqvp5WYLdKrNcPtUV1sFTzv+OyM6TJmL1yxJ3OTwN/4YuwvFvJp6lJe1r2q1zUc1U2VFTdFA5Pt+l7qqhZqHw75XJa5n/HNZ6h6uic/vjVF+6v5KbZp9xELSXRuLatWabFr21eglS5q/Zpl8UXu3Poz7Er/AKWZLLqHpzTPqbVK7pXyxs6pGd8sXg5PA3X7Fp1rjhMdVVUVPcaaVuzt06M1O/vaq9bVQCg0NZS11Myqo6iKogkTdskbkc1U/VD9zlm44Bq1orVvuem9zfkuNtXpS2iqVVkY3wav+xStJ9esRzV6Wyuc+wX1vwy0Fd8C9Lv6KrtuBXAYa5rmo5qoqL1KhkAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAABNuJ7sHyzyK+qFJJtxPdg+WeRX1QDHDF2F4t5NPUpRNeGLsLxbyaepSgMOajmq1yIqLyVF7yCah4nftL8kl1F06pnVFukd0r3ZGLylb3yRp3OTr2L4Yc1rmq1yIqKmyoveBr+n+YWTN8dgvVkqWyxSJ/EjXk+J3e1ydyoapqxonheoMTp6ukW33VvOKvpfgkY7uVdus0/P8Pv8ApjkU2omnFO6pt73dO82NvVMzvkjT+pOvYrWn2Y2TOMcgvdkqUlhkT42LyfE7va5O5UA53jvmsmg9S2DIKWXNMPYuyVcG6zwN6kVU5l20z1Pw7UG3Nqseuscku3x00qoyaNfBWr/objPFFPE6KaNkkbk2c1yboqEM1M4dbRdLg7I8CuUuJ5Cxem2Sn39jI7wc1OoC7A5jsOtmbaZ3KPHdarDP9nRehFfKJnTicnUiu/8AUX8jofF8jsmT2uO5WG501fSyIio+F6O2/VOtF/UD1QAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAACbcT3YPlnkV9UKSTbie7B8s8ivqgGOGLsLxbyaepSia8MXYXi3k09SlAAABhyI5qtciKi8lRSB6hYhftL8jm1F04pnVNvkd071Y2dUrO+SNP6k69i+mHNa5qtciK1U2VF7wNe09zKyZxjkF7slSksUifHGvJ8Tu9rk7lNiIJqHh990xyKXUfTemdUULndK9WOPqnYvXJGnV0k6ysaeZnZM5xyC92OpSWKRP4ka8nxO72uTuVAPTv9ktN/tsluvNvp66llTZ8czEcinPGU6D5TgtykybRK/PopEVXy2epeqwy+LW/wCy7fqdLgCAaacRdFPcm4xqXa58SyBq9BVqG7U8q9W6O7vT8y90tRBVQMnppo5onpu17HI5qp+SoatqLpziOfW19HkdphqFVNmTo1ElYvijiC12Iau6G1DrhhFdLl2LtXd9tncqzRN/t/8AwDqcEp0j10w7PWtonTus97b8Mtvrv4ciO70TfkpVk59QAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAACbcT3YPlnkV9UKSTbie7B8s8ivqgGOGLsLxbyaepSia8MXYXi3k09SlAAAAAAGHNRzVa5EVFTZUXvILqDh1/00ySbUXTimdU0T3dO82Ri8pmfifGnV0kTnsXsw5qOarXIiovJUXvA1zTrM7JnWNw3uyVKSRvTaSNeT4n97XJ3KhshBdRcQv2mmRzaj6c0z6mkevTvNkj6p2fifGnV0kTmVbTrM7JnWNQXyx1KSwyJtJGvJ8T+9rk7lQDZAqIqbKm6AASnVnQrD873rmROs95bzir6P4HI7xVE6yXU2ZavaG1DaHObbNlmKRr0WXOjTpSxM7uki8/8Tqc/KrpqergdBUwsmiemzmvbuioBq+nOo2IagWxtdjN4gquW74VXoyxr4OavNDbSA6jcOtHLc3ZPppdJMVv7F9o1InKkEjvBUTqPFxbXrKcGu8WMa3WCe3yb9CO8U8fSglTq6S7f6AdMA+Cw3m1X62RXKzXCnr6OVvSZLBIjmqn7H3gAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAm3E92D5Z5FfVCkk24nuwfLPIr6oBjhi7C8W8mnqUomvDF2F4t5NPUpQAAAAAAAAGHIjmq1yIqL1opB9RMOv2muQz6j6bUzp6V6+0vNkZ92dn4nxp3OROexeQqI5FRURUXuUDW9Oc0smdY1T32x1KSwyInTjXk+J/e1ydaKhshBdRMNvumuST6kab0zp6V6+0vVkZ1Tt63PjT+rv2KrpzmtjzvGoL3Y6lJIpE2kidykhf3tc3rRUA2UAADycpxux5Pa5bZfbbT11LImzmSsRf8PA9YAcy37RXN9NLhLkGit8k+zb9OWyVcnSY/8AJqryNi0v4i7PdrkmM57QTYnkbHezdFVtVkUjv7XLyLwaVqbpfh+oVuWlyC2RySom0dSxOjLGviigbnFJHLG2SJ7Xscm6Oau6Kn6n9HK0tk1k0HkWosE8maYfGu7qRy71EDPBE6+SeBXNJNbML1EhSCirPsF1Ym01vrP4crXd6Ii9YFNAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAm3E92D5Z5FfVCkk24nuwfLPIr6oBjhi7C8W8mnqUomvDF2F4t5NPUpQAAAAAAAAAAAFRFTZU3Qg+o2HXzTjJJ9SdOaV00D16d6s8fVUM63PYn9ReDDkRU2VN0UDW9OM1sed41BfLHUJJFIm0kTuT4X97HN60VFNlIPqJhd+06yOfUfTanWeBy+0vFkZ1VDetz40/q7ypab5tY89xinvtjqEkikTaSJ3J8L+9j060VFA2YAAAAAciKmypuikh1a0FxPNpVutC1bHfmfFFX0nwr0vF23WV4Acs0moOq+idVHbdSbXNkeOIvRiu9G1ZHsZ3dLb/U6A0/zzFs7tEdzxq7U9bE5N3Ma5EkjXwc3rRT36+jpa+lkpaynjngkTovjkaitcn5oQHPOHZ1Hd35TpLeZMYvaL01p0eqU8y+ConUB0KDm3FeIG94heI8V1rsE9krUcjI7pHGrqaZO5yqnj4odD2i52+70EVfbKyCspZWo5ksL0e1yfqgH1gAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAABNuJ7sHyzyK+qFJJtxPdg+WeRX1QDHDF2F4t5NPUpRNeGLsLxbyaepSgAAAAAAAAAAAAAAqIqbKm6EH1Fwy+6dZLPqTpvTOmgkXp3myx/dqG/iexv9XeXgw5EcioqIqL1ooGtabZvYs9xmC+2KpSWJ6bSRryfC/vY5OtFRTZiEai4Xe9PMjn1I02p3SRvXp3iys+5Ut73sb3O7yoaa5xYs+xmC+WKpSSJ6bSxryfC/vY5O5UUDZwAAAAAAAeNl+LWHLbTJa8gtlPXUz0VOjIxFVv5ovcc83fR7UPSivkvujt5lrraiq+ayVcm6Kng3fkp0+AIfpTxD49kdwTHMrgkxjJI16ElLWp7Nr3f2uUt7HNexHscjmqm6Ki8lQ0LVPSXDdRKJY71bmsq2p/CrIPglYvj0k6yLSU2s+hD1fSPlzXDo13Vi7uqKdnqB1OCdaSax4ZqPSNS0XBkNxam01BOvRmY7vTZev9iigAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAACbcT3YPlnkV9UKSTbie7B8s8ivqgGOGLsLxbyaepSia8MXYXi3k09SlAAAAAAAAAAAAAAAAAYciOarXIiovWikJ1Fwq+ae5LPqRpvTuljevTvFnj+7UN73sb/VsXcw5EcitVN0XuA1nTTOLFn2MQ32xVKSRP+GWNeT4X97HJ3Khs5CdScMvun+Tzalab06yMkXp3mzx8m1Le97U/q2KfppnFiz7GIL7Y6hJI3ptLEvJ8L+9jk7lRQNnAAAAAAAAMPa17Va9qOaqbKipuimQBF9V+HzGcrrHX2wSPx3Imr0mVdIvQRzv7kTrNFt2qepmj1bFaNWrPNc7GjuhDfKZnSRG9SdJU/15nUR81zoKK5UUlFX00VTTyt6L45Go5qp+igeVhGYY5mdnZdsbutPcKZyJusT0VWL4OTrRf1PeOcs14eK2xXiTLNHL1Lj92RVe6h6e0Ey9e23Un6dQwfiIqrHeWYjrLZpcbu6L0WVjmL9nn7t9+pP16gOjQfPbq2kuNFFW0NTFU08rUdHJG5HNcniiofQAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAm3E92D5Z5FfVCkk24nuwfLPIr6oBjhi7C8W8mnqUomvDF2F4t5NPUpQAAAAAAAAAAAAAAAAAAAYciORUVEVF60ITqLhF80/yafUnTWBXtkX2l5szOTKpv4ntT+ou4ciKioqbooGsaaZxYs+xmG92OpR7HJ0Zol5PhkT7zHJ3KimzkI1Gwi9afZNPqTprTqrZF6d5s8fJlU3rc9rf6in6aZzY8+xqG9WSoR7XJ0ZoV5PhkT7zHJ3KigbQAAAAAAAAAABr2d4VjWbWd9ryS1QV1O5OXTanSYvi1etFNhAHL1bpdqfo7Vy3bSu8TXqxo5ZJrLUu3VE/t8f25m9aUcQeLZbVpY721+O5CxejJRVidDpO7+iq9ZZycas6NYXqLTK+6W9lPcWp/CroERsrF7uadYFGa5rmo5qoqLzRU7zJyulbrLoNIja9k2Z4ZGu3tU3fPTs9S26V6r4bqNQJNYbnEtU1P4tHIvRmjXwVq8wN7AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAJtxPdg+WeRX1QpJI+Ly90Fl0GyH7bKjHVkSU0Ld+bnuXkiAelwxdheLeTT1KURXgzyu3ZHopbKSlen2m1p9mqI+9q9aL+5agAAAAAAAAAAAAAAAAAAAAADDkRyKipui9aEL1Iwm84FksupOm0Cr0l6d4tEfKOqb3va1Pxl1CoioqKm6KBq+mmcWPPcbhvVlqEci/DPCq/HBIn3mOTuVFNoITqLg17wHJ5tSdNIFX2i9O82ePlHVN73tan4ynaZ5zY8+xuK9WSoRzV+CeF3J8EifeY5O5UUDaAAAAAAAAAAAAAH8yRslY5kjUe1ybKipuioRHVHh3x6/V65FiFRLi2Rxr046miX2bXu/uRC4ADmCz6xagaU3CKw6x2aart3S6EN8pmK5qp4uVOSnQ2IZTYMttEd0x6509fSyIi9KJ6Lt+Sp3H2Xq1W69W6W3XWigrKSZvRkhmYjmuT9FOeMr0Av2H3eTKdFL7PZ6vfpy2p8i/Z5u/ZE6v8QOlAc+YFxFRUt1Zi2q9plxa+IvQSaRipTzL1bovcX2iq6atpY6qknjngkTpMkjdu1yfkoH7AAAAAAAAAAAAAAAAAAAAAAAAAAAcQcYN5r9SM2uWO2iVy2bEKGSrrZGr8KzLyRF/PuOtdWb/AFmM6fXe726inra2KBW00MLFc50juTeSfmu5wzZ8mvuM6R5lartgF5dc8hV0lbdZo3I1qb7pvunUgGzaB1dXo5lWI3eeR/8A8azKkSKZVX4Y59/hX/3xO6Y3tkY17FRWuTdFTvOAq7NLllXD5asIbpveaiWjYx9Fc4WOVGyNXdHJsnUdV8MGS3vIdL6OPI7fV0V0oNqaVKiNWK9ETk7n1gVMAAAAAAAAAAAAAAAAAAAAAAABURU2XqIVqVhF7wPKJtTNNYFVZPivNnj5R1bU63tanJHl1CoipsqbooGraZ5zY8+xqG9WWoRyL8M8K/fgkT7zHJ3Kim0kL1IwW84Nk02pWmkKpI9eneLQzlFVtTre1vUjtvApemec2TPccivFnnRfwTwO+/BInWxydyooG0gAAAAAAAAAAAAAAA1jUHAsVzy0PtuS2mnrY1TZr3MT2ka+LXdaEBqsB1Y0RqZLjpzcZ8lxpHdKa0VTle+Nv9m/+h1KAJFpJr3iOcSpaquRbJfmfDLQVa9B3S70bv1ldRUVN0XdCX6taIYXqExaqqo/+X3dnOG4Un8OVru5VVOslLMi1i0LlbTZJSzZjiMa9FtYxFdNCz816/8AEDqYGl6ZanYhqHbkqsdukUsqJvJTuXaSNfBUN0AAAAAAAAAAAAAAAAAAAAAABNeJ1E9xGWeRX1QpRNuJ7sHyzyK+qAY4YkT3F4t5NPUpWxNeGLsLxbyaepSgAAAAAAAAAAAAAAAAAAAAAAAAAAAKiKioqbopCtScFvWDZRNqXprCvtH/ABXi0M5R1bU63tb1I7bwLqFRFTZU3RQNW0zzqx57jkV4s86Kv3KiB3KSCROtjk60VFNpIXqZg95wfKJdTtNYF9s/nerQzlHWMTreje56J4FL0yzqyZ7jcV4s86Kv3KiB3KSCROtjk7lQDaQAAAAAAAAAAAAAAAD+Joo5onRTRtkjcmzmuRFRU/NFP7AEF1O4dLVcbo7KNP7hLimRsX2jJKVytikd4OanI8Cwa4Znpzc4sd1rsc0USr0Ir1Ts3jkTxdtyOmT4L/ZbVfrZLbbzb6eupJmq18U8aOaqfuB+OM5FZcltcVzsdyp66klTdskT0VP38D1TmfJdCMrwC7S5PojfZ6Jd+nLZZ39KCVP6UReX7HtaccRVFNdG4xqTbJMVv7V6C+2RUhld1boq9QF+B+VLUQVMLZqeVksb03a5q7oqH6gAAAPHy/JLXi1nfdLtMscLVRrWtTd8jl6mtTvVT2CX62otDesTyKtjdJZ7ZcOnW8t0jRU2a9U8EVQPQt2o1bJW0rLnhN9tlHVvRkNVIxHJuvV0mt5t/coBr1ZmmLUtNTVEt7o1ZVPayDoyI5ZFd1bInWbCi7pugAAAAAAAAAm3E92D5Z5FfVCkk24nuwfLPIr6oBjhi7C8W8mnqUomvDF2F4t5NPUpQAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAVEVNlTdFIXqTgd6wfJ5dTNM4tpn/FebO3lFWtTreidz0QugVEVNl6gNV0yzqy57jkV3tMuz/uVNO9f4kEidbHJ3KhtRCtTcFvWE5TLqbptGqTO+K8WhnKKsb3vRv9ZS9Ms6sue45HdrTMiPT4Kmncv8SCROtrk7gNqAAAAAAAAAAAAAAAAAAA1DUnTfENQbW6hyW0QVK7bRzo3aWNfFrk5obeAOWZcT1g0MmdV4dXTZjika9J1tqVV0sTPBvf1eBUNJddMQzxW0KzLab03lLQVa9F6O70TfrKsc98X2m2KT6cXnOaa3tt9/tkHt4aykX2T3ORU+8rdtwOhEVFTdF3QGiaAV9ZctHsara+pkqamShjWSWRd3OXbrVTewB+dRBDUwPgqImSxPTouY9u6OTwVFP0AGsWnT7CbTcv+ZW7F7XTVe+6SsgTpIvingbOAAAAAAAAAAJtxPdg+WeRX1QpJNuJ7sHyzyK+qAY4YuwvFvJp6lKJrwxdheLeTT1KUAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAVEVFRU3RSGam4JeMLyV+pmmsSsnT4rxaI+UVazvcjU/GniXMKiKioqbooGq6Y51Zc9xyO7WmXZ6fBU07l/iQSJ1tcn5G1EK1LwK94VlEmpumcapOvO8WdnKKtYnNXo3uf18yl6Y53ZM+x1l1tM2z2r0KmmfykgkTra5ANqAAAAAAAAAAAAAAAAAAAlvFj/AC95f5FfVCpEt4sf5e8v8ivqgH3cN3Yji3kGehRCd8N3Yji3kGehRAAAAAAAAAAAAAAATbie7B8s8ivqhSSbcT3YPlnkV9UAxwxdheLeTT1KUTXhi7C8W8mnqUoAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAACoipsqbopC9T8EveGZQ7U7TSNW1CJveLOzlFXMTrcje56eKF0CoioqKm6L3Aappjndlz7HY7rapejI34Kmmev8SCROtrkNrIZqdgV6w/JX6l6ZtVlUnO7Whv8A0a6Pvcidz058ykaY53Zc9x1l1tUvRlb8FTTP5SQSd7XIBtYAAAAAAAAAAAAAAABLeLH+XvL/ACK+qFSJbxY/y95f5FfVAPu4buxHFvIM9CiE74buxHFvIM9CiAAAAAAAAAAAAAAAm3E92D5Z5FfVCkk24nuwfLPIr6oBjhi7C8W8mnqUomvDF2F4t5NPUpQAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAVEVFRU3RSF6n4Fe8OyV2pumjVbUt53azt5RV0fe5E7noXQKiKmygapphndlz7HI7rapOjI34Kmmfykgk72uQ2shuqeB3rEclXU7TNnQrGc7vaG8oq+Pvcidz0KPphndlz7HY7ra5ejK34Kmmeu0lPJ3tcgG1gAAAAAAAAAAAABLOLJUTh7y7dUTehVE3/VCpnJP/EAzyZlnpsBtLnPlmb9quHQX7sTepF/LcC5cNiouiOLbKi//AEGehRDlLgMz+plssun18c+OqpmJUUHtF5viXnsn6HVoAAAAAAAAAAAAAAJtxPdg+WeRX1QpJNuJ7sHyzyK+qAY4YuwvFvJp6lKJrwxdheLeTT1KUAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAVEVNlIbqfgF7xLJXal6Yt9lVt53e0N5RV8fe5E7noXILz5KgGpaX57Zs+x5tztj1jmYvQqqWTlJTyd7XIbaQ7VPA75imSO1L00b0KxnxXW0t5R10feqInU9CiaXZ5Zs+x5lztknQmZ8FVSvXaSnk72uQDbQAAAAAAAAAB52S3iix+wV17uUzYqSigdNK9y7IjWpucQLC3MNM9UNW77UQfbLnBJBbIHvTpxxdLuT9OR2RqfhdBn+JVGM3Orq6ajqVT2y0z+i5yIv3d/BTmfXDhrw3CtIr/frVdb46ahpVkihkqd4lXdOtvgBr9/pExXTzTrV3HKmD/mNop4WXGBkidKWHki7p+h2Tht/ocoxmgvttlbJTVkLZWqi77bp1fscwaScM2F5ZpjZbxcbvfkkrqVsksTKraNFVOpE8DojSjArbp1i7MdtNZWVNHG9XR/aX9JzN+5PyA24AAAAAAAAAAAAAJtxPdg+WeRX1QpJNuJ7sHyzyK+qAY4YuwvFvJp6lKJrwxdheLeTT1KUAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAABdlTZeoh2qeAXvFb+7UvTFPZ18fxXW0J/wBK4RdblRO56dylxH5Aalpdntlz7HWXS1yKyZnwVVLJykp5O9rkNtIbqngN8xPInamaYMRtdH8V2tCco6+L8StTuf8AmUTS7PrLn+PtuVrkWOeP4Kukk5S08ne1yf6gbcFXbrBONX73cKlrcMxyoWG6V0T31FSzrpKdqKrn/kq7dFP1/ICjdJvR6XSTbx3DXNd91yL+inN1shyW8cK1rht013udw+3wJK6CoVKmWJtS32iI/ffdWI43fR2sxmjyaqssNBkVovboPaLSXerfN7SNFTdzN1VOXLqArSqiKm6oiqZNTzbGLnfbnb6qhvC0UdM5FkZs7nz33TZUTfu57obWxOi1EVd9k6wMkt4sf5e8v8ivqhUiW8WP8veX+RX1QD7uG7sRxbyDPQohO+G7sRxbyDPQogAAAAAAAAAAAAAAJtxPdg+WeRX1QpJNuJ7sHyzyK+qAY4YuwvFvJp6lKJrwxdheLeTT1KUAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAACH6rYFe8WyF2pmmTGsuMfxXW1JyjuEXfsnc/v3LgFRFTZeoDUdLc9s2fY8y5W16x1DPgqqSTlJBJ3tcn6nmZfpTYb/eq2/OrLrTXGqg9k51PVrG1URF2TbwNQ1SwC94vf3alaYokdxi+O52pOUdwj79vB/eULSzPrPn+PMuVuesVTH8FXSScpaeTva5P1A03THBss0401ioLL9nuF4WfpTw1dS72PQ3XkxdvhXmncelimKZXctSYc6zBtBRS0VHJSUdFRvWTZH7dJznqib9XVsU4AAD86mogpollqZ4oY29b5Ho1E/dQP0JbxY/y95f5FfVD2L5q5p7aJHRVGSU00reXs6Vrp3b+HwIpIuI3WDGsg0ZyW0W22ZE59TSKxk8tsfHCnNOaucqbJ+wFT4buxHFvIM9CiE74bexHFvIM9CiAAAAAAAAAAAAAAAm3E92D5Z5FfVCkk24nuwfLPIr6oBjhi7C8W8mnqUomvDF2F4t5NPUpQAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAABeabKQ7VbAb7i+QO1M0xYjLlH8V0tSco6+L8W3g9E5oXEL4AajpZn1lz/HmXK2SLHUR/BV0knKWnk72uQ2qpngpoH1FTMyGGNFc973IjWp4qqkU1WwG94vfnamaYsRlzh+O52pvKK4Rfi5J+NE3VDxsKuVx4gqyapudTJZcYt0qRzWeOXapqJE6/a7fdbv3d4G2XzVG9ZDcJLJpVZEvE7HdCa61SrHRQL4o7ZVkX8kT9zNFo/VXyRtdqRldwyCd3N1HCq09Iz+1GtXdU/VSnWS022y26K32qjho6WJNmRxN2RD7QNesWE4lY4mx2rHrfTI1NkVIUVf8V5ml8V0UTOHvLuhGxu1Cu2zUTvQqpLeLH+XvL/Ir6oB93Db2I4t5BnoUQnfDd2I4t5BnoUQAAAAAAAAAAAAAAE24nuwfLPIr6oUkm3E92EZZ5FfVAMcMXYXi3k09SlHLehukmQXrSqw3Om1QyK2xT0/SbSwNb0I036k5m6+5DJ/nFlP0t/3At4Ih7kMn+cWU/S3/c+HSSDI8Y4gbthdyy65ZBQtsbaxjqzbdr1kROSJ+QF9AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA7tiIaqaf3zGsgdqTpixsdzi+O5WtOUdfH+LZO5+2+xbwqIqbKBp+lWoFm1Ax9twtznQ1UXwVlHLylp5O9rkNwIjqvgV8xu/O1J0zY1l0hTpXG2JyZXx/iRE6unt1G/aU6gWbUDHW3G3OWGqj+Cso5eUtPJ3tcgG4Et4sf5e8v8ivqhUiW8WP8veX+RX1QD7uG7sRxbyDPQohO+G7sRxbyDPQogAAAAAAAAAAAAAAJtxPdg+WeRX1QpJNuJ7sHyzyK+qAY4YuwvFvJp6lKJrwxdheLeTT1KUAUito/nEvH/a0f/mQtSkVtH84l4/7Wj/8yAWoAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAFTfkpEtVdPr3jt/fqVpi1sd3i+O42tOUdwjTm5ETqR+3UW0LzA07SjUGzag46y5W56w1UfwVlHLylppO9rk/U17ix/l7y/yK+qHh6r6f3zHb+/UzTFjWXeL47ja05R3CPrciJ1I/Y8nVnUGzag8LWW3C3uWGrioVZWUUvKWnkRU3a5v694FA4buxHFvIM9CiE74buxHFvIM9CiAAAAAAAAAAAAAAAnHEtTXCt0SyajtlFNW1U1L0GQxN3c7dU6kKOF5gcg6W6raqYlgdqx2LR+7VbKKH2aTKnR6f57Gz+/nVj5K3b6jpbZPBP8BsnggHNPv51Y+St2+o0uj1B1Vg1frM+90V2c6otbaD7Nt1bP6XS3Oytk8EGyeCAc0e/nVj5K3b6jPv51Y+St2+o6W2TwQbJ4IBzT7+dWPkrdvqHv51Y+St2+o6W2TwQbJ4IBzT7+dWPkrdvqHv51Y+St2+o6W2TwQbJ4IBzT7+dWPkrdvqHv51Y+St2+o6W2TwQbJ4IBzT7+dWPkrdvqHv51Y+St2+o6W2TwQbJ4IBzT7+dWPkrdvqHv51Y+St2+o6W2TwQbJ4IBzT7+dWPkrdvqHv51Y+St2+o6W2TwQbJ4IBzT7+dWPkrdvqHv51Y+St2+o6W2TwQbJ4IBzT7+dWPkrdvqHv51Y+St2+o6W2TwQbJ4IBzT7+dWPkrdvqHv51Y+St2+o6W2TwQbJ4IBzT7+dWPkrdvqHv51Y+St2+o6W2TwQbJ4IBzT7+dWPkrdvqHv51Y+St2+o6W2TwQbJ4IBzT7+dWPkrdvqHv51Y+St2+o6W2TwQbJ4IBzT7+dWPkrdvqHv51Y+St2+o6W2TwQbJ4IBzT7+dWPkrdvqHv51Y+St2+o6W2TwQbJ4IBzT7+dWPkrdvqHv51Y+St2+o6W2TwQbJ4IBzT7+dWPkrdvqHv51Y+St2+o6W2TwQbJ4IBzT7+dWPkrdvqHv51Y+St2+o6W2TwQbJ4IBzT7+dWPkrdvqHv51Y+St2+o6W2TwQbJ4IBzT7+dWPkrdvqHv51Y+St2+o6W2TwQbJ4IBzT7+dWPkrdfqInq6zUjMK+tuFk0tvWPzXKFYbkyJu8dU1fFPH8z/AEC2TwQbJ4IBpGg1rr7NpHjltudO+mrIKJjZYn9bV26lN4AAAAAAAAAAAADD3IxiucuyIm6qahp7qJYc3rbtSWf7S2S1z+xl9tH0en/cznzby6z8tbcgmx7Ty4T0bHSV9UiUlJGz7z5JF6KIn+ZIcUqLthud4pWVWIXKxW2ppltdfPUPiVksrviY5ei5efSTbn4gdJgIu6IqAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAatqJmtJhdHRT1NtuNxkrqlKaCCija+Rz1/JzkT/M2kk/ERHXSuw+O21sVFVOvcfs55W9JrF2Xmqd4G0Ydn1FkF4ms09putlucUftfstxhRj3s/qb0XKip+5uBGcZiu9v1ypmZHeKW+1dVbnpTS0zUYlK1F5o5qb7b+JZgAAAAADz7xZbbd5KR9xpWVC0kyTQdL8D9tt/8AMzfLPbb3RJR3OlZUwNkbKjXJ1Oau7V/ZT7wBhjUY1Gt6kTZDIAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA8XLcWseV0UVHfqBlZDFIksbXcui5O9D2gBr2LYXjWMTSTWW2RU0sqbPk5q5U8N1NhAAAAD//Z\" alt=\"Gambar soal\" style=\"display:block;margin:14px auto;width:70%\"><p>Diketahui $BC$ sejajar $AD$, dengan $AD > BC$ dan $\\angle ADC = 60^\\circ$.</p><p>Pilihlah semua pernyataan yang benar terkait dengan sudut-sudut dalam trapesium tersebut! Jawaban benar lebih dari satu.</p>",
    opsi: ["$\\angle ABD = 30^\\circ$", "$\\angle ADB = 45^\\circ$", "$\\angle BDC = 15^\\circ$", "$\\angle BCD = 100^\\circ$", "$\\angle ABC = \\angle BAD$"], jawaban: [1, 2, 4],
    pembahasan: "<p>Trapesium siku-siku di $A$ dan $B$, dengan $\\angle DBC = 45^\\circ$.</p><p>Maka $\\angle ABD = 90^\\circ - 45^\\circ = 45^\\circ$ (A salah) dan $\\angle ADB = 45^\\circ$ (B benar).</p><p>$\\angle BDC = 60^\\circ - 45^\\circ = 15^\\circ$ (C benar).</p><p>Karena $BC \\parallel AD$, $\\angle BCD = 180^\\circ - 60^\\circ = 120^\\circ$ (D salah).</p><p>$\\angle ABC = \\angle BAD = 90^\\circ$ (E benar).</p>" },
  { id: 46, mataPelajaran: "PK", topik: "Geometri", tingkatKesulitan: "sedang",
    soal: "<p>Kakak akan membuat sebuah kerajinan yang akan ditempeli foto di bagian tengahnya seperti gambar berikut. Ukuran foto tersebut adalah 15 cm × 10 cm.</p><img src=\"data:image/jpeg;base64,/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAAUDBAQEAwUEBAQFBQUGBwwIBwcHBw8LCwkMEQ8SEhEPERETFhwXExQaFRERGCEYGh0dHx8fExciJCIeJBweHx7/2wBDAQUFBQcGBw4ICA4eFBEUHh4eHh4eHh4eHh4eHh4eHh4eHh4eHh4eHh4eHh4eHh4eHh4eHh4eHh4eHh4eHh4eHh7/wAARCAGgAeADASIAAhEBAxEB/8QAHAABAAMAAwEBAAAAAAAAAAAAAAYHCAEDBQQC/8QAUBAAAQIEAgMHDgwGAQQCAwAAAAECAwQFBgcRCBIhExQXMTd10RgyQVFTV3SSk5WxsrPBFSI1NlRVYXKBkZTSI0JSVnGhFiQzNGKCoiZD4v/EABQBAQAAAAAAAAAAAAAAAAAAAAD/xAAUEQEAAAAAAAAAAAAAAAAAAAAA/9oADAMBAAIRAxEAPwDZYAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAItfGIVn2XKrHuKuSknkmxjoia7v8IVJO6QlXuWK+SwusapVuIq6rZyOxWQWr2+Lan4gaEVURM1PEr93WxQIaxKzX6bIoiZ5RphrV/JVKHSwMf75ful2XxAtySiddKU+Fm7LtZ55opJre0abBlHNj119TuGZ43Pn5tz2qv8AhMgP1cOk3hfTYzpeRn5usR2rlqSUs9+a/YuWR4D9Ii5qs/UtTCa5ptHdbEmJfUb+K5lzUGw7NocJsOl23TJdGpkipLtVfzXMkEGBBgt1YMKHDTtMaiegDPrbz0kaquchh/Saax3EszMsVU/DWU/aS2lNPJ8q2vTkXsbk1+X/ANVNBgDPS2hpMRtsXEChQvuSyfsH/C9JRm1uItFcvaWW/wD4NCgDPiUXSjk0zh3ZbM2n9LpZqKv5sOHVnSfpv/ft63ao1ONYcVjFX/aGhABnV+NGLVEX/wDJMIKjEYnXPkFSL6HKfZIaUtnsitg3FQrgoETidvqSdkn5IpfrkRyZORFTtKedUKBQ6ixzJ6kSEyjuPdJdq+4CM2ti3hzcrWLSbspsR7+KHEipDf4rslJrBiwozEfBiMiNXiVrkVFKxuXAPDCuK+I+3YcnHd/+6TiOhORe2mS5EDn8BL1tuKs1hviVVJNG7UlZ927NX7M1yyQDRoM5S2ImN9hIrL7splwSEPrp6m5o5E7aptzJxYWPuHd2x2SbKr8GVBy5LKzybk9F7W0C1QfmFEhxYaRIT2vY5M0c1c0U/QAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAEfvq87dsqjRarcNSgycBiZojnfHevaa3jVSh4t8YpY1RYshh/JxrWttyq2JVppurEit7Ooi7fyAtjEvGCybCgubVajvid/kkpVN0jPXtZdhf8lUNuPHPFuMrbbkGWTbz1yWbmnLvh7fsRE2LkT3CvAe0LMi/Cc5CWvVx+2LPz6rGdn/6o7NELZY1rGo1qIiJxIicQFKWbo42bTZxKrc8WYuqrKus+YqHxkV33VVS46dT5KnSrJWRlYMtAhpk2HDYjWp+B9IAAAAAAAAAAAAAAAAAAADhzWuTJzUX/ACQDELB2wb3a99YoUuk27imoLEZFRe3mhYAAzbOYbYvYZqs3hxdTq9SoW34IqL1RUTtMXah79h6Q9ImZ9lAv6lTdqVxF1VSYbnAiL/6v6S8yNX3YtrXtS4lPuKjys4x6bHuhpujV7aOTan5ge/JTUtOyzJmUjw48F6ZtfDdmip/k7jNExhzidg/MRaphtWY1eoTV14tFnImu5re0xV9CFgYRY42zfMdaROMiUO4IXxY1PnE1Ha3Z1VXjAtcBNqZgAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAHTOzUvJSkSam4zIMCE1XPe9ckaidlQO5VREzUpfFnHGUolV/4jZMktx3XGTUZLwF1mQHLsRXqna48iJ3liRduLFxxbJwnR8tSWrudRr7s0Y1OyjMtpaeD+E9tYcU5Up8FJmpxvjTVQjJnFiuXjXPjyAr3D/A2p12sNvHGCpvrVVcutBp6LlLy/wBmXZL9k5WWk5dkvKQIcCExMmshtRERDuAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAVM+MrTFvBu17/l1mHw3UysQ9sCoyvxIjHdjPLjQssAZnoOId+YMz8G3cU5aJVqA56Q5WvQWr8ROxunYNE0CsUyvUqBVKROQZyTjtR0OLCcjkVBX6PTa9So9Lq0pCm5SO3ViQojUc1fwUzhcFoXngJU4lyYeJGrNovibpPUVzl1oKL1zofY+0DTwIjhfiFbuINAh1ShzbXPyyjy7tkSC7so5CXAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAD56lPStNkI89PR2QJaAxXxIj1yRrU41A/FXqMjSadHqFRmYUtKwGK+JFiORrWoidszPU6ndWkZcMWk0CJMUfD6Ti6s1Opmx88ufWt7aZHFRmq7pH3i6mU2LHp2HdMj6k1HbsdPuRdqIvaNJ23RKXbtHl6TSJSHKykBqNZDYmSAfJZNq0OzqDL0WgSMKUlYLUREY3JXL21Xsqe4AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA4exsRise1HNcmSoqZoqHIAzviphVWrOuSLibhQrpefZ8efpLFyhTTE48m8WZY2CmKVHxIoO7wF3pVZf4k9IRPixIL049i7csywlRFTJUzQoDG/C+r0eupihhj/wBJXJRdedkmJ/DnYf8AMmSdkC/wQHBXEyk4j202cllSXqUD+HPSb1+PAipscmXazJ8AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAcRHthsc97ka1qZqq8SIZkxCrlYx0v8Adh7acxEl7Up0XOtVBq5JHVF/7bcuPaSHSNvurVCrSuE9iRHPr9U2TkaGv/iQeJVVewq5r+RZeEdg0nDuz5ag0yG1XMaizEfL40aJ2XKvZA9q0LdpVq0CVolGlWS0pLMRjGtTLP7V+1T1gAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAVEVFRdqKABnHGyyKvh5da4vYdQF12uRazTYexsxD/AJnInFnkXRhnelIvu05Sv0iMjocZibpDVfjQn9lrk7aEkjQ4caE6FFY18N6KjmuTNFTtGYLjk57R7xQ/5LTmxH2HXo2rOy7drZOKq9cidhNqgahB89NnZaoyECek4rY0vHYkSG9q5o5qpmin0AAAAAAAAAAAAAAAAAAAAAAAAACB46YhSmHNiTVZiZRZ16blIwEXbFirsan5qhOZiNDl4ESPGe1kOG1XPc5ckRE2qpma14UXHLHaNck21XWlasZYUix21kxHbxu7XGv5IBMtGXDuaodNmb2uhVmLorrt3jvem2CxdrWJn/kuo4a1GtRrUyREyRDkAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAHj3lbtNuu25yhVaA2NKzUNWORUzy7Sp9qHsADOWj5X6nh9fE9gzdsy56QVdEocy9dkWCi56ua9lEVDRpTmlDh7MXRbMC5aCu5XHb8RJuTiN2OejdrmZp20JNgTf0tiDYMnVmqjJ6Em4T0FV+NDjN2ORQJ6AAAAAAAAAAAAAAAAAAAAAAHXNx4ctLRZiM5Gw4bVc5VXYiIgFK6Vt5TVPoEjYlCiKtduaKkrCRi/GZCVfjv/AMZbPxLBwjsuSsKw6bbsmxutAhIsd6JtiRF2ucv45lM4Iyj8UMaa9ipPor6ZTnukaO1dqKmeSvT8E/2aTAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAADh7Ue1WuRFaqZKi9kzPuXAnpFNiI5YVqXk9M0zyZAmV2f4Tbl+ZpkrbSNsNL+wyn6dA+LUZZqzMjETjbFZtT0AWQ1Uc1FTiU5Kv0Z72iXphlKxZ1dWqU92851i9cj2bM1/yWgAAAAAAAAAAAAAAAAAAAApnS4uyZoWHCUSlud8LV+LvKWazrslyRyp+aFzGbHvXEvS1bCT+LRrNl2uVF2tWYeqrn+TU/IC48G7PgWNh3SbdgtTXl4Dd2cn8z1T4y/mTAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAzTRHuwq0qJmj7YVBvCDu0LPYxkwi7fxXM0sUjpf27GnsP5e6aazKqW7NNnID2pt1f5k/xsLMw0uSWu+xKPcco7WhTsqyJnn2csl/3mBIgAAAAAAAAAAAAAAAAAB497VmFb1pVWtRno1klKRI2a9trVVP9oVFoa0GJBsSfu+fau/7hn4kyrl49yTYxPz1hppVuNKYYwLck3Kk1cM9CkWaq7cnPbn/rNC2rDpEKg2bSaRBYjGS0qxmSJ2ctv+wPbAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAB8FxU2BWKHO0yZajoMzBdCei9pUKM0OJyZpMhcmHdRcqTVv1B7IbF40hOcuXuNBLtTIznOxUsrTJl4q/EkrrkHMdlsRY6ImS/wClA0YAAAAAAAAAAAAAAAAAAM6Y0wluvScsG1k+NAp7VqEdvGmbdZzc/wAkNFomSZJxGe8L3pcOlheta6+HS5SHJQ3dhrkREd7zQgAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAzvpkyj6Y6zL5gJqxKTWoMNz07DYiqhogq/SnpCVjA64YaN1oktBSahp/7Mcip7wLIpkyycp0tNsVFbGhNeip2lTM+ghGA9VSs4QWxP62s51Phtf8AeamS+gm4AAAAAAAAAAAAAAOqdibjKRo39ENzvyTM7Ty7vjpK2tVZhdm5ycVf/ooFFaGrVqE/iDcj9rp2vRkRfsRV6DRJQmgxLrDwciTb0+PN1KYiOXt/xHIX2AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAPDv6TbULKrUm5M0iyMVuX/AMVPcOiow0iyExCVM0fCc1fxRQKa0Lp5ZnBOWk3r/EkJ6Zl1ReNESIuX+i7DPWhjFWBCvukKuSSlwRka3tIu00KAAAAAAAAAAAAA4c9rctZyNzXJM14wOSL4sxtww2uCLnlqyET0EoIfjS17sKrjSGmbt4RMkAhehnA3HAKiuy2xIkZy+UcXIZY0Z7pxSlcJKLK0LD+WqNMY57WTbp1jFcmuua6qvRdm3sF1X1cGItNiSaWxZUCsNiQUdMK+bbD3J/ZbtcmYE9BBZOvYgxLHj1GYs2DCrzX5Qqck21Wvbnx6+tl/s+ew7ixKqdaWXumxoFGkdzcu+GTjIi62WxMkcoFhAqiNduMbaqsCHhnKvlEi6qRvhCHmrM+uy1+0exftw4j0yoy8K1rIgVqWfB1osV84yHqP/pyVyZgT8ED+H8Q/+CrUv+FwPh/ddVKdvturq/1a+tl/s67EuHEepVCZhXRZECjSzIOtBisnGRFe/PrckcuQFgAqiBduMTqsyBFwzlWSaxtV0b4QhqqMz67LX7W09S+rixLptZSXtixYFYktza5Y75xkNdZU2pkrk4gLDBBJyvYhQ7FgVKWsyBFr7oiJFpyzbUaxvb19bJfzOLFr+IlSdOpc9lwKOkKCrpdWTbYm6vy2N2OXICeAqulXXi9HrsvLT2G0tLSD5hrIswlQYqsh62Suy19uSbcj7r3uTE+nV18tbVhS9Xp6NRWzL51kNVXspkrkAsYECq9fxEgWfIT8hZUCarUVypMyKzbWpBTt62tkv5iy6/iLUJaovuOyoFJiwYetKMZNtibs7bsXJy5dj8wJ6CrKBdWLs1WpaXquG8tJSL35Rphs+xyw29vJH7T6ryubFOQr8eVt3D+XqtOYqblMunmQ1fs7SuTICyQQW469iDKWzTZuj2bBn6pGTOclHTbWJAX7HK5EX8z82nX8Q52jVSYr1lwKbOwIetJQGzbXpMO7Sqjly/0BPAVjat0YsTtelZau4dy1Np8R+UaZbPsesNO3kj1zOLnunFmTrs1LUTDqWqFPY7KDMun2MWInbyV6ZAWeCB3bX8Q5GkUyPQbLgVOdjMznIDptrEgO7SKrkzObdr+Ic1bFSnKvZkGRqsH/AMOTbNtckfZ2XI5UTb9oE7BWloXNipP16BLXBh9L0unuz3SZbPMerPwR6nTX7qxcla9NS1Kw4lp2nsjK2DMun2NWIzPY7JX7NgFoggl6V7EOnyVNiW5ZkGrR40JHTcN822HuD/6UVXJmc0ivYgx7MnqhULNgStchL/00gk21zYqfe1sk/MCdArmyLkxPqNehy1zWHL0inqxyumWTrIioqJsTJHLxrsPPqd2YwwavHgSWGkrMSbYurDjrUGIr2Z9dlrgWsCAXxcGI9OiybbZsmBV2RIOtMOfONh7k/wDp2uTM7JKvYhxLGmalM2ZAg19kTVhU5Jtqte3t6+tkn5gTsFe2JcWJVSrCy90WNAo0lqKqR2TjIi63ayRynlx7sxgbWHwIWGsq+SSMrWx/hBiKrM+uy1+0BawIBflwYj0yoQIVrWRArMs6EjokV84yHqP7Lclch+3V/ERLD+EksuAtwbqjfg3fbdXUz67X1sv9gTwFf2JcOJFSn48K6LIgUaXbBc6HFZOMia704m5I5cszyZe7cYXVhkCLhpKskljox0f4QYqpD1stbLX7W3IC1gV5fNx4mU2sJAtixYFYktya5Y75xkNUftzbkrk4th9E3XsQmWPL1GBZkCLXnxMotO321Gsb29fWyX8wJ2CBWLcGItSizjbnsqBR2Q4Kul3Mm2xN1f8A07HLkePTLsxgjVeDAncNZWXknRdWJHSoMVWtz48tcC1QV1fFyYnU6vRJa2bDl6vT0RNSZfOshq5ctuxXIfXWa9iFL2ZT6hTrMgTVciqm+pBZtrWwU+x2tkv5gTo4embVTtpkQSzK/iJUJSpRLisuBSo0GDrSjGzbYm7v/pVUcuR5FCuvF2ZrctL1TDeWk5B8XVjTCT7HLDZ/Vkj9oEF0U13HFHFST7Da292X4IaNM3aLixH4z4qxFaiM+FnJ+Ow0iAAAAAAAAAAAAzxpOzV7zF221LW6sxJy0rOw3pETNEmoqorkYnb2IqfiaHK2xs+UbL59h+o8CdW9NTM7RJOanJZ8rMRILXRYT0yVjstqHiYucmdw+ARPQSpOIiuLnJncPgET0AQfQ35AKF96N7RxcRTuhvyAUL70b2ji4gAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAABw7iU5OHdaoGc9FflZxV56d7jRpnLRX5WcVuene40aAAAAAAAAAAAArbGz5Rsvn2H6jiyStsbPlGy+fYfqOAslOIiuLnJncPgET0EqTiIri5yZ3D4BE9AEH0N+QChfeje0cXEU7ob8gFC+9G9o4uIAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAcO61Tk4d1qgZz0V+VnFbnp3uNGmctFflZxW56d7jRoAAAAAAAAAAACtsbPlGy+fYfqOLJK2xs+UbL59h+o4CyU4iK4ucmdw+ARPQSpOIiuLnJncPgET0AQfQ35AKF96N7RxcRTuhvyAUL70b2ji4gAAAAAAAAABVtyY7WLQbjnqBNxKjFnZFyMjtgSjoiNVUzTagFpAp/qirA7nWvN8ToHVFWB3Oteb4nQBcAKf6oqwO51rzfE6B1RVgdzrXm+J0AXACn+qKsDuda83xOgdUVYHc615vidAFwAp/qirA7nWvN8ToHVFWB3Oteb4nQBcAKf6oqwO51rzfE6B1RVgdzrXm+J0AXACn+qKsDuda83xOgdUVYHc615vidAFwAp/qirA7nWvN8ToHVFWB3Oteb4nQBcAKf6oqwO51rzfE6B1RVgdzrXm+J0AXACn+qKsDuda83xOgdUVYHc615vidAFwAp/qirA7nWvN8ToHVFWB3Oteb4nQBcAKf6oqwO51rzfE6B1RVgdzrXm+J0AXACn+qKsDuda83xOgdUVYHc615vidAFwAp/qirA7nWvN8ToHVFWB3Oteb4nQBcAKedpF4fNarnMrSIiZqvwe/Z/osSxLqpF6W1L3BQ4r4sjMK5GOe3VXNqqi7P8oB7oAAAAAAABw7rVOTh3WqBnPRX5WcVuene40aZy0V+VnFbnp3uNGgAAAAAAAAAAAK2xs+UbL59h+o4skrbGz5Rsvn2H6jgLJTiIri5yZ3D4BE9BKk4iK4ucmdw+ARPQBB9DfkAoX3o3tHFxFO6G/IBQvvRvaOLiAAAAAAAAAFKYGwIMbF3FdYsJj8qpLZazc8v4CF1lMYEcruLHOkt7BALg3nKfRoXiIN5yn0aF4iHeAOjecp9GheIg3nKfRoXiId4A6N5yn0aF4iDecp9GheIh3gDo3nKfRoXiIN5yn0aF4iHeAOjecp9GheIg3nKfRoXiId4A6N5yn0aF4iDecp9GheIh3gDo3nKfRoXiIN5yn0aF4iHeAOjecp9GheIg3nKfRoXiId4A6N5yn0aF4iDecp9GheIh3gDo3nKfRoXiIN5yn0aF4iHeAOjecp9GheIg3nKfRoXiId4A6N5yn0aF4iDecp9GheIh3gDo3nKfRoXiIN5yn0aF4iHeAPJuOTlUt+oqktC/wDFi/yJ/QpXeiTyKU7wqa9s8su5Pm9UvBIvqKVpolcitP8ACpr2zwLaAAAAAAAAOHdapycO61QM56K/Kzitz073GjTOWivys4rc9O9xo0AAAAAAAAAAABW2NnyjZfPsP1HFklbY2fKNl8+w/UcBZKcRFcXOTO4fAInoJUnERXFzkzuHwCJ6AIPob8gFC+9G9o4uIp3Q35AKF96N7RxcQAAAAAAAAApjAjldxY50lvYIXOUxgRyu4sc6S3sEAucAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAfBcnzeqXgkX1FK00SuRWn+FTXtnll3J83ql4JF9RStNErkVp/hU17Z4FtAAAAAAAAHDutU5OHdaoGc9FflZxW56d7jRpnLRX5WcVuene40aAAAAAAAAAAAArbGz5Rsvn2H6jiyStsbPlGy+fYfqOAslOIiuLnJncPgET0EqTiIri5yZ3D4BE9AEH0N+QChfeje0cXEU7ob8gFC+9G9o4uIAAAAAAAAAUxgRyu4sc6S3sELnKYwI5XcWOdJb2CAXOAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAPguT5vVLwSL6ilaaJXIrT/Cpr2zyy7k+b1S8Ei+opWmiVyK0/wqa9s8C2gAAAAAAADh3WqcnDutUDOeivys4rc9O9xo0zlor8rOK3PTvcaNAAAAF4gAK0hXNetVuquUCXladSVkoUvGhR4zlifw3q9HOVNn9PEevYFzzU9btRn61HgRIUhHiQ9+QmK2HFY3+ZEPOvuw63WanVZ6jVtkg6pS8CXioqLnqQ1eqpmiZpnrnuUW2phlmRrcqaybYT4SwWJJs1Wtbll2k2geXFxPpcClTlUm6TWJWTl4CzDIsWWRGxmIvGz423jPli4uUiFGmYESi1xseWhJMRYSyqZtgKme69d1uQn7Huep2zM29UbjgRJJZVJeA1ku1FyRU1VcuXGiInEejVbHfO1esTyTjWpUKOtORuXWfEVut/sCW0uel6lTZaoSj9eXmYTYsJ3ba5M0X8lK/xs+UbL59h+o4m9q0xaLbVNpDoiRVkpWHAV6fzarUTP/RCMbPlGy+fYfqOAslOIiuLnJncPgET0EqTiIri5yZ3D4BE9AEH0N+QChfeje0cXEU7ob8gFC+9G9o4uIAAAAAAAAAUxgRyu4sc6S3sELnKYwI5XcWOdJb2CAXOAAAAAAAAAAAAAAFX4wYkxbXr1Ftymte2dqUR2tGdJRYrIbE7Wq1UVfsAtAEJjYm2lI1CHS52quWaTVZFiQ5aK6Cx69h0RG6jV+xVQ+KNinSoeKcOyVgTLliSqRmzDJWK5iuVdiayN1dXL+bPL7QLDBDm4mWa6upR0qjt3WJuW673ibhr/wBO66upn/8AImKKipmnEAAAAAAAAAAAAAAfBcnzeqXgkX1FK00SuRWn+FTXtnll3J83ql4JF9RStNErkVp/hU17Z4FtAAAAAAAAHDutU5OHcSgZz0V+VnFbnp3uNGmctFjlZxW56d7jRoAAAAAAAAAAACtsbPlGy+fYfqOLJK2xs+UbL59h+o4CyU4iK4ucmdw+ARPQSpOIiuLnJncPgET0AVBoo2dDqeCNGnHVysSyvdF/hwIzUYn8ReJFapavB9B/uWv/AKhv7SI6G/IBQvvRvaOLiAhfB9B/uWv/AKhv7RwfQf7lr/6hv7SaEHn7rrFPvqSo03KyW9Z6NuUFrIqrG1cuvVNXLLPPs9gDs4PoP9y1/wDUN/aOD6D/AHLX/wBQ39p6VQvS3ZCrOpcxPKky1UR6NhOcjFXiRVRMkPOXE6zEiLD+E3q7NyNRJeIusrVydls25ZKBxwfQf7lr/wCob+0cH0H+5a/+ob+0lVJqEnVadBqEhGSNLRm60N6Jlmn4n1AQvg+g/wBy1/8AUN/aQHRxkkp2JuKcm2YjzCQ6nLJukZyK938BONULyKYwI5XcWOdJb2CAXOAAAAAAAAAAAAAEHvijT8/f9oT8tLOiS0lGjrMRETZDRzERM/xJwAKRhUm4qRa1YstbRi1GPOx4iwqgiZwno52aPeuWxU/yfelr12kXhR1SUmJyXfb3wXFm4KZ7jF2prL9n2lvgCi2Ua5P+AJh4toxEm90Vnwnl/ARFcq7rrZdd+Jd0jBdLycGA56vdDYjVcvZyTjO4AAAAAAAAAAAAAAHwXJ83qj4JF9RSjNGSzodUwmk5x1crEsr5qZ/hwIzWsTKM/iRWqXncnzeqXgkX1FK00SuRWn+FTXtngSbg+g/3LX/1Df2jg+g/3LX/ANQ39pNABC+D6D/ctf8A1Df2jg+g/wBy1/8AUN/adVSuus0295SkzUrJb0nI25QGMiqsZW5J/EVNXLLPPs9g9ifvO35GrfBcxOOSaRURzWwnORqrxIqomSAeZwfQf7lr/wCob+0cH0H+5a/+ob+05XFCy90WGlUe52bmtRsvEXWVqqjstm3LJSU0moSdVp0CoSEZI0tHbrQ3oipmn4gRXg+g/wBy1/8AUN/acLh9By+ctf8A1Df2k1OHdaoGbNEiWSTxLxQlUixIqQqw5uvEXNzskTav2mlDOWivys4rc9O9xo0AAAAAAAAAAABW2NnyjZfPsP1HFklbY2fKNl8+w/UcBZKcRFcXOTO4fAInoJUnERXFzkzuHwCJ6AIPob8gFC+9G9o4uIp3Q35AKF96N7RxcQAg89adZqF2SdQnZ+UiScnNtmYL0hIkwiJku56yJ1ufpJwAIJFtKuS1Yqb6XPybZGpxt3jpGha0RjsslRvYyX7eI5pdivlH0Nzo0F3wa+Zc74vXbq1yJl/jWJ0APFsqjRKDb0CmRIrYroSvXWamza5V957QAApjAjldxY50lvYIXOUxgRyu4sc6S3sEAucAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAfBcnzeqXgkX1FK00SuRWn+FTXtnll3J83ql4JF9RStNErkVp/hU17Z4FtAACD1G061Ubplp2cn5R8lKzTZiC9ISJMNRMv4esidbnn+Zy61q5KVqoRKXOyTZGoxUjRkjQtaIxU40b2PzJuAIFSLBfJRaE90eA74NdOK7JnXbujkTL/GsSSzKPEoNuy9MiRWxXQdb4zU2Lm5V957IAHDutU5OHdaoGc9FflZxW56d7jRpnLRX5WcVuene40aAAAAAAAAAAAArbGz5Rsvn2H6jiyStsbPlGy+fYfqOAslOIiuLnJncPgET0EqTiIri5yZ3D4BE9AEH0N+QChfeje0cXEU7ob8gFC+9G9o4uIAAAAAAAAAUxgRyu4sc6S3sELnKYwI5XcWOdJb2CAXOAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAPguT5vVLwSL6ilaaJXIrT/AAqa9s8su5Pm9UvBIvqKVpolcitP8KmvbPAtoAAAAAAAA4d1qnJw7rVAznor8rOK3PTvcaNM5aK/Kzitz073GjQAAAAAAAAAAAFbY2fKNl8+w/UcWSVtjZ8o2Xz7D9RwFkpxEVxc5M7h8AieglScRFcXOTO4fAInoAg+hvyAUL70b2ji4indDfkAoX3o3tHFxAAAAAAAAACmMCOV3FjnSW9ghc5TGBHK7ixzpLewQC5wAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAB8FyfN6peCRfUUrTRK5Faf4VNe2eWXcnzeqXgkX1FK00SuRWn+FTXtngW0AAAAAAAAcO61Tk4d1qgZz0V+VnFbnp3uNGmctFflZxW56d7jRoAAAAAAAAAAACtsbPlGy+fYfqOLJK2xs+UbL59h+o4CyU4iK4ucmdw+ARPQSpOIiuLnJncPgET0AQfQ35AKF96N7RxcRTuhvyAUL70b2ji4gAAAAAAAABmm3L8lMOsXsRfhujVqKypz8CLLRJWTfEa5rYSNXaids0sdboMFyqroTFVeyrQKc6oi1fqG5/NsToHVEWr9Q3P5tidBce94HcYfioN7wO4w/FQCnOqItX6hufzbE6B1RFq/UNz+bYnQXHveB3GH4qDe8DuMPxUApzqiLV+obn82xOgdURav1Dc/m2J0Fx73gdxh+Kg3vA7jD8VAKc6oi1fqG5/NsToHVEWr9Q3P5tidBce94HcYfioN7wO4w/FQCnOqItX6hufzbE6B1RFq/UNz+bYnQXHveB3GH4qDe8DuMPxUApzqiLV+obn82xOgdURav1Dc/m2J0Fx73gdxh+Kg3vA7jD8VAKc6oi1fqG5/NsToHVEWr9Q3P5tidBce94HcYfioN7wO4w/FQCnOqItX6hufzbE6B1RFq/UNz+bYnQXHveB3GH4qDe8DuMPxUApzqiLV+obn82xOgdURav1Dc/m2J0Fx73gdxh+Kg3vA7jD8VAKc6oi1fqG5/NsToHVEWr9Q3P5tidBce94HcYfioN7wO4w/FQCnOqItX6hufzbE6B1RFq/UNz+bYnQXHveB3GH4qDe8DuMPxUApzqiLV+obn82xOgdURav1Dc/m2J0Fx73gdxh+Kg3vA7jD8VAKc6oi1fqG5/NsToHVEWr9Q3P5tidBce94HcYfioN7wO4w/FQCkqxpA2xNUmclodBubXiwHsbnTYnGrVROwe3ooy8zLYL01k3LRpaK6PMP3OKxWuRFiuVM0X7FLS3vA7jD8VD9ta1qZNRGp2kQDkAAAAAAAA4d1qnJw7rVAznor8rOK3PTvcaNM5aK/Kzitz073GjQAAAAAAAAAAAFbY2fKNl8+w/UcWSZ50nLxqluXbbUtGp+7yrp6HGkXsRVV0VGq3UX8XIBoZOIiuLnJncPgET0Ht27Fn49Dk41ThthTkSC10ZjeJrlTah4mLnJncPgET0AQfQ35AKF96N7RxcRTuhvyAUL70b2ji4gAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAABw7rVOTh3WqBnPRX5WcVuene40aZy0WOVnFbnp3uNGgAAAAAAAAAAAPLrlv0WuRJOJVqdAm3yUZI0usRM9zenE5D1AAI3ihKzM7h7XZSTgPjzEWSiMhw2JmrlVOJCSADImDN+YqYf4fyNr8Ddcnd6ueu7I5G62s5V4sl7ZMuHDFXvHV3yqdBokAZ24cMVe8dXfKp0DhwxV7x1d8qnQaJAGduHDFXvHV3yqdA4cMVe8dXfKp0GiQBnbhwxV7x1d8qnQOHDFXvHV3yqdBokAZ24cMVe8dXfKp0DhwxV7x1d8qnQaJAGduHDFXvHV3yqdA4cMVe8dXfKp0GiQBnbhwxV7x1d8qnQOHDFXvHV3yqdBokAZ24cMVe8dXfKp0DhwxV7x1d8qnQaJAGduHDFXvHV3yqdA4cMVe8dXfKp0GiQBnbhwxV7x1d8qnQOHDFXvHV3yqdBokAZ24cMVe8dXfKp0DhwxV7x1d8qnQaJAGduHDFXvHV3yqdA4cMVe8dXfKp0GiQBnbhwxV7x1d8qnQOHDFXvHV3yqdBokAZ24cMVe8dXfKp0DhwxV7x1d8qnQaJAGduHDFXvHV3yqdA4cMVe8dXfKp0GiQBnbhwxV7x1d8qnQOHDFXvHV3yqdBokAZ24cMVe8dXfKp0DhwxV7x1d8qnQaJAGduHDFXvHV3yqdA4cMVe8dXfKp0GiQBnbhwxV7x1d8qnQOHDFXvHV3yqdBokAZ24cMVe8dXfKp0DhwxV7x1d8qnQaJAGduHDFXvHV3yqdA4cMVe8dXfKp0GiQBnbhwxV7x1d8qnQOHDFXvHV3yqdBokAZ24cMVe8dXfKp0Bcb8VFTkOrvlU6DRIAzrokUu6YV03zXrktudoa1ef3zChTCdtE2IvZNFAAAAB//2Q==\" alt=\"Gambar soal\" style=\"display:block;margin:14px auto;width:70%\"><p>Agar lebih menarik, ia akan menambahkan pita berwarna di sekeliling kerajinan tersebut. Jika di sekeliling foto juga akan dihias menggunakan pita, maka panjang pita yang dibutuhkan kakak untuk menghias kerajinan tersebut adalah ... cm.</p>",
    opsi: ["90", "78", "66", "60", "45"], jawaban: 1,
    pembahasan: "<p>Lebar kerajinan $= 3 + 15 + 3 = 21$ cm, sehingga busur atas adalah setengah lingkaran berjari-jari $10{,}5$ cm.</p><p>Panjang busur $= \\frac{1}{2} \\cdot \\frac{22}{7} \\cdot 21 = 33$ cm.</p><p>Keliling kerajinan $= 12 + 12 + 21 + 33 = 78$ cm.</p>" },
  { id: 47, mataPelajaran: "PK", topik: "Bangun Ruang", tingkatKesulitan: "sedang",
    soal: "<p>Sebuah ruangan toko berbentuk balok dengan ukuran 10 m × 6 m × 4 m. Di dekat pintu masuk akan dipasang sekat dan digunakan sebagai fitting room dengan ukuran 2 m × 2 m seperti gambar berikut.</p><img src=\"data:image/jpeg;base64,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\" alt=\"Gambar soal\" style=\"display:block;margin:14px auto;width:80%\"><p>Fitting room (termasuk pintunya) akan diperbarui warna catnya di bagian dalam saja (bukan dinding bagian luar toko). Jika biaya untuk memperbarui warna cat adalah Rp10.000,00/m$^2$, maka biaya total yang diperlukan sama dengan ....</p>",
    opsi: ["Rp240.000,00", "Rp360.000,00", "Rp420.000,00", "Rp480.000,00", "Rp640.000,00"], jawaban: 1,
    pembahasan: "<p>Bagian dalam fitting room: 4 dinding $= 4 \\times (2 \\times 4) = 32$ m$^2$ dan langit-langit $= 2 \\times 2 = 4$ m$^2$, total $36$ m$^2$.</p><p>Biaya $= 36 \\times 10.000 = 360.000$.</p>" },
  { id: 48, mataPelajaran: "PM", topik: "Bangun Ruang", tingkatKesulitan: "sulit",
    soal: "<p>Diketahui kubus $ABCD.EFGH$ dengan volume 64. Jika $X$ titik tengah $CG$ dan $Y$ titik tengah $HB$, maka tentukan Benar atau Salah untuk setiap pernyataan berikut terkait dengan informasi yang diberikan!</p><ul><li>Panjang rusuk kubus lebih dari 4.</li><li>Jarak titik $X$ dan $Y$ sama dengan $2\\sqrt{2}$.</li><li>Jika sudut yang dibentuk oleh garis $XY$ dan $AG$ adalah $\\theta$, maka $\\sin \\theta = \\frac{1}{3}\\sqrt{3}$.</li></ul>",
    opsi: ["Benar, Salah, Benar", "Salah, Benar, Benar", "Benar, Benar, Salah", "Semua benar", "Semua salah"], jawaban: 1,
    pembahasan: "<p>Rusuk $= \\sqrt[3]{64} = 4$ (pernyataan 1 salah).</p><p>Dengan $A(0,0,0)$, $B(4,0,0)$, $C(4,4,0)$, $G(4,4,4)$, $H(0,4,4)$: $X(4,4,2)$ dan $Y(2,2,2)$.</p><p>$XY = \\sqrt{4 + 4 + 0} = 2\\sqrt{2}$ (benar).</p><p>Vektor $XY = (-2,-2,0)$ dan $AG = (4,4,4)$: $\\cos\\theta = \\frac{16}{2\\sqrt{2} \\cdot 4\\sqrt{3}} = \\frac{2}{\\sqrt{6}}$, sehingga $\\sin\\theta = \\sqrt{1 - \\frac{4}{6}} = \\frac{1}{3}\\sqrt{3}$ (benar).</p>" },
  { id: 49, mataPelajaran: "PM", topik: "Transformasi Geometri", tingkatKesulitan: "sulit",
    soal: "<p>Diberikan matriks transformasi $T_1 = \\begin{pmatrix} 1 & p-4 \\\\ p+1 & -5 \\end{pmatrix}$. Titik $A(1,-1)$ dilakukan transformasi $T_1$ menghasilkan titik $A'(4,7)$. Titik $B(x,y)$ ditransformasikan dengan matriks $T_1$ menghasilkan $B'(-6,-10)$.</p><p>Pilihlah semua pernyataan berikut yang benar! Jawaban benar lebih dari satu.</p>",
    opsi: ["Nilai $p$ sama dengan $-1$.", "Koordinat titik $B$ adalah $(0, 2)$.", "Nilai dari $x - y$ lebih dari nol.", "Hasil transformasi titik $(-2, 4)$ oleh $T_1$ adalah $(-14, -24)$.", "Jika $T_2$ adalah transformasi pencerminan terhadap sumbu-$y$, maka bayangan titik $B$ oleh transformasi $T_2 \\circ T_1$ adalah $(6, -10)$."], jawaban: [1, 3, 4],
    pembahasan: "<p>Dari $A \\to A'$: $1 \\cdot 1 + (p-4)(-1) = 4 \\Rightarrow p = 1$, sehingga $T_1 = \\begin{pmatrix} 1 & -3 \\\\ 2 & -5 \\end{pmatrix}$ (A salah).</p><p>Untuk $B$: $x - 3y = -6$ dan $2x - 5y = -10$, diperoleh $y = 2$, $x = 0$, jadi $B(0,2)$ (B benar).</p><p>$x - y = -2$, tidak lebih dari nol (C salah).</p><p>$T_1(-2,4) = (-2-12,\\ -4-20) = (-14,-24)$ (D benar).</p><p>$T_1(B) = (-6,-10)$, lalu dicerminkan terhadap sumbu-$y$ menjadi $(6,-10)$ (E benar).</p>" },
  { id: 50, mataPelajaran: "PM", topik: "Transformasi Geometri", tingkatKesulitan: "sedang",
    soal: "<p>Sebuah titik dengan koordinat $(x, 2)$ dirotasi sebesar $270^\\circ$ berlawanan arah jarum jam dengan pusat $O(0, 0)$ menghasilkan titik dengan koordinat $(2, y)$. Nilai dari $x^2 + y^2 + 2xy$ sama dengan ....</p>",
    opsi: ["0", "1", "2", "3", "4"], jawaban: 0,
    pembahasan: "<p>Rotasi $270^\\circ$ berlawanan arah jarum jam: $(x, y) \\to (y, -x)$.</p><p>Jadi $(x, 2) \\to (2, -x)$, sehingga $y = -x$.</p><p>Maka $x^2 + y^2 + 2xy = (x + y)^2 = 0$.</p>" },
  { id: 51, mataPelajaran: "PK", topik: "Statistika", tingkatKesulitan: "mudah",
    soal: "<p>Hasil panen 3 jenis buah (dalam kg) di suatu perkebunan selama satu semester pada tahun 2025 ditunjukkan pada diagram berikut.</p><img src=\"data:image/jpeg;base64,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\" alt=\"Gambar soal\" style=\"display:block;margin:14px auto;width:100%\"><p>Pada bulan apakah buah A diprediksi sedang musim di antara buah yang lainnya (memiliki hasil panen yang paling banyak)?</p><p>Pilihlah semua jawaban benar! Jawaban benar lebih dari satu.</p>",
    opsi: ["Januari", "Februari", "Maret", "April", "Mei"], jawaban: [1, 2],
    pembahasan: "<p>Buah A paling banyak pada Februari (A 550, B 500, C 100) dan Maret (A 500, B 350, C 350).</p><p>Januari dan April bukan, karena Januari B tertinggi (400) dan April C tertinggi (500).</p><p>Mei juga bukan, karena C tertinggi (600).</p>" },
  { id: 52, mataPelajaran: "PK", topik: "Perbandingan", tingkatKesulitan: "sulit",
    soal: "<p>Suatu perusahaan menyiapkan sebanyak 2.000 paket bingkisan lebaran untuk para karyawannya. Perusahaan menyediakan 3 paket bingkisan, yaitu Paket 1, Paket 2, dan Paket 3. Rasio banyaknya tiap paket, yaitu P<sub>1</sub> : P<sub>2</sub> : P<sub>3</sub> = 8 : 9 : 8. Untuk penyaluran bingkisan Paket 2 ke setiap divisi adalah sebagai berikut.</p><table><thead><tr><th>Divisi</th><th>Persentase</th></tr></thead><tbody><tr><td>Divisi A</td><td>25%</td></tr><tr><td>Divisi B</td><td>40%</td></tr><tr><td>Divisi C</td><td>35%</td></tr></tbody></table><p>Pada saat pengemasan bingkisan, ternyata terdapat kesalahan pencatatan sehingga ada 20 Paket 3 yang tercatat sebagai Paket 2. Tentukan Benar atau Salah untuk setiap pernyataan berikut terkait dengan informasi yang diberikan tersebut setelah koreksi data!</p><ul><li>Banyaknya Paket 3 yang disiapkan adalah 660 paket.</li><li>Paket 2 yang diterima Divisi B sebanyak 280 paket.</li><li>Banyaknya Paket 2 yang diterima Divisi C adalah 235 paket.</li></ul>",
    opsi: ["Benar, Salah, Benar", "Salah, Salah, Benar", "Semua benar", "Salah, Benar, Salah", "Benar, Benar, Salah"], jawaban: 4,
    pembahasan: "<p>Satu bagian $= \\frac{2.000}{25} = 80$, sehingga semula $P_1 = 640$, $P_2 = 720$, $P_3 = 640$.</p><p>Setelah koreksi, 20 paket dipindahkan dari Paket 2 ke Paket 3: $P_2 = 700$ dan $P_3 = 660$ (pernyataan 1 benar).</p><p>Divisi B: $40\\% \\times 700 = 280$ (benar).</p><p>Divisi C: $35\\% \\times 700 = 245$, bukan 235 (salah).</p>" },
  { id: 53, mataPelajaran: "PK", topik: "Statistika", tingkatKesulitan: "sedang",
    soal: "<p>Diberikan data sebagai berikut.</p><p>$7, 16, 8, 13, A, 11, 10, 12, 15, 8$</p><p>Jika rata-rata data tersebut adalah 11 dan mediannya sama dengan $B$, maka nilai $A + B$ adalah ...</p>",
    opsi: ["10", "10,5", "20", "20,5", "25"], jawaban: 3,
    pembahasan: "<p>Jumlah 10 data $= 10 \\times 11 = 110$.</p><p>Jumlah 9 data yang diketahui $= 100$, jadi $A = 10$.</p><p>Data terurut: $7, 8, 8, 10, 10, 11, 12, 13, 15, 16$, median $= \\frac{10 + 11}{2} = 10{,}5 = B$.</p><p>Maka $A + B = 20{,}5$.</p>" },
  { id: 54, mataPelajaran: "PM", topik: "Kaidah Pencacahan", tingkatKesulitan: "sedang",
    soal: "<p>Enam pengurus OSIS di SMA Bahagia akan melakukan foto bersama untuk buku tahunan. Pengurus OSIS tersebut terdiri atas 2 siswa laki-laki dan 4 siswa perempuan (2 siswa memakai hijab dan 2 siswa lainnya tidak). Ketentuan barisan sesi foto tersebut adalah sebagai berikut.</p><ul><li>Dua siswa laki-laki selalu berada di ujung barisan (paling kanan dan paling kiri).</li><li>Siswa perempuan yang memakai hijab selalu berdampingan.</li><li>Siswa perempuan yang tidak memakai hijab selalu berdampingan.</li></ul><p>Banyak kemungkinan susunan foto tersebut adalah ...</p>",
    opsi: ["8", "16", "18", "24", "36"], jawaban: 1,
    pembahasan: "<p>Dua siswa laki-laki di ujung: $2! = 2$ cara.</p><p>Empat posisi tengah diisi dua pasang yang saling berdampingan: urutan dua blok (hijab dan tidak hijab) $2!$, susunan dalam blok hijab $2!$, dan dalam blok tidak hijab $2!$, yaitu $2 \\times 2 \\times 2 = 8$ cara.</p><p>Total $2 \\times 8 = 16$.</p>" },
  { id: 55, mataPelajaran: "PM", topik: "Peluang", tingkatKesulitan: "sedang",
    soal: "<p>Sebuah kotak pensil berisi 3 spidol merah, 3 spidol hitam, dan 4 spidol biru. Dari dalam kotak pensil akan diambil 3 spidol sekaligus secara acak. Jika peluang terambil 2 spidol biru dan 1 spidol merah adalah $\\frac{a}{b}$, maka nilai $a + \\frac{b}{5}$ sama dengan ...</p>",
    opsi: ["5", "6", "7", "10", "20"], jawaban: 2,
    pembahasan: "<p>Banyak cara mengambil 3 dari 10 spidol: $\\binom{10}{3} = 120$.</p><p>Cara mengambil 2 biru dan 1 merah: $\\binom{4}{2} \\cdot \\binom{3}{1} = 6 \\times 3 = 18$.</p><p>Peluang $= \\frac{18}{120} = \\frac{3}{20}$, jadi $a = 3$ dan $b = 20$.</p><p>Nilai $a + \\frac{b}{5} = 3 + 4 = 7$.</p>" },
  {"id":56,"tipe":"isian","mataPelajaran":"PK","topik":"Aljabar","tingkatKesulitan":"sedang","soal":"<p>Jika $3x + 5 = 29$, maka nilai dari $x^2 - 4x$ adalah ...</p>","opsi":[],"jawaban":32,"pembahasan":"<p>Dari $3x + 5 = 29$ diperoleh $3x = 24$, sehingga $x = 8$.</p><p>Maka $x^2 - 4x = 8^2 - 4 \\cdot 8 = 64 - 32 = 32$.</p>"},
  {"id":57,"tipe":"isian","mataPelajaran":"PM","topik":"Barisan dan Deret","tingkatKesulitan":"sedang","soal":"<p>Pada barisan aritmetika, suku ke-3 adalah $11$ dan suku ke-7 adalah $27$. Suku ke-10 barisan tersebut adalah ...</p>","opsi":[],"jawaban":39,"pembahasan":"<p>$U_7 - U_3 = 4b = 16$, sehingga beda $b = 4$.</p><p>Suku pertama $a = U_3 - 2b = 11 - 8 = 3$.</p><p>Maka $U_{10} = a + 9b = 3 + 36 = 39$.</p>"},
  {"id":58,"tipe":"kompleks","mataPelajaran":"PK","topik":"Fungsi","tingkatKesulitan":"sedang","soal":"<p>Diberikan fungsi $f(x) = x^2 - 4x + 3$.</p><p>Pilihlah semua pernyataan yang benar!</p>","opsi":["$f(0) = 3$","Grafik $f$ memotong sumbu X di $x = 1$ dan $x = 3$","Nilai minimum $f(x)$ adalah $-1$","Sumbu simetri grafik $f$ adalah $x = -2$","$f(x) > 0$ untuk semua bilangan real $x$"],"jawaban":[0,1,2],"pembahasan":"<p>A benar: $f(0) = 3$.</p><p>B benar: $f(x) = (x-1)(x-3)$, sehingga memotong sumbu X di $x = 1$ dan $x = 3$.</p><p>C benar dan D salah: sumbu simetri $x = -\\frac{b}{2a} = 2$, dan nilai minimumnya $f(2) = 4 - 8 + 3 = -1$.</p><p>E salah: karena $f(2) = -1 < 0$.</p>"},
  {"id":59,"tipe":"kompleks","mataPelajaran":"PK","topik":"Persen","tingkatKesulitan":"sedang","soal":"<p>Harga sebuah barang adalah Rp200.000. Toko memberi diskon 20%, lalu diskon tambahan 10% dari harga setelah diskon pertama.</p><p>Pilihlah semua pernyataan yang benar!</p>","opsi":["Harga setelah diskon pertama adalah Rp160.000.","Diskon tambahan bernilai Rp20.000.","Harga akhir barang adalah Rp144.000.","Total potongan harga sama dengan 28% dari harga awal.","Total potongan harga sama dengan 30% dari harga awal."],"jawaban":[0,2,3],"pembahasan":"<p>Setelah diskon 20%, harga menjadi $0{,}8 \\times 200.000 = 160.000$ (A benar).</p><p>Diskon tambahan $10\\% \\times 160.000 = 16.000$, bukan 20.000 (B salah).</p><p>Harga akhir $160.000 - 16.000 = 144.000$ (C benar).</p><p>Total potongan $200.000 - 144.000 = 56.000$, yaitu $\\frac{56.000}{200.000} \\times 100\\% = 28\\%$ (D benar, E salah).</p>"}
];

// ---------- Soal bawaan dari server (Supabase: tabel soal_default) ----------
// SOAL_BAWAAN di atas hanya cadangan (dipakai bila server tidak terjangkau dan belum ada cache).
// Sumber utama: tabel soal_default, yang hanya bisa diubah admin (lihat supabase_soal_default.sql).
let SOAL = (() => {
  try {
    const c = JSON.parse(localStorage.getItem('utbk_soal_default'));
    if (c && Array.isArray(c.soal)) return c.soal;
  } catch (e) {}
  return SOAL_BAWAAN.map((s) => ({ ...s, id: String(s.id) }));
})();
// JSON dengan urutan kunci tetap, supaya perbandingan tidak terkecoh urutan kunci jsonb
function kanon(o) {
  if (Array.isArray(o)) return '[' + o.map(kanon).join(',') + ']';
  if (o && typeof o === 'object') {
    return '{' + Object.keys(o).sort().filter((k) => o[k] !== undefined).map((k) => JSON.stringify(k) + ':' + kanon(o[k])).join(',') + '}';
  }
  return JSON.stringify(o);
}
const sinId = (s) => { const { id, folderId, ...d } = s; return d; };
function statusAdmin(teks, err) {
  ['pesan-admin', 'pesan-form', 'pesan-bank'].forEach((k) => {
    const p = $(k);
    if (!p) return;
    p.textContent = teks;
    p.className = 'pesan ' + (err ? 'err' : 'ok');
  });
}
const DefaultSoal = {
  urutan: {},            // id -> urutan di server
  asli: {},              // id -> isi terakhir yang ada di server (bentuk kanonik)
  antrean: Promise.resolve(),
  muatTerbatas: false,
  jumlahMuatTerbatas: 0,
  dimuatPada: 0,
  simpanCache() {
    // Jangan menimpa cache lengkap dengan subset yang sedang dibuka admin.
    if (this.muatTerbatas) return;
    try { localStorage.setItem('utbk_soal_default', JSON.stringify({ soal: SOAL })); } catch (e) {}
  },
  async hitung() {
    const token = await tokenAktif();
    const headers = { apikey: SB_KEY, Prefer: 'count=exact', Range: '0-0', 'Range-Unit': 'items' };
    if (token) headers.Authorization = 'Bearer ' + token;
    const r = await fetch(SB_URL + '/rest/v1/soal_default?select=id', { method: 'HEAD', headers });
    if (!r.ok) throw new Error('Jumlah soal dari server tidak dapat diperiksa.');
    const rentang = r.headers.get('content-range') || '';
    const teksTotal = rentang.split('/').pop();
    const total = Number(teksTotal);
    if (!teksTotal || teksTotal === '*' || !Number.isFinite(total)) throw new Error('Server tidak mengirim jumlah soal yang valid.');
    return total;
  },
  // Muat hanya N soal yang paling baru ditambahkan (urutan tertinggi).
  async muatTerbaru(jumlah) {
    const n = Math.max(0, Math.floor(Number(jumlah) || 0));
    const halaman = n ? await rest(
      `soal_default?select=id,urutan,data&order=urutan.desc,id.desc&limit=${n}`,
      { public: true }
    ) : [];
    if (!Array.isArray(halaman)) throw new Error('Respons server soal_default tidak valid.');
    const terbaru = halaman.reverse();
    this.urutan = {};
    this.asli = {};
    SOAL = terbaru.map((r) => {
      const s = { ...r.data, id: String(r.id) };
      this.urutan[s.id] = r.urutan;
      this.asli[s.id] = kanon(sinId(s));
      return s;
    });
    this.muatTerbatas = true;
    this.jumlahMuatTerbatas = n;
  },
 // Ambil semua soal bawaan dari server secara bertahap
  async muat() {
    const semua = [];
    const ukuranHalaman = 500;
    let offset = 0;

    while (true) {
      const halaman = await rest(
        `soal_default?select=id,urutan,data&order=urutan.asc,id.asc&limit=${ukuranHalaman}&offset=${offset}`,
        { public: true }
      );

      if (!Array.isArray(halaman)) {
        throw new Error('Respons server soal_default tidak valid.');
      }

      semua.push(...halaman);

      if (halaman.length < ukuranHalaman) break;

      offset += halaman.length;
    }

    this.urutan = {};
    this.asli = {};
    this.muatTerbatas = false;
    this.jumlahMuatTerbatas = 0;

    SOAL = semua.map((r) => {
      const s = { ...r.data, id: String(r.id) };
      this.urutan[s.id] = r.urutan;
      this.asli[s.id] = kanon(sinId(s));
      return s;
    });

    this.dimuatPada = Date.now();
    this.simpanCache();
    window.dispatchEvent(new CustomEvent('nalarine:default-bank-updated', { detail: { soal: SOAL } }));
  },

  // Kirim perubahan (tambah/ubah/hapus) ke server, satu per satu agar berurutan
  kirim() {
    statusAdmin('Menyimpan ke server...', false);
    this.antrean = this.antrean.then(() => this._kirim()).then(
      () => statusAdmin('Tersimpan di server. Pengguna lain akan melihatnya saat membuka ulang aplikasi.', false),
      (e) => statusAdmin('Gagal menyimpan ke server: ' + e.message + ' (coba lagi, atau klik "Muat ulang dari server").', true)
    );
  },
  async _kirim() {
    const ada = new Set(SOAL.map((s) => s.id));
    const hapus = Object.keys(this.asli).filter((id) => !ada.has(id));
    let u = Math.max(0, ...Object.values(this.urutan));
    const naik = [];
    SOAL.forEach((s) => {
      const d = sinId(s);
      const k = kanon(d);
      if (this.asli[s.id] === k) return;
      if (!(s.id in this.urutan)) this.urutan[s.id] = ++u;
      naik.push({ id: s.id, urutan: this.urutan[s.id], data: d, diperbarui_pada: new Date().toISOString(), _k: k });
    });
    if (naik.length) {
      await rest('soal_default?on_conflict=id', {
        method: 'POST', prefer: 'resolution=merge-duplicates,return=minimal',
        body: naik.map(({ _k, ...baris }) => baris)
      });
      naik.forEach((b) => (this.asli[b.id] = b._k));
    }
    if (hapus.length) {
      const daftar = hapus.map((id) => '"' + id.replace(/"/g, '') + '"').join(',');
      await rest('soal_default?id=in.(' + encodeURIComponent(daftar) + ')', { method: 'DELETE', prefer: 'return=minimal' });
      hapus.forEach((id) => { delete this.asli[id]; delete this.urutan[id]; });
    }
    this.simpanCache();
  }
};
// Muat soal bawaan terbaru dan segarkan tampilan (dipakai semua pengguna saat aplikasi dibuka)
async function segarkanSoalBawaan(paksa = false) {
  const sedangLogin = /access_token=/.test(location.hash) || sessionStorage.getItem('pytago_google_login_pending') === '1';
  if (modeAdmin || (!paksa && (AkunApp.sesi() || sedangLogin))) return;
  try { await DefaultSoal.muat(); }
  catch (e) {
    console.warn('Soal bawaan dari server tidak terambil, memakai cache/cadangan:', e);
    window.dispatchEvent(new Event('nalarine:default-bank-error'));
    return;
  }
  buatDatalist();
  renderPilihSumber({ pertahankanPilihan: document.body.dataset.hal === 'setup' });
  renderBeranda();
  renderSemuaBank();
}

// Untuk akun admin, pemuatan bank bawaan ditunda sampai halaman Atur Sesi dibuka.
// Ini menjaga mode editor admin tetap memuat subset sesuai pilihan admin, tetapi
// halaman latihan tetap memperoleh data server yang lengkap dan jumlah subtopik yang akurat.
let _muatSoalBawaanSetup = null;
async function pastikanSoalBawaanUntukSetup() {
  if (modeAdmin) return true;
  // Tunggu pemuatan yang sudah berlangsung sebelum mengecek batas refresh.
  if (_muatSoalBawaanSetup) return _muatSoalBawaanSetup;
  // Refresh paling sering sekali dalam 15 detik.
  if (Date.now() - (DefaultSoal.dimuatPada || 0) < 15000) return true;

  _muatSoalBawaanSetup = (async () => {
    try {
      await DefaultSoal.muat();
      if (document.body.dataset.hal === 'setup' && !modeAdmin) {
        // Muat ulang bank tanpa menghapus pilihan filter yang sedang diatur pengguna.
        buatTopik({ pertahankanPilihan: true });
        hitungSoal();
      }
      return true;
    } catch (err) {
      console.warn('Soal bawaan gagal dimuat untuk Atur Sesi:', err);
      const info = $('info-soal');
      if (info) {
        info.textContent = 'Soal bawaan belum berhasil dimuat dari server. Periksa koneksi lalu buka ulang Atur Sesi.';
        info.hidden = false;
        info.style.display = '';
      }
      return false;
    } finally {
      _muatSoalBawaanSetup = null;
    }
  })();

  return _muatSoalBawaanSetup;
}

// Segarkan sumber soal sebelum menghitung cakupan Jelajahi Materi.
// Mode admin sengaja memakai subset soal terbaru untuk editor; pertahankan batas itu,
// tetapi ambil ulang subsetnya agar soal yang baru masuk Supabase tidak tertinggal di cache.
window.muatUlangSoalUntukMateri = async function () {
  try {
    if (modeAdmin && DefaultSoal.muatTerbatas) {
      await DefaultSoal.muatTerbaru(Math.max(100, DefaultSoal.jumlahMuatTerbatas || 100));
      DefaultSoal.dimuatPada = Date.now();
    } else {
      await DefaultSoal.muat();
    }
    if (window._mt && typeof window._mt === 'function') window._mt().reset();
    return true;
  } catch (err) {
    console.warn('Penyegaran soal untuk Jelajahi Materi gagal:', err);
    if (window._mt && typeof window._mt === 'function') window._mt().reset();
    return false;
  }
};

// ---------- Akun & sinkronisasi (Supabase) ----------
const SB_URL = String(window.PYTAGO_RUNTIME_CONFIG?.supabaseUrl || '').replace(/\/+$/, '');
const SB_KEY = String(window.PYTAGO_RUNTIME_CONFIG?.supabaseAnonKey || '');
// Data yang ikut disimpan ke akun: kunci lokal -> kunci di tabel data_pengguna
const SYNC = {
  utbk_testing_stats: 'statistik',
  utbk_bank_custom: 'bank_soal',
  utbk_bank_folder: 'bank_folder',
  utbk_pilihan_stat: 'pilihan_stat',
  utbk_pengaturan: 'pengaturan',
  pytago_koleksi_soal: 'koleksi_soal'
};
// Riwayat dikirim terpisah: kalau server menolaknya, data lain tetap tersinkron
const SYNC_OPSIONAL = { utbk_riwayat: 'riwayat', utbk_riwayat_sesi: 'riwayat_sesi', utbk_onboarding: 'onboarding', utbk_avatar: 'avatar' };
// Semua data milik akun yang tersimpan di browser ini. Harus dibersihkan saat keluar atau ganti akun,
// kalau tidak, data akun sebelumnya tercampur ke akun berikutnya.
// ---------- Avatar profil ----------
const AVATAR_DI_AKUN = false; // ubah ke true setelah kolom "avatar" ditambahkan di tabel profiles (lihat catatan)
const AVATAR_PRESET = [
  { id: 'a1', bg: '#dbeafe', kulit: '#f1c9a5', rambut: 'pendek', warnaRambut: '#1f2937', baju: '#2563eb' },
  { id: 'a2', bg: '#fde68a', kulit: '#c68c63', rambut: 'keriting', warnaRambut: '#111827', baju: '#0f172a', aksesori: 'kacamata' },
  { id: 'a3', bg: '#fbcfe8', kulit: '#f1c9a5', rambut: 'bob', warnaRambut: '#3b2a24', baju: '#be185d', aksesori: 'headphone' },
  { id: 'a4', bg: '#bbf7d0', kulit: '#8d5a3c', rambut: 'pendek', warnaRambut: '#111827', baju: '#0f766e', aksesori: 'topi' },
  { id: 'a5', bg: '#e9d5ff', kulit: '#f1c9a5', rambut: 'hijab', warnaRambut: '#7c3aed', baju: '#4c1d95' },
  { id: 'a6', bg: '#fed7aa', kulit: '#d9a074', rambut: 'cepol', warnaRambut: '#1f2937', baju: '#9a3412', aksesori: 'kacamata' },
  { id: 'a7', bg: '#c7d2fe', kulit: '#e6b894', rambut: 'beanie', warnaRambut: '#1e293b', baju: '#475569' },
  { id: 'a8', bg: '#99f6e4', kulit: '#8d5a3c', rambut: 'hijab', warnaRambut: '#115e59', baju: '#134e4a', aksesori: 'kacamata' }
];
function svgAvatar(a) {
  const k = a.kulit, r = a.warnaRambut, h = a.rambut;
  let belakang = '', depan = '';
  if (h === 'keriting') belakang = `<circle cx="50" cy="38" r="25" fill="${r}"/>`;
  if (h === 'bob') belakang = `<path d="M30 48c-2-20 6-32 20-32s22 12 20 32c0 10-2 18-4 24H34c-2-6-4-14-4-24z" fill="${r}"/>`;
  if (h === 'cepol') belakang = `<circle cx="50" cy="17" r="8" fill="${r}"/>`;
  if (h === 'hijab') belakang = `<path d="M24 54c-2-26 10-38 26-38s28 12 26 38c0 12-4 20-8 26H32c-4-6-8-14-8-26z" fill="${r}"/>`;
  if (h === 'pendek' || h === 'cepol') depan = `<path d="M33 44c-1-16 8-25 17-25s18 9 17 25c-3-7-8-11-17-11s-14 4-17 11z" fill="${r}"/>`;
  if (h === 'keriting') depan = `<path d="M33 42c0-12 7-18 17-18s17 6 17 18c-4-6-9-9-17-9s-13 3-17 9z" fill="${r}"/>`;
  if (h === 'bob') depan = `<path d="M33 42c4-8 10-11 17-11s13 3 17 11c-6-3-11-5-17-5s-11 2-17 5z" fill="${r}"/>`;
  if (h === 'beanie') depan = `<path d="M33 44c0-4 1-6 3-8h28c2 2 3 4 3 8-4-3-9-4-17-4s-13 1-17 4z" fill="#3b2a24"/><path d="M33 38c0-14 8-21 17-21s17 7 17 21z" fill="${r}"/><rect x="31" y="35" width="38" height="7" rx="3.5" fill="#f8fafc"/>`;
  const wajah = h === 'hijab'
    ? `<ellipse cx="50" cy="49" rx="14" ry="16" fill="${k}"/>`
    : `<rect x="44" y="60" width="12" height="14" rx="5" fill="${k}"/><ellipse cx="50" cy="46" rx="17" ry="19" fill="${k}"/>`;
  const mata = `<circle cx="43.5" cy="48" r="1.9" fill="#1f2937"/><circle cx="56.5" cy="48" r="1.9" fill="#1f2937"/><path d="M45 56.5q5 4 10 0" fill="none" stroke="#1f2937" stroke-width="1.8" stroke-linecap="round"/>`;
  let aks = '';
  if (a.aksesori === 'kacamata') aks = `<g fill="none" stroke="#1f2937" stroke-width="1.8"><circle cx="43.5" cy="48" r="6.5"/><circle cx="56.5" cy="48" r="6.5"/><path d="M50 48h0"/></g>`;
  if (a.aksesori === 'headphone') aks = `<path d="M31 46c0-18 8-26 19-26s19 8 19 26" fill="none" stroke="#1f2937" stroke-width="4" stroke-linecap="round"/><rect x="27" y="43" width="7" height="14" rx="3.5" fill="#1f2937"/><rect x="66" y="43" width="7" height="14" rx="3.5" fill="#1f2937"/>`;
  if (a.aksesori === 'topi') aks = `<path d="M32 40c0-13 8-20 18-20s18 7 18 20z" fill="#1f2937"/><path d="M30 40h40c0 2-3 3-6 3H36c-3 0-6-1-6-3z" fill="#334155"/>`;
  const baju = h === 'hijab'
    ? `<path d="M10 100c0-24 18-30 40-30s40 6 40 30z" fill="${a.baju}"/><path d="M22 100c0-14 10-22 28-22s28 8 28 22z" fill="${r}"/>`
    : `<path d="M10 100c0-24 18-30 40-30s40 6 40 30z" fill="${a.baju}"/>`;
  return `<svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg" aria-hidden="true"><rect width="100" height="100" fill="${a.bg}"/>${belakang}${baju}${wajah}${mata}${depan}${aks}</svg>`;
}

function avatarTersimpan() {
  try {
    const a = JSON.parse(localStorage.getItem('utbk_avatar'));
    if (a && a.tipe === 'preset' && AVATAR_PRESET.some((x) => x.id === a.id)) return a;
    if (a && a.tipe === 'foto' && /^data:image\/jpeg;base64,[A-Za-z0-9+\/=]+$/.test(a.data || '')) return a;
  } catch (e) {}
  return null;
}
function avatarIsi(nama) {
  const a = avatarTersimpan();
  if (a && a.tipe === 'preset') return svgAvatar(AVATAR_PRESET.find((x) => x.id === a.id));
  if (a && a.tipe === 'foto') return `<img src="${a.data}" alt="">`;
  return esc((nama || '?').charAt(0).toUpperCase());
}
async function simpanAvatar(a) {
  // Saat sudah masuk, "tanpa avatar" disimpan sebagai penanda supaya ikut tersinkron ke akun (kalau dihapus saja, avatar lama dari akun muncul lagi)
  try { if (a) localStorage.setItem('utbk_avatar', JSON.stringify(a)); else if (AkunApp.sesi()) localStorage.setItem('utbk_avatar', JSON.stringify({ tipe: 'kosong' })); else localStorage.removeItem('utbk_avatar'); }
  catch (e) { return false; }
  const prev = $('pf-av-prev');
  if (prev) prev.innerHTML = avatarIsi($('pf-nama') ? $('pf-nama').value.trim() : '');
  document.querySelectorAll('.pilih-av').forEach((b) => b.classList.toggle('aktif', !!a && a.tipe === 'preset' && b.dataset.av === a.id));
  renderSalam();
  if (AVATAR_DI_AKUN && AkunApp.sesi()) { try { await pushProfil(); } catch (e) {} }
  if (AkunApp.sesi()) sinkron().catch(() => {}); // simpan ke akun sekarang, jangan menunggu logout
  return true;
}
function pilihanAvatarHTML() {
  const a = avatarTersimpan();
  return `<p class="label">Foto profil</p>
    <div class="av-baris"><div class="avatar" id="pf-av-prev">${avatarIsi((ProfilApp.ambil() || {}).nama)}</div>
      <div style="display:flex;gap:8px;flex-wrap:wrap">
        <button class="btn btn-secondary btn-kecil" type="button" data-av-galeri="1">Pilih dari galeri</button>
        <button class="btn btn-secondary btn-kecil" type="button" data-av-hapus="1">Pakai inisial</button>
      </div></div>
    <div class="pilih-avatar">${AVATAR_PRESET.map((x) => `<button type="button" class="pilih-av${a && a.tipe === 'preset' && a.id === x.id ? ' aktif' : ''}" data-av="${x.id}" aria-label="Avatar ${x.id.slice(1)}">${svgAvatar(x)}</button>`).join('')}</div>
    <input type="file" id="pf-foto" accept="image/*" hidden>
    <p class="pesan" id="pesan-avatar"></p>`;
}
// Foto dari galeri dipotong persegi dan dikecilkan ke 256 px supaya ringan disimpan
function ubahFotoJadiAvatar(file) {
  return new Promise((ok, gagal) => {
    const url = URL.createObjectURL(file), img = new Image();
    img.onload = () => {
      const sisi = Math.min(img.naturalWidth, img.naturalHeight), c = document.createElement('canvas');
      c.width = c.height = 256;
      c.getContext('2d').drawImage(img, (img.naturalWidth - sisi) / 2, (img.naturalHeight - sisi) / 2, sisi, sisi, 0, 0, 256, 256);
      URL.revokeObjectURL(url);
      ok(c.toDataURL('image/jpeg', 0.82));
    };
    img.onerror = () => { URL.revokeObjectURL(url); gagal(new Error('Format foto tidak didukung. Coba JPG atau PNG.')); };
    img.src = url;
  });
}

const KUNCI_DATA_AKUN = [...Object.keys(SYNC), ...Object.keys(SYNC_OPSIONAL), 'utbk_profil', 'utbk_avatar', 'utbk_sesi_dimigrasi', 'utbk_onboarding_lokal', 'utbk_sesi_aktif'];
function bersihkanDataAkunLokal() {
  KUNCI_DATA_AKUN.concat('utbk_pemilik').forEach((k) => { try { localStorage.removeItem(k); } catch (e) {} });
  terakhirDikirim = {};
  DETIK_PER_SOAL = PengaturanApp.ambil().waktuPerSoal;
}
let terakhirDikirim = {}; // isi terakhir yang sudah dikirim, supaya tidak mengirim ulang yang sama
const AkunApp = {
  KEY: 'utbk_sesi',
  sesi() { try { return JSON.parse(localStorage.getItem(this.KEY)) || null; } catch (e) { return null; } },
  simpan(s) { try { localStorage.setItem(this.KEY, JSON.stringify(s)); } catch (e) {} },
  hapus() { try { localStorage.removeItem(this.KEY); } catch (e) {} }
};
function simpanSesiDariRespon(j, email) {
  AkunApp.simpan({
    access_token: j.access_token,
    refresh_token: j.refresh_token,
    expires_at: Date.now() + (j.expires_in || 3600) * 1000,
    user_id: j.user.id,
    email
  });
}
let konfirmasiPendaftaranAkhir = false;
async function authReq(path, body, token) {
  if (path === 'signup' && !konfirmasiPendaftaranAkhir) {
    throw new Error('Pendaftaran hanya dapat dikirim dari tombol Buat Akun di langkah terakhir.');
  }
  const headers = { apikey: SB_KEY, 'Content-Type': 'application/json' };
  if (token) headers.Authorization = 'Bearer ' + token;
  const r = await fetch(SB_URL + '/auth/v1/' + path, { method: 'POST', headers, body: JSON.stringify(body || {}) });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(j.msg || j.error_description || j.message || 'Permintaan gagal');
  return j;
}
// Satu proses refresh untuk seluruh permintaan dalam tab ini.
// Supabase merotasi refresh token; refresh paralel dengan token lama dapat
// membuat permintaan lain menerima "Invalid Refresh Token: Refresh Token Not Found".
let refreshTokenAktifPromise = null;
async function tokenAktif() {
  const sesiAwal = AkunApp.sesi();
  if (!sesiAwal) return null;
  if (Date.now() < Number(sesiAwal.expires_at || 0) - 60000) return sesiAwal.access_token;

  if (!refreshTokenAktifPromise) {
    refreshTokenAktifPromise = (async () => {
      // Refresh token Supabase hanya boleh dipakai sekali. Kunci Web Locks
      // menyerialisasi refresh dari beberapa tab pada browser/perangkat yang sama.
      const refreshDiDalamKunci = async () => {
        // Baca ulang setelah memperoleh kunci. Tab lain mungkin sudah lebih dulu
        // memutar refresh token dan menyimpan pasangan token yang baru.
        const sesiTerkini = AkunApp.sesi();
        if (!sesiTerkini) return null;
        if (Date.now() < Number(sesiTerkini.expires_at || 0) - 60000) {
          return sesiTerkini.access_token;
        }
        if (!sesiTerkini.refresh_token) {
          throw new Error('Sesi login tidak memiliki refresh token. Silakan masuk kembali.');
        }

        try {
          const j = await authReq('token?grant_type=refresh_token', {
            refresh_token: sesiTerkini.refresh_token
          });
          if (!j || !j.access_token || !j.refresh_token) {
            throw new Error('Supabase tidak mengembalikan pasangan token yang lengkap.');
          }

          // Jangan menimpa token lebih baru yang disimpan oleh proses lain.
          const setelahRefresh = AkunApp.sesi();
          if (setelahRefresh &&
              setelahRefresh.refresh_token !== sesiTerkini.refresh_token &&
              Date.now() < Number(setelahRefresh.expires_at || 0)) {
            return setelahRefresh.access_token;
          }
          simpanSesiDariRespon(j, sesiTerkini.email);
          return j.access_token;
        } catch (error) {
          let sesiTersimpan = AkunApp.sesi();
          // Android WebView/browser tertentu tidak selalu menyediakan Web Locks.
          // Beri waktu singkat agar tab/konteks lain selesai menyimpan hasil rotasi.
          const refreshDitolak = /invalid refresh token|refresh token not found|refresh token.*(invalid|revoked)/i
            .test(String(error && error.message || error));
          if (refreshDitolak) {
            for (let percobaan = 0; percobaan < 4; percobaan++) {
              sesiTersimpan = AkunApp.sesi();
              if (sesiTersimpan &&
                  sesiTersimpan.refresh_token !== sesiTerkini.refresh_token &&
                  Date.now() < Number(sesiTersimpan.expires_at || 0)) {
                return sesiTersimpan.access_token;
              }
              await new Promise((resolve) => setTimeout(resolve, 180));
            }
          }

          // Bila tab lain sudah menyimpan hasil rotasi, pakai token terbarunya.
          sesiTersimpan = AkunApp.sesi();
          if (sesiTersimpan &&
              sesiTersimpan.refresh_token !== sesiTerkini.refresh_token &&
              Date.now() < Number(sesiTersimpan.expires_at || 0)) {
            return sesiTersimpan.access_token;
          }
          // Access token yang belum kedaluwarsa masih sah dipakai sementara.
          if (sesiTersimpan && Date.now() < Number(sesiTersimpan.expires_at || 0)) {
            console.warn('Refresh token gagal; memakai access token yang masih berlaku:', error);
            return sesiTersimpan.access_token;
          }
          if (refreshDitolak) {
            throw new Error('Sesi login sudah tidak valid atau refresh token sudah dipakai. Keluar dari akun Pytago di perangkat ini, lalu masuk kembali.');
          }
          throw error;
        }
      };

      const locks = typeof navigator !== 'undefined' ? navigator.locks : null;
      if (locks && typeof locks.request === 'function') {
        return locks.request('utbk-supabase-auth-refresh:' + SB_URL, { mode: 'exclusive' }, refreshDiDalamKunci);
      }
      // Fallback untuk browser lama yang belum mendukung Web Locks.
      return refreshDiDalamKunci();
    })();
  }

  try {
    return await refreshTokenAktifPromise;
  } finally {
    refreshTokenAktifPromise = null;
  }
}
async function rest(path, opts = {}) {
  // Permintaan publik tidak boleh bergantung pada sesi login atau refresh token.
  // Ini penting agar daftar paket terbit tetap bisa dimuat saat sesi pengguna kedaluwarsa.
  const token = opts.public ? null : opts.skipRefresh ? ((AkunApp.sesi() || {}).access_token || null) : await tokenAktif();
  const headers = { apikey: SB_KEY, 'Content-Type': 'application/json' };
  if (token) headers.Authorization = 'Bearer ' + token;
  if (opts.prefer) headers.Prefer = opts.prefer;
  if (opts.range) headers.Range = opts.range;
  if (opts.rangeUnit) headers['Range-Unit'] = opts.rangeUnit;

  const method = String(opts.method || 'GET').toUpperCase();
  // GET/PATCH/DELETE aman dicoba ulang saat Supabase mengembalikan HTTP 429.
  // POST tidak diulang otomatis agar tidak membuat data duplikat.
  const bolehCobaUlang = opts.retry429 !== false && ['GET', 'PATCH', 'DELETE'].includes(method);
  const maxPercobaan = bolehCobaUlang ? 3 : 1;
  let r;
  for (let percobaan = 0; percobaan < maxPercobaan; percobaan++) {
    r = await fetch(SB_URL + '/rest/v1/' + path, {
      method, headers, body: opts.body ? JSON.stringify(opts.body) : undefined
    });
    if (r.status !== 429 || percobaan >= maxPercobaan - 1) break;

    const retryAfter = Number(r.headers.get('Retry-After'));
    const jeda = Number.isFinite(retryAfter) && retryAfter > 0
      ? Math.min(retryAfter * 1000, 5000)
      : 900 * (percobaan + 1);
    await new Promise((resolve) => setTimeout(resolve, jeda));
  }

  const t = await r.text();
  if (!r.ok) {
    let msg = t;
    try { msg = JSON.parse(t).message || JSON.parse(t).error || t; } catch (e) {}
    if (r.status === 429) {
      msg = 'Supabase sedang membatasi sementara permintaan database (HTTP 429). Ini bukan kuota NARO AI. Perubahan belum dikonfirmasi tersimpan; tunggu sebentar lalu coba simpan kembali.';
    }
    const error = new Error(msg);
    error.status = r.status;
    throw error;
  }
  return t ? JSON.parse(t) : null;
}
async function restSemua(path, ukuran = 1000) {
  const hasil = [];
  for (let mulai = 0; ; mulai += ukuran) {
    const halaman = await rest(path, { range: `${mulai}-${mulai + ukuran - 1}`, rangeUnit: 'items' });
    if (Array.isArray(halaman)) hasil.push(...halaman);
    if (!Array.isArray(halaman) || halaman.length < ukuran) break;
  }
  return hasil;
}
// Ambil profil dari akun dan simpan di perangkat ini. Mengembalikan false kalau belum ada di akun.
async function pullProfil() {
  const uid = AkunApp.sesi().user_id;
  const rows = await rest(`profiles?id=eq.${uid}&select=*`);
  if (!rows || !rows.length) return false;
  const r = rows[0];
  ProfilApp.simpan({
    nama: r.nama || '', tanggalLahir: r.tanggal_lahir || '', statusPendidikan: r.status_pendidikan || '',
    sekolah: r.sekolah || '', jurusan: r.jurusan || '', perguruanTinggiNpsn: r.perguruan_tinggi_npsn || '',
    programStudiId: r.program_studi_id == null ? '' : String(r.program_studi_id), angkatan: r.angkatan == null ? '' : String(r.angkatan), target: r.target || '', kota: r.kota || '',
    tanggalUjian: r.tanggal_ujian || '', username: r.username || '', deskripsi: r.deskripsi || '',
    publik: !!r.publik, tampilkanStatistik: !!r.tampilkan_statistik
  });
  if (AVATAR_DI_AKUN && r.avatar) { try { localStorage.setItem('utbk_avatar', r.avatar); } catch (e) {} }
  return true;
}
// Kirim profil ke akun
async function pushProfil() {
  const s = AkunApp.sesi();
  const p = ProfilApp.ambil();
  if (!s || !p) return;
  await rest('profiles?on_conflict=id', {
    method: 'POST',
    prefer: 'resolution=merge-duplicates,return=minimal',
    body: {
      id: s.user_id, username: p.username || null, nama: p.nama,
      tanggal_lahir: p.tanggalLahir || null, status_pendidikan: p.statusPendidikan || null,
      sekolah: p.sekolah || null, jurusan: p.jurusan || null,
      perguruan_tinggi_npsn: p.perguruanTinggiNpsn || null,
      program_studi_id: p.programStudiId ? Number(p.programStudiId) : null,
      angkatan: p.angkatan == null || String(p.angkatan).trim() === '' ? null : Number(p.angkatan),
      target: p.target || null,
      kota: p.kota || null, tanggal_ujian: p.tanggalUjian || null, deskripsi: p.deskripsi || null,
      publik: !!p.publik, tampilkan_statistik: !!p.tampilkanStatistik,
      ...(AVATAR_DI_AKUN ? { avatar: localStorage.getItem('utbk_avatar') } : {}),
      diperbarui_pada: new Date().toISOString()
    }
  });
}
// Ambil data (statistik, bank soal, dll) dari akun
async function pullData() {
  const s = AkunApp.sesi();
  const rows = await rest(`data_pengguna?user_id=eq.${s.user_id}&select=kunci,nilai`);
  const balik = Object.fromEntries(Object.entries({ ...SYNC, ...SYNC_OPSIONAL }).map(([lokal, kunci]) => [kunci, lokal]));
  (rows || []).forEach((r) => {
    const lokal = balik[r.kunci];
    if (!lokal) return;
    const raw = JSON.stringify(r.nilai);
    localStorage.setItem(lokal, raw);
    terakhirDikirim[lokal] = raw;
  });
  migrasiPresisiSkor();
  await sinkronInti();
  await sinkronOpsional();
}
// Kirim hanya data yang berubah sejak terakhir dikirim
async function sinkronInti() {
  const s = AkunApp.sesi();
  if (!s) return;
  const rows = [];
  const kirim = [];
  Object.entries(SYNC).forEach(([lokal, kunci]) => {
    const raw = localStorage.getItem(lokal);
    if (raw === null || raw === terakhirDikirim[lokal]) return;
    try {
      rows.push({ user_id: s.user_id, kunci, nilai: JSON.parse(raw), diperbarui_pada: new Date().toISOString() });
      kirim.push([lokal, raw]);
    } catch (e) {}
  });
  if (!rows.length) return;
  await rest('data_pengguna?on_conflict=user_id,kunci', {
    method: 'POST', prefer: 'resolution=merge-duplicates,return=minimal', body: rows
  });
  kirim.forEach(([lokal, raw]) => (terakhirDikirim[lokal] = raw));
}
const opsionalGagal = new Set();
async function sinkronOpsional() {
  const s = AkunApp.sesi();
  if (!s) return;
  // Tiap data opsional dikirim sendiri-sendiri, supaya kalau satu ditolak server yang lain tetap tersinkron
  for (const [lokal, kunci] of Object.entries(SYNC_OPSIONAL)) {
    if (opsionalGagal.has(lokal)) continue;
    const raw = localStorage.getItem(lokal);
    if (raw === null || raw === terakhirDikirim[lokal]) continue;
    try {
      await rest('data_pengguna?on_conflict=user_id,kunci', {
        method: 'POST', prefer: 'resolution=merge-duplicates,return=minimal',
        body: [{ user_id: s.user_id, kunci, nilai: JSON.parse(raw), diperbarui_pada: new Date().toISOString() }]
      });
      terakhirDikirim[lokal] = raw;
    } catch (e) {
      opsionalGagal.add(lokal);
      console.warn(kunci + ' tidak ikut tersinkron ke akun (tetap tersimpan di perangkat ini):', e);
    }
  }
}
async function sinkron() {
  try { await sinkronInti(); }
  finally { await sinkronOpsional(); }
}
// Dipanggil setelah masuk atau saat aplikasi dibuka dalam keadaan sudah masuk
async function mulaiSesi(opsi = {}) {
  if (!AkunApp.sesi()) return;
    $('nav-laporan-admin').hidden = false;
  const welcomeAktif = document.documentElement.classList.contains('welcome-on');
  if (opsi.tampilkanLoading !== false && window.obMemuat && !welcomeAktif) window.obMemuat(); // hanya login/pemulihan akun lama
  // Kalau data di browser ini milik akun lain, bersihkan dulu sebelum mengambil data akun yang baru masuk
  const uid = AkunApp.sesi().user_id;
  const pemilik = localStorage.getItem('utbk_pemilik');
  if (pemilik && pemilik !== uid) bersihkanDataAkunLokal();
  try { localStorage.setItem('utbk_pemilik', uid); } catch (e) {}
  // Verifikasi admin terlebih dahulu con token akses saat ini. tokenAktif() biasanya
  // menyegarkan token 60 detik lebih awal; jika refresh token bermasalah, panel
  // sebelumnya langsung disembunyikan meskipun access token masih berlaku.
  const kunciAdminTerverifikasi = 'utbk_admin_terverifikasi_uid';
  let adminTerverifikasi = false;
  try {
    let a;
    try {
      a = await rest(`admin_users?user_id=eq.${uid}&select=user_id`, { skipRefresh: true });
    } catch (aksesError) {
      // Jika access token memang kedaluwarsa, coba jalur refresh normal.
      a = await rest(`admin_users?user_id=eq.${uid}&select=user_id`);
    }
    adminTerverifikasi = !!(a && a.length);
    ADMIN = adminTerverifikasi;
    if (ADMIN) {
      try { localStorage.setItem(kunciAdminTerverifikasi, uid); } catch (e) {}
    } else {
      // Hasil negatif dari server yang berhasil diverifikasi mengalahkan cache lama.
      try { if (localStorage.getItem(kunciAdminTerverifikasi) === uid) localStorage.removeItem(kunciAdminTerverifikasi); } catch (e) {}
    }
  } catch (e) {
    // Gangguan jaringan/refresh sementara tidak boleh menghilangkan panel admin
    // yang sebelumnya sudah diverifikasi untuk akun yang sama. RLS tetap menjadi
    // pengaman sebenarnya untuk seluruh operasi server.
    let uidTerverifikasiSebelumnya = '';
    try { uidTerverifikasiSebelumnya = localStorage.getItem(kunciAdminTerverifikasi) || ''; } catch (err) {}
    ADMIN = uidTerverifikasiSebelumnya === uid;
    console.warn('Verifikasi admin sementara gagal:', e);
  }

  tampilkanPanelAdmin();
  try {
    await pullData();
    const adaProfil = await pullProfil();
    if (!adaProfil && ProfilApp.ambil()) await pushProfil();
    await sinkron();
  } catch (e) {
    console.warn('Sinkronisasi gagal:', e);
  }

// Admin tidak memuat seluruh bank saat login. Soal terbaru baru diambil
// setelah admin menentukan jumlah yang ingin ditampilkan.
if (!ADMIN) await segarkanSoalBawaan(true);
  renderSemuaBank();
  renderBeranda();
  renderSalam();
  if (window.cekOnboarding && !welcomeAktif) await window.cekOnboarding(); // onboarding dimulai setelah menekan Mulai Gratis
}

// Pengaturan aplikasi (disimpan di localStorage browser)
const PengaturanApp = {
  KEY: 'utbk_pengaturan',
  ambil() {
    try { return { waktuPerSoal: 120, ...(JSON.parse(localStorage.getItem(this.KEY)) || {}) }; }
    catch (e) { return { waktuPerSoal: 120 }; }
  },
  simpan(p) {
    try { localStorage.setItem(this.KEY, JSON.stringify(p)); } catch (e) {}
  }
};
// Profil pengguna (disimpan di localStorage browser)
const ProfilApp = {
  KEY: 'utbk_profil',
  ambil() {
    try { return JSON.parse(localStorage.getItem(this.KEY)) || null; }
    catch (e) { return null; }
  },
  simpan(p) {
    try { localStorage.setItem(this.KEY, JSON.stringify(p)); return true; }
    catch (e) { return false; }
  }
};
let DETIK_PER_SOAL = PengaturanApp.ambil().waktuPerSoal; // batas waktu Mode Ngebut per soal
// Jumlah soal yang dipilih di halaman atur latihan ('semua' = semua soal yang cocok)
function jumlahDipilih(n) {
  const pilihJumlah = $('pilih-jumlah');
  const nilaiJumlah = pilihJumlah ? pilihJumlah.value : '5';
  if (nilaiJumlah === 'semua') return n;
  const j = Number(nilaiJumlah) || 5;
  return Math.min(n, j);
}
const HURUF = ['A', 'B', 'C', 'D', 'E'];
function labelOpsi(index) {
  let n = Math.max(0, Math.floor(Number(index) || 0)) + 1;
  let hasil = '';
  while (n > 0) { n--; hasil = String.fromCharCode(65 + (n % 26)) + hasil; n = Math.floor(n / 26); }
  return hasil;
}
// Nilai internal tetap PK/PM (agar data lama dan data akun tidak rusak); hanya tampilannya memakai nama lengkap
const NAMA_MAPEL = { PK: 'Pengetahuan Kuantitatif', PM: 'Penalaran Matematika' };
const namaMapel = (v) => NAMA_MAPEL[v] || v;
// Soal "pilih semua yang benar": jawaban berupa array indeks, contoh [0, 2]
// Tiga tipe soal: 'pg' (satu jawaban), 'kompleks' (centang semua yang benar, jawaban array), 'isian' (bilangan cacah)
const tipeSoal = (s) => (s.tipe === 'isian' ? 'isian' : Array.isArray(s.jawaban) ? 'kompleks' : 'pg');
const adaIsian = (s) => tipeSoal(s) === 'isian';
const adaGanda = (s) => tipeSoal(s) === 'kompleks';
const kunciHuruf = (s) => (adaIsian(s) ? String(s.jawaban) : adaGanda(s) ? s.jawaban.map((k) => labelOpsi(k)).join(', ') : labelOpsi(s.jawaban));
// Kunci dari sumber lama/Supabase kadang tersimpan sebagai string (mis. "2"),
// sedangkan indeks pilihan dari antarmuka berupa number. Samakan tipenya sebelum dibandingkan.
const indeksAngka = (v) => v !== null && v !== undefined && String(v).trim() !== '' && Number.isInteger(Number(v)) ? Number(v) : NaN;
const kunciOpsi = (s, k) => (adaIsian(s) ? false : adaGanda(s)
  ? Array.isArray(s.jawaban) && s.jawaban.some((x) => indeksAngka(x) === k)
  : indeksAngka(s.jawaban) === k);
const dipilih = (s, j, k) => (adaIsian(s) ? false : adaGanda(s)
  ? Array.isArray(j) && j.some((x) => indeksAngka(x) === k)
  : indeksAngka(j) === k);
const skorJawaban = (s, j) => {
  if (j === null || j === undefined) return 0;
  if (adaIsian(s)) return Number(j) === Number(s.jawaban) ? 1 : 0;
  if (!adaGanda(s)) return indeksAngka(j) === indeksAngka(s.jawaban) ? 1 : 0;
  if (!Array.isArray(j) || !Array.isArray(s.jawaban) || !s.jawaban.length) return 0;
  const pilihan = j.map(indeksAngka);
  const kunci = s.jawaban.map(indeksAngka).filter(Number.isInteger);
  if (pilihan.some((k) => !Number.isInteger(k) || !kunci.includes(k))) return 0;
  return Math.min(1, new Set(pilihan).size / kunci.length);
};
const jawabBenar = (s, j) => skorJawaban(s, j) === 1;
const bulatSkor = (v) => Math.round((Number(v) || 0) * 1000) / 1000;
const tambahSkor = (a, b) => bulatSkor((Number(a) || 0) + (Number(b) || 0));
const angkaSkor = (v) => new Intl.NumberFormat('id-ID', { maximumFractionDigits: 1 }).format(bulatSkor(v));
function migrasiPresisiSkor() {
  const normStat = (d) => { if (!d || typeof d !== 'object') return d; if ('benar' in d) d.benar = bulatSkor(d.benar); ['mapel','topik'].forEach((k) => { if (d[k] && typeof d[k] === 'object') Object.values(d[k]).forEach((x) => { if (x && typeof x === 'object' && 'benar' in x) x.benar = bulatSkor(x.benar); }); }); return d; };
  const normList = (list) => { if (!Array.isArray(list)) return list; list.forEach((r) => { if (r && r.sc !== undefined) r.sc = bulatSkor(r.sc); }); return list; };
  try { const d = JSON.parse(localStorage.getItem('utbk_testing_stats') || 'null'); if (d) localStorage.setItem('utbk_testing_stats', JSON.stringify(normStat(d))); } catch (e) {}
  try { const d = JSON.parse(localStorage.getItem('utbk_riwayat') || 'null'); if (Array.isArray(d)) localStorage.setItem('utbk_riwayat', JSON.stringify(normList(d))); } catch (e) {}
  try { const d = JSON.parse(localStorage.getItem('utbk_riwayat_sesi') || 'null'); if (Array.isArray(d)) { d.forEach((x) => { if (!x || typeof x !== 'object') return; if (x.b !== undefined) x.b = bulatSkor(x.b); if (Array.isArray(x.item)) normList(x.item); }); localStorage.setItem('utbk_riwayat_sesi', JSON.stringify(d)); } } catch (e) {}
}
migrasiPresisiSkor();
const teksJawabanmu = (s, j) => (j === null || j === undefined || (Array.isArray(j) && !j.length) ? 'Tidak dijawab'
  : adaIsian(s) ? String(j) : Array.isArray(j) ? j.map((k) => labelOpsi(k)).join(', ') : labelOpsi(j));
// Tampilan pilihan (atau kotak jawaban untuk soal isian) yang dipakai di review, riwayat, dan bank soal.
// j = jawaban pengguna; kalau tidak diberikan (undefined) hanya kunci yang ditandai.
function opsiReviewHTML(s, j) {
  if (adaIsian(s)) {
    if (j === undefined) return `<div class="isian-review"><div class="kunci"><span class="muted">Kunci jawaban (bilangan cacah)</span><strong>${esc(s.jawaban)}</strong></div></div>`;
    const kosong = j === null;
    return `<div class="isian-review">
      <div class="jawab ${kosong ? '' : jawabBenar(s, j) ? 'benar' : 'salah'}"><span class="muted">Jawaban Anda</span><strong>${kosong ? 'Tidak dijawab' : esc(j)}</strong></div>
      <div class="kunci"><span class="muted">Kunci jawaban</span><strong>${esc(s.jawaban)}</strong></div></div>`;
  }
  return s.opsi.map((o, x) => {
    let kelas = 'opsi';
    if (kunciOpsi(s, x)) kelas += ' benar';
    else if (dipilih(s, j, x)) kelas += ' salah';
    return `<div class="${kelas}">${adaGanda(s) ? '<span class="cek"></span>' : ''}<span class="huruf">${labelOpsi(x)}</span>${isiOpsi(o)}</div>`;
  }).join('');
}
const $ = (id) => document.getElementById(id);
let sesi = null;
const KUNCI_SESI_AKTIF = 'utbk_sesi_aktif';

// Simpan snapshot sesi agar refresh/penutupan tab tidak menghapus progres pengerjaan.
function simpanSesiAktif() {
  if (!AkunApp.sesi() || !sesi || !sesi.aktif) return;
  const data = {
    mode: sesi.mode, soal: sesi.soal, sumberSoal: sesi.sumberSoal,
    aktif: true, i: sesi.i, mulai: sesi.mulai, statAwal: sesi.statAwal,
    jawab: sesi.jawab, kunci: sesi.kunci, sisa: sesi.sisa,
    disimpanPada: Date.now()
  };
  try { localStorage.setItem(KUNCI_SESI_AKTIF, JSON.stringify(data)); }
  catch (e) { console.warn('Progres sesi belum dapat disimpan di perangkat:', e); }
}
function hapusSesiAktif() {
  try { localStorage.removeItem(KUNCI_SESI_AKTIF); } catch (e) {}
}
function jalankanTimerSesi() {
  if (!sesi || sesi.mode !== 'tryout') return;
  const tik = () => {
    $('timer').innerHTML = `<svg class="timer-clock" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><circle cx="12" cy="13" r="8.5"></circle><path d="M9 2.5h6M12 4.5V2.5"></path><path class="timer-clock-minute" d="M12 13V8"></path><path class="timer-clock-hand" d="M12 13V7"></path><circle class="timer-clock-pin" cx="12" cy="13" r="1"></circle></svg><span class="timer-value">${format(sesi.sisa)}</span>`;
    const pw = PengaturanApp.ambil().peringatanWaktu !== false;
    $('timer').classList.toggle('habis', pw && sesi.sisa <= 30);
    $('timer').classList.toggle('hampir', pw && sesi.sisa > 30 && sesi.sisa <= 120);
    if (pw && sesi.sisa === 30) peringatanWaktu30();
  };
  tik();
  sesi.timer = setInterval(() => {
    if (!sesi || !sesi.aktif) return;
    sesi.sisa = Math.max(0, sesi.sisa - 1);
    tik();
    if (sesi.sisa <= 0) selesai();
    else if (sesi.sisa % 5 === 0) simpanSesiAktif();
  }, 1000);
}
function pulihkanSesiAktif() {
  let data;
  try { data = JSON.parse(localStorage.getItem(KUNCI_SESI_AKTIF) || 'null'); } catch (e) {}
  if (!data || !data.aktif || !Array.isArray(data.soal) || !data.soal.length ||
      !Array.isArray(data.jawab) || !Array.isArray(data.kunci) ||
      data.jawab.length !== data.soal.length || data.kunci.length !== data.soal.length) {
    hapusSesiAktif();
    return false;
  }
  const sekarang = Date.now();
  const sisa = Number(data.sisa);
  sesi = {
    ...data,
    i: Math.min(Math.max(Number(data.i) || 0, 0), data.soal.length - 1),
    sisa: data.mode === 'tryout'
      ? Math.max(0, (Number.isFinite(sisa) ? sisa : data.soal.length * DETIK_PER_SOAL) -
          Math.floor(Math.max(0, sekarang - (Number(data.disimpanPada) || sekarang)) / 1000))
      : sisa,
    timer: null, aktif: true
  };
  $('timer').hidden = sesi.mode !== 'tryout';
  tampil('kuis');
  $('ex-detail').open = window.innerWidth >= 900;
  renderSoal();
  if (sesi.mode === 'tryout') {
    if (sesi.sisa <= 0) selesai();
    else jalankanTimerSesi();
  }
  return true;
}
let editId = null;           // id soal bank yang sedang diedit (null = soal baru)
let filterAktif = 'semua';   // filter daftar bank: 'semua' | 'none' | id folder
let editorAktif = null;      // editor (area) yang terakhir dipakai
let rentangTersimpan = null; // posisi kursor terakhir di editor, untuk sisip gambar
let gambarTerpilih = null;   // gambar di editor yang sedang diatur posisinya
let barTerpilih = null;      // bar pengatur gambar yang sedang tampil

// Soal untuk latihan sesuai sumber yang dipilih di menu
function sumberSoal() {
  const v = nilai('sumber');
  const custom = BankSoal.ambil();
  if (v === 'bawaan') return SOAL;
  if (v === 'bank') return custom;
  if (v === 'g:none') return custom.filter((s) => !s.folderId);
  if (v.startsWith('f:')) { const id = v.slice(2); return custom.filter((s) => s.folderId === id); }
  // Mode admin: BankSoal.ambil() mengembalikan SOAL itu sendiri, jadi gabungan harus unik agar soal tidak ganda
  return [...new Set([...SOAL, ...custom])];
}

// ---------- Helper ----------
let rantaiTypesetMathJax = Promise.resolve();
let kesiapanMathJax = null;
// Mark only paragraphs whose complete meaningful content is one MathJax node.
// Checking childNodes (not :only-child) is essential: CSS :only-child ignores
// text nodes and would also center sentences that follow a formula.
function tandaiRumusMandiri(root) {
  if (!root || typeof root.querySelectorAll !== 'function') return;
  root.querySelectorAll('p.nalarine-rumus-mandiri').forEach((p) =>
    p.classList.remove('nalarine-rumus-mandiri')
  );
  root.querySelectorAll('p').forEach((paragraph) => {
    const meaningfulNodes = Array.from(paragraph.childNodes).filter((node) => {
      if (node.nodeType === Node.TEXT_NODE) return node.textContent.trim().length > 0;
      if (node.nodeType === Node.COMMENT_NODE) return false;
      return true;
    });
    if (
      meaningfulNodes.length === 1 &&
      meaningfulNodes[0].nodeType === Node.ELEMENT_NODE &&
      meaningfulNodes[0].tagName === 'MJX-CONTAINER'
    ) {
      paragraph.classList.add('nalarine-rumus-mandiri');
    }
  });
}
window.tandaiRumusMandiri = tandaiRumusMandiri;

// MathJax 3 tidak boleh menerima beberapa typesetPromise secara paralel.
// Satu antrean dipakai oleh soal, opsi, pembahasan, pratinjau, dan label visualisasi.
function tungguMathJaxSiap() {
  const saatIni = window.MathJax;
  if (saatIni && typeof saatIni.typesetPromise === 'function') {
    return Promise.resolve(saatIni.startup && saatIni.startup.promise).then(() => {
      const siap = window.MathJax;
      return siap && typeof siap.typesetPromise === 'function' ? siap : null;
    });
  }
  if (!kesiapanMathJax) {
    const script = document.getElementById('MathJax-script');
    if (!script) return Promise.resolve(null);
    kesiapanMathJax = new Promise((resolve) => {
      let selesai = false;
      const tetapkan = (nilai) => {
        if (selesai) return;
        selesai = true;
        resolve(nilai && typeof nilai.typesetPromise === 'function' ? nilai : null);
      };
      const selesaiMemuat = async () => {
        const kandidat = window.MathJax;
        if (!kandidat || typeof kandidat.typesetPromise !== 'function') {
          tetapkan(null);
          return;
        }
        try {
          if (kandidat.startup && kandidat.startup.promise) await kandidat.startup.promise;
          tetapkan(window.MathJax);
        } catch (err) {
          tetapkan(null);
        }
      };
      script.addEventListener('load', selesaiMemuat, { once: true });
      script.addEventListener('error', () => tetapkan(null), { once: true });
      // Menutup celah ketika skrip selesai tepat sebelum listener terpasang.
      if (window.MathJax && typeof window.MathJax.typesetPromise === 'function') selesaiMemuat();
    });
  }
  return kesiapanMathJax;
}

function typesetMathJaxBerurutan(roots, options = {}) {
  const daftar = (Array.isArray(roots) ? roots : [roots])
    .filter((root) => root && root.nodeType === Node.ELEMENT_NODE);
  if (!daftar.length) return Promise.resolve(false);

  const proses = async () => {
    const aktif = daftar.filter((root) => root.isConnected);
    if (!aktif.length) return false;
    const mj = await tungguMathJaxSiap();
    if (!mj) {
      console.warn('MathJax belum tersedia; rumus belum dapat dirender.');
      return false;
    }
    const masihAktif = aktif.filter((root) => root.isConnected);
    if (!masihAktif.length) return false;
    if (options.clear && typeof mj.typesetClear === 'function') {
      try { mj.typesetClear(masihAktif); } catch (err) {}
    }
    await mj.typesetPromise(masihAktif);
    masihAktif.forEach(tandaiRumusMandiri);
    return true;
  };

  const job = rantaiTypesetMathJax.then(proses, proses).catch((err) => {
    console.warn('MathJax gagal merender konten:', err);
    return false;
  });
  rantaiTypesetMathJax = job;
  return job;
}

window.NalarineMathJax = Object.assign(window.NalarineMathJax || {}, {
  typeset: typesetMathJaxBerurutan
});

async function rumus(el) {
  if (!el) return;
  // Render visual terlebih dahulu agar label TeX di dalam grafik ikut masuk antrean.
  if (window.NalarineGraph && typeof window.NalarineGraph.renderAll === 'function') {
    window.NalarineGraph.renderAll(el);
  }
  await typesetMathJaxBerurutan(el, { clear: true });
}
function acak(arr) {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}
function format(detik) {
  const m = Math.floor(detik / 60), s = detik % 60;
  return String(m).padStart(2, '0') + ':' + String(s).padStart(2, '0');
}
// Escape teks biasa (untuk nama topik dan nama folder)
function esc(t) {
  return String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

// Pembersih HTML: hanya tag dan gaya aman yang dibolehkan (karena konten dibuat dari editor)
const TAG_BOLEH = ['B', 'STRONG', 'I', 'EM', 'U', 'S', 'BR', 'P', 'DIV', 'UL', 'OL', 'LI', 'SPAN', 'IMG', 'SUB', 'SUP', 'FONT', 'H3', 'H4', 'TABLE', 'THEAD', 'TBODY', 'TR', 'TH', 'TD'];
const TAG_BUANG = ['SCRIPT', 'STYLE', 'IFRAME', 'OBJECT', 'EMBED', 'SVG', 'LINK', 'META', 'TEXTAREA', 'INPUT', 'BUTTON'];
const GAYA_BOLEH = ['float', 'margin', 'width', 'display', 'text-align', 'vertical-align', 'padding-left', 'font-size', 'font-weight', 'font-style', 'text-decoration', 'list-style-type'];
function bersihkan(node) {
  Array.from(node.childNodes).forEach((ch) => {
    if (ch.nodeType === 3) return;                  // teks biasa, biarkan
    if (ch.nodeType !== 1) { ch.remove(); return; } // komentar dll.
    const tag = ch.tagName;
    if (TAG_BUANG.includes(tag)) { ch.remove(); return; }
    bersihkan(ch);
    if (!TAG_BOLEH.includes(tag)) {                 // tag tidak dikenal: ambil isinya saja
      while (ch.firstChild) ch.parentNode.insertBefore(ch.firstChild, ch);
      ch.remove();
      return;
    }
    if (tag === 'IMG' && !(ch.getAttribute('src') || '').startsWith('data:image/')) { ch.remove(); return; }
    const gaya = ch.getAttribute('style');
    const size = ch.getAttribute('size');
    const src = ch.getAttribute('src'), alt = ch.getAttribute('alt');
    [...ch.attributes].forEach((a) => ch.removeAttribute(a.name));
    if (tag === 'IMG') { ch.setAttribute('src', src); ch.setAttribute('alt', alt || 'Gambar'); }
    if (tag === 'FONT' && size) ch.setAttribute('size', size);
    if (gaya) {
      const tmp = document.createElement('span');
      tmp.setAttribute('style', gaya);
      GAYA_BOLEH.forEach((p) => {
        const v = tmp.style.getPropertyValue(p);
        if (v) ch.style.setProperty(p, v);
      });
    }
  });
}
function sanitize(html) {
  const t = document.createElement('template');
  t.innerHTML = html;
  bersihkan(t.content);
  const div = document.createElement('div');
  div.appendChild(t.content.cloneNode(true));
  return div.innerHTML;
}
// Konten soal/pembahasan yang sudah dibersihkan, plus gambar lama dan grafik opsional.
function konten(html, gambarLama, alt, grafik, visual, visualBlocks) {
  // Field gambar lama menerima satu data URI atau beberapa gambar dalam array.
  const daftarGambar = (Array.isArray(gambarLama) ? gambarLama : [gambarLama])
    .filter((src) => typeof src === 'string' && src.startsWith('data:image/'));
  const htmlGambar = daftarGambar.map((src, i) =>
    `<img class="gambar-soal" src="${src}" alt="${esc(daftarGambar.length > 1 ? (alt || 'Gambar') + ' ' + (i + 1) : (alt || 'Gambar'))}">`
  ).join('');
  let isi = sanitize(html);
  if (Array.isArray(visualBlocks) && visualBlocks.length) {
    const byId = new Map(visualBlocks.filter(x => x && x.id && x.grafik).map(x => [String(x.id), x.grafik]));
    isi = isi.replace(/\[\[visual:([a-zA-Z0-9_-]+)\]\]/g, (marker, id) => byId.has(id) ? grafikHTML(byId.get(id)) : marker);
  }
  return `<div class="konten">${isi}${htmlGambar}${visualHTML(visual, grafik)}</div>`;
}
function grafikHTML(g) {
  return window.NalarineGraph && g ? window.NalarineGraph.graphHTML(g) : '';
}
// Kompatibilitas visual lama dari generator soal tryout.
function visualHTML(v, grafik) {
  if (!v || typeof v !== 'object') return grafikHTML(grafik);
  if (v.jenis === 'tabel' && Array.isArray(v.kolom) && Array.isArray(v.baris)) {
    const head = v.kolom.map(x => '<th scope="col">' + esc(x) + '</th>').join('');
    const rows = v.baris.map(row => '<tr>' + (Array.isArray(row) ? row : []).map(x => '<td>' + esc(x) + '</td>').join('') + '</tr>').join('');
    return '<figure class="ng-visualisasi ng-visual-card ng-table-visual">' +
      (v.judul ? '<figcaption class="ng-visual-title">' + esc(v.judul) + '</figcaption>' : '') +
      '<div class="ng-table-wrap"><table class="ng-data-table"><thead><tr>' + head +
      '</tr></thead><tbody>' + rows + '</tbody></table></div></figure>' + grafikHTML(grafik);
  }
  if (v.jenis === 'grafik_garis' && !grafik && window.NalarineGraph) {
    const categories = Array.isArray(v.sumbu_x) ? v.sumbu_x : [];
    const datasets = Array.isArray(v.seri) ? v.seri.map(x => ({ nama: x.nama || 'Data', nilai: Array.isArray(x.data) ? x.data : [] })) : [];
    const converted = { versi: 1, jenis: 'line', judul: v.judul || 'Grafik garis',
      sumbuX: v.label_sumbu_x || 'Kategori', sumbuY: v.sumbu_y || 'Nilai',
      kategori: categories, datasets };
    return grafikHTML(converted);
  }
  return grafikHTML(grafik);
}
// Isi satu pilihan jawaban (teks atau gambar)
function isiOpsi(html) {
  return `<div class="opsi-isi konten">${sanitize(html)}</div>`;
}
// ---------- Daftar paket Tryout dari Supabase ----------
async function jalankanKalibrasiIRT(paketId, namaPaket) {
  if (!ADMIN) return;
  const tombol = document.querySelector('[data-paket-id="' + CSS.escape(String(paketId)) + '"] [data-aksi-paket="kalibrasi-irt"]');
  if (tombol) { tombol.disabled = true; tombol.textContent = 'Memeriksa data…'; }
  try {
    const token = await tokenAktif();
    if (!token) throw new Error('Sesi login tidak tersedia. Silakan masuk kembali.');
    const response = await fetch(SB_URL + '/functions/v1/irt-calibrate', {
      method: 'POST',
      headers: {
        apikey: SB_KEY,
        Authorization: 'Bearer ' + token,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({ paket_id: String(paketId) })
    });
    const result = await response.json().catch(() => ({}));
    if (!response.ok) {
      const detail = result.sample_size !== undefined
        ? '\nPeserta unik: ' + result.sample_size + ' / ' + (result.minimum_sample || 300)
        : '';
      throw new Error((result.message || result.error || 'Kalibrasi belum dapat dijalankan.') + detail);
    }
    const warnings = Array.isArray(result.warnings) && result.warnings.length
      ? '\nCatatan: ' + result.warnings.length + ' indikator perlu ditinjau.'
      : '';
    alert('Kalibrasi 2PL selesai untuk ' + (namaPaket || 'paket ini') +
      '.\nPeserta: ' + result.sample_size +
      '\nButir dikalibrasi: ' + result.calibrated_items +
      '\nButir non-dikotomis yang dilewati: ' + result.excluded_items +
      '\nIterasi EM: ' + result.iterations + warnings);
    await renderDaftarTryout();
  } catch (err) {
    alert('Kalibrasi 2PL belum berhasil: ' + (err.message || 'Terjadi kesalahan.'));
    await renderDaftarTryout();
  } finally {
    if (tombol && tombol.isConnected) {
      tombol.disabled = false;
      tombol.textContent = 'Kalibrasi 2PL';
    }
  }
}

async function renderDaftarTryout() {
  const wadah = $('daftar-paket-tryout');
  if (!wadah) return;
  wadah.innerHTML = '<div class="card tryout-empty"><span class="muted">Memuat paket tryout...</span></div>';
  // Paket yang sudah diterbitkan dapat dilihat publik; login tetap diwajibkan saat memulai tryout.
  try {
    const paket = await rest('tryout_paket?select=id,nama,deskripsi,kategori,durasi_menit,jumlah_soal,status,dibuat_pada&order=dibuat_pada.desc', { public: true });
    let ringkasanIRT = {};
    if (ADMIN) {
      try {
        const rowsIRT = await rest('tryout_irt_ringkasan?select=paket_id,irt_model,irt_status,irt_sample_size,jumlah_soal,parameter_belum_lengkap,jumlah_respons_selesai,jumlah_peserta_unik');
        (Array.isArray(rowsIRT) ? rowsIRT : []).forEach((r) => { ringkasanIRT[String(r.paket_id)] = r; });
      } catch (errIRT) {
        console.warn('Ringkasan kalibrasi IRT belum dapat dimuat:', errIRT);
      }
    }
    if (!Array.isArray(paket) || !paket.length) {
      wadah.innerHTML = '<div class="card tryout-empty"><h3>Belum ada paket yang tersedia</h3><p class="muted">Paket tryout yang sudah diterbitkan akan muncul di sini.</p></div>';
      return;
    }
    wadah.innerHTML = paket.map((p) => {
      const status = p.status === 'published'
        ? '<span class="tryout-status terbit">Tersedia</span>'
        : (ADMIN ? '<span class="tryout-status draft">Draft · hanya admin</span>' : '');
      const kodeKategori = String(p.kategori || '').toUpperCase();
      const kategoriNama = ({ PK: 'Pengetahuan Kuantitatif', PM: 'Penalaran Matematika' })[kodeKategori] || String(p.kategori || 'Campuran');
      const kategori = esc(kategoriNama);
      // Kedua paket awal PM dan PK ditetapkan pada level sedang.
      const tingkat = 'sedang';
      const labelTingkat = tingkat === 'sulit' ? 'Sulit' : tingkat === 'mudah' ? 'Mudah' : 'Sedang';
      const namaPaket = String(p.nama || 'Tryout');
      const nomorPaket = namaPaket.match(/\d+/)?.[0] || '';
      const deskripsiPaket = 'Paket Tryout ' + kategoriNama + (nomorPaket ? ' ' + nomorPaket : '');
      const irt = ringkasanIRT[String(p.id)];
      const statusIRTLabel = irt ? ({
        belum_dikalibrasi: 'Belum dikalibrasi',
        mengumpulkan_data: 'Mengumpulkan respons',
        siap_dikalibrasi: 'Siap dikalibrasi',
        sedang_dikalibrasi: 'Sedang dikalibrasi',
        terkalibrasi: 'Terkalibrasi',
        perlu_tinjauan: 'Perlu tinjauan',
        gagal: 'Kalibrasi gagal'
      })[irt.irt_status] || 'Status belum diketahui' : 'Ringkasan belum tersedia';
      const infoIRT = ADMIN ? `<p class="tryout-paket-irt">IRT ${esc(irt && irt.irt_model || '2PL')} · ${esc(statusIRTLabel)} · ${Number(irt && irt.jumlah_peserta_unik || 0)} peserta unik · ${Number(irt && irt.jumlah_respons_selesai || 0)} respons · ${Number(irt && irt.parameter_belum_lengkap || 0)} butir belum terkalibrasi</p>` : '';
      return `<article class="card tryout-paket tingkat-${tingkat}" data-paket-id="${esc(p.id)}" data-paket-nama="${esc(p.nama || "Paket Tryout")}" data-paket-durasi="${Number(p.durasi_menit) || 20}" data-paket-jumlah="${Number(p.jumlah_soal) || 0}" role="group" aria-label="Paket ${esc(p.nama || "Tryout")}">
        <div class="tryout-paket-strip" aria-hidden="true"></div>
        <div class="tryout-paket-atas"><span class="tryout-paket-kategori">${kategori}</span>${status}</div>
        <div class="tryout-paket-heading">
          <h3>${esc(namaPaket)}</h3>
          <div class="tryout-paket-level"><span class="tryout-difficulty ${tingkat}">${labelTingkat}</span></div>
          <p class="tryout-paket-deskripsi">${esc(deskripsiPaket)}</p>
        </div>
        ${infoIRT}
        <div class="tryout-paket-meta">
          <span><strong>${Number(p.jumlah_soal) || 0}</strong><small>Soal</small></span>
          <span><strong>${Number(p.durasi_menit) || 0}</strong><small>Menit</small></span>
        </div>
        <div class="tryout-paket-actions${ADMIN ? ' has-admin-actions' : ''}">
          ${ADMIN ? `<button type="button" class="btn btn-secondary btn-kecil" data-aksi-paket="kelola">Edit &amp; pratinjau soal</button>` : ''}
          ${ADMIN ? `<button type="button" class="btn btn-secondary btn-kecil" data-aksi-paket="kalibrasi-irt" ${irt && irt.irt_status === 'sedang_dikalibrasi' ? 'disabled' : ''}>${irt && ['terkalibrasi','perlu_tinjauan'].includes(irt.irt_status) ? 'Kalibrasi ulang 2PL' : 'Kalibrasi 2PL'}</button>` : ''}
          <button type="button" class="btn btn-primary btn-kecil" data-aksi-paket="mulai">${ADMIN ? 'Uji paket' : 'Mulai tryout'}</button>
        </div>
      </article>`;
    }).join('');
    aktifkanInteraksiKartuTryout();
  } catch (e) {
    console.error('Gagal memuat paket tryout:', e);
    wadah.innerHTML = '<div class="card tryout-empty"><h3>Paket belum dapat dimuat</h3><p class="muted">Terjadi kendala saat mengambil daftar paket. Coba muat ulang halaman.</p></div>';
  }
}

async function bukaPengelolaSoalPaket(paketId, nama) {
  if (!ADMIN) return;
  paketSoalAktif = { id: String(paketId), nama: String(nama || 'Paket Tryout') };
  let el = $('pengelola-soal-paket');
  if (!el) {
    el = document.createElement('div');
    el.id = 'pengelola-soal-paket';
    el.className = 'editor-soal-live';
    el.hidden = true;
    el.innerHTML = `
      <section class="editor-soal-live-panel pengelola-paket-panel" role="dialog" aria-modal="true" aria-labelledby="psp-judul">
        <header class="esl-head"><div><span class="esl-eyebrow">PENGELOLA TRYOUT</span><h2 id="psp-judul">Soal dalam paket</h2><p id="psp-meta" class="muted"></p></div><button type="button" class="btn btn-secondary btn-kecil" data-psp-tutup>Tutup</button></header>
        <div id="psp-list" class="psp-list" aria-live="polite"><p class="muted">Memuat soal...</p></div>
        <footer class="esl-actions"><button type="button" class="btn btn-secondary" data-psp-tutup>Tutup</button></footer>
      </section>`;
    document.body.appendChild(el);
    el.addEventListener('click', (e) => {
      if (e.target === el || e.target.closest('[data-psp-tutup]')) tutupPengelolaSoalPaket();
      const b = e.target.closest('[data-aksi-soal-paket]');
      if (!b) return;
      const row = daftarSoalPaketAktif.find(x => String(x.id) === b.dataset.id);
      if (!row) return;
      if (b.dataset.aksiSoalPaket === 'pratinjau') pratinjauSoalPaket(row);
      if (b.dataset.aksiSoalPaket === 'edit') bukaEditorSoalPaket(row);
    });
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && !el.hidden) tutupPengelolaSoalPaket();
    });
  }
  $('psp-judul').textContent = paketSoalAktif.nama;
  $('psp-meta').textContent = 'Mengambil daftar soal dari paket ini…';
  $('psp-list').innerHTML = '<p class="muted">Memuat soal…</p>';
  el.hidden = false;
  document.body.classList.add('esl-terbuka');
  try {
    const rows = await rest('tryout_soal?select=id,paket_id,nomor_soal,kategori,tipe_soal,data&paket_id=eq.' + encodeURIComponent(paketSoalAktif.id) + '&order=nomor_soal.asc');
    if (!Array.isArray(rows)) throw new Error('Respons daftar soal tidak valid.');
    daftarSoalPaketAktif = rows;
    renderDaftarSoalPaket();
  } catch (err) {
    console.error('Gagal mengambil soal paket:', err);
    $('psp-meta').textContent = 'Daftar soal belum berhasil dimuat.';
    $('psp-list').innerHTML = '<div class="psp-error"><p>Terjadi kendala saat mengambil soal paket.</p><button type="button" class="btn btn-secondary btn-kecil" id="psp-retry">Coba lagi</button></div>';
    const tombolUlangiPaket = $('psp-retry');
    if (tombolUlangiPaket) tombolUlangiPaket.addEventListener('click', () => bukaPengelolaSoalPaket(paketSoalAktif.id, paketSoalAktif.nama));
  }
}
function normalisasiSoalPaket(row) {
  const raw = typeof row.data === 'string' ? JSON.parse(row.data) : (row.data || {});
  const tipeMentah = String(raw.tipe || row.tipe_soal || 'pg').toLowerCase();
  return {
    ...raw, id: String(row.id),
    mataPelajaran: raw.mataPelajaran || row.kategori || 'PK',
    topik: raw.topik || (row.kategori === 'PM' ? 'Tryout PM' : 'Tryout PK'),
    tipe: ['isian','isian_bilangan_cacah'].includes(tipeMentah) ? 'isian' : (tipeMentah === 'pg_kompleks' ? 'kompleks' : tipeMentah)
  };
}
function renderDaftarSoalPaket() {
  const list = $('psp-list');
  if (!list) return;
  $('psp-meta').textContent = daftarSoalPaketAktif.length + ' soal · Perubahan disimpan langsung ke paket';
  if (!daftarSoalPaketAktif.length) {
    list.innerHTML = '<div class="tryout-empty"><h3>Belum ada soal</h3><p class="muted">Paket ini belum memiliki soal.</p></div>';
    return;
  }
  list.innerHTML = daftarSoalPaketAktif.map(row => {
    const s = normalisasiSoalPaket(row);
    return `<article class="psp-item">
      <div class="psp-item-info"><span class="psp-nomor">Soal ${Number(row.nomor_soal) || 0}</span><strong>${esc(namaMapel(s.mataPelajaran))} · ${esc(tipeSoal(s))}</strong><p>${esc(previewTeks(s.soal))}</p></div>
      <div class="psp-item-actions"><button type="button" class="btn btn-secondary btn-kecil" data-aksi-soal-paket="pratinjau" data-id="${esc(row.id)}">Pratinjau</button><button type="button" class="btn btn-primary btn-kecil" data-aksi-soal-paket="edit" data-id="${esc(row.id)}">Edit soal</button></div>
    </article>`;
  }).join('');
}
function tutupPengelolaSoalPaket() {
  const el = $('pengelola-soal-paket');
  if (el) el.hidden = true;
  document.body.classList.remove('esl-terbuka');
}
function pratinjauSoalPaket(row) {
  if (!ADMIN) return;
  const s = normalisasiSoalPaket(row);
  let el = $('pratinjau-soal-paket');
  if (!el) {
    el = document.createElement('div');
    el.id = 'pratinjau-soal-paket';
    el.className = 'editor-soal-live';
    el.hidden = true;
    el.innerHTML = `
      <section class="editor-soal-live-panel" role="dialog" aria-modal="true" aria-labelledby="pspv-judul">
        <header class="esl-head"><div><span class="esl-eyebrow">PRATINJAU TRYOUT</span><h2 id="pspv-judul">Pratinjau soal</h2><p id="pspv-meta" class="muted"></p></div><button type="button" class="btn btn-secondary btn-kecil" data-pspv-tutup>Tutup</button></header>
        <div id="pspv-konten" class="pratinjau-soal-konten"></div>
        <footer class="esl-actions"><button type="button" class="btn btn-secondary" data-pspv-tutup>Kembali ke daftar</button><button type="button" class="btn btn-primary" id="pspv-edit">Edit soal</button></footer>
      </section>`;
    document.body.appendChild(el);
    el.addEventListener('click', e => {
      if (e.target === el || e.target.closest('[data-pspv-tutup]')) {
        el.hidden = true;
        document.body.classList.remove('esl-terbuka');
      }
    });
    const tombolEditPratinjauPaket = $('pspv-edit');
    if (tombolEditPratinjauPaket) tombolEditPratinjauPaket.addEventListener('click', () => {
      const row = daftarSoalPaketAktif.find(x => String(x.id) === el.dataset.soalId);
      el.hidden = true;
      if (row) bukaEditorSoalPaket(row);
    });
    document.addEventListener('keydown', e => {
      if (e.key === 'Escape' && !el.hidden) {
        el.hidden = true;
        document.body.classList.remove('esl-terbuka');
      }
    });
  }
  el.dataset.soalId = String(row.id);
  $('pspv-meta').textContent = 'Soal ' + row.nomor_soal + ' · ' + namaMapel(s.mataPelajaran) + ' · ' + tipeSoal(s);
  const isian = adaIsian(s);
  $('pspv-konten').innerHTML = `
    <div class="rev-body">
      <div><p class="rev-sub">Pertanyaan</p><div class="teks-soal">${konten(s.soal, s.gambarSoal, 'Gambar soal', s.grafik, s.visual, s.visualBlocks)}</div></div>
      <div><p class="rev-sub">${isian ? 'Kunci jawaban' : 'Pilihan jawaban'}</p>${isian ? '<div class="isian-review"><div class="kunci"><span class="muted">Kunci bilangan cacah</span><strong>' + esc(s.jawaban) + '</strong></div></div>' : '<div class="opsi-list">' + opsiReviewHTML(s, undefined) + '</div>'}<p class="rev-ket"><span>Jawaban benar: <b>${esc(kunciHuruf(s))}</b></span></p></div>
      <div class="feedback rev-pembahasan"><strong>Pembahasan</strong><div>${konten(s.pembahasan, s.gambarPembahasan, 'Gambar pembahasan')}</div></div>
    </div>`;
  el.hidden = false;
  document.body.classList.add('esl-terbuka');
  rumus(el);
}
function bukaEditorSoalPaket(row) {
  if (!ADMIN) return;
  soalPaketTarget = { row, soal: normalisasiSoalPaket(row) };
  soalLaporanTarget = null;
  soalEditorTarget = null;
  bukaEditorSoalLive();
}
function konfirmasiMulaiTryout(nama, menit, admin) {
  return new Promise((resolve) => {
    const lama = document.getElementById('modal-konfirmasi-tryout');
    if (lama) lama.remove();
    const modal = document.createElement('div');
    modal.id = 'modal-konfirmasi-tryout';
    modal.className = 'konfirmasi-tryout';
    modal.innerHTML = `
      <section class="konfirmasi-tryout-panel" role="dialog" aria-modal="true" aria-labelledby="kty-judul" aria-describedby="kty-deskripsi">
        <span class="kty-eyebrow">PERSIAPAN TRYOUT</span>
        <h2 id="kty-judul">Mulai tryout sekarang?</h2>
        <p class="kty-nama"></p>
        <div class="kty-info"><span>Durasi</span><strong>${menit} menit</strong></div>
        <p id="kty-deskripsi" class="kty-deskripsi">${admin ? 'Paket akan dibuka dalam mode simulasi admin.' : 'Pastikan kamu sudah siap. Waktu akan mulai dihitung setelah tryout dibuka.'}</p>
        <div class="kty-actions">
          <button type="button" class="btn btn-secondary" data-kty-batal>Belum</button>
          <button type="button" class="btn btn-primary" data-kty-mulai>Mulai tryout</button>
        </div>
      </section>`;
    modal.querySelector('.kty-nama').textContent = nama;
    document.body.appendChild(modal);
    document.body.classList.add('kty-terbuka');
    let selesai = false;
    const tutup = (hasil) => {
      if (selesai) return;
      selesai = true;
      document.removeEventListener('keydown', tombolKeyboard);
      modal.remove();
      document.body.classList.remove('kty-terbuka');
      resolve(hasil);
    };
    const tombolKeyboard = (e) => {
      if (e.key === 'Escape') tutup(false);
    };
    modal.querySelector('[data-kty-batal]').addEventListener('click', () => tutup(false));
    modal.querySelector('[data-kty-mulai]').addEventListener('click', () => tutup(true));
    modal.addEventListener('click', (e) => { if (e.target === modal) tutup(false); });
    document.addEventListener('keydown', tombolKeyboard);
    modal.querySelector('[data-kty-mulai]').focus();
  });
}

async function mulaiTryoutPaket(id, nama, durasi) {
  if (!AkunApp.sesi()) return alert('Silakan masuk terlebih dahulu untuk mengikuti Tryout.');
  const menit = Math.max(1, Number(durasi) || 20);
  if (!(await konfirmasiMulaiTryout(nama, menit, ADMIN))) return;
  try {
    const rows = await rest('tryout_soal?select=id,nomor_soal,kategori,tipe_soal,data&paket_id=eq.' + encodeURIComponent(id) + '&order=nomor_soal.asc');
    if (!Array.isArray(rows) || !rows.length) throw new Error('Soal dalam paket belum tersedia.');
    const soal = rows.map((r) => {
      // Kolom data lama tersimpan sebagai JSON string di sebagian paket, bukan object JSON langsung.
      const dataSoal = typeof r.data === 'string' ? JSON.parse(r.data) : (r.data || {});
      const tipeMentah = String(dataSoal.tipe || r.tipe_soal || 'pg').toLowerCase();
      const tipeNormal = ['isian', 'isian_bilangan_cacah'].includes(tipeMentah) ? 'isian' : (tipeMentah === 'pg_kompleks' ? 'kompleks' : tipeMentah);
      return {
        ...dataSoal,
        id: String(r.id),
        mataPelajaran: dataSoal.mataPelajaran || r.kategori || 'PK',
        topik: dataSoal.topik || (r.kategori === 'PM' ? 'Tryout PM' : 'Tryout PK'),
        tipe: tipeNormal,
        sumber: 'tryout-paket'
      };
    });
    if (sesi && sesi.aktif) {
      if (!confirm('Sesi sebelumnya masih aktif. Akhiri sesi tersebut dan mulai Tryout ini?')) return;
      clearInterval(sesi.timer);
      sesi.aktif = false;
    }
    sesi = {
      mode: 'tryout',
      soal,
      sumberSoal: soal.map(() => 'personal'),
      aktif: true,
      i: 0,
      mulai: Date.now(),
      timer: null,
      statAwal: JSON.parse(JSON.stringify(Penyimpanan.ambil())),
      jawab: soal.map(() => null),
      kunci: soal.map(() => false),
      sisa: menit * 60,
      sisaAwal: menit * 60,
      durasiMaks: menit * 60,
      paketTryoutId: id,
      paketTryoutNama: nama
    };
    simpanSesiAktif();
    $('timer').hidden = false;
    jalankanTimerSesi();
    tampil('kuis');
    $('ex-detail').open = window.innerWidth >= 900;
    renderSoal();
  } catch (err) {
    console.error('Gagal memulai paket Tryout:', err);
    alert('Paket Tryout belum dapat dimulai: ' + (err.message || 'Terjadi kesalahan.'));
  }
}
function aktifkanInteraksiKartuTryout() {
  const wadah = $('daftar-paket-tryout');
  if (!wadah || wadah.dataset.interaksiTryout === '1') return;
  wadah.dataset.interaksiTryout = '1';
  wadah.addEventListener('click', (e) => {
    const aksi = e.target.closest('[data-aksi-paket]');
    if (!aksi) return;
    e.preventDefault();
    e.stopPropagation();
    const kartu = aksi.closest('.tryout-paket[data-paket-id]');
    if (!kartu) return;
    if (aksi.dataset.aksiPaket === 'kelola') bukaPengelolaSoalPaket(kartu.dataset.paketId, kartu.dataset.paketNama || 'Paket Tryout');
    if (aksi.dataset.aksiPaket === 'kalibrasi-irt') jalankanKalibrasiIRT(kartu.dataset.paketId, kartu.dataset.paketNama || 'Paket Tryout');
    if (aksi.dataset.aksiPaket === 'mulai') mulaiTryoutPaket(kartu.dataset.paketId, kartu.dataset.paketNama || 'Tryout', kartu.dataset.paketDurasi);
  });
}

function tampil(id) {
  let signupFlowActive = false;
  try { signupFlowActive = localStorage.getItem('utbk_signup_flow_active') === '1'; } catch (e) {}
  if (!AkunApp.sesi() && signupFlowActive) {
    // Saat onboarding akun baru berjalan, navigasi halaman tamu tidak boleh
    // mengambil alih layar, termasuk dari fallback navigasi perangkat mobile.
    if (!document.documentElement.classList.contains('ob-on') &&
        typeof window.mulaiOnboardingPublik === 'function') {
      window.mulaiOnboardingPublik(false);
    }
    return;
  }
  terapkanAksesTamu();
  if (!AkunApp.sesi() && !['setup', 'tryout', 'kuis', 'hasil', 'review'].includes(id)) id = 'setup';
  const aktif = ({
    materi: 'materi',
    statistik: 'statistik',
    riwayatdetail: 'statistik',
    koleksi: 'koleksi',
    bank: 'bank',
    'laporan-admin': 'laporan-admin',
    pengaturan: 'pengaturan',
    setup: 'setup',
    tryout: 'tryout',
    kuis: 'setup',
    hasil: 'setup',
    review: 'setup',
    rekomendasi: 'rekomendasi',
    profil: 'profil',
    publik: 'profil'
  })[id] || 'menu';
  document.querySelectorAll('.halaman').forEach((h) => (h.hidden = h.id !== id));
  document.body.dataset.hal = id;
  document.body.classList.toggle('materi-page-active', id === 'materi');
  labelNavigasiAndroid(id);
  tutupMenuAndroid(false);
  // NARO's floating launcher is outside the page DOM; clear its question context
  // as soon as navigation leaves the quiz screen.
  if (id !== 'kuis' && window.NAROWorkerUI?.setContext) {
    window.NAROWorkerUI.setContext(null, null, null);
  }
  if (id === 'tryout') renderDaftarTryout();
  const tombolProfil = $('btn-profil');
  if (tombolProfil) tombolProfil.hidden = id === 'kuis';
  if (id === 'menu') renderBeranda();
  if (id === 'koleksi') renderKoleksiSoal();
  if (id === 'setup') {
    if (!AkunApp.sesi()) {
      const latihan = document.querySelector('input[name="mode"][value="latihan"]');
      if (latihan) latihan.checked = true;
      const bawaan = document.querySelector('input[name="sumber"][value="bawaan"]');
      if (bawaan) bawaan.checked = true;
      renderPilihSumber();
    }
    if (!window._dariMateri) window._subAktif = null;
    window._dariMateri = false;
    terapkanDefaultSetup();
    syncBlokWaktu();
    // Hitung ulang daftar dan jumlah subtopik setiap kali halaman sesi dibuka.
    buatTopik();
    // Refresh soal bawaan saat Latihan dibuka, agar soal baru segera masuk ke filter.
    // Fungsi ini dibatasi 15 detik dan dilewati saat mode editor admin aktif.
    if (!modeAdmin) pastikanSoalBawaanUntukSetup();
  }
  if (AkunApp.sesi()) sinkron().catch(() => {});
  document.querySelectorAll('.nav-link').forEach((a) => a.classList.toggle('aktif', a.dataset.hal === aktif));
  window.scrollTo(0, 0);
}
const nilai = (name) => { const el = document.querySelector(`input[name="${name}"]:checked, select[name="${name}"]`); return el ? el.value : ''; };
const centang = (wadah) => [...document.querySelectorAll(`#${wadah} input:checked`)].map((i) => i.value);

// ---------- Hak akses pengguna tamu ----------
// Pengunjung tanpa sesi hanya dapat mengerjakan latihan dari bank soal bawaan.
function terapkanAksesTamu() {
  const tamu = !AkunApp.sesi();
  document.body.classList.toggle('mode-tamu', tamu);
  const nav = document.querySelector('.side-nav');
  if (nav) nav.hidden = tamu;
  const navBawah = document.querySelector('.bottomnav');
  if (navBawah) navBawah.hidden = tamu;
  const tryout = document.querySelector('input[name="mode"][value="tryout"]');
  if (tryout) {
    const label = tryout.closest('label');
    if (label) label.hidden = tamu;
    if (tamu) {
      const latihan = document.querySelector('input[name="mode"][value="latihan"]');
      if (latihan) latihan.checked = true;
    }
  }
  let notice = $('guest-notice');
  if (!notice) {
    notice = document.createElement('aside');
    notice.id = 'guest-notice';
    notice.className = 'guest-notice';
    notice.innerHTML = '<div class="guest-notice-copy"><strong>Mode tamu</strong><p>Kamu bisa mencoba latihan dan melihat pembahasan. Progres, riwayat, statistik, serta fitur akun tersedia setelah masuk.</p></div><div class="guest-notice-actions"><button type="button" class="btn btn-secondary btn-kecil" id="guest-login">Masuk</button><button type="button" class="btn btn-primary btn-kecil" id="guest-signup">Buat akun</button></div>';
    const setup = $('setup');
    if (setup) setup.insertBefore(notice, setup.firstChild);
    // Pengguna yang sudah memilih mode tamu tetap harus bisa kembali ke autentikasi
    // email. Jangan langsung lempar tombol "Masuk" ke Google OAuth.
    const bukaAutentikasi = (mode) => {
      if (typeof window.tampilWelcome === 'function') {
        window.tampilWelcome(mode);
      } else {
        console.error('Halaman autentikasi belum siap dibuka.');
      }
    };
    notice.querySelector('#guest-login').addEventListener('click', () => bukaAutentikasi('masuk'));
    notice.querySelector('#guest-signup').addEventListener('click', () => bukaAutentikasi('daftar'));
  }
  notice.hidden = !tamu;
}

// ---------- Menu & filter ----------
// Pilihan sumber soal: semua, bawaan, bank saya, lalu tiap folder
function renderPilihSumber({ pertahankanPilihan = false } = {}) {
  const tamu = !AkunApp.sesi();
  const cur = document.querySelector('input[name="sumber"]:checked')?.value || (tamu ? 'bawaan' : 'semua');
  const folders = tamu ? [] : BankFolder.ambil();
  const adaTanpa = !tamu && BankSoal.ambil().some((s) => !s.folderId);
  const dasar = tamu ? [['bawaan', 'Soal bawaan']] : [['semua', 'Semua soal'], ['bawaan', 'Soal bawaan'], ['bank', 'Bank saya']];
  const fol = folders.map((f) => ['f:' + f.id, f.nama]).concat(adaTanpa ? [['g:none', 'Belum dikelompokkan']] : []);
  const ada = (v) => dasar.some((o) => o[0] === v) || fol.some((o) => o[0] === v);
  const val = tamu ? 'bawaan' : (ada(cur) ? cur : 'semua');
  const radio = (v, t, lbl) => `<label class="chip"><input type="radio" name="sumber" value="${esc(v)}" ${v === val ? 'checked' : ''}><span>${esc(lbl || t)}</span></label>`;
  const ikFolder = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/></svg>';
  const ikPanah = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg>';
  let html = `<div class="seg" role="radiogroup" aria-label="Sumber soal">${dasar.map(([v, t]) => radio(v, t)).join('')}</div>`;
  if (fol.length) {
    html += `<div class="fcombo" id="fcombo">
        <button type="button" class="fcombo-btn" id="fcombo-btn" aria-haspopup="listbox" aria-expanded="false">${ikFolder}<span class="fc-teks">Semua folder</span>${ikPanah}</button>
        <div class="fcombo-pop" id="fcombo-pop" hidden>
          <input class="input" type="search" id="fcombo-cari" placeholder="Cari nama folder..." autocomplete="off" aria-label="Cari folder">
          <ul class="fcombo-list" id="fcombo-list" role="listbox" aria-label="Folder">
            <li><button type="button" role="option" data-fv="bank">Semua folder</button></li>
            ${fol.map(([v, t]) => `<li><button type="button" role="option" data-fv="${esc(v)}" data-nama="${esc(t.toLowerCase())}">${esc(t)}</button></li>`).join('')}
          </ul>
          <p class="fcombo-nihil" id="fcombo-nihil" hidden>Tidak ada folder yang cocok.</p>
        </div>
      </div>
      <div class="flt-aktif" id="folder-aktif" hidden><span class="flt-tag">Folder aktif: <b></b><button type="button" id="folder-hapus" aria-label="Hapus filter folder">&times;</button></span></div>
      <div class="sr-only">${fol.map(([v, t]) => radio(v, t, 'Folder: ' + t)).join('')}</div>`;
  }
  $('pilih-sumber').innerHTML = html;
  buatTopik({ pertahankanPilihan });
  sinkronFolderUI();
}
function pilihSumberNilai(v) {
  const r = document.querySelector(`input[name="sumber"][value="${CSS.escape(v)}"]`);
  if (!r) return;
  r.checked = true;
  r.dispatchEvent(new Event('change', { bubbles: true }));
}
function tutupFolderPop() {
  const pop = $('fcombo-pop'), b = $('fcombo-btn');
  if (pop) pop.hidden = true;
  if (b) b.setAttribute('aria-expanded', 'false');
}
// Menyamakan tampilan dropdown folder, penanda folder aktif, dan tombol reset dengan pilihan sebenarnya
function sinkronFolderUI() {
  const i = document.querySelector('input[name="sumber"]:checked');
  const v = i ? i.value : 'semua', folderAktif = /^(f|g):/.test(v);
  const btn = $('fcombo-btn');
  if (btn) {
    const nama = folderAktif && i && i.nextElementSibling ? i.nextElementSibling.textContent.replace(/^Folder: /, '') : '';
    btn.classList.toggle('aktif', folderAktif);
    btn.querySelector('.fc-teks').innerHTML = folderAktif ? esc(nama) : 'Semua folder';
    const bar = $('folder-aktif');
    bar.hidden = !folderAktif;
    if (folderAktif) bar.querySelector('b').textContent = nama;
    document.querySelectorAll('#fcombo-list button').forEach((b) => {
      b.setAttribute('aria-selected', String(b.dataset.fv === v || (b.dataset.fv === 'bank' && !folderAktif && v === 'bank')));
    });
  }
  const wadah = $('flt-setup');
  if (!wadah) return;
  const m = document.querySelector('input[name="mapel"]:checked');
  const mv = m ? m.value : 'semua';
  const tag = [];
  if (/^(f|g):/.test(v)) tag.push(['Folder', i.nextElementSibling.textContent.replace(/^Folder: /, '')]);
  else if (v !== 'semua') tag.push(['Sumber', i && i.nextElementSibling ? i.nextElementSibling.textContent : v]);
  if (mv !== 'semua') tag.push(['Mata pelajaran', m.nextElementSibling.textContent]);
  wadah.hidden = !tag.length;
  wadah.innerHTML = tag.length ? `<span>Filter aktif:</span>${tag.map(([a, b]) => `<span class="flt-tag">${esc(a)}: ${esc(b)}</span>`).join('')}<button type="button" class="flt-reset" id="flt-reset-setup">Reset filter</button>` : '';
}
$('pilih-sumber').addEventListener('click', (e) => {
  const b = e.target.closest('#fcombo-btn'), o = e.target.closest('[data-fv]');
  if (b) {
    const pop = $('fcombo-pop'), buka = pop.hidden;
    pop.hidden = !buka;
    b.setAttribute('aria-expanded', String(buka));
    if (buka) { const c = $('fcombo-cari'); c.value = ''; filterFolderList(''); c.focus(); }
    return;
  }
  if (o) { pilihSumberNilai(o.dataset.fv); tutupFolderPop(); return; }
  if (e.target.closest('#folder-hapus')) pilihSumberNilai('bank');
});
function filterFolderList(q) {
  q = q.trim().toLowerCase();
  let ada = 0;
  document.querySelectorAll('#fcombo-list li').forEach((li) => {
    const b = li.querySelector('button'), ok = b.dataset.fv === 'bank' ? !q : (b.dataset.nama || '').includes(q);
    li.hidden = !ok; if (ok) ada++;
  });
  $('fcombo-nihil').hidden = ada > 0;
}
$('pilih-sumber').addEventListener('input', (e) => { if (e.target.id === 'fcombo-cari') filterFolderList(e.target.value); });
$('pilih-sumber').addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && $('fcombo-pop') && !$('fcombo-pop').hidden) { tutupFolderPop(); $('fcombo-btn').focus(); }
});
document.addEventListener('click', (e) => { if ($('fcombo-pop') && !$('fcombo-pop').hidden && !e.target.closest('#fcombo')) tutupFolderPop(); });
document.addEventListener('click', (e) => {
  if (!e.target.closest('#flt-reset-setup')) return;
  ['sumber', 'mapel'].forEach((nm) => { const r = document.querySelector(`input[name="${nm}"][value="semua"]`); if (r) { r.checked = true; r.dispatchEvent(new Event('change', { bubbles: true })); } });
});
// Subtopik satu soal (bisa lebih dari satu), dari subtopikId / subtopikIds.
function idSub(s) { return [...new Set([s.subtopikId, ...(s.subtopikIds || [])].filter(Boolean))]; }
// Padanan ID subtopik bank lama ke struktur PM yang sekarang. Dibuat sekali, bukan per soal.
const SUBTOPIK_PM_LAMA = {
  'pk.bilangan-dan-operasi.aritmetika-sosial.untung-rugi': 'pm.kuantitas-dan-aritmetika.bilangan-dalam-konteks.persentase-dalam-permasalahan-sehari-hari',
  'pk.aljabar.fungsi.fungsi-kuadrat': 'pm.aljabar-dan-pemodelan.fungsi-dan-hubungan-variabel.interpretasi-fungsi-dan-grafik',
  'pk.aljabar.fungsi.fungsi-linear': 'pm.aljabar-dan-pemodelan.fungsi-dan-hubungan-variabel.interpretasi-fungsi-dan-grafik',
  'pk.geometri-dan-pengukuran.bangun-datar.luas-persegi-panjang': 'pm.geometri-dan-pengukuran.pengukuran-dan-bentuk.luas-dan-volume-dalam-penerapan',
  'pk.bilangan-dan-operasi.pengukuran.jarak-kecepatan-waktu': 'pm.kuantitas-dan-aritmetika.bilangan-dalam-konteks.satuan-dan-konversi',
  'pk.analisis-data-dan-statistika.peluang.peluang-sederhana': 'pm.peluang-dan-pengambilan-keputusan.peluang-dan-keputusan.menghitung-kemungkinan-kejadian',
  'pk.bilangan-dan-operasi.persentase.persentase': 'pm.kuantitas-dan-aritmetika.bilangan-dalam-konteks.persentase-dalam-permasalahan-sehari-hari',
  'pk.aljabar.pertidaksamaan.pertidaksamaan-linear': 'pm.aljabar-dan-pemodelan.pemodelan-aljabar.membuat-model-matematika',
  'pk.aljabar.pola-bilangan.barisan-aritmetika': 'pm.aljabar-dan-pemodelan.fungsi-dan-hubungan-variabel.pola-hubungan-antarvariabel',
  'pk.bilangan-dan-operasi.rasio-dan-perbandingan.rasio': 'pm.kuantitas-dan-aritmetika.bilangan-dalam-konteks.rasio-dan-proporsi-kontekstual',
  'pk.aljabar.sistem-persamaan.spldv': 'pm.aljabar-dan-pemodelan.pemodelan-aljabar.sistem-persamaan',
  'pk.aljabar.sistem-persamaan.sistem-persamaan-linear-dua-variabel': 'pm.aljabar-dan-pemodelan.pemodelan-aljabar.sistem-persamaan',
  'pk.analisis-data-dan-statistika.ukuran-pemusatan.mean': 'pm.analisis-data-dan-statistika.data-dan-statistika.menghitung-nilai-statistik'
};
// Gunakan hanya ID subtopik yang memang berada di bawah topik soal pada mapel yang sama.
function idSubLatihan(s) {
  const tax = topikTaxUntukSoal(s);
  if (!tax) return [];
  const sah = new Set((tax.topik.sub || []).map((sb) => sb.id));
  return idSub(s).map((id) => SUBTOPIK_PM_LAMA[id] || id).filter((id) => id === tax.topik.id || sah.has(id));
}
// Pilihan disimpan berdasarkan ID taksonomi, bukan nama tampilan.
function pilihanTaksonomiLatihan() {
  const pilihan = new Map();
  document.querySelectorAll('#pilih-topik .tp-blok').forEach((blok) => {
    const tp = blok.querySelector('input[data-tp]');
    if (!tp || !tp.checked) return;
    const sub = [...blok.querySelectorAll('input[data-sub]')];
    const terpilih = sub.filter((i) => i.checked).map((i) => i.dataset.sub);
    pilihan.set(tp.dataset.tpId || ('nama:' + tp.value), {
      punyaSubtopik: sub.length > 0,
      semuaSubtopik: sub.length > 0 && terpilih.length === sub.length,
      topikId: tp.dataset.tpId || '',
      subtopik: new Set(terpilih)
    });
  });
  return pilihan;
}
function lolosPilihanTaksonomi(s, pilihan) {
  const tax = topikTaxUntukSoal(s);
  const kunci = tax ? tax.topik.id : (modeAdmin && s.topik ? 'nama:' + s.topik : '');
  const filter = kunci ? pilihan.get(kunci) : null;
  if (!filter) return false;
  if (!filter.punyaSubtopik) return true;
  const ids = idSubLatihan(s);
  // Soal yang hanya diketahui sampai tingkat topik masuk hanya saat semua subtopik dipilih.
  if (!ids.length || ids.includes(filter.topikId)) return filter.semuaSubtopik;
  return ids.some((id) => filter.subtopik.has(id));
}
function labelSub(blok) {
  const t = blok.querySelector('[data-sb]');
  if (!t) return;
  const a = [...blok.querySelectorAll('input[data-sub]')], c = a.filter((i) => i.checked).length;
  t.textContent = c === a.length ? `${a.length} subtopik` : `${c} dari ${a.length} subtopik`;
}
function ringkasTopik(bukaSebelumnya = false) {
  const pilihan = [...document.querySelectorAll('#pilih-topik .tp-blok')].map((blok) => {
    const tp = blok.querySelector('input[data-tp]');
    if (!tp || !tp.checked) return null;
    const subtopik = [...blok.querySelectorAll('input[data-sub]:checked')]
      .map((i) => i.nextElementSibling ? i.nextElementSibling.textContent.trim() : '')
      .filter(Boolean);
    return { nama: tp.value, subtopik };
  }).filter(Boolean);

  if (!pilihan.length) return '<span class="ringkas-topik-kosong">Belum ada topik dipilih.</span>';

  const item = (data) => `<li class="ringkas-topik-item"><strong>${esc(data.nama)}</strong>${data.subtopik.length
    ? `<span>${data.subtopik.map(esc).join(' · ')}</span>`
    : ''}</li>`;
  const pratinjauItem = (data) => {
    const sub = data.subtopik.slice(0, 2);
    const sisa = data.subtopik.length - sub.length;
    return `<span class="ringkas-topik-pratinjau-item"><strong>${esc(data.nama)}</strong>${sub.length
      ? `<span>${sub.map(esc).join(' · ')}${sisa > 0 ? ` · +${sisa} subtopik` : ''}</span>`
      : ''}</span>`;
  };

  const perluRingkas = pilihan.length > 3 || pilihan.some((x) => x.subtopik.length > 2);
  if (!perluRingkas) {
    return `<ul class="ringkas-topik-daftar">${pilihan.map(item).join('')}</ul>`;
  }

  const pratinjau = pilihan.slice(0, 3).map(pratinjauItem).join('');
  const lengkap = pilihan.map(item).join('');
  return `<details class="ringkas-topik-detail"${bukaSebelumnya ? ' open' : ''}>
    <summary>
      <span class="ringkas-topik-pratinjau">${pratinjau}</span>
      <span class="ringkas-topik-lihat">Lihat rincian lengkap</span>
      <span class="ringkas-topik-tutup">Tutup daftar</span>
    </summary>
    <ul class="ringkas-topik-daftar ringkas-topik-daftar-lengkap">${lengkap}</ul>
  </details>`;
}
// Daftar topik dibangun dari taksonomi (sama dengan Jelajahi Materi), bukan dari soal yang ada,
// supaya hierarki tetap tampil walau sumber soal masih kosong atau belum termuat.
function buatTopik({ pertahankanPilihan = false } = {}) {
  const statusLama = new Map();
  const grupTerbukaLama = new Set();
  const filterTouchedLama = !!window._filterTopikTouched;
  if (pertahankanPilihan) {
    document.querySelectorAll('#pilih-topik .tp-blok').forEach((blok) => {
      const tp = blok.querySelector('input[data-tp]');
      if (!tp) return;
      const kunci = tp.dataset.tpId || ('nama:' + tp.value);
      statusLama.set(kunci, {
        checked: tp.checked,
        subtopik: new Set([...blok.querySelectorAll('input[data-sub]:checked')].map((i) => i.dataset.sub)),
        terbuka: blok.classList.contains('buka')
      });
    });
    document.querySelectorAll('#pilih-topik .pv-grup:not(.tutup)').forEach((grup) => grupTerbukaLama.add(grup.dataset.kunci));
  }
  const mapel = nilai('mapel');
  const soalPilih = sumberSoal().filter((s) => (mapel === 'semua' || mapelSoalTaksonomi(s) === mapel) && (modeAdmin || s.status !== 'draf'));
  const jTopik = {}, jSub = {}, jLain = {};
  soalPilih.forEach((s) => {
    const tax = topikTaxUntukSoal(s);
    if (tax) jTopik[tax.topik.id] = (jTopik[tax.topik.id] || 0) + 1;
    else {
      const nama = s.topik || 'Topik belum dipetakan';
      jLain[nama] = (jLain[nama] || 0) + 1;
    }
    idSubLatihan(s).forEach((id) => { jSub[id] = (jSub[id] || 0) + 1; });
  });
  const dikenal = new Set(), grup = [];
  Object.keys(TAKSONOMI).forEach((k) => TAKSONOMI[k].rumpun.forEach((r) => {
    r.topik.forEach((tp) => dikenal.add(tp.nama));
    if (mapel !== 'semua' && k !== namaMapelTaksonomi(mapel)) return;
    const topik = r.topik.filter((tp) => !(r.sembunyiKosong && !jTopik[tp.id]));
    if (topik.length) grup.push({ kunci: k + '|' + r.id, nama: r.nama, mapel: k, topik });
  }));
  const lain = Object.keys(jLain).filter((n) => !dikenal.has(n)).sort((x, y) => x.localeCompare(y));
  // Topik di luar taksonomi tetap dapat diaudit admin, tetapi tidak menjadi pilihan pengguna.
  if (modeAdmin && lain.length) grup.push({ kunci: '_lain', nama: 'Belum dipetakan ke taksonomi', mapel: '', topik: lain.map((n) => ({ nama: n, sub: [] })) });
  const blok = (tp) => {
    const kunci = tp.id || ('nama:' + tp.nama);
    const lama = pertahankanPilihan ? statusLama.get(kunci) : null;
    const n = tp.id ? (jTopik[tp.id] || 0) : (jLain[tp.nama] || 0);
    const subs = tp.sub || [];
    const terbuka = lama ? lama.terbuka : false;
    return `<div class="tp-blok${n ? '' : ' nol'}${terbuka ? ' buka' : ''}">
      <label class="chip pv-chip"><input type="checkbox" value="${esc(tp.nama)}" data-tp data-tp-id="${esc(tp.id || '')}" ${lama ? (lama.checked ? 'checked' : '') : 'checked'}><span>${esc(tp.nama)}</span><em>${n} soal</em></label>
      ${subs.length ? `<button type="button" class="sb-toggle" data-sb aria-expanded="${terbuka}">${subs.length} subtopik</button>
      <div class="sb-isi" ${terbuka ? '' : 'hidden'}>${subs.map((sb) => `<label class="chip sb-chip${jSub[sb.id] ? '' : ' nol'}"><input type="checkbox" data-sub="${esc(sb.id)}" ${lama ? (lama.subtopik.has(sb.id) ? 'checked' : '') : 'checked'}><span>${esc(sb.nama)}</span><em>${jSub[sb.id] || 0}</em></label>`).join('')}</div>` : ''}
    </div>`;
  };
  const html = grup.map((g) => {
    const totalSoal = g.topik.reduce((t, tp) => t + (tp.id ? (jTopik[tp.id] || 0) : (jLain[tp.nama] || 0)), 0);
    const jmlSub = g.topik.reduce((t, tp) => t + (tp.sub || []).length, 0);
    const kodeMapel = g.mapel === 'Pengetahuan Kuantitatif' ? 'PK' : g.mapel === 'Penalaran Matematika' ? 'PM' : g.mapel;
    const labelMapel = document.documentElement.classList.contains('perangkat-android') ? kodeMapel : g.mapel;
    const tag = g.mapel ? `<span class="pv-tag">${esc(labelMapel)}</span>` : '';
    const bukaGrup = pertahankanPilihan ? grupTerbukaLama.has(g.kunci) : window._pvBuka && window._pvBuka.has(g.kunci);
    return `<div class="pv-grup${bukaGrup ? '' : ' tutup'}" data-kunci="${esc(g.kunci)}">
      <div class="pv-head">
        <button type="button" class="pv-judul" data-buka aria-expanded="${!!bukaGrup}"><span class="pv-panah">${bukaGrup ? '&#9662;' : '&#9656;'}</span><span class="pv-dot"></span>${esc(g.nama)}${tag}</button>
        <span class="pv-jml">${g.topik.length} topik${jmlSub ? ' · ' + jmlSub + ' subtopik' : ''} · ${totalSoal} soal</span>
        <span class="pv-aksi"><button type="button" class="tp-link" data-pv="pilih">Semua</button><button type="button" class="tp-link" data-pv="kosong">Kosong</button></span>
      </div>
      <div class="pv-isi">${g.topik.map(blok).join('')}</div>
    </div>`;
  }).join('');
  const catatan = soalPilih.length ? '' : '<p class="tp-catatan muted">Belum ada soal pada sumber ini. Struktur materi tetap ditampilkan; tambahkan soal lewat Bank Soal.</p>';
  $('pilih-topik').innerHTML = catatan + html;
  window._filterTopikTouched = pertahankanPilihan ? filterTouchedLama : false;
  terapkanPencarianTopik();
  hitungSoal();
}
// Cari rumpun, topik, dan subtopik tanpa mengubah pilihan yang sudah dicentang.
function terapkanPencarianTopik() {
  const q = String($('tp-cari')?.value || '').trim().toLocaleLowerCase('id');
  let terlihat = 0;
  document.querySelectorAll('#pilih-topik .pv-grup').forEach((grup) => {
    let ada = 0;
    const namaRumpun = (grup.querySelector('.pv-judul')?.textContent || '').toLocaleLowerCase('id');
    const rumpunCocok = !!q && namaRumpun.includes(q);
    grup.querySelectorAll('.tp-blok').forEach((blok) => {
      const tp = blok.querySelector('input[data-tp]');
      const namaTopik = (tp?.value || '').toLocaleLowerCase('id');
      const sub = [...blok.querySelectorAll('input[data-sub]')];
      const cocokTopik = !q || rumpunCocok || namaTopik.includes(q);
      const cocokSub = sub.filter((i) => (i.nextElementSibling?.textContent || '').toLocaleLowerCase('id').includes(q));
      const cocok = cocokTopik || cocokSub.length > 0;
      blok.hidden = !cocok;
      if (cocok) ada++;
      sub.forEach((i) => {
        const label = i.closest('label');
        if (label) label.hidden = !!q && !cocokTopik && !cocokSub.includes(i);
      });
      if (q && !cocokTopik && cocokSub.length) {
        blok.classList.add('buka');
        const isi = blok.querySelector('.sb-isi');
        const tombol = blok.querySelector('[data-sb]');
        if (isi) isi.hidden = false;
        if (tombol) tombol.setAttribute('aria-expanded', 'true');
      }
    });
    grup.hidden = ada === 0;
    terlihat += ada;
  });
  const nihil = $('tp-nihil');
  if (nihil) nihil.hidden = terlihat > 0;
}
// Saat PK/PM berubah, bangun ulang topik sesuai kunci taksonomi (nama lengkap).
document.querySelectorAll('input[name="mapel"]').forEach((i) => i.addEventListener('change', () => {
  buatTopik();
  sinkronFolderUI();
}));
// Aksi di dalam pemilih: pilih/kosongkan per rumpun, buka subtopik, buka/tutup rumpun
$('pilih-topik').addEventListener('click', (e) => {
  const aksi = e.target.closest('[data-pv]');
  if (aksi) {
    const v = aksi.dataset.pv === 'pilih';
    const grup = aksi.closest('.pv-grup');
    if (v && !window._filterTopikTouched) {
      document.querySelectorAll('#pilih-topik .tp-blok input').forEach((i) => (i.checked = false));
      grup.querySelectorAll('.tp-blok:not([hidden])').forEach((b) => {
        b.querySelectorAll('input').forEach((i) => (i.checked = true));
        labelSub(b);
      });
      window._filterTopikTouched = true;
    } else {
      grup.querySelectorAll('.tp-blok:not([hidden])').forEach((b) => {
        b.querySelectorAll('input').forEach((i) => (i.checked = v));
        labelSub(b);
      });
    }
    $('pilih-topik').dispatchEvent(new Event('change', { bubbles: true }));
    hitungSoal();
    return;
  }
  const sb = e.target.closest('[data-sb]');
  if (sb) {
    const b = sb.closest('.tp-blok'), buka = !b.classList.contains('buka');
    b.classList.toggle('buka', buka);
    b.querySelector('.sb-isi').hidden = !buka;
    sb.setAttribute('aria-expanded', String(buka));
    return;
  }
  const bk = e.target.closest('[data-buka]');
  if (bk) {
    const g = bk.closest('.pv-grup');
    g.classList.toggle('tutup');
    const tutup = g.classList.contains('tutup');
    bk.setAttribute('aria-expanded', String(!tutup));
    bk.querySelector('.pv-panah').innerHTML = tutup ? '&#9656;' : '&#9662;';
    window._pvBuka = window._pvBuka || new Set();
    if (tutup) window._pvBuka.delete(g.dataset.kunci); else window._pvBuka.add(g.dataset.kunci);
  }
});
// Topik dan subtopiknya selalu sinkron. Pada interaksi pertama, checkbox yang diklik
// dianggap sebagai pilihan eksplisit dan otomatis mengosongkan filter lain.
$('pilih-topik').addEventListener('change', (e) => {
  const t = e.target, b = t.closest('.tp-blok');
  if (!b || (!t.matches('[data-tp]') && !t.matches('[data-sub]'))) return;
  if (!window._filterTopikTouched) {
    document.querySelectorAll('#pilih-topik .tp-blok input').forEach((i) => (i.checked = false));
    if (t.matches('[data-tp]')) {
      const tp = b.querySelector('input[data-tp]');
      tp.checked = true;
      b.querySelectorAll('input[data-sub]').forEach((i) => (i.checked = true));
    } else {
      t.checked = true;
      b.querySelector('input[data-tp]').checked = true;
    }
    window._filterTopikTouched = true;
    document.querySelectorAll('#pilih-topik .tp-blok').forEach(labelSub);
    hitungSoal();
    return;
  }
  const subs = [...b.querySelectorAll('input[data-sub]')];
  if (t.matches('[data-tp]')) subs.forEach((i) => (i.checked = t.checked));
  else if (t.matches('[data-sub]')) b.querySelector('input[data-tp]').checked = subs.some((i) => i.checked);
  labelSub(b);
  hitungSoal();
});
function soalTerfilter() {
  const mapel = nilai('mapel'), pilihan = pilihanTaksonomiLatihan(), level = nilai('level') || 'semua';
  return sumberSoal().filter((s) =>
    (mapel === 'semua' || mapelSoalTaksonomi(s) === mapel) &&
    lolosPilihanTaksonomi(s, pilihan) &&
    (level === 'semua' || level === s.tingkatKesulitan) &&
    (modeAdmin || s.status !== 'draf') &&
    (!window._subAktif || s.subtopikId === window._subAktif || (s.subtopikIds || []).includes(window._subAktif)));
}
function ringkasSesi() {
  const teks = (nm) => { const i = document.querySelector(`input[name="${nm}"]:checked`); return i && i.nextElementSibling ? i.nextElementSibling.textContent : '-'; };
  const n = soalTerfilter().length, jml = jumlahDipilih(n), mode = nilai('mode');
  const wEl = $('pilih-waktu');
  const waktu = wEl ? Number(wEl.value) : DETIK_PER_SOAL;
  const lv = ({ semua: 'Semua tingkat', mudah: 'Mudah', sedang: 'Sedang', sulit: 'Sulit' })[nilai('level')] || 'Semua tingkat';
  const b = (a, v) => `<div class="ringkas-baris"><span>${a}</span><b>${v}</b></div>`;
  $('ringkas-sesi').innerHTML = b('Sumber', esc(teks('sumber'))) + b('Mata pelajaran', esc(teks('mapel'))) +
    b('Mode', mode === 'tryout' ? `Ngebut · ${waktu} dtk/soal` : 'Santai') + b('Jumlah soal', n ? jml : 0) +
    `<div class="ringkas-baris ringkas-baris-topik"><span>Topik</span><div class="ringkas-topik-konten">${ringkasTopik(Boolean($('ringkas-sesi').querySelector('.ringkas-topik-detail')?.open))}</div></div>` + b('Kesulitan', esc(lv)) +
    (mode === 'tryout' && n ? b('Estimasi durasi', `± ${Math.ceil((jml * waktu) / 60)} menit`) : '');
  sinkronFolderUI();
}
function hitungSoal() {
  const n = soalTerfilter().length;
  const sumber = nilai('sumber');
  const info = $('info-soal');
  const pesan = n
    ? ''
    : (sumber !== 'semua' && sumber !== 'bawaan' && !BankSoal.ambil().length
      ? 'Bank soal kamu masih kosong. Buat soal dulu di menu Bank Soal.'
      : 'Belum ada soal yang cocok dengan filter. Ubah sumber, topik, atau kesulitan.');
  info.textContent = pesan;
  info.hidden = !pesan;
  info.style.display = pesan ? '' : 'none';
  $('btn-mulai').disabled = n === 0;
  ringkasSesi();
}

// ---------- Sesi soal ----------
async function mulai() {
  if (!AkunApp.sesi()) {
    const latihan = document.querySelector('input[name="mode"][value="latihan"]');
    if (latihan) latihan.checked = true;
    const bawaan = document.querySelector('input[name="sumber"][value="bawaan"]');
    if (bawaan) bawaan.checked = true;
    if (nilai('mode') !== 'latihan') return tampilkanToast('Mode tamu hanya dapat menggunakan fitur Latihan.');
  }
  // Pastikan sesi baru menggunakan bank soal terbaru, bukan salinan lokal yang lama.
  if (!modeAdmin && ['bawaan', 'semua'].includes(nilai('sumber'))) {
    const bankTerbaru = await pastikanSoalBawaanUntukSetup();
    if (!bankTerbaru) {
      tampilkanToast('Bank soal belum berhasil dimuat dari server. Periksa koneksi lalu coba mulai lagi.');
      return;
    }
  }
  migrasiSesiLama();
 const soal = acak(soalTerfilter()).slice(0, jumlahDipilih(Infinity));
const sumberSoalSesi = soal.map((s) =>
  SOAL.includes(s) ? 'bawaan' : 'personal'
);
  sesi = {
  mode: nilai('mode'), soal, sumberSoal: sumberSoalSesi,
aktif: true, i: 0, mulai: Date.now(), timer: null,
    statAwal: JSON.parse(JSON.stringify(Penyimpanan.ambil())), // untuk membandingkan sebelum dan sesudah sesi
    jawab: soal.map(() => null), kunci: soal.map(() => false),
    sisa: soal.length * DETIK_PER_SOAL
  };
  $('timer').hidden = sesi.mode !== 'tryout';
  rekamKonfigTerakhir();
  simpanSesiAktif();
  if (sesi.mode === 'tryout') jalankanTimerSesi();
  tampil('kuis');
  $('ex-detail').open = window.innerWidth >= 900;
  renderSoal();
}


/* Koleksi Soal: tersimpan per akun dan disinkronkan melalui data_pengguna. */
const KoleksiSoal = {
 KEY:'pytago_koleksi_soal',
 ambil(){try{const d=JSON.parse(localStorage.getItem(this.KEY));return Array.isArray(d)?d:[];}catch(e){return[];}},
 simpan(d){if(!AkunApp.sesi())return false;try{localStorage.setItem(this.KEY,JSON.stringify(d));sinkron().catch(()=>{});return true;}catch(e){return false;}},
 ada(id){return this.ambil().some(x=>String(x.id)===String(id));},
 toggle(s){if(!AkunApp.sesi()){alert('Masuk dengan Google untuk menyimpan soal.');return false;}const d=this.ambil(),id=String(s.id);if(d.some(x=>String(x.id)===id)){this.simpan(d.filter(x=>String(x.id)!==id));tampilkanToast('Soal dihapus dari koleksi.');}else{d.unshift({id,soal:JSON.parse(JSON.stringify(s)),status:'belum',disimpanPada:Date.now()});this.simpan(d);tampilkanToast('Soal disimpan ke Koleksi Soal.');}renderTombolKoleksi();return true;}
};
function renderTombolKoleksi(){const b=$('btn-koleksi-soal');if(!b||!sesi||!sesi.soal||!sesi.soal[sesi.i])return;const ok=KoleksiSoal.ada(sesi.soal[sesi.i].id);b.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 3h12v18l-6-4-6 4z"/></svg><span>'+(ok?'Tersimpan':'Simpan soal')+'</span>';b.classList.toggle('is-saved',ok);b.setAttribute('aria-pressed',String(ok));}
const FILTER_KOLEKSI={mapel:'',topik:'',subtopik:'',status:'semua'};
function subtopikKoleksi(s){const ids=idSub(s),out=[];for(const k of Object.keys(TAKSONOMI))for(const r of TAKSONOMI[k].rumpun)for(const tp of r.topik)for(const sb of (tp.sub||[]))if(ids.includes(sb.id))out.push({id:sb.id,nama:sb.nama});return out;}
function renderKoleksiSoal() {
 const el = $("isi-koleksi-soal");
 if (!el) return;
 if (!AkunApp.sesi()) {
  el.innerHTML = '<div class="koleksi-access"><p>Masuk untuk menyimpan dan membuka koleksi soalmu.</p><button class="koleksi-access-button" id="koleksi-masuk" type="button">Masuk dengan Google</button></div>';
  const masuk = $("koleksi-masuk");
  if (masuk) masuk.onclick = () => aksiAkun("google");
  return;
 }
 const data = KoleksiSoal.ambil();
 if (!data.length) {
  el.innerHTML = '<div class="koleksi-empty"><h2>Belum ada soal tersimpan</h2><p>Saat menemukan soal yang ingin dipelajari lagi, tekan <strong>Simpan soal</strong> ketika latihan.</p></div>';
  rumus(el);
  return;
 }
 const jumlah = { belum: 0, proses: 0, kuasai: 0 };
 data.forEach((x) => {
  const st = ["belum","proses","kuasai"].includes(x.status) ? x.status : "belum";
  jumlah[st]++;
 });
 const status = [
  {key:"semua",label:"Semua soal",count:data.length},
  {key:"belum",label:"Belum dipelajari",count:jumlah.belum},
  {key:"proses",label:"Sedang dipelajari",count:jumlah.proses},
  {key:"kuasai",label:"Dikuasai",count:jumlah.kuasai}
 ];
 const maps = [...new Set(data.map(x => (x.soal||{}).mataPelajaran).filter(Boolean))].sort();
 if (!maps.includes(FILTER_KOLEKSI.mapel)) FILTER_KOLEKSI.mapel = "";
 const dataMapel = data.filter(x => !FILTER_KOLEKSI.mapel || (x.soal||{}).mataPelajaran === FILTER_KOLEKSI.mapel);
 const tops = [...new Set(dataMapel.map(x => namaTopikResmi(x.soal||{})).filter(Boolean))].sort();
 if (!tops.includes(FILTER_KOLEKSI.topik)) FILTER_KOLEKSI.topik = "";
 const dataTopik = dataMapel.filter(x => !FILTER_KOLEKSI.topik || namaTopikResmi(x.soal||{}) === FILTER_KOLEKSI.topik);
 const subs = [];
 dataTopik.forEach(x => subtopikKoleksi(x.soal||{}).forEach(sb => { if (!subs.some(y => y.id === sb.id)) subs.push(sb); }));
 if (!subs.some(x => x.id === FILTER_KOLEKSI.subtopik)) FILTER_KOLEKSI.subtopik = "";
 if (!["semua","belum","proses","kuasai"].includes(FILTER_KOLEKSI.status)) FILTER_KOLEKSI.status = "semua";
 const hasil = data.filter(x => {
  const s = x.soal||{}, st = ["belum","proses","kuasai"].includes(x.status) ? x.status : "belum";
  return (!FILTER_KOLEKSI.mapel || s.mataPelajaran === FILTER_KOLEKSI.mapel)
   && (!FILTER_KOLEKSI.topik || namaTopikResmi(s) === FILTER_KOLEKSI.topik)
   && (!FILTER_KOLEKSI.subtopik || idSub(s).includes(FILTER_KOLEKSI.subtopik))
   && (FILTER_KOLEKSI.status === "semua" || st === FILTER_KOLEKSI.status);
 });
 const panah = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg>';
 const combo = (key,label,current,items,defaultLabel,withSearch=true,itemId="") => {
  const options = itemId ? items : [{value:"",label:defaultLabel}].concat(items);
  const selected = options.find(o => String(o.value) === String(current)) || options[0];
  const popId = "koleksi-pop-" + key + (itemId ? "-" + String(itemId).replace(/[^a-z0-9_-]/gi,"-") : "");
  return '<div class="fcombo '+(itemId ? "koleksi-status-combo" : "koleksi-filter-combo")+'">' +
   '<button type="button" class="fcombo-btn" data-koleksi-dropdown aria-haspopup="listbox" aria-expanded="false" aria-controls="'+popId+'">'+
    (itemId ? '<span class="koleksi-status-dot" data-status="'+esc(current)+'" aria-hidden="true"></span>' : '')+
    '<span class="fc-teks">'+esc(selected.label)+'</span>'+panah+'</button>'+
   '<div class="fcombo-pop" id="'+popId+'" hidden>'+
    (withSearch ? '<input class="input" type="search" data-koleksi-search placeholder="Cari '+esc(label.toLowerCase())+'..." autocomplete="off" aria-label="Cari '+esc(label.toLowerCase())+'">' : '')+
    '<ul class="fcombo-list" role="listbox" aria-label="'+esc(label)+'">'+
     options.map(o => '<li><button type="button" role="option" data-koleksi-choice="'+(itemId?"status":"filter")+'" '+(itemId?'data-id="'+esc(itemId)+'"':'data-filter="'+esc(key)+'"')+' data-value="'+esc(o.value)+'" aria-selected="'+String(String(o.value)===String(current))+'">'+esc(o.label)+'</button></li>').join("")+
    '</ul><p class="fcombo-nihil" data-koleksi-no-match hidden>Tidak ada pilihan yang cocok.</p></div></div>';
 };
 const cards = hasil.map((x,i) => {
  const s=x.soal||{}, st=["belum","proses","kuasai"].includes(x.status)?x.status:"belum";
  const subText=subtopikKoleksi(s).map(sb=>esc(sb.nama)).join(" · ");
  const jawaban=!adaIsian(s)&&Array.isArray(s.opsi)
   ?(adaGanda(s)?s.jawaban:[s.jawaban]).map(k=>{
      const n=indeksAngka(k);
      return Number.isInteger(n)&&s.opsi[n]!==undefined?'<div class="koleksi-opsi"><b>'+labelOpsi(n)+'.</b><span class="koleksi-opsi-isi">'+sanitize(s.opsi[n])+'</span></div>':"";
    }).join("")
   :"";
  const statusLabel=(status.find(q=>q.key===st)||status[1]).label;
  const statusCombo=combo("status","Status belajar",st,[
   {value:"belum",label:"Belum dipelajari"},
   {value:"proses",label:"Sedang dipelajari"},
   {value:"kuasai",label:"Dikuasai"}
  ],statusLabel,false,x.id);
  return '<article class="koleksi-item">'+
   '<header class="koleksi-card-head"><span class="koleksi-index" aria-hidden="true">'+String(i+1).padStart(2,"0")+'</span><div class="koleksi-card-ident">'+
    '<div class="koleksi-meta"><span class="koleksi-mapel">'+esc(namaMapel(s.mataPelajaran)||s.mataPelajaran||"Soal")+'</span><span aria-hidden="true">·</span><span class="koleksi-topik">'+esc(namaTopikResmi(s)||"Tanpa topik")+'</span></div>'+
    (subText?'<p class="koleksi-subtopics">'+subText+'</p>':"")+
   '</div></header>'+
   '<div class="koleksi-question">'+konten(s.soal||"Konten soal tidak tersedia.",s.gambarSoal,"Gambar soal",s.grafik,s.visual,s.visualBlocks)+'</div>'+
   '<section class="koleksi-answer" aria-label="Kunci jawaban"><div class="koleksi-answer-heading"><span>Kunci jawaban</span><strong>'+esc(kunciHuruf(s)||"—")+'</strong></div>'+(jawaban?'<div class="koleksi-kunci-isi">'+jawaban+'</div>':"")+'</section>'+
   '<details class="koleksi-pembahasan"><summary>Lihat pembahasan</summary><div class="koleksi-explanation">'+konten(s.pembahasan||"Pembahasan belum tersedia.",s.gambarPembahasan,"Gambar pembahasan",s.grafikPembahasan)+'</div></details>'+
   '<footer class="koleksi-card-actions"><label class="koleksi-status-control"><span>Status belajar</span>'+statusCombo+'</label>'+
   '<button class="koleksi-delete" type="button" data-koleksi-hapus="'+esc(x.id)+'" title="Hapus dari koleksi" aria-label="Hapus soal dari koleksi"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 6h18M8 6V4h8v2m3 0-1 14H6L5 6m4 4v6m6-6v6"/></svg><span>Hapus</span></button></footer>'+
  '</article>';
 }).join("");
 const aktif=Boolean(FILTER_KOLEKSI.mapel||FILTER_KOLEKSI.topik||FILTER_KOLEKSI.subtopik||FILTER_KOLEKSI.status!=="semua");
 const namaStatus=(status.find(x=>x.key===FILTER_KOLEKSI.status)||status[0]).label;
 el.innerHTML='<div class="koleksi-layout">'+
  '<aside class="koleksi-sidebar" aria-label="Penyaring koleksi">'+
   '<section class="koleksi-side-section"><div class="koleksi-side-heading"><h2>Status belajar</h2><p>'+data.length+' soal tersimpan</p></div>'+
    '<nav class="koleksi-status-options" aria-label="Pilih status belajar">'+status.map(x=>'<button type="button" class="koleksi-status-option" data-koleksi-status-filter="'+x.key+'" aria-pressed="'+String(FILTER_KOLEKSI.status===x.key)+'"><span>'+x.label+'</span><b>'+x.count+'</b></button>').join("")+'</nav></section>'+
   '<section class="koleksi-side-section koleksi-side-filters"><div class="koleksi-side-heading"><h2>Penyaring</h2><p>Persempit berdasarkan materi</p></div>'+
    '<div class="koleksi-filter-fields">'+
     '<label><span>Mata pelajaran</span>'+combo("mapel","Mata pelajaran",FILTER_KOLEKSI.mapel,maps.map(x=>({value:x,label:namaMapel(x)||x})),"Semua mapel")+'</label>'+
     '<label><span>Topik</span>'+combo("topik","Topik",FILTER_KOLEKSI.topik,tops.map(x=>({value:x,label:x})),"Semua topik")+'</label>'+
     '<label><span>Subtopik</span>'+combo("subtopik","Subtopik",FILTER_KOLEKSI.subtopik,subs.map(x=>({value:x.id,label:x.nama})),"Semua subtopik")+'</label>'+
    '</div><button type="button" class="koleksi-filter-reset" data-koleksi-filter-reset '+(aktif?"":"hidden")+'>Reset penyaring</button></section>'+
  '</aside>'+
  '<section class="koleksi-content" aria-label="Daftar soal tersimpan"><header class="koleksi-content-head"><div><h2>'+esc(namaStatus)+'</h2><p>'+hasil.length+' dari '+data.length+' soal</p></div></header>'+
   (hasil.length?'<div class="koleksi-list">'+cards+'</div>':'<div class="koleksi-empty"><h3>Tidak ada soal yang cocok</h3><p>Ubah status atau penyaring materi untuk melihat soal lainnya.</p><button type="button" class="koleksi-filter-reset koleksi-empty-reset" data-koleksi-filter-reset>Reset penyaring</button></div>')+
  '</section></div>';
 rumus(el);
}

const wadahKoleksi = $("isi-koleksi-soal");
if (wadahKoleksi) {
 wadahKoleksi.addEventListener("click", (e) => {
  const trigger=e.target.closest("[data-koleksi-dropdown]");
  if(trigger&&wadahKoleksi.contains(trigger)){
   const combo=trigger.closest(".fcombo"), buka=!combo.classList.contains("is-open");
   wadahKoleksi.querySelectorAll(".fcombo.is-open").forEach(x=>{x.classList.remove("is-open");const b=x.querySelector("[data-koleksi-dropdown]"),p=x.querySelector(".fcombo-pop");if(b)b.setAttribute("aria-expanded","false");if(p)p.hidden=true;});
   if(buka){combo.classList.add("is-open");const pop=combo.querySelector(".fcombo-pop");if(pop)pop.hidden=false;trigger.setAttribute("aria-expanded","true");const search=combo.querySelector("[data-koleksi-search]");if(search){search.value="";combo.querySelectorAll(".fcombo-list li").forEach(li=>li.hidden=false);const empty=combo.querySelector("[data-koleksi-no-match]");if(empty)empty.hidden=true;search.focus({preventScroll:true});}}
   return;
  }
  const option=e.target.closest("[data-koleksi-choice]");
  if(option){
   if(option.dataset.koleksiChoice==="filter"){
    const key=option.dataset.filter;FILTER_KOLEKSI[key]=option.dataset.value||"";
    if(key==="mapel"){FILTER_KOLEKSI.topik="";FILTER_KOLEKSI.subtopik="";}
    if(key==="topik")FILTER_KOLEKSI.subtopik="";
   }else{
    const saved=KoleksiSoal.ambil(),item=saved.find(x=>String(x.id)===String(option.dataset.id));
    if(item){item.status=option.dataset.value;KoleksiSoal.simpan(saved);}
   }
   renderKoleksiSoal();return;
  }
  const statusFilter=e.target.closest("[data-koleksi-status-filter]");
  if(statusFilter){FILTER_KOLEKSI.status=statusFilter.dataset.koleksiStatusFilter;renderKoleksiSoal();return;}
  if(e.target.closest("[data-koleksi-filter-reset]")){FILTER_KOLEKSI.mapel="";FILTER_KOLEKSI.topik="";FILTER_KOLEKSI.subtopik="";FILTER_KOLEKSI.status="semua";renderKoleksiSoal();return;}
  const del=e.target.closest("[data-koleksi-hapus]");if(!del)return;
  const id=del.dataset.koleksiHapus;
  konfirmUjian("Yakin ga nihh hapus dari koleksi soal?","Tindakan ini gabisa dibatalin loh.",[
   {label:"Gajadi deh",kelas:"btn-primary"},
   {label:"Hapus aja",kelas:"btn-bahaya",fn:()=>{KoleksiSoal.simpan(KoleksiSoal.ambil().filter(x=>String(x.id)!==String(id)));renderKoleksiSoal();tampilkanToast("Soal dihapus dari koleksi.");}}
  ]);
 });
 wadahKoleksi.addEventListener("input",(e)=>{
  const input=e.target.closest("[data-koleksi-search]");if(!input)return;
  const query=input.value.trim().toLocaleLowerCase("id-ID"),pop=input.closest(".fcombo-pop");let count=0;
  pop.querySelectorAll(".fcombo-list li").forEach(li=>{const match=li.textContent.toLocaleLowerCase("id-ID").includes(query);li.hidden=!match;if(match)count++;});
  const empty=pop.querySelector("[data-koleksi-no-match]");if(empty)empty.hidden=count>0;
 });
 wadahKoleksi.addEventListener("keydown",(e)=>{
  if(e.key!=="Escape")return;const combo=e.target.closest(".fcombo.is-open");if(!combo)return;
  const trigger=combo.querySelector("[data-koleksi-dropdown]"),pop=combo.querySelector(".fcombo-pop");combo.classList.remove("is-open");if(pop)pop.hidden=true;if(trigger){trigger.setAttribute("aria-expanded","false");trigger.focus({preventScroll:true});}
 });
}
document.addEventListener("click",(e)=>{
 const root=$("isi-koleksi-soal");if(!root||!root.querySelector(".fcombo.is-open")||e.target.closest("#koleksi .fcombo"))return;
 root.querySelectorAll(".fcombo.is-open").forEach(combo=>{combo.classList.remove("is-open");const b=combo.querySelector("[data-koleksi-dropdown]"),p=combo.querySelector(".fcombo-pop");if(b)b.setAttribute("aria-expanded","false");if(p)p.hidden=true;});
});

function renderSoal() {
  const { soal, jawab, kunci, i, mode } = sesi;
  const s = soal[i];
  $('bar').style.width = ((i + 1) / soal.length) * 100 + '%';
  $('info-nomor').textContent = `Soal ${i + 1} dari ${soal.length} (${namaMapel(s.mataPelajaran)}, ${s.topik || (sesi.paketTryoutId ? 'Paket Tryout' : 'Tanpa topik')})${adaGanda(s) ? ' · centang semua yang benar' : adaIsian(s) ? ' · isian bilangan cacah' : ''}`;
  renderTombolEditSoal(s);
  const evaluasiAktif = mode === 'latihan' && kunci[i];
  $('teks-soal').innerHTML = konten(s.soal, s.gambarSoal, 'Gambar soal', s.grafik, s.visual, s.visualBlocks);
  window.NAROWorkerUI?.setContext(s, mode, sesi);
  if (adaIsian(s)) {
    const j = jawab[i];
    const kelasIsi = evaluasiAktif ? (jawabBenar(s, j) ? ' benar' : ' salah') : '';
    $('opsi-list').innerHTML = `<div class="isian">
      <input id="inp-isian" aria-label="Jawaban Anda (bilangan cacah)" class="input isian-input${kelasIsi}" type="text" inputmode="numeric" autocomplete="off" maxlength="12"
         value="${j === null || j === undefined ? '' : esc(j)}" ${evaluasiAktif ? 'disabled' : ''}>
      <p class="muted" style="margin:4px 0 0;font-size:.8rem">Angka bulat, tanpa koma atau minus.</p></div>`;
  } else {
    $('opsi-list').innerHTML = s.opsi.map((o, k) => {
      let kelas = 'opsi';
      if (evaluasiAktif) {
        const skorAkhir = skorJawaban(s, jawab[i]);
        if (kunciOpsi(s, k)) {
          kelas += skorAkhir > 0 && skorAkhir < 1 && dipilih(s, jawab[i], k) ? ' parsial' : ' benar';
        } else if (dipilih(s, jawab[i], k)) kelas += ' salah';
      } else if (dipilih(s, jawab[i], k)) kelas += ' terpilih';
      return `<div class="${kelas}" data-k="${k}">${adaGanda(s) ? '<span class="cek"></span>' : ''}<span class="huruf">${labelOpsi(k)}</span>${isiOpsi(o)}</div>`;
    }).join('');
  }

  renderTombolKoleksi();
  const tombolLapor = $('btn-laporkan-soal');
  if (tombolLapor) tombolLapor.hidden = !AkunApp.sesi();
  const fb = $('feedback');
  fb.hidden = !evaluasiAktif;
  if (evaluasiAktif) {
    const benar = jawabBenar(s, jawab[i]);
    const skor = skorJawaban(s, jawab[i]);
    fb.className = 'feedback ' + (skor === 1 ? 'benar' : skor > 0 ? 'parsial' : 'salah');
    if (skor > 0 && skor < 1) {
      fb.style.setProperty('background-color', '#fff7d6', 'important');
      fb.style.setProperty('border-color', '#b7791f', 'important');
      fb.style.setProperty('color', '#704b12', 'important');
    } else {
      fb.style.removeProperty('background-color');
      fb.style.removeProperty('border-color');
      fb.style.removeProperty('color');
    }
    const status = skor === 1 ? 'Benar!' : skor > 0 ? `Kurang lengkap (${Math.round(skor * 100)}%).` : 'Kurang tepat.';
    fb.innerHTML = `<strong>${status} ${skor < 1 ? 'Jawaban yang benar: ' + kunciHuruf(s) : ''}</strong><div>${konten(s.pembahasan, s.gambarPembahasan, 'Gambar pembahasan')}</div>`;
  }

  $('btn-prev').disabled = i === 0;
  const btn = $('btn-aksi');
  if (mode === 'latihan' && !kunci[i]) {
    btn.textContent = 'Jawab';
    btn.disabled = jawab[i] === null;
  } else {
    btn.textContent = i === soal.length - 1 ? 'Selesai' : 'Lanjut';
    btn.disabled = false;
  }
  renderUjianUI();
  simpanSesiAktif();
  rumus($('kuis'));
}


// ---------- Laporan soal ----------
let konteksLaporanSoal = null;
function buatModalLaporanSoal() {
  if ($('modal-laporan-soal')) return;

  const el = document.createElement('div');
  el.id = 'modal-laporan-soal';
  el.className = 'editor-soal-live';
  el.hidden = true;

  el.innerHTML = `
    <section class="editor-soal-live-panel" role="dialog" aria-modal="true" aria-labelledby="lapor-judul">
      <header class="esl-head">
        <div>
          <span class="esl-eyebrow">LAPORAN PENGGUNA</span>
          <h2 id="lapor-judul">Laporkan Soal</h2>
          <p id="lapor-meta" class="muted"></p>
        </div>
        <button type="button" class="btn btn-secondary btn-kecil" data-lapor-tutup>Tutup</button>
      </header>

      <form id="form-laporan-soal">
        <label class="esl-label" for="lapor-kategori">Apa masalah yang kamu temukan?</label>
        <select id="lapor-kategori" class="input" required>
          <option value="">Pilih kategori laporan</option>
          <option value="soal_salah">Soal atau pertanyaan salah</option>
          <option value="opsi_tidak_sesuai">Pilihan jawaban tidak sesuai pembahasan</option>
          <option value="kunci_jawaban_salah">Kunci jawaban salah</option>
          <option value="pembahasan_salah">Pembahasan salah</option>
          <option value="gambar_bermasalah">Gambar bermasalah</option>
          <option value="lainnya">Lainnya</option>
        </select>

        <label class="esl-label" for="lapor-deskripsi">Keterangan tambahan (opsional)</label>
        <textarea id="lapor-deskripsi" class="input esl-area" rows="4"
          maxlength="2000" placeholder="Jelaskan bagian yang menurutmu bermasalah..."></textarea>

        <p id="lapor-pesan" class="esl-pesan" role="status" aria-live="polite"></p>

        <footer class="esl-actions">
          <button type="button" class="btn btn-secondary" data-lapor-tutup>Batal</button>
          <button type="submit" class="btn btn-primary" id="lapor-kirim">Kirim laporan</button>
        </footer>
      </form>
    </section>
  `;

  document.body.appendChild(el);

  el.addEventListener('click', (e) => {
    if (e.target === el || e.target.closest('[data-lapor-tutup]')) {
      el.hidden = true;
    }
  });

  $('form-laporan-soal')?.addEventListener('submit', kirimLaporanSoal);
}
function tampilkanToast(teks) {
  const lama = document.getElementById('notifikasi-pytago');
  if (lama) lama.remove();

  const toast = document.createElement('div');
  toast.id = 'notifikasi-pytago';
  toast.className = 'toast-neon';
  toast.setAttribute('role', 'status');
  toast.setAttribute('aria-live', 'polite');
  toast.textContent = teks;

  document.body.appendChild(toast);

  setTimeout(() => {
    toast.remove();
  }, 3500);
}
function bukaModalLaporanSoal(soalArg, sumberArg, nomorArg) {
  const s = soalArg || (sesi && sesi.aktif ? sesi.soal[sesi.i] : null);
  if (!s) return;

  const akun = AkunApp.sesi();
  if (!akun) {
    alert('Silakan masuk ke akun Pytago terlebih dahulu untuk melaporkan soal.');
    return;
  }

  konteksLaporanSoal = {
    soal: s,
    sumber: sumberArg || (sesi && sesi.aktif && sesi.soal[sesi.i] === s ? sesi.sumberSoal[sesi.i] : (Object.prototype.hasOwnProperty.call(DefaultSoal.urutan, String(s.id)) ? 'bawaan' : 'personal')),
    nomor: nomorArg || (sesi && sesi.aktif && sesi.soal[sesi.i] === s ? sesi.i + 1 : null)
  };
  buatModalLaporanSoal();
  $('lapor-meta').textContent = `${konteksLaporanSoal.nomor ? 'Soal ' + konteksLaporanSoal.nomor + ' · ' : ''}${namaMapel(s.mataPelajaran)} · ${s.topik}`;

  $('lapor-kategori').value = '';
  $('lapor-deskripsi').value = '';
  $('lapor-pesan').textContent = '';

  $('modal-laporan-soal').hidden = false;
  $('lapor-kategori').focus();
}

async function kirimLaporanSoal(e) {
  e.preventDefault();

  const akun = AkunApp.sesi();
  if (!akun || !konteksLaporanSoal || !konteksLaporanSoal.soal) return;

  const s = konteksLaporanSoal.soal;
  const kategori = $('lapor-kategori').value;
  const deskripsi = $('lapor-deskripsi').value.trim();
  const tombol = $('lapor-kirim');
  const pesan = $('lapor-pesan');

  if (!kategori) {
    pesan.textContent = 'Pilih kategori laporan terlebih dahulu.';
    return;
  }

  tombol.disabled = true;
  pesan.textContent = 'Mengirim laporan...';

  try {
   
await rest('laporan_soal', {
  method: 'POST',
  prefer: 'return=minimal',
  body: {
    user_id: akun.user_id,
    question_id: String(s.id),
    question_title: `${namaMapel(s.mataPelajaran)} · ${s.topik}`,
    question_source: konteksLaporanSoal.sumber,
    category: kategori,
    description: deskripsi || null,
    status: 'baru'
  }
});

    $('modal-laporan-soal').hidden = true;
    tampilkanToast('✓ Berhasil dikirim. Thx a lot udah bantu ningkatin kualitas soal kami!');
  } catch (err) {
    pesan.textContent = 'Gagal mengirim laporan: ' + err.message;
  } finally {
    tombol.disabled = false;
  }
}

// Hubungkan tombol dengan formulir laporan.
$('btn-laporkan-soal').addEventListener('click', bukaModalLaporanSoal);
$('btn-koleksi-soal').addEventListener('click', () => { if(sesi&&sesi.aktif) KoleksiSoal.toggle(sesi.soal[sesi.i]); });


// ---------- Edit soal langsung saat latihan (admin) ----------

let editorSoalLiveFokus = null;
let editorVisualBlocks = [];
let editorVisualBlockCounter = 0;
let soalLaporanTarget = null;
let soalEditorTarget = null;
function buatEditorSoalLive() {
  if ($('editor-soal-live')) return;
  const el = document.createElement('div');
  el.id = 'editor-soal-live';
  el.className = 'editor-soal-live';
  el.hidden = true;
  el.innerHTML = '<section class="editor-soal-live-panel" role="dialog" aria-modal="true" aria-labelledby="esl-judul">' +
    '<header class="esl-head"><div><span class="esl-eyebrow">PANEL ADMIN</span><h2 id="esl-judul">Edit soal aktif</h2><p id="esl-meta" class="muted"></p></div><button type="button" class="btn btn-secondary btn-kecil" data-esl-tutup aria-label="Tutup editor">Tutup</button></header>' +
    '<form id="esl-form" novalidate><label class="esl-label">Pertanyaan</label><div class="esl-visual-insert"><button type="button" class="btn btn-secondary btn-kecil" data-esl-insert-visual>Sisipkan visual di posisi kursor</button><span class="muted">Atur visual di editor bawah, lalu sisipkan di bagian teks yang dipilih.</span></div><div id="esl-soal-editor"></div>' +
    '<div class="esl-live-preview"><div class="esl-label">Pratinjau pertanyaan</div><div id="esl-soal-preview" class="teks-soal"></div></div>' +
    '<div id="esl-grafik-editor"></div>' +
    '<div id="esl-opsi-wrap"></div><div id="esl-kunci-wrap"></div>' +
    '<label class="esl-label">Pembahasan</label><div id="esl-pembahasan-editor"></div>' +
    '<div class="esl-live-preview"><div class="esl-label">Pratinjau pembahasan</div><div id="esl-pembahasan-preview" class="feedback"></div></div>' +
    '<p class="esl-hint">Format HTML dan LaTeX tetap didukung. Periksa kembali kunci dan pembahasan sebelum menyimpan.</p>' +
    '<p id="esl-pesan" class="esl-pesan" role="status" aria-live="polite"></p>' +
    '<footer class="esl-actions"><button type="button" class="btn btn-secondary" data-esl-batal>Batal</button><button type="submit" class="btn btn-primary" id="esl-simpan">Simpan untuk semua pengguna</button></footer></form></section>';
  document.body.appendChild(el);
  el.addEventListener('mousedown', (e) => { if (e.target.closest('[data-esl-insert-visual]')) e.preventDefault(); });
  el.addEventListener('click', (e) => {
    const insertVisualButton = e.target.closest('[data-esl-insert-visual]');
    if (insertVisualButton) {
      const config = window.NalarineGraph ? window.NalarineGraph.getEditorValue() : null;
      const error = config && window.NalarineGraph ? window.NalarineGraph.validate(config) : 'Buat dan aktifkan visualisasi terlebih dahulu.';
      if (error) { $('esl-pesan').textContent = error; return; }
      const area = $('esl-soal-editor')?.querySelector('.editor-area');
      if (!area) return;
      const id = 'visual-' + Date.now() + '-' + (++editorVisualBlockCounter);
      editorVisualBlocks.push({ id, grafik: config });
      area.focus();
      document.execCommand('insertText', false, '[[visual:' + id + ']]');
      renderEditorSoalLivePreview();
      $('esl-pesan').textContent = 'Visual disisipkan di posisi kursor. Kamu bisa mengubah posisinya dengan memindahkan penanda visual di teks soal.';
      return;
    }
    const actionButton = e.target.closest('[data-esl-opsi-action]');
    if (actionButton) {
      const s = soalPaketTarget ? soalPaketTarget.soal : (soalLaporanTarget || soalEditorTarget ||
        (sesi && sesi.aktif ? sesi.soal[sesi.i] : null));
      const wrap = $('esl-opsi-wrap');
      if (!s || tipeSoal(s) !== 'kompleks' || !wrap) return;
      const jumlah = Number(wrap.dataset.jumlah) || 2;
      const kunci = bacaKunciEditorSoalLive();
      if (actionButton.getAttribute('data-esl-opsi-action') === 'add') {
        tambahBarisOpsiEditorSoalLive(jumlah, '');
        wrap.dataset.jumlah = String(jumlah + 1);
        renderKunciEditorSoalLive(s, jumlah + 1, kunci);
      } else if (actionButton.getAttribute('data-esl-opsi-action') === 'remove' && jumlah > 2) {
        const last = $('esl-opsi-' + (jumlah - 1));
        if (last && last.parentElement) last.parentElement.remove();
        wrap.dataset.jumlah = String(jumlah - 1);
        renderKunciEditorSoalLive(s, jumlah - 1, kunci.filter((k) => k < jumlah - 1));
        const remove = wrap.querySelector('[data-esl-opsi-action="remove"]');
        if (remove) remove.disabled = jumlah - 1 <= 2;
      }
      return;
    }
    if (e.target === el || e.target.closest('[data-esl-tutup],[data-esl-batal]')) tutupEditorSoalLive();
  });
  // Delegasi input pada wadah permanen agar tetap bekerja meski buatEditor()
  // membuat ulang elemen .editor-area setiap kali editor dibuka.
  el.addEventListener('input', (e) => {
    if (e.target.matches('#esl-soal-editor .editor-area, #esl-pembahasan-editor .editor-area')) {
      renderEditorSoalLivePreview();
    }
  });
  el.querySelector('#esl-form').addEventListener('submit', simpanEditorSoalLive);
  buatEditor('esl-soal-editor', 'Tulis pertanyaan di sini...', false);
  buatEditor('esl-pembahasan-editor', 'Tulis pembahasan di sini...', false);
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && !el.hidden) tutupEditorSoalLive();
  });
}
// Render pratinjau editor secara berurutan agar MathJax tidak saling bertabrakan.
function renderEditorSoalLivePreview() {
  const token = (renderEditorSoalLivePreview.token || 0) + 1;
  renderEditorSoalLivePreview.token = token;
  const jalankan = async () => {
    // Lewati antrean lama yang belum mulai; cukup render isi editor paling baru.
    if (token !== renderEditorSoalLivePreview.token) return;
    const soal = $('esl-soal-preview'), pembahasan = $('esl-pembahasan-preview');
    const areaSoal = $('esl-soal-editor')?.querySelector('.editor-area');
    const areaPembahasan = $('esl-pembahasan-editor')?.querySelector('.editor-area');
    if (!areaSoal || !areaPembahasan) return;

    // MathJax harus melepas referensi hasil render lama sebelum innerHTML diganti.
    if (window.MathJax && typeof window.MathJax.typesetClear === 'function') {
      window.MathJax.typesetClear([soal, pembahasan].filter(Boolean));
    }

    const visualLama = (soalPaketTarget && soalPaketTarget.soal.visual) || (soalLaporanTarget && soalLaporanTarget.visual) || (soalEditorTarget && soalEditorTarget.visual) || null;
    const grafikLama = (soalPaketTarget && soalPaketTarget.soal.grafik) || (soalLaporanTarget && soalLaporanTarget.grafik) || (soalEditorTarget && soalEditorTarget.grafik) || null;
    const grafikPreview = editorVisualBlocks.length ? grafikLama : (window.NalarineGraph ? window.NalarineGraph.getEditorValue() : grafikLama);
    if (soal) soal.innerHTML = konten(areaSoal.innerHTML, null, 'Gambar soal', grafikPreview, visualLama, editorVisualBlocks);
    if (pembahasan) pembahasan.innerHTML = konten(areaPembahasan.innerHTML);

    const root = $('editor-soal-live');
    if (root && window.NalarineGraph) window.NalarineGraph.renderAll(root);

    // Abaikan snapshot lama, lalu gunakan antrean MathJax bersama.
    if (token !== renderEditorSoalLivePreview.token) return;
    await typesetMathJaxBerurutan([soal, pembahasan].filter(Boolean));
  };

  const antrean = renderEditorSoalLivePreview.antrean || Promise.resolve();
  renderEditorSoalLivePreview.antrean = antrean.catch(() => {}).then(jalankan);
}
function renderTombolEditSoal(s) {
  const baris = document.querySelector('#kuis .baris-info');
  if (!baris) return;
  let btn = $('btn-edit-soal-aktif');
  // Gunakan sumber yang dicatat saat sesi dimulai. Ini lebih andal daripada
  // hanya memeriksa ID, terutama ketika daftar soal bawaan dimuat bertahap.
  const indeksAktif = sesi && sesi.aktif && sesi.soal[sesi.i] === s ? sesi.i : -1;
  const dariSesiBawaan = indeksAktif >= 0 && sesi.sumberSoal && sesi.sumberSoal[indeksAktif] === 'bawaan';
  const dariBankBawaan = Object.prototype.hasOwnProperty.call(DefaultSoal.urutan, String(s && s.id));
  const boleh = !!(ADMIN && s && (dariSesiBawaan || dariBankBawaan));
  if (!boleh) { if (btn) btn.remove(); return; }
  if (!btn) {
    btn = document.createElement('button');
    btn.type = 'button'; btn.id = 'btn-edit-soal-aktif';
    btn.className = 'btn btn-secondary btn-kecil esl-trigger';
    btn.textContent = 'Edit soal';
    btn.addEventListener('click', bukaEditorSoalLive);
    baris.appendChild(btn);
  }
}
function tutupPratinjauLaporanSoal() {
  const el = $('pratinjau-laporan-soal');
  if (!el) return;
  el.hidden = true;
  document.body.classList.remove('esl-terbuka');
}

function bukaPratinjauSoalDariLaporan(id) {
  if (!ADMIN) return;
  const s = SOAL.find((item) => String(item.id) === String(id));
  if (!s || !Object.prototype.hasOwnProperty.call(DefaultSoal.urutan, String(id))) {
    alert('Soal bawaan tidak ditemukan. Muat ulang bank soal terlebih dahulu.');
    return;
  }

  let el = $('pratinjau-laporan-soal');
  if (!el) {
    el = document.createElement('div');
    el.id = 'pratinjau-laporan-soal';
    el.className = 'editor-soal-live';
    el.hidden = true;
    el.innerHTML = `
      <section class="editor-soal-live-panel" role="dialog" aria-modal="true" aria-labelledby="pls-judul">
        <header class="esl-head">
          <div><span class="esl-eyebrow">PRATINJAU SOAL</span><h2 id="pls-judul">Pratinjau soal</h2><p id="pls-meta" class="muted"></p></div>
          <button type="button" class="btn btn-secondary btn-kecil" data-pls-tutup>Tutup</button>
        </header>
        <div id="pls-konten" class="pratinjau-soal-konten"></div>
        <footer class="esl-actions">
          <button type="button" class="btn btn-secondary" data-pls-tutup>Tutup</button>
          <button type="button" class="btn btn-primary" id="pls-edit">Edit soal</button>
        </footer>
      </section>`;
    document.body.appendChild(el);
    el.addEventListener('click', (event) => {
      if (event.target === el || event.target.closest('[data-pls-tutup]')) tutupPratinjauLaporanSoal();
    });
    document.addEventListener('keydown', (event) => {
      if (event.key === 'Escape' && !el.hidden) tutupPratinjauLaporanSoal();
    });
    const tombolEditPratinjauLaporan = $('pls-edit');
    if (tombolEditPratinjauLaporan) tombolEditPratinjauLaporan.addEventListener('click', () => {
      const soalId = el.dataset.soalId;
      tutupPratinjauLaporanSoal();
      bukaEditorSoalDariLaporan(soalId);
    });
  }

  el.dataset.soalId = String(s.id);
  $('pls-meta').textContent = `${s.id} · ${namaMapel(s.mataPelajaran)} · ${s.topik} · ${tipeSoal(s)}`;
  const isian = adaIsian(s);
  const pilihan = isian
    ? '<p class="muted">Soal ini menggunakan isian bilangan cacah, bukan pilihan ganda.</p>'
    : `<div class="opsi-list">${opsiReviewHTML(s, undefined)}</div>`;
  $('pls-konten').innerHTML = `
    <div class="rev-body">
      <div><p class="rev-sub">Pertanyaan</p><div class="teks-soal">${konten(s.soal, s.gambarSoal, 'Gambar soal', s.grafik, s.visual, s.visualBlocks)}</div></div>
      <div><p class="rev-sub">${isian ? 'Format jawaban' : 'Pilihan jawaban'}</p>${pilihan}<p class="rev-ket"><span>${isian ? 'Kunci jawaban (bilangan cacah)' : 'Kunci jawaban'}: <b>${esc(kunciHuruf(s))}</b></span></p></div>
      <div class="feedback rev-pembahasan"><strong>Pembahasan</strong><div>${konten(s.pembahasan, s.gambarPembahasan, 'Gambar pembahasan')}</div></div>
    </div>`;
  el.hidden = false;
  document.body.classList.add('esl-terbuka');
  rumus(el);
}

function bukaEditorSoalDariLaporan(id) {
  if (!ADMIN) return;

  const soal = SOAL.find((s) => String(s.id) === String(id));

  if (!soal || !Object.prototype.hasOwnProperty.call(DefaultSoal.urutan, String(id))) {
    alert('Soal bawaan tidak ditemukan. Muat ulang bank soal terlebih dahulu.');
    return;
  }

  soalLaporanTarget = soal;
  bukaEditorSoalLive();
}

function bacaOpsiEditorSoalLive() {
  const wrap = $('esl-opsi-wrap');
  const jumlah = Math.max(0, Number(wrap && wrap.dataset.jumlah) || 0);
  return Array.from({ length: jumlah }, (_, i) => {
    const node = $('esl-opsi-' + i);
    const area = node && node.querySelector('.editor-area');
    return area ? area.innerHTML.trim() : '';
  });
}
function bacaKunciEditorSoalLive() {
  return Array.from(document.querySelectorAll('[data-esl-kunci]:checked'))
    .map((el) => Number(el.value));
}
function tambahBarisOpsiEditorSoalLive(index, isi) {
  const wrap = $('esl-opsi-wrap');
  const actions = wrap.querySelector('[data-esl-option-actions]');
  const row = document.createElement('div');
  row.className = 'esl-option-item';
  row.innerHTML = '<label class="esl-label">Opsi ' + labelOpsi(index) + '</label><div class="esl-opsi-editor" id="esl-opsi-' + index + '"></div>';
  wrap.insertBefore(row, actions);
  buatEditor('esl-opsi-' + index, 'Tulis opsi ' + labelOpsi(index) + '...', true);
  $('esl-opsi-' + index).querySelector('.editor-area').innerHTML = isi || '';
}
function renderKunciEditorSoalLive(s, jumlah, terpilih) {
  const wrap = $('esl-kunci-wrap');
  const tipe = tipeSoal(s);
  if (tipe === 'pg') {
    wrap.innerHTML = '<label class="esl-label" for="esl-kunci-pg">Kunci jawaban</label><select class="input" id="esl-kunci-pg">' +
      Array.from({ length: jumlah }, (_, i) => '<option value="' + i + '" ' +
        (Number(s.jawaban) === i ? 'selected' : '') + '>' + labelOpsi(i) + '</option>').join('') + '</select>';
  } else if (tipe === 'kompleks') {
    const aktif = Array.isArray(terpilih) ? terpilih : [];
    wrap.innerHTML = '<fieldset class="esl-fieldset"><legend class="esl-label">Kunci jawaban — pilih semua yang benar</legend><div class="esl-kunci-grid">' +
      Array.from({ length: jumlah }, (_, i) =>
        '<label><input type="checkbox" data-esl-kunci value="' + i + '"' + (aktif.includes(i) ? ' checked' : '') + '> ' + labelOpsi(i) + '</label>'
      ).join('') + '</div></fieldset>';
  } else {
    wrap.innerHTML = '<label class="esl-label" for="esl-kunci-isian">Kunci jawaban (bilangan cacah)</label>' +
      '<input class="input" id="esl-kunci-isian" type="number" min="0" step="1" value="' + Number(s.jawaban) + '">';
  }
}
function renderOpsiEditorSoalLive(s) {
  const tipe = tipeSoal(s);
  const jumlah = tipe === 'kompleks'
    ? Math.max(2, Array.isArray(s.opsi) && s.opsi.length ? s.opsi.length : 4)
    : tipe === 'isian' ? 0 : Math.max(3, Array.isArray(s.opsi) ? s.opsi.length : 5);
  const wrap = $('esl-opsi-wrap');
  wrap.dataset.jumlah = String(jumlah);
  if (tipe === 'isian') {
    wrap.innerHTML = '<p class="esl-hint">Soal isian bilangan cacah tidak menggunakan opsi.</p>';
  } else {
    wrap.innerHTML = '<div class="esl-label">Pilihan jawaban</div>';
    for (let i = 0; i < jumlah; i++) tambahBarisOpsiEditorSoalLive(i, (s.opsi || [])[i] || '');
    if (tipe === 'kompleks') {
      wrap.insertAdjacentHTML('beforeend',
        '<div class="esl-option-actions" data-esl-option-actions><button type="button" class="btn btn-secondary btn-kecil" data-esl-opsi-action="add">+ Tambah pernyataan</button>' +
        '<button type="button" class="btn btn-secondary btn-kecil" data-esl-opsi-action="remove" ' + (jumlah <= 2 ? 'disabled' : '') + '>− Hapus pernyataan terakhir</button></div>');
    }
  }
  renderKunciEditorSoalLive(s, jumlah, Array.isArray(s.jawaban) ? s.jawaban : []);
}
function bukaEditorSoalLive() {
  if (!ADMIN) return;

  const s = soalPaketTarget ? soalPaketTarget.soal : (soalLaporanTarget || soalEditorTarget ||
    (sesi && sesi.aktif ? sesi.soal[sesi.i] : null));

  const indeksAktif = sesi && sesi.aktif && sesi.soal[sesi.i] === s ? sesi.i : -1;
  const dariSesiBawaan = indeksAktif >= 0 && sesi.sumberSoal && sesi.sumberSoal[indeksAktif] === 'bawaan';
  const dariBankBawaan = s && Object.prototype.hasOwnProperty.call(DefaultSoal.urutan, String(s.id));
  if (!s || (!soalPaketTarget && !dariSesiBawaan && !dariBankBawaan)) return;

  buatEditorSoalLive();
  editorSoalLiveFokus = document.activeElement;

  const el = $('editor-soal-live');

  $('esl-meta').textContent = String(s.id) + ' · ' + namaMapel(s.mataPelajaran) + ' · ' + s.topik + ' · ' + tipeSoal(s);
  buatEditor('esl-soal-editor', 'Tulis pertanyaan di sini...', false);
  buatEditor('esl-pembahasan-editor', 'Tulis pembahasan di sini...', false);
  const areaSoalLive = $('esl-soal-editor').querySelector('.editor-area');
  const areaPembahasanLive = $('esl-pembahasan-editor').querySelector('.editor-area');
  // Pasang listener langsung pada instance editor yang baru dibuat.
  // Instance ini selalu diganti oleh buatEditor() setiap kali modal dibuka.
  areaSoalLive.addEventListener('input', renderEditorSoalLivePreview);
  areaPembahasanLive.addEventListener('input', renderEditorSoalLivePreview);
  areaSoalLive.innerHTML = s.soal || '';
  areaPembahasanLive.innerHTML = s.pembahasan || '';
  editorVisualBlocks = Array.isArray(s.visualBlocks) ? JSON.parse(JSON.stringify(s.visualBlocks)) : [];
  if (window.NalarineGraph) {
    window.NalarineGraph.initEditor($('esl-grafik-editor'));
    window.NalarineGraph.setEditorValue(s.grafik || null);
  }
  renderEditorSoalLivePreview();

  renderOpsiEditorSoalLive(s);

  $('esl-pesan').textContent = '';
  $('esl-simpan').disabled = false;
  el.hidden = false;
  document.body.classList.add('esl-terbuka');
  $('esl-soal-editor').querySelector('.editor-area').focus();
}
function tutupEditorSoalLive() {
  const el = $('editor-soal-live');

  soalLaporanTarget = null;
  soalEditorTarget = null;
  soalPaketTarget = null;

  if (!el) return;

  el.hidden = true;
  document.body.classList.remove('esl-terbuka');

  if (editorSoalLiveFokus && editorSoalLiveFokus.focus) {
    editorSoalLiveFokus.focus();
  }
}
async function simpanEditorSoalLive(e) {
  e.preventDefault();
  if (!ADMIN) return;

  const tombol = $('esl-simpan');
  const pesan = $('esl-pesan');
  const lama = soalPaketTarget ? soalPaketTarget.soal : (soalLaporanTarget || soalEditorTarget ||
    (sesi && sesi.aktif ? sesi.soal[sesi.i] : null));

  if (!lama) {
    pesan.textContent = 'Soal yang akan disimpan tidak ditemukan. Tutup editor lalu buka kembali dari laporan.';
    return;
  }

  const tipe = tipeSoal(lama);
  const soal = $('esl-soal-editor').querySelector('.editor-area').innerHTML.trim();
  const pembahasan = $('esl-pembahasan-editor').querySelector('.editor-area').innerHTML.trim();
  if (!soal || !pembahasan) {
    pesan.textContent = 'Pertanyaan dan pembahasan wajib diisi.';
    return;
  }

  const jumlahOpsi = Number($('esl-opsi-wrap').dataset.jumlah || 0);
  const opsi = tipe === 'isian' ? [] : Array.from(
    { length: jumlahOpsi },
    (_, i) => $('esl-opsi-' + i).querySelector('.editor-area').innerHTML.trim()
  );
  if (tipe !== 'isian' && opsi.some((x) => !x)) {
    pesan.textContent = 'Semua opsi harus diisi.';
    return;
  }

  let jawaban;
  if (tipe === 'pg') jawaban = Number($('esl-kunci-pg').value);
  else if (tipe === 'kompleks') {
    jawaban = [...document.querySelectorAll('[data-esl-kunci]:checked')]
      .map((x) => Number(x.value)).sort((a, b) => a - b);
  } else jawaban = Number($('esl-kunci-isian').value);

  if (tipe === 'kompleks' && !jawaban.length) {
    pesan.textContent = 'Pilih minimal satu opsi yang benar.';
    return;
  }
  if (tipe === 'kompleks' && jawaban.some((k) => !Number.isInteger(k) || k < 0 || k >= opsi.length)) {
    pesan.textContent = 'Kunci harus menunjuk pernyataan yang masih tersedia.';
    return;
  }
  if (tipe === 'isian' && (!Number.isSafeInteger(jawaban) || jawaban < 0)) {
    pesan.textContent = 'Kunci isian harus bilangan cacah.';
    return;
  }

  const id = String(lama.id);
  const data = {
    ...sinId(lama),
    soal: sanitize(soal),
    opsi: opsi.map(sanitize),
    jawaban,
    pembahasan: sanitize(pembahasan),
    grafik: editorVisualBlocks.length ? (lama.grafik || null) : (window.NalarineGraph ? window.NalarineGraph.getEditorValue() : (lama.grafik || null)),
    visualBlocks: editorVisualBlocks
  };

  tombol.disabled = true;
  pesan.textContent = 'Menyimpan perubahan ke server...';

  // Tahap 1: simpan ke database. Jika tahap ini gagal, jangan ubah status laporan.
  try {
    const hasilSimpan = soalPaketTarget
      ? await rest('tryout_soal?id=eq.' + encodeURIComponent(id) + '&paket_id=eq.' + encodeURIComponent(soalPaketTarget.row.paket_id), {
          method: 'PATCH', prefer: 'return=representation', body: { data }
        })
      : await rest('soal_default?id=eq.' + encodeURIComponent(id), {
          method: 'PATCH', prefer: 'return=representation',
          body: { data, diperbarui_pada: new Date().toISOString() }
        });
    if (!Array.isArray(hasilSimpan) || !hasilSimpan.length) {
      throw new Error('Server tidak mengonfirmasi perubahan. Periksa hak akses admin.');
    }
  } catch (err) {
    console.error('Gagal menyimpan soal ke database:', err);
    const detail = err && err.message ? err.message : 'Periksa koneksi dan izin admin.';
    const status = Number(err && err.status);
    const masalahSesi = status === 401 ||
      /invalid jwt|jwt expired|invalid refresh token|refresh token not found|sesi.*(berakhir|tidak valid)/i.test(detail);
    if (masalahSesi) {
      pesan.textContent = 'Sesi login sudah tidak valid. Muat ulang halaman dan masuk kembali sebagai admin. Perubahan soal belum tersimpan.';
    } else if (status === 403 || /permission denied|row-level security|42501/i.test(detail)) {
      pesan.textContent = 'Akun ini tidak memiliki izin untuk mengubah soal. Pastikan sesi admin masih aktif.';
    } else if (status === 429) {
      pesan.textContent = 'Database sedang membatasi permintaan penyimpanan (HTTP 429). Ini bukan limit NARO AI. Coba simpan kembali sebentar lagi.';
    } else {
      pesan.textContent = 'Gagal menyimpan ke database: ' + detail;
    }
    tombol.disabled = false;
    return;
  }

  // Database sudah mengonfirmasi penyimpanan. Semua pembaruan tampilan/cache
  // dipisahkan agar kegagalan render tidak keliru dilaporkan sebagai gagal simpan.
  Object.assign(lama, data, { id });
  if (sesi && Array.isArray(sesi.soal)) {
    const diSesi = sesi.soal.find((x) => String(x.id) === id);
    if (diSesi) Object.assign(diSesi, data, { id });
  }
  const diBank = SOAL.find((x) => String(x.id) === id);
  if (diBank) Object.assign(diBank, data, { id });

  let catatanTampilan = '';
  if (soalPaketTarget) {
    soalPaketTarget.row.data = data;
    daftarSoalPaketAktif = daftarSoalPaketAktif.map(row => String(row.id) === id ? soalPaketTarget.row : row);
    renderDaftarSoalPaket();
  } else {
    try {
      DefaultSoal.asli[id] = kanon(sinId(lama));
      DefaultSoal.simpanCache();
    } catch (err) {
      console.warn('Cache soal gagal diperbarui:', err);
      catatanTampilan = ' Cache lokal perlu dimuat ulang.';
    }
  }

  if (soalLaporanTarget) {
    try {
      await rest(
        'laporan_soal?question_id=eq.' + encodeURIComponent(id) + '&status=neq.selesai',
        {
          method: 'PATCH',
          prefer: 'return=representation',
          body: { status: 'selesai' }
        }
      );
      soalLaporanTarget = null;
      await muatLaporanAdmin();
    } catch (err) {
      console.error('Soal tersimpan, tetapi pembaruan status laporan gagal:', err);
      pesan.textContent = 'Soal berhasil disimpan, tetapi status laporan belum berhasil diperbarui: ' +
        (err && err.message ? err.message : 'Kesalahan tidak diketahui.');
      tombol.disabled = false;
      return;
    }
  }

  pesan.textContent = 'Soal berhasil disimpan untuk semua pengguna.' + catatanTampilan;
  try {
    if (sesi && sesi.aktif) renderSoal();
    if ($('review') && !$('review').hidden) renderReviewIsi();
    if ($('riwayat-detail') && !$('riwayat-detail').hidden) renderDetailSesi();
  } catch (err) {
    console.error('Soal sudah tersimpan; pembaruan tampilan gagal:', err);
    pesan.textContent = 'Soal berhasil disimpan untuk semua pengguna. Pratinjau tampilan perlu dimuat ulang.';
  }

  setTimeout(tutupEditorSoalLive, 900);
}
let lastPollSoalAt = Date.now() - 60000;
async function pantauPerubahanSoalAktif() {
  if (ADMIN || !Object.keys(DefaultSoal.urutan).length) return;
  try {
    // Ambil semua perubahan sejak pemeriksaan sukses terakhir, dengan overlap 30 detik.
    // Jika koneksi putus, batas waktu tidak maju sehingga perubahan lama tetap akan terambil.
    const sejak = new Date(lastPollSoalAt - 30000).toISOString();
    const rows = await rest('soal_default?select=id,data,diperbarui_pada&diperbarui_pada=gt.' + encodeURIComponent(sejak) + '&order=diperbarui_pada.asc');
    lastPollSoalAt = Date.now();
    if (!Array.isArray(rows) || !rows.length) return;
    let cacheBerubah = false, soalAktifBerubah = false;
    rows.forEach((row) => {
      const id = String(row.id);
      const dataBaru = row.data;
      if (!dataBaru) return;
      const indeks = SOAL.findIndex(x => String(x.id) === id);
      if (indeks < 0 || kanon(dataBaru) === kanon(sinId(SOAL[indeks]))) return;
      const sesiIndeks = sesi && sesi.aktif ? sesi.soal.findIndex(x => String(x.id) === id) : -1;
      const soalSesi = sesiIndeks >= 0 ? sesi.soal[sesiIndeks] : null;
      const terkunci = !!(soalSesi && sesi.mode === 'latihan' && sesi.kunci[sesiIndeks]);
      if (terkunci && SOAL[indeks] === soalSesi) {
        // Jawaban yang sudah dinilai tetap memakai snapshot lama; sesi berikutnya memakai versi baru.
        SOAL[indeks] = { ...SOAL[indeks], ...dataBaru, id };
      } else {
        Object.assign(SOAL[indeks], dataBaru, { id });
      }
      if (soalSesi && !terkunci) {
        Object.assign(soalSesi, dataBaru, { id });
        if (sesiIndeks === sesi.i) soalAktifBerubah = true;
      }
      DefaultSoal.asli[id] = kanon(dataBaru);
      cacheBerubah = true;
    });
    if (cacheBerubah) {
      DefaultSoal.simpanCache();
      if (soalAktifBerubah) renderSoal();
      if (document.body.dataset.hal === 'bank' && $('kartu-form').hidden) renderSemuaBank();
    }
  } catch (err) {
    console.warn('Pemeriksaan pembaruan soal gagal:', err);
  }
}
setInterval(pantauPerubahanSoalAktif, 15000);

function hasilRinci(soal, jawab, poin, mode) {
  $('hasil').classList.toggle('hasil-tryout', mode === 'tryout');
  $('hasil').classList.toggle('hasil-latihan', mode !== 'tryout');
  const n = soal.length;
  const kosong = soal.filter((s, k) => jawab[k] === null || jawab[k] === undefined).length;
  const benar = soal.filter((s, k) => jawabBenar(s, jawab[k])).length;
  const parsial = soal.filter((s, k) => skorJawaban(s, jawab[k]) > 0 && skorJawaban(s, jawab[k]) < 1).length;
  const salah = Math.max(0, n - benar - parsial - kosong);
  const p = Math.round((poin / n) * 100);
  const C = 2 * Math.PI * 52;
  $('hasil-ring').innerHTML = `<svg viewBox="0 0 128 128" aria-hidden="true"><circle class="dasar" cx="64" cy="64" r="52"/><circle class="isi ${p >= 75 ? 't' : p >= 50 ? 's' : 'r'}" cx="64" cy="64" r="52" stroke-dasharray="${C.toFixed(1)}" stroke-dashoffset="${(C * (1 - p / 100)).toFixed(1)}"/></svg><b>${p}%</b>`;
  $('hasil-ket').textContent = `${mode === 'tryout' ? 'Try Out' : 'Latihan'} · ${n} soal`;
  const w = (v) => `${(v / n) * 100}%`;
  const mp = {};
  soal.forEach((s, k) => { const m = s.mataPelajaran; mp[m] = mp[m] || { n: 0, b: 0 }; mp[m].n++; mp[m].b = tambahSkor(mp[m].b, skorJawaban(s, jawab[k])); });
  const baris = Object.entries(mp).map(([m, x]) => { const q = Math.round((x.b / x.n) * 100); return `<div class="hbar"><span class="nm">${esc(namaMapel(m))}</span><div class="tr"><div class="fl ${q < 50 ? 'lv-rendah' : q < 75 ? 'lv-sedang' : 'lv-tinggi'}" style="width:${Math.max(2, q)}%"></div></div><span class="nilai">${q}% <span class="muted">· ${angkaSkor(x.b)}/${x.n}</span></span></div>`; }).join('');
  const komposisiBar = `<div class="komposisi" aria-hidden="true"><span class="seg-benar" style="width:${w(benar)}"></span><span class="seg-parsial" style="width:${w(parsial)}"></span><span class="seg-salah" style="width:${w(salah)}"></span><span class="seg-kosong" style="width:${w(kosong)}"></span></div>`;
  $('hasil-rinci').innerHTML = `<section class="hasil-bagian hasil-komposisi" aria-labelledby="judul-komposisi">
      <p class="label" id="judul-komposisi">Komposisi jawaban</p>
      ${komposisiBar}
      <div class="komposisi-rincian" aria-label="Rincian komposisi jawaban">
        <div class="komposisi-item benar"><span>Benar</span><strong>${benar}</strong></div>
        <div class="komposisi-item parsial"><span>Parsial</span><strong>${parsial}</strong></div>
        <div class="komposisi-item salah"><span>Salah</span><strong>${salah}</strong></div>
        <div class="komposisi-item kosong"><span>Kosong</span><strong>${kosong}</strong></div>
      </div>
    </section>
    <section class="hasil-bagian hasil-akurasi-mapel" aria-labelledby="judul-akurasi-mapel">
      <p class="label" id="judul-akurasi-mapel">Akurasi per mata pelajaran</p>
      <div class="hasil-mapel-list">${baris}</div>
    </section>`;
}
async function simpanHasilTryoutPaket(soal, jawab, poin, benar, mulai, durasi) {
  const akun = AkunApp.sesi();
  if (!akun || !akun.user_id) throw new Error('Sesi akun tidak tersedia; respons belum dapat disimpan.');
  const paketId = sesi && sesi.paketTryoutId;
  if (!paketId) return;

  const jawabanPerSoal = {};
  soal.forEach((s, i) => {
    // Simpan jawaban mentah per ID butir. null dipertahankan sebagai missing,
    // bukan diubah menjadi jawaban salah pada tahap pengumpulan data.
    jawabanPerSoal[String(s.id)] = jawab[i] === undefined ? null : jawab[i];
  });

  const ringkas = { PK: { skor: 0, benar: 0 }, PM: { skor: 0, benar: 0 } };
  let kosong = 0;
  soal.forEach((s, i) => {
    const kategori = String(s.mataPelajaran || '').toUpperCase();
    const grup = kategori === 'PK' ? ringkas.PK : kategori === 'PM' ? ringkas.PM : null;
    const nilai = skorJawaban(s, jawab[i]);
    const tidakDijawab = jawab[i] === null || jawab[i] === undefined ||
      (Array.isArray(jawab[i]) && jawab[i].length === 0) || jawab[i] === '';
    if (tidakDijawab) kosong++;
    if (grup) {
      grup.skor += nilai;
      if (jawabBenar(s, jawab[i])) grup.benar++;
    }
  });

  await rest('tryout_hasil', {
    method: 'POST',
    prefer: 'return=minimal',
    body: {
      paket_id: paketId,
      user_id: akun.user_id,
      jawaban: jawabanPerSoal,
      skor: poin,
      jumlah_benar: benar,
      jumlah_salah: Math.max(0, soal.length - benar - kosong),
      skor_pk: ringkas.PK.skor,
      skor_pm: ringkas.PM.skor,
      benar_pk: ringkas.PK.benar,
      benar_pm: ringkas.PM.benar,
      waktu_mulai: new Date(mulai).toISOString(),
      waktu_selesai: new Date().toISOString(),
      status: 'selesai'
    }
  });
}

async function selesai() {
  if (!sesi || !sesi.aktif) return;
  $('modal-ex').hidden = true;
  filterReview = 'semua';
  clearInterval(sesi.timer);
  sesi.aktif = false;
  hapusSesiAktif();
  const { mode, soal, jawab, kunci } = sesi;
  const paketTryoutPreview = !!sesi.paketTryoutId;
  const durasi = Math.min(Math.round((Date.now() - sesi.mulai) / 1000), paketTryoutPreview ? Number(sesi.durasiMaks) || sesi.sisaAwal || soal.length * DETIK_PER_SOAL : soal.length * DETIK_PER_SOAL);
  if (mode === 'latihan') jawab.forEach((j, k) => { if (!kunci[k]) jawab[k] = null; });
  if (mode === 'tryout' && !paketTryoutPreview) soal.forEach((s, k) => {
    const skor = skorJawaban(s, jawab[k]);
    Penyimpanan.catat(s, skor);
    Riwayat.catat(s, jawab[k], skor);
    if (jawab[k] !== null) PilihanStat.catat(s, jawab[k]);
  });
  const poin = soal.reduce((total, s, k) => total + skorJawaban(s, jawab[k]), 0);
  const benar = soal.filter((s, k) => jawabBenar(s, jawab[k])).length;
  if (!paketTryoutPreview) catatSesi(mode, soal, jawab, durasi, poin);
  $('skor').textContent = `${angkaSkor(poin)} / ${soal.length}`;
  $('persen').textContent = `Nilai ${Math.round((poin / soal.length) * 100)}%`;
  $('waktu').textContent = mode === 'tryout' ? `Waktu pengerjaan: ${format(durasi)}` : '';
  hasilRinci(soal, jawab, poin, mode);
  if (mode === 'tryout') {
    $('laporan-kemajuan').hidden = true;
    $('laporan-kemajuan').innerHTML = '';
  } else {
    $('laporan-kemajuan').hidden = false;
    renderLaporan();
  }
  if (paketTryoutPreview && !ADMIN) {
    try {
      await simpanHasilTryoutPaket(soal, jawab, poin, benar, sesi.mulai, durasi);
      $('hasil-ket').textContent += ' · Respons tersimpan';
    } catch (err) {
      console.error('Respons Tryout gagal disimpan untuk kalibrasi IRT:', err);
      $('hasil-ket').textContent += ' · Respons belum tersimpan ke server';
    }
  }
  tampil('hasil');
}

// ---------- Laporan perkembangan (dibandingkan statistik sebelum sesi) ----------
function badgeUbah(delta) {
  if (delta === null) return '<span class="delta baru">Baru</span>';
  if (delta > 0) return `<span class="delta naik">&#9650; +${delta} poin</span>`;
  if (delta < 0) return `<span class="delta turun">&#9660; ${delta} poin</span>`;
  return '<span class="delta tetap">Tetap</span>';
}
function renderLaporan() {
  const el = $('laporan-kemajuan');
  const awal = sesi.statAwal || Penyimpanan.kosong();
  const kini = Penyimpanan.ambil();
  const tambah = kini.total - awal.total;
  if (tambah <= 0) {
    el.innerHTML = '<h2>Laporan perkembangan</h2><p class="muted">Belum ada jawaban yang tercatat di sesi ini, jadi belum ada perkembangan yang bisa dibandingkan.</p>';
    return;
  }
  const persen = (x) => (x && x.total ? Math.round((x.benar / x.total) * 100) : null);
  // Hanya item yang bertambah datanya di sesi ini
  const kumpul = (kunci, label) => Object.keys(kini[kunci]).map((n) => {
    const a = awal[kunci][n] || { total: 0, benar: 0 }, b = kini[kunci][n];
    if (b.total - a.total <= 0) return null;
    const pAwal = persen(a), pKini = persen(b);
    return { nama: label(n), dTotal: b.total - a.total, dBenar: b.benar - a.benar, pAwal, pKini, delta: pAwal === null ? null : pKini - pAwal };
  }).filter(Boolean).sort((x, y) => (y.delta ?? -999) - (x.delta ?? -999));
  const baris = (it) => `<div class="lap-baris">
      <div class="stat-judul"><span>${esc(it.nama)}</span><span>${angkaSkor(it.dBenar)} dari ${it.dTotal} poin di sesi ini</span></div>
      <div class="progress"><div class="progress-bar" style="width:${it.pKini}%;background:${warnaLevel(it.pKini)}"></div></div>
      <div class="lap-ubah"><span>${it.pAwal === null ? `Data pertama: ${it.pKini}%` : `${it.pAwal}% &rarr; ${it.pKini}%`}</span>${badgeUbah(it.delta)}</div>
    </div>`;
  const topik = kumpul('topik', (n) => n);
  const mapel = kumpul('mapel', namaMapel);
  const pAwalAll = persen(awal), pKiniAll = persen(kini);
  const deltaAll = pAwalAll === null ? null : pKiniAll - pAwalAll;
  const naik = topik.filter((t) => t.delta !== null && t.delta > 0).map((t) => `${esc(t.nama)} (+${t.delta})`);
  const turun = topik.filter((t) => t.delta !== null && t.delta < 0).map((t) => `${esc(t.nama)} (${t.delta})`);
  const baru = topik.filter((t) => t.delta === null).map((t) => esc(t.nama));
  const ringkasan = [
    naik.length ? `<p><strong>Meningkat:</strong> ${naik.join(', ')}.</p>` : '',
    turun.length ? `<p><strong>Menurun:</strong> ${turun.join(', ')}. Baca ulang pembahasannya, lalu coba lagi.</p>` : '',
    baru.length ? `<p><strong>Topik baru dikerjakan:</strong> ${baru.join(', ')}.</p>` : '',
    !naik.length && !turun.length && !baru.length ? '<p>Akurasi di topik yang dikerjakan belum berubah dibanding sebelumnya.</p>' : ''
  ].join('');
  el.innerHTML = `<h2>Laporan perkembangan</h2>
    <p class="muted">Dibandingkan dengan statistik kamu sebelum sesi ini. "Poin" artinya selisih persentase akurasi.</p>
    <div class="lap-ringkas">
      <div><div class="lap-angka">${pKiniAll}%</div><p class="muted">akurasi keseluruhan${pAwalAll !== null ? ` (sebelumnya ${pAwalAll}%)` : ''}</p>${badgeUbah(deltaAll)}</div>
      <div><div class="lap-angka">${kini.total}</div><p class="muted">total soal dikerjakan (+${tambah} di sesi ini)</p></div>
    </div>
    <div class="lap-ringkasan">${ringkasan}</div>
    <p class="label">Per topik</p>${topik.map(baris).join('')}
    <p class="label">Per mata pelajaran</p>${mapel.map(baris).join('')}`;
}

function aksiSoalReviewHTML(s, sumber, nomor) {
  const edit = ADMIN && Object.prototype.hasOwnProperty.call(DefaultSoal.urutan, String(s.id))
    ? `<button type="button" class="btn btn-secondary btn-kecil esl-trigger" data-edit-soal-review="${esc(s.id)}">Edit soal</button>` : '';
  return `<div class="lapor-soal-row aksi-soal-review"><button type="button" class="btn-lapor-icon" data-lapor-soal="${esc(s.id)}" data-sumber-soal="${esc(sumber)}" data-nomor-soal="${nomor}" aria-label="Laporkan soal" title="Laporkan soal"><span aria-hidden="true">!</span></button>${edit}</div>`;
}
function sumberSoalObjek(s) {
  return Object.prototype.hasOwnProperty.call(DefaultSoal.urutan, String(s.id)) ? 'bawaan' : 'personal';
}
function bukaEditorSoalReview(id) {
  if (!ADMIN) return;
  const s = SOAL.find(x => String(x.id) === String(id));
  if (!s || !Object.prototype.hasOwnProperty.call(DefaultSoal.urutan, String(id))) return;
  soalEditorTarget = s;
  bukaEditorSoalLive();
}

// ---------- Review ----------
let filterReview = 'semua'; // 'semua' | 'benar' | 'salah' | 'kosong'
// Isi halaman review sesuai filter yang dipilih (tanpa mengubah posisi scroll)
// Isi halaman review: filter di atas, lalu soal bisa digeser kanan-kiri
function htmlReviewViewer(items, filter, filterName = 'filter-review') {
  const hitung = { semua: items.length, benar: 0, parsial: 0, salah: 0, kosong: 0 };
  items.forEach((item) => { if (Object.prototype.hasOwnProperty.call(hitung, item.st)) hitung[item.st]++; });
  const label = { semua: 'Semua', benar: 'Benar', parsial: 'Parsial', salah: 'Salah', kosong: 'Kosong' };
  const chips = Object.keys(label).map((k) =>
    `<label class="chip"><input type="radio" name="${filterName}" value="${k}" ${k === filter ? 'checked' : ''}><span>${label[k]} (${hitung[k]})</span></label>`).join('');
  const daftar = items.filter((item) => filter === 'semua' || item.st === filter);
  const namaStatus = { benar: 'Benar', parsial: 'Kurang lengkap', salah: 'Salah', kosong: 'Kosong' };
  const slide = daftar.map(({ s, j, st, k, sumber }) => {
    const badge = namaStatus[st] || 'Tidak tersedia';
    if (!s) {
      return `<div class="slide-review" data-nomor="${k + 1}">
        <div class="card" style="margin-bottom:0">
          <div class="rev-meta"><span class="badge ${st}">${badge}</span><span class="no">Soal ${k + 1}</span></div>
          <div class="rev-body"><div class="feedback rev-pembahasan"><strong>Soal tidak tersedia</strong><div>Soal ini sudah dihapus dari bank, jadi pembahasannya tidak tersedia.</div></div></div>
        </div>
      </div>`;
    }
    const tingkat = String(s.tingkatKesulitan || '').toLowerCase();
    const badgeTingkat = ['mudah', 'sedang', 'sulit'].includes(tingkat)
      ? `<span class="badge kosong tk-${esc(tingkat)}">${esc(tingkat)}</span>` : '';
    return `<div class="slide-review" data-nomor="${k + 1}">
      <div class="card" style="margin-bottom:0">
        <div class="rev-meta"><span class="badge ${st}">${badge}</span><span class="no">Soal ${k + 1}</span><span class="pill-mapel" title="${esc(namaMapel(s.mataPelajaran || ''))}">${esc(s.mataPelajaran || 'Soal')}</span><span class="muted">${esc(s.topik || 'Topik belum diatur')}</span>${badgeTingkat}</div>
        <div class="rev-body">
          <div><p class="rev-sub">Soal</p><div class="teks-soal">${konten(s.soal, s.gambarSoal, 'Gambar soal', s.grafik, s.visual, s.visualBlocks)}</div></div>
          <div><p class="rev-sub">Jawaban</p>
            <p class="rev-ket"><span>Jawabanmu: <b>${teksJawabanmu(s, j)}</b></span><span>Jawaban benar: <b>${esc(kunciHuruf(s))}</b></span></p>
            <div class="opsi-list">${opsiReviewHTML(s, j)}</div></div>
          <div class="feedback rev-pembahasan"><strong>Pembahasan</strong><div>${konten(s.pembahasan, s.gambarPembahasan, 'Gambar pembahasan')}</div></div>
          ${aksiSoalReviewHTML(s, sumber || sumberSoalObjek(s), k + 1)}
        </div>
      </div>
    </div>`;
  }).join('');
  const nomor = `<div class="nomor-rev" id="nav-nomor" aria-label="Loncat ke soal">${daftar.map((x, i) => `<button type="button" class="${x.st}" data-goto="${i}" aria-label="Soal ${x.k + 1}">${x.k + 1}</button>`).join('')}</div>`;
  return `<div class="card" style="margin-bottom:12px"><p class="label" style="margin-top:0">Tampilkan</p><div class="pilihan">${chips}</div></div>`
    + (daftar.length ? `${nomor}
      <div class="navigasi-review">
        <button class="btn btn-secondary btn-kecil" id="rev-prev" aria-label="Soal sebelumnya">&lsaquo;</button>
        <span class="muted" id="rev-info"></span>
        <button class="btn btn-secondary btn-kecil" id="rev-next" aria-label="Soal berikutnya">&rsaquo;</button>
      </div>
      <div class="track-review" id="track-review">${slide}</div>` : '<p class="muted">Tidak ada soal di kategori ini.</p>');
}

function renderReviewViewer(root, items, filter, filterName = 'filter-review') {
  if (!root) return;
  root.innerHTML = htmlReviewViewer(items, filter, filterName);
  const tr = root.querySelector('#track-review');
  if (tr) {
    tr.addEventListener('scroll', () => perbaruiInfoReview(root), { passive: true });
    perbaruiInfoReview(root);
  }
}

function renderReviewIsi() {
  const { soal, jawab } = sesi;
  const items = soal.map((s, k) => {
    const j = jawab[k];
    const st = j === null || j === undefined || (Array.isArray(j) && !j.length)
      ? 'kosong' : jawabBenar(s, j) ? 'benar' : skorJawaban(s, j) > 0 ? 'parsial' : 'salah';
    return { s, j, st, k, sumber: sesi.sumberSoal && sesi.sumberSoal[k] };
  });
  renderReviewViewer($('daftar-review'), items, filterReview);
  rumus($('review'));
}
function perbaruiInfoReview(root = $('daftar-review')) {
  const tr = root && root.querySelector('#track-review');
  if (!tr || !tr.children.length) return;
  const idx = Math.min(tr.children.length - 1, Math.max(0, Math.round(tr.scrollLeft / (tr.clientWidth || 1))));
  const info = root.querySelector('#rev-info');
  const prev = root.querySelector('#rev-prev');
  const next = root.querySelector('#rev-next');
  if (info) info.textContent = `Nomor ${tr.children[idx].dataset.nomor} · ${idx + 1} dari ${tr.children.length}`;
  root.querySelectorAll('#nav-nomor button').forEach((x, i) => x.classList.toggle('aktif', i === idx));
  if (prev) prev.disabled = idx === 0;
  if (next) next.disabled = idx === tr.children.length - 1;
}
function geserReview(arah, root = $('daftar-review')) {
  const tr = root && root.querySelector('#track-review');
  if (!tr) return;
  tr.scrollBy({ left: arah * tr.clientWidth, behavior: 'smooth' });
}
function renderReview() {
  renderReviewIsi();
  tampil('review');
  perbaruiInfoReview($('daftar-review'));
}

// ---------- Riwayat sesi: kartu per sesi, dibuka untuk melihat soal, kunci, pembahasan, dan perubahan statistik ----------
const kosongJ = (j) => j === null || j === undefined || (Array.isArray(j) && !j.length);
const skorRiwayat = (r) => Number.isFinite(Number(r.sc)) ? Number(r.sc) : (r.b ? 1 : 0);
function catatSesi(mode, soal, jawab, durasi, benar) {
  if (!AkunApp.sesi()) return;
  if (!soal.some((s, k) => !kosongJ(jawab[k]))) return; // tidak ada satu pun soal dijawab: tidak dicatat
  const item = soal.map((s, k) => ({ id: String(s.id), j: kosongJ(jawab[k]) ? null : jawab[k], b: !!jawabBenar(s, jawab[k]), sc: skorJawaban(s, jawab[k]), m: s.mataPelajaran || '', tp: s.topik || '' }));
  RiwayatSesi.catat({ id: 's' + Date.now(), t: Date.now(), mode, d: durasi, n: soal.length, b: benar, item });
}
// Data try out lama (Riwayat per soal) dijadikan sesi sekali saja: soal yang dicatat berdekatan (< 5 menit) dianggap satu sesi
function migrasiSesiLama() {
  if (!AkunApp.sesi()) return;
  try {
    if (localStorage.getItem('utbk_sesi_dimigrasi')) return;
    localStorage.setItem('utbk_sesi_dimigrasi', '1');
    if (RiwayatSesi.ambil().length) return;
    const lama = Riwayat.ambil().slice().sort((a, b) => a.t - b.t);
    if (!lama.length) return;
    const grup = [];
    lama.forEach((r) => {
      const g = grup[grup.length - 1];
      if (g && r.t - g[g.length - 1].t < 5 * 60 * 1000) g.push(r); else grup.push([r]);
    });
    const sesiLama = grup.map((g) => ({ id: 'l' + g[0].t, t: g[0].t, mode: 'tryout', d: 0, n: g.length, b: bulatSkor(g.reduce((sum, r) => tambahSkor(sum, Number.isFinite(Number(r.sc)) ? Number(r.sc) : (r.b ? 1 : 0)), 0)),
      item: g.map((r) => ({ id: String(r.id), j: kosongJ(r.j) ? null : r.j, b: !!r.b, sc: Number.isFinite(Number(r.sc)) ? Number(r.sc) : (r.b ? 1 : 0), m: r.mapel || '', tp: r.topik || '' })) }));
    RiwayatSesi.simpan(sesiLama.slice(-RiwayatSesi.MAKS));
  } catch (e) {}
}
const BATAS_SESI = 8;
let batasSesi = BATAS_SESI;
let filterSesiMapel = '';
let urutSesi = 'baru';
let rdState = null;
let posisiStat = 0;
const SV = (isi) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${isi}</svg>`;
const IK_RS = {
  jam: SV('<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>'),
  ok: SV('<circle cx="12" cy="12" r="9"/><path d="M8 12.5l3 3 5-6"/>'),
  no: SV('<circle cx="12" cy="12" r="9"/><path d="M9 9l6 6M15 9l-6 6"/>'),
  naik: SV('<path d="M3 17l6-6 4 4 8-8"/><path d="M15 7h6v6"/>'),
  turun: SV('<path d="M3 7l6 6 4-4 8 8"/><path d="M15 17h6v-6"/>'),
  urut: SV('<path d="M8 4v16M4 16l4 4 4-4M16 20V4M12 8l4-4 4 4"/>')
};
function deltaHTML(d) {
  if (d === null) return '<span class="rs-delta baru">Baru</span>';
  if (d > 0) return `<span class="rs-delta naik" title="Selisih poin akurasi">+${d}</span>`;
  if (d < 0) return `<span class="rs-delta turun" title="Selisih poin akurasi">${d}</span>`;
  return '<span class="rs-delta tetap">sama</span>';
}
const petaSoal = () => new Map([...SOAL, ...(modeAdmin ? [] : BankSoal.ambil())].map((s) => [String(s.id), s]));
function metaItem(r, peta) {
  const s = peta.get(r.id);
  return { m: r.m || (s && s.mataPelajaran) || '', tp: r.tp || (s && s.topik) || '' };
}
// Statistik satu sesi (boleh dibatasi ke satu mata pelajaran)
function statSesi(e, peta, m) {
  const topik = {}, mapel = {};
  let n = 0, b = 0, k = 0, salah = 0;
  e.item.forEach((r) => {
    const x = metaItem(r, peta);
    if (m && x.m !== m) return;
    n++;
    if (kosongJ(r.j)) k++; else { const skor = skorRiwayat(r); b += skor; if (skor === 0) salah++; }
    [[topik, x.tp], [mapel, x.m]].forEach(([o, nm]) => {
      if (!nm) return;
      o[nm] = o[nm] || { n: 0, b: 0 };
      o[nm].n++; if (!kosongJ(r.j)) o[nm].b = tambahSkor(o[nm].b, skorRiwayat(r));
    });
  });
  return { n, b, k, s: salah, topik, mapel, p: n ? Math.round((b / n) * 100) : 0 };
}
// Tiap sesi dibandingkan dengan sesi sebelumnya (per topik dan per mapel: sesi terakhir yang memuatnya)
function analisisSesi(semua, peta, m) {
  const hasil = [];
  semua.forEach((e) => {
    const st = statSesi(e, peta, m);
    if (!st.n) return;
    const banding = (obj, kunci) => Object.entries(obj).map(([nm, x]) => {
      let p0 = null;
      for (let j = hasil.length - 1; j >= 0; j--) { const y = hasil[j].st[kunci][nm]; if (y) { p0 = Math.round((y.b / y.n) * 100); break; } }
      const p1 = Math.round((x.b / x.n) * 100);
      return { nm, n: x.n, b: x.b, p0, p1, d: p0 === null ? null : p1 - p0 };
    }).sort((a, b) => (b.d ?? -999) - (a.d ?? -999));
    const prev = hasil[hasil.length - 1];
    hasil.push({ e, st, d: prev ? st.p - prev.st.p : null, topik: banding(st.topik, 'topik'), mapel: banding(st.mapel, 'mapel') });
  });
  return hasil; // lama -> baru
}
function urutMapel(a) {
  return Object.entries(a.st.mapel).sort((x, y) => y[1].n - x[1].n || String(x[0]).localeCompare(String(y[0]))).map(([m]) => m);
}
function judulSesi(a, m) {
  const k = urutMapel(a);
  if (m) return namaMapel(m);
  if (!k.length) return 'Sesi';
  if (k.length === 1) return namaMapel(k[0]);
  if (k.length === 2) return k.map(namaMapel).join(' + ');
  return `Campuran (${k.length} mapel)`;
}
const labelHari = (t) => {
  const d = new Date(t), n = new Date();
  const hari = (x) => new Date(x.getFullYear(), x.getMonth(), x.getDate()).getTime();
  const sel = Math.round((hari(n) - hari(d)) / 864e5);
  return sel === 0 ? 'Hari ini' : sel === 1 ? 'Kemarin' : d.toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' });
};
const jamSesi = (t) => new Date(t).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' });
const kelasSkor = (p) => (p >= 75 ? 't' : p >= 50 ? 's' : 'r');
function ringSesi(p, u) {
  const C = 2 * Math.PI * 22;
  return `<span class="sx-ring ${kelasSkor(p)}" style="--u:${u}px"><svg viewBox="0 0 52 52" aria-hidden="true"><circle class="d" cx="26" cy="26" r="22"/><circle class="i" cx="26" cy="26" r="22" stroke-dasharray="${C.toFixed(1)}" stroke-dashoffset="${(C * (1 - p / 100)).toFixed(1)}" transform="rotate(-90 26 26)"/></svg><b>${p}<small>%</small></b></span>`;
}
// Item sesi (dibatasi satu mapel bila difilter) beserta statusnya
function daftarItem(e, peta, m) {
  return e.item.map((r, i) => ({ r, i, x: metaItem(r, peta) }))
    .filter((o) => !m || o.x.m === m)
    .map((o) => ({ ...o, s0: kosongJ(o.r.j) ? 'kosong' : skorRiwayat(o.r) === 1 ? 'benar' : skorRiwayat(o.r) > 0 ? 'parsial' : 'salah' }));
}
function tagMapel(a, maks) {
  const k = urutMapel(a);
  return k.slice(0, maks).map((m) => `<span class="sx-tag">${esc(namaMapel(m))}</span>`).join('') + (k.length > maks ? `<span class="sx-tag">+${k.length - maks}</span>` : '');
}
const IK_PANAH = SV('<path d="M9 6l6 6-6 6"/>');
function daftarSesiHTML() {
  const peta = petaSoal();
  let A = analisisSesi(RiwayatSesi.ambil(), peta, filterSesiMapel);
  if (urutSesi === 'baru') A = A.slice().reverse();
  if (!A.length) return '<p class="muted">Tidak ada sesi untuk mata pelajaran ini.</p>';
  let hariLalu = '';
  const kartu = A.slice(0, batasSesi).map((a) => {
    const { e, st } = a;
    const hari = labelHari(e.t);
    const kepala = hari !== hariLalu ? `<p class="sx-hari">${hari}</p>` : '';
    hariLalu = hari;
    const strip = daftarItem(e, peta, filterSesiMapel).map((o) => `<i class="${o.s0}"></i>`).join('');
    const dur = !filterSesiMapel && e.mode === 'tryout' && e.d ? ' &middot; ' + format(e.d) : '';
    return `${kepala}<button type="button" class="sx-kartu ${kelasSkor(st.p)}" data-sesi="${esc(e.id)}">
      ${ringSesi(st.p, 54)}
      <span class="sx-tengah">
        <span class="sx-atas"><b>${e.mode === 'tryout' ? 'Ngebut' : 'Santai'}</b><span>${jamSesi(e.t)}</span></span>
        <span class="sx-meta">${st.n} soal &middot; ${angkaSkor(st.b)} poin${st.k ? ' &middot; ' + st.k + ' kosong' : ''}${dur}</span>
        <span class="sx-tags">${filterSesiMapel ? `<span class="sx-tag">${esc(namaMapel(filterSesiMapel))}</span>` : tagMapel(a, 2)}</span>
        <span class="sx-strip" aria-hidden="true">${strip}</span>
      </span>
      <span class="sx-kanan">${deltaHTML(a.d)}${IK_PANAH}</span></button>`;
  }).join('');
  const lagi = A.length > batasSesi
    ? `<div class="aksi-kecil"><button class="btn btn-secondary btn-kecil" data-lagi-sesi="1">Tampilkan lebih banyak (${A.length - batasSesi} lagi)</button></div>` : '';
  return kartu + lagi;
}
function riwayatSesiHTML() {
  const semua = RiwayatSesi.ambil();
  if (!semua.length) {
    return '<p class="stat-empty-copy">Belum ada sesi. Selesaikan latihan atau try out untuk melihat hasil dan pembahasannya di sini.</p>';
  }
  const peta = petaSoal();
  const A = analisisSesi(semua, peta, '');
  const rata = A.length ? Math.round(A.reduce((s, x) => s + x.st.p, 0) / A.length) : 0;
  const terbaik = A.length ? Math.max(...A.map((x) => x.st.p)) : 0;
  const mapelAda = [...new Set(semua.flatMap((e) => e.item.map((r) => metaItem(r, peta).m)).filter(Boolean))];
  if (filterSesiMapel && !mapelAda.includes(filterSesiMapel)) filterSesiMapel = '';
  const fil = [['', 'Semua']].concat(mapelAda.map((m) => [m, namaMapel(m)])).map(([v, l]) => `<button type="button" class="sx-f${v === filterSesiMapel ? ' on' : ''}" data-fm="${esc(v)}" title="${esc(v ? namaMapel(v) : 'Semua mata pelajaran')}">${esc(l)}</button>`).join('');
  return `<div class="sx-ringkas"><div><small>Sesi</small><b>${semua.length}</b></div><div><small>Rata-rata</small><b>${rata}%</b></div><div><small>Terbaik</small><b>${terbaik}%</b></div></div>
    <div class="sx-filter">${fil}<button type="button" class="sx-urut" id="rs-urut">${IK_RS.urut}${urutSesi === 'baru' ? 'Terbaru' : 'Terlama'}</button></div>
    <div id="rs-daftar">${daftarSesiHTML()}</div>`;
}
function bukaDetailSesi(id) {
  posisiStat = window.scrollY;
  rdState = { id, m: filterSesiMapel, filter: 'semua' };
  renderDetailSesi();
  tampil('riwayatdetail');
  perbaruiInfoReview($('rd-review-soal'));
}
function renderDetailSesi() {
  const peta = petaSoal();
  const A = analisisSesi(RiwayatSesi.ambil(), peta, rdState.m);
  const a = A.find((x) => x.e.id === rdState.id);
  const kembali = '<button type="button" class="rd-back" data-rd="kembali"><span aria-hidden="true">←</span>Kembali ke riwayat</button>';
  if (!a) {
    $('rd-isi').innerHTML = `${kembali}<div class="rd-empty"><h2>Sesi tidak ditemukan</h2><p>Data sesi ini mungkin sudah tidak tersedia.</p></div>`;
    return;
  }
  const { e, st } = a;
  const tglPenuh = new Date(e.t).toLocaleString('id-ID', {
    day: 'numeric', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit'
  });

  // Perubahan statistik dibanding sesi sebelumnya.
  const barisPerubahan = (t, lab) => `<tr class="sx-perubahan-baris ${t.d === null ? 'baru' : t.d > 0 ? 'naik' : t.d < 0 ? 'turun' : 'tetap'}">
    <th scope="row"><span class="sx-perubahan-nama">${esc(lab(t.nm))}</span></th>
    <td>${t.p0 === null ? '—' : t.p0 + '%'}</td>
    <td>${t.p1}%</td>
    <td class="sx-perubahan-selisih">${t.d === null ? '—' : (t.d > 0 ? '+' : '') + t.d + ' poin'}</td>
  </tr>`;
  const tabelPerubahan = (judul, arr, lab = (x) => x) => arr.length ? `<div class="sx-perubahan-tabel-wrap">
    <h3>${judul}<span>${arr.length} data</span></h3>
    <div class="sx-perubahan-scroll">
      <table class="sx-perubahan-tabel">
        <thead><tr><th scope="col">Topik / mata pelajaran</th><th scope="col">Sebelumnya</th><th scope="col">Sekarang</th><th scope="col">Perubahan</th></tr></thead>
        <tbody>${arr.map((t) => barisPerubahan(t, lab)).join('')}</tbody>
      </table>
    </div>
  </div>` : '';
  const topikUrut = [
    ...a.topik.filter((t) => t.d !== null && t.d > 0),
    ...a.topik.filter((t) => t.d !== null && t.d < 0),
    ...a.topik.filter((t) => t.d === 0),
    ...a.topik.filter((t) => t.d === null)
  ];
  const perubahan = tabelPerubahan('Perubahan per topik', topikUrut)
    + (a.mapel.length > 1 ? tabelPerubahan('Per mata pelajaran', a.mapel, namaMapel) : '');

  const daftar = daftarItem(e, peta, rdState.m);
  const itemsReview = daftar.map(({ r, i, s0 }) => ({
    s: peta.get(r.id) || null,
    j: r.j,
    st: s0,
    k: i,
    sumber: peta.has(r.id) ? sumberSoalObjek(peta.get(r.id)) : ''
  }));
  const komposisi = {
    benar: daftar.filter((o) => o.s0 === 'benar').length,
    parsial: daftar.filter((o) => o.s0 === 'parsial').length,
    salah: daftar.filter((o) => o.s0 === 'salah').length,
    kosong: daftar.filter((o) => o.s0 === 'kosong').length
  };
  const durasi = !rdState.m && e.mode === 'tryout' && e.d ? format(e.d) : '';
  const mataPelajaran = rdState.m
    ? `<span class="rd-subject">${esc(namaMapel(rdState.m))}</span>`
    : tagMapel(a, 6);
  const modeLabel = e.mode === 'tryout' ? 'Try Out' : 'Latihan';

  $('rd-isi').innerHTML = `${kembali}
    <header class="rd-page-heading">
      <div>
        <p class="rd-eyebrow">Riwayat sesi</p>
        <h1>Detail sesi</h1>
        <p class="rd-heading-date">${tglPenuh}</p>
      </div>
      <span class="rd-mode-label">${modeLabel}</span>
    </header>

    <section class="rd-summary" aria-labelledby="rd-summary-title">
      <div class="rd-summary-top">
        <div class="rd-summary-copy">
          <h2 id="rd-summary-title">Ringkasan hasil</h2>
          <p>${st.n} soal${durasi ? ` <span aria-hidden="true">·</span> ${durasi}` : ''}</p>
          <div class="rd-subjects" aria-label="Mata pelajaran">${mataPelajaran}</div>
        </div>
        <div class="rd-accuracy">
          ${ringSesi(st.p, 96)}
          <span>Akurasi</span>
        </div>
      </div>

      <div class="rd-score-row">
        <div class="rd-points">
          <span>Poin diperoleh</span>
          <strong>${angkaSkor(st.b)}<small> / ${angkaSkor(st.n)}</small></strong>
        </div>
        <div class="rd-composition" aria-label="Komposisi jawaban">
          <div class="rd-composition-item benar"><span>Benar</span><strong>${komposisi.benar}</strong></div>
          <div class="rd-composition-item parsial"><span>Parsial</span><strong>${komposisi.parsial}</strong></div>
          <div class="rd-composition-item salah"><span>Salah</span><strong>${komposisi.salah}</strong></div>
          <div class="rd-composition-item kosong"><span>Kosong</span><strong>${komposisi.kosong}</strong></div>
        </div>
      </div>
    </section>

    <section class="rd-review-section" aria-labelledby="rd-review-title">
      <header class="rd-section-heading">
        <div><h2 id="rd-review-title">Review soal</h2><p>Periksa jawaban, kunci, dan pembahasan dari sesi ini</p></div>
      </header>
      <div id="rd-review-soal" class="rd-review-viewer"></div>
    </section>

    <section class="rd-changes" aria-labelledby="sx-perubahan-judul">
      <header class="rd-section-heading rd-changes-heading">
        <div>
          <h2 id="sx-perubahan-judul">Perubahan statistik</h2>
          <p>${a.d === null ? 'Ini sesi pertama, belum ada sesi sebelumnya untuk dibandingkan.' : `Akurasi keseluruhan ${deltaHTML(a.d)} poin dibanding sesi sebelumnya.`}</p>
        </div>
      </header>
      ${perubahan || '<p class="rd-no-changes">Belum ada data topik atau mata pelajaran untuk dibandingkan.</p>'}
    </section>`;

  renderReviewViewer($('rd-review-soal'), itemsReview, rdState.filter, 'filter-review-history');
  rumus($('riwayat-detail'));
}

// ---------- Statistik ----------
// ---------- Grafik statistik (dari riwayat pengerjaan asli) ----------
let periodeStat = '30';
let metrikStat = 'akurasi';

// Statistik dan Beranda memakai satu model kumulatif: rentang mengubah tanggal
// yang terlihat, bukan mengatur ulang total sebelum rentang tersebut.
function dataGrafikStat() {
  const semuaData = Riwayat.ambil()
    .filter((r) => r && Number.isFinite(r.t))
    .sort((a, b) => a.t - b.t);
  const akhir = new Date();
  akhir.setHours(0, 0, 0, 0);
  let awal = new Date(akhir);
  if (periodeStat === 'all') {
    if (semuaData.length) {
      awal = new Date(semuaData[0].t);
      awal.setHours(0, 0, 0, 0);
    }
  } else {
    awal.setDate(awal.getDate() - (Number(periodeStat) - 1));
  }

  const per = Object.create(null);
  semuaData.forEach((r) => {
    const key = kunciTgl(new Date(r.t));
    const item = per[key] || (per[key] = { n: 0, b: 0 });
    item.n++;
    item.b = tambahSkor(item.b, skorRiwayat(r));
  });

  const mulai = awal.getTime();
  let kumN = 0, kumB = 0;
  semuaData.forEach((r) => {
    if (r.t < mulai) {
      kumN++;
      kumB = tambahSkor(kumB, skorRiwayat(r));
    }
  });

  const pts = [];
  for (let d = new Date(awal); d <= akhir; d.setDate(d.getDate() + 1)) {
    const item = per[kunciTgl(d)] || { n: 0, b: 0 };
    kumN += item.n;
    kumB = tambahSkor(kumB, item.b);
    pts.push({
      d: new Date(d),
      n: kumN,
      b: kumB,
      acc: kumN ? Math.round((kumB / kumN) * 100) : null,
      hariN: item.n
    });
  }
  return { pts, total: semuaData.length, awal, akhir };
}

function labelRentangStatGrafik(awal, akhir) {
  const fmt = (d) => d.toLocaleDateString('id-ID', {
    day: 'numeric', month: 'short'
  }).replace(/\./g, '');
  return fmt(awal) + ' – ' + fmt(akhir);
}

function gambarGrafikStat() {
  const el = $('grafik-stat-plot');
  if (!el) return;
  const { pts, total, awal, akhir } = dataGrafikStat();
  const range = $('stat-date-range');
  if (range) range.textContent = labelRentangStatGrafik(awal, akhir);
  const title = $('stat-graph-title');
  if (title) title.textContent = metrikStat === 'jumlah' ? 'Soal dikerjakan' : 'Akurasi';

  if (!total) {
    el.innerHTML = '<div class="gr-kosong"><b>Belum ada riwayat belajar.</b><p>Kerjakan soal untuk melihat perkembanganmu di sini.</p></div>';
    return;
  }

  const metric = metrikStat;
  const nilai = (p) => metric === 'jumlah' ? p.n : p.acc;
  const ada = pts.filter((p) => nilai(p) !== null);
  if (!ada.length) {
    el.innerHTML = '<div class="gr-kosong"><b>Belum ada pengerjaan di periode ini.</b><p>Pilih rentang waktu yang lebih panjang untuk melihat perkembanganmu.</p></div>';
    return;
  }

  const W = Math.max(260, el.clientWidth || 320);
  const H = Math.max(220, Math.min(320, Math.round(W * 0.34)));
  const pl = 34, pr = 10, pt = 14, pb = 28;
  const ymax = metric === 'akurasi'
    ? 100
    : Math.max(4, Math.ceil(Math.max(...pts.map((p) => p.n)) * 1.15));
  const X = (i) => pl + (pts.length === 1 ? (W - pl - pr) / 2 : (i * (W - pl - pr)) / (pts.length - 1));
  const Y = (v) => pt + (H - pt - pb) * (1 - v / ymax);
  const indeks = pts.map((p, i) => i).filter((i) => nilai(pts[i]) !== null);

  let path = '';
  indeks.forEach((i, k) => {
    const x = X(i), y = Y(nilai(pts[i]));
    if (!k) path = 'M' + x + ' ' + y;
    else {
      const px = X(indeks[k - 1]);
      const py = Y(nilai(pts[indeks[k - 1]]));
      const mx = (px + x) / 2;
      path += ' C' + mx + ' ' + py + ' ' + mx + ' ' + y + ' ' + x + ' ' + y;
    }
  });

  const dasar = H - pb;
  const area = indeks.length > 1
    ? path + ' L' + X(indeks[indeks.length - 1]) + ' ' + dasar +
      ' L' + X(indeks[0]) + ' ' + dasar + ' Z'
    : '';

  let grid = '';
  for (let g = 0; g <= 4; g++) {
    const value = (ymax * g) / 4;
    const y = Y(value);
    grid += '<line x1="' + pl + '" x2="' + (W - pr) + '" y1="' + y +
      '" y2="' + y + '" stroke="var(--border)" stroke-width="1"/>' +
      '<text x="' + (pl - 6) + '" y="' + (y + 4) +
      '" text-anchor="end" font-size="10.5" fill="var(--muted)">' +
      Math.round(value) + (metric === 'akurasi' ? '%' : '') + '</text>';
  }

  const langkah = Math.ceil(pts.length / Math.max(2, Math.floor((W - pl - pr) / 62)));
  let labelTanggal = '';
  pts.forEach((p, i) => {
    if (i % langkah !== 0 && i !== pts.length - 1) return;
    const label = p.d.toLocaleDateString('id-ID', { day: 'numeric', month: 'short' }).replace(/\./g, '');
    labelTanggal += '<text x="' + X(i) + '" y="' + (H - 8) +
      '" text-anchor="' + (i === pts.length - 1 ? 'end' : 'middle') +
      '" font-size="10.5" fill="var(--muted)">' + label + '</text>';
  });

  const dots = pts.length <= 45
    ? indeks.map((i) => '<circle cx="' + X(i) + '" cy="' + Y(nilai(pts[i])) +
      '" r="3.5" fill="var(--card)" stroke="var(--primary)" stroke-width="2"/>').join('')
    : '';

  el.innerHTML =
    '<svg viewBox="0 0 ' + W + ' ' + H + '" height="' + H +
      '" role="img" aria-label="Grafik ' +
      (metric === 'jumlah' ? 'jumlah soal dikerjakan' : 'akurasi kumulatif') + ' per hari">' +
      grid +
      (area
        ? '<defs><linearGradient id="stat-gr-area-gradient" x1="0" y1="0" x2="0" y2="1">' +
          '<stop offset="0%" stop-color="var(--primary)" stop-opacity=".18"/>' +
          '<stop offset="58%" stop-color="var(--primary)" stop-opacity=".08"/>' +
          '<stop offset="100%" stop-color="var(--primary)" stop-opacity="0"/>' +
          '</linearGradient></defs><path d="' + area + '" fill="url(#stat-gr-area-gradient)"/>'
        : '') +
      (path ? '<path d="' + path + '" fill="none" stroke="var(--primary)" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/>'
        : '') +
      dots + labelTanggal +
      '<circle id="stat-gr-hov" r="5" fill="var(--primary)" stroke="#fff" stroke-width="2" display="none"/>' +
    '</svg><div class="gr-tip" id="stat-gr-tip" hidden></div>';

  const svg = el.querySelector('svg');
  const tip = $('stat-gr-tip');
  const hover = $('stat-gr-hov');
  const tunjuk = (event) => {
    const rect = svg.getBoundingClientRect();
    const x = ((event.clientX - rect.left) / rect.width) * W;
    let best = 0, bestDistance = Infinity;
    pts.forEach((p, i) => {
      const distance = Math.abs(X(i) - x);
      if (distance < bestDistance) { bestDistance = distance; best = i; }
    });
    const p = pts[best];
    const date = p.d.toLocaleDateString('id-ID', {
      weekday: 'short', day: 'numeric', month: 'short'
    });
    tip.innerHTML = '<b>' + date + '</b><br>' +
      (p.n
        ? 'Kumulatif: ' + p.n + ' soal · ' + p.acc + '% akurat (' +
          angkaSkor(p.b) + ' poin benar)'
        : 'Belum ada pengerjaan') +
      (p.hariN ? '<br>Hari itu: +' + p.hariN + ' soal' : '');
    tip.hidden = false;
    const value = nilai(p);
    if (value !== null) {
      hover.setAttribute('cx', X(best));
      hover.setAttribute('cy', Y(value));
      hover.removeAttribute('display');
    } else hover.setAttribute('display', 'none');
    const px = (X(best) / W) * rect.width;
    tip.style.left = Math.min(Math.max(px, 70), rect.width - 70) + 'px';
  };
  svg.addEventListener('pointermove', tunjuk);
  svg.addEventListener('pointerdown', tunjuk);
  svg.addEventListener('pointerleave', () => {
    tip.hidden = true;
    hover.setAttribute('display', 'none');
  });
}

let timerResizeGrafikStat = null;
window.addEventListener('resize', () => {
  clearTimeout(timerResizeGrafikStat);
  timerResizeGrafikStat = setTimeout(() => {
    if (document.body.dataset.hal === 'statistik') gambarGrafikStat();
  }, 150);
});

function grafikStatHTML() {
  const button = (attr, value, label, active) =>
    '<button type="button" ' + attr + '="' + value + '" aria-pressed="' +
    String(active) + '">' + label + '</button>';
  const kontrolPeriode =
    '<div class="seg" id="stat-gr-periode" role="group" aria-label="Periode">' +
    button('data-stat-period', '7', '7 Hari', periodeStat === '7') +
    button('data-stat-period', '30', '30 Hari', periodeStat === '30') +
    button('data-stat-period', 'all', 'Semua Waktu', periodeStat === 'all') +
    '</div>';
  const kontrolMetrik =
    '<div class="seg" id="stat-gr-metrik" role="group" aria-label="Metrik">' +
    button('data-stat-metric', 'jumlah', 'Soal Dikerjakan', metrikStat === 'jumlah') +
    button('data-stat-metric', 'akurasi', 'Akurasi', metrikStat === 'akurasi') +
    '</div>';

  const kel = (kunci) => {
    const hasil = {};
    Riwayat.ambil().forEach((r) => {
      const key = r && r[kunci];
      if (!key) return;
      hasil[key] = hasil[key] || { n: 0, b: 0 };
      hasil[key].n++;
      hasil[key].b = tambahSkor(hasil[key].b, skorRiwayat(r));
    });
    return hasil;
  };
  const pct = (x) => Math.round((x.b / x.n) * 100);
  const topik = Object.entries(kel('topik'))
    .map(([nm, x]) => ({ nm, ...x, p: pct(x) }))
    .sort((a, b) => a.p - b.p || b.n - a.n)
    .slice(0, 8);
  const bar = topik.map((t) =>
    '<div class="hbar"><span class="nm" title="' + esc(t.nm) + '">' + esc(t.nm) +
    '</span><div class="tr"><div class="fl ' +
    (t.p < 50 ? 'lv-rendah' : t.p < 75 ? 'lv-sedang' : 'lv-tinggi') +
    '" style="width:' + Math.max(2, t.p) + '%"></div></div><span class="nilai">' +
    t.p + '% <span class="muted">· ' + t.n + '</span></span></div>'
  ).join('');
  const mp = kel('mapel');
  const banding = ['PK', 'PM'].map((m) => {
    const x = mp[m];
    return '<div><span class="muted">' + esc(namaMapel(m)) +
      '</span><div class="pct">' + (x ? pct(x) + '%' : '-') +
      '</div><div class="tr"><div class="fl" style="width:' +
      (x ? pct(x) : 0) + '%"></div></div><span class="muted">' +
      (x ? x.n + ' soal' : 'Belum dikerjakan') + '</span></div>';
  }).join('');

  return '<div class="grafik-grid">' +
    '<div class="grafik-kartu lebar stat-grafik-utama">' +
      '<div class="gr-head"><h3 id="stat-graph-title">Akurasi</h3>' +
        '<span class="date-range-pill" id="stat-date-range" aria-live="polite"></span></div>' +
      '<div class="gr-ctrl">' + kontrolPeriode + kontrolMetrik + '</div>' +
      '<div class="grafik" id="grafik-stat-plot" aria-live="polite"></div>' +
    '</div>' +
    '<div class="grafik-kartu"><h3>Akurasi per topik (terlemah dulu)</h3>' +
      bar + '<div class="legenda"><span><i class="lv-rendah"></i>&lt; 50%</span>' +
      '<span><i class="lv-sedang"></i>50-74%</span>' +
      '<span><i class="lv-tinggi"></i>&ge; 75%</span></div></div>' +
    '<div class="grafik-kartu"><h3>Perbandingan Pengetahuan Kuantitatif dan Penalaran Matematika</h3>' +
      '<div class="bandingan">' + banding + '</div></div>' +
  '</div>';
}
// Warna solid untuk bar statistik sesuai level nilai (tanpa gradasi)
function warnaLevel(p) { return p < 50 ? 'var(--salah)' : p < 75 ? 'var(--warning)' : 'var(--benar)'; }

// ---------- Kemampuan per subtopik ----------
let filterKem = 'semua', batasKem = 12;
const LABEL_KEM = { perlu: 'Perlu penguatan', sedang: 'Berkembang', data: 'Belum cukup data', dikuasai: 'Dikuasai' };
function kemampuanSubHTML() {
  const M = window._mt && window._mt();
  if (!M) return '';
  M.reset();
  const semua = [];
  Object.keys(M.idx).forEach((id) => {
    const n = M.idx[id];
    if (!n || n.type !== 'sub') return;
    const u = M.ukur(n);
    if (u.soal) semua.push({ n, u });
  });
  const dicoba = semua.filter((x) => x.u.n > 0).map((x) => {
    x.k = x.u.status === 'sedang' && x.u.n < M.K.MIN_PERLU ? 'data' : x.u.status;
    return x;
  });
  const belum = semua.length - dicoba.length;
  const urut = { perlu: 0, sedang: 1, data: 2, dikuasai: 3 };
  dicoba.sort((a, b) => urut[a.k] - urut[b.k] || a.u.acc - b.u.acc || b.u.n - a.u.n || a.n.nama.localeCompare(b.n.nama));
  const hitung = { semua: dicoba.length, perlu: 0, sedang: 0, data: 0, dikuasai: 0 };
  dicoba.forEach((x) => { hitung[x.k]++; });
  let judul = '';
  if (!dicoba.length) {
    return judul + `<p class="muted">Belum ada data subtopik. Kerjakan soal yang sudah ditandai ke subtopik, nanti akurasi dan statusnya muncul di sini.</p>`
      + `<div class="kem-foot">${belum ? `<span>${belum} subtopik punya soal tapi belum dikerjakan.</span>` : ''}<button type="button" class="btn btn-secondary btn-kecil" data-kem-materi>Jelajahi materi</button></div>`;
  }
  if (filterKem !== 'semua' && !hitung[filterKem]) filterKem = 'semua';
  const chips = [['semua', 'Semua'], ['perlu', 'Perlu penguatan'], ['sedang', 'Berkembang'], ['dikuasai', 'Dikuasai'], ['data', 'Belum cukup data']]
    .filter(([k]) => k === 'semua' || hitung[k])
    .map(([k, l]) => `<button type="button" class="kem-chip" data-kem-filter="${k}" aria-pressed="${filterKem === k}">${l} <b>${hitung[k]}</b></button>`).join('');
  const terpilih = dicoba.filter((x) => filterKem === 'semua' || x.k === filterKem);
  const lihat = terpilih.slice(0, batasKem);
  const baris = lihat.map(({ n, u, k }) => `<tr>
      <td><span class="kem-nama">${esc(n.nama)}</span><small>${esc((n.r ? n.r.nama : '') + (n.t ? ' › ' + n.t.nama : ''))}</small></td>
      <td><span class="kem-pct">${u.acc}%</span><div class="kem-bar" aria-hidden="true"><i class="st-${k}" style="width:${Math.max(2, u.acc)}%"></i></div><small>${u.b} dari ${u.n} percobaan</small></td>
      <td><span class="mt-badge st-${k}">${LABEL_KEM[k]}</span></td>
      <td class="kem-aksi"><button type="button" class="btn btn-secondary btn-kecil kem-latih-btn" data-kem-latih="${esc(n.id)}" aria-label="Latih ${esc(n.nama)}" title="Latih ${esc(n.nama)}"><svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M14 3H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-7"/><path d="M14 3v5h5M8 12h5M8 16h3"/><path d="m16 8 3-3 2 2-3 3-4 1z"/></svg></button></td>
    </tr>`).join('');
  const K = M.K;
  return judul + `    <div class="kem-ringkas">${chips}</div>
    <div class="kem-wrap"><table class="kem-tabel"><thead><tr><th>Subtopik</th><th>Akurasi</th><th>Status</th><th></th></tr></thead><tbody>${baris}</tbody></table></div>
    <div class="kem-foot">${terpilih.length > lihat.length ? `<button type="button" class="btn btn-secondary btn-kecil" data-kem-lagi>Tampilkan semua (${terpilih.length})</button>` : ''}
      ${belum ? `<span>${belum} subtopik lain belum dikerjakan.</span><button type="button" class="tp-link" data-kem-materi>Jelajahi materi</button>` : ''}</div>
  `;
}
$('isi-statistik').addEventListener('click', (e) => {
  const f = e.target.closest('[data-kem-filter]'), l = e.target.closest('[data-kem-latih]');
  const g = e.target.closest('[data-kem-lagi]'), m = e.target.closest('[data-kem-materi]');
  if (!f && !l && !g && !m) return;
  if (l) { const M = window._mt && window._mt(); if (M) M.mulai(l.dataset.kemLatih); return; }
  if (m) { const navMateri = document.querySelector('.sidebar .side-nav .nav-link[data-hal="materi"]'); if (navMateri) navMateri.click(); if (window.Perpustakaan && typeof window.Perpustakaan.showBrowse === 'function') window.Perpustakaan.showBrowse(); return; }
  if (f) { filterKem = f.dataset.kemFilter; batasKem = 12; } else batasKem = 1e6;
  $('kemampuan-sub').innerHTML = kemampuanSubHTML();
});

function renderStatistik() {
  const d = Penyimpanan.ambil();
  const baris = (nama, x) => {
    const p = x.total ? Math.round((x.benar / x.total) * 100) : 0;
    return `<div class="stat-baris"><div class="stat-judul"><span>${esc(nama)}</span><span>${angkaSkor(x.benar)} dari ${x.total} poin (${p}%)</span></div>
      <div class="progress"><div class="progress-bar" style="width:${p}%;background:${warnaLevel(p)}"></div></div></div>`;
  };
  // Tampilkan semua mapel/topik yang ada di bank soal, termasuk yang belum pernah dikerjakan
  const semuaSoal = [...SOAL, ...(modeAdmin ? [] : BankSoal.ambil())];
  const lengkap = (obj, kunci) => {
    const hasil = { ...obj };
    semuaSoal.forEach((s) => { if (s[kunci] && !hasil[s[kunci]]) hasil[s[kunci]] = { total: 0, benar: 0 }; });
    // yang sudah dikerjakan di atas, yang belum di bawah
    return Object.fromEntries(Object.entries(hasil).sort((a, b) => (b[1].total > 0) - (a[1].total > 0)));
  };
  const baris2 = (nama, x) => x.total
    ? baris(nama, x)
    : `<div class="stat-baris"><div class="stat-judul"><span>${esc(nama)}</span><span class="muted">Belum dikerjakan</span></div>
      <div class="progress"><div class="progress-bar" style="width:0%"></div></div></div>`;
  const daftar = (obj, lab = (n) => n) => Object.keys(obj).length
    ? Object.entries(obj).map(([n, x]) => baris2(lab(n), x)).join('')
    : '<p class="muted">Belum ada data. Kerjakan soal dulu ya.</p>';
  // Topik yang sudah dikerjakan bisa dibuka untuk melihat riwayat dan pembahasannya
  batasRiwayat = {}; batasSesi = BATAS_SESI;
  migrasiSesiLama();
  // Susun topik di bawah mata pelajarannya (topik ikut mapel yang paling banyak memuatnya di bank soal)
  const pivotMapel = () => {
    const topikLengkap = lengkap(d.topik, 'topik');
    const mapelObj = lengkap(d.mapel, 'mataPelajaran');
    const hit = {};
    semuaSoal.forEach((s) => {
      if (!s.topik) return;
      hit[s.topik] = hit[s.topik] || {};
      hit[s.topik][s.mataPelajaran] = (hit[s.topik][s.mataPelajaran] || 0) + 1;
    });
    const mapelTopik = {};
    Object.entries(hit).forEach(([tp, m]) => { mapelTopik[tp] = Object.entries(m).sort((a, b) => b[1] - a[1])[0][0]; });
    // soal yang sudah dihapus: pakai mapel yang tercatat di riwayat
    Riwayat.ambil().forEach((r) => { if (r.topik && r.mapel && !mapelTopik[r.topik]) mapelTopik[r.topik] = r.mapel; });
    Object.values(mapelTopik).forEach((m) => { if (!mapelObj[m]) mapelObj[m] = { total: 0, benar: 0 }; });
    const bagian = (nama, x, topikObj) => {
      const isi = Object.keys(topikObj).length ? daftarTopik(topikObj) : '<p class="muted">Belum ada topik di mata pelajaran ini.</p>';
      return `<details class="mapel-pivot"><summary>${baris2(nama, x)}</summary><div class="isi-mapel">${isi}</div></details>`;
    };
    let html = Object.entries(mapelObj).map(([m, x]) => bagian(namaMapel(m), x,
      Object.fromEntries(Object.entries(topikLengkap).filter(([tp]) => mapelTopik[tp] === m)))).join('');
    // topik yang punya statistik tapi mapelnya tidak diketahui
    const sisa = Object.fromEntries(Object.entries(topikLengkap).filter(([tp]) => !mapelTopik[tp]));
    if (Object.keys(sisa).length) {
      const tot = Object.values(sisa).reduce((a, x) => ({ total: a.total + x.total, benar: tambahSkor(a.benar, x.benar) }), { total: 0, benar: 0 });
      html += bagian('Lainnya', tot, sisa);
    }
    return html || '<p class="muted">Belum ada data. Kerjakan soal dulu ya.</p>';
  };
  const daftarTopik = (obj) => Object.keys(obj).length
    ? Object.entries(obj).map(([n, x]) => x.total
      ? `<details class="riwayat-topik" data-topik="${esc(n)}"><summary>${baris(n, x)}</summary><div class="isi-riwayat"></div></details>`
      : baris2(n, x)).join('')
    : '<p class="muted">Belum ada data. Kerjakan soal dulu ya.</p>';
  $('isi-statistik').innerHTML =
    `<section class="stat-section stat-mastery" aria-labelledby="stat-mastery-title">
       <header class="stat-section-head"><div><h2 id="stat-mastery-title">Penguasaan subtopik</h2><p>Kenali materi yang sudah kuat dan yang masih membutuhkan latihan.</p></div></header>
       <div id="kemampuan-sub">${kemampuanSubHTML()}</div>
     </section>` +
    `<section class="stat-section stat-history" aria-labelledby="stat-history-title">
       <header class="stat-section-head"><div><h2 id="stat-history-title">Riwayat sesi</h2><p>Periksa hasil setiap sesi latihan dan bandingkan perkembanganmu.</p></div></header>
       <div id="riwayat-sesi">${riwayatSesiHTML()}</div>
     </section>` +
    `<section class="stat-section stat-trends" aria-labelledby="stat-trends-title">
       <header class="stat-section-head"><div><h2 id="stat-trends-title">Perkembangan belajar</h2><p>Perubahan akurasi, topik yang perlu perhatian, dan perbandingan antarmapel.</p></div></header>
       <div id="grafik-stat">${grafikStatHTML()}</div>
     </section>` +
    `<section class="stat-section stat-subjects" aria-labelledby="stat-subjects-title">
       <header class="stat-section-head"><div><h2 id="stat-subjects-title">Per mata pelajaran</h2><p>Ketuk mata pelajaran untuk membuka topik, lalu topik untuk melihat riwayat soal dan pembahasannya.</p></div></header>
       <div class="stat-subject-list">${pivotMapel()}</div>
     </section>`;
  $('isi-statistik').insertAdjacentHTML('afterbegin',
    `<div class="ringkasan-bank stat-overview" aria-label="Ringkasan hasil latihan">${[['Soal dikerjakan', d.total, ''], ['Poin diperoleh', angkaSkor(d.benar), 'benar'], ['Poin belum diperoleh', angkaSkor(d.total - d.benar), 'salah'], ['Akurasi', (d.total ? Math.round((d.benar / d.total) * 100) : 0) + '%', '']].map(([a, v, w]) => `<div class="stat-tile"><span>${a}</span><strong${w ? ` class="stat-value-${w}"` : ''}>${v}</strong></div>`).join('')}</div>`);
  tampil('statistik');
  rumus($('isi-statistik'));
  gambarGrafikStat();
}

$('isi-statistik').addEventListener('click', (e) => {
  const periode = e.target.closest('button[data-stat-period]');
  const metrik = e.target.closest('button[data-stat-metric]');
  if (!periode && !metrik) return;
  if (periode) {
    periodeStat = periode.dataset.statPeriod;
    document.querySelectorAll('#stat-gr-periode button').forEach((b) =>
      b.setAttribute('aria-pressed', String(b === periode)));
  }
  if (metrik) {
    metrikStat = metrik.dataset.statMetric;
    document.querySelectorAll('#stat-gr-metrik button').forEach((b) =>
      b.setAttribute('aria-pressed', String(b === metrik)));
  }
  gambarGrafikStat();
});

// Riwayat sesi: buka pembahasan, urutan, filter mapel, dan tombol "lebih banyak"
$('isi-statistik').addEventListener('click', (e) => {
  const kt = e.target.closest('.sx-kartu');
  if (kt) { bukaDetailSesi(kt.dataset.sesi); return; }
  const fm = e.target.closest('[data-fm]');
  if (fm) { filterSesiMapel = fm.dataset.fm; batasSesi = BATAS_SESI; $('riwayat-sesi').innerHTML = riwayatSesiHTML(); return; }
  if (e.target.closest('#rs-urut')) { urutSesi = urutSesi === 'baru' ? 'lama' : 'baru'; $('riwayat-sesi').innerHTML = riwayatSesiHTML(); return; }
  if (e.target.closest('button[data-lagi-sesi]')) { batasSesi += BATAS_SESI; $('rs-daftar').innerHTML = daftarSesiHTML(); return; }
});
$('riwayat-detail').addEventListener('click', (e) => {
  const lapor = e.target.closest('[data-lapor-soal]');
  if (lapor) { const s = petaSoal().get(String(lapor.dataset.laporSoal)); if (s) bukaModalLaporanSoal(s, lapor.dataset.sumberSoal, Number(lapor.dataset.nomorSoal)); return; }
  const edit = e.target.closest('[data-edit-soal-review]');
  if (edit) { bukaEditorSoalReview(edit.dataset.editSoalReview); return; }
  if (e.target.closest('#rev-prev')) { geserReview(-1, $('rd-review-soal')); return; }
  if (e.target.closest('#rev-next')) { geserReview(1, $('rd-review-soal')); return; }
  const goto = e.target.closest('#nav-nomor [data-goto]');
  if (goto) {
    const tr = $('rd-review-soal').querySelector('#track-review');
    if (tr) tr.scrollTo({ left: Number(goto.dataset.goto) * tr.clientWidth, behavior: 'smooth' });
    return;
  }
  const t = e.target.closest('[data-rd]');
  if (!t) return;
  if (t.dataset.rd === 'kembali') { tampil('statistik'); window.scrollTo(0, posisiStat); }
});
$('riwayat-detail').addEventListener('change', (e) => {
  if (e.target.name !== 'filter-review-history') return;
  rdState.filter = e.target.value; renderDetailSesi();
});

// ---------- Riwayat pengerjaan per topik ----------
const BATAS_RIWAYAT = 15;
let batasRiwayat = {};
function riwayatTopikHTML(topik, batas) {
  const peta = new Map([...SOAL, ...(modeAdmin ? [] : BankSoal.ambil())].map((s) => [String(s.id), s]));
  const semua = Riwayat.ambil().filter((r) => r.topik === topik).reverse(); // terbaru dulu
  if (!semua.length) {
    return '<p class="muted">Riwayat topik ini belum tercatat. Riwayat mulai dicatat sejak fitur ini aktif, jadi kerjakan soal lagi untuk mengisinya.</p>';
  }
  const kosongJ = (j) => j === null || j === undefined || (Array.isArray(j) && !j.length);
  const poin = semua.reduce((sum, r) => sum + skorRiwayat(r), 0);
  const label = { benar: 'Benar', parsial: 'Kurang lengkap', salah: 'Salah', kosong: 'Kosong' };
  const items = semua.slice(0, batas).map((r) => {
    const st = kosongJ(r.j) ? 'kosong' : skorRiwayat(r) === 1 ? 'benar' : skorRiwayat(r) > 0 ? 'parsial' : 'salah';
    const tglPendek = new Date(r.t).toLocaleDateString('id-ID', { day: 'numeric', month: 'short' });
    const tglPenuh = new Date(r.t).toLocaleString('id-ID', { day: 'numeric', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit' });
    const s = peta.get(r.id);
    if (!s) {
      return `<div class="kartu-soal" style="padding:10px 12px;display:flex;gap:8px;align-items:center">
        <span class="badge ${st}">${label[st]}</span><span class="muted">${tglPendek} &middot; soal ini sudah dihapus dari bank</span></div>`;
    }
    const opsi = opsiReviewHTML(s, kosongJ(r.j) ? null : r.j);
    const jawabanmu = teksJawabanmu(s, r.j);
    return `<details class="kartu-soal">
      <summary><span class="badge ${st}">${label[st]}</span>
        <span class="pratinjau-soal">${esc(previewTeks(s.soal))}</span>
        <span class="muted" style="flex-shrink:0;font-size:.8rem">${tglPendek}</span></summary>
      <div class="isi-kartu">
        <p class="muted" style="margin-top:8px">${tglPenuh} &middot; Jawaban Anda: <strong>${jawabanmu}</strong> &middot; Kunci: <strong>${kunciHuruf(s)}</strong></p>
        <div class="teks-soal">${konten(s.soal, s.gambarSoal, 'Gambar soal', s.grafik, s.visual, s.visualBlocks)}</div>
        <div class="opsi-list">${opsi}</div>
        <div class="feedback"><strong>Pembahasan</strong><div>${konten(s.pembahasan, s.gambarPembahasan, 'Gambar pembahasan')}</div></div>
      </div>
    </details>`;
  }).join('');
  const lagi = semua.length > batas
    ? `<div class="aksi-kecil"><button class="btn btn-secondary btn-kecil" data-lagi="${esc(topik)}">Tampilkan lebih banyak (${semua.length - batas} lagi)</button></div>` : '';
  return `<p class="muted">${semua.length} pengerjaan &middot; ${angkaSkor(poin)} poin &middot; terbaru di atas</p>${items}${lagi}`;
}
function isiRiwayat(d) {
  const topik = d.dataset.topik;
  const isi = d.querySelector('.isi-riwayat');
  isi.innerHTML = riwayatTopikHTML(topik, batasRiwayat[topik] || BATAS_RIWAYAT);
  isi.dataset.terisi = '1';
  rumus(isi);
}
// Riwayat diisi saat topik dibuka (bukan semuanya sekaligus, supaya halaman tetap ringan)
$('isi-statistik').addEventListener('toggle', (e) => {
  const d = e.target;
  if (!d.matches || !d.matches('details.riwayat-topik') || !d.open) return;
  if (!d.querySelector('.isi-riwayat').dataset.terisi) isiRiwayat(d);
}, true);
$('isi-statistik').addEventListener('click', (e) => {
  const b = e.target.closest('button[data-lagi]');
  if (!b) return;
  const topik = b.dataset.lagi;
  batasRiwayat[topik] = (batasRiwayat[topik] || BATAS_RIWAYAT) + BATAS_RIWAYAT;
  isiRiwayat(b.closest('details.riwayat-topik'));
});

// ---------- Ikon (SVG) ----------
function ikon(isi) {
  return `<svg class="ikon" viewBox="0 0 18 18" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${isi}</svg>`;
}
const IKON = {
  kiri: ikon('<path d="M2 4h14M2 8h9M2 12h14M2 16h9"/>'),
  tengah: ikon('<path d="M2 4h14M4.5 8h9M2 12h14M4.5 16h9"/>'),
  kanan: ikon('<path d="M2 4h14M7 8h9M2 12h14M7 16h9"/>'),
  gambar: ikon('<rect x="2" y="3" width="14" height="12" rx="2"/><circle cx="6.5" cy="7" r="1.5"/><path d="M2.5 13.5l4-4 3 3 2-2 4.5 4.5"/>'),
  wrapKiri: ikon('<rect x="2" y="4" width="6" height="6" rx="1"/><path d="M10 4h6M10 7h6M10 10h6M2 13h14"/>'),
  wrapKanan: ikon('<rect x="10" y="4" width="6" height="6" rx="1"/><path d="M2 4h6M2 7h6M2 10h6M2 13h14"/>'),
  tengahGambar: ikon('<path d="M2 3h14M2 15h14"/><rect x="5.5" y="6" width="7" height="6" rx="1"/>'),
  sebaris: ikon('<path d="M2 7h14M2 11h14"/><rect x="6.5" y="6" width="5" height="6" rx="1" fill="currentColor"/>'),
  tabel: ikon('<rect x="2" y="3" width="14" height="12" rx="1.5"/><path d="M2 7.5h14M2 11h14M7 3v12M12 3v12"/>'),
  rumus: ikon('<text x="1.5" y="13" font-size="11" font-style="italic" fill="currentColor" stroke="none">fx</text>'),
  hapus: ikon('<path d="M3 5h12M7 5V3h4v2M5 5l1 11h6l1-11"/>'),
  daftarTitik: ikon('<circle cx="3" cy="5" r="1.2" fill="currentColor"/><circle cx="3" cy="9" r="1.2" fill="currentColor"/><circle cx="3" cy="13" r="1.2" fill="currentColor"/><path d="M7 5h9M7 9h9M7 13h9"/>'),
  daftarStrip: ikon('<path d="M1.5 5h3M1.5 9h3M1.5 13h3M7 5h9M7 9h9M7 13h9"/>'),
  daftarAngka: ikon('<text x="0.5" y="6.5" font-size="5.5" fill="currentColor" stroke="none">1.</text><text x="0.5" y="10.5" font-size="5.5" fill="currentColor" stroke="none">2.</text><text x="0.5" y="14.5" font-size="5.5" fill="currentColor" stroke="none">3.</text><path d="M8 5h8M8 9h8M8 13h8"/>'),
  daftarHuruf: ikon('<text x="0.5" y="6.5" font-size="5.5" fill="currentColor" stroke="none">a.</text><text x="0.5" y="10.5" font-size="5.5" fill="currentColor" stroke="none">b.</text><text x="0.5" y="14.5" font-size="5.5" fill="currentColor" stroke="none">c.</text><path d="M8 5h8M8 9h8M8 13h8"/>')
};
// Ikon ukuran: kotak dengan bagian terisi sesuai persentase
function ikonUkuran(p) {
  const w = 14 * p / 100;
  return ikon(`<rect x="2" y="4" width="14" height="10" rx="1.5"/><rect x="2" y="4" width="${w}" height="10" rx="1.5" fill="currentColor" stroke="none"/>`);
}

// ---------- Editor ala Word ----------
const TOMBOL_EDITOR = [
  { cmd: 'undo', label: '&#8630;', judul: 'Urungkan (Ctrl+Z)' },
  { cmd: 'redo', label: '&#8631;', judul: 'Ulangi (Ctrl+Y)' },
  { sep: true },
  { cmd: 'bold', label: '<b>B</b>', judul: 'Tebal (Ctrl+B)' },
  { cmd: 'italic', label: '<i>I</i>', judul: 'Miring (Ctrl+I)' },
  { cmd: 'underline', label: '<u>U</u>', judul: 'Garis bawah (Ctrl+U)' },
  { cmd: 'strikeThrough', label: '<s>S</s>', judul: 'Coret' },
  { sep: true },
  { cmd: 'subscript', label: 'x<sub>2</sub>', judul: 'Subskrip' },
  { cmd: 'superscript', label: 'x<sup>2</sup>', judul: 'Superskrip' },
  { sep: true },
  { list: 'disc', ikon: IKON.daftarTitik, judul: 'Daftar dengan titik' },
  { list: 'dash', ikon: IKON.daftarStrip, judul: 'Daftar dengan strip (-)' },
  { list: 'decimal', ikon: IKON.daftarAngka, judul: 'Daftar dengan angka (1, 2, 3)' },
  { list: 'lower-alpha', ikon: IKON.daftarHuruf, judul: 'Daftar dengan huruf (a, b, c)' },
  { sep: true },
  { cmd: 'justifyLeft', ikon: IKON.kiri, judul: 'Rata kiri' },
  { cmd: 'justifyCenter', ikon: IKON.tengah, judul: 'Rata tengah' },
  { cmd: 'justifyRight', ikon: IKON.kanan, judul: 'Rata kanan' },
  { sep: true },
  { cmd: 'formatBlock', val: 'H3', label: 'Judul', judul: 'Judul' },
  { cmd: 'fontSize', val: '2', label: 'A-', judul: 'Teks kecil' },
  { cmd: 'fontSize', val: '3', label: 'A', judul: 'Teks normal' },
  { cmd: 'fontSize', val: '5', label: 'A+', judul: 'Teks besar' },
  { cmd: 'removeFormat', label: 'Hapus format', judul: 'Hapus semua format' },
  { sep: true },
  { aksi: 'rumus', ikon: IKON.rumus, judul: 'Jadikan rumus (diapit tanda $)' },
  { sep: true },
  { aksi: 'tabel', ikon: IKON.tabel, judul: 'Sisipkan tabel' },
  { aksi: 'gambar', ikon: IKON.gambar, judul: 'Sisipkan gambar di posisi kursor' }
];
// Toolbar ringkas untuk pilihan jawaban: format dasar dan gambar saja
const TOMBOL_OPSI = TOMBOL_EDITOR.filter((t) =>
  ['bold', 'italic', 'underline', 'subscript', 'superscript'].includes(t.cmd) || t.aksi === 'gambar' || t.aksi === 'rumus');
const LIST_STYLE = { disc: 'disc', dash: '"– "', decimal: 'decimal', 'lower-alpha': 'lower-alpha' };

// Peta id wadah editor untuk setiap bagian soal
const EDITOR_IDS = {
  soal: 'ed-soal', pembahasan: 'ed-pembahasan'
};
let jumlahOpsiForm = 0;
function buatBarisOpsiForm(index, isi) {
  const list = $('ed-opsi-list');
  const id = 'ed-opsi' + index;
  const key = 'opsi' + index;
  const row = document.createElement('div');
  row.className = 'baris-opsi-ed';
  row.dataset.opsiIndex = String(index);
  row.innerHTML = '<span class="huruf">' + labelOpsi(index) + '</span><div class="editor-wrap" id="' + id + '"></div>';
  list.appendChild(row);
  EDITOR_IDS[key] = id;
  buatEditor(id, 'Tulis pilihan ' + labelOpsi(index) + ' (teks atau gambar)...', true);
  getArea(key).innerHTML = isi || '';
}
function renderKunciKompleksForm(terpilih) {
  const wrap = $('kunci-kompleks');
  if (!wrap) return;
  const aktif = Array.isArray(terpilih) ? terpilih : [];
  wrap.innerHTML = Array.from({ length: jumlahOpsiForm }, (_, i) =>
    '<label class="chip"><input type="checkbox" name="f-jawaban-ganda" value="' + i + '"' +
    (aktif.includes(i) ? ' checked' : '') + '><span>' + labelOpsi(i) + '</span></label>'
  ).join('');
}
function setJumlahOpsiForm(jumlah, isi, terpilih) {
  const target = Math.max(2, Math.floor(Number(jumlah) || 5));
  const nilaiLama = Array.isArray(isi) ? isi : [];
  const list = $('ed-opsi-list');
  if (!list) return;
  while (jumlahOpsiForm < target) {
    const i = jumlahOpsiForm;
    buatBarisOpsiForm(i, nilaiLama[i] || '');
    jumlahOpsiForm++;
  }
  while (jumlahOpsiForm > target) {
    const i = jumlahOpsiForm - 1;
    const row = list.querySelector('[data-opsi-index="' + i + '"]');
    if (row) row.remove();
    delete EDITOR_IDS['opsi' + i];
    jumlahOpsiForm--;
  }
  for (let i = 0; i < Math.min(target, nilaiLama.length); i++) {
    const area = $('ed-opsi' + i);
    if (area) area.querySelector('.editor-area').innerHTML = nilaiLama[i] || '';
  }
  renderKunciKompleksForm(terpilih || []);
  const actions = $('ed-opsi-actions');
  if (actions) {
    actions.hidden = nilai('f-tipe') !== 'kompleks';
    const remove = actions.querySelector('[data-ed-opsi-action="remove"]');
    if (remove) remove.disabled = target <= 2;
  }
}
function bacaOpsiFormSaatIni() {
  return Array.from({ length: jumlahOpsiForm }, (_, i) => {
    const node = $('ed-opsi' + i);
    const area = node && node.querySelector('.editor-area');
    return area ? area.innerHTML : '';
  });
}
function bacaKunciKompleksFormSaatIni() {
  return Array.from(document.querySelectorAll('input[name="f-jawaban-ganda"]:checked'))
    .map((el) => Number(el.value));
}
function getArea(key) { return $(EDITOR_IDS[key]).querySelector('.editor-area'); }
function semuaArea() { return Object.keys(EDITOR_IDS).map(getArea); }

function barGambarHTML() {
  const tombolPos = [
    ['kiri', IKON.wrapKiri, 'Kiri, teks melingkar'],
    ['tengah', IKON.tengahGambar, 'Tengah'],
    ['kanan', IKON.wrapKanan, 'Kanan, teks melingkar'],
    ['sebaris', IKON.sebaris, 'Sebaris dengan teks']
  ].map(([p, ic, j]) => `<button type="button" class="ikon-btn" data-pos="${p}" title="${j}" aria-label="${j}">${ic}</button>`).join('');
  const tombolUkuran = [25, 50, 75, 100].map((p) =>
    `<button type="button" class="ikon-btn" data-lebar="${p}" title="Lebar ${p}%" aria-label="Lebar ${p}%">${ikonUkuran(p)}</button>`).join('');
  return `<div class="bar-gambar" hidden>${tombolPos}<span class="sep"></span>${tombolUkuran}<span class="sep"></span>
    <button type="button" class="ikon-btn bahaya" data-aksi="hapus-gambar" title="Hapus gambar" aria-label="Hapus gambar">${IKON.hapus}</button></div>`;
}

// kecil = true untuk pilihan jawaban (toolbar ringkas, area lebih pendek)
const BAR_TABEL = `<div class="bar-tabel" hidden><span class="judul-bar">Tabel:</span>
  <button type="button" data-t="baris+">+ Baris</button><button type="button" data-t="kolom+">+ Kolom</button>
  <button type="button" data-t="baris-">− Baris</button><button type="button" data-t="kolom-">− Kolom</button>
  <button type="button" class="bahaya" data-t="hapus">Hapus tabel</button></div>`;
function sel2cell(area) {
  const s = window.getSelection();
  if (!s.rangeCount) return null;
  let n = s.anchorNode;
  if (n && n.nodeType === 3) n = n.parentNode;
  const c = n && n.closest ? n.closest('td,th') : null;
  return c && area.contains(c) ? c : null;
}
function isiSel(c) { c.innerHTML = '<br>'; }
function fokusSel(c) {
  const rg = document.createRange(); rg.selectNodeContents(c); rg.collapse(true);
  const s = window.getSelection(); s.removeAllRanges(); s.addRange(rg);
}
function aksiTabel(area, aksi) {
  const c = sel2cell(area);
  if (!c) return;
  const tr = c.parentNode, tbl = c.closest('table'), idx = c.cellIndex;
  if (aksi === 'hapus') { tbl.remove(); return; }
  if (aksi === 'baris+') {
    const baru = document.createElement('tr');
    for (let i = 0; i < tr.cells.length; i++) { const d = document.createElement('td'); isiSel(d); baru.appendChild(d); }
    if (tr.parentNode.tagName === 'THEAD') {
      let tb = tbl.tBodies[0];
      if (!tb) { tb = document.createElement('tbody'); tbl.appendChild(tb); }
      tb.insertBefore(baru, tb.firstChild);
    } else tr.after(baru);
    fokusSel(baru.cells[Math.min(idx, baru.cells.length - 1)]);
  } else if (aksi === 'baris-') {
    const tujuan = tr.nextElementSibling || tr.previousElementSibling;
    tr.remove();
    if (!tbl.rows.length) tbl.remove(); else if (tujuan) fokusSel(tujuan.cells[Math.min(idx, tujuan.cells.length - 1)]);
  } else if (aksi === 'kolom+') {
    [...tbl.rows].forEach((row) => {
      const d = document.createElement(row.cells[idx] && row.cells[idx].tagName === 'TH' ? 'th' : 'td');
      isiSel(d);
      row.cells[idx] ? row.cells[idx].after(d) : row.appendChild(d);
    });
    fokusSel(tr.cells[idx + 1]);
  } else if (aksi === 'kolom-') {
    if (tr.cells.length <= 1) { tbl.remove(); return; }
    [...tbl.rows].forEach((row) => row.cells[idx] && row.cells[idx].remove());
    fokusSel(tr.cells[Math.min(idx, tr.cells.length - 1)]);
  }
}
function sisipTabel(area, baris, kolom) {
  const sel = (tag) => `<${tag}><br></${tag}>`;
  const kepala = '<thead><tr>' + sel('th').repeat(kolom) + '</tr></thead>';
  const badan = '<tbody>' + ('<tr>' + sel('td').repeat(kolom) + '</tr>').repeat(Math.max(baris - 1, 1)) + '</tbody>';
  area.focus();
  document.execCommand('insertHTML', false, `<table data-baru="1">${kepala}${badan}</table><p><br></p>`);
  const tb = area.querySelector('table[data-baru]');
  if (tb) { tb.removeAttribute('data-baru'); fokusSel(tb.rows[0].cells[0]); }
}
function pemilihTabel(wadah, area, tombol) {
  const lama = wadah.querySelector('.pemilih-tabel');
  if (lama) { lama.remove(); return; }
  const R = 6, K = 8;
  const el = document.createElement('div');
  el.className = 'pemilih-tabel';
  el.innerHTML = '<div class="kisi">' + Array.from({ length: R * K }, (_, i) => `<i data-r="${Math.floor(i / K) + 1}" data-k="${(i % K) + 1}"></i>`).join('') + '</div><div class="info">Pilih ukuran tabel</div>';
  el.style.top = (tombol.offsetTop + tombol.offsetHeight + 6) + 'px';
  el.style.left = '8px';
  el.addEventListener('mousedown', (e) => e.preventDefault());
  const sorot = (r, k) => {
    el.querySelectorAll('i').forEach((c) => c.classList.toggle('on', +c.dataset.r <= r && +c.dataset.k <= k));
    el.querySelector('.info').textContent = r ? `${r} baris × ${k} kolom` : 'Pilih ukuran tabel';
  };
  el.addEventListener('mouseover', (e) => { const c = e.target.closest('i'); if (c) sorot(+c.dataset.r, +c.dataset.k); });
  el.addEventListener('click', (e) => {
    const c = e.target.closest('i');
    if (!c) return;
    el.remove();
    sisipTabel(area, +c.dataset.r, +c.dataset.k);
    area.dispatchEvent(new Event('input', { bubbles: true }));
  });
  wadah.appendChild(el);
  const tutup = (e) => { if (!el.contains(e.target) && !tombol.contains(e.target)) { el.remove(); document.removeEventListener('mousedown', tutup); } };
  setTimeout(() => document.addEventListener('mousedown', tutup), 0);
}
function buatEditor(id, placeholder, kecil) {
  const wadah = $(id);
  wadah.classList.add('editor');
  const daftarTombol = kecil ? TOMBOL_OPSI : TOMBOL_EDITOR;
  wadah.innerHTML = `<div class="editor-toolbar">${daftarTombol.map((t) => {
    if (t.sep) return '<span class="sep"></span>';
    const isi = t.ikon || t.label;
    const data = t.list ? `data-list="${t.list}"` : `data-cmd="${t.cmd || ''}" data-val="${t.val || ''}" data-aksi="${t.aksi || ''}"`;
    return `<button type="button" ${data} title="${t.judul}" aria-label="${t.judul}">${isi}</button>`;
  }).join('')}</div>${kecil ? '' : BAR_TABEL}<div class="editor-area${kecil ? ' kecil' : ''}" contenteditable="true" data-placeholder="${placeholder}"></div>${barGambarHTML()}`;

  const area = wadah.querySelector('.editor-area');
  const toolbar = wadah.querySelector('.editor-toolbar');
  const bar = wadah.querySelector('.bar-gambar');
  const barT = wadah.querySelector('.bar-tabel');
  if (barT) {
    const segarkanBarT = () => { barT.hidden = !(document.activeElement === area && sel2cell(area)); };
    ['keyup', 'click', 'focus', 'input'].forEach((ev) => area.addEventListener(ev, segarkanBarT));
    document.addEventListener('selectionchange', () => { if (document.activeElement === area) segarkanBarT(); });
    barT.addEventListener('mousedown', (e) => e.preventDefault());
    barT.addEventListener('click', (e) => {
      const b = e.target.closest('button[data-t]');
      if (!b) return;
      area.focus();
      aksiTabel(area, b.dataset.t);
      segarkanBarT();
      area.dispatchEvent(new Event('input', { bubbles: true }));
    });
    area.addEventListener('keydown', (e) => {
      if (e.key !== 'Tab') return;
      const c = sel2cell(area);
      if (!c) return;
      e.preventDefault();
      const semua = [...c.closest('table').querySelectorAll('th,td')];
      const i = semua.indexOf(c) + (e.shiftKey ? -1 : 1);
      if (i >= semua.length) { aksiTabel(area, 'baris+'); return; }
      if (i >= 0) fokusSel(semua[i]);
    });
  }
  // Agar klik tombol tidak mencuri fokus/posisi kursor dari editor
  toolbar.addEventListener('mousedown', (e) => { if (e.target.closest('button')) e.preventDefault(); });
  toolbar.addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    editorAktif = area;
    if (b.dataset.aksi === 'rumus') {
      area.focus();
      sisipRumus();
      area.dispatchEvent(new Event('input', { bubbles: true }));
      return;
    }
    if (b.dataset.aksi === 'gambar') { $('file-gambar').click(); return; }
    if (b.dataset.aksi === 'tabel') return pemilihTabel(wadah, area, b);
    area.focus();
    if (b.dataset.list) {
      terapkanDaftar(b.dataset.list, area);
      area.dispatchEvent(new Event('input', { bubbles: true }));
      return;
    }
    document.execCommand(b.dataset.cmd, false, b.dataset.val || null);
    area.dispatchEvent(new Event('input', { bubbles: true }));
  });
  // Klik gambar di dalam editor untuk memilih dan mengatur posisinya
  area.addEventListener('click', (e) => {
    if (e.target.tagName === 'IMG') pilihGambar(e.target, bar);
    else pilihGambar(null);
  });
  area.addEventListener('focus', () => { editorAktif = area; });
  // Tombol pengatur gambar
  bar.addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (!b || !gambarTerpilih) return;
    if (b.dataset.aksi === 'hapus-gambar') {
      gambarTerpilih.remove();
      pilihGambar(null);
    } else if (b.dataset.lebar) {
      gambarTerpilih.style.width = b.dataset.lebar + '%';
    } else if (b.dataset.pos) {
      aturPosisi(gambarTerpilih, b.dataset.pos);
    }
    perbaruiTandaBar(bar);
  });
}

// Membuat daftar dengan jenis penanda tertentu (titik, strip, angka, huruf)
function terapkanDaftar(jenis, area) {
  const ordered = ['decimal', 'lower-alpha'].includes(jenis);
  document.execCommand(ordered ? 'insertOrderedList' : 'insertUnorderedList', false, null);
  const sel = window.getSelection();
  if (!sel.rangeCount) return;
  const n = sel.anchorNode;
  const el = (n.nodeType === 1 ? n : n.parentNode).closest('ol,ul');
  if (el && area.contains(el)) el.style.listStyleType = LIST_STYLE[jenis];
}

// Tandai tombol posisi & ukuran yang sedang dipakai gambar
function perbaruiTandaBar(bar) {
  if (!gambarTerpilih) return;
  const pos = gambarTerpilih.dataset.pos || '';
  bar.querySelectorAll('[data-pos]').forEach((b) => b.classList.toggle('aktif', b.dataset.pos === pos));
  bar.querySelectorAll('[data-lebar]').forEach((b) => b.classList.toggle('aktif', b.dataset.lebar === String(parseInt(gambarTerpilih.style.width) || 60)));
}

// Atur gaya gambar sesuai posisi yang dipilih, lebarnya tetap
function aturPosisi(img, pos) {
  const lebar = img.style.width || '60%';
  img.removeAttribute('style');
  img.style.width = lebar;
  img.dataset.pos = pos;
  const gaya = {
    tengah: { display: 'block', float: 'none', margin: '8px auto' },
    kiri: { display: 'block', float: 'left', margin: '4px 16px 8px 0' },
    kanan: { display: 'block', float: 'right', margin: '4px 0 8px 16px' },
    sebaris: { display: 'inline-block', float: 'none', margin: '0 4px', verticalAlign: 'middle' }
  }[pos];
  Object.entries(gaya).forEach(([k, v]) => (img.style[k] = v));
}
function pilihGambar(img, bar) {
  if (gambarTerpilih) gambarTerpilih.classList.remove('terpilih');
  if (barTerpilih) barTerpilih.hidden = true;
  gambarTerpilih = img;
  barTerpilih = img ? bar : null;
  if (img) {
    img.classList.add('terpilih');
    bar.hidden = false;
    perbaruiTandaBar(bar);
  }
}
// Sisipkan gambar di posisi kursor terakhir di editor
function sisipkanGambar(src) {
  const area = editorAktif || getArea('soal');
  area.focus();
  const img = document.createElement('img');
  img.src = src;
  img.alt = 'Gambar';
  img.style.width = '60%';
  aturPosisi(img, 'tengah');
  let r;
  if (rentangTersimpan && area.contains(rentangTersimpan.commonAncestorContainer)) {
    r = rentangTersimpan.cloneRange();
  } else {
    r = document.createRange();
    r.selectNodeContents(area);
    r.collapse(false);
  }
  r.deleteContents();
  r.insertNode(img);
  const setelah = document.createRange();
  setelah.setStartAfter(img);
  setelah.collapse(true);
  const sel = window.getSelection();
  sel.removeAllRanges();
  sel.addRange(setelah);
  rentangTersimpan = setelah.cloneRange();
}
// Simpan posisi kursor setiap kali berubah di dalam editor
document.addEventListener('selectionchange', () => {
  const sel = window.getSelection();
  if (!sel.rangeCount) return;
  const n = sel.anchorNode;
  const area = semuaArea().find((a) => a.contains(n));
  if (area) { rentangTersimpan = sel.getRangeAt(0).cloneRange(); editorAktif = area; }
});
// Klik di luar editor: lepas pilihan gambar
document.addEventListener('click', (e) => {
  if (!e.target.closest('.editor')) pilihGambar(null);
});

// Bungkus teks yang diblok dengan tanda $ (rumus), atau sisipkan $$ kosong jika tidak ada yang diblok
function sisipRumus() {
  const sel = window.getSelection();
  if (!sel.rangeCount) return;
  const teks = sel.toString();
  if (teks) {
    document.execCommand('insertText', false, '$' + teks + '$');
  } else {
    document.execCommand('insertText', false, '$$');
    sel.modify('move', 'backward', 'character');
  }
}
// Cek apakah masih ada perintah LaTeX (seperti \text atau \frac) yang tidak diapit tanda $
function adaRumusTanpaTanda(teks) {
  const bersih = teks
    .replace(/\$\$[\s\S]*?\$\$/g, '')
    .replace(/\$[^$]*\$/g, '')
    .replace(/\\\([\s\S]*?\\\)/g, '')
    .replace(/\\\[[\s\S]*?\\\]/g, '');
  return /\\[a-zA-Z]+/.test(bersih);
}
function kosongEditor(area) {
  return !area.textContent.trim() && !area.querySelector('img');
}

// ---------- Folder ----------
function namaFolder(id) {
  if (!id) return 'Belum dikelompokkan';
  const f = BankFolder.ambil().find((x) => x.id === id);
  return f ? f.nama : 'Belum dikelompokkan';
}
// Susun soal per grup: setiap folder (urut dibuat), lalu "Belum dikelompokkan"
// Hanya grup yang dipilih di filter yang diambil
let filterPetaAktif = false;
// Soal yang belum punya padanan di taksonomi (perlu dipetakan oleh admin)
function perluDipetakan(s) { return !topikTaxById(s.topikId) && !cariTopikTax(s.mataPelajaran, s.topik); }
function grupSoal() {
  const semua = BankSoal.ambil();
  const folders = BankFolder.ambil();
  let grup = [...folders.map((f) => ({ id: f.id, nama: f.nama })), { id: null, nama: 'Belum dikelompokkan' }];
  if (filterAktif === 'none') grup = grup.filter((g) => g.id === null);
  else if (filterAktif !== 'semua') grup = grup.filter((g) => g.id === filterAktif);
  return grup.map((g) => ({ ...g, items: semua.filter((s) => (s.folderId || null) === g.id && (!filterPetaAktif || perluDipetakan(s))) }));
}
function renderChipFolder() {
  const folders = BankFolder.ambil();
  const semua = BankSoal.ambil();
  if (filterAktif !== 'semua' && filterAktif !== 'none' && !folders.some((f) => f.id === filterAktif)) filterAktif = 'semua';
  const groups = [
    { id:'semua', nama:'Semua soal', count:semua.length, icon:'all' },
    { id:'none', nama:'Belum dikelompokkan', count:semua.filter((s) => !s.folderId).length, icon:'loose' },
    ...folders.map((f) => ({ id:f.id, nama:f.nama, count:semua.filter((s) => s.folderId === f.id).length, icon:'folder' }))
  ];
  $('chip-folder').innerHTML = groups.map((g) =>
    '<label class="bank-folder-link' + (g.id === filterAktif ? ' aktif' : '') + '">' +
      '<input type="radio" name="f-filter" value="' + esc(g.id) + '"' + (g.id === filterAktif ? ' checked' : '') + '>' +
      '<svg class="bank-folder-link-icon" viewBox="0 0 24 24" aria-hidden="true">' +
        (g.icon === 'all' ? '<path d="M4 5h16v14H4zM8 9h8M8 13h5"/>' : g.icon === 'loose' ? '<path d="M4 7a2 2 0 0 1 2-2h4l2 2h6a2 2 0 0 1 2 2v2M3 12h11m-4-4 4 4-4 4"/>' : '<path d="M3 7a2 2 0 0 1 2-2h5l2 2h6a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>') +
      '</svg><span class="bank-folder-link-copy"><span>' + esc(g.nama) + '</span><small>' + g.count + ' soal</small></span><b>' + g.count + '</b>' +
    '</label>'
  ).join('');
  $('aksi-folder').hidden = !folders.some((f) => f.id === filterAktif) || modeAdmin;
}
function renderOpsiFolder(terpilih) {
  $('f-folder').innerHTML = '<option value="">Belum dikelompokkan</option>' +
    BankFolder.ambil().map((f) => `<option value="${esc(f.id)}">${esc(f.nama)}</option>`).join('');
  $('f-folder').value = terpilih || '';
}
function pesanFolder(teks, err) {
  const p = $('pesan-folder');
  p.textContent = teks;
  p.className = 'pesan ' + (err ? 'err' : 'ok');
}
function tambahFolder() {
  const nama = $('folder-baru').value.trim();
  if (!nama) return pesanFolder('Nama folder belum diisi.', true);
  const list = BankFolder.ambil();
  list.push({ id: 'f' + Date.now(), nama });
  if (!BankFolder.simpan(list)) return pesanFolder('Penyimpanan browser penuh.', true);
  $('folder-baru').value = '';
  pesanFolder(`Folder "${nama}" dibuat.`, false);
  renderSemuaBank();
}
function ubahNamaFolder() {
  const list = BankFolder.ambil();
  const f = list.find((x) => x.id === filterAktif);
  if (!f) return;
  const baru = prompt('Nama baru untuk folder ini:', f.nama);
  if (baru === null) return;
  const t = baru.trim();
  if (!t) return pesanFolder('Nama folder tidak boleh kosong.', true);
  f.nama = t.slice(0, 40);
  BankFolder.simpan(list);
  pesanFolder('Nama folder diubah.', false);
  renderSemuaBank();
}
function hapusFolder() {
  if (!confirm('Hapus folder ini? Soal di dalamnya akan dipindah ke "Belum dikelompokkan".')) return;
  BankFolder.simpan(BankFolder.ambil().filter((f) => f.id !== filterAktif));
  BankSoal.simpan(BankSoal.ambil().map((s) => (s.folderId === filterAktif ? { ...s, folderId: null } : s)));
  filterAktif = 'semua';
  pesanFolder('Folder dihapus.', false);
  renderSemuaBank();
}
// Pindahkan satu soal ke folder lain
function pindahkanSoal(id, folderId) {
  const daftar = BankSoal.ambil();
  const s = daftar.find((x) => x.id === id);
  if (!s) return;
  s.folderId = folderId || null;
  BankSoal.simpan(daftar);
  renderSemuaBank();
}

// ---------- Bank soal ----------

async function muatLaporanAdmin() {
  if (!ADMIN) return;

  const wadah = $('daftar-laporan-admin');
  const ringkasan = $('ringkasan-laporan-admin');

  wadah.innerHTML = '<p class="muted">Memuat laporan...</p>';

  try {
    const laporan = await rest(
      'laporan_soal?select=id,user_id,question_id,question_title,question_source,category,description,status,admin_reply,created_at,replied_at&order=created_at.desc&limit=100'
    );

  const laporanAktif = laporan.filter(x => x.status !== 'selesai');
const jumlah = laporanAktif.length;
ringkasan.innerHTML = `
  <div class="card">
    <strong>${jumlah}</strong>
    <span>Total laporan</span>
  </div>
`;
    if (!jumlah) {
      wadah.innerHTML = '<p class="muted">Belum ada laporan soal.</p>';
      return;
    }

    const kategori = {
      soal_salah: 'Soal salah',
      opsi_tidak_sesuai: 'Opsi tidak sesuai',
      kunci_jawaban_salah: 'Kunci jawaban salah',
      pembahasan_salah: 'Pembahasan salah',
      gambar_bermasalah: 'Gambar bermasalah',
      lainnya: 'Lainnya'
    };

   const status = {
  baru: 'Baru',
  selesai: 'Selesai'
};
    wadah.innerHTML = laporanAktif.map(x => {
      const tanggal = new Date(x.created_at).toLocaleString('id-ID', {
        dateStyle: 'medium',
        timeStyle: 'short'
      });

     return `
  <article class="laporan-item">
    <div class="laporan-item-head">
      <strong>${esc(x.question_title || 'Soal tanpa judul')}</strong>
      <span class="laporan-status">
        ${esc(status[x.status] || x.status)}
      </span>
    </div>

    <p class="muted">
      ID laporan: ${esc(x.id)} · ID soal: ${esc(x.question_id)}
    </p>

    <p><strong>Sumber soal:</strong>
      ${x.question_source === 'bawaan' ? 'Soal bawaan' :
        x.question_source === 'personal' ? 'Soal personal pengguna' :
        'Belum tercatat (laporan lama)'}
    </p>

    <p><strong>Kategori:</strong>
      ${esc(kategori[x.category] || x.category)}
    </p>

    <p><strong>Keterangan pengguna:</strong></p>
    <p>${esc(x.description || 'Tidak ada keterangan tambahan.')}</p>

    <small class="muted">Dikirim: ${esc(tanggal)}</small>

    ${x.question_source === 'bawaan' ? `
      <div class="laporan-aksi-soal">
        <button type="button" class="btn btn-secondary btn-kecil" data-preview-laporan="${esc(x.question_id)}">Pratinjau soal</button>
        <button type="button" class="btn btn-primary btn-kecil" data-edit-laporan="${esc(x.question_id)}">Edit soal</button>
      </div>
    ` : '<p class="muted laporan-preview-info">Pratinjau otomatis tersedia untuk soal bawaan.</p>'}
  </article>
`;
    }).join('');
wadah.querySelectorAll('[data-preview-laporan]').forEach((btn) => {
  btn.addEventListener('click', () => bukaPratinjauSoalDariLaporan(btn.dataset.previewLaporan));
});
wadah.querySelectorAll('[data-edit-laporan]').forEach((btn) => {
  btn.addEventListener('click', () => {
    bukaEditorSoalDariLaporan(btn.dataset.editLaporan);
  });
});
  } catch (err) {
    console.error('Gagal memuat laporan:', err);
    wadah.innerHTML = `
      <p class="muted">
        Gagal memuat laporan. Periksa koneksi atau izin akses admin.
      </p>
      <button class="btn btn-secondary" id="btn-ulangi-muat-laporan">
        Coba lagi
      </button>
    `;

    $('btn-ulangi-muat-laporan')?.addEventListener('click', muatLaporanAdmin);
  }
}

function tampilkanPanelAdmin() {
  $('kartu-admin').hidden = !ADMIN;
  $('nav-laporan-admin').hidden = !ADMIN;
  if (!ADMIN) $('sw-admin').checked = false;
}

async function ujiNaroWorkersAdmin() {
  const tombol = $('btn-naro-test-workers');
  const status = $('naro-admin-status');
  const output = $('naro-admin-output');
  if (!ADMIN) {
    status.textContent = 'Akses ditolak. Pengujian hanya tersedia untuk admin.';
    status.className = 'pesan err';
    return;
  }
  tombol.disabled = true;
  output.hidden = true;
  output.textContent = '';
  status.textContent = 'Mengirim permintaan uji ke NARO…';
  status.className = 'pesan';
  try {
    const token = await tokenAktif();
    if (!token) throw new Error('Sesi Pytago tidak ditemukan. Masuk kembali sebagai admin.');
    const response = await fetch('/api/ai/tutor', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': 'Bearer ' + token
      },
      body: JSON.stringify({
        mode: 'explain',
        message: 'Ini adalah tes konektivitas. Balas persis dengan kalimat: NARO WORKERS AI BERHASIL.',
        context: { mataPelajaran: 'PK', topik: 'Uji koneksi', pertanyaan: '' }
      })
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(data.error || ('HTTP ' + response.status));
    if (typeof data.answer !== 'string' || !data.answer.trim()) {
      throw new Error('Endpoint merespons, tetapi isi jawaban kosong.');
    }
    output.textContent = data.answer.trim() + '\n\nModel: ' + (data.model || 'Workers AI') + ' · Mode: ' + (data.mode || 'explain');
    output.hidden = false;
    status.textContent = 'Tes berhasil: endpoint NARO dan inferensi Workers AI memberikan respons.';
    status.className = 'pesan ok';
  } catch (error) {
    status.textContent = 'Tes gagal: ' + (error && error.message ? error.message : 'Koneksi tidak berhasil.');
    status.className = 'pesan err';
  } finally {
    tombol.disabled = false;
  }
}
$('btn-naro-test-workers')?.addEventListener('click', ujiNaroWorkersAdmin);
function setNaroAdminStatus(message, isError = false) {
  const node = $('naro-admin-status');
  if (!node) return;
  node.textContent = message;
  node.className = 'pesan ' + (isError ? 'err' : 'ok');
}

function terapkanModeAdmin() {
  filterAktif = 'semua';
  resetForm();
  renderSemuaBank();
  buatDatalist();
}
async function keluarModeAdmin() {
  if (!modeAdmin) { tampilkanPanelAdmin(); return; }
  modeAdmin = false;
  $('sw-admin').checked = false;
  tampilkanPanelAdmin();
  terapkanModeAdmin();
  await DefaultSoal.antrean;
  await segarkanSoalBawaan(true);
}
async function bukaKonfirmasiMuatAdmin() {
  const dialog = $('modal-admin-muat');
  const input = $('admin-jumlah-soal');
  const info = $('admin-soal-tersedia');
  const tombolMuat = $('btn-konfirmasi-admin-muat');
  const status = $('admin-muat-status');
  dialog.showModal();
  input.disabled = true;
  tombolMuat.disabled = true;
  info.textContent = 'Memeriksa jumlah soal terbaru...';
  status.textContent = '';
  status.className = 'pesan';
  try {
    const total = await DefaultSoal.hitung();
    input.max = String(total);
    input.min = String(total > 0 ? 1 : 0);
    input.value = String(Math.min(total, 100));
    input.disabled = false;
    tombolMuat.disabled = false;
    info.textContent = total.toLocaleString('id-ID') + ' soal tersedia. Pilih jumlah soal terbaru yang ingin ditampilkan.';
    input.focus();
    input.select();
  } catch (err) {
    info.textContent = 'Jumlah soal tidak dapat diperiksa.';
    status.textContent = err.message;
    status.className = 'pesan err';
  }
}
$('sw-admin').addEventListener('change', async (e) => {
  if (e.target.checked) {
    e.target.checked = false;
    bukaKonfirmasiMuatAdmin();
  } else {
    await keluarModeAdmin();
    statusAdmin('', false);
  }
});
$('btn-batal-admin-muat').addEventListener('click', () => $('modal-admin-muat').close());
$('modal-admin-muat').addEventListener('click', (e) => {
  if (e.target === $('modal-admin-muat')) $('modal-admin-muat').close();
});
$('modal-admin-muat').addEventListener('close', () => $('sw-admin').focus());
$('btn-konfirmasi-admin-muat').addEventListener('click', async () => {
  const input = $('admin-jumlah-soal');
  const jumlah = Number(input.value);
  const total = Number(input.max);
  const status = $('admin-muat-status');
  const minimum = total > 0 ? 1 : 0;
  if (input.value.trim() === '' || !Number.isInteger(jumlah) || jumlah < minimum || jumlah > total) {
    status.textContent = 'Masukkan jumlah antara ' + minimum.toLocaleString('id-ID') + ' dan ' + total.toLocaleString('id-ID') + '.';
    status.className = 'pesan err';
    input.focus();
    return;
  }
  const tombol = $('btn-konfirmasi-admin-muat');
  tombol.disabled = true;
  input.disabled = true;
  status.textContent = 'Memuat ' + jumlah.toLocaleString('id-ID') + ' soal terbaru...';
  status.className = 'pesan';
  try {
    await DefaultSoal.muatTerbaru(jumlah);
    modeAdmin = true;
    $('sw-admin').checked = true;
    terapkanModeAdmin();
    $('modal-admin-muat').close();
    statusAdmin('Mode admin aktif. ' + SOAL.length.toLocaleString('id-ID') + ' soal terbaru ditampilkan; perubahan tetap tersimpan ke server.', false);
  } catch (err) {
    status.textContent = 'Gagal memuat soal: ' + err.message;
    status.className = 'pesan err';
    tombol.disabled = false;
    input.disabled = false;
  }
});
$('btn-muat-ulang-bawaan').addEventListener('click', async () => {
  try {
    await DefaultSoal.antrean;
    if (modeAdmin && DefaultSoal.muatTerbatas) await DefaultSoal.muatTerbaru(DefaultSoal.jumlahMuatTerbatas);
    else await DefaultSoal.muat();
    buatDatalist(); renderSemuaBank(); renderPilihSumber();
    statusAdmin('Soal bawaan dimuat ulang dari server.', false);
  } catch (err) { statusAdmin('Gagal memuat ulang: ' + err.message, true); }
});
function validasiSoal(daftar) {
  const hasil = [];
  const teksDari = (h) => { const d = document.createElement('div'); d.innerHTML = h || ''; return d; };
  const kosong = (h) => { const d = teksDari(h); return !d.textContent.trim() && !d.querySelector('img,table'); };
  const norm = (h) => { const d = teksDari(h); return d.querySelector('img') ? 'img:' + h : d.textContent.replace(/\s+/g, ' ').trim().toLowerCase(); };
  const idPernah = new Map(), soalPernah = new Map();
  daftar.forEach((s, n) => {
    const err = [], per = [];
    const id = String(s.id);
    if (idPernah.has(id)) err.push('ID kembar dengan soal no. ' + (idPernah.get(id) + 1)); else idPernah.set(id, n);
    if (!['PK', 'PM'].includes(s.mataPelajaran)) err.push('Mata pelajaran harus Pengetahuan Kuantitatif atau Penalaran Matematika (sekarang: ' + namaMapel(s.mataPelajaran) + ')');
    if (!['mudah', 'sedang', 'sulit'].includes(s.tingkatKesulitan)) err.push('Tingkat kesulitan tidak valid (' + s.tingkatKesulitan + ')');
    if (!String(s.topik || '').trim()) err.push('Topik kosong');
    if (kosong(s.soal)) err.push('Teks soal kosong');
    if (kosong(s.pembahasan)) err.push('Pembahasan kosong');
    if (s.grafik && window.NalarineGraph) {
      const errorGrafik = window.NalarineGraph.validate(s.grafik);
      if (errorGrafik) err.push('Konfigurasi grafik tidak valid: ' + errorGrafik);
    }
    const tipe = tipeSoal(s);
    if (tipe === 'isian') {
      if (!Number.isInteger(s.jawaban) || s.jawaban < 0) err.push('Kunci isian harus bilangan cacah (sekarang: ' + s.jawaban + ')');
      if (s.opsi && s.opsi.length) per.push('Soal isian tidak perlu pilihan');
    } else {
      const opsiAudit = Array.isArray(s.opsi) ? s.opsi.slice() : [];
      if (tipe === 'pg') {
        while (opsiAudit.length && kosong(opsiAudit[opsiAudit.length - 1])) opsiAudit.pop();
      }
      const minOpsi = tipe === 'kompleks' ? 2 : 3;
      const maxOpsi = tipe === 'kompleks' ? Infinity : 5;
      if (opsiAudit.length < minOpsi || opsiAudit.length > maxOpsi) {
        err.push(tipe === 'kompleks' ? 'PG kompleks harus memiliki minimal 2 pernyataan.' : 'Soal PG wajib memiliki pilihan A, B, dan C; D dan E opsional.');
      } else {
        const lihat = new Map();
        opsiAudit.forEach((o, k) => {
          if (kosong(o)) err.push('Pilihan ' + labelOpsi(k) + ' kosong');
          else {
            const kunci = norm(o);
            if (lihat.has(kunci)) err.push('Pilihan ' + labelOpsi(k) + ' sama dengan pilihan ' + labelOpsi(lihat.get(kunci)));
            else lihat.set(kunci, k);
            const teksOpsi = teksDari(o).textContent;
            if (adaRumusTanpaTanda(teksOpsi)) per.push('Pilihan ' + labelOpsi(k) + ' punya rumus tanpa tanda $');
            if ((teksOpsi.split('$').length - 1) % 2) per.push('Pilihan ' + labelOpsi(k) + ' punya jumlah tanda $ ganjil');
          }
        });
      }
      if (tipe === 'kompleks') {
        if (!Array.isArray(s.jawaban) || !s.jawaban.length) err.push('Kunci kompleks kosong');
        else if (s.jawaban.some((k) => !Number.isInteger(k) || k < 0 || k >= opsiAudit.length)) err.push('Kunci PG kompleks harus menunjuk pernyataan yang tersedia.');
        if (Array.isArray(s.jawaban) && new Set(s.jawaban).size !== s.jawaban.length) err.push('Kunci kompleks ada yang dobel');
      } else if (!Number.isInteger(s.jawaban) || s.jawaban < 0 || s.jawaban >= opsiAudit.length) {
        err.push('Kunci jawaban harus menunjuk opsi yang tersedia.');
      }
    }
    [['soal', s.soal], ['pembahasan', s.pembahasan]].forEach(([nm, h]) => {
      const tk = teksDari(h).textContent;
      if (adaRumusTanpaTanda(tk)) per.push('Teks ' + nm + ' punya rumus tanpa tanda $');
      if ((tk.match(/\$/g) || []).length % 2) per.push('Teks ' + nm + ' punya jumlah tanda $ ganjil');
    });
    // Soal grafik dapat memiliki redaksi sama tetapi data visual berbeda.
    // Karena itu, duplikasi dinilai dari teks + konfigurasi grafik, bukan teks saja.
    const kS = norm(s.soal) + (s.grafik ? '|grafik:' + JSON.stringify(s.grafik) : '');
    if (kS && soalPernah.has(kS)) per.push('Teks dan data soal sama dengan soal no. ' + (soalPernah.get(kS) + 1)); else if (kS) soalPernah.set(kS, n);
    if (err.length || per.length) hasil.push({ n, s, err, per });
  });
  return hasil;
}
function jalankanValidasi() {
  const daftar = SOAL;
  const hasil = validasiSoal(daftar);
  const kotak = $('hasil-validasi');
  const nErr = hasil.filter((h) => h.err.length).length;
  let html = hasil.length
    ? `<p class="vl-ringkas">${daftar.length} soal diperiksa: ${nErr} bermasalah, ${hasil.length - nErr} hanya peringatan.</p>`
    : `<p class="vl-ringkas" style="color:var(--benar)">${daftar.length} soal diperiksa: tidak ada masalah.</p>`;
  hasil.forEach(({ n, s, err, per }) => {
    const ringkas = esc((teksDari2(s.soal)).slice(0, 70));
    html += `<div class="vl-item${err.length ? '' : ' peringatan'}"><b>No. ${n + 1} (id ${esc(String(s.id))}, ${esc(String(s.mataPelajaran))} · ${esc(String(s.topik))})</b><span class="muted">${ringkas}</span><ul>`
      + err.map((e) => `<li>${esc(e)}</li>`).join('') + per.map((e) => `<li>${esc(e)} (peringatan)</li>`).join('') + '</ul>'
      + (modeAdmin ? `<button class="btn btn-secondary btn-kecil" data-edit="${esc(String(s.id))}">Edit soal ini</button>` : '') + '</div>';
  });
  if (hasil.length && !modeAdmin) html += '<p class="muted" style="margin-top:8px">Aktifkan "Kelola soal bawaan" di atas untuk membuka tombol Edit.</p>';
  kotak.innerHTML = html;
}
function teksDari2(h) { const d = document.createElement('div'); d.innerHTML = h || ''; return d.textContent.replace(/\s+/g, ' ').trim(); }
$('btn-validasi').addEventListener('click', jalankanValidasi);
$('hasil-validasi').addEventListener('click', (e) => {
  const b = e.target.closest('[data-edit]');
  if (b) mulaiEdit(b.dataset.edit);
});
function renderEditorStat() {
  const d = Penyimpanan.ambil();
  const baris = (grup, nama, v, tetap) => `<div class="es-baris" data-grup="${grup}">`
    + (tetap ? `<span>${esc(nama)}</span>` : `<input class="nm" value="${esc(nama)}" placeholder="Nama topik" aria-label="Nama topik">`)
    + `<input class="tt" type="number" min="0" step="1" value="${v.total || 0}" aria-label="Total">`
    + `<input class="bn" type="number" min="0" step="1" value="${v.benar || 0}" aria-label="Benar">`
    + (tetap ? '<span></span>' : '<button type="button" class="x" title="Hapus">✕</button>') + '</div>';
  const mapel = { PK: { total: 0, benar: 0 }, PM: { total: 0, benar: 0 }, ...d.mapel };
  $('editor-stat').innerHTML = '<div class="es-baris kepala"><span></span><span>Total</span><span>Benar</span><span></span></div>'
    + baris('all', 'Keseluruhan', d, true)
    + '<div class="es-judul">Per mata pelajaran</div>'
    + Object.entries(mapel).map(([k, v]) => baris('mapel', namaMapel(k), v, true)).join('')
    + '<div class="es-judul">Per topik</div><div id="stat-topik">'
    + Object.entries(d.topik || {}).map(([k, v]) => baris('topik', k, v, false)).join('') + '</div>';
}
function bacaEditorStat() {
  const hasil = { total: 0, benar: 0, mapel: {}, topik: {} };
  const ambil = (el) => ({ total: Number(el.querySelector('.tt').value), benar: Number(el.querySelector('.bn').value) });
  for (const el of document.querySelectorAll('#editor-stat .es-baris[data-grup]')) {
    const v = ambil(el);
    if (![v.total, v.benar].every((x) => Number.isInteger(x) && x >= 0)) return { error: 'Semua angka harus bilangan bulat 0 atau lebih.' };
    if (v.benar > v.total) return { error: 'Jumlah benar tidak boleh melebihi total.' };
    const g = el.dataset.grup;
    if (g === 'all') { hasil.total = v.total; hasil.benar = v.benar; continue; }
    const nama = g === 'mapel' ? el.querySelector('span').textContent : el.querySelector('.nm').value.trim();
    if (!nama) { if (v.total || v.benar) return { error: 'Ada topik yang belum diberi nama.' }; continue; }
    if (g === 'topik' && hasil.topik[nama]) return { error: 'Nama topik kembar: ' + nama };
    hasil[g][nama] = v;
  }
  return hasil;
}
function pesanStat(teks, err) { const p = $('pesan-stat'); p.textContent = teks; p.className = 'pesan ' + (err ? 'err' : 'ok'); }
$('alat-stat').addEventListener('toggle', () => { if ($('alat-stat').open) renderEditorStat(); });
$('btn-tambah-topik').addEventListener('click', () => {
  if (!$('stat-topik')) renderEditorStat();
  $('stat-topik').insertAdjacentHTML('beforeend', '<div class="es-baris" data-grup="topik"><input class="nm" placeholder="Nama topik" aria-label="Nama topik"><input class="tt" type="number" min="0" step="1" value="0" aria-label="Total"><input class="bn" type="number" min="0" step="1" value="0" aria-label="Benar"><button type="button" class="x" title="Hapus">✕</button></div>');
  $('stat-topik').lastElementChild.querySelector('.nm').focus();
});
$('editor-stat').addEventListener('click', (e) => { const x = e.target.closest('.x'); if (x) x.closest('.es-baris').remove(); });
$('btn-simpan-stat').addEventListener('click', async () => {
  const h = bacaEditorStat();
  if (h.error) return pesanStat(h.error, true);
  Penyimpanan.simpan(h);
  renderEditorStat(); renderBeranda();
  pesanStat('Statistik disimpan.', false);
  try { await sinkron(); pesanStat('Statistik disimpan dan disinkronkan ke akun.', false); }
  catch (err) { pesanStat('Tersimpan di perangkat ini, tapi gagal sinkron ke akun: ' + err.message, true); }
});
$('btn-nol-stat').addEventListener('click', async () => {
  if (!confirm('Kosongkan semua statistik akunmu?')) return;
  Penyimpanan.simpan(Penyimpanan.kosong());
  renderEditorStat(); renderBeranda();
  try { await sinkron(); pesanStat('Statistik dikosongkan.', false); } catch (err) { pesanStat('Dikosongkan di perangkat ini, gagal sinkron: ' + err.message, true); }
});
function pesanForm(teks, err) {
  const p = $('pesan-form');
  p.textContent = teks;
  p.className = 'pesan ' + (err ? 'err' : 'ok');
}
function pesanBank(teks, err) {
  const p = $('pesan-bank');
  p.textContent = teks;
  p.className = 'pesan ' + (err ? 'err' : 'ok');
}
function buatDatalist() {
  if (!$('daftar-topik')) return;
  const topik = [...new Set([...SOAL, ...BankSoal.ambil()].map((s) => s.topik))];
  $('daftar-topik').innerHTML = topik.map((t) => `<option value="${esc(t)}">`).join('');
}
// Baca isi form; kembalikan objek soal atau pesan error
// Tampilkan bagian form sesuai tipe soal
function ubahTipeForm() {
  const tipe = nilai('f-tipe');
  const opsiSaatIni = bacaOpsiFormSaatIni();
  const kunciSaatIni = bacaKunciKompleksFormSaatIni();
  $('blok-opsi').hidden = tipe === 'isian';
  $('kunci-pg').hidden = tipe !== 'pg';
  $('kunci-kompleks').hidden = tipe !== 'kompleks';
  $('kunci-isian').hidden = tipe !== 'isian';
  setJumlahOpsiForm(tipe === 'kompleks' ? Math.max(2, jumlahOpsiForm) : 5, opsiSaatIni, kunciSaatIni);
  $('label-kunci').textContent = tipe === 'kompleks' ? 'Kunci jawaban (centang semua yang benar)'
    : tipe === 'isian' ? 'Kunci jawaban (bilangan cacah)' : 'Kunci jawaban';
}
$('pilih-tipe').addEventListener('change', ubahTipeForm);
$('ed-opsi-actions').addEventListener('click', (e) => {
  const button = e.target.closest('[data-ed-opsi-action]');
  if (!button || nilai('f-tipe') !== 'kompleks') return;
  const action = button.getAttribute('data-ed-opsi-action');
  const keys = bacaKunciKompleksFormSaatIni();
  if (action === 'add') {
    buatBarisOpsiForm(jumlahOpsiForm, '');
    jumlahOpsiForm++;
    renderKunciKompleksForm(keys);
  } else if (action === 'remove' && jumlahOpsiForm > 2) {
    const index = jumlahOpsiForm - 1;
    const row = $('ed-opsi-list').querySelector('[data-opsi-index="' + index + '"]');
    if (row) row.remove();
    delete EDITOR_IDS['opsi' + index];
    jumlahOpsiForm--;
    renderKunciKompleksForm(keys.filter((k) => k < jumlahOpsiForm));
  }
  const remove = $('ed-opsi-actions').querySelector('[data-ed-opsi-action="remove"]');
  if (remove) remove.disabled = jumlahOpsiForm <= 2;
});
document.querySelectorAll('input[name="f-mapel"]').forEach((i) => i.addEventListener('change', () => { renderCascade({}); toggleMetaPM(); }));
$('f-rumpun').addEventListener('change', () => { renderTopikForm($('f-rumpun').value, ''); renderSubForm(''); });
$('f-topiktax').addEventListener('change', () => renderSubForm(''));
$('f-sub').addEventListener('change', () => tampilCakupan(topikTaxById($('f-topiktax').value)));
$('f-isian').addEventListener('input', (e) => { e.target.value = e.target.value.replace(/\D/g, ''); });
function bacaForm() {
  const tipe = nilai('f-tipe');
  const tpPilih = topikTaxById($('f-topiktax').value);
  if (!$('f-rumpun').value || !tpPilih) return { error: 'Pilih rumpun dan topik materi dulu.' };
  if (tpPilih.mapel !== namaMapelTaksonomi(nilai('f-mapel'))) return { error: 'Topik tidak sesuai dengan mata pelajaran yang dipilih.' };
  if (tpPilih.topik.sub.length && !$('f-sub').value) return { error: 'Pilih subtopik untuk topik ini.' };
  const topik = tpPilih.topik.nama;
  const meta = bacaMeta();
  if (meta.error) return { error: meta.error };
  if (kosongEditor(getArea('soal'))) return { error: 'Teks soal belum diisi.' };
  if (window.NalarineGraph) {
    const errorGrafik = window.NalarineGraph.validateEditor();
    if (errorGrafik) return { error: 'Grafik: ' + errorGrafik };
  }
  if (adaRumusTanpaTanda(getArea('soal').textContent)) return { error: 'Teks soal punya rumus tanpa tanda $. Blok rumusnya lalu klik ikon fx.' };
  const opsiTerisi = [];
  if (tipe !== 'isian') {
    const jumlahOpsiAktif = tipe === 'kompleks' ? jumlahOpsiForm : 5;
    for (let k = 0; k < jumlahOpsiAktif; k++) {
      const kosong = kosongEditor(getArea('opsi' + k));
      if (tipe === 'pg' && k >= 3 && kosong) {
        const opsiLanjutanTerisi = [k + 1, k + 2, k + 3, k + 4]
          .filter((i) => i < 5)
          .some((i) => !kosongEditor(getArea('opsi' + i)));
        if (opsiLanjutanTerisi) return { error: `Pilihan ${labelOpsi(k)} harus diisi sebelum pilihan setelahnya.` };
        break;
      }
      if (kosong) return { error: `Pilihan ${labelOpsi(k)} belum diisi (teks atau gambar).` };
      if (adaRumusTanpaTanda(getArea('opsi' + k).textContent)) return { error: `Pilihan ${labelOpsi(k)} punya rumus tanpa tanda $. Blok rumusnya lalu klik ikon fx.` };
      opsiTerisi.push(sanitize(getArea('opsi' + k).innerHTML));
    }
    if (tipe === 'kompleks' && opsiTerisi.length < 2) return { error: 'PG kompleks wajib memiliki minimal dua pernyataan.' };
    if (tipe === 'pg' && opsiTerisi.length < 3) return { error: 'Soal PG wajib memiliki minimal pilihan A, B, dan C.' };
  }
  if (kosongEditor(getArea('pembahasan'))) return { error: 'Pembahasan belum diisi.' };
  if (adaRumusTanpaTanda(getArea('pembahasan').textContent)) return { error: 'Pembahasan punya rumus tanpa tanda $. Blok rumusnya lalu klik ikon fx.' };
  let jawaban;
  if (tipe === 'isian') {
    const v = $('f-isian').value.trim();
    if (!/^\d{1,12}$/.test(v)) return { error: 'Kunci jawaban harus bilangan cacah: angka 0, 1, 2, dan seterusnya, tanpa koma atau tanda minus.' };
    jawaban = Number(v);
  } else if (tipe === 'kompleks') {
    jawaban = [...document.querySelectorAll('input[name="f-jawaban-ganda"]:checked')].map((c) => Number(c.value)).sort((a, b) => a - b);
    if (!jawaban.length) return { error: 'Centang minimal satu kunci jawaban.' };
  } else {
    jawaban = Number(nilai('f-jawaban'));
    if (jawaban >= opsiTerisi.length) return { error: 'Kunci jawaban harus memilih opsi yang sudah diisi.' };
  }
  return {
    tipe,
    mataPelajaran: nilai('f-mapel'),
    topik,
    topikId: tpPilih.topik.id,
    rumpunId: tpPilih.rumpun.id,
    ...($('f-sub').value ? { subtopikId: $('f-sub').value } : {}),
    ...meta.data,
    tingkatKesulitan: nilai('f-level'),
    folderId: $('f-folder').value || null,
    soal: sanitize(getArea('soal').innerHTML),
    opsi: tipe === 'isian' ? [] : opsiTerisi,
    jawaban,
    pembahasan: sanitize(getArea('pembahasan').innerHTML),
    ...(window.NalarineGraph && window.NalarineGraph.getEditorValue()
      ? { grafik: window.NalarineGraph.getEditorValue() } : {})
  };
}
function resetForm() {
  if ($('kotak-pratinjau')) { $('kotak-pratinjau').hidden = true; $('btn-pratinjau').textContent = 'Pratinjau'; }
  renderCascade({});
  resetMeta();
  semuaArea().forEach((a) => (a.innerHTML = ''));
  if (window.NalarineGraph) window.NalarineGraph.setEditorValue(null);
  pilihGambar(null);
  document.querySelector('input[name="f-mapel"][value="PK"]').checked = true;
  document.querySelector('input[name="f-level"][value="sedang"]').checked = true;
  document.querySelector('input[name="f-jawaban"][value="0"]').checked = true;
  document.querySelector('input[name="f-tipe"][value="pg"]').checked = true;
  document.querySelectorAll('input[name="f-jawaban-ganda"]').forEach((c) => (c.checked = false));
  $('f-isian').value = '';
  ubahTipeForm();
  // Soal baru otomatis masuk folder yang sedang dibuka
  const folderAktif = BankFolder.ambil().some((f) => f.id === filterAktif) ? filterAktif : '';
  renderOpsiFolder(folderAktif);
  editId = null;
  $('judul-form').textContent = modeAdmin ? 'Tambah soal bawaan baru' : 'Tambah soal baru';
  $('btn-simpan-soal').textContent = 'Simpan soal';
  $('btn-batal-edit').hidden = false;
}
function isiForm(s) {
  document.querySelector(`input[name="f-mapel"][value="${s.mataPelajaran}"]`).checked = true;
  const tpAwal = topikTaxById(s.topikId) || cariTopikTax(s.mataPelajaran, s.topik);
  renderCascade(tpAwal ? { rumpun: tpAwal.rumpun.id, topik: tpAwal.topik.id, sub: s.subtopikId || subDari(s) } : {});
  isiMeta(s);
  if (!tpAwal) pesanForm('Topik lama "' + s.topik + '" belum punya padanan di taksonomi. Pilih rumpun dan topik yang sesuai.', true);
  document.querySelector(`input[name="f-level"][value="${s.tingkatKesulitan}"]`).checked = true;
  const tipe = tipeSoal(s);
  document.querySelector(`input[name="f-tipe"][value="${tipe}"]`).checked = true;
  const jumlahOpsiAwal = tipe === 'kompleks'
    ? Math.max(2, Array.isArray(s.opsi) && s.opsi.length ? s.opsi.length : 4) : 5;
  setJumlahOpsiForm(jumlahOpsiAwal, [], []);
  $('f-isian').value = tipe === 'isian' ? String(s.jawaban) : '';
  document.querySelector(`input[name="f-jawaban"][value="${tipe === 'pg' ? s.jawaban : 0}"]`).checked = true;
  ubahTipeForm();
  document.querySelectorAll('input[name="f-jawaban-ganda"]').forEach((c) =>
    (c.checked = tipe === 'kompleks' && Array.isArray(s.jawaban) && s.jawaban.includes(Number(c.value))));
  renderOpsiFolder(s.folderId || '');
  // Gambar dari format lama ikut dimasukkan ke editor agar bisa diatur posisinya
  const gambarLama = (g) => (Array.isArray(g) ? g : [g])
    .filter((src) => typeof src === 'string' && src.startsWith('data:image/'))
    .map((src) => `<p><img src="${src}" alt="Gambar" style="display:block;margin:8px auto;width:60%"></p>`)
    .join('');
  getArea('soal').innerHTML = sanitize(s.soal) + gambarLama(s.gambarSoal);
  getArea('pembahasan').innerHTML = sanitize(s.pembahasan) + gambarLama(s.gambarPembahasan);
  (s.opsi || []).forEach((html, k) => { if (EDITOR_IDS['opsi' + k]) getArea('opsi' + k).innerHTML = html ? sanitize(html) : ''; });
  if (window.NalarineGraph) window.NalarineGraph.setEditorValue(s.grafik || null);
  pilihGambar(null);
}
function simpanSoal() {
  const hasil = bacaForm();
  if (hasil.error) return pesanForm(hasil.error, true);
  const daftar = BankSoal.ambil();
  let pesan;
  if (editId) {
    const idx = daftar.findIndex((x) => x.id === editId);
    if (idx >= 0) daftar[idx] = { id: editId, ...hasil };
    PilihanStat.hapusSoal(editId);
    pesan = 'Soal berhasil diperbarui.';
  } else {
    daftar.push({ id: (modeAdmin ? 'd' : 'c') + Date.now() + Math.floor(Math.random() * 1000), ...hasil });
    pesan = 'Soal berhasil disimpan ke bank.';
  }
  if (!BankSoal.simpan(daftar)) {
    return pesanForm('Penyimpanan browser penuh. Coba gambar yang lebih kecil atau hapus soal lama.', true);
  }
  resetForm();
  tutupForm();
  if ($('hasil-validasi').innerHTML) jalankanValidasi();
  pesanForm(pesan, false);
  pesanBank(pesan, false);
  renderSemuaBank();
  buatDatalist();
}
function bukaForm() {
  renderCascade({ rumpun: $('f-rumpun').value, topik: $('f-topiktax').value, sub: $('f-sub').value });
  const k = $('kartu-form');
  k.hidden = false;
  k.scrollIntoView({ behavior: 'smooth', block: 'start' });
}
function tutupForm() { $('kartu-form').hidden = true; }
function mulaiEdit(id) {
  const s = BankSoal.ambil().find((x) => x.id === id);
  if (!s) return;
  isiForm(s);
  editId = id;
  $('judul-form').textContent = modeAdmin ? 'Edit soal bawaan' : 'Edit soal';
  $('btn-simpan-soal').textContent = 'Simpan perubahan';
  $('btn-batal-edit').hidden = false;
  pesanForm('', false);
  bukaForm();
}
function hapusSoal(id) {
  if (!confirm(modeAdmin ? 'Hapus soal bawaan ini untuk SEMUA pengguna?' : 'Hapus soal ini dari bank?')) return;
  BankSoal.simpan(BankSoal.ambil().filter((x) => x.id !== id));
  if (editId === id) { resetForm(); tutupForm(); }
  renderSemuaBank();
  buatDatalist();
  pesanBank('Soal dihapus.', false);
}
function optionsPindah(terpilih) {
  return '<option value="">Belum dikelompokkan</option>' +
    BankFolder.ambil().map((f) => `<option value="${esc(f.id)}" ${f.id === terpilih ? 'selected' : ''}>${esc(f.nama)}</option>`).join('');
}
function itemSoalHTML(s, nomor) {
  const buka = bukaSoal.has(s.id) ? ' open' : '';
  const tingkat = ['mudah','sedang','sulit'].includes(s.tingkatKesulitan) ? s.tingkatKesulitan : 'sedang';
  const tipe = { pg:'Pilihan ganda', kompleks:'PG kompleks', isian:'Isian bilangan cacah' }[tipeSoal(s)] || 'Soal';
  const sub = namaSub(subDari(s));
  return '<details class="kartu-soal" data-kunci="soal:' + esc(s.id) + '"' + buka + '>' +
    '<summary class="bank-question-summary">' +
      '<span class="bank-question-number">' + String(nomor).padStart(2,'0') + '</span>' +
      '<span class="bank-question-copy"><span class="bank-question-meta">' +
        '<span class="bank-question-subject">' + esc(s.mataPelajaran || 'Soal') + '</span>' +
        '<span class="bank-question-separator" aria-hidden="true">·</span>' +
        '<span class="bank-question-topic">' + esc(namaTopikResmi(s) || s.topik || 'Tanpa topik') + '</span>' +
        '<span class="bank-difficulty tk-' + esc(tingkat) + '">' + esc(tingkat) + '</span>' +
        (sub ? '<span class="bank-question-subtopic">' + esc(sub) + '</span>' : '') +
      '</span><span class="pratinjau-soal">' + esc(previewTeks(s.soal)) + '</span></span>' +
      '<svg class="bank-question-chevron" viewBox="0 0 24 24" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg>' +
    '</summary>' +
    '<div class="isi-kartu bank-question-detail">' +
      '<div class="teks-soal">' + konten(s.soal, s.gambarSoal, 'Gambar soal', s.grafik, s.visual, s.visualBlocks) + '</div>' +
      '<p class="bank-question-type">' + tipe + '</p>' +
      '<div class="opsi-list">' + opsiReviewHTML(s) + '</div>' +
      '<div class="feedback"><strong>Pembahasan</strong><div>' + konten(s.pembahasan, s.gambarPembahasan, 'Gambar pembahasan') + '</div></div>' +
      '<div class="aksi-kecil bank-question-tools">' +
        (modeAdmin ? '' : '<label class="bank-inline-field"><span>Pindah ke</span><select class="input kecil" data-pindah="' + esc(s.id) + '">' + optionsPindah(s.folderId || '') + '</select></label>') +
        '<label class="bank-inline-field"><span>Subtopik</span><select class="input kecil" data-subset="' + esc(s.id) + '" aria-label="Subtopik soal">' + optionsSub(s.mataPelajaran, subDari(s), { depan: '<option value="">Tanpa subtopik</option>', topik: namaTopikResmi(s) }) + '</select></label>' +
        '<button class="btn btn-secondary btn-kecil" data-aksi="pratinjau" data-id="' + esc(s.id) + '" type="button">Pratinjau</button>' +
        '<button class="btn btn-secondary btn-kecil" data-aksi="edit" data-id="' + esc(s.id) + '" type="button">Edit</button>' +
        '<button class="btn btn-bahaya btn-kecil" data-aksi="hapus" data-id="' + esc(s.id) + '" type="button">Hapus</button>' +
      '</div>' +
    '</div></details>';
}
// Potongan teks soal untuk pratinjau di kartu (tanpa format)
function previewTeks(html) {
  const d = document.createElement('div');
  d.innerHTML = sanitize(html);
  const t = (d.textContent || '').replace(/\s+/g, ' ').trim();
  if (t.length <= 90) return t || '(soal berisi gambar)';
  let potong = t.slice(0, 90);
  if ((potong.match(/\$/g) || []).length % 2 === 1) potong = potong.slice(0, potong.lastIndexOf('$'));
  return potong.trim() + '...';
}
// Ingat folder dan kartu yang sedang dibuka, supaya tidak tertutup saat daftar dimuat ulang
const bukaFolder = new Set();
const bukaSoal = new Set();
function folderHTML(g, terbuka) {
  const key = g.id || 'none';
  const buka = (bukaFolder.has(key) || terbuka) ? ' open' : '';
  const isi = g.items.length
    ? g.items.map((s, n) => itemSoalHTML(s, n + 1)).join('')
    : '<p class="bank-folder-empty">Folder ini belum memiliki soal.</p>';
  return '<details class="wadah-folder" data-kunci="folder:' + esc(key) + '"' + buka + '>' +
    '<summary class="bank-folder-section-summary">' +
      '<span class="bank-folder-section-mark" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M3 7a2 2 0 0 1 2-2h5l2 2h6a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/></svg></span>' +
      '<span class="bank-folder-section-copy"><strong class="nama-folder">' + esc(g.nama) + '</strong><small>' + g.items.length + ' soal</small></span>' +
      '<svg class="bank-folder-section-chevron" viewBox="0 0 24 24" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg>' +
    '</summary><div class="isi-folder">' +
      (g.items.length ? '<div class="bank-folder-preview"><button class="btn btn-secondary btn-kecil" data-aksi="pratinjau-folder" data-folder="' + esc(key) + '" type="button">Pratinjau semua soal (' + g.items.length + ')</button></div>' : '') +
      isi +
    '</div></details>';
}
// Pencarian dan filter tampilan bank (tidak memengaruhi isi PDF per folder)
const FB = { q: '', mapel: '', sulit: '', sub: '' };
const filterBankAktif = () => !!(FB.q || FB.mapel || FB.sulit || FB.sub);
// Subtopik: pilihan diambil dari taksonomi Jelajahi Materi (satu sumber data)
// ---------- Klasifikasi akademik (Subtes > Rumpun > Topik > Subtopik) ----------
function topikTaxById(id) {
  if (!id || typeof TAKSONOMI === 'undefined') return null;
  for (const k of Object.keys(TAKSONOMI)) for (const r of TAKSONOMI[k].rumpun) for (const tp of r.topik) {
    if (tp.id === id) return { mapel: k, rumpun: r, topik: tp };
  }
  return null;
}
// Kunci topik harus selaras dengan mapel soal. ID lintas-mapel yang salah tidak boleh
// mengambil alih klasifikasi; gunakan nama resmi/legacy pada mapel yang benar sebagai pemulihan.
function topikTaxUntukSoal(s) {
  if (!s || typeof TAKSONOMI === 'undefined') return null;
  const mapel = namaMapelTaksonomi(s.mataPelajaran);
  // Nama lama/alias yang cocok dengan mapel soal lebih dipercaya daripada ID silang.
  const byNama = cariTopikTax(s.mataPelajaran, s.topik);
  if (byNama) return byNama;
  const byId = topikTaxById(s.topikId);
  if (byId && byId.mapel === mapel) return byId;
  // Beberapa soal lama salah menandai mapel, tetapi nama topiknya sama persis dengan
  // nama resmi pada ID. Ini cukup kuat untuk memulihkan mapel yang semestinya.
  if (byId && String(s.topik || '').trim().toLowerCase() === byId.topik.nama.toLowerCase()) return byId;
  const idLama = topikTaxById(s.subtopikId);
  if (idLama && idLama.mapel === mapel) return idLama;
  return null;
}
function mapelSoalTaksonomi(s) {
  const tax = topikTaxUntukSoal(s);
  if (!tax) return s?.mataPelajaran || '';
  return tax.mapel === 'Pengetahuan Kuantitatif' ? 'PK' : 'PM';
}
// Kode mapel pada soal/form berbeda dari nama kunci pada objek TAKSONOMI.
function namaMapelTaksonomi(mapel) {
  return ({ PK: 'Pengetahuan Kuantitatif', PM: 'Penalaran Matematika' })[mapel] || mapel;
}
// Cari topik dari nama resmi atau nama lama. Hanya dipakai kalau hasilnya pasti satu.
function cariTopikTax(mapel, nama) {
  if (!nama || typeof TAKSONOMI === 'undefined') return null;
  const n = String(nama).trim().toLowerCase();
  const kunciMapel = namaMapelTaksonomi(mapel);
  const hasil = [];
  Object.keys(TAKSONOMI).filter((k) => !mapel || k === kunciMapel).forEach((k) => TAKSONOMI[k].rumpun.forEach((r) => r.topik.forEach((tp) => {
    if (tp.nama.toLowerCase() === n || (tp.legacy || []).some((x) => x.toLowerCase() === n)) hasil.push({ mapel: k, rumpun: r, topik: tp });
  })));
  if (hasil.length === 1) return hasil[0];
  if (hasil.length) return null;
  // Alias dari bank lama ke kelompok PM yang setara.
  const aliasPM = {
    'aritmetika sosial': 'pm.kuantitas-dan-aritmetika.bilangan-dalam-konteks',
    'fungsi linear': 'pm.aljabar-dan-pemodelan.fungsi-dan-hubungan-variabel',
    'geometri': 'pm.geometri-dan-pengukuran.pengukuran-dan-bentuk',
    'kecepatan dan waktu': 'pm.kuantitas-dan-aritmetika.bilangan-dalam-konteks',
    'persentase': 'pm.kuantitas-dan-aritmetika.bilangan-dalam-konteks',
    'pertidaksamaan': 'pm.aljabar-dan-pemodelan.pemodelan-aljabar',
    'pola bilangan': 'pm.aljabar-dan-pemodelan.fungsi-dan-hubungan-variabel',
    'rasio dan perbandingan': 'pm.kuantitas-dan-aritmetika.bilangan-dalam-konteks',
    'sistem persamaan': 'pm.aljabar-dan-pemodelan.pemodelan-aljabar',
    'statistika': 'pm.analisis-data-dan-statistika.data-dan-statistika'
  };
  return kunciMapel === 'Penalaran Matematika' && aliasPM[n] ? topikTaxById(aliasPM[n]) : null;
}
// Nama topik resmi selalu diselesaikan dalam mapel yang sama, bukan hanya berdasarkan ID mentah.
function namaTopikResmi(s) {
  const tax = topikTaxUntukSoal(s);
  return tax ? tax.topik.nama : (s.topik || '');
}
function renderRumpunForm(terpilih) {
  const k = namaMapelTaksonomi(nilai('f-mapel'));
  const rumpun = (typeof TAKSONOMI !== 'undefined' && TAKSONOMI[k] && Array.isArray(TAKSONOMI[k].rumpun)) ? TAKSONOMI[k].rumpun : [];
  $('f-rumpun').innerHTML = '<option value="">— pilih rumpun —</option>' +
    rumpun.map((r) => `<option value="${esc(r.id)}"${r.id === terpilih ? ' selected' : ''}>${esc(r.nama)}</option>`).join('');
}
function renderTopikForm(rumpunId, terpilih) {
  const k = namaMapelTaksonomi(nilai('f-mapel'));
  const rumpun = typeof TAKSONOMI !== 'undefined' && TAKSONOMI[k] && Array.isArray(TAKSONOMI[k].rumpun) ? TAKSONOMI[k].rumpun : [];
  const r = rumpun.find((x) => x.id === rumpunId);
  $('f-topiktax').innerHTML = '<option value="">— pilih topik —</option>' +
    (r ? r.topik.map((tp) => `<option value="${esc(tp.id)}"${tp.id === terpilih ? ' selected' : ''}>${esc(tp.nama)}</option>`).join('') : '');
  $('f-topiktax').disabled = !r;
}
function renderSubForm(terpilih) {
  const tp = topikTaxById($('f-topiktax').value);
  const subs = tp ? tp.topik.sub : [];
  $('f-sub').innerHTML = '<option value="">— tanpa subtopik —</option>' +
    subs.map((sb) => `<option value="${esc(sb.id)}"${sb.id === terpilih ? ' selected' : ''}>${esc(sb.nama)}</option>`).join('');
  $('f-sub').disabled = !subs.length;
  tampilCakupan(tp);
}
function renderCascade(p) {
  renderRumpunForm(p.rumpun || '');
  renderTopikForm(p.rumpun || '', p.topik || '');
  renderSubForm(p.sub || '');
}
renderCascade({}); // isi dropdown Rumpun/Topik/Subtopik sejak halaman dimuat
// Deskripsi cakupan: topik punya deskripsi di taksonomi; subtopik belum punya, jadi ditandai jelas
function tampilCakupan(tp) {
  const kot = $('kotak-cakupan');
  if (!tp) { kot.hidden = true; kot.innerHTML = ''; return; }
  const sb = tp.topik.sub.find((x) => x.id === $('f-sub').value);
  kot.hidden = false;
  const jalur = [tp.mapel, tp.rumpun.nama, tp.topik.nama].concat(sb ? [sb.nama] : []).map(esc).join(' &rsaquo; ');
  kot.innerHTML = `<p class="jalur-materi">${jalur}</p><p class="label" style="margin-top:0">Cakupan kompetensi</p>
    <p>${esc(tp.topik.desk || 'Deskripsi topik belum tersedia.')}</p>
    ${sb ? `<p class="muted">${esc(sb.desk || 'Deskripsi subtopik belum tersedia.')}</p>` : ''}`;
}
function toggleMetaPM() { $('blok-pm').hidden = nilai('f-mapel') !== 'PM'; }
function resetMeta() {
  $('f-sumber').value = '';
  $('f-tahun').value = '';
  $('f-tag').value = '';
  document.querySelector('input[name="f-status"][value="terbit"]').checked = true;
  $('f-dimensi').value = '';
  $('f-konteks').value = '';
  $('blok-pm').hidden = true; // form selalu kembali ke PK
}
function isiMeta(s) {
  $('f-sumber').value = s.sumber || '';
  $('f-tahun').value = s.tahun || '';
  $('f-tag').value = (s.tag || []).join(', ');
  document.querySelector(`input[name="f-status"][value="${s.status === 'draf' ? 'draf' : 'terbit'}"]`).checked = true;
  $('f-dimensi').value = s.dimensi || '';
  $('f-konteks').value = s.konteks || '';
  toggleMetaPM();
}
// Metadata dan klasifikasi Penalaran Matematika yang wajib diisi
function bacaMeta() {
  const mapel = nilai('f-mapel');
  const tahunRaw = $('f-tahun').value.trim();
  if (tahunRaw && !/^\d{4}$/.test(tahunRaw)) return { error: 'Tahun harus 4 digit, misalnya 2024.' };
  const data = {
    sumber: $('f-sumber').value.trim(),
    tahun: tahunRaw ? Number(tahunRaw) : null,
    tag: $('f-tag').value.split(',').map((t) => t.trim().toLowerCase()).filter(Boolean),
    status: nilai('f-status')
  };
  if (mapel === 'PM') {
    if (!$('f-dimensi').value) return { error: 'Dimensi Penalaran Matematika wajib dipilih.' };
    if (!$('f-konteks').value) return { error: 'Konteks wajib dipilih untuk Penalaran Matematika.' };
    data.dimensi = $('f-dimensi').value;
    data.konteks = $('f-konteks').value;
  }
  return { data };
}
function subDari(s) { return s.subtopikId || (s.subtopikIds && s.subtopikIds[0]) || ''; }
function namaSub(id) {
  if (!id || typeof TAKSONOMI === 'undefined') return '';
  for (const k of Object.keys(TAKSONOMI)) for (const r of TAKSONOMI[k].rumpun) for (const tp of r.topik) {
    const sb = tp.sub.find((x) => x.id === id);
    if (sb) return sb.nama;
  }
  return '';
}
function optionsSub(mapel, terpilih, opsi) {
  if (typeof TAKSONOMI === 'undefined') return '';
  const semua = BankSoal.ambil();
  const hit = (id) => semua.filter((s) => (s.subtopikId === id || (s.subtopikIds || []).includes(id))).length;
  let h = opsi.depan;
  Object.keys(TAKSONOMI).filter((k) => !mapel || k === namaMapelTaksonomi(mapel)).forEach((k) => {
    TAKSONOMI[k].rumpun.forEach((r) => r.topik.forEach((tp) => {
      if (!tp.sub.length || (opsi.topik && tp.nama !== opsi.topik)) return;
      h += `<optgroup label="${esc((mapel ? '' : k + ' · ') + r.nama + ' › ' + tp.nama)}">` + tp.sub.map((sb) =>
        `<option value="${esc(sb.id)}"${sb.id === terpilih ? ' selected' : ''}>${esc(sb.nama)}${opsi.hitung ? ' (' + hit(sb.id) + ')' : ''}</option>`).join('') + '</optgroup>';
    }));
  });
  return h;
}
function renderFilterSub() {
  const semua = BankSoal.ambil(), kini = FB.sub;
  const tanpa = semua.filter((s) => !subDari(s)).length;
  $('filter-sub').innerHTML = optionsSub(FB.mapel, kini, { depan: `<option value="">Semua subtopik</option><option value="__none"${kini === '__none' ? ' selected' : ''}>Tanpa subtopik (${tanpa})</option>`, hitung: true });
  if (kini && $('filter-sub').value !== kini) { FB.sub = ''; $('filter-sub').value = ''; }
}
function teksCari(s) {
  const d = document.createElement('div');
  d.innerHTML = sanitize(s.soal);
  return `${d.textContent} ${s.topik} ${namaSub(subDari(s))} ${namaMapel(s.mataPelajaran)} ${s.mataPelajaran}`.toLowerCase();
}
function lolosFilterBank(s) {
  if (FB.mapel && s.mataPelajaran !== FB.mapel) return false;
  if (FB.sulit && s.tingkatKesulitan !== FB.sulit) return false;
  if (FB.sub === '__none' ? !!subDari(s) : (FB.sub && s.subtopikId !== FB.sub && !(s.subtopikIds || []).includes(FB.sub))) return false;
  return !FB.q || teksCari(s).includes(FB.q);
}
function ringkasanBank(semua, tampil) {
  const n = (m) => semua.filter((s) => s.mataPelajaran === m).length;
  const t = (a, b, c) => `<div class="stat-tile"><span>${a}</span><strong>${b}</strong>${c ? `<small>${c}</small>` : ''}</div>`;
  $('ringkasan-bank').innerHTML = t('Total soal', semua.length) + t('Pengetahuan Kuantitatif', n('PK')) + t('Penalaran Matematika', n('PM')) + t('Ditampilkan', tampil);
}
function renderDaftarCustom() {
  const semua = BankSoal.ambil();
  renderFilterSub();
  $('judul-bank').innerHTML = (modeAdmin ? 'Soal bawaan' : 'Bank soal saya') + ' (<span id="jumlah-custom">' + semua.length + '</span>)';
  const f = filterBankAktif();
  let html = '', tampil = 0;
  if (!semua.length) {
    html = '<div class="state-kosong"><strong>Bank soal masih kosong</strong><p class="muted">Tambahkan soal pertama lewat tombol "+ Tambah soal" di atas.</p></div>';
  } else {
    grupSoal().forEach((g) => {
      const gf = f ? { ...g, items: g.items.filter(lolosFilterBank) } : g;
      if (!gf.items.length && (f || filterAktif === 'semua')) return;
      tampil += gf.items.length;
      html += folderHTML(gf, filterAktif !== 'semua' || f);
    });
    if (!html) html = '<div class="state-kosong"><strong>Tidak ada soal yang cocok</strong><p class="muted">Coba ubah kata kunci atau filter.</p></div>';
  }
  $('daftar-custom').innerHTML = html;
  ringkasanBank(semua, tampil);
  $('label-cetak').textContent = filterAktif === 'semua' ? 'semua soal'
    : filterAktif === 'none' ? 'soal yang belum dikelompokkan'
    : `folder "${namaFolder(filterAktif)}"`;
  rumus($('daftar-custom'));
}
// Catat saat folder atau kartu dibuka/ditutup
$('daftar-custom').addEventListener('toggle', (e) => {
  const d = e.target;
  const k = d.dataset && d.dataset.kunci;
  if (!k) return;
  const id = k.slice(k.indexOf(':') + 1);
  const set = k.startsWith('folder:') ? bukaFolder : bukaSoal;
  if (d.open) set.add(id); else set.delete(id);
}, true);
let tundaCari;
$('cari-soal').addEventListener('input', (e) => { clearTimeout(tundaCari); tundaCari = setTimeout(() => { FB.q = e.target.value.trim().toLowerCase(); renderDaftarCustom(); }, 150); });
$('filter-mapel').addEventListener('change', (e) => { FB.mapel = e.target.value; renderFilterSub(); renderDaftarCustom(); });
$('filter-sulit').addEventListener('change', (e) => { FB.sulit = e.target.value; renderDaftarCustom(); });
$('filter-sub').addEventListener('change', (e) => { FB.sub = e.target.value; renderDaftarCustom(); });
$('btn-ke-form').addEventListener('click', () => {
  if (editId !== null) resetForm();
  pesanForm('', false);
  bukaForm();
  setTimeout(() => { const f = $('kartu-form').querySelector('textarea, input[type=text]'); if (f) f.focus({ preventScroll: true }); }, 250);
});
// Muat ulang seluruh tampilan bank (folder, pilihan form, daftar soal, dan sumber di menu latihan)
function renderSemuaBank() {
  const chipPeta = $('chip-peta');
  if (chipPeta) {
    chipPeta.hidden = !modeAdmin;
    $('jml-perlu-peta').textContent = BankSoal.ambil().filter(perluDipetakan).length;
  }
  // Soal bawaan tidak memakai folder, jadi bagian folder disembunyikan di mode admin
  ['f-folder', 'chip-folder', 'folder-baru', 'btn-tambah-folder', 'pesan-folder', 'aksi-folder'].forEach((id) => {
    const el = $(id);
    if (!el) return;
    const blok = id === 'folder-baru' || id === 'btn-tambah-folder' ? (el.closest('.bank-folder-create') || el.closest('.baris-opsi') || el) : el;
    if (blok) blok.style.display = modeAdmin ? 'none' : '';
  });
  document.querySelectorAll('#bank .label').forEach((l) => {
    if (/folder/i.test(l.textContent)) l.style.display = modeAdmin ? 'none' : '';
  });
  renderChipFolder();
  renderOpsiFolder($('f-folder').value || '');
  renderDaftarCustom();
  renderPilihSumber();
}

// Unduh PDF: halaman cetak dibuka di tab baru, lalu dialog cetak muncul otomatis
function cetakPDF() {
  const grup = grupSoal().filter((g) => g.items.length);
  if (!grup.length) return pesanBank('Belum ada soal di folder ini untuk diunduh.', true);
  const sertakanKunci = $('cetak-kunci').checked;
  const semua = grup.flatMap((g) => g.items);
  const judul = filterAktif === 'semua' ? 'Latihan Soal UTBK'
    : filterAktif === 'none' ? 'Latihan Soal UTBK (Belum dikelompokkan)'
    : `Latihan Soal UTBK: ${namaFolder(filterAktif)}`;

  let nomor = 0;
  const soalHTML = grup.map((g) => `
    ${filterAktif === 'semua' ? `<h3>${esc(g.nama)}</h3>` : ''}
    ${g.items.map((s) => { nomor++; return `
    <div class="soal-cetak">
      <p><strong>${nomor}.</strong> <span class="muted">(${esc(namaMapel(s.mataPelajaran))}, ${esc(s.topik)}, ${esc(s.tingkatKesulitan)})</span></p>
      <div>${konten(s.soal, s.gambarSoal, 'Gambar soal', s.grafik, s.visual, s.visualBlocks)}</div>
      <div style="margin-top:6px">${adaIsian(s)
        ? '<p style="margin-top:10px">Jawaban (bilangan cacah): ____________________</p>'
        : (adaGanda(s) ? '<p class="muted">Pilih semua jawaban yang benar.</p>' : '') +
          s.opsi.map((o, k) => `<div class="opsi-cetak">${adaGanda(s) ? '&#9744; ' : ''}<strong>${labelOpsi(k)}.</strong> ${sanitize(o)}</div>`).join('')}</div>
    </div>`; }).join('')}`).join('');

  let nomorKunci = 0;
  const kunciHTML = sertakanKunci ? `
    <div style="page-break-before:always"></div>
    <h2>Kunci Jawaban dan Pembahasan</h2>
    ${semua.map((s) => { nomorKunci++; return `
      <div class="soal-cetak">
        <p><strong>${nomorKunci}.</strong> Jawaban: <strong>${kunciHuruf(s)}</strong></p>
        <div>${konten(s.pembahasan, s.gambarPembahasan, 'Gambar pembahasan')}</div>
      </div>`; }).join('')}` : '';

  // Dokumen cetak lengkap dengan MathJax, supaya rumus ikut tercetak
  const dokumen = `<!DOCTYPE html>
<html lang="id"><head><meta charset="UTF-8"><title>${esc(judul)}</title>
<style>
  body{font-family:"Times New Roman",serif;color:#000;background:#fff;margin:24px;line-height:1.6;font-size:12pt}
  h2{font-size:16pt;margin:10px 0}
  h3{font-size:13pt;margin:16px 0 6px}
  .muted{color:#555;font-size:10pt}
  .soal-cetak{page-break-inside:avoid;margin-bottom:18px;padding-bottom:12px;border-bottom:1px dashed #bbb}
  .opsi-cetak{margin:2px 0}
  img{max-width:100%;height:auto}
  table{border-collapse:collapse;margin:6px 0}
  th,td{border:1px solid #888;padding:3px 10px;text-align:center}
  .konten::after{content:"";display:block;clear:both}
  .konten p{margin-bottom:6px}
  .konten ul,.konten ol{padding-left:28px}
  @page{margin:18mm}
</style>
<script>window.MathJax={tex:{inlineMath:[['$','$'],['\\\\(','\\\\)']],displayMath:[['$$','$$'],['\\\\[','\\\\]']]}};<\/script>
<script src="https://cdn.jsdelivr.net/npm/chart.js@4.4.8/dist/chart.umd.min.js"><\/script>
<script src="https://cdn.jsdelivr.net/npm/mathjs@15.2.0/lib/browser/math.js"><\/script>
<script src="${location.origin}/js/graph-builder.js"><\/script>
<script src="https://cdn.jsdelivr.net/npm/mathjax@3.2.2/es5/tex-svg.js" async><\/script>
</head><body>
<h2>${esc(judul)}</h2>
<p class="muted">${semua.length} soal</p>
${soalHTML}
${kunciHTML}
<script>
window.addEventListener('load', function () {
  if (window.NalarineGraph) window.NalarineGraph.renderAll(document);
  var p = (window.MathJax && MathJax.startup && MathJax.startup.promise) ? MathJax.startup.promise : Promise.resolve();
  p.then(function () { setTimeout(function () { window.print(); }, 700); }, function () { window.print(); });
});
<\/script>
</body></html>`;

  // Buka tab baru langsung dari klik (agar tidak diblokir pop-up)
  const w = window.open('', '_blank');
  if (w) {
    w.document.open();
    w.document.write(dokumen);
    w.document.close();
    pesanBank('Halaman cetak dibuka di tab baru. Pilih "Simpan sebagai PDF" di dialog cetak.', false);
  } else {
    // Jika tab baru diblokir, unduh file HTML-nya
    const blob = new Blob([dokumen], { type: 'text/html;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'soal-utbk.html';
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    pesanBank('Tab baru diblokir browser. File soal-utbk.html sudah diunduh: buka file itu, lalu cetak sebagai PDF.', true);
  }
}

function renderBank() {
  buatDatalist();
  renderSemuaBank();
  tampil('bank');
}

// ---------- Event ----------
$('pilih-sumber').addEventListener('change', buatTopik);
$('pilih-mapel').addEventListener('change', buatTopik);
$('pilih-topik').addEventListener('change', hitungSoal);
$('pilih-level').addEventListener('change', hitungSoal);
$('pilih-jumlah').addEventListener('change', hitungSoal);
$('btn-mulai').addEventListener('click', mulai);

// Soal isian: simpan angka yang diketik (hanya digit)
$('opsi-list').addEventListener('input', (e) => {
  if (!sesi || !e.target.matches('.isian-input')) return;
  const v = e.target.value.replace(/\D/g, '');
  if (v !== e.target.value) e.target.value = v;
  sesi.jawab[sesi.i] = v === '' ? null : Number(v);
  simpanSesiAktif();
  if (sesi.mode === 'latihan' && !sesi.kunci[sesi.i]) $('btn-aksi').disabled = sesi.jawab[sesi.i] === null;
});
$('opsi-list').addEventListener('change', (e) => {
  if (!sesi || sesi.mode !== 'tryout' || !e.target.matches('.isian-input')) return;
  // Mode Ngebut hanya memperbarui jumlah soal terjawab; jangan evaluasi atau warnai status benar/salah.
  $('ex-status').textContent = `${sesi.jawab.filter((j) => j !== null && j !== undefined).length}/${sesi.soal.length} terjawab`;
});
$('opsi-list').addEventListener('keydown', (e) => {
  if (e.key === 'Enter' && e.target.matches('.isian-input') && !$('btn-aksi').disabled) $('btn-aksi').click();
});
$('opsi-list').addEventListener('click', (e) => {
  const b = e.target.closest('.opsi');
  if (!b || sesi.kunci[sesi.i]) return;
  const s = sesi.soal[sesi.i], k = Number(b.dataset.k);
  if (adaGanda(s)) {
    const cur = Array.isArray(sesi.jawab[sesi.i]) ? [...sesi.jawab[sesi.i]] : [];
    const baru = cur.includes(k) ? cur.filter((x) => x !== k) : [...cur, k].sort();
    sesi.jawab[sesi.i] = baru.length ? baru : null;
  } else {
    sesi.jawab[sesi.i] = k;
  }

  // Perbarui status pilihan saja. Jangan render ulang seluruh soal karena
  // grafik/MathJax ikut dibuat ulang dan dapat menggeser posisi scroll.
  $('opsi-list').querySelectorAll('.opsi').forEach((opsi) => {
    const indeks = Number(opsi.dataset.k);
    const terpilih = dipilih(s, sesi.jawab[sesi.i], indeks);
    opsi.classList.toggle('terpilih', terpilih);
    opsi.setAttribute('aria-checked', String(terpilih));
  });
  simpanSesiAktif();
  if (sesi.mode === 'latihan') {
    $('btn-aksi').disabled = sesi.jawab[sesi.i] === null;
  } else {
    // Di Mode Ngebut, navigasi tidak diberi warna berdasarkan benar/salah.
    $('ex-status').textContent = `${sesi.jawab.filter((j) => j !== null && j !== undefined).length}/${sesi.soal.length} terjawab`;
  }
});
$('btn-aksi').addEventListener('click', () => {
  const { mode, i, soal, kunci, jawab } = sesi;
  if (mode === 'latihan' && !kunci[i]) {
    kunci[i] = true;
    Penyimpanan.catat(soal[i], skorJawaban(soal[i], jawab[i]));
    Riwayat.catat(soal[i], jawab[i], skorJawaban(soal[i], jawab[i]));
    PilihanStat.catat(soal[i], jawab[i]);
    renderSoal();
  } else if (i === soal.length - 1) {
    akhiriDenganKonfirmasi();
  } else {
    sesi.i++;
    renderSoal();
  }
});
$('btn-prev').addEventListener('click', () => { sesi.i--; renderSoal(); });

// ---------- Mode ujian: UI, panel soal, konfirmasi keluar ----------
function renderUjianUI() {
  const { soal, jawab, kunci, i, mode } = sesi, n = soal.length;
  document.body.dataset.mode = mode;
  $('timer').classList.toggle('sembunyi', PengaturanApp.ambil().tampilTimer === false);
  $('ex-mode').textContent = sesi.paketTryoutId ? 'Try Out' : mode === 'tryout' ? 'Mode Ngebut' : 'Mode Santai';
  $('ex-prog').textContent = `Soal ${String(i + 1).padStart(2, '0')} / ${String(n).padStart(2, '0')}`;
  $('ex-pct').textContent = Math.round(((i + 1) / n) * 100) + '%';
  $('ex-pos').textContent = `${i + 1} / ${n}`;
  const sudah = (k) => (mode === 'latihan' ? kunci[k] : jawab[k] !== null && jawab[k] !== undefined);
  const statusNavigasi = (k) => {
    // Mode Ngebut hanya menandai progres; tidak pernah mengungkap benar atau salah.
    if (mode === 'tryout') return sudah(k) ? 'status-terjawab' : '';
    // Kebenaran hanya ditampilkan setelah tombol "Jawab" dikonfirmasi di mode Latihan.
    if (!kunci[k]) return '';
    const skor = skorJawaban(soal[k], jawab[k]);
    return skor === 1 ? 'status-benar' : skor > 0 ? 'status-parsial' : 'status-salah';
  };
  $('ex-status').textContent = `${soal.filter((s, k) => sudah(k)).length}/${n} terjawab`;
  $('ex-nav').innerHTML = soal.map((s, k) => {
    const status = statusNavigasi(k);
    const labelStatus = status === 'status-terjawab' ? 'sudah dijawab' : status === 'status-benar' ? 'benar' : status === 'status-parsial' ? 'parsial' : status === 'status-salah' ? 'salah' : 'kosong';
    return `<button type="button" data-k="${k}" class="${[k === i ? 'aktif' : '', status].filter(Boolean).join(' ')}" aria-label="Soal ${k + 1}, ${labelStatus}"${k === i ? ' aria-current="true"' : ''}${mode === 'latihan' && k > i && !kunci[k - 1] ? ' disabled' : ''}>${k + 1}</button>`;
  }).join('');
  document.querySelectorAll('#opsi-list .opsi').forEach((o) => {
    o.tabIndex = mode === 'latihan' && kunci[i] ? -1 : 0; o.setAttribute('role', adaGanda(soal[i]) ? 'checkbox' : 'radio');
    o.setAttribute('aria-checked', String(o.classList.contains('terpilih')));
    if (mode === 'latihan' && kunci[i] && !o.classList.contains('benar') && !o.classList.contains('salah')) o.classList.add('nonaktif');
  });
  const inp = $('inp-isian'); if (inp) { inp.setAttribute('pattern', '[0-9]*'); inp.setAttribute('enterkeyhint', 'done'); }
}
$('ex-nav').addEventListener('click', (e) => {
  const b = e.target.closest('button[data-k]');
  if (!b || b.disabled || !sesi || !sesi.aktif) return;
  sesi.i = Number(b.dataset.k); renderSoal(); window.scrollTo(0, 0);
});
$('opsi-list').addEventListener('keydown', (e) => {
  if ((e.key === 'Enter' || e.key === ' ') && e.target.matches('.opsi')) { e.preventDefault(); e.target.click(); const k = e.target.dataset.k, n = document.querySelector(`#opsi-list .opsi[data-k="${k}"]`); if (n) n.focus(); }
});
function konfirmUjian(judul, teks, aksi) {
  $('mx-judul').textContent = judul; $('mx-teks').textContent = teks;
  const w = $('mx-aksi'); w.innerHTML = '';
  aksi.forEach((a) => { const b = document.createElement('button'); b.type = 'button'; b.className = 'btn ' + (a.kelas || 'btn-secondary'); b.textContent = a.label; b.onclick = () => { $('modal-ex').hidden = true; if (a.fn) a.fn(); }; w.appendChild(b); });
  $('modal-ex').hidden = false; w.firstChild.focus();
}
function batalSesi() {
  if (sesi) { clearInterval(sesi.timer); sesi.timer = null; sesi.aktif = false; }
  hapusSesiAktif();
  tampil('menu');
}
function akhiriDenganKonfirmasi() {
  if (sesi.mode === 'tryout' && PengaturanApp.ambil().konfirmAkhiri !== false) {
    const k = sesi.jawab.filter((j) => j === null || j === undefined).length;
    if (k) {
      const judul = sesi.paketTryoutId ? 'Akhiri tryout?' : 'Akhiri Mode Ngebut?';
      const konteks = sesi.paketTryoutId ? 'tryout ini' : 'Mode Ngebut ini';
      return konfirmUjian(judul, `Masih ada ${k} soal yang belum dijawab di ${konteks}. Soal kosong tidak dihitung benar. Kamu bisa kembali untuk memeriksa jawaban atau mengakhiri sekarang.`, [{ label: 'Kembali mengerjakan', kelas: 'btn-primary' }, { label: 'Akhiri sekarang', fn: selesai }]);
    }
  }
  selesai();
}
$('btn-keluar-ujian').addEventListener('click', () => {
  if (!sesi || !sesi.aktif) return tampil('menu');
  if (sesi.mode === 'tryout' && PengaturanApp.ambil().konfirmAkhiri === false) return selesai();
  if (sesi.mode === 'tryout') konfirmUjian('Mau keluar ya?', 'Sesi sedang berjalan dan waktu tetap berjalan. Jika keluar tanpa menyelesaikan, jawaban sesi ini tidak disimpan ke statistik. Kamu juga bisa mengakhiri sekarang dan melihat hasil.', [{ label: 'Lanjut deh', kelas: 'btn-primary' }, { label: 'Akhiri aja, liat hasilnya', fn: selesai }, { label: 'Keluar, jangan disimpan', kelas: 'btn-bahaya', fn: batalSesi }]);
  else konfirmUjian('Kok? Yaudah aku bantu buat keluar deh', 'Soal yang udah kamu jawab tetap tercatat di statistik kok. Tapi kalo soal yang belum dijawab gabakal dihitung.', [{ label: 'Lanjut aja', kelas: 'btn-primary' }, { label: 'Pokoknya mau keluar', kelas: 'btn-bahaya', fn: batalSesi }]);
});
document.addEventListener('keydown', (e) => { if (e.key === 'Escape') $('modal-ex').hidden = true; });
// Anti-salin: teks soal dan pilihan tidak bisa diblok, disalin, atau diseret saat mengerjakan/mereview
(function () {
  const di = (e) => e.target.closest && e.target.closest('#kuis, #review') && !e.target.closest('input, textarea');
  ['copy', 'cut', 'contextmenu', 'dragstart', 'selectstart'].forEach((ev) =>
    document.addEventListener(ev, (e) => { if (di(e)) e.preventDefault(); }));
  document.addEventListener('keydown', (e) => {
    if ((e.ctrlKey || e.metaKey) && ['c', 'x', 'a', 'u', 's', 'p'].includes(e.key.toLowerCase()) && !e.target.closest('input, textarea') && !$('kuis').hidden) e.preventDefault();
  });
})();
window.addEventListener('beforeunload', (e) => { if (sesi && sesi.aktif && sesi.mode === 'tryout') { e.preventDefault(); e.returnValue = ''; } });
$('btn-review').addEventListener('click', renderReview);
$('btn-kembali-hasil').addEventListener('click', () => tampil('hasil'));
$('btn-menu').addEventListener('click', () => tampil('menu'));
$('btn-riwayat-sesi').addEventListener('click', () => {
  renderStatistik();
  const el = $('riwayat-sesi');
  const k = el && el.querySelector('details.sesi-kartu');
  if (k) k.open = true;
  if (el) el.scrollIntoView({ block: 'start' });
});
// Bank soal
$('btn-simpan-soal').addEventListener('click', simpanSoal);
// ---------- Pratinjau soal buatan sendiri (tampilan seperti saat latihan) ----------
function dataPratinjau() {
  const tipe = nilai('f-tipe'), baca = (k) => sanitize(getArea(k).innerHTML);
  let jawaban;
  if (tipe === 'isian') jawaban = $('f-isian').value.trim();
  else if (tipe === 'kompleks') jawaban = [...document.querySelectorAll('input[name="f-jawaban-ganda"]:checked')].map((c) => Number(c.value)).sort((a, b) => a - b);
  else jawaban = Number(nilai('f-jawaban'));
  return { tipe, jawaban, soal: baca('soal'), pembahasan: baca('pembahasan'),
    opsi: tipe === 'isian' ? [] : (() => { const a = Array.from({ length: tipe === 'kompleks' ? jumlahOpsiForm : 5 }, (_, k) => baca('opsi' + k)); let n = a.length; while (n > 0 && !a[n - 1]) n--; return a.slice(0, n); })(),
    grafik: window.NalarineGraph ? window.NalarineGraph.getEditorValue() : null,
    mapel: nilai('f-mapel'), topik: (topikTaxById($('f-topiktax').value) || { topik: { nama: '' } }).topik.nama, level: nilai('f-level') };
}
let kunciEditor = false;
function renderPratinjau() {
  const kotak = $('kotak-pratinjau');
  if (kosongEditor(getArea('soal'))) {
    kotak.hidden = true;
    $('btn-pratinjau').textContent = 'Pratinjau';
    $('pesan-form').textContent = 'Tulis teks soal dulu untuk melihat pratinjau.';
    $('pesan-form').className = 'pesan err';
    return;
  }
  $('pesan-form').textContent = '';
  const s = dataPratinjau(), isian = s.tipe === 'isian';
  const nama = { pg: 'pilihan ganda', kompleks: 'centang semua yang benar', isian: 'isian bilangan cacah' }[s.tipe];
  const kunci = isian ? esc(s.jawaban || '(belum diisi)') : kunciHuruf(s);
  const badan = isian
    ? '<div class="isian"><input class="input isian-input" disabled ></div>'
    : `<div class="opsi-list">${s.opsi.map((o, k) => `<div class="opsi${kunciEditor && kunciOpsi(s, k) ? ' benar' : ''}">${s.tipe === 'kompleks' ? '<span class="cek"></span>' : ''}<span class="huruf">${labelOpsi(k)}</span>${isiOpsi(o)}</div>`).join('')}</div>`;
  const cek = bacaForm();
  kotak.innerHTML = `<div class="pratinjau-judul"><strong>Pratinjau</strong><span class="muted">Tampilan siswa: kunci dan pembahasan disembunyikan.</span></div>
    <p class="muted">${namaMapel(s.mapel)}, ${esc(s.topik || 'topik belum diisi')}, ${s.level}, ${nama}</p>
    <div class="teks-soal">${konten(s.soal, null, 'Gambar soal', s.grafik, s.visual, s.visualBlocks)}</div>${badan}
    ${kunciEditor ? `<div class="feedback"><strong>Kunci jawaban: ${kunci}</strong><div>${konten(s.pembahasan)}</div></div>` : ''}
    <div style="margin-top:12px"><button class="btn btn-secondary btn-kecil" type="button" id="btn-pv-kunci">${kunciEditor ? 'Sembunyikan kunci' : 'Tampilkan kunci dan pembahasan'}</button></div>
    ${cek.error ? `<p class="muted" style="margin-top:10px">Sebelum disimpan: ${esc(cek.error)}</p>` : ''}`;
  kotak.hidden = false;
  $('btn-pratinjau').textContent = 'Sembunyikan pratinjau';
  rumus(kotak);
}
$('kotak-pratinjau').addEventListener('click', (e) => {
  if (e.target.closest('#btn-pv-kunci')) { kunciEditor = !kunciEditor; renderPratinjau(); }
});
$('btn-pratinjau').addEventListener('click', () => {
  if (!$('kotak-pratinjau').hidden) { $('kotak-pratinjau').hidden = true; $('btn-pratinjau').textContent = 'Pratinjau'; return; }
  kunciEditor = false;
  renderPratinjau();
  if (!$('kotak-pratinjau').hidden) $('kotak-pratinjau').scrollIntoView({ behavior: 'smooth', block: 'nearest' });
});
// Selama pratinjau terbuka, ikut diperbarui saat soal diketik atau kunci diganti
let timerPratinjau = null;
['input', 'change'].forEach((ev) => $('bank').addEventListener(ev, (e) => {
  if ($('kotak-pratinjau').hidden || $('kotak-pratinjau').contains(e.target)) return;
  clearTimeout(timerPratinjau);
  timerPratinjau = setTimeout(() => { if (!$('kotak-pratinjau').hidden) renderPratinjau(); }, 500);
}));

// ---------- Pratinjau tampilan siswa untuk soal tersimpan (kunci disembunyikan) ----------
const pv = { daftar: [], i: 0, pilih: [], kunci: false };
function bukaPratinjau(daftar, judul) {
  if (!daftar.length) return pesanBank('Belum ada soal untuk dipratinjau.', true);
  Object.assign(pv, { daftar, i: 0, pilih: daftar.map(() => null), kunci: false });
  $('pv-judul').textContent = judul;
  $('overlay-pv').hidden = false;
  document.body.style.overflow = 'hidden';
  renderPv();
}
function tutupPratinjau() { $('overlay-pv').hidden = true; document.body.style.overflow = ''; }
function renderPv() {
  const s = pv.daftar[pv.i], n = pv.daftar.length, p = pv.pilih[pv.i];
  $('pv-bar').style.width = ((pv.i + 1) / n) * 100 + '%';
  $('pv-info').textContent = `Soal ${pv.i + 1} dari ${n} (${namaMapel(s.mataPelajaran)}, ${s.topik})${adaGanda(s) ? ', centang semua yang benar' : adaIsian(s) ? ', isian bilangan cacah' : ''}`;
  $('pv-soal').innerHTML = konten(s.soal, s.gambarSoal, 'Gambar soal', s.grafik, s.visual, s.visualBlocks);
  $('pv-opsi').innerHTML = adaIsian(s)
    ? `<div class="isian"><input id="pv-isian" aria-label="Jawaban Anda (bilangan cacah)" class="input isian-input" type="text" inputmode="numeric" autocomplete="off" maxlength="12"  value="${p === null ? '' : esc(p)}"></div>`
    : s.opsi.map((o, k) => {
      const dipil = adaGanda(s) ? Array.isArray(p) && p.includes(k) : p === k;
      const kelas = pv.kunci && kunciOpsi(s, k) ? ' benar' : dipil ? ' terpilih' : '';
      return `<div class="opsi${kelas}" data-k="${k}">${adaGanda(s) ? '<span class="cek"></span>' : ''}<span class="huruf">${labelOpsi(k)}</span>${isiOpsi(o)}</div>`;
    }).join('');
  const fb = $('pv-fb');
  fb.hidden = !pv.kunci;
  if (pv.kunci) fb.innerHTML = `<strong>Kunci jawaban: ${kunciHuruf(s)}</strong><div>${konten(s.pembahasan, s.gambarPembahasan, 'Gambar pembahasan')}</div>`;
  $('pv-kunci').textContent = pv.kunci ? 'Sembunyikan kunci' : 'Tampilkan kunci dan pembahasan';
  $('pv-prev').disabled = pv.i === 0;
  $('pv-next').textContent = pv.i === n - 1 ? 'Selesai' : 'Lanjut';
  rumus($('overlay-pv'));
}
$('pv-tutup').addEventListener('click', tutupPratinjau);
$('overlay-pv').addEventListener('click', (e) => { if (e.target === $('overlay-pv')) tutupPratinjau(); });
document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !$('overlay-pv').hidden) tutupPratinjau(); });
$('pv-prev').addEventListener('click', () => { if (pv.i > 0) { pv.i--; pv.kunci = false; renderPv(); } });
$('pv-next').addEventListener('click', () => {
  if (pv.i >= pv.daftar.length - 1) return tutupPratinjau();
  pv.i++; pv.kunci = false; renderPv();
});
$('pv-kunci').addEventListener('click', () => { pv.kunci = !pv.kunci; renderPv(); });
$('pv-opsi').addEventListener('click', (e) => {
  const b = e.target.closest('.opsi');
  if (!b) return;
  const s = pv.daftar[pv.i], k = Number(b.dataset.k);
  if (adaGanda(s)) {
    const cur = Array.isArray(pv.pilih[pv.i]) ? pv.pilih[pv.i] : [];
    const baru = cur.includes(k) ? cur.filter((x) => x !== k) : [...cur, k].sort();
    pv.pilih[pv.i] = baru.length ? baru : null;
  } else pv.pilih[pv.i] = k;
  renderPv();
});
$('pv-opsi').addEventListener('input', (e) => {
  if (!e.target.matches('.isian-input')) return;
  const v = e.target.value.replace(/\D/g, '');
  if (v !== e.target.value) e.target.value = v;
  pv.pilih[pv.i] = v === '' ? null : Number(v);
});
$('btn-pratinjau-semua').addEventListener('click', () => {
  bukaPratinjau(grupSoal().flatMap((g) => g.items), 'Pratinjau: ' + $('label-cetak').textContent);
});
$('btn-batal-edit').addEventListener('click', () => { resetForm(); pesanForm('', false); tutupForm(); });
$('daftar-custom').addEventListener('click', (e) => {
  const b = e.target.closest('button[data-aksi]');
  if (!b) return;
  const a = b.dataset.aksi;
  if (a === 'edit') mulaiEdit(b.dataset.id);
  else if (a === 'hapus') hapusSoal(b.dataset.id);
  else if (a === 'pratinjau') { const x = BankSoal.ambil().find((q) => q.id === b.dataset.id); if (x) bukaPratinjau([x], 'Pratinjau soal'); }
  else if (a === 'pratinjau-folder') { const g = grupSoal().find((q) => (q.id || 'none') === b.dataset.folder); if (g) bukaPratinjau(g.items.filter(lolosFilterBank), 'Pratinjau: ' + g.nama); }
});
$('daftar-custom').addEventListener('change', (e) => {
  const ss = e.target.closest('select[data-subset]');
  if (ss) {
    const d = BankSoal.ambil(), it = d.find((x) => x.id === ss.dataset.subset);
    if (it) { if (ss.value) it.subtopikId = ss.value; else delete it.subtopikId; delete it.subtopikIds; BankSoal.simpan(d); renderSemuaBank(); }
    return;
  }
  const sel = e.target.closest('select[data-pindah]');
  if (sel) pindahkanSoal(sel.dataset.pindah, sel.value);
});
$('f-perlu-peta').addEventListener('change', (e) => { filterPetaAktif = e.target.checked; renderSemuaBank(); });
$('chip-folder').addEventListener('change', (e) => {
  filterAktif = e.target.value;
  pesanFolder('', false);
  renderSemuaBank();
});
$('btn-tambah-folder').addEventListener('click', tambahFolder);
$('folder-baru').addEventListener('keydown', (e) => { if (e.key === 'Enter') tambahFolder(); });
$('btn-ubah-folder')?.addEventListener('click', ubahNamaFolder);
$('btn-hapus-folder').addEventListener('click', hapusFolder);
$('btn-cetak').addEventListener('click', cetakPDF);

// Gambar yang dipilih dari tombol gambar di toolbar
$('file-gambar').addEventListener('change', (e) => {
  const file = e.target.files[0];
  e.target.value = '';
  if (!file) return;
  const reader = new FileReader();
  reader.onload = () => {
    const img = new Image();
    img.onload = () => {
      // Perkecil agar hemat penyimpanan browser
      const skala = Math.min(1, 800 / img.width);
      const c = document.createElement('canvas');
      c.width = Math.round(img.width * skala);
      c.height = Math.round(img.height * skala);
      const ctx = c.getContext('2d');
      ctx.fillStyle = '#fff';
      ctx.fillRect(0, 0, c.width, c.height);
      ctx.drawImage(img, 0, 0, c.width, c.height);
      sisipkanGambar(c.toDataURL('image/jpeg', 0.8));
    };
    img.onerror = () => pesanForm('Gambar tidak bisa dibaca. Coba file lain.', true);
    img.src = reader.result;
  };
  reader.readAsDataURL(file);
});

function labelNavigasiAndroid(id) {
  const nama = {
    menu: 'Beranda', materi: 'Jelajahi Materi', setup: 'Latihan',
    tryout: 'Tryout', koleksi: 'Koleksi Soal', bank: 'Bank Soal',
    'laporan-admin': 'Laporan Soal', statistik: 'Statistik',
    rekomendasi: 'Rekomendasi', pengaturan: 'Pengaturan', profil: 'Profil'
  };
  const el = $('mobile-page-name');
  if (el) el.textContent = nama[id] || 'Beranda';
}
function tutupMenuAndroid(kembalikanFokus) {
  document.body.classList.remove('mobile-nav-open');
  const tombol = $('mobile-menu-toggle');
  if (tombol) {
    tombol.setAttribute('aria-expanded', 'false');
    tombol.setAttribute('aria-label', 'Buka menu navigasi');
  }
  const backdrop = $('mobile-nav-backdrop');
  if (backdrop) backdrop.setAttribute('aria-hidden', 'true');
  if (kembalikanFokus && tombol) tombol.focus();
}
function bukaMenuAndroid() {
  if (window.matchMedia && !window.matchMedia('(max-width: 899px)').matches) return;
  document.body.classList.add('mobile-nav-open');
  const tombol = $('mobile-menu-toggle');
  if (tombol) {
    tombol.setAttribute('aria-expanded', 'true');
    tombol.setAttribute('aria-label', 'Tutup menu navigasi');
  }
  const backdrop = $('mobile-nav-backdrop');
  if (backdrop) backdrop.setAttribute('aria-hidden', 'false');
  const tutup = $('mobile-nav-close');
  if (tutup) tutup.focus();
}

$('mobile-menu-toggle')?.addEventListener('click', () => {
  if (document.body.classList.contains('mobile-nav-open')) tutupMenuAndroid(false);
  else bukaMenuAndroid();
});
$('mobile-nav-close')?.addEventListener('click', () => tutupMenuAndroid(true));
$('mobile-nav-backdrop')?.addEventListener('click', () => tutupMenuAndroid(true));
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && document.body.classList.contains('mobile-nav-open')) tutupMenuAndroid(true);
});
document.querySelectorAll('.nav-link').forEach((a) => a.addEventListener('click', (e) => {
  e.preventDefault();
  if (sesi && sesi.aktif && a.classList.contains('keluar-kuis') && !confirm('Keluar dari sesi latihan sekarang?')) return;
  if (sesi && sesi.aktif) {
    clearInterval(sesi.timer);
    sesi.aktif = false;
  }
  tutupMenuAndroid(false);
  labelNavigasiAndroid(a.dataset.hal);
  if (a.dataset.hal === 'statistik') renderStatistik();
  else if (a.dataset.hal === 'bank') renderBank();
  else if (a.dataset.hal === 'pengaturan') { renderPengaturan(); tampil('pengaturan'); }
  else if (a.dataset.hal === 'setup') tampil('setup');
  else if (a.dataset.hal === 'tryout') tampil('tryout');
  else if (a.dataset.hal === 'koleksi') { renderKoleksiSoal(); tampil('koleksi'); }
 else if (a.dataset.hal === 'rekomendasi') { renderRekomendasi(); tampil('rekomendasi'); }
else if (a.dataset.hal === 'profil') { renderProfil(!ProfilApp.ambil()); tampil('profil'); }
else if (a.dataset.hal === 'laporan-admin' && ADMIN) {
  tampil('laporan-admin');
  muatLaporanAdmin();
} else if (a.dataset.hal === 'materi') {
  // Jelajahi Materi memasang handler pembuka sendiri setelah app.js dimuat.
  // Jangan mengalihkan ke Beranda lebih dulu; handler modul akan memanggil tampil('materi').
} else tampil('menu');
}));

buatEditor('ed-soal', 'Tulis teks soal di sini...', false);
buatEditor('ed-pembahasan', 'Tulis pembahasan di sini...', false);
if (window.NalarineGraph) window.NalarineGraph.initEditor($('ng-graph-editor'));
setJumlahOpsiForm(5, ['', '', '', '', ''], []);
// ---------- Beranda: hitung mundur, ringkasan, dan topik yang perlu diperkuat ----------
var JADWAL_UTBK_BAWAAN=[{tahun:2026,mulai:'2026-04-21',selesai:'2026-04-30',status:'resmi'},{tahun:2027,mulai:'2027-04-20',selesai:'2027-04-29',status:'resmi'}];
var jadwalUtbk=JADWAL_UTBK_BAWAAN.slice();
function isoLokal(d){return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');}
function bersihJadwal(a){
  if(!Array.isArray(a))return [];
  var re=/^\d{4}-\d{2}-\d{2}$/;
  return a.filter(function(x){return x&&re.test(x.mulai)&&re.test(x.selesai)&&x.selesai>=x.mulai&&!isNaN(new Date(x.mulai+'T00:00:00'));})
    .map(function(x){return {tahun:+x.tahun||+x.mulai.slice(0,4),mulai:x.mulai,selesai:x.selesai,status:x.status==='resmi'?'resmi':'perkiraan'};})
    .sort(function(a,b){return a.mulai<b.mulai?-1:1;});
}
function muatJadwalUtbk(){
  try{
    fetch('jadwal-utbk.json?v='+Math.floor(Date.now()/3600000),{cache:'no-cache'})
      .then(function(r){return r.ok?r.json():null;})
      .then(function(j){
        var a=bersihJadwal(j&&j.jadwal?j.jadwal:j);
        if(!a.length)return;
        jadwalUtbk=a;
        var m=document.getElementById('menu');
        if(m&&!m.hidden&&typeof renderBeranda==='function')renderBeranda();
      }).catch(function(){});
  }catch(e){}
}
function jadwalBerikutnya(){
  var a=bersihJadwal(jadwalUtbk);if(!a.length)a=bersihJadwal(JADWAL_UTBK_BAWAAN);
  var hariIni=isoLokal(new Date());
  for(var i=0;i<a.length;i++)if(a[i].selesai>=hariIni)return a[i];
  // jadwal terakhir sudah lewat: perkirakan tahun berikutnya dari pola terakhir
  var j=a[a.length-1],t=j.tahun,mulai=j.mulai,selesai=j.selesai;
  for(var k=0;k<20;k++){
    t++;mulai=(+mulai.slice(0,4)+1)+mulai.slice(4);selesai=(+selesai.slice(0,4)+1)+selesai.slice(4);
    if(selesai>=hariIni)return {tahun:t,mulai:mulai,selesai:selesai,status:'perkiraan'};
  }
  return j;
}
function rentangTgl(a,b){
  var x=new Date(a+'T00:00:00'),y=new Date(b+'T00:00:00');
  if(a===b)return formatTgl(a);
  var bln=function(d){return d.toLocaleDateString('id-ID',{month:'long'});};
  if(x.getMonth()===y.getMonth()&&x.getFullYear()===y.getFullYear())return x.getDate()+'–'+y.getDate()+' '+bln(y)+' '+y.getFullYear();
  return formatTgl(a)+' – '+formatTgl(b);
}
function ketJadwal(j){return 'UTBK-SNBT '+j.tahun+' · '+rentangTgl(j.mulai,j.selesai)+(j.status==='resmi'?'':' (perkiraan)');}
muatJadwalUtbk();
function hariKeUjian(iso) {
  const hariIni = new Date();
  hariIni.setHours(0, 0, 0, 0);
  const t = new Date(iso + 'T00:00:00');
  return Math.round((t - hariIni) / 86400000);
}
function salamWaktu(h) { return h < 4 ? 'Selamat malam' : h < 11 ? 'Selamat pagi' : h < 15 ? 'Selamat siang' : h < 19 ? 'Selamat sore' : 'Selamat malam'; }
function renderHeader() {
  const p = ProfilApp.ambil(), now = new Date();
  const nama = p && p.nama ? String(p.nama).trim().split(/\s+/)[0] : '';
  $('salam').textContent = nama ? `${salamWaktu(now.getHours())}, ${nama}!` : `${salamWaktu(now.getHours())}!`;
  $('salam-sub').textContent = nama ? 'Siap meningkatkan kemampuan hari ini?' : 'Lengkapi profilmu agar belajar terasa lebih personal.';
  $('tgl-hari').textContent = now.toLocaleDateString('id-ID', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
  $('dash-avatar').innerHTML = avatarIsi(p ? p.nama : '?');
  $('dash-avatar').classList.add('avatar-circle');
}
var grafikState = { p: '7', m: 'jumlah' };
function kunciTgl(d) { return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }
function dataGrafik() {
  const r = Riwayat.ambil().filter((x) => x && Number.isFinite(x.t)).sort((a, b) => a.t - b.t);
  const per = {};
  r.forEach((x) => { const k = kunciTgl(new Date(x.t)); const o = per[k] || (per[k] = { n: 0, b: 0 }); o.n++; o.b = tambahSkor(o.b, skorRiwayat(x)); });
  const hariIni = new Date(); hariIni.setHours(0, 0, 0, 0);
  let awal = new Date(hariIni);
  if (grafikState.p === 'semua') { if (r.length) { awal = new Date(r[0].t); awal.setHours(0, 0, 0, 0); } }
  else awal.setDate(awal.getDate() - (Number(grafikState.p) - 1));

  // Periode hanya membatasi tanggal yang terlihat. Nilai tetap dihitung
  // dari seluruh riwayat sampai tanggal tersebut agar tidak kembali ke nol.
  let kumN = 0, kumB = 0;
  r.forEach((x) => {
    if (x.t < awal.getTime()) { kumN++; kumB = tambahSkor(kumB, skorRiwayat(x)); }
  });
  const pts = [];
  for (let d = new Date(awal); d <= hariIni; d.setDate(d.getDate() + 1)) {
    const o = per[kunciTgl(d)] || { n: 0, b: 0 };
    kumN += o.n;
    kumB = tambahSkor(kumB, o.b);
    pts.push({ d: new Date(d), n: kumN, b: kumB, acc: kumN ? Math.round((kumB / kumN) * 100) : null, hariN: o.n });
  }
  return { pts, total: r.length };
}
function labelRentangGrafik() {
  const akhir = new Date(); akhir.setHours(0, 0, 0, 0);
  const awal = new Date(akhir);
  if (grafikState.p === 'semua') {
    const riwayat = Riwayat.ambil().filter((x) => x && Number.isFinite(x.t));
    if (riwayat.length) { awal.setTime(Math.min(...riwayat.map((x) => x.t))); awal.setHours(0, 0, 0, 0); }
  } else awal.setDate(awal.getDate() - (Number(grafikState.p) - 1));
  const fmt = (d) => d.toLocaleDateString('id-ID', { day: 'numeric', month: 'short' }).replace(/\./g, '');
  return fmt(awal) + ' – ' + fmt(akhir);
}
function gambarGrafik() {
  const el = $('grafik'); if (!el) return;
  const range = document.querySelector('#kartu-grafik .date-range-pill');
  if (range) range.textContent = labelRentangGrafik();
  const { pts, total } = dataGrafik();
  if (!total) {
    el.innerHTML = `<div class="gr-kosong"><svg viewBox="0 0 24 24"><path d="M3 3v18h18"/><path d="M7 15l4-4 3 3 5-6"/></svg><b>Belum ada riwayat belajar.</b><p class="muted">Mulai latihan pertamamu dan perkembanganmu akan muncul di sini.</p><button type="button" class="btn btn-primary" data-qa="latihan">Mulai Latihan</button></div>`;
    return;
  }
  const m = grafikState.m, val = (p) => (m === 'jumlah' ? p.n : p.acc);
  const ada = pts.filter((p) => val(p) !== null && (m === 'akurasi' || p.n > 0));
  if (!ada.length) { el.innerHTML = '<div class="gr-kosong"><b>Belum ada pengerjaan di periode ini.</b><p class="muted">Pilih periode yang lebih panjang atau mulai latihan.</p></div>'; return; }
  const W = Math.max(260, el.clientWidth || 320), H = 220, pl = 34, pr = 10, pt = 14, pb = 28;
  const ymax = m === 'akurasi' ? 100 : Math.max(4, Math.ceil(Math.max(...pts.map((p) => p.n)) * 1.15));
  const X = (i) => pl + (pts.length === 1 ? (W - pl - pr) / 2 : (i * (W - pl - pr)) / (pts.length - 1));
  const Y = (v) => pt + (H - pt - pb) * (1 - v / ymax);
  const idx = pts.map((p, i) => i).filter((i) => (m === 'akurasi' ? pts[i].acc !== null : true));
  let path = '';
  idx.forEach((i, k) => { const x = X(i), y = Y(val(pts[i])); if (!k) path = `M${x} ${y}`; else { const px = X(idx[k - 1]), py = Y(val(pts[idx[k - 1]])), mx = (px + x) / 2; path += ` C${mx} ${py} ${mx} ${y} ${x} ${y}`; } });
  const base = H - pb;
  const area = idx.length > 1 ? `${path} L${X(idx[idx.length - 1])} ${base} L${X(idx[0])} ${base} Z` : '';
  let grid = '';
  for (let g = 0; g <= 4; g++) { const v = (ymax * g) / 4, y = Y(v); grid += `<line x1="${pl}" x2="${W - pr}" y1="${y}" y2="${y}" stroke="var(--border)" stroke-width="1"/><text x="${pl - 6}" y="${y + 4}" text-anchor="end" font-size="10.5" fill="var(--muted)">${Math.round(v)}${m === 'akurasi' ? '%' : ''}</text>`; }
  const langkah = Math.ceil(pts.length / Math.max(2, Math.floor((W - pl - pr) / 62)));
  let lbl = '';
  pts.forEach((p, i) => { if (i % langkah === 0) lbl += `<text x="${X(i)}" y="${H - 8}" text-anchor="middle" font-size="10.5" fill="var(--muted)">${p.d.toLocaleDateString('id-ID', { day: 'numeric', month: 'short' })}</text>`; });
  const dots = pts.length <= 45 ? idx.map((i) => `<circle cx="${X(i)}" cy="${Y(val(pts[i]))}" r="3.5" fill="var(--card)" stroke="var(--primary)" stroke-width="2"/>`).join('') : '';
  el.innerHTML = `<svg viewBox="0 0 ${W} ${H}" height="${H}" role="img" aria-label="Grafik ${m === 'jumlah' ? 'soal dikerjakan' : 'akurasi'} per hari">${grid}${area ? `<defs><linearGradient id="gr-area-gradient" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="var(--primary)" stop-opacity=".18"/><stop offset="58%" stop-color="var(--primary)" stop-opacity=".08"/><stop offset="100%" stop-color="var(--primary)" stop-opacity="0"/></linearGradient></defs><path d="${area}" fill="url(#gr-area-gradient)"/>` : ''}<path d="${path}" fill="none" stroke="var(--primary)" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/>${dots}${lbl}<circle id="gr-hov" r="5" fill="var(--primary)" stroke="#fff" stroke-width="2" display="none"/></svg><div class="gr-tip" id="gr-tip" hidden></div>`;
  const svg = el.querySelector('svg'), tip = $('gr-tip'), hov = $('gr-hov');
  const tunjuk = (ev) => {
    const rc = svg.getBoundingClientRect(), x = ((ev.clientX - rc.left) / rc.width) * W;
    let b = 0, jb = 1e9; pts.forEach((p, i) => { const j = Math.abs(X(i) - x); if (j < jb) { jb = j; b = i; } });
    const p = pts[b], tgl = p.d.toLocaleDateString('id-ID', { weekday: 'short', day: 'numeric', month: 'short' });
    tip.innerHTML = `<b>${tgl}</b><br>${p.n ? `Kumulatif: ${p.n} soal · ${p.acc}% akurat (${angkaSkor(p.b)} poin benar)` : 'Belum ada pengerjaan'}${p.hariN ? `<br>Hari itu: +${p.hariN} soal` : ''}`;
    tip.hidden = false;
    const v = val(p);
    if (v !== null) { hov.setAttribute('cx', X(b)); hov.setAttribute('cy', Y(v)); hov.removeAttribute('display'); } else hov.setAttribute('display', 'none');
    const px = (X(b) / W) * rc.width;
    tip.style.left = Math.min(Math.max(px, 70), rc.width - 70) + 'px';
  };
  svg.addEventListener('pointermove', tunjuk); svg.addEventListener('pointerdown', tunjuk);
  svg.addEventListener('pointerleave', () => { tip.hidden = true; hov.setAttribute('display', 'none'); });
}
function mulaiMode(mode) {
  tampil('setup');
  document.querySelectorAll('input[name="mode"]').forEach((i) => (i.checked = i.value === mode));
  syncBlokWaktu(); ringkasSesi();
}
function renderBeranda() {
  const p = ProfilApp.ambil();
  const d = Penyimpanan.ambil();
  renderHeader();
  const kh = $('kartu-hitung');
  const jd = jadwalBerikutnya();
  const hari = hariKeUjian(jd.mulai);
  const tanggalMulai = new Date(jd.mulai + 'T00:00:00');
  const awalPeriode = new Date(tanggalMulai);
  awalPeriode.setFullYear(awalPeriode.getFullYear() - 1);
  const durasiPeriode = Math.max(1, Math.round((tanggalMulai - awalPeriode) / 86400000));
  const hariBerlalu = durasiPeriode - hari;
  const progressPersen = Math.round(Math.max(0, Math.min(100, (hariBerlalu / durasiPeriode) * 100)));
  const keteranganProgres = hari > 0
    ? `${Math.ceil(hari / 7)} minggu menuju hari ujian`
    : 'Pelaksanaan UTBK sudah dimulai';
  const countdownHead = `<div class="countdown-mini-head"><span class="countdown-mini-label">Menuju UTBK</span><span class="countdown-mini-year">UTBK-SNBT ${jd.tahun}</span></div>`;
  const countdownProgress = `<div class="countdown-mini-progress"><div class="countdown-mini-track" role="progressbar" aria-label="Progres menuju UTBK" aria-valuenow="${progressPersen}" aria-valuemin="0" aria-valuemax="100" aria-valuetext="${progressPersen}% dari periode satu tahun menuju UTBK-SNBT ${jd.tahun}"><div class="countdown-mini-fill" style="width:${progressPersen}%"></div></div><span class="countdown-mini-caption">${keteranganProgres}</span></div>`;
  const countdownDate = `<div class="countdown-mini-date"><span class="countdown-mini-calendar" aria-hidden="true"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><rect x="3.5" y="4.5" width="17" height="16" rx="3"/><path d="M16 2.75v3.5M8 2.75v3.5M3.5 9.5h17"/></svg></span><span class="countdown-mini-date-copy"><span>Jadwal pelaksanaan</span><strong>${esc(rentangTgl(jd.mulai, jd.selesai))}</strong></span></div>`;
  const countdownMain = hari > 0
    ? `<div class="countdown-mini-main"><div class="countdown-mini-days"><strong>${hari}</strong><span>hari lagi</span></div>${countdownDate}</div>`
    : `<div class="countdown-mini-main is-ongoing"><div class="countdown-mini-live">UTBK sedang berlangsung</div>${countdownDate}</div>`;
  kh.innerHTML = `${countdownHead}${countdownMain}${countdownProgress}`;

  const ik = (path) => `<span class="sum-ik"><svg viewBox="0 0 24 24">${path}</svg></span>`;
  const kartu = (path, angka, label) => `<button type="button" class="sum-card" aria-label="${label}: ${angka}. Buka statistik lengkap">${ik(path)}<b>${angka}</b><span>${label}</span></button>`;
  $('kartu-ringkasan').innerHTML =
    kartu('<path d="M9 11l3 3 8-8"/><path d="M20 12v7a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h9"/>', d.total, 'Soal dikerjakan') +
    kartu('<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="4"/>', d.total ? Math.round((d.benar / d.total) * 100) + '%' : '–', 'Akurasi') +
    kartu('<path d="M5 12l5 5L20 7"/>', angkaSkor(d.benar), 'Poin diperoleh');

  gambarGrafik();
  renderBerita();

  const topikTerdaftar = (nama) => Object.keys(TAKSONOMI).some((mapel) => !!cariTopikTax(mapel, nama));
  const topik = Object.entries(d.topik).filter(([nama, x]) => x.total >= 3 && topikTerdaftar(nama))
    .map(([nama, x]) => ({ nama, total: x.total, pct: Math.round((x.benar / x.total) * 100) }))
    .sort((a, b) => a.pct - b.pct || b.total - a.total);
  const kp = $('kartu-perkuat');
  if (!topik.length) {
    kp.innerHTML = '<h2>Perlu diperkuat</h2><p class="muted">Kerjakan minimal 3 soal di satu topik, nanti topik yang paling perlu diperkuat muncul di sini.</p>';
    return;
  }
  const lemah = topik[0];
  const rr = Riwayat.ambil().slice().reverse().find((x) => x && x.topik === lemah.nama);
  const mapel = rr && rr.mapel ? namaMapel(rr.mapel) : '';
  const pr = lemah.pct < 50 ? ['tinggi', 'Prioritas tinggi'] : lemah.pct < 75 ? ['sedang', 'Prioritas sedang'] : ['baik', 'Cukup baik'];
  kp.innerHTML = `<div class="focus-top"><div><h3 class="focus-title">${esc(lemah.nama)}</h3></div><span class="priority-pill priority-${pr[0]}">${pr[1]}</span></div>
    <div class="focus-meta">${mapel ? `<span>${esc(mapel)}</span>` : ''}<span>${lemah.pct}% akurat</span><span>${lemah.total} soal dikerjakan</span></div>
    <div class="progress"><div class="progress-bar" style="width:${lemah.pct}%"></div></div>
    ${(() => { const rc = rincianSubTopik(lemah.nama, rr && rr.mapel); const f = rc && rc.subs.find((x) => x.k === 'perlu' || x.k === 'sedang'); return f ? `<p class="rek-catatan" style="margin:8px 0 0"><b>${esc(f.n.nama)}</b> (${f.u.acc}%)</p>` : ''; })()}
    <button type="button" class="btn btn-primary btn-kecil" data-latihan="${esc(lemah.nama)}" style="margin-top:8px">Latihan 5 Soal</button>
    <p class="muted" style="margin:10px 0 0">Klik kartu ini untuk rekomendasi lengkap &rsaquo;</p>`;
}
$('grafik').addEventListener('click', (e) => { if (e.target.closest('[data-qa="latihan"]')) mulaiMode('latihan'); });
$('gr-periode').addEventListener('click', (e) => { const b = e.target.closest('button[data-p]'); if (!b) return; grafikState.p = b.dataset.p; document.querySelectorAll('#gr-periode button').forEach((x) => x.setAttribute('aria-pressed', String(x === b))); gambarGrafik(); });
$('gr-metrik').addEventListener('click', (e) => { const b = e.target.closest('button[data-m]'); if (!b) return; grafikState.m = b.dataset.m; document.querySelectorAll('#gr-metrik button').forEach((x) => x.setAttribute('aria-pressed', String(x === b))); gambarGrafik(); });
$('mulai-belajar').addEventListener('click', (e) => {
  const b = e.target.closest('[data-qa]'); if (!b) return;
  if (b.dataset.qa === 'bank') tampil('bank');
  else if (b.dataset.qa === 'tryout') tampil('tryout');
  else mulaiMode('latihan');
});
$('btn-kembali-tryout')?.addEventListener('click', () => tampil('setup'));
$('dash-avatar').addEventListener('click', () => { renderProfil(!ProfilApp.ambil()); tampil('profil'); });
$('dash-pengaturan')?.addEventListener('click', () => { renderPengaturan(); tampil('pengaturan'); });
$('dash-pengaturan-mobile')?.addEventListener('click', () => { renderPengaturan(); tampil('pengaturan'); });
var _rsz = null;
window.addEventListener('resize', () => { clearTimeout(_rsz); _rsz = setTimeout(() => { if (!$('menu').hidden) gambarGrafik(); }, 150); });
$('kartu-ringkasan').addEventListener('click', () => renderStatistik());
$('kartu-hitung').addEventListener('click', () => {
  openCountdown();
});
$('kartu-hitung').addEventListener('keydown', (e) => {
  if (e.key === 'Enter' || e.key === ' ') {
    e.preventDefault();
    openCountdown();
  }
});
$('btn-tutup-hitung').addEventListener('click', closeCountdown);
document.addEventListener('keydown', (e) => { if (e.key === 'Escape') closeCountdown(); });
$('btn-kembali-rek').addEventListener('click', () => tampil('menu'));
$('isi-rekomendasi').addEventListener('click', (e) => {
  const sb = e.target.closest('button[data-rek-sub]');
  if (sb) return latihanSubtopik(sb.dataset.rekSub);
  const b = e.target.closest('button[data-latihan]');
  if (b) latihanTopik(b.dataset.latihan);
});

// Mulai latihan 5 soal dari satu topik, langsung tanpa membuka halaman atur latihan
function latihanTopik(nama) {
  const setRadio = (nm, v) => { const el = document.querySelector(`input[name="${nm}"][value="${v}"]`); if (el) el.checked = true; };
  setRadio('sumber', 'semua');
  setRadio('mapel', 'semua');
  setRadio('mode', 'latihan');
  setRadio('jumlah', '5');
  document.querySelectorAll('#pilih-level input').forEach((i) => (i.checked = true));
  buatTopik();
  document.querySelectorAll('#pilih-topik input[data-tp]').forEach((i) => (i.checked = i.value === nama));
  hitungSoal();
  if (soalTerfilter().length) { window._tanpaRekam = true; mulai(); }
  else tampil('setup');
}
$('kartu-perkuat').addEventListener('click', (e) => {
  const b = e.target.closest('button[data-latihan]');
  if (b) return latihanTopik(b.dataset.latihan);
  renderRekomendasi();
  tampil('rekomendasi');
});

// ---------- Berita UTBK (dari /api/berita di Vercel), dengan cache ----------
function fmtTglBerita(s) {
  const d = new Date(s);
  return isNaN(d) ? s : d.toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' });
}
var _berita = { t: 0, data: null, p: null, gagal: 0 };
var BERITA_TTL = 15 * 60 * 1000;
var _beritaRefreshMulai = 0;
function jedaAnimasiRefresh() { const sisa = 700 - (Date.now() - _beritaRefreshMulai); return sisa > 0 ? new Promise((resolve) => setTimeout(resolve, sisa)) : Promise.resolve(); }
try { const c = JSON.parse(sessionStorage.getItem('neon_berita')); if (c && Array.isArray(c.data)) { _berita.t = c.t; _berita.data = c.data; } } catch (e) {}
function tampilBerita(basi) {
  const el = $('kartu-berita');
  el.innerHTML = `<div class="berita-aksi"><h2 style="margin:0">Berita Pendidikan Terbaru</h2><button type="button" class="berita-refresh" data-berita="muat" aria-label="Perbarui berita" title="Perbarui berita"><svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M20 7v5h-5M4 17v-5h5"/><path d="M5.6 9a7 7 0 0 1 11.7-2L20 12M4 12l2.7 5a7 7 0 0 0 11.7-2"/></svg></button></div>
    ${basi ? '<p class="muted">Gagal memperbarui, menampilkan berita tersimpan.</p>' : ''}
    <div class="daftar-berita">${_berita.data.slice(0, 5).map((b) => `<article class="news-item"><span class="news-dot" aria-hidden="true"></span><div class="news-body"><h4 class="news-title"><a href="${esc(b.link)}" target="_blank" rel="noopener">${esc(b.judul)}</a></h4><p class="news-meta">${esc(b.sumber || '')}${b.tanggal ? ' · ' + esc(fmtTglBerita(b.tanggal)) : ''}</p></div></article>`).join('')}</div>
    <p class="muted" style="margin:10px 0 0;font-size:.82rem">Berita dari media, bukan pengumuman resmi. Info resmi ada di <a href="https://portal.snpmb.id" target="_blank" rel="noopener">portal SNPMB</a>.</p>`;
}
const BERITA_API_CADANGAN = 'https://id.nalarine.workers.dev/api/berita';
async function ambilBeritaDariServer() {
  const endpoint = [];
  if (location.protocol === 'http:' || location.protocol === 'https:') endpoint.push('/api/berita');
  endpoint.push(BERITA_API_CADANGAN);
  let errorTerakhir;
  for (const url of [...new Set(endpoint)]) {
    try {
      const response = await fetch(url, { cache: 'no-store' });
      if (!response.ok) throw new Error('HTTP ' + response.status);
      const data = await response.json();
      if (!Array.isArray(data) || !data.length) throw new Error('Data berita tidak valid');
      return data;
    } catch (e) {
      errorTerakhir = e;
    }
  }
  throw errorTerakhir || new Error('Server berita tidak dapat dijangkau');
}
function renderBerita(paksa) {
  const el = $('kartu-berita');
  if (_berita.p) return _berita.p;
  if (!paksa && _berita.data && Date.now() - _berita.t < BERITA_TTL) { tampilBerita(); return Promise.resolve(); }
  if (!paksa && !_berita.data && Date.now() - _berita.gagal < 60000) { el.innerHTML = '<h2>Berita Pendidikan Terbaru</h2><p class="muted">Berita belum bisa dimuat.</p><button type="button" class="btn btn-secondary btn-kecil" data-berita="muat">Coba lagi</button>'; return Promise.resolve(); }
  if (!_berita.data) el.innerHTML = '<h2>Berita Pendidikan Terbaru</h2><p class="muted">Memuat berita...</p>';
  _berita.p = ambilBeritaDariServer()
    .then(async (data) => {
      if (_beritaRefreshMulai) await jedaAnimasiRefresh();
      _berita.data = data; _berita.t = Date.now(); _berita.gagal = 0;
      try { sessionStorage.setItem('neon_berita', JSON.stringify({ t: _berita.t, data })); } catch (e) {}
      tampilBerita();
    })
    .catch(async () => {
      if (_beritaRefreshMulai) await jedaAnimasiRefresh();
      _berita.gagal = Date.now();
      if (_berita.data) tampilBerita(true);
      else el.innerHTML = '<h2>Berita Pendidikan Terbaru</h2><p class="muted">Berita belum bisa dimuat dari server. Periksa koneksi internet, lalu coba lagi.</p><button type="button" class="btn btn-secondary btn-kecil" data-berita="muat">Coba lagi</button>';
    })
    .finally(() => { _berita.p = null; });
  return _berita.p;
}
$('kartu-berita').addEventListener('click', (e) => { const btn = e.target.closest('[data-berita="muat"]'); if (btn) { e.stopPropagation(); _beritaRefreshMulai = Date.now(); btn.classList.add('is-loading'); btn.setAttribute('aria-busy', 'true'); renderBerita(true); } });

// ---------- Hitung mundur (overlay animasi) ----------
let timerHitung = null;
function setAngka(id, v) {
  const el = $(id);
  const t = String(v).padStart(2, '0');
  if (el.textContent !== t) {
    el.textContent = t;
    el.classList.remove('tick');
    void el.offsetWidth; // memulai ulang animasi
    el.classList.add('tick');
  }
}
function updateCountdown(iso) {
  const target = new Date(iso + 'T00:00:00');
  const diff = target - new Date();
  const pesan = $('cd-pesan');
  if (diff <= 0) {
    ['cd-d', 'cd-h', 'cd-m', 'cd-s'].forEach((id) => setAngka(id, 0));
    pesan.textContent = 'UTBK sedang berlangsung. Semangat!';
    return;
  }
  const d = Math.floor(diff / 86400000);
  const hh = Math.floor((diff % 86400000) / 3600000);
  const mm = Math.floor((diff % 3600000) / 60000);
  const ss = Math.floor((diff % 60000) / 1000);
  setAngka('cd-d', d);
  setAngka('cd-h', hh);
  setAngka('cd-m', mm);
  setAngka('cd-s', ss);
  pesan.textContent = 'Setiap hari latihan berarti. Terus semangat!' + (jadwalBerikutnya().status === 'resmi' ? '' : ' Jadwal resmi dari SNPMB belum diumumkan, tanggal ini masih perkiraan.');
}
function openCountdown() {
  const jd = jadwalBerikutnya();
  $('cd-tgl').textContent = ketJadwal(jd);
  $('overlay-hitung').hidden = false;
  updateCountdown(jd.mulai);
  clearInterval(timerHitung);
  timerHitung = setInterval(() => updateCountdown(jadwalBerikutnya().mulai), 1000);
}
function closeCountdown() {
  clearInterval(timerHitung);
  timerHitung = null;
  $('overlay-hitung').hidden = true;
}

// ---------- Rincian subtopik untuk satu topik (dipakai kartu rekomendasi dan beranda) ----------
var LABEL_REK_SUB = { perlu: 'Perlu penguatan', sedang: 'Berkembang', data: 'Belum cukup data', dikuasai: 'Dikuasai', belum: 'Belum dikerjakan', kosong: 'Belum ada soal' };
function rincianSubTopik(nama, mapel) {
  const M = window._mt && window._mt();
  if (!M) return null;
  M.reset();
  const node = Object.keys(M.idx).map((k) => M.idx[k]).find((n) => n.type === 'topik' && n.nama === nama && (!mapel || n.s === mapel));
  if (!node || !node.t.sub.length) return null;
  const urut = { perlu: 0, sedang: 1, data: 2, belum: 3, kosong: 4, dikuasai: 5 };
  const subs = node.t.sub.map((sb) => {
    const n = M.idx[sb.id], u = M.ukur(n);
    const k = !u.soal ? 'kosong' : !u.n ? 'belum' : (u.status === 'sedang' && u.n < M.K.MIN_PERLU) ? 'data' : u.status;
    return { n, u, k };
  }).sort((a, b) => urut[a.k] - urut[b.k] || (a.u.acc ?? 101) - (b.u.acc ?? 101) || a.n.nama.localeCompare(b.n.nama));
  return { node, subs, tercatat: subs.reduce((t, x) => t + x.u.n, 0), K: M.K };
}
function fokusSubHTML(rc) {
  const lemah = rc.subs.find((x) => x.k === 'perlu') || rc.subs.find((x) => x.k === 'sedang') || rc.subs.find((x) => x.k === 'data');
  if (lemah) {
    const kal = lemah.k === 'perlu' ? 'Paling perlu diperkuat' : lemah.k === 'sedang' ? 'Perlu latihan lagi' : 'Mulai terlihat, tapi datanya masih sedikit';
    return `<p class="rek-fokus st-${lemah.k === 'data' ? 'belum' : lemah.k}"><b>${kal}:</b> ${esc(lemah.n.nama)}. Akurasi ${lemah.u.acc}% (${lemah.u.b} dari ${lemah.u.n} percobaan).</p>`;
  }
  if (rc.subs.some((x) => x.k === 'dikuasai') && !rc.subs.some((x) => x.k === 'belum')) return '<p class="rek-fokus st-dikuasai">Semua subtopik yang punya soal sudah dikuasai.</p>';
  const baru = rc.subs.find((x) => x.k === 'belum');
  if (baru) return `<p class="rek-fokus">Belum ada data subtopik. Mulai dari <b>${esc(baru.n.nama)}</b>.</p>`;
  return '';
}
function subTopikRekHTML(r) {
  const rc = rincianSubTopik(r.nama, r.mapel);
  if (!rc) return '';
  const adaData = rc.subs.some((x) => x.u.n > 0);
  const baris = rc.subs.map(({ n, u, k }) => `<li class="rek-sub">
      <div class="rek-sub-top"><span class="rek-sub-nama">${esc(n.nama)}</span><span class="mt-badge st-${k}">${LABEL_REK_SUB[k]}</span></div>
      ${u.n ? `<div class="rek-sub-bar"><div class="kem-bar" aria-hidden="true"><i class="st-${k}" style="width:${Math.max(2, u.acc)}%"></i></div><strong>${u.acc}%</strong></div>` : ''}
      <div class="rek-sub-meta">${u.soal ? `<button type="button" class="btn btn-secondary btn-kecil" data-rek-sub="${esc(n.id)}" aria-label="Latihan ${esc(n.nama)}">Latih</button>` : ''}</div>
    </li>`).join('');
  return fokusSubHTML(rc) + `<details class="rek-subs"><summary>Rincian ${rc.subs.length} subtopik</summary><ul class="rek-sublist">${baris}</ul></details>`;
}
// Latihan langsung untuk satu subtopik: filter dipertahankan sampai sesi selesai dibuat.
async function latihanSubtopik(id) {
  const M = window._mt && window._mt();
  if (!M) return;
  M.mulai(id);
  const setRadio = (nm, v) => { const el = document.querySelector(`input[name="${nm}"][value="${v}"]`); if (el) el.checked = true; };
  setRadio('mode', 'latihan'); setRadio('jumlah', '5');
  document.querySelectorAll('#pilih-level input').forEach((i) => (i.checked = true));
  window._subAktif = id;
  hitungSoal();
  try {
    if (soalTerfilter().length) {
      window._tanpaRekam = true;
      await mulai();
    }
  } finally {
    window._subAktif = null;
    const si = $('sub-info'); if (si) si.hidden = true;
  }
}
// ---------- Rekomendasi belajar (dari statistik) ----------
function renderRekomendasi() {
  const d = Penyimpanan.ambil();
  const semua = [...new Set([...SOAL, ...BankSoal.ambil()])];
  const mapelDari = {};
  semua.forEach((s) => { if (!mapelDari[namaTopikResmi(s)]) mapelDari[namaTopikResmi(s)] = s.mataPelajaran; });
  const daftar = [...new Set(semua.map(namaTopikResmi))].map((nama) => {
    const x = d.topik[nama] || { total: 0, benar: 0 };
    const pct = x.total ? Math.round((x.benar / x.total) * 100) : null;
    let kat, judul, urut;
    if (x.total === 0) {
      kat = 'belum'; judul = 'Belum pernah dilatih'; urut = 2;
    } else if (x.total < 3) {
      kat = 'sedikit'; judul = 'Data masih sedikit'; urut = 3;
    } else if (pct < 60) {
      kat = 'tinggi'; judul = 'Prioritas tinggi'; urut = 0;
    } else if (pct < 80) {
      kat = 'sedang'; judul = 'Perlu latihan'; urut = 1;
    } else {
      kat = 'baik'; judul = 'Sudah baik'; urut = 4;
    }
    return { nama, mapel: mapelDari[nama] || '', total: x.total, pct, kat, judul, urut };
  }).sort((a, b) => a.urut - b.urut || (a.pct ?? 0) - (b.pct ?? 0));

  const jml = (...k) => daftar.filter((r) => k.includes(r.kat)).length;
  const metrik = (label, value, tone) => `<div class="rek-metric rek-metric-${tone}">
      <span>${label}</span><strong>${value}</strong>
    </div>`;
  const kartu = (r) => `<article class="kartu-rek kat-${r.kat}">
      <div class="rek-card-head">
        <span class="rek-status rek-status-${r.kat}">${esc(r.judul)}</span>
        <span class="rek-mapel" title="${esc(namaMapel(r.mapel))}">${esc(namaMapel(r.mapel) || '-')}</span>
      </div>
      <h2 class="rek-topic-title">${esc(r.nama)}</h2>
      ${r.total ? `<div class="rek-performance">
          <div class="rek-performance-head"><span>Akurasi latihan</span><strong>${r.pct}%</strong></div>
          <div class="rek-progress" role="img" aria-label="Akurasi ${r.pct} persen"><i style="width:${r.pct}%;background:${warnaLevel(r.pct)}"></i></div>
          <div class="rek-performance-foot"><span>${r.total} soal dikerjakan</span></div>
        </div>` : `<div class="rek-no-data"><strong>Belum ada latihan</strong><span>Topik ini belum memiliki riwayat pengerjaan.</span></div>`}
      <div class="rek-card-detail">${subTopikRekHTML(r)}</div>
      <button type="button" class="rek-main-action" data-latihan="${esc(r.nama)}">
        Latihan 5 soal
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14m-6-6 6 6-6 6"/></svg>
      </button>
    </article>`;

  $('isi-rekomendasi').innerHTML =
    `<section class="rek-overview" aria-label="Ringkasan rekomendasi">
      ${metrik('Prioritas tinggi', jml('tinggi'), 'urgent')}
      ${metrik('Perlu latihan', jml('sedang'), 'medium')}
      ${metrik('Data kurang', jml('belum', 'sedikit'), 'limited')}
      ${metrik('Sudah baik', jml('baik'), 'good')}
    </section>
    <div class="rek-list-heading">
      <div><h2>Topik yang perlu diperhatikan</h2><p>Disusun dari kebutuhan latihan tertinggi ke terendah.</p></div>
      <span>${daftar.length} topik</span>
    </div>
    ${daftar.length ? `<div class="rek-grid">${daftar.map(kartu).join('')}</div>` : `<div class="rek-empty"><strong>Belum ada topik untuk ditampilkan</strong><p>Tambahkan soal ke bank atau tunggu soal bawaan selesai dimuat.</p></div>`}`;
}

// ---------- Profil publik (#/u/username) ----------
async function tampilPublik(u) {
  tampil('publik');
  const el = $('isi-publik');
  el.innerHTML = '<p class="muted">Memuat profil...</p>';
  try {
    const p = await rest('rpc/profil_publik', { method: 'POST', body: { p_username: u } });
    if (!p) {
      el.innerHTML = '<h2>Profil tidak ditemukan</h2><p class="muted">Profil ini tidak ada atau masih privat.</p>';
      return;
    }
    let statistikHTML = '';
    const s = p.statistik;
    if (s && s.total) {
      const akurasi = Math.round((s.benar / s.total) * 100);
      const topik = Object.entries(s.topik || {}).filter(([, x]) => x.total).sort((a, b) => b[1].benar / b[1].total - a[1].benar / a[1].total || b[1].total - a[1].total);
      const tile = (t, v) => `<div class="stat-tile"><span>${t}</span><strong>${v}</strong></div>`;
      statistikHTML = `<div class="ringkasan-bank" style="grid-template-columns:repeat(3,minmax(0,1fr));margin:18px 0">${tile('Soal dikerjakan', s.total)}${tile('Akurasi', akurasi + '%')}${tile('Topik dilatih', topik.length)}</div>
        <p class="label" style="margin-top:0">Kemampuan per topik</p>
        ${topik.slice(0, 10).map(([nama, x]) => { const pct = Math.round((x.benar / x.total) * 100); return `<div class="hbar"><span class="nm" title="${esc(nama)}">${esc(nama)}</span><div class="tr"><div class="fl ${pct < 50 ? 'lv-rendah' : pct < 75 ? 'lv-sedang' : 'lv-tinggi'}" style="width:${Math.max(2, pct)}%"></div></div><span class="nilai">${pct}% <span class="muted">· ${x.total}</span></span></div>`; }).join('')}`;
    } else if (s) {
      statistikHTML = '<div class="state-kosong" style="margin-top:18px"><strong>Belum ada data latihan</strong></div>';
    }
    el.innerHTML = `<div class="pub-hero"><div class="avatar">${esc(p.nama.charAt(0).toUpperCase())}</div>
        <div style="min-width:0"><h2 style="margin:0;color:#fff">${esc(p.nama)}</h2><p style="margin:0;opacity:.8">@${esc(p.username)}</p></div></div>
      ${p.deskripsi ? `<p style="margin:16px 0 0">${esc(p.deskripsi)}</p>` : ''}
      ${statistikHTML}`;
  } catch (e) {
    el.innerHTML = '<h2>Profil belum bisa dimuat</h2><p class="muted">Pastikan koneksi internet aktif, lalu coba lagi.</p>';
  }
}
function cekHashPublik() {
  const m = location.hash.match(/^#\/u\/([a-z0-9_]{3,20})$/);
  if (m) tampilPublik(m[1]);
}
$('btn-kembali-publik').addEventListener('click', () => {
  history.replaceState(null, '', location.pathname);
  tampil('menu');
});

// ---------- Pengaturan: latihan default, profil publik, hapus akun ----------
function terapkanDefaultSetup() {
  const p = PengaturanApp.ambil();
  // Setiap masuk kembali ke Atur Latihan, pulihkan konfigurasi default.
  const mode = p.modeDefault || 'latihan';
  const jml = String(p.jumlahDefault || '5');
  const mp = p.mapelDefault || 'semua';
  document.querySelectorAll('input[name="mode"]').forEach((i) => (i.checked = i.value === mode));
  const pilihJumlah = $('pilih-jumlah');
  pilihJumlah.value = ['5', '10', '15', '20', '25', '30', '35', '40', '45', '50', 'semua'].includes(jml) ? jml : '5';
  document.querySelectorAll('input[name="mapel"]').forEach((i) => (i.checked = i.value === mp));
}
$('pengaturan').addEventListener('change', (e) => {
  const t = e.target;
  if (t.id === 'pubatur-publik' || t.id === 'pubatur-statistik') {
    const prof = ProfilApp.ambil();
    if (!prof) {
      alert('Buat profil dulu di halaman Profil dan akun.');
      t.checked = false;
      return;
    }
    const publik = $('pubatur-publik').checked;
    if (publik && !prof.username) {
      alert('Isi username dulu di halaman profil supaya profil publik bisa dibuka.');
      $('pubatur-publik').checked = false;
      return;
    }
    ProfilApp.simpan({ ...prof, publik, tampilkanStatistik: $('pubatur-statistik').checked });
    if (AkunApp.sesi()) {
      pushProfil().catch((err) => alert('Belum tersimpan ke akun: ' + err.message));
    }
  }
});
$('btn-hapus-buka').addEventListener('click', () => { $('blok-hapus').hidden = false; });
$('hapus-konfirmasi').addEventListener('input', (e) => {
  $('btn-hapus-final').disabled = e.target.value.trim().toUpperCase() !== 'HAPUS';
});
$('btn-hapus-final').addEventListener('click', hapusAkunDanData);
async function hapusAkunDanData() {
  const pesan = $('pesan-hapus');
  const s = AkunApp.sesi();
  $('btn-hapus-final').disabled = true;
  if (s) {
    try {
      await rest('rpc/hapus_akun', { method: 'POST', body: {} });
    } catch (e) {
      $('btn-hapus-final').disabled = false;
      pesan.textContent = 'Akun belum bisa dihapus: ' + e.message + '. Data di perangkat ini belum dihapus.';
      pesan.className = 'pesan err';
      return;
    }
  }
  ['utbk_testing_stats', 'utbk_bank_custom', 'utbk_bank_folder', 'utbk_pilihan_stat', 'utbk_riwayat', 'utbk_riwayat_sesi', 'utbk_sesi_dimigrasi', 'utbk_pemilik',
    'utbk_pengaturan', 'utbk_profil', 'utbk_avatar', 'utbk_sesi'].forEach((k) => localStorage.removeItem(k));
  alert('Akun dan data kamu sudah dihapus.');
  location.href = location.pathname;
}

// ---------- Profil ----------
const PROFIL_STATUS = [
  ['', 'Pilih status'], ['smp', 'SMP'], ['sma10', 'SMA/SMK kelas 10'], ['sma11', 'SMA/SMK kelas 11'],
  ['sma12', 'SMA/SMK kelas 12'], ['lulus', 'Gap year'], ['mahasiswa', 'Mahasiswa'], ['alumni', 'Alumni'], ['lainnya', 'Lainnya']
];
const PROFIL_JURUSAN = [['', 'Belum dipilih'], ['IPA', 'IPA'], ['IPS', 'IPS'], ['Bahasa', 'Bahasa'], ['SMK', 'SMK'], ['Lainnya', 'Lainnya']];
function labelStatus(v) { const o = PROFIL_STATUS.find((x) => x[0] === v); return o ? o[1] : '-'; }
function umurDari(iso) {
  const t = new Date(iso + 'T00:00:00');
  const now = new Date();
  let u = now.getFullYear() - t.getFullYear();
  const m = now.getMonth() - t.getMonth();
  if (m < 0 || (m === 0 && now.getDate() < t.getDate())) u--;
  return u;
}
function formatTgl(iso) {
  return new Date(iso + 'T00:00:00').toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' });
}
const LOGO_GOOGLE = '<svg viewBox="0 0 48 48" aria-hidden="true"><path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"/><path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"/><path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"/><path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"/></svg>';
function akunHTML(sesi) {
  if (sesi) {
    return `<div class="akun-box">
      <p class="muted" style="margin:0">Masuk sebagai <strong>${esc(sesi.email)}</strong>. Data kamu tersimpan di akun dan ikut ke perangkat lain.</p>
      <div class="aksi aksi-kiri"><button class="btn btn-secondary btn-kecil" data-akun="keluar">Keluar</button></div>
    </div>`;
  }
  return `<div class="akun-box">
    <p class="label">Masuk</p>
    <p class="muted">Masuk dengan akun Google supaya data tersimpan dan bisa dipakai di perangkat lain. Tanpa kata sandi.</p>
    <button class="btn-google" data-akun="google">${LOGO_GOOGLE}<span>Lanjutkan dengan Google</span></button>
    <details class="opsi-email">
      <summary>Atau pakai email dan kata sandi</summary>
      <input class="input" type="email" id="ak-email" placeholder="Email">
      <input class="input" type="password" id="ak-pass" placeholder="Kata sandi (minimal 6 karakter)" style="margin-top:8px">
      <div class="aksi aksi-kiri">
        <button class="btn btn-primary btn-kecil" data-akun="masuk">Masuk</button>
        <button class="btn btn-secondary btn-kecil" data-akun="daftar">Daftar</button>
      </div>
    </details>
    <p class="pesan" id="pesan-akun"></p>
  </div>`;
}
$('kartu-profil').addEventListener('click', (e) => {
  const b = e.target.closest('[data-av],[data-av-galeri],[data-av-hapus]');
  if (!b) return;
  if (b.dataset.av) simpanAvatar({ tipe: 'preset', id: b.dataset.av });
  else if (b.dataset.avGaleri) $('pf-foto').click();
  else simpanAvatar(null);
});
function buatComboboxProfilHTML(id, placeholder, disabled = false) {
  const menuId = id + '-options';
  return `<div class="pf-combobox">
    <input class="input pf-combobox-input" id="${id}" autocomplete="off" placeholder="${esc(placeholder)}" ${disabled ? 'disabled' : ''} role="combobox" aria-autocomplete="list" aria-haspopup="listbox" aria-expanded="false" aria-controls="${menuId}" data-pf-combobox>
    <div class="pf-combobox-menu" id="${menuId}" role="listbox" hidden></div>
  </div>`;
}
function tampilkanOpsiComboboxProfil(input, paksaBuka) {
  if (!input) return;
  const menu = $(input.id + '-options');
  if (!menu) return;
  const semua = Array.isArray(input._pfOptions) ? input._pfOptions : [];
  const q = input.value.trim().toLocaleLowerCase('id-ID');
  const hasil = semua.filter((item) => !q || item.toLocaleLowerCase('id-ID').includes(q)).slice(0, q ? 60 : 32);
  menu.innerHTML = hasil.length ? hasil.map((item, index) => {
    const selected = item === input.value.trim();
    return `<button type="button" class="pf-combobox-option" id="${input.id}-option-${index}" role="option" aria-selected="${selected ? 'true' : 'false'}" data-pf-option-value="${esc(item)}">
      <span>${esc(item)}</span>
      <svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3.5 8.3 6.4 11l6.1-6" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" ${selected ? '' : 'opacity="0"'}/></svg>
    </button>`;
  }).join('') : '<div class="pf-combobox-empty">Tidak ada pilihan yang cocok</div>';
  const buka = !!paksaBuka && !input.disabled;
  menu.hidden = !buka;
  input.setAttribute('aria-expanded', String(buka));
  if (!buka) {
    input.removeAttribute('aria-activedescendant');
    delete input.dataset.pfActiveIndex;
  }
}
function pasangOpsiComboboxProfil(id, options) {
  const input = $(id);
  if (!input) return;
  input._pfOptions = Array.from(new Set((options || []).map((value) => String(value || '').trim()).filter(Boolean)));
  tampilkanOpsiComboboxProfil(input, document.activeElement === input);
}
function tutupComboboxProfil() {
  document.querySelectorAll('#kartu-profil [data-pf-combobox]').forEach((input) => tampilkanOpsiComboboxProfil(input, false));
}
function pasangInteraksiComboboxProfil() {
  const root = $('kartu-profil');
  if (!root || root.dataset.pfComboReady) return;
  root.dataset.pfComboReady = '1';
  root.addEventListener('focusin', (e) => {
    const input = e.target.closest('[data-pf-combobox]');
    if (input) tampilkanOpsiComboboxProfil(input, true);
  });
  root.addEventListener('input', (e) => {
    const input = e.target.closest('[data-pf-combobox]');
    if (input) tampilkanOpsiComboboxProfil(input, true);
  });
  root.addEventListener('keydown', (e) => {
    const input = e.target.closest('[data-pf-combobox]');
    if (!input) return;
    const menu = $(input.id + '-options');
    if (!menu) return;
    if (e.key === 'Escape') {
      tampilkanOpsiComboboxProfil(input, false);
      return;
    }
    if (!['ArrowDown', 'ArrowUp', 'Enter'].includes(e.key)) return;
    if (menu.hidden && (e.key === 'ArrowDown' || e.key === 'ArrowUp')) tampilkanOpsiComboboxProfil(input, true);
    const options = Array.from(menu.querySelectorAll('[data-pf-option-value]'));
    if (!options.length) return;
    let index = Number(input.dataset.pfActiveIndex);
    if (!Number.isInteger(index)) index = -1;
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      index = e.key === 'ArrowDown' ? Math.min(index + 1, options.length - 1) : Math.max(index - 1, 0);
      input.dataset.pfActiveIndex = String(index);
      options.forEach((button, i) => button.classList.toggle('is-active', i === index));
      if (options[index]) {
        input.setAttribute('aria-activedescendant', options[index].id);
        options[index].scrollIntoView({ block: 'nearest' });
      }
    } else if (e.key === 'Enter' && index >= 0 && options[index]) {
      e.preventDefault();
      options[index].click();
    }
  });
  root.addEventListener('click', (e) => {
    const option = e.target.closest('[data-pf-option-value]');
    if (option) {
      const menu = option.closest('[role="listbox"]');
      const input = menu && root.querySelector('[data-pf-combobox][aria-controls="' + menu.id + '"]');
      if (input) {
        input.focus({ preventScroll: true });
        input.value = option.dataset.pfOptionValue || '';
        input.dispatchEvent(new Event('input', { bubbles: true }));
        input.dispatchEvent(new Event('change', { bubbles: true }));
        tampilkanOpsiComboboxProfil(input, false);
      }
      return;
    }
    if (!e.target.closest('.pf-combobox')) tutupComboboxProfil();
  });
}
function htmlBidangAkademik(p, status) {
  const v = (k) => (p && p[k] ? esc(p[k]) : '');
  const fld = (lab, html, full) => `<div${full ? ' class="full"' : ''}><p class="label">${lab}</p>${html}</div>`;
  if (status === 'mahasiswa' || status === 'alumni') {
    return `
      <div class="full"><p class="label">Perguruan tinggi *</p>${buatComboboxProfilHTML('pf-kampus', 'Ketik nama universitas atau institut...')}<input type="hidden" id="pf-kampus-npsn"></div>
      <div class="full"><p class="label">Program studi *</p>${buatComboboxProfilHTML('pf-prodi', 'Pilih perguruan tinggi terlebih dahulu', true)}<input type="hidden" id="pf-prodi-id"></div>
      <div><p class="label">Angkatan</p><input class="input" type="number" id="pf-angkatan" min="1950" max="${new Date().getFullYear()}" inputmode="numeric"  value="${v('angkatan')}"></div>`;
  }
  return `
    ${fld('Sekolah (SMA/SMK)', `<input class="input" id="pf-sekolah" maxlength="80"  value="${v('sekolah')}">`)}
    ${fld('Jurusan sekolah (opsional)', `<select class="input" id="pf-jurusan">${(PROFIL_JURUSAN || []).map(([val, lab]) => `<option value="${val}" ${p && p.jurusan === val ? 'selected' : ''}>${lab}</option>`).join('')}</select>`)}
    ${fld('Target PTN dan prodi (opsional)', `<input class="input" id="pf-target" maxlength="120"  value="${v('target')}">`)}`;
}
$('kartu-profil').addEventListener('change', async (e) => {
  if (e.target.id !== 'pf-foto') return;
  const f = e.target.files[0], pesan = $('pesan-avatar');
  e.target.value = '';
  if (!f) return;
  pesan.className = 'pesan err';
  if (!f.type.startsWith('image/') || f.size > 15 * 1024 * 1024) { pesan.textContent = 'Pilih file gambar (maksimal 15 MB).'; return; }
  try {
    const data = await ubahFotoJadiAvatar(f);
    if (!(await simpanAvatar({ tipe: 'foto', data }))) throw new Error('Penyimpanan browser penuh.');
    pesan.textContent = '';
  } catch (er) { pesan.textContent = er.message; }
});
let DATA_PERGURUAN_TINGGI = null;
let DATA_PROGRAM_STUDI = new Map();
let PETA_KAMPUS = new Map();
let PETA_PRODI = new Map();
let soalPaketTarget = null;
let paketSoalAktif = null;
let daftarSoalPaketAktif = [];
function teksKampus(k) { return k.nama_pt; }
function teksProdi(p) { return `${p.nm_prodi} — ${p.nm_jenj_didik || 'Jenjang tidak diketahui'}`; }
async function muatKampusProfil() {
  if (DATA_PERGURUAN_TINGGI) return DATA_PERGURUAN_TINGGI;
  // Filter jenis perguruan tinggi di server agar perangkat tidak perlu mengunduh
  // seluruh 4.000+ institusi sebelum menampilkan pilihan kampus.
  const kampusIndonesia = await restSemua(
    'perguruan_tinggi?select=npsn,nama_pt,provinsi_pt,nm_bp&nm_bp=in.%28Universitas%2CInstitut%29&order=nama_pt.asc',
    500
  );
  if (!Array.isArray(kampusIndonesia)) {
    throw new Error('Respons daftar perguruan tinggi tidak valid.');
  }
  const namaKampusLuarNegeri = new Set([
    'Deakin University',
    'Georgetown University',
    "King's College London",
    'Lancaster University',
    'Western Sydney University'
  ]);
  const data = kampusIndonesia.filter((k) =>
    k && k.npsn && k.nama_pt &&
    ['Universitas', 'Institut'].includes(String(k.nm_bp || '').trim()) &&
    !namaKampusLuarNegeri.has(String(k.nama_pt).trim())
  );
  PETA_KAMPUS = new Map(data.map((k) => [teksKampus(k), k]));
  DATA_PERGURUAN_TINGGI = data;
  return data;
}
async function muatProdiProfil(npsn) {
  if (DATA_PROGRAM_STUDI.has(npsn)) return DATA_PROGRAM_STUDI.get(npsn);
  const data = await restSemua(`program_studi?select=id,npsn,nm_prodi,nm_jenj_didik&npsn=eq.${encodeURIComponent(npsn)}&order=nm_prodi.asc`);
  DATA_PROGRAM_STUDI.set(npsn, data);
  return data;
}
async function siapkanDropdownAkademik(p) {
  const kampusInput = $('pf-kampus');
  if (!kampusInput || !$('pf-prodi')) return;
  kampusInput.disabled = true; kampusInput.placeholder = 'Memuat daftar perguruan tinggi...';
  try {
    const kampus = await muatKampusProfil();
    pasangOpsiComboboxProfil('pf-kampus', kampus.map(teksKampus));
    kampusInput.disabled = false; kampusInput.placeholder = 'Ketik nama kampus atau provinsi...';
    if (p && p.perguruanTinggiNpsn) {
      const k = kampus.find((x) => x.npsn === p.perguruanTinggiNpsn);
      if (k) { kampusInput.value = teksKampus(k); $('pf-kampus-npsn').value = k.npsn; await isiPilihanProdi(k.npsn, p.programStudiId); }
    }
  } catch (e) {
    kampusInput.disabled = false; kampusInput.placeholder = 'Daftar kampus gagal dimuat. Coba buka ulang profil.';
    pesanProfil('Daftar perguruan tinggi belum bisa dimuat. Periksa koneksi lalu coba lagi.');
    console.error('Gagal memuat perguruan tinggi:', e);
  }
}
async function isiPilihanProdi(npsn, idTerpilih = '') {
  const input = $('pf-prodi'), id = $('pf-prodi-id');
  if (!input || !id) return;
  input.value = ''; id.value = ''; input._pfOptions = []; tampilkanOpsiComboboxProfil(input, false);
  input.disabled = true; input.placeholder = 'Memuat program studi...';
  try {
    const data = await muatProdiProfil(npsn);
    PETA_PRODI = new Map(data.map((p) => [teksProdi(p), p]));
    pasangOpsiComboboxProfil('pf-prodi', data.map(teksProdi));
    input.disabled = false; input.placeholder = data.length ? 'Ketik nama program studi...' : 'Belum ada program studi untuk kampus ini';
    if (idTerpilih) { const p = data.find((x) => String(x.id) === String(idTerpilih)); if (p) { input.value = teksProdi(p); id.value = String(p.id); } }
  } catch (e) {
    input.disabled = false; input.placeholder = 'Gagal memuat program studi. Coba pilih kampus lagi.';
    pesanProfil('Program studi gagal dimuat. Silakan coba pilih kampus kembali.');
    console.error('Gagal memuat program studi:', e);
  }
}
$('kartu-profil').addEventListener('input', (e) => {
  if (e.target.id !== 'pf-prodi') return;
  const prodi = PETA_PRODI.get(e.target.value.trim());
  const id = $('pf-prodi-id');
  if (id) id.value = prodi ? String(prodi.id) : '';
});
$('kartu-profil').addEventListener('change', async (e) => {
  if (e.target.id === 'pf-status') {
    const status = e.target.value;
    const p = ProfilApp.ambil() || {};
    const kategoriKampus = (x) => x === 'mahasiswa' || x === 'alumni';
    const gantiKategori = kategoriKampus(status) !== kategoriKampus(p.statusPendidikan);
    const dataAkademik = gantiKategori
      ? { ...p, sekolah: '', jurusan: '', target: '', perguruanTinggiNpsn: '', programStudiId: '' }
      : p;
    const fields = $('pf-akademik-fields');
    if (fields) fields.innerHTML = htmlBidangAkademik(dataAkademik, status);
    if (status === 'mahasiswa' || status === 'alumni') siapkanDropdownAkademik(dataAkademik);
    return;
  }
  if (e.target.id === 'pf-kampus') {
    const kampus = PETA_KAMPUS.get(e.target.value.trim());
    $('pf-kampus-npsn').value = kampus ? kampus.npsn : '';
    $('pf-prodi').value = ''; $('pf-prodi-id').value = ''; $('pf-prodi-list').innerHTML = '';
    $('pf-prodi').disabled = true; $('pf-prodi').placeholder = kampus ? 'Memuat program studi...' : 'Pilih kampus terlebih dahulu';
    if (kampus) await isiPilihanProdi(kampus.npsn);
  } else if (e.target.id === 'pf-prodi') {
    const prodi = PETA_PRODI.get(e.target.value.trim()); $('pf-prodi-id').value = prodi ? String(prodi.id) : '';
  }
});
function renderProfil(mengedit = false) {
  const p = ProfilApp.ambil();
  const sesi = AkunApp.sesi();
  const kartu = $('kartu-profil');
  const linkPublik = p && p.username ? `${location.origin}${location.pathname}#/u/${p.username}` : '';
  const akun = `<section class="pf-account-card full" aria-labelledby="pf-account-title">
    <header class="pf-section-head">
      <div><h2 id="pf-account-title">Akun</h2><p>Alamat masuk dan penyimpanan data belajarmu</p></div>
    </header>
    ${akunHTML(sesi)}
  </section>`;

  if (p && !mengedit) {
    const baris = (label, value) => `<div class="pf-detail-row"><dt>${label}</dt><dd>${value}</dd></div>`;
    const tgl = p.tanggalLahir ? `${esc(formatTgl(p.tanggalLahir))} · ${umurDari(p.tanggalLahir)} tahun` : '-';
    const mahasiswa = ['mahasiswa', 'alumni'].includes(p.statusPendidikan);
    const akademik = [
      baris('Status pendidikan', esc(labelStatus(p.statusPendidikan))),
      mahasiswa
        ? baris('Perguruan tinggi', esc(p.sekolah || '-')) + baris('Program studi', esc(p.jurusan || '-')) + baris('Angkatan', esc(p.angkatan || '-'))
        : baris('Sekolah', esc(p.sekolah || '-')) + baris('Jurusan sekolah', esc(p.jurusan || '-')) + baris('Target PTN dan prodi', esc(p.target || '-'))
    ].join('');
    kartu.innerHTML = `<div class="pf-page pf-page-view">
      <header class="pf-page-head">
        <div><p class="pf-eyebrow">Akun kamu</p><h1>Profil</h1><p>Identitas dan informasi akademik yang tersimpan di akunmu</p></div>
        <button class="btn btn-primary" type="button" data-profil="ubah">Ubah profil</button>
      </header>

      <section class="pf-overview" aria-labelledby="pf-overview-name">
        <div class="avatar pf-overview-avatar">${avatarIsi(p.nama)}</div>
        <div class="pf-overview-copy">
          <h2 id="pf-overview-name">${esc(p.nama)}</h2>
          <p class="pf-username">${esc(p.username ? '@' + p.username : labelStatus(p.statusPendidikan))}</p>
          ${p.deskripsi ? `<p class="pf-description">${esc(p.deskripsi)}</p>` : ''}
          <div class="pf-visibility-row">
            <span class="pf-visibility ${p.publik ? 'is-public' : 'is-private'}"><i aria-hidden="true"></i>${p.publik ? 'Profil publik' : 'Profil privat'}</span>
            ${p.publik && !p.tampilkanStatistik ? '<span class="pf-visibility-note">Statistik disembunyikan</span>' : ''}
          </div>
          ${p.publik && linkPublik ? `<a class="pf-public-link" href="${linkPublik}" target="_blank" rel="noopener">Buka halaman profil publik <span aria-hidden="true">↗</span></a>` : ''}
        </div>
      </section>

      <div class="pf-info-grid">
        <section class="pf-info-card" aria-labelledby="pf-academic-title">
          <header class="pf-section-head"><div><h2 id="pf-academic-title">Informasi akademik</h2><p>Jenjang dan tujuan pendidikan</p></div></header>
          <dl class="pf-details">${akademik}</dl>
        </section>
        <section class="pf-info-card" aria-labelledby="pf-personal-title">
          <header class="pf-section-head"><div><h2 id="pf-personal-title">Informasi pribadi</h2><p>Hanya terlihat olehmu</p></div></header>
          <dl class="pf-details">${baris('Tanggal lahir', tgl)}${baris('Kota domisili', esc(p.kota || '-'))}</dl>
        </section>
      </div>

      ${akun}
      <footer class="pf-page-foot">
        <button class="btn btn-secondary" type="button" data-profil="kembali">Kembali</button>
      </footer>
    </div>`;
    return;
  }

  const v = (k) => (p && p[k] ? esc(p[k]) : '');
  const hariIni = new Date().toISOString().slice(0, 10);
  const fld = (lab, html, full) => `<div class="pf-field${full ? ' full' : ''}"><p class="label">${lab}</p>${html}</div>`;
  const opt = (daftar, kunci) => daftar.map(([val, lab]) => `<option value="${val}" ${p && p[kunci] === val ? 'selected' : ''}>${lab}</option>`).join('');
  kartu.innerHTML = `<div class="pf-page pf-page-edit">
    <header class="pf-page-head">
      <div><p class="pf-eyebrow">Akun kamu</p><h1>${p ? 'Ubah profil' : 'Buat profil'}</h1><p>Perbarui identitas dan informasi pendidikanmu</p></div>
    </header>

    <div class="pf-edit-grid">
      <section class="pf-edit-card pf-edit-identity full" aria-labelledby="pf-edit-identity-title">
        <header class="pf-section-head"><div><h2 id="pf-edit-identity-title">Identitas</h2><p>Nama, username, dan foto yang tampil di akunmu</p></div></header>
        <div class="pf-identity-edit-layout">
          <div class="pf-avatar-editor">${pilihanAvatarHTML()}</div>
          <div class="pf-edit-fields">
            ${fld('Nama lengkap *', `<input class="input" id="pf-nama" maxlength="50" value="${v('nama')}">`)}
            ${fld('Username untuk link profil publik', `<input class="input" id="pf-username" maxlength="20" placeholder="Huruf kecil, angka, atau _ (3–20 karakter)" value="${v('username')}">`)}
            ${fld('Deskripsi singkat (opsional)', `<textarea class="input" id="pf-deskripsi" maxlength="300" rows="3">${v('deskripsi')}</textarea>`, true)}
          </div>
        </div>
      </section>

      <section class="pf-edit-card" aria-labelledby="pf-edit-academic-title">
        <header class="pf-section-head"><div><h2 id="pf-edit-academic-title">Informasi akademik</h2><p>Sesuaikan dengan status pendidikan sekarang</p></div></header>
        <div class="pf-edit-fields">
          ${fld('Status pendidikan sekarang *', `<select class="input" id="pf-status">${opt(PROFIL_STATUS, 'statusPendidikan')}</select>`)}
          <div class="pf-field-grid" id="pf-akademik-fields"></div>
        </div>
      </section>

      <section class="pf-edit-card" aria-labelledby="pf-edit-personal-title">
        <header class="pf-section-head"><div><h2 id="pf-edit-personal-title">Informasi pribadi dan privasi</h2><p>Atur informasi yang tersimpan dan dapat dilihat orang lain</p></div></header>
        <div class="pf-edit-fields">
          ${fld('Tanggal lahir', `<input class="input" type="date" id="pf-tgl" max="${hariIni}" value="${v('tanggalLahir')}">`)}
          ${fld('Kota domisili (opsional)', `<input class="input" id="pf-kota" maxlength="40" value="${v('kota')}">`)}
          <div class="pf-privacy-options">
            <p class="label">Privasi profil publik</p>
            <label class="pf-check-row"><input type="checkbox" id="pf-publik" ${p && p.publik ? 'checked' : ''}><span><b>Tampilkan profil di link publik</b><small>Orang lain dapat melihat halaman profil publikmu</small></span></label>
            <label class="pf-check-row"><input type="checkbox" id="pf-statistik" ${p && p.tampilkanStatistik ? 'checked' : ''}><span><b>Tampilkan statistik</b><small>Izinkan statistik belajar tampil di profil publik</small></span></label>
          </div>
          <p class="pf-private-note">Tanggal lahir, sekolah, dan kota tidak ditampilkan di halaman profil publik.</p>
        </div>
      </section>

      ${akun}
    </div>

    <footer class="pf-form-actions">
      <button class="btn btn-primary" type="button" data-profil="simpan">Simpan profil</button>
      ${p ? '<button class="btn btn-secondary" type="button" data-profil="batal">Batal</button>' : ''}
      <button class="btn btn-secondary" type="button" data-profil="kembali">Kembali</button>
    </footer>
    <p class="pesan" id="pesan-profil"></p>
  </div>`;

  const statusAkademik = (p && p.statusPendidikan) || 'murid';
  $('pf-akademik-fields').innerHTML = htmlBidangAkademik(p, statusAkademik);
  pasangInteraksiComboboxProfil();
  if (statusAkademik === 'mahasiswa' || statusAkademik === 'alumni') siapkanDropdownAkademik(p);
}
function pesanProfil(teks) {
  const p = $('pesan-profil');
  if (!p) return;
  p.textContent = teks;
  p.className = 'pesan err';
}
function pesanAkun(teks) {
  if (window.tampilkanFeedbackAuth && window.tampilkanFeedbackAuth(teks, 'error')) return;
  const p = $('pesan-akun');
  if (p) { p.textContent = teks; p.className = 'pesan err'; }
  else alert(teks);
}
async function simpanFormProfil() {
  const nama = $('pf-nama').value.trim();
  const tgl = $('pf-tgl').value;
  const status = $('pf-status').value;
  const username = $('pf-username').value.trim().toLowerCase();
  const publik = $('pf-publik').checked;
  if (!nama) return pesanProfil('Nama lengkap belum diisi.');
  if (!status) return pesanProfil('Status pendidikan belum dipilih.');
  if (tgl && tgl > new Date().toISOString().slice(0, 10)) return pesanProfil('Tanggal lahir tidak boleh di masa depan.');
  if (username && !/^[a-z0-9_]{3,20}$/.test(username)) return pesanProfil('Username hanya boleh huruf kecil, angka, dan _ (3-20 karakter).');
  if (publik && !username) return pesanProfil('Isi username dulu supaya profil publik bisa dibuka.');
  const lama = ProfilApp.ambil() || {};
  const sesi = AkunApp.sesi();
  if (sesi && username && username !== lama.username) {
    try {
      const tersedia = await rest('rpc/username_tersedia', { method: 'POST', body: { p_username: username } });
      if (!tersedia) return pesanProfil('Username itu sudah dipakai orang lain.');
    } catch (e) {
      return pesanProfil('Tidak bisa mengecek username. Coba lagi sebentar.');
    }
  }
  let sekolah = '', jurusan = '', kampusNpsn = '', prodiId = '', target = '', angkatan = '';
  if (status === 'mahasiswa' || status === 'alumni') {
    const kampusEl = $('pf-kampus'), prodiEl = $('pf-prodi');
    const kampusIdEl = $('pf-kampus-npsn'), prodiIdEl = $('pf-prodi-id'), angkatanEl = $('pf-angkatan');
    if (!kampusEl || !prodiEl || !kampusIdEl || !prodiIdEl || !angkatanEl) {
      return pesanProfil('Formulir akademik belum siap. Ubah status pendidikan, lalu coba lagi.');
    }
    const kampusTeks = kampusEl.value.trim();
    const prodiTeks = prodiEl.value.trim();
    kampusNpsn = kampusIdEl.value;
    const prodiTerpilih = PETA_PRODI.get(prodiTeks);
    prodiId = prodiTerpilih ? String(prodiTerpilih.id) : prodiIdEl.value;
    if (!kampusTeks || !kampusNpsn) return pesanProfil('Pilih perguruan tinggi dari daftar yang tersedia.');
    if (!prodiTeks || !prodiId) return pesanProfil('Pilih program studi dari daftar sesuai perguruan tinggi.');
    sekolah = kampusTeks;
    jurusan = prodiTeks.split(' — ')[0];
    angkatan = angkatanEl.value.trim();
    if (angkatan && (!/^\d{4}$/.test(angkatan) || Number(angkatan) < 1950 || Number(angkatan) > new Date().getFullYear())) return pesanProfil('Angkatan harus berupa tahun yang valid.');
  } else {
    const sekolahEl = $('pf-sekolah'), jurusanEl = $('pf-jurusan'), targetEl = $('pf-target');
    if (!sekolahEl || !jurusanEl || !targetEl) {
      return pesanProfil('Formulir akademik belum siap. Ubah status pendidikan, lalu coba lagi.');
    }
    sekolah = sekolahEl.value.trim();
    jurusan = jurusanEl.value;
    target = targetEl.value.trim();
  }
  ProfilApp.simpan({
    nama, tanggalLahir: tgl, statusPendidikan: status,
    sekolah, jurusan, perguruanTinggiNpsn: kampusNpsn, programStudiId: prodiId,
    target, angkatan, kota: $('pf-kota').value.trim(),
    tanggalUjian: '', username,
    deskripsi: $('pf-deskripsi').value.trim(), publik,
    tampilkanStatistik: $('pf-statistik').checked
  });
  if (sesi) {
    try { await pushProfil(); }
    catch (e) { alert('Profil tersimpan di perangkat ini, tapi belum tersimpan ke akun: ' + e.message); }
  }
  renderProfil(false);
  renderSalam();
}
// Masuk dengan Google lewat Supabase: pengguna diarahkan ke Google, memilih akunnya, lalu kembali ke aplikasi
function masukGoogle() {
  const hostLama = new Set([
    'nalarin-id.vercel.app',
    'utbk-neon.vercel.app',
    'nalarin-testing-3666.vercel.app',
    'nalarin-git-main-testing-3666.vercel.app'
  ]);
  const originKanonis = hostLama.has(location.hostname.toLowerCase())
    ? 'https://id.nalarine.workers.dev'
    : location.origin;
  const kembali = originKanonis + location.pathname;
  location.href = SB_URL + '/auth/v1/authorize?provider=google&prompt=select_account&redirect_to=' + encodeURIComponent(kembali);
}
// Dipanggil saat aplikasi dibuka: kalau baru kembali dari Google, token ada di bagian # pada alamat
async function tanganiRedirectOAuth() {
  const h = location.hash;
  if (!/access_token=|error_description=/.test(h)) return false;
  const q = new URLSearchParams(h.slice(1));
  history.replaceState(null, '', location.pathname + location.search); // hapus token dari alamat
  if (q.get('error_description')) {
    const detail = q.get('error_description');
    let pesan = 'Masuk dengan Google gagal: ' + detail;
    try {
      const loginGoogle = sessionStorage.getItem('pytago_google_login_pending') === '1';
      if (loginGoogle && /database error saving new user|onboarding|required|signup/i.test(detail)) {
        pesan = 'Akun Google ini belum terdaftar di Pytago. Pilih “Buat akun baru”, selesaikan 12 langkah onboarding, lalu hubungkan Google di langkah terakhir.';
      }
      sessionStorage.removeItem('pytago_google_login_pending');
    } catch (e) {}
    pesanAkun(pesan);
    return false;
  }
  const at = q.get('access_token');
  if (!at) return false;
  try {
    const r = await fetch(SB_URL + '/auth/v1/user', { headers: { apikey: SB_KEY, Authorization: 'Bearer ' + at } });
    const u = await r.json().catch(() => ({}));
    if (!r.ok || !u.id) throw new Error(u.msg || u.message || 'Akun tidak terbaca');
    simpanSesiDariRespon({ access_token: at, refresh_token: q.get('refresh_token'), expires_in: Number(q.get('expires_in')) || 3600, user: u }, u.email);
    try { sessionStorage.removeItem('pytago_google_login_pending'); } catch (e) {}
    return true;
  } catch (e) {
    pesanAkun('Masuk dengan Google gagal: ' + e.message);
    return false;
  }
}
let kataSandiPendaftaran = '';
let pendaftaranSedangBerjalan = false;
async function aksiAkun(aksi) {
  if (aksi === 'google') return masukGoogle();
  if (aksi === 'keluar') {
    const s = AkunApp.sesi();
    // Kirim perubahan yang belum tersimpan sebelum data lokal dibersihkan.
    try { if (s) { await sinkron(); await pushProfil(); } } catch (e) {}
    try { if (s) await authReq('logout', {}, s.access_token); } catch (e) {}
    AkunApp.hapus();
    ADMIN = false;
    bersihkanDataAkunLokal();
    if (window.tutupOnboarding) window.tutupOnboarding();
    keluarModeAdmin();
    renderSemuaBank();
    renderBeranda();
    renderProfil(!ProfilApp.ambil());
    renderSalam();
    tampil('menu');
    if (window.tampilWelcome) window.tampilWelcome();
    return;
  }

  const dariHalamanMasuk = document.documentElement.classList.contains('welcome-on');
  const emailInput = dariHalamanMasuk ? $('input-email') : $('ak-email');
  const passwordInput = dariHalamanMasuk ? $('input-password') : $('ak-pass');
  const fullnameInput = dariHalamanMasuk ? $('input-fullname') : null;
  const email = emailInput ? emailInput.value.trim() : '';
  const pass = passwordInput ? passwordInput.value : '';

  if (aksi === 'lupa') {
    if (!email) return pesanAkun('Isi email terlebih dahulu untuk menerima tautan atur ulang sandi.');
    try {
      await authReq('recover', { email });
      if (window.tampilkanFeedbackAuth) window.tampilkanFeedbackAuth('Tautan untuk mengatur ulang kata sandi telah dikirim ke ' + email + '.', 'success');
      else pesanAkun('Tautan atur ulang kata sandi telah dikirim.');
    } catch (e) {
      pesanAkun(e.message || 'Tautan atur ulang kata sandi belum dapat dikirim.');
    }
    return;
  }

  if (aksi === 'daftar') {
    if (AkunApp.sesi()) return pesanAkun('Kamu sudah masuk. Keluar dari akun ini sebelum membuat akun baru.');
    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return pesanAkun('Masukkan alamat email yang valid.');
    if (pass.length < 6) return pesanAkun('Kata sandi minimal 6 karakter.');
    if (typeof window.mulaiOnboardingPublik !== 'function') {
      return pesanAkun('Formulir pendaftaran belum siap. Muat ulang halaman, lalu coba lagi.');
    }
    try { localStorage.setItem('utbk_signup_email_pending', email); } catch (e) {}
    kataSandiPendaftaran = pass;
    if (fullnameInput && fullnameInput.value.trim()) ProfilApp.simpan({ ...(ProfilApp.ambil() || {}), nama: fullnameInput.value.trim() });
    if (window.pytagoSetSignupFlowActive) window.pytagoSetSignupFlowActive(true);
    const lanjutkanDraft = !!(window.adaProgresOnboarding && window.adaProgresOnboarding());
    try {
      // Buka onboarding lebih dahulu. Welcome baru ditutup setelah overlay tujuan
      // benar-benar aktif, sehingga kegagalan render tidak menjatuhkan pengguna ke mode tamu.
      window.mulaiOnboardingPublik(!lanjutkanDraft);
      if (!document.documentElement.classList.contains('ob-on')) {
        throw new Error('Layar onboarding belum berhasil dibuka.');
      }
      if (window.tutupWelcome) window.tutupWelcome();
    } catch (error) {
      if (window.pytagoSetSignupFlowActive) window.pytagoSetSignupFlowActive(false);
      console.error('Gagal membuka onboarding pendaftaran:', error);
      pesanAkun('Formulir pendaftaran belum berhasil dibuka. Data belum dikirim. Coba tekan Buat akun lagi.');
    }
    return;
  }
  if (!email || !pass) return pesanAkun('Isi email dan kata sandi terlebih dahulu.');
  let loginPertamaSetelahDaftar = false;
  try {
    if (aksi === 'masuk') {
      // Pendaftaran dengan konfirmasi email kembali ke layar masuk.
      // Login pertama setelah pendaftaran bukan login biasa: jangan tampilkan
      // layar "Menyiapkan akunmu" yang sebelumnya terasa seperti bagian signup.
      try { loginPertamaSetelahDaftar = localStorage.getItem('utbk_signup_needs_login') === '1'; } catch (e) {}
      const j = await authReq('token?grant_type=password', { email, password: pass });
      simpanSesiDariRespon(j, email);
      try { localStorage.removeItem('utbk_signup_needs_login'); } catch (e) {}
    } else {
      return;
    }

    if (aksi === 'masuk' && dariHalamanMasuk && window.tutupWelcome) window.tutupWelcome();
    await mulaiSesi({ tampilkanLoading: aksi === 'masuk' && !loginPertamaSetelahDaftar });
    renderProfil(false);
    renderSalam();
    if (document.documentElement.classList.contains('welcome-on') && window.tutupWelcome) {
      window.tutupWelcome();
      if (aksi === 'masuk' && window.adaProgresOnboarding && window.adaProgresOnboarding() && window.mulaiOnboardingPublik) window.mulaiOnboardingPublik(false);
    }
  } catch (e) {
    let pesan = e.message;
    if (/Invalid login/i.test(pesan)) pesan = 'Email atau kata sandi salah.';
    if (/already registered|already been registered/i.test(pesan)) pesan = 'Email sudah terdaftar. Coba masuk.';
    if (/Password should be at least/i.test(pesan)) pesan = 'Kata sandi minimal 6 karakter.';
    pesanAkun(pesan);
  }
}
function renderSalam() {
  const p = ProfilApp.ambil();
    $('avatar-atur').innerHTML = avatarIsi(p ? p.nama : '?');
  $('avatar-side').innerHTML = avatarIsi(p ? p.nama : '?');
  $('side-nama').textContent = p ? p.nama : 'Profil';
  renderBeranda();
}
// Batas waktu per soal hanya digunakan pada Mode Ngebut
function syncBlokWaktu() {
  const blok = $('blok-waktu');
  if (blok) blok.hidden = nilai('mode') !== 'tryout';
}
document.querySelectorAll('input[name="mode"]').forEach((r) => r.addEventListener('change', syncBlokWaktu));

function renderPengaturan() {
  const p = PengaturanApp.ambil();
  $('pilih-waktu').value = String(p.waktuPerSoal || 60);
  $('pilih-waktu-set').innerHTML = [60, 90, 120, 180].map((o) =>
    `<label class="chip"><input type="radio" name="set-waktu" value="${o}" ${o === p.waktuPerSoal ? 'checked' : ''}><span>${o} detik</span></label>`).join('');
  document.querySelectorAll('input[name="tema"]').forEach((i) => (i.checked = i.value === temaTersimpan()));
  const prof = ProfilApp.ambil() || {};
  $('pubatur-publik').checked = !!prof.publik;
  $('pubatur-statistik').checked = !!prof.tampilkanStatistik;
  document.querySelectorAll('input[name="def-mode"]').forEach((i) => (i.checked = i.value === (p.modeDefault || 'latihan')));
  document.querySelectorAll('input[name="def-jumlah"]').forEach((i) => (i.checked = i.value === String(p.jumlahDefault || '5')));
  $('teks-hapus').textContent = AkunApp.sesi()
    ? 'Profil, statistik, dan bank soal di akun ini akan dihapus permanen, termasuk di perangkat ini. Tindakan ini tidak bisa dibatalkan.'
    : 'Semua data di perangkat ini (profil, statistik, bank soal) akan dihapus. Tindakan ini tidak bisa dibatalkan.';
}
$('kartu-profil').addEventListener('click', (e) => {
  const b = e.target.closest('button[data-profil],button[data-akun]');
  if (!b) return;
  if (b.dataset.akun) return aksiAkun(b.dataset.akun);
  const aksi = b.dataset.profil;
  if (aksi === 'ubah') renderProfil(true);
  else if (aksi === 'batal') renderProfil(false);
  else if (aksi === 'kembali') tampil('menu');
  else if (aksi === 'simpan') simpanFormProfil();
});
$('btn-profil').addEventListener('click', () => {
  renderProfil(!ProfilApp.ambil());
  tampil('profil');
});
$('pilih-waktu').addEventListener('change', (e) => {
  const v = Number(e.target.value);
  PengaturanApp.simpan({ ...PengaturanApp.ambil(), waktuPerSoal: v });
  DETIK_PER_SOAL = v;
  ringkasSesi();
});
// Pencarian topik, subtopik, dan rumpun tidak boleh mengubah centang filter.
$('tp-cari').addEventListener('input', terapkanPencarianTopik);
$('tp-semua').addEventListener('click', () => {
  document.querySelectorAll('#pilih-topik .tp-blok').forEach((blok) => {
    blok.querySelectorAll('input').forEach((i) => { i.checked = true; });
    labelSub(blok);
  });
  window._filterTopikTouched = true;
  hitungSoal();
});
$('tp-kosong').addEventListener('click', () => {
  document.querySelectorAll('#pilih-topik .tp-blok').forEach((blok) => {
    blok.querySelectorAll('input').forEach((i) => { i.checked = false; });
    labelSub(blok);
  });
  window._filterTopikTouched = true;
  hitungSoal();
});
// Akses pengaturan sesi tetap tersedia melalui navigasi Latihan.
// Saat sumber soal berubah, bangun ulang penghitung per topik dan subtopik.
$('pilih-sumber').addEventListener('change', (e) => {
  if (!e.target.matches('input[name="sumber"]')) return;
  buatTopik();
  sinkronFolderUI();
});
$('setup').addEventListener('change', ringkasSesi);
function temaTersimpan() { try { return localStorage.getItem('neon_tema') || 'sistem'; } catch (e) { return 'sistem'; } }
function terapkanTema(t) {
  const m = { terang: 'light', gelap: 'dark' }[t];
  if (m) document.documentElement.dataset.theme = m; else delete document.documentElement.dataset.theme;
  try { localStorage.setItem('neon_tema', t); } catch (e) {}
}
$('pengaturan').addEventListener('change', (e) => {
  const t = e.target;
  if (t.name === 'set-waktu') {
    const v = Number(t.value);
    PengaturanApp.simpan({ ...PengaturanApp.ambil(), waktuPerSoal: v });
    DETIK_PER_SOAL = v;
    renderPengaturan();
  } else if (t.name === 'tema') terapkanTema(t.value);
});
$('btn-kembali-menu').addEventListener('click', () => tampil('menu'));

buatDatalist();
renderSemuaBank();
$('daftar-review').addEventListener('change', (e) => {
  if (e.target.name === 'filter-review') {
    filterReview = e.target.value;
    renderReviewIsi();
  }
});
$('daftar-review').addEventListener('click', (e) => {
  const lapor = e.target.closest('[data-lapor-soal]');
  if (lapor) { const s = sesi && sesi.soal ? sesi.soal.find(x => String(x.id) === lapor.dataset.laporSoal) : null; if (s) bukaModalLaporanSoal(s, lapor.dataset.sumberSoal, Number(lapor.dataset.nomorSoal)); return; }
  const edit = e.target.closest('[data-edit-soal-review]');
  if (edit) { bukaEditorSoalReview(edit.dataset.editSoalReview); return; }
  if (e.target.closest('#rev-prev')) geserReview(-1);
  else if (e.target.closest('#rev-next')) geserReview(1);
  else { const g = e.target.closest('[data-goto]'); const tr = $('track-review'); if (g && tr) tr.scrollTo({ left: Number(g.dataset.goto) * tr.clientWidth, behavior: 'smooth' }); }
});
renderProfil(false);
renderPengaturan();
renderSalam();
segarkanSoalBawaan();
(async () => {
  // Kenali callback OAuth dan status signup sebelum memutuskan apakah loader login
  // boleh ditampilkan. Pendaftaran baru tidak boleh masuk ke layar persiapan akun.
  const baruMasuk = await tanganiRedirectOAuth();
  let signupInProgress = false;
  let signupFlowActive = false;
  try {
    signupInProgress = localStorage.getItem('utbk_signup_in_progress') === '1';
    signupFlowActive = localStorage.getItem('utbk_signup_flow_active') === '1';
  } catch (e) {}
  if (AkunApp.sesi()) {
    // OAuth callback dapat kembali dengan welcome screen masih aktif. Tutup lebih
    // dulu agar mulaiSesi tetap menjalankan cekOnboarding untuk akun Google.
    if (document.documentElement.classList.contains('welcome-on') && window.tutupWelcome) {
      window.tutupWelcome();
    }
    await mulaiSesi({ tampilkanLoading: !signupInProgress });
    if (signupInProgress) {
      try {
        localStorage.removeItem('utbk_signup_in_progress');
        localStorage.removeItem('utbk_signup_provider_pending');
      } catch (e) {}
    }
  } else if (!document.documentElement.classList.contains('welcome-on') && signupFlowActive && window.mulaiOnboardingPublik) {
    // Jika browser memuat ulang/meninggalkan tab di tengah daftar, pulihkan alurnya
    // walaupun draf langkah belum sempat tersimpan dengan sempurna.
    try {
      window.mulaiOnboardingPublik(false);
      if (!document.documentElement.classList.contains('ob-on')) throw new Error('Onboarding tidak aktif setelah pemulihan.');
    } catch (error) {
      console.error('Pemulihan onboarding pendaftaran gagal:', error);
      if (window.pytagoSetSignupFlowActive) window.pytagoSetSignupFlowActive(false);
      if (window.tampilWelcome) window.tampilWelcome('daftar');
    }
  } else if (!document.documentElement.classList.contains('welcome-on') && window.adaProgresOnboarding && window.adaProgresOnboarding()) window.mulaiOnboardingPublik();
  else if (!signupFlowActive && window.tutupOnboarding) window.tutupOnboarding();
  // Pulihkan sesi latihan/try out setelah data dan tampilan akun selesai diinisialisasi.
  pulihkanSesiAktif();
  if (baruMasuk) { renderProfil(false); renderSalam(); }
  terapkanAksesTamu();
  if (AkunApp.sesi() && document.documentElement.classList.contains('welcome-on') && window.tutupWelcome) {
    try { sessionStorage.removeItem('pytago_google_login_pending'); } catch (e) {}
    window.tutupWelcome();
  }
  if (!AkunApp.sesi() && !document.documentElement.classList.contains('welcome-on') && !signupFlowActive) tampil('setup');
})();
// Welcome page: pintu masuk bagi pengunjung baru
(function () {
  const screen = $('welcome');
  if (!screen) return;
  const root = document.documentElement;
  const byId = (id) => document.getElementById(id);
  const feedback = byId('form-feedback');
  const form = byId('pytago-auth-form');
  const nameGroup = byId('register-name-group');
  const nameInput = byId('input-fullname');
  const emailInput = byId('input-email');
  const passwordInput = byId('input-password');
  const submitButton = byId('btn-submit-auth');
  const googleButton = byId('btn-google-auth');
  const SIGNUP_FLOW_KEY = 'utbk_signup_flow_active';
  window.pytagoSetSignupFlowActive = function (active) {
    try {
      if (active) localStorage.setItem(SIGNUP_FLOW_KEY, '1');
      else localStorage.removeItem(SIGNUP_FLOW_KEY);
    } catch (e) {}
  };
  window.pytagoSignupFlowActive = function () {
    try { return localStorage.getItem(SIGNUP_FLOW_KEY) === '1'; } catch (e) { return false; }
  };
  let mode = 'masuk';

  function setFeedback(message, tone) {
    if (!feedback || !root.classList.contains('welcome-on')) return false;
    feedback.textContent = String(message || '');
    feedback.dataset.tone = tone || 'neutral';
    feedback.hidden = !message;
    return true;
  }
  window.tampilkanFeedbackAuth = setFeedback;

  function clearFieldError(input, messageNode) {
    if (!input || !messageNode) return;
    input.removeAttribute('aria-invalid');
    messageNode.textContent = '';
    messageNode.hidden = true;
  }
  function setFieldError(input, messageNode, message) {
    if (!input || !messageNode) return;
    input.setAttribute('aria-invalid', 'true');
    messageNode.textContent = message;
    messageNode.hidden = false;
  }
  function clearErrors() {
    clearFieldError(nameInput, byId('error-fullname'));
    clearFieldError(emailInput, byId('error-email'));
    clearFieldError(passwordInput, byId('error-password'));
  }
  function clearFeedback() {
    if (feedback) { feedback.hidden = true; feedback.textContent = ''; feedback.removeAttribute('data-tone'); }
    clearErrors();
  }
  function closeScreen() {
    try {
      localStorage.setItem('nalarine_welcome_seen', '1');
      localStorage.removeItem('Nalarine_welcome_seen');
      sessionStorage.removeItem('pytago_google_login_pending');
    } catch (e) {}
    root.classList.remove('welcome-on');
    Array.prototype.forEach.call(document.body.children, function (element) {
      if (element !== screen && element.tagName !== 'SCRIPT') element.inert = false;
    });
    window.scrollTo(0, 0);
  }
  window.tutupWelcome = closeScreen;
  function updateMode() {
    const isLogin = mode === 'masuk';
    clearFeedback();
    byId('auth-title').textContent = isLogin ? 'Masuk ke pytago.id' : 'Buat akun pytago.id';
    byId('auth-subtitle').textContent = isLogin
      ? 'Lanjutkan latihan UTBK dan pantau perkembangan skormu.'
      : 'Mulai latihan soal terukur dan simpan riwayat tryoutmu.';
    byId('google-btn-label').textContent = isLogin ? 'Lanjutkan dengan Google' : 'Daftar dengan Google';
    nameGroup.hidden = isLogin;
    byId('btn-forgot-password').hidden = !isLogin;
    passwordInput.autocomplete = isLogin ? 'current-password' : 'new-password';
    submitButton.textContent = isLogin ? 'Masuk' : 'Buat akun';
    byId('toggle-prompt-text').textContent = isLogin ? 'Belum punya akun?' : 'Sudah punya akun?';
    byId('btn-switch-mode').textContent = isLogin ? 'Buat akun baru' : 'Masuk';
    const guestShortcut = byId('btn-guest-mode');
    if (guestShortcut) {
      const signupActive = !!(window.pytagoSignupFlowActive && window.pytagoSignupFlowActive());
      guestShortcut.hidden = !isLogin || signupActive;
      guestShortcut.disabled = !isLogin || signupActive;
      guestShortcut.setAttribute('aria-hidden', String(!isLogin || signupActive));
      guestShortcut.tabIndex = isLogin && !signupActive ? 0 : -1;
    }
    screen.querySelectorAll('.auth-footer-separator').forEach((separator) => {
      separator.hidden = !isLogin;
    });
    if (!isLogin) byId('input-fullname').required = true;
    else byId('input-fullname').required = false;
  }

  byId('btn-switch-mode').addEventListener('click', function (event) {
    event.preventDefault();
    event.stopPropagation();
    mode = mode === 'masuk' ? 'daftar' : 'masuk';
    updateMode();
  });
  byId('btn-toggle-password').addEventListener('click', function () {
    const show = passwordInput.type === 'password';
    passwordInput.type = show ? 'text' : 'password';
    this.setAttribute('aria-pressed', String(show));
    this.setAttribute('aria-label', show ? 'Sembunyikan kata sandi' : 'Tampilkan kata sandi');
    byId('icon-eye-open').style.display = show ? 'none' : 'block';
    byId('icon-eye-closed').style.display = show ? 'block' : 'none';
  });
  [nameInput, emailInput, passwordInput].forEach(function (input) {
    if (!input) return;
    input.addEventListener('input', function () {
      const errorId = input === nameInput ? 'error-fullname' : input === emailInput ? 'error-email' : 'error-password';
      clearFieldError(input, byId(errorId));
    });
  });

  form.addEventListener('submit', async function (event) {
    event.preventDefault();
    clearFeedback();
    const name = nameInput.value.trim();
    const email = emailInput.value.trim();
    const password = passwordInput.value;
    let valid = true;
    if (mode === 'daftar' && name.length < 2) {
      setFieldError(nameInput, byId('error-fullname'), 'Masukkan nama minimal 2 karakter.');
      valid = false;
    }
    if (!email) {
      setFieldError(emailInput, byId('error-email'), 'Email wajib diisi.');
      valid = false;
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      setFieldError(emailInput, byId('error-email'), 'Format email belum valid.');
      valid = false;
    }
    if (!password || password.length < 6) {
      setFieldError(passwordInput, byId('error-password'), 'Kata sandi minimal 6 karakter.');
      valid = false;
    }
    if (!valid) return;

    submitButton.disabled = true;
    submitButton.textContent = mode === 'masuk' ? 'Memproses…' : 'Menyiapkan profil…';
    try {
      await aksiAkun(mode === 'masuk' ? 'masuk' : 'daftar');
    } finally {
      if (root.classList.contains('welcome-on')) {
        submitButton.disabled = false;
        submitButton.textContent = mode === 'masuk' ? 'Masuk' : 'Buat akun';
      }
    }
  });

  googleButton.addEventListener('click', function () {
    clearFeedback();
    if (mode === 'daftar') {
      if (typeof window.mulaiOnboardingPublik !== 'function') {
        setFeedback('Formulir pendaftaran belum siap. Muat ulang halaman, lalu coba lagi.', 'error');
        return;
      }
      try { localStorage.setItem('utbk_signup_provider_pending', 'google'); } catch (e) {}
      if (window.pytagoSetSignupFlowActive) window.pytagoSetSignupFlowActive(true);
      const lanjutkanDraft = !!(window.adaProgresOnboarding && window.adaProgresOnboarding());
      try {
        window.mulaiOnboardingPublik(!lanjutkanDraft);
        if (!root.classList.contains('ob-on')) throw new Error('Layar onboarding belum berhasil dibuka.');
        closeScreen();
      } catch (error) {
        if (window.pytagoSetSignupFlowActive) window.pytagoSetSignupFlowActive(false);
        try { localStorage.removeItem('utbk_signup_provider_pending'); } catch (e) {}
        console.error('Gagal membuka onboarding pendaftaran Google:', error);
        setFeedback('Formulir pendaftaran belum berhasil dibuka. Coba lagi.', 'error');
      }
      return;
    }
    try { sessionStorage.setItem('pytago_google_login_pending', '1'); } catch (e) {}
    googleButton.disabled = true;
    byId('google-btn-label').textContent = 'Menghubungkan ke Google…';
    aksiAkun('google');
  });
  byId('btn-forgot-password').addEventListener('click', function () {
    clearErrors();
    const email = emailInput.value.trim();
    if (!email) {
      setFieldError(emailInput, byId('error-email'), 'Isi email dulu untuk menerima tautan atur ulang sandi.');
      emailInput.focus();
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      setFieldError(emailInput, byId('error-email'), 'Format email belum valid.');
      emailInput.focus();
      return;
    }
    aksiAkun('lupa');
  });
  byId('btn-guest-mode').addEventListener('click', function (event) {
    event.preventDefault();
    event.stopPropagation();
    // hidden saja bukan perlindungan alur: abaikan klik sisa/tap lama dari mode daftar.
    const signupActive = !!(window.pytagoSignupFlowActive && window.pytagoSignupFlowActive());
    if (mode !== 'masuk' || this.hidden || this.disabled || signupActive) return;
    clearFeedback();
    if (window.pytagoSetSignupFlowActive) window.pytagoSetSignupFlowActive(false);
    closeScreen();
    terapkanAksesTamu();
    tampil('setup');
  });
  byId('btn-help').addEventListener('click', function () {
    setFeedback('Gunakan email yang terdaftar atau pilih Lanjutkan dengan Google untuk masuk.', 'neutral');
  });

  window.tampilWelcome = function (modeAwal) {
    if (modeAwal === 'masuk' || modeAwal === 'daftar') mode = modeAwal;
    try { localStorage.removeItem('nalarine_welcome_seen'); localStorage.removeItem('Nalarine_welcome_seen'); }
    catch (e) {}
    root.classList.add('welcome-on');
    Array.prototype.forEach.call(document.body.children, function (element) {
      if (element !== screen && element.tagName !== 'SCRIPT') element.inert = true;
    });
    screen.scrollTop = 0;
    updateMode();
    googleButton.disabled = false;
  };

  if (root.classList.contains('welcome-on')) {
    Array.prototype.forEach.call(document.body.children, function (element) {
      if (element !== screen && element.tagName !== 'SCRIPT') element.inert = true;
    });
  }
  window.addEventListener('hashchange', function () {
    if (root.classList.contains('welcome-on') && AkunApp.sesi()) closeScreen();
  });
})();
// Pytago onboarding: pengguna baru melengkapi profil sebelum masuk ke dashboard.
// 12 pertanyaan, masing-masing di layar tersendiri, lalu satu layar penutup. Memakai sistem profil yang sudah ada
// (ProfilApp, pushProfil, simpanAvatar). Progres disimpan di data_pengguna (kunci "onboarding") lewat mekanisme
// sinkron yang sama, tanpa tabel atau kolom baru. PTN dan program studi digabung ke field profil "target".
(function () {
  const OB = $('onboarding');
  if (!OB) return;
  const KUNCI = 'utbk_onboarding';
  const DEF = { nama: '', tanggalLahir: '', statusPendidikan: '', sekolah: '', jurusan: '', target: '', kota: '', tanggalUjian: '', username: '', deskripsi: '', publik: false, tampilkanStatistik: false };
  const TOTAL = 12; // jumlah pertanyaan; indeks tahap 12 adalah layar penutup
  const KUNCI_LOKAL = 'utbk_onboarding_lokal';
  const baca = (k) => { try { return JSON.parse(localStorage.getItem(k)) || null; } catch (e) { return null; } };
  const pecahTarget = (t) => { t = String(t || ''); const i = t.indexOf(','); return i < 0 ? { ptn: t.trim(), prodi: '' } : { ptn: t.slice(0, i).trim(), prodi: t.slice(i + 1).trim() }; };
  let draf = { ptn: '', prodi: '' };
  const gabungTarget = () => [draf.ptn, draf.prodi].map((x) => String(x).trim()).filter(Boolean).join(', ');
  // Progres disimpan di dua tempat: kunci yang ikut tersinkron ke akun (lintas perangkat) dan salinan khusus perangkat ini.
  // Format lama (tanpa v:2) hanya dipakai untuk status "selesai"; posisi tahapnya tidak cocok lagi dengan layar baru.
  const st = {
    ambil() {
      const a = baca(KUNCI), b = baca(KUNCI_LOKAL);
      if (!a && !b) return null;
      const v2 = (o) => !!o && o.v === 2;
      const ref = v2(a) && v2(b) ? ((b.tahap || 0) >= (a.tahap || 0) ? b : a) : v2(b) ? b : v2(a) ? a : null;
      return { selesai: !!((a && a.selesai) || (b && b.selesai)), tahap: ref ? ref.tahap || 0 : 0, ptn: ref ? ref.ptn || '' : '', prodi: ref ? ref.prodi || '' : '' };
    },
    simpan(o) {
      const v = Object.assign({ v: 2, ptn: draf.ptn, prodi: draf.prodi }, o);
      try { localStorage.setItem(KUNCI, JSON.stringify(v)); localStorage.setItem(KUNCI_LOKAL, JSON.stringify(v)); } catch (e) {}
    }
  };
  const statusKuliah = (v) => v === 'mahasiswa' || v === 'alumni';
  const profilLengkap = (p) => !!(p && String(p.nama || '').trim() && p.statusPendidikan);
  // Profil yang seluruh field wajibnya sudah tersimpan adalah sumber kebenaran.
  // Status progres onboarding bisa tertinggal jika sinkronisasi kunci "onboarding" gagal.
  const profilOnboardingLengkap = (p) => {
    if (!profilLengkap(p) || !String(p.username || '').trim() ||
        !String(p.sekolah || '').trim() || !String(p.jurusan || '').trim()) return false;

    if (statusKuliah(p.statusPendidikan)) {
      return !!(String(p.perguruanTinggiNpsn || '').trim() &&
        String(p.programStudiId || '').trim());
    }

    const [ptn, prodi] = String(p.target || '').split(',', 2).map((v) => v.trim());
    return !!(ptn && prodi);
  };
  // Tentukan langkah wajib pertama yang masih kosong untuk akun lama yang belum
  // menyelesaikan onboarding. Langkah opsional tetap boleh dilewati.
  const tahapOnboardingBerikutnya = (p) => {
    const status = String(p.statusPendidikan || '').trim();
    if (!String(p.nama || '').trim()) return 0;
    if (!String(p.username || '').trim()) return 1;
    if (!['smp', 'sma10', 'sma11', 'sma12', 'lulus', 'mahasiswa', 'alumni', 'lainnya'].includes(status)) return 4;

    if (statusKuliah(status)) {
      if (!String(p.sekolah || '').trim() || !String(p.perguruanTinggiNpsn || '').trim()) return 5;
      if (!String(p.jurusan || '').trim() || !String(p.programStudiId || '').trim()) return 6;
      return 11;
    }

    if (!String(p.sekolah || '').trim()) return 5;
    if (!String(p.jurusan || '').trim()) return 6;
    const [ptn, prodi] = String(p.target || '').split(',', 2).map((v) => v.trim());
    if (!ptn) return 7;
    if (!prodi) return 8;
    return 11;
  };
  let tahap = 0, sibuk = false, terbuka = false, memuat = false, jedaMuat = null, timerUser = null, timerMemuat = [];
  const root = document.documentElement;
  const ambilProfil = () => Object.assign({}, DEF, ProfilApp.ambil() || {});
  const hariIni = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`; };
  let bulanKalender = null;
  const formatTanggalLokal = (iso) => { if (!iso) return ''; const [y,m,d] = iso.split('-').map(Number); return new Date(y,m-1,d).toLocaleDateString('id-ID',{day:'numeric',month:'long',year:'numeric'}); };
  function isiKalender(terpilih) {
    const [sy,sm] = String(terpilih || '').split('-').map(Number);
    if (!bulanKalender) bulanKalender = terpilih ? new Date(sy,sm-1,1) : new Date();
    const tahunIni = Number(hariIni().slice(0,4));
    const bulan = bulanKalender.getMonth(), tahun = bulanKalender.getFullYear();
    const offset = (new Date(tahun,bulan,1).getDay()+6)%7;
    const jumlah = new Date(tahun,bulan+1,0).getDate();
    const bulanNama = ['Januari','Februari','Maret','April','Mei','Juni','Juli','Agustus','September','Oktober','November','Desember'];
    const tahunOptions = Array.from({length:tahunIni-1899},(_,i)=>tahunIni-i);
    const bulanOptions = bulanNama.map((nama, nilai) => ({ nilai, nama }));
    const buatPemilihKalender = (jenis, label, pilihan, aktif) => {
      const idMenu = 'ob-calendar-' + jenis + '-menu';
      return `<div class="ob-calendar-picker ob-calendar-picker-${jenis}">
        <button type="button" class="ob-calendar-picker-trigger" data-ob-calendar-picker-toggle="${jenis}" aria-haspopup="listbox" aria-expanded="false" aria-controls="${idMenu}">
          <span>${esc(label)}</span>
          <svg viewBox="0 0 16 16" aria-hidden="true"><path d="m4 6 4 4 4-4" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/></svg>
        </button>
        <div class="ob-calendar-picker-menu" id="${idMenu}" role="listbox" aria-label="Pilih ${jenis === 'bulan' ? 'bulan' : 'tahun'}" hidden>
          ${pilihan.map((item) => {
            const nilai = typeof item === 'object' ? item.nilai : item;
            const nama = typeof item === 'object' ? item.nama : String(item);
            const terpilih = Number(nilai) === Number(aktif);
            return `<button type="button" class="ob-calendar-picker-option${terpilih ? ' is-selected' : ''}" role="option" aria-selected="${terpilih ? 'true' : 'false'}" data-ob-calendar-option="${jenis}" data-ob-calendar-value="${nilai}">
              <span>${esc(nama)}</span>
              <svg viewBox="0 0 16 16" aria-hidden="true"><path d="m3.5 8.2 2.8 2.7 6.2-6" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" ${terpilih ? '' : 'opacity="0"'}/></svg>
            </button>`;
          }).join('')}
        </div>
      </div>`;
    };
    const hari = Array.from({length:offset},()=>'<span class="ob-calendar-empty" aria-hidden="true"></span>');
    for(let d=1;d<=jumlah;d++){
      const iso=`${tahun}-${String(bulan+1).padStart(2,'0')}-${String(d).padStart(2,'0')}`;
      const nonaktif=iso>hariIni(), aktif=iso===terpilih;
      hari.push(`<button type="button" class="ob-calendar-day${aktif?' is-selected':''}" data-ob-date="${iso}" ${nonaktif?'disabled':''} aria-pressed="${aktif?'true':'false'}">${d}</button>`);
    }
    return `<div class="ob-calendar-head">${buatPemilihKalender('bulan', bulanNama[bulan], bulanOptions, bulan)}${buatPemilihKalender('tahun', String(tahun), tahunOptions, tahun)}</div><div class="ob-calendar-weekdays"><span>Sen</span><span>Sel</span><span>Rab</span><span>Kam</span><span>Jum</span><span>Sab</span><span>Min</span></div><div class="ob-calendar-grid">${hari.join('')}</div>`;
  }

  function tutupPemilihKalender() {
    OB.querySelectorAll('.ob-calendar-picker-menu').forEach((menu) => { menu.hidden = true; });
    OB.querySelectorAll('[data-ob-calendar-picker-toggle]').forEach((button) => button.setAttribute('aria-expanded', 'false'));
  }
  function buka() { terbuka = true; root.classList.add('ob-on'); }
  function bersihkanAnimasiMemuat() {
    timerMemuat.forEach((id) => clearTimeout(id));
    timerMemuat = [];
  }
  function tutup() {
    terbuka = false; memuat = false; clearTimeout(jedaMuat); bersihkanAnimasiMemuat();
    root.classList.remove('ob-on', 'ob-loading-on'); OB.innerHTML = '';
  }
  // Menjaga fokus keyboard tetap di dalam onboarding selama terbuka
  document.addEventListener('focusin', (e) => {
    if (terbuka && !OB.contains(e.target)) { const f = OB.querySelector('input,select,textarea,button'); if (f) f.focus(); }
  });

  const PTN_SARAN = ['Universitas Indonesia', 'Universitas Gadjah Mada', 'Institut Teknologi Bandung', 'Institut Pertanian Bogor', 'Universitas Airlangga', 'Institut Teknologi Sepuluh Nopember', 'Universitas Padjadjaran', 'Universitas Diponegoro', 'Universitas Brawijaya', 'Universitas Sebelas Maret', 'Universitas Hasanuddin', 'Universitas Sumatera Utara', 'Universitas Negeri Jakarta', 'Universitas Pendidikan Indonesia', 'Universitas Negeri Malang', 'Universitas Negeri Yogyakarta', 'Universitas Negeri Semarang', 'Universitas Andalas', 'Universitas Syiah Kuala', 'Universitas Udayana', 'Universitas Jenderal Soedirman', 'Universitas Sriwijaya', 'Universitas Lampung', 'Universitas Riau', 'Universitas Sam Ratulangi', 'Universitas Mulawarman', 'Universitas Lambung Mangkurat', 'Universitas Jember'];
  const PRODI_SARAN = ['Kedokteran', 'Kedokteran Gigi', 'Farmasi', 'Keperawatan', 'Teknik Informatika', 'Ilmu Komputer', 'Sistem Informasi', 'Teknik Elektro', 'Teknik Mesin', 'Teknik Sipil', 'Teknik Industri', 'Arsitektur', 'Matematika', 'Statistika', 'Fisika', 'Kimia', 'Biologi', 'Manajemen', 'Akuntansi', 'Ilmu Ekonomi', 'Hukum', 'Psikologi', 'Ilmu Komunikasi', 'Hubungan Internasional', 'Sastra Inggris', 'Pendidikan Matematika', 'Agroteknologi', 'Kehutanan'];
  function inputPilihanHTML(id, label, placeholder, value) {
    const menuId = id + '-options';
    return `<div class="ob-f ob-combobox-field">${lab(id, label, true, false)}
      <div class="ob-combobox">
        <input class="ob-input ob-combobox-input" id="${id}" maxlength="120" placeholder="${esc(placeholder)}" value="${esc(value || '')}" autocomplete="off" role="combobox" aria-autocomplete="list" aria-haspopup="listbox" aria-expanded="false" aria-controls="${menuId}" data-ob-combobox-input>
        <div class="ob-combobox-menu" id="${menuId}" role="listbox" hidden></div>
      </div>
    </div>`;
  }
  function tampilkanOpsiCombobox(input, paksaBuka) {
    if (!input) return;
    const menu = $(input.id + '-options');
    if (!menu) return;
    const semua = Array.isArray(input._obOptions) ? input._obOptions : [];
    const q = input.value.trim().toLocaleLowerCase('id-ID');
    const hasil = semua.filter((item) => !q || item.toLocaleLowerCase('id-ID').includes(q)).slice(0, q ? 60 : 32);
    menu.innerHTML = hasil.length ? hasil.map((item, index) => {
      const selected = item === input.value.trim();
      const optionId = input.id + '-option-' + index;
      return `<button type="button" class="ob-combobox-option" id="${optionId}" role="option" aria-selected="${selected ? 'true' : 'false'}" data-ob-option-value="${esc(item)}">
        <span>${esc(item)}</span>
        <svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3.5 8.3 6.4 11l6.1-6" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" ${selected ? '' : 'opacity="0"'}/></svg>
      </button>`;
    }).join('') : '<div class="ob-combobox-empty">Tidak ada pilihan yang cocok</div>';
    const bukaMenu = !!paksaBuka && hasil.length > 0;
    menu.hidden = !bukaMenu;
    input.setAttribute('aria-expanded', String(bukaMenu));
    if (!bukaMenu) {
      input.removeAttribute('aria-activedescendant');
      delete input.dataset.obActiveIndex;
    }
  }
  function pasangOpsiCombobox(id, options) {
    const input = $(id);
    if (!input) return;
    input._obOptions = Array.from(new Set((options || []).map((value) => String(value || '').trim()).filter(Boolean)));
    tampilkanOpsiCombobox(input, document.activeElement === input);
  }
  function tutupCombobox() {
    OB.querySelectorAll('[data-ob-combobox-input]').forEach((input) => tampilkanOpsiCombobox(input, false));
  }
  const bubble = (...baris) => `<div class="ob-bubble" aria-live="polite"><p id="ob-judul">${esc(baris[0])}</p>${baris.slice(1).map((b) => `<p>${esc(b)}</p>`).join('')}</div>`;
  const lab = (id, t, wajib, opsional) => `<label for="${id}">${t}${wajib ? ' <span style="color:var(--ob-err)">*</span>' : ''}${opsional ? ' <em class="ob-opt">opsional</em>' : ''}</label>`;
  const radio = (nama, daftar, nilai) => daftar.filter((o) => o[0]).map(([v, l]) => `<label class="ob-opsi"><input type="radio" name="${nama}" value="${esc(v)}" ${nilai === v ? 'checked' : ''}><span>${esc(l)}</span></label>`).join('');
  const teksIn = (p, id, ph, nilai, maks, extra) => `<div class="ob-f">${lab('ob-in', p, id.wajib, !id.wajib)}<input class="ob-input" id="ob-in" maxlength="${maks}" placeholder="${esc(ph)}" value="${esc(nilai)}" ${extra || ''}></div>`;
  let selectedTrackByOption = { sma10: 'Kurikulum Merdeka' };
  const EDUCATION_OPTIONS = [
    {id:'smp',label:'SMP',caption:'Membangun dasar logika, aljabar, dan literasi bacaan sejak SMP.',subnote:'Cocok untuk penguatan konsep bertahap.',tracks:[]},
    {id:'sma10',label:'SMA/SMK kelas 10',caption:'Fokus fondasi konsep dan pengenalan pola soal UTBK sejak awal.',subnote:'Jalur belajar disesuaikan dengan ritme kelas 10.',tracks:['Kurikulum Merdeka','Kelas Internasional']},
    {id:'sma11',label:'SMA/SMK kelas 11',caption:'Menghubungkan materi sekolah dengan tipe soal TPS dan literasi.',subnote:'Rekomendasi porsi latihan terstruktur mingguan.',tracks:['IPA / Saintek','IPS / Soshum','SMK']},
    {id:'sma12',label:'SMA/SMK kelas 12',caption:'Prioritas persiapan UTBK-SNBT, latihan paket, dan evaluasi akurasi.',subnote:'Targetkan penguasaan subtes prioritas secara konsisten.',tracks:['SNBT Utama','SNBP + SNBT']},
    {id:'lulus',label:'Gap year',caption:'Fokus mengejar target skor UTBK dengan jadwal belajar yang fleksibel.',subnote:'Penekanan pada analisis kesalahan dan ketepatan waktu.',tracks:['Belajar Mandiri','Bimbingan Intensif']},
    {id:'mahasiswa',label:'Mahasiswa',caption:'Latihan penalaran analitis dan kuantitatif untuk kebutuhan akademik.',subnote:'Pilih materi sesuai kebutuhan kuliah atau seleksi lanjutan.',tracks:['Sarjana (S1)','Diploma (D3/D4)']},
    {id:'alumni',label:'Alumni',caption:'Penyegaran materi dan latihan terarah untuk target ujian berikutnya.',subnote:'Akses latihan tanpa terikat ritme kelas reguler.',tracks:['Persiapan Ujian','Latihan Bebas']},
    {id:'lainnya',label:'Lainnya',caption:'Sesuaikan pengalaman belajar dengan jalur pendidikanmu saat ini.',subnote:'Informasi ini dapat diubah kapan saja melalui profil.',tracks:[]}
  ];
  function renderTrackPills(option) {
    if (!option || !option.tracks || !option.tracks.length) return '';
    const active = selectedTrackByOption[option.id] || option.tracks[0];
    selectedTrackByOption[option.id] = active;
    return option.tracks.map((name) => {
      const pressed = active === name ? 'true' : 'false';
      return '<button type="button" class="ob-education-track" data-education-track="' +
        esc(option.id) + '" data-track-name="' + esc(name) + '" aria-pressed="' + pressed + '">' +
        esc(name) + '</button>';
    }).join('');
  }
  function formJurusanSekolah(p) {
    const deskripsi = {
      IPA: 'Matematika, fisika, kimia, dan biologi.',
      IPS: 'Ekonomi, geografi, sejarah, dan sosiologi.',
      Bahasa: 'Bahasa, sastra, dan kajian budaya.',
      SMK: 'Bidang keahlian sesuai program kejuruan di sekolah.',
      Lainnya: 'Pilih jika jurusanmu belum tercantum di atas.'
    };
    const terpilih = PROFIL_JURUSAN.find(([value]) => value && value === p.jurusan);
    return `<div class="ob-school-major">
      <div class="ob-education-header">
        <span>Jurusan sekolah <span class="ob-required" aria-hidden="true">*</span></span>
        <span id="school-major-summary" class="ob-education-summary">${esc(terpilih ? terpilih[1] : 'Belum dipilih')}</span>
      </div>
      <div class="ob-education-options" role="radiogroup" aria-label="Jurusan sekolah">
        ${PROFIL_JURUSAN.filter(([value]) => value).map(([value, label]) => `<label class="ob-education-option ob-school-major-option">
          <input type="radio" name="ob-jur" value="${esc(value)}" ${p.jurusan === value ? 'checked' : ''}>
          <span class="ob-radio-ring" aria-hidden="true"><span class="ob-radio-core"></span></span>
          <span class="ob-school-major-copy">
            <span class="ob-education-option-label">${esc(label)}</span>
            <small>${esc(deskripsi[value] || '')}</small>
          </span>
        </label>`).join('')}
      </div>
    </div>`;
  }

  function formJenjang(p) {
    const selected = EDUCATION_OPTIONS.find((x) => x.id === p.statusPendidikan) || null;
    return `<div class="ob-education-header">
      <span>Status pendidikan <span class="ob-required" aria-hidden="true">*</span></span>
      <span id="selected-summary" class="ob-education-summary">${esc(selected ? selected.label : 'Belum dipilih')}</span>
    </div>
    <div id="jenjang-options" role="radiogroup" aria-label="Status pendidikan" class="ob-education-options">
      ${EDUCATION_OPTIONS.map((opt) => `<label class="ob-education-option">
        <input type="radio" name="ob-status" value="${esc(opt.id)}" ${p.statusPendidikan === opt.id ? 'checked' : ''}>
        <span class="ob-radio-ring" aria-hidden="true"><span class="ob-radio-core"></span></span>
        <span class="ob-education-option-label">${esc(opt.label)}</span>
        <span class="ob-option-chevron" aria-hidden="true"><svg viewBox="0 0 16 16"><path d="M4.5 6.25L8 9.75l3.5-3.5"/></svg></span>
      </label>`).join('')}
    </div>
    <div id="inline-detail-panel" aria-live="polite" class="ob-education-detail">
      <div class="ob-education-detail-copy">
        <span class="ob-detail-dot" aria-hidden="true"></span>
        <div>
          <p id="detail-caption">${esc(selected ? selected.caption : 'Pilih jenjang pendidikan yang paling sesuai dengan kondisimu saat ini.')}</p>
          <p id="detail-subnote">${esc(selected ? selected.subnote : 'Pilihan ini membantu Pytago menyesuaikan beberapa langkah profil berikutnya.')}</p>
        </div>
      </div>
      <div id="detail-track-selector" class="ob-education-tracks">${renderTrackPills(selected)}</div>
    </div>
`;
  }
  function perbaruiDetailJenjang(status) {
    const selected = EDUCATION_OPTIONS.find((x) => x.id === status);
    if (!selected) return;
    const summary = $('selected-summary'), caption = $('detail-caption');
    const subnote = $('detail-subnote'), tracks = $('detail-track-selector');
    if (summary) summary.textContent = selected.label;
    if (caption) caption.textContent = selected.caption;
    if (subnote) subnote.textContent = selected.subnote;
    if (tracks) tracks.innerHTML = renderTrackPills(selected);
  }

  function avatarHTML(p) {
    const a = avatarTersimpan();
    return `<div class="ob-f"><span class="ob-lab">Foto profil</span>
      <div class="ob-av-baris"><div class="ob-av-prev" id="ob-av-prev">${avatarIsi(p.nama)}</div>
      <button type="button" class="ob-btn kecil" data-ob-galeri>Unggah foto</button>
      <button type="button" class="ob-btn kecil" data-ob-inisial>Pakai inisial</button></div>
      <div class="ob-av-grid" role="group" aria-label="Pilihan avatar">${AVATAR_PRESET.map((x) => `<button type="button" class="ob-av${a && a.tipe === 'preset' && a.id === x.id ? ' aktif' : ''}" data-ob-av="${x.id}" aria-label="Avatar ${x.id.slice(1)}">${svgAvatar(x)}</button>`).join('')}</div>
      <input type="file" id="ob-foto" accept="image/*" hidden><small id="ob-pesan-av" role="alert"></small></div>`;
  }

  function isiLangkah(p) {
    switch (tahap) {
      case 0: return { teks: bubble('Sebelum mulai belajar, kita kenalan dulu. Yuk!', 'Siapa nama lengkapmu?'), tombol: 'Lanjut',
        form: teksIn('Nama lengkap', { wajib: true }, 'Masukkan nama lengkapmu', p.nama, 50, 'autocomplete="name" ') };
      case 1: return { teks: bubble('Buat username sebagai identitas unikmu di Pytago.'), tombol: 'Lanjut',
        form: `<div class="ob-f">${lab('ob-in', 'Username', true, false)}<input class="ob-input" id="ob-in" maxlength="20" autocapitalize="none" autocomplete="off" spellcheck="false" placeholder="Contoh: khabib_nurmagomedov" value="${esc(p.username)}"><small class="ob-cekuser" id="ob-cekuser">Username wajib diisi. Gunakan huruf kecil, angka, dan _ (3-20 karakter).</small></div>` };
      case 2: return { teks: bubble('Pilih foto profil yang ingin kamu gunakan.'), tombol: 'Lanjut', form: avatarHTML(p) };
      case 3: return { teks: bubble('Sekarang ceritakan sedikit tentang dirimu. Apa yang sedang kamu perjuangkan?'), tombol: 'Lanjut',
        form: `<div class="ob-f">${lab('ob-in', 'Deskripsi singkat', false, true)}<textarea class="ob-input" id="ob-in" maxlength="300" rows="4" >${esc(p.deskripsi)}</textarea><span class="ob-hit" id="ob-hit">${(p.deskripsi || '').length}/300</span></div>` };
      case 4: return {
        teks: `<header class="ob-education-intro"><h1 id="jenjang-heading">Sekarang kamu sedang berada di jenjang pendidikan apa<span>?</span></h1></header>`,
        tombol: 'Lanjut',
        form: formJenjang(p)
      };
      case 5: return { teks: bubble('Di mana kamu sedang menempuh pendidikan?'), tombol: 'Lanjut',
        form: statusKuliah(p.statusPendidikan)
          ? inputPilihanHTML('ob-kampus', 'Perguruan tinggi', 'Ketik nama universitas atau institut', p.sekolah)
          : teksIn('Sekolah', { wajib: true }, 'Contoh: SMA Negeri 1 Sildi', p.sekolah, 80, 'autocomplete="organization" ') };
      case 6: return statusKuliah(p.statusPendidikan)
        ? { teks: bubble('Apa program studi yang sedang kamu tempuh saat ini?'), tombol: 'Lanjut',
            form: inputPilihanHTML('ob-prodi-kuliah', 'Program studi', 'Pilih program studi sesuai kampus', p.jurusan) }
        : { teks: `<header class="ob-education-intro"><h1>Jurusan sekolahmu apa<span>?</span></h1></header>`, tombol: 'Lanjut',
            form: formJurusanSekolah(p) };
      case 7: return { teks: bubble('Sudah punya kampus tujuan? Isi target PTN-mu di sini.'), tombol: 'Lanjut',
        form: inputPilihanHTML('ob-in', 'Target PTN', 'Ketik nama universitas atau institut', draf.ptn) };
      case 8: return { teks: bubble('Kalau begitu, program studi apa yang ingin kamu perjuangkan?'), tombol: 'Lanjut',
        form: (draf.ptn ? `<div class="ob-ptn-context"><span>Target PTN</span><strong>${esc(draf.ptn)}</strong></div>` : '') + inputPilihanHTML('ob-in', 'Program studi tujuan', 'Pilih program studi dari daftar', draf.prodi) };
      case 9: { bulanKalender = p.tanggalLahir ? new Date(Number(p.tanggalLahir.slice(0,4)),Number(p.tanggalLahir.slice(5,7))-1,1) : new Date(); return { teks: bubble('Sekarang, boleh tahu tanggal lahirmu?'), tombol: 'Lanjut',
        form: `<div class="ob-f"><label for="ob-date-display">Tanggal lahir <em class="ob-opt">opsional</em></label><div class="ob-date-control"><input class="ob-input ob-date-display" id="ob-date-display" type="text" value="${esc(formatTanggalLokal(p.tanggalLahir))}" placeholder="Pilih tanggal lahir" readonly aria-haspopup="dialog" aria-controls="ob-calendar"><input id="ob-in" type="hidden" value="${esc(p.tanggalLahir)}"><button type="button" class="ob-date-trigger" data-ob-calendar-toggle aria-label="Buka kalender" aria-expanded="false"><svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3.5" y="5" width="17" height="15.5" rx="2"/><path d="M7.5 3.5v3M16.5 3.5v3M3.5 9.5h17"/></svg></button></div><div class="ob-calendar" id="ob-calendar" role="dialog" aria-label="Pilih tanggal lahir" hidden>${isiKalender(p.tanggalLahir)}</div></div><p class="ob-catatan">Tanggal lahir tidak pernah ditampilkan ke orang lain.</p>` }; }
      case 10: return { teks: bubble('Kamu tinggal di kota mana?'), tombol: 'Lanjut',
        form: teksIn('Kota domisili', { wajib: false }, 'Contoh: Dagestan', p.kota, 40, 'autocomplete="address-level2" ') };
      case 11: { const emailPending = (() => { try { return localStorage.getItem('utbk_signup_email_pending') || (AkunApp.sesi() && AkunApp.sesi().email) || ''; } catch (e) { return ''; } })(); const googlePending = (() => { try { return localStorage.getItem('utbk_signup_provider_pending') === 'google'; } catch (e) { return false; } })(); const authFields = AkunApp.sesi() ? '' : googlePending ? `<div class="ob-f"><label for="ob-email-daftar">Email Google yang akan digunakan</label><input class="ob-input" id="ob-email-daftar" type="email" autocomplete="email" value="${esc(emailPending)}" placeholder="nama@email.com"></div><p class="ob-catatan">Gunakan alamat email yang sama dengan akun Google yang akan kamu pilih pada langkah berikutnya.</p>` : `<div class="ob-f"><label for="ob-email-daftar">Email akun</label><input class="ob-input" id="ob-email-daftar" type="email" autocomplete="email" value="${esc(emailPending)}" placeholder="nama@email.com"></div><div class="ob-f"><label for="ob-sandi-daftar">Kata sandi</label><input class="ob-input" id="ob-sandi-daftar" type="password" minlength="6" autocomplete="new-password" placeholder="Minimal 6 karakter" value="${esc(kataSandiPendaftaran)}"><small>Kata sandi tidak disimpan sebagai draf. Jika halaman dimuat ulang, masukkan kembali di sini.</small></div>`; const tombolAkhir = AkunApp.sesi() ? 'Simpan dan selesai' : googlePending ? 'Buat Akun dengan Google' : 'Buat Akun'; return { teks: bubble('Hampir selesai! Atur privasi profilmu, lalu buat akun.'), tombol: tombolAkhir,
        form: `${authFields}<label class="ob-switch"><input type="checkbox" id="ob-publik" ${p.publik ? 'checked' : ''}><span><b>Tampilkan profil di link publik</b><small>Orang lain bisa membuka profilmu lewat link. Hanya nama, username, avatar, dan deskripsi yang tampil.</small></span></label>
        <div class="ob-f" id="ob-wadah-user" ${p.publik && !p.username ? '' : 'hidden'}><label for="ob-username2">Username untuk link publik</label><input class="ob-input" id="ob-username2" maxlength="20" autocapitalize="none" autocomplete="off" placeholder="huruf kecil, angka, atau _ (3-20 karakter)" value="${esc(p.username)}"></div>
        <label class="ob-switch"><input type="checkbox" id="ob-statistik" ${p.tampilkanStatistik ? 'checked' : ''}><span><b>Tampilkan statistik</b><small>Akurasi dan topik latihanmu ikut terlihat, hanya jika profil publik aktif.</small></span></label>${AkunApp.sesi() ? '' : '<p class="ob-catatan">Akun baru hanya dibuat setelah kamu menekan tombol Buat Akun.</p>'}` }; }
      default: return { teks: bubble('Profilmu sudah siap.', 'Sekarang saatnya mulai berlatih di Pytago.'), form: '', tombol: 'Mulai Belajar', selesai: true };
    }
  }

  function render(mundur) {
    const p = ambilProfil(), k = isiLangkah(p);
    const akhir = tahap >= TOTAL;
    const kuliah = statusKuliah(p.statusPendidikan);
    const jumlahPertanyaan = kuliah ? TOTAL - 2 : TOTAL;
    const tahapTampil = kuliah && tahap >= 7 && !akhir ? tahap - 2 : tahap;
    const nomor = Math.min(tahapTampil + 1, jumlahPertanyaan);
    const label = akhir ? 'Selesai' : `${nomor} / ${jumlahPertanyaan}`;
    const persentase = akhir ? 100 : Math.round((nomor / jumlahPertanyaan) * 100);
    OB.innerHTML = `<div class="ob-wrap">
      <header class="ob-atas"><img class="ob-logo-image" src="/image_25b4fa31.jpg?v=20261215-pytago-brand" alt="pytago.id"><span class="ob-step-count" role="progressbar" aria-label="Progres onboarding" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${persentase}">${label}</span></header>
      <main class="ob-panggung"><div class="ob-slide${mundur ? ' mundur' : ''}" data-tahap="${tahap}">
        ${k.teks}
        <form class="${k.selesai ? 'ob-selesai' : 'ob-kartu'}" id="ob-form" novalidate>
          ${k.form}
          <p class="ob-pesan" id="ob-pesan" role="alert"></p>
          <div class="ob-aksi">${tahap > 0 && !akhir ? '<button type="button" class="ob-btn" data-ob-kembali>Kembali</button>' : ''}<button type="submit" class="ob-btn pri" id="ob-lanjut">${k.tombol}</button></div>
        </form></div></main>
      <footer style="text-align:center"><button type="button" class="ob-keluar" data-ob-keluar>Keluar akun</button></footer></div>`;
    buka();
    OB.scrollTop = 0;
    const f = OB.querySelector('#ob-in,[name="ob-status"]:checked,[name="ob-status"],[name="ob-jur"]:checked,[name="ob-jur"],#ob-publik') || $('ob-lanjut');
    if (f) setTimeout(() => f.focus({ preventScroll: true }), 60);
    if (tahap === 5 && statusKuliah(ambilProfil().statusPendidikan)) {
      muatKampusProfil().then((kampus) => {
        pasangOpsiCombobox('ob-kampus', kampus.map(teksKampus));
      }).catch((e) => { console.error('Gagal memuat kampus onboarding:', e); pesan('Daftar kampus belum bisa dimuat. Periksa koneksi lalu coba lagi.'); });
    }
    if (tahap === 6 && statusKuliah(ambilProfil().statusPendidikan)) {
      (async () => {
        try {
          const kampus = await muatKampusProfil();
          const k = kampus.find((x) => x.npsn === ambilProfil().perguruanTinggiNpsn);
          if (!k) { pesan('Pilih perguruan tinggi terlebih dahulu pada langkah sebelumnya.'); return; }
          const prodi = await muatProdiProfil(k.npsn);
          pasangOpsiCombobox('ob-prodi-kuliah', prodi.map(teksProdi));
        } catch (e) { console.error('Gagal memuat program studi onboarding:', e); pesan('Daftar program studi belum bisa dimuat. Coba kembali sebentar lagi.'); }
      })();
    }
    if (tahap === 7) {
      muatKampusProfil().then((kampus) => {
        pasangOpsiCombobox('ob-in', kampus.map(teksKampus));
      }).catch((e) => { console.error('Gagal memuat daftar PTN onboarding:', e); pesan('Daftar kampus belum bisa dimuat. Periksa koneksi lalu coba lagi.'); });
    }
    if (tahap === 8) {
      (async () => {
        try {
          const kampus = await muatKampusProfil();
          const k = kampus.find((x) => teksKampus(x) === draf.ptn);
          if (!k) { pesan('Pilih kampus dari daftar pada langkah sebelumnya.'); return; }
          const prodi = await muatProdiProfil(k.npsn);
          pasangOpsiCombobox('ob-in', prodi.map(teksProdi));
        } catch (e) { console.error('Gagal memuat daftar program studi onboarding:', e); pesan('Daftar program studi belum bisa dimuat. Coba kembali sebentar lagi.'); }
      })();
    }
  }
  function tampilMemuat(mode = 'masuk') {
    const pendaftaran = mode === 'daftar';
    memuat = true; buka(); bersihkanAnimasiMemuat();
    root.classList.add('ob-loading-on');
    OB.innerHTML = `<div class="ob-wrap ob-loading-wrap" data-loading-mode="${pendaftaran ? 'daftar' : 'masuk'}">
      <header class="ob-atas ob-loading-top">
        <img class="ob-logo-image" src="/image_25b4fa31.jpg?v=20261215-pytago-brand" alt="pytago.id">
      </header>
      <main class="ob-loading-card" aria-live="polite">
        <div class="ob-loading-heading">
          ${pendaftaran ? '<span class="ob-loading-context">Pendaftaran baru</span>' : ''}
          <h1>${pendaftaran ? 'Membuat akun Pytago' : 'Menyiapkan akunmu'}${pendaftaran ? '' : '<span class="ob-loading-accent">.</span>'}</h1>
          <p>${pendaftaran ? 'Data pendaftaranmu sedang diperiksa dan disimpan.' : 'Sebentar ya, kami sedang menyesuaikan ruang belajarmu.'}</p>
        </div>
        ${pendaftaran ? `<div class="ob-signup-progress" role="status" aria-live="polite">
          <span class="ob-signup-spinner" aria-hidden="true"></span>
          <div class="ob-signup-progress-copy">
            <p class="ob-signup-progress-title">Pendaftaran sedang diproses</p>
            <p class="ob-signup-progress-description">Kami sedang memeriksa data dan membuat akses akunmu.</p>
          </div>
        </div>` : `<div class="ob-loading-track" role="progressbar" aria-label="Proses persiapan akun" aria-valuemin="0" aria-valuemax="100" aria-valuenow="0">
          <span class="ob-loading-fill"></span>
        </div>
        <div class="ob-loading-steps">
          <div class="ob-loading-row" data-loading-step="0">
            <span class="ob-loading-label">Menyimpan profil dan username</span>
            <span class="ob-loading-indicator" aria-hidden="true">
              <span class="ob-loading-idle"></span><span class="ob-loading-spinner"></span>
              <span class="ob-loading-check"><svg viewBox="0 0 16 16" fill="none"><path d="M3.5 8.5L6.5 11.5L12.5 5" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"/></svg></span>
            </span>
          </div>
          <div class="ob-loading-row" data-loading-step="1">
            <span class="ob-loading-label">Menyesuaikan jenjang pendidikan</span>
            <span class="ob-loading-indicator" aria-hidden="true">
              <span class="ob-loading-idle"></span><span class="ob-loading-spinner"></span>
              <span class="ob-loading-check"><svg viewBox="0 0 16 16" fill="none"><path d="M3.5 8.5L6.5 11.5L12.5 5" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"/></svg></span>
            </span>
          </div>
          <div class="ob-loading-row" data-loading-step="2">
            <span class="ob-loading-label">Menyiapkan latihan UTBK</span>
            <span class="ob-loading-indicator" aria-hidden="true">
              <span class="ob-loading-idle"></span><span class="ob-loading-spinner"></span>
              <span class="ob-loading-check"><svg viewBox="0 0 16 16" fill="none"><path d="M3.5 8.5L6.5 11.5L12.5 5" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"/></svg></span>
            </span>
          </div>
        </div>`}
      </main>
    </div>`;
    const rows = Array.from(OB.querySelectorAll('.ob-loading-row'));
    const track = OB.querySelector('.ob-loading-track');
    const fill = OB.querySelector('.ob-loading-fill');
    const reducedMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const setProgress = (value) => {
      if (fill) fill.style.width = value + '%';
      if (track) track.setAttribute('aria-valuenow', String(value));
    };
    if (reducedMotion) {
      rows.forEach((row) => row.classList.add('is-visible', 'is-done'));
      setProgress(100);
    } else {
      setProgress(0);
      rows.forEach((row, index) => {
        const startDelay = index * 1100 + 120;
        const finishDelay = startDelay + 950;
        timerMemuat.push(setTimeout(() => {
          row.classList.add('is-visible', 'is-active');
          setProgress(Math.round(((index + 0.45) / rows.length) * 100));
        }, startDelay));
        timerMemuat.push(setTimeout(() => {
          row.classList.remove('is-active');
          row.classList.add('is-done');
          setProgress(Math.round(((index + 1) / rows.length) * 100));
        }, finishDelay));
      });
    }
    clearTimeout(jedaMuat);
    // Pendaftaran menunggu respons autentikasi; jangan otomatis menutup layar
    // hanya karena melewati batas waktu loader login.
    if (!pendaftaran) jedaMuat = setTimeout(() => { if (memuat) window.cekOnboarding(); }, 12000);
  }
  const pesan = (t) => { const e = $('ob-pesan'); if (e) e.textContent = t || ''; };
  const atur = (nomor, mundur) => { tahap = nomor; if (nomor < TOTAL) { st.simpan({ selesai: false, tahap: nomor }); sinkron().catch(() => {}); } render(mundur); };

  // Simpan ke profil yang sudah ada. Nilai kosong tidak menimpa data lama.
  async function simpanProfil(baru) {
    const m = ambilProfil();
    Object.keys(baru).forEach((k) => {
      const v = baru[k];
      if (typeof v === 'boolean' || String(v === undefined ? '' : v).trim() !== '') m[k] = v;
    });
    ProfilApp.simpan(m);
    await pushProfil();
    renderProfil(false); renderSalam();
  }
  async function cekUsername(u) {
    if (!u) { pesan('Username wajib diisi.'); return false; }
    if (!/^[a-z0-9_]{3,20}$/.test(u)) { pesan('Username hanya boleh huruf kecil, angka, dan _ (3-20 karakter).'); return false; }
    if (u === (ambilProfil().username || '')) return true;
    try {
      const ok = await rest('rpc/username_tersedia', { method: 'POST', body: { p_username: u } });
      if (!ok) { pesan('Username itu sudah dipakai orang lain.'); return false; }
    } catch (e) { pesan('Tidak bisa mengecek username. Coba lagi sebentar.'); return false; }
    return true;
  }
  // Pemeriksaan langsung saat mengetik username (tidak memblokir tombol Lanjut)
  function cekLangsung(u) {
    const el = $('ob-cekuser');
    if (!el) return;
    clearTimeout(timerUser);
    const set = (kelas, t) => { el.className = 'ob-cekuser' + (kelas ? ' ' + kelas : ''); el.textContent = t; };
    if (!u) return set('salah', 'Username wajib diisi.');
    if (!/^[a-z0-9_]{3,20}$/.test(u)) return set('salah', 'Hanya huruf kecil, angka, dan _ (3-20 karakter).');
    if (u === (ambilProfil().username || '')) return set('ok', 'Username ini sudah milikmu.');
    set('', 'Memeriksa ketersediaan...');
    timerUser = setTimeout(async () => {
      try {
        const ok = await rest('rpc/username_tersedia', { method: 'POST', body: { p_username: u } });
        const now = $('ob-in'); if (!now || now.value.trim().toLowerCase() !== u) return;
        set(ok ? 'ok' : 'salah', ok ? 'Username tersedia.' : 'Username itu sudah dipakai orang lain.');
      } catch (e) { set('', 'Belum bisa mengecek sekarang.'); }
    }, 450);
  }
  const gagalSimpan = () => pesan('Belum bisa menyimpan ke akunmu. Periksa koneksi, lalu coba lagi.');

  // Izin pendaftaran berumur pendek dibuat hanya setelah pengguna mencapai langkah ke-12.
  // Trigger BEFORE INSERT di auth.users memeriksa izin ini untuk email maupun Google OAuth.
  async function siapkanIzinPendaftaran(email, provider) {
    const p = ambilProfil();
    const hasil = await rest('rpc/pytago_prepare_signup', {
      method: 'POST',
      public: true,
      body: {
        p_email: email,
        p_provider: provider,
        p_profile: {
          nama: p.nama,
          username: p.username,
          status_pendidikan: p.statusPendidikan,
          sekolah: p.sekolah,
          jurusan: p.jurusan,
          target: p.target,
          perguruan_tinggi_npsn: p.perguruanTinggiNpsn,
          program_studi_id: p.programStudiId
        }
      }
    });
    if (!hasil || hasil.ok !== true) throw new Error('Izin pendaftaran belum dapat disiapkan. Periksa data onboarding lalu coba lagi.');
  }

  async function selesaiOnboarding() {
    if (!profilLengkap(ambilProfil())) { atur(ambilProfil().nama ? 4 : 0); return; }
    st.simpan({ selesai: true, tahap: TOTAL });
    tahap = TOTAL; render();
    try { await sinkron(); } catch (e) {}
  }
  async function lanjut() {
    if (sibuk) return;
    sibuk = true;
    const tb = $('ob-lanjut'); if (tb) tb.disabled = true;
    pesan('');
    const val = () => ($('ob-in') ? $('ob-in').value.trim() : '');
    try {
      switch (tahap) {
        case 0: { const nama = val(); if (!nama) return pesan('Nama lengkap belum diisi.'); await simpanProfil({ nama }); return atur(1); }
        case 1: { const u = val().toLowerCase(); if (!(await cekUsername(u))) return; await simpanProfil({ username: u }); return atur(2); }
        case 2: return atur(3);
        case 3: await simpanProfil({ deskripsi: val() }); return atur(4);
        case 4: { const s = OB.querySelector('[name="ob-status"]:checked'); if (!s) return pesan('Pilih status pendidikanmu dulu.'); await simpanProfil({ statusPendidikan: s.value }); return atur(5); }
        case 5: {
          if (!statusKuliah(ambilProfil().statusPendidikan) && !val()) return pesan('Nama sekolah wajib diisi.');
          if (statusKuliah(ambilProfil().statusPendidikan)) {
            const namaKampus = $('ob-kampus') ? $('ob-kampus').value.trim() : '';
            const kampus = await muatKampusProfil();
            const k = kampus.find((x) => teksKampus(x) === namaKampus);
            if (!k) return pesan('Pilih perguruan tinggi dari daftar yang tersedia.');
            await simpanProfil({ sekolah: teksKampus(k), perguruanTinggiNpsn: k.npsn, programStudiId: null });
          } else await simpanProfil({ sekolah: val() });
          return atur(6);
        }
        case 6: {
          if (statusKuliah(ambilProfil().statusPendidikan)) {
            const namaProdi = $('ob-prodi-kuliah') ? $('ob-prodi-kuliah').value.trim() : '';
            const data = await muatProdiProfil(ambilProfil().perguruanTinggiNpsn);
            const prodi = data.find((x) => teksProdi(x) === namaProdi);
            if (!prodi) return pesan('Pilih program studi dari daftar sesuai perguruan tinggi.');
            await simpanProfil({ jurusan: prodi.nm_prodi, programStudiId: String(prodi.id) });
          } else {
            const j = OB.querySelector('[name="ob-jur"]:checked');
            if (!j) return pesan('Pilih jurusan terlebih dahulu.');
            await simpanProfil({ jurusan: j.value });
          }
          return atur(statusKuliah(ambilProfil().statusPendidikan) ? 9 : 7);
        }
        case 7: {
          draf.ptn = val();
          const kampus = await muatKampusProfil();
          const terpilih = kampus.find((k) => teksKampus(k) === draf.ptn);
          if (!terpilih) return pesan('Pilih universitas atau institut dari daftar yang tersedia.');
          draf.ptnNpsn = terpilih.npsn; draf.prodi = '';
          await simpanProfil({ target: gabungTarget() }); return atur(8);
        }
        case 8: {
          draf.prodi = val();
          const kampus = await muatKampusProfil();
          const k = kampus.find((x) => teksKampus(x) === draf.ptn);
          if (!k) return pesan('Pilih kampus tujuan terlebih dahulu.');
          const prodi = await muatProdiProfil(k.npsn);
          if (!prodi.some((p) => teksProdi(p) === draf.prodi)) return pesan('Pilih program studi dari daftar sesuai kampus tujuanmu.');
          await simpanProfil({ target: gabungTarget() }); return atur(9);
        }
        case 9: { const t = $('ob-in').value; if (t && t > hariIni()) return pesan('Tanggal lahir tidak boleh di masa depan.'); await simpanProfil({ tanggalLahir: t }); return atur(10); }
        case 10: await simpanProfil({ kota: val() }); return atur(11);
        case 11: {
          const publik = $('ob-publik').checked, stat = $('ob-statistik').checked;
          let u = ambilProfil().username;
          if (publik && !u) {
            u = $('ob-username2').value.trim().toLowerCase();
            if (!u) { $('ob-wadah-user').hidden = false; return pesan('Isi username dulu supaya profil publik bisa dibuka.'); }
            if (!(await cekUsername(u))) return;
          }
          const googlePending = (() => { try { return localStorage.getItem('utbk_signup_provider_pending') === 'google'; } catch (e) { return false; } })();
          const emailDaftar = $('ob-email-daftar') ? $('ob-email-daftar').value.trim() : '';
          const sandiDaftar = $('ob-sandi-daftar') ? $('ob-sandi-daftar').value : '';
          if (!AkunApp.sesi() && (!emailDaftar || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(emailDaftar))) return pesan('Masukkan email yang valid.');
          if (!AkunApp.sesi() && !googlePending && sandiDaftar.length < 6) return pesan('Kata sandi minimal 6 karakter.');
          ProfilApp.simpan({ ...ambilProfil(), publik, tampilkanStatistik: stat, username: u });
          if (!AkunApp.sesi()) {
            pendaftaranSedangBerjalan = true;
            tampilMemuat('daftar');
            try {
              if (googlePending) {
                await siapkanIzinPendaftaran(emailDaftar, 'google');
                try { localStorage.setItem('utbk_signup_email_pending', emailDaftar); localStorage.setItem('utbk_signup_in_progress', '1'); sessionStorage.setItem('pytago_google_login_pending', '1'); } catch (e) {}
                masukGoogle();
                return;
              }
              await siapkanIzinPendaftaran(emailDaftar, 'email');
              try { localStorage.setItem('utbk_signup_in_progress', '1'); } catch (e) {}
              konfirmasiPendaftaranAkhir = true;
              let j;
              try {
                j = await authReq('signup', { email: emailDaftar, password: sandiDaftar, data: { full_name: ambilProfil().nama || '' } });
              } catch (error) {
                try { localStorage.removeItem('utbk_signup_in_progress'); } catch (e) {}
                throw error;
              } finally {
                konfirmasiPendaftaranAkhir = false;
              }
              if (!j.access_token) {
                kataSandiPendaftaran = '';
                if (window.pytagoSetSignupFlowActive) window.pytagoSetSignupFlowActive(false);
                try {
                  localStorage.removeItem('utbk_signup_in_progress');
                  localStorage.setItem('utbk_signup_email_pending', emailDaftar);
                  localStorage.setItem('utbk_signup_needs_login', '1');
                } catch (e) {}
                tutup();
                if (window.tampilWelcome) window.tampilWelcome('masuk');
                const emailMasuk = $('input-email'); if (emailMasuk) emailMasuk.value = emailDaftar;
                if (window.tampilkanFeedbackAuth) window.tampilkanFeedbackAuth('Akun berhasil dibuat. Periksa email untuk konfirmasi, lalu masuk. Draf profilmu tetap tersimpan.', 'success');
                return;
              }
              simpanSesiDariRespon(j, emailDaftar);
              await mulaiSesi({ tampilkanLoading: false });
            } finally { pendaftaranSedangBerjalan = false; }
          }
          await pushProfil();
          try { localStorage.removeItem('utbk_signup_email_pending'); localStorage.removeItem('utbk_signup_provider_pending'); localStorage.removeItem('utbk_signup_needs_login'); } catch (e) {}
          kataSandiPendaftaran = '';
          const hasilSelesai = await selesaiOnboarding();
          if (window.pytagoSetSignupFlowActive) window.pytagoSetSignupFlowActive(false);
          try { localStorage.removeItem('utbk_signup_in_progress'); } catch (e) {}
          return hasilSelesai;
        }
        default: // layar penutup: masuk ke dashboard
          tutup(); tampil('menu'); renderBeranda(); renderProfil(false); renderSalam();
      }
    } catch (e) {
      // Bila pembuatan akun gagal, kembalikan pengguna ke formulir terakhir
      // agar pesan kesalahan dan data yang sudah diisi tetap dapat dilihat.
      if (memuat && pendaftaranSedangBerjalan) {
        memuat = false;
        clearTimeout(jedaMuat);
        bersihkanAnimasiMemuat();
        root.classList.remove('ob-loading-on');
        render();
      }
      const m = String(e && e.message || '');
      pesan(/already registered|already been registered/i.test(m) ? 'Email ini sudah terdaftar. Silakan masuk dengan email tersebut.' : (m || 'Pendaftaran belum berhasil. Coba lagi.'));
    } finally {
      sibuk = false;
      const t2 = $('ob-lanjut'); if (t2) t2.disabled = false;
    }
  }

  OB.addEventListener('submit', (e) => { e.preventDefault(); lanjut(); });
  OB.addEventListener('click', async (e) => {
    const t = e.target;
    const calendarOption = t.closest('[data-ob-calendar-option]');
    if (calendarOption) {
      const jenis = calendarOption.dataset.obCalendarOption;
      const nilai = Number(calendarOption.dataset.obCalendarValue);
      const sekarang = bulanKalender || new Date();
      const tahun = jenis === 'tahun' ? nilai : sekarang.getFullYear();
      const bulan = jenis === 'bulan' ? nilai : sekarang.getMonth();
      bulanKalender = new Date(tahun, bulan, 1);
      const calendar = $('ob-calendar');
      if (calendar) calendar.innerHTML = isiKalender($('ob-in') ? $('ob-in').value : '');
      return;
    }
    const calendarToggle = t.closest('[data-ob-calendar-picker-toggle]');
    if (calendarToggle) {
      const jenis = calendarToggle.dataset.obCalendarPickerToggle;
      const menu = $('ob-calendar-' + jenis + '-menu');
      const bukaMenu = !!(menu && menu.hidden);
      tutupPemilihKalender();
      if (menu && bukaMenu) {
        menu.hidden = false;
        calendarToggle.setAttribute('aria-expanded', 'true');
      }
      return;
    }
    const option = t.closest('[data-ob-option-value]');
    if (option) {
      const menu = option.closest('[role="listbox"]');
      const input = menu && OB.querySelector('[data-ob-combobox-input][aria-controls="' + menu.id + '"]');
      if (input) {
        input.value = option.dataset.obOptionValue || '';
        tampilkanOpsiCombobox(input, false);
        input.dispatchEvent(new Event('change', { bubbles: true }));
        input.focus({ preventScroll: true });
      }
      return;
    }
    if (!t.closest('[data-ob-combobox]')) tutupCombobox();
    if (!t.closest('.ob-calendar-picker')) tutupPemilihKalender();
    if (t.closest('[data-ob-calendar-toggle]')) {
      const calendar = $('ob-calendar'), trigger = OB.querySelector('[data-ob-calendar-toggle]');
      if (calendar) { calendar.hidden = !calendar.hidden; if (trigger) trigger.setAttribute('aria-expanded', String(!calendar.hidden)); }
      return;
    }
    const pilihTanggal = t.closest('[data-ob-date]');
    if (pilihTanggal) {
      const value = pilihTanggal.dataset.obDate;
      const input = $('ob-in'), display = $('ob-date-display'), calendar = $('ob-calendar'), trigger = OB.querySelector('[data-ob-calendar-toggle]');
      if (input) input.value = value;
      if (display) display.value = formatTanggalLokal(value);
      if (calendar) { calendar.hidden = true; calendar.innerHTML = isiKalender(value); }
      if (trigger) trigger.setAttribute('aria-expanded','false');
      return;
    }
    const t2 = t.closest('[data-ob-keluar]');
    if (t2 && !AkunApp.sesi()) {
      if (window.pytagoSetSignupFlowActive) window.pytagoSetSignupFlowActive(false);
      tutup();
      if (window.tampilWelcome) window.tampilWelcome('daftar');
      return;
    }
    const jalur = t.closest('[data-education-track]');
    if (jalur && tahap === 4) {
      const status = jalur.dataset.educationTrack;
      const nama = jalur.dataset.trackName;
      const option = EDUCATION_OPTIONS.find((x) => x.id === status);
      if (option && option.tracks.includes(nama)) {
        selectedTrackByOption[status] = nama;
        const wadah = $('detail-track-selector');
        if (wadah) wadah.innerHTML = renderTrackPills(option);

      }
      return;
    }
    if (t.closest('[data-ob-kembali]')) {
      if (tahap > 0) atur(tahap === 9 && statusKuliah(ambilProfil().statusPendidikan) ? 6 : tahap - 1, true);
      return;
    }
    if (t.closest('[data-ob-keluar]')) { await aksiAkun('keluar'); return; }
    const av = t.closest('[data-ob-av]');
    if (av) { await simpanAvatar({ tipe: 'preset', id: av.dataset.obAv }); segarAvatar(); return; }
    if (t.closest('[data-ob-inisial]')) { await simpanAvatar(null); segarAvatar(); return; }
    if (t.closest('[data-ob-galeri]')) $('ob-foto').click();
  });
  function segarAvatar() {
    const a = avatarTersimpan();
    const pv = $('ob-av-prev'); if (pv) pv.innerHTML = avatarIsi(ambilProfil().nama);
    OB.querySelectorAll('[data-ob-av]').forEach((b) => b.classList.toggle('aktif', !!a && a.tipe === 'preset' && a.id === b.dataset.obAv));
  }
  OB.addEventListener('change', async (e) => {
    if (tahap === 4 && e.target.name === 'ob-status') { perbaruiDetailJenjang(e.target.value); return; }
    if (tahap === 6 && e.target.name === 'ob-jur') {
      const summary = $('school-major-summary');
      const selected = PROFIL_JURUSAN.find(([value]) => value === e.target.value);
      if (summary && selected) summary.textContent = selected[1];
      return;
    }
    if (e.target.id === 'ob-kampus') {
      const kampus = await muatKampusProfil().catch(() => []);
      const k = kampus.find((x) => teksKampus(x) === e.target.value.trim());
      if (k) {
        const p = ambilProfil();
        ProfilApp.simpan({ ...p, sekolah: teksKampus(k), perguruanTinggiNpsn: k.npsn, programStudiId: null });
      }
      return;
    }
    if (tahap === 7 && e.target.id === 'ob-in') {
      const kampus = await muatKampusProfil().catch(() => []);
      const k = kampus.find((x) => teksKampus(x) === e.target.value.trim());
      draf.ptnNpsn = k ? k.npsn : '';
      draf.ptn = e.target.value.trim();
      draf.prodi = '';
      st.simpan({ ptn: draf.ptn, prodi: '' });
      return;
    }
    if (e.target.id === 'ob-publik') { const w = $('ob-wadah-user'); if (w) w.hidden = !(e.target.checked && !ambilProfil().username); return; }
    if (e.target.id !== 'ob-foto') return;
    const f = e.target.files[0], pa = $('ob-pesan-av');
    e.target.value = '';
    if (!f) return;
    if (!f.type.startsWith('image/') || f.size > 15 * 1024 * 1024) { pa.textContent = 'Pilih file gambar (maksimal 15 MB).'; return; }
    try {
      const data = await ubahFotoJadiAvatar(f);
      if (!(await simpanAvatar({ tipe: 'foto', data }))) throw new Error('Penyimpanan browser penuh.');
      pa.textContent = ''; segarAvatar();
    } catch (er) { pa.textContent = er.message; }
  });
  OB.addEventListener('focusin', (e) => {
    const input = e.target.closest('[data-ob-combobox-input]');
    if (input) tampilkanOpsiCombobox(input, true);
  });
  OB.addEventListener('keydown', (e) => {
    const calendarToggle = e.target.closest('[data-ob-calendar-picker-toggle]');
    if (calendarToggle && (e.key === 'ArrowDown' || e.key === 'Enter' || e.key === ' ')) {
      e.preventDefault();
      const jenis = calendarToggle.dataset.obCalendarPickerToggle;
      const menu = $('ob-calendar-' + jenis + '-menu');
      if (menu) {
        const akanBuka = menu.hidden;
        tutupPemilihKalender();
        if (akanBuka) {
          menu.hidden = false;
          calendarToggle.setAttribute('aria-expanded', 'true');
          const first = menu.querySelector('[data-ob-calendar-option]');
          if (first) first.focus();
        }
      }
      return;
    }
    const calendarOption = e.target.closest('[data-ob-calendar-option]');
    if (calendarOption) {
      const menu = calendarOption.closest('.ob-calendar-picker-menu');
      const options = menu ? Array.from(menu.querySelectorAll('[data-ob-calendar-option]')) : [];
      const index = options.indexOf(calendarOption);
      if (e.key === 'Escape') {
        e.preventDefault();
        const kind = calendarOption.dataset.obCalendarOption;
        tutupPemilihKalender();
        const trigger = OB.querySelector('[data-ob-calendar-picker-toggle="' + kind + '"]');
        if (trigger) trigger.focus();
      } else if (e.key === 'ArrowDown' || e.key === 'ArrowUp' || e.key === 'Home' || e.key === 'End') {
        e.preventDefault();
        const next = e.key === 'Home' ? 0 : e.key === 'End' ? options.length - 1
          : e.key === 'ArrowDown' ? Math.min(index + 1, options.length - 1) : Math.max(index - 1, 0);
        if (options[next]) options[next].focus();
      }
      return;
    }
    const input = e.target.closest('[data-ob-combobox-input]');
    if (!input) return;
    const menu = $(input.id + '-options');
    if (!menu) return;
    if (e.key === 'Escape') {
      tampilkanOpsiCombobox(input, false);
      return;
    }
    if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp' && e.key !== 'Enter') return;
    if (menu.hidden && (e.key === 'ArrowDown' || e.key === 'ArrowUp')) tampilkanOpsiCombobox(input, true);
    const options = Array.from(menu.querySelectorAll('[data-ob-option-value]'));
    if (!options.length) return;
    let index = Number(input.dataset.obActiveIndex);
    if (!Number.isInteger(index)) index = -1;
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      index = e.key === 'ArrowDown' ? Math.min(index + 1, options.length - 1) : Math.max(index - 1, 0);
      input.dataset.obActiveIndex = String(index);
      options.forEach((button, i) => button.classList.toggle('is-active', i === index));
      const active = options[index];
      if (active) {
        input.setAttribute('aria-activedescendant', active.id);
        active.scrollIntoView({ block: 'nearest' });
      }
    } else if (e.key === 'Enter' && index >= 0 && options[index]) {
      e.preventDefault();
      options[index].click();
    }
  });
  OB.addEventListener('input', (e) => {
    const combo = e.target.closest('[data-ob-combobox-input]');
    if (combo) tampilkanOpsiCombobox(combo, true);
    if (e.target.id !== 'ob-in') return;
    if (tahap === 3) $('ob-hit').textContent = e.target.value.length + '/300';
    if (tahap === 1) cekLangsung(e.target.value.trim().toLowerCase());
  });

  // Dipanggil di awal mulaiSesi: tahan tampilan dashboard sampai status onboarding jelas
  window.obMemuat = function () {
    let signupPending = false; try { signupPending = localStorage.getItem('utbk_signup_in_progress') === '1'; } catch (e) {}
    if (pendaftaranSedangBerjalan || signupPending || document.documentElement.classList.contains('welcome-on')) return;
    const s = st.ambil();
    if ((AkunApp.sesi() || /access_token=/.test(location.hash)) && !(s && s.selesai)) tampilMemuat();
  };
  // Dipanggil setelah data akun terambil. Menentukan: tampilkan onboarding, atau langsung ke dashboard.
  window.adaProgresOnboarding = function () {
    const s = st.ambil();
    return !!(s && !s.selesai);
  };
  window.mulaiOnboardingPublik = function (mulaiDariAwal) {
  if (!AkunApp.sesi() && window.pytagoSetSignupFlowActive) window.pytagoSetSignupFlowActive(true);
  let s = st.ambil();
  draf = (s && (s.ptn || s.prodi))
    ? { ptn: s.ptn, prodi: s.prodi }
    : pecahTarget(ambilProfil().target);

  if (mulaiDariAwal) {
    st.simpan({ selesai: false, tahap: 0, ptn: draf.ptn, prodi: draf.prodi });
    s = st.ambil();
    if (AkunApp.sesi()) sinkron().catch(() => {});
  } else if (!s || s.selesai) {
    st.simpan({ selesai: false, tahap: 0, ptn: draf.ptn, prodi: draf.prodi });
    s = st.ambil();
  }

  if (s && s.selesai) {
    tahap = TOTAL;
  } else {
    tahap = s && Number.isInteger(s.tahap)
      ? Math.min(Math.max(s.tahap, 0), TOTAL - 1)
      : 0;
  }

  if (statusKuliah(ambilProfil().statusPendidikan) && (tahap === 7 || tahap === 8)) tahap = 9;
  render();
};
  window.cekOnboarding = async function () {
    memuat = false; clearTimeout(jedaMuat); bersihkanAnimasiMemuat(); root.classList.remove('ob-loading-on');
    if (!AkunApp.sesi()) return tutup();

    const s = st.ambil();
    const p = ambilProfil();

    // Kelengkapan profil adalah sumber kebenaran, bukan flag selesai yang mungkin
    // tertinggal dari versi lama. Siswa juga wajib punya PTN dan program studi tujuan.
    if (profilOnboardingLengkap(p)) {
      if (window.pytagoSetSignupFlowActive) window.pytagoSetSignupFlowActive(false);
      if (!(s && s.selesai && s.tahap === TOTAL)) {
        st.simpan({ selesai: true, tahap: TOTAL, ptn: '', prodi: '' });
        sinkron().catch(() => {});
      }
      return tutup();
    }

    // Akun lama yang terlanjur punya flag "selesai" tetapi datanya belum lengkap
    // dikembalikan ke langkah wajib pertama yang masih kosong.
    draf = (s && (s.ptn || s.prodi)) ? { ptn: s.ptn, prodi: s.prodi } : pecahTarget(p.target);
    const tahapWajib = tahapOnboardingBerikutnya(p);
    const tahapTersimpan = s && !s.selesai && Number.isInteger(s.tahap)
      ? Math.min(Math.max(s.tahap, 0), TOTAL - 1)
      : tahapWajib;
    tahap = Math.min(tahapTersimpan, tahapWajib);
    render();
  };
  window.tutupOnboarding = tutup;
})();
cekHashPublik();
window.addEventListener('hashchange', cekHashPublik);
setInterval(() => { if (AkunApp.sesi()) sinkron().catch(() => {}); }, 30000);
