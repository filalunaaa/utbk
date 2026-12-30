/* Perpustakaan UI prototype
   The existing Jelajahi Materi DOM and its rendering engine remain intact. */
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

    const units = [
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
    page.innerHTML = `
      <header class="pl-page-head">
        <div>
          <h1>Perpustakaan</h1>
          <p>Slot deskripsi halaman — diisi dengan penjelasan fungsi Perpustakaan dan perbedaan dua cara belajar.</p>
        </div>
      </header>

      <div class="pl-tabs" role="tablist" aria-label="Bagian Perpustakaan">
        <button class="pl-tab" id="pl-tab-terarah" type="button" role="tab" aria-selected="true" aria-controls="pl-view-terarah">Belajar Terarah</button>
        <button class="pl-tab" id="pl-tab-jelajahi" type="button" role="tab" aria-selected="false" aria-controls="perpustakaan-jelajahi" tabindex="-1">Jelajahi Materi</button>
      </div>

      <section class="pl-guided" id="pl-view-terarah" role="tabpanel" aria-labelledby="pl-tab-terarah">
        <div id="pl-path-view">
          <header class="pl-stage-intro">
            <div>
              <span class="pl-eyebrow">Jalur pembelajaran · Tahap pertama</span>
              <h2>Fondasi Matematika</h2>
              <p>Slot deskripsi tahap — diisi dengan tujuan fondasi dan alasan kompetensi ini perlu dibangun sebelum siswa mendalami PK dan PM.</p>
            </div>
          </header>

          <div class="pl-layout">
            <section aria-labelledby="pl-unit-heading">
              <div class="pl-section-title">
                <h3 id="pl-unit-heading">Urutan unit</h3>
                <span>8 unit rancangan</span>
              </div>
              <ol class="pl-unit-list" id="pl-unit-list"></ol>
            </section>

            <aside class="pl-structure" aria-labelledby="pl-structure-heading">
              <h3 id="pl-structure-heading">Informasi tahap</h3>
              <div class="pl-slot">
                <b>Tujuan pembelajaran</b>
                <p>Isi dengan kompetensi umum yang diharapkan setelah tahap fondasi diselesaikan.</p>
              </div>
              <div class="pl-slot">
                <b>Prasyarat awal</b>
                <p>Isi dengan kemampuan yang perlu dikenali melalui diagnostik sebelum siswa memulai jalur.</p>
              </div>
              <div class="pl-slot">
                <b>Kriteria penguasaan</b>
                <p>Isi dengan bukti pemahaman yang digunakan untuk menentukan kesiapan ke tahap berikutnya.</p>
              </div>
            </aside>
          </div>

          <section class="pl-next-stage" aria-labelledby="pl-next-heading">
            <h3 id="pl-next-heading">Jalur berikutnya</h3>
            <div class="pl-branches">
              <article class="pl-branch">
                <h4>Pengetahuan Kuantitatif</h4>
                <p>Slot deskripsi — diisi dengan cakupan kompetensi, karakter penalaran, dan tujuan jalur PK.</p>
              </article>
              <article class="pl-branch">
                <h4>Penalaran Matematika</h4>
                <p>Slot deskripsi — diisi dengan cakupan kompetensi, karakter penalaran, dan tujuan jalur PM.</p>
              </article>
            </div>
          </section>
        </div>

        <section class="pl-unit-detail" id="pl-unit-detail" hidden aria-live="polite">
          <div class="pl-detail-top">
            <div>
              <button class="pl-back" type="button" data-pl-back>
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="m15 18-6-6 6-6"/></svg>
                Kembali ke peta fondasi
              </button>
              <span class="pl-eyebrow">Fondasi Matematika · Rancangan unit</span>
              <h2 id="pl-unit-title">Nama unit</h2>
              <p id="pl-unit-summary">Slot deskripsi unit — diisi dengan ruang lingkup dan hasil belajar spesifik unit ini.</p>
            </div>
          </div>

          <div class="pl-learning-sections">
            <article class="pl-learning-slot">
              <span class="pl-eyebrow">Bagian 1</span>
              <h3>Materi konsep</h3>
              <p>Referensi ke penjelasan yang sudah tersedia di Jelajahi Materi. Konten tidak disalin atau ditulis ulang.</p>
              <span class="pl-placeholder">Slot data: ID materi dan bagian/subtopik yang menjadi rujukan.</span>
            </article>
            <article class="pl-learning-slot">
              <span class="pl-eyebrow">Bagian 2</span>
              <h3>Contoh dan pembahasan</h3>
              <p>Contoh terselesaikan yang menerangkan alasan pemilihan pendekatan dan setiap langkah perhitungan.</p>
              <span class="pl-placeholder">Slot data: referensi contoh atau konten worked example.</span>
            </article>
            <article class="pl-learning-slot">
              <span class="pl-eyebrow">Bagian 3</span>
              <h3>Eksplorasi dan visualisasi</h3>
              <p>Referensi ke diagram, grafik, atau laboratorium interaktif yang membantu membangun intuisi konsep.</p>
              <span class="pl-placeholder">Slot data: ID visualisasi atau lab yang digunakan kembali.</span>
            </article>
            <article class="pl-learning-slot">
              <span class="pl-eyebrow">Bagian 4</span>
              <h3>Latihan terbimbing</h3>
              <p>Latihan bertahap dengan petunjuk dan umpan balik yang membantu siswa memperbaiki proses berpikir.</p>
              <span class="pl-placeholder">Slot data: kumpulan soal, urutan petunjuk, dan aturan umpan balik.</span>
            </article>
            <article class="pl-learning-slot">
              <span class="pl-eyebrow">Bagian 5</span>
              <h3>Latihan mandiri</h3>
              <p>Soal baru untuk menerapkan konsep tanpa petunjuk, dengan variasi tingkat kesulitan dan konteks.</p>
              <span class="pl-placeholder">Slot data: kumpulan soal penerapan dan pengayaan.</span>
            </article>
            <article class="pl-learning-slot">
              <span class="pl-eyebrow">Bagian 6</span>
              <h3>Evaluasi penguasaan</h3>
              <p>Asesmen untuk memeriksa ketercapaian tujuan serta menentukan penguatan atau materi berikutnya.</p>
              <span class="pl-placeholder">Slot data: asesmen, ambang penguasaan, dan rekomendasi remediasi.</span>
            </article>
          </div>

          <div class="pl-detail-footer">
            <p>Unit ini masih berupa kerangka UI. Belum ada materi, soal, atau aturan progres yang diaktifkan.</p>
            <button class="pl-text-action" type="button" data-pl-browse>
              Lihat perpustakaan materi
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg>
            </button>
          </div>
        </section>
      </section>
    `;

    root.appendChild(page);
    root.appendChild(browseView);
    root.dataset.perpustakaanReady = 'true';

    const list = page.querySelector('#pl-unit-list');
    list.innerHTML = units.map((unit, index) => `
      <li>
        <button class="pl-unit-row" type="button" data-pl-unit="${unit.id}" aria-label="Buka rancangan unit ${unit.name}">
          <span class="pl-unit-number">${String(index + 1).padStart(2, '0')}</span>
          <span class="pl-unit-name">${unit.name}</span>
          <svg class="pl-unit-arrow" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="m9 18 6-6-6-6"/></svg>
        </button>
      </li>
    `).join('');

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

    function showPath() {
      page.querySelector('#pl-unit-detail').hidden = true;
      page.querySelector('#pl-path-view').hidden = false;
    }

    function openUnit(id) {
      const unit = units.find((item) => item.id === id);
      if (!unit) return;
      page.querySelector('#pl-unit-title').textContent = unit.name;
      page.querySelector('#pl-unit-summary').textContent =
        'Slot deskripsi unit — diisi dengan ruang lingkup, prasyarat spesifik, dan hasil belajar yang dapat diamati.';
      page.querySelector('#pl-path-view').hidden = true;
      page.querySelector('#pl-unit-detail').hidden = false;
      page.querySelector('#pl-unit-detail').scrollIntoView({ block: 'start', behavior: 'smooth' });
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
      const button = event.target.closest('[data-pl-unit]');
      if (button) openUnit(button.dataset.plUnit);
    });

    page.addEventListener('click', (event) => {
      if (event.target.closest('[data-pl-back]')) showPath();
      if (event.target.closest('[data-pl-browse]')) setView('jelajahi');
    });

    window.Perpustakaan = {
      showBrowse: function () { setView('jelajahi'); },
      showGuided: function () { setView('terarah'); },
      showPath: showPath
    };

    setView('terarah');
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initPerpustakaan, { once: true });
  } else {
    initPerpustakaan();
  }
})();
