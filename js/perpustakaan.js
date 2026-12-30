/* Perpustakaan — struktur program dan modul pembelajaran
   Mesin Jelajahi Materi yang sudah ada tetap dipakai sebagai sumber konten. */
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

    const page = document.createElement('div');
    page.className = 'pl-library';
    page.innerHTML = [
      '<header class="pl-page-head">',
        '<div>',
          '<h1>Perpustakaan</h1>',
          '<p>Slot deskripsi halaman — diisi dengan penjelasan fungsi Perpustakaan serta hubungan antara program terarah dan katalog materi.</p>',
        '</div>',
      '</header>',

      '<div class="pl-tabs" role="tablist" aria-label="Bagian Perpustakaan">',
        '<button class="pl-tab" id="pl-tab-terarah" type="button" role="tab" aria-selected="true" aria-controls="pl-view-terarah">Belajar Terarah</button>',
        '<button class="pl-tab" id="pl-tab-jelajahi" type="button" role="tab" aria-selected="false" aria-controls="perpustakaan-jelajahi" tabindex="-1">Jelajahi Materi</button>',
      '</div>',

      '<section class="pl-guided" id="pl-view-terarah" role="tabpanel" aria-labelledby="pl-tab-terarah">',
        '<div id="pl-program-view">',
          '<header class="pl-stage-intro">',
            '<div>',
              '<span class="pl-eyebrow">Program pembelajaran · Program fondasi</span>',
              '<h2>Fondasi Matematika</h2>',
              '<p>Slot deskripsi program — jelaskan bahwa hasil diagnostik merekomendasikan modul yang relevan, sementara akses ke Pengetahuan Kuantitatif dan Penalaran Matematika tetap terbuka.</p>',
            '</div>',
          '</header>',

          '<div class="pl-layout">',
            '<section aria-labelledby="pl-module-heading">',
              '<div class="pl-section-title">',
                '<h3 id="pl-module-heading">Daftar modul</h3>',
                '<span>8 modul rancangan</span>',
              '</div>',
              '<ol class="pl-module-list" id="pl-module-list"></ol>',
            '</section>',

            '<aside class="pl-structure" aria-labelledby="pl-structure-heading">',
              '<h3 id="pl-structure-heading">Struktur program</h3>',
              '<div class="pl-slot">',
                '<b>Program</b>',
                '<p>Wadah pembelajaran yang mengelompokkan modul berdasarkan tujuan kompetensi.</p>',
              '</div>',
              '<div class="pl-slot">',
                '<b>Modul</b>',
                '<p>Bagian program yang memiliki tujuan, prasyarat, materi, aktivitas, latihan, dan evaluasi.</p>',
              '</div>',
              '<div class="pl-slot">',
                '<b>Kegiatan belajar</b>',
                '<p>Urutan aktivitas di dalam modul, dari memahami konsep hingga menguji penguasaan.</p>',
              '</div>',
              '<div class="pl-slot">',
                '<b>Hubungan prasyarat</b>',
                '<p>Slot aturan — jelaskan hubungan antarmodul. Hasil diagnostik merekomendasikan modul yang perlu dipelajari; modul yang sudah dikuasai dapat dilewati dan akses PK/PM tetap terbuka.</p>',
              '</div>',
            '</aside>',
          '</div>',

          '<section class="pl-next-stage" aria-labelledby="pl-next-heading">',
            '<h3 id="pl-next-heading">Program UTBK</h3>',
            '<div class="pl-branches">',
              '<article class="pl-branch">',
                '<h4>Pengetahuan Kuantitatif</h4>',
                '<p>Slot deskripsi program — diisi dengan cakupan kompetensi dan karakter penalaran PK. Program dapat dibuka kapan saja; modul fondasi hanya menjadi rekomendasi penguatan.</p>',
              '</article>',
              '<article class="pl-branch">',
                '<h4>Penalaran Matematika</h4>',
                '<p>Slot deskripsi program — diisi dengan cakupan kompetensi dan karakter penalaran PM. Program dapat dibuka kapan saja; modul fondasi hanya menjadi rekomendasi penguatan.</p>',
              '</article>',
            '</div>',
          '</section>',
        '</div>',

        '<section class="pl-module-detail" id="pl-module-detail" hidden aria-live="polite">',
          '<div class="pl-detail-top">',
            '<div>',
              '<button class="pl-back" type="button" data-pl-back>',
                '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="m15 18-6-6 6-6"/></svg>',
                'Kembali ke daftar modul',
              '</button>',
              '<span class="pl-eyebrow" id="pl-module-position">Modul 01 · Fondasi Matematika</span>',
              '<h2 id="pl-module-title">Nama modul</h2>',
              '<p id="pl-module-summary">Slot deskripsi modul — diisi dengan ruang lingkup, kompetensi yang dituju, dan hasil belajar spesifik modul ini.</p>',
            '</div>',
          '</div>',

          '<div class="pl-module-overview" id="pl-module-overview">',
            '<article class="pl-slot">',
              '<b>Tujuan pembelajaran</b>',
              '<p>Slot isi — rumuskan kemampuan yang dapat ditunjukkan siswa setelah menyelesaikan modul.</p>',
            '</article>',
            '<article class="pl-slot">',
              '<b>Prasyarat modul</b>',
              '<p>Slot isi — cantumkan modul atau kompetensi prasyarat. Kosongkan atau tandai sebagai fondasi awal bila tidak ada prasyarat.</p>',
            '</article>',
          '</div>',

          '<div class="pl-article-shell" id="pl-module-article-shell" hidden>',
            '<nav class="pl-article-toc" aria-label="Daftar isi modul">',
              '<strong>Daftar isi</strong>',
              '<ol id="pl-article-toc"></ol>',
            '</nav>',
            '<article class="pl-article" id="pl-module-article" lang="id"></article>',
          '</div>',

          '<div class="pl-activity-head" id="pl-activity-head">',
            '<h3>Urutan kegiatan modul</h3>',
            '<p>Slot aturan — urutan dan jenis kegiatan yang harus diselesaikan atau dapat dilewati berdasarkan rancangan pembelajaran.</p>',
          '</div>',

          '<div class="pl-learning-sections" id="pl-learning-sections">',
            '<article class="pl-learning-slot">',
              '<span class="pl-eyebrow">Kegiatan 01</span>',
              '<h3>Materi inti</h3>',
              '<p>Rujukan ke penjelasan konsep di Jelajahi Materi. Modul menautkan sumber materi yang sama, bukan menyalin kontennya.</p>',
              '<span class="pl-placeholder">Slot data: ID materi, subtopik, dan bagian yang menjadi rujukan.</span>',
            '</article>',
            '<article class="pl-learning-slot">',
              '<span class="pl-eyebrow">Kegiatan 02</span>',
              '<h3>Contoh dan pembahasan</h3>',
              '<p>Contoh terselesaikan yang memperlihatkan pemilihan strategi dan alasan di balik setiap langkah.</p>',
              '<span class="pl-placeholder">Slot data: ID contoh, urutan langkah, dan pembahasan.</span>',
            '</article>',
            '<article class="pl-learning-slot">',
              '<span class="pl-eyebrow">Kegiatan 03</span>',
              '<h3>Eksplorasi dan visualisasi</h3>',
              '<p>Diagram, grafik, atau laboratorium interaktif yang membantu siswa mengamati hubungan matematis.</p>',
              '<span class="pl-placeholder">Slot data: ID visualisasi atau laboratorium yang digunakan kembali.</span>',
            '</article>',
            '<article class="pl-learning-slot">',
              '<span class="pl-eyebrow">Kegiatan 04</span>',
              '<h3>Latihan terbimbing</h3>',
              '<p>Soal bertahap dengan petunjuk dan umpan balik untuk membantu memperbaiki proses berpikir.</p>',
              '<span class="pl-placeholder">Slot data: kumpulan soal, urutan petunjuk, dan aturan umpan balik.</span>',
            '</article>',
            '<article class="pl-learning-slot">',
              '<span class="pl-eyebrow">Kegiatan 05</span>',
              '<h3>Latihan mandiri</h3>',
              '<p>Soal penerapan tanpa petunjuk, dengan variasi bentuk dan tingkat kesulitan yang sesuai tujuan modul.</p>',
              '<span class="pl-placeholder">Slot data: kumpulan soal penerapan dan pengayaan.</span>',
            '</article>',
            '<article class="pl-learning-slot">',
              '<span class="pl-eyebrow">Kegiatan 06</span>',
              '<h3>Evaluasi modul</h3>',
              '<p>Asesmen untuk memeriksa ketercapaian tujuan dan menentukan penguatan atau rekomendasi belajar selanjutnya.</p>',
              '<span class="pl-placeholder">Slot data: asesmen, kriteria penguasaan, dan aturan tindak lanjut.</span>',
            '</article>',
          '</div>',

          '<div class="pl-detail-footer" id="pl-detail-footer">',
            '<p>Kerangka modul untuk audit UI. Konten, prasyarat, urutan wajib, dan pencatatan progres belum diaktifkan.</p>',
            '<button class="pl-text-action" type="button" data-pl-browse>',
              'Buka Jelajahi Materi',
              '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg>',
            '</button>',
          '</div>',
        '</section>',
      '</section>'
    ].join('');

    root.appendChild(page);
    root.appendChild(browseView);
    root.dataset.perpustakaanReady = 'true';

    const list = page.querySelector('#pl-module-list');
    list.innerHTML = modules.map((module, index) => {
      const number = String(index + 1).padStart(2, '0');
      return [
        '<li>',
          '<button class="pl-module-row" type="button" data-pl-module="', module.id, '" aria-label="Buka Modul ', number, ': ', module.name, '">',
            '<span class="pl-module-number">', number, '</span>',
            '<span class="pl-module-name">', module.name, '</span>',
            '<svg class="pl-module-arrow" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="m9 18 6-6-6-6"/></svg>',
          '</button>',
        '</li>'
      ].join('');
    }).join('');

    const tabs = [
      { button: page.querySelector('#pl-tab-terarah'), view: page.querySelector('#pl-view-terarah'), name: 'terarah' },
      { button: page.querySelector('#pl-tab-jelajahi'), view: browseView, name: 'jelajahi' }
    ];

    function setView(name) {
      tabs.forEach((tab) => {
        const active = tab.name === name;
        tab.button.setAttribute('aria-selected', String(active));
        tab.button.tabIndex = active ? 0 : -1;
        tab.view.hidden = !active;
      });
      page.dataset.activeView = name;
    }

    function showProgram() {
      page.querySelector('#pl-module-detail').hidden = true;
      page.querySelector('#pl-program-view').hidden = false;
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
      const description = lab.querySelector('[data-pl-numberline-description]');
      if (!range || !ticks || !point || !guide || !label || !output || !description) return;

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
        if (value < 0) description.textContent = 'Bilangan negatif: posisinya berada di sebelah kiri nol.';
        else if (value > 0) description.textContent = 'Bilangan positif: posisinya berada di sebelah kanan nol.';
        else description.textContent = 'Nol: berada tepat di titik asal, bukan bilangan positif maupun negatif.';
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
      const index = modules.findIndex((item) => item.id === id);
      if (index < 0) return;
      const module = modules[index];
      const content = window.NalarineModuleContent && window.NalarineModuleContent[id];
      const articleShell = page.querySelector('#pl-module-article-shell');
      const article = page.querySelector('#pl-module-article');
      const overview = page.querySelector('#pl-module-overview');
      const activityHead = page.querySelector('#pl-activity-head');
      const learningSections = page.querySelector('#pl-learning-sections');
      const footer = page.querySelector('#pl-detail-footer');

      page.querySelector('#pl-module-title').textContent = module.name;
      page.querySelector('#pl-module-position').textContent =
        'Modul ' + String(index + 1).padStart(2, '0') + ' dari ' + String(modules.length).padStart(2, '0') + ' · Fondasi Matematika';

      if (content) {
        page.querySelector('#pl-module-summary').textContent = content.summary;
        overview.innerHTML =
          '<article class="pl-slot"><b>Tujuan pembelajaran</b><p>' + content.objectives + '</p></article>' +
          '<article class="pl-slot"><b>Prasyarat</b><p>' + content.prerequisite + '</p></article>';
        article.innerHTML = content.html;
        const headings = Array.from(article.querySelectorAll('section[id] > h3'));
        page.querySelector('#pl-article-toc').innerHTML = headings.map((heading) => {
          const section = heading.closest('section[id]');
          return '<li><a href="#' + section.id + '">' + heading.textContent + '</a></li>';
        }).join('');
        articleShell.hidden = false;
        activityHead.hidden = true;
        learningSections.hidden = true;
        footer.hidden = true;
        mountNumberLine(article);
        typesetModuleArticle(article);
      } else {
        page.querySelector('#pl-module-summary').textContent =
          'Kerangka modul tersedia. Materi lengkap akan dimasukkan setelah cakupan dan urutan pembahasannya ditetapkan.';
        articleShell.hidden = true;
        activityHead.hidden = false;
        learningSections.hidden = false;
        footer.hidden = false;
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

    list.addEventListener('click', (event) => {
      const button = event.target.closest('[data-pl-module]');
      if (button) openModule(button.dataset.plModule);
    });

    page.addEventListener('click', (event) => {
      if (event.target.closest('[data-pl-back]')) showProgram();
      if (event.target.closest('[data-pl-browse]')) setView('jelajahi');
    });

    window.Perpustakaan = {
      showBrowse: function () { setView('jelajahi'); },
      showGuided: function () { setView('terarah'); },
      showProgram: showProgram
    };

    setView('terarah');
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initPerpustakaan, { once: true });
  } else {
    initPerpustakaan();
  }
})();