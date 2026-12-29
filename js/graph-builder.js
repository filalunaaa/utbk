/* Nalarine Graph Builder — graph configuration editor and student renderer. */
(function () {
  'use strict';

  var palette = ['#2563eb', '#0f9d78', '#e08a22', '#8b5cf6', '#e05274', '#0891b2'];
  var chartInstances = new Set();
  var solidObservers = new Set();
  var editorRoot = null;
  var draft = null;
  var editorMode = 'off';
  var nextSvgId = 0;
  var solidEditorViewMemory = null;
  var solidLabViewMemory = null;

  function esc(v) {
    return String(v == null ? '' : v).replace(/&/g, '&amp;').replace(/</g, '&lt;')
      .replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }
  function clone(v) { return v == null ? v : JSON.parse(JSON.stringify(v)); }
  function number(v, fallback) {
    var n = Number(v);
    return Number.isFinite(n) ? n : fallback;
  }
  function rangeValue(v, fallback) {
    if (Array.isArray(v) && v.length === 2) return [number(v[0], fallback[0]), number(v[1], fallback[1])];
    return fallback.slice();
  }
  function safeRange(r, name) {
    if (!Array.isArray(r) || r.length !== 2 || !r.every(Number.isFinite) || r[0] >= r[1]) {
      return name + ' harus berisi nilai minimum dan maksimum yang valid, dengan minimum lebih kecil.';
    }
    if (Math.abs(r[0]) > 1000000 || Math.abs(r[1]) > 1000000) return name + ' terlalu lebar.';
    return '';
  }
  function blank(type) {
    var base = { versi: 1, judul: 'Grafik baru' };
    if (type === 'bar') return Object.assign(base, { jenis: 'bar', sumbuX: 'Kategori', sumbuY: 'Nilai', namaDataset: 'Jumlah', kategori: [{ nama: 'A', nilai: 5 }, { nama: 'B', nilai: 8 }, { nama: 'C', nilai: 3 }] });
    if (type === 'line') return Object.assign(base, { jenis: 'line', sumbuX: 'Waktu', sumbuY: 'Nilai', kategori: ['Jan', 'Feb', 'Mar'], datasets: [{ nama: 'Dataset 1', nilai: [4, 7, 5] }] });
    if (type === 'pie') return Object.assign(base, { jenis: 'pie', kategori: [{ nama: 'Kategori A', nilai: 40 }, { nama: 'Kategori B', nilai: 35 }, { nama: 'Kategori C', nilai: 25 }], tampilkanNamaKategori: true });
    if (type === 'bangun-ruang') return Object.assign(base, { jenis: 'bangun_ruang', bentuk: 'kubus', sisi: 5, panjang: 6, lebar: 4, tinggi: 5, alas: 4, tinggiAlas: 3, panjangPrisma: 6, panjangAlas: 5, lebarAlas: 4, jariJari: 3, jumlahSisi: 5, labelUkuran: true });
    if (type === 'bangun-datar') return Object.assign(base, { jenis: 'bangun_datar', bentuk: 'persegi_panjang', panjang: 8, lebar: 5, alas: 8, tinggi: 6, sisi: 6, diagonal: 8, jariJari: 4, labelUkuran: true, tandaKongruen: true });
    if (type === 'geometry-2d') return Object.assign(base, { jenis: 'geometry_scene', sceneWidth: 1000, sceneHeight: 620, selectedId: 'geo-1', objects: [
      { id: 'geo-1', type: 'segment', x: 180, y: 190, w: 260, h: 0, label: 'AB', stroke: '#2456a6', fill: 'none', strokeWidth: 4, size: 22 },
      { id: 'geo-2', type: 'point', x: 180, y: 190, w: 40, h: 40, label: 'A', stroke: '#2456a6', fill: '#ffffff', strokeWidth: 3, size: 20 },
      { id: 'geo-3', type: 'point', x: 440, y: 190, w: 40, h: 40, label: 'B', stroke: '#2456a6', fill: '#ffffff', strokeWidth: 3, size: 20 }
    ] });
    if (type.indexOf('fungsi-') === 0) {
      var sub = type.slice(7);
      var expr = sub === 'linear' ? '2*x+1' : sub === 'kuadrat' ? 'x^2-2*x-3' : sub === 'eksponen' ? '2^x' : 'sin(x)';
      return Object.assign(base, { jenis: 'fungsi', subjenis: sub, fungsi: [{ nama: 'f(x)', persamaan: expr }] });
    }
    if (type === 'koordinat') return Object.assign(base, { jenis: 'koordinat', titik: [{ nama: 'A', x: -2, y: 1 }, { nama: 'B', x: 1, y: 3 }, { nama: 'C', x: 4, y: -1 }], hubungkan: true });
    return Object.assign(base, { jenis: 'pertidaksamaan', pertidaksamaan: 'y >= 2*x+1' });
  }
  function typeFromGraph(g) {
    if (!g) return 'bar';
    if (g.jenis === 'fungsi') {
      var functionSubtype = String(g.subjenis || 'lainnya');
      return 'fungsi-' + (['linear', 'kuadrat', 'eksponen', 'lainnya', 'gabungan'].indexOf(functionSubtype) >= 0 ? functionSubtype : 'lainnya');
    }
    if (g.jenis === 'bangun_ruang') return 'bangun-ruang';
    if (g.jenis === 'geometry_scene') return 'geometry-2d';
    if (g.jenis === 'bangun_datar') return 'bangun-datar';
    if (['bar', 'line', 'pie', 'koordinat', 'pertidaksamaan'].indexOf(g.jenis) >= 0) return g.jenis;
    if (['fungsi-linear', 'fungsi-kuadrat', 'fungsi-eksponen', 'fungsi-lainnya'].indexOf(g.jenis) >= 0) return g.jenis;
    return 'bar';
  }
  function normalize(g) {
    if (typeof g === 'string') {
      try { g = JSON.parse(g); } catch (e) { return null; }
    }
    if (!g || typeof g !== 'object') return null;
    var out = clone(g);
    if (out.jenis && String(out.jenis).indexOf('fungsi-') === 0) {
      out.subjenis = String(out.jenis).slice(7);
      out.jenis = 'fungsi';
    }
    if (out.jenis === 'fungsi') {
      out.fungsi = Array.isArray(out.fungsi) ? out.fungsi.map(function (f, i) {
        if (typeof f === 'string') return { nama: 'f' + (i ? i + 1 : '') + '(x)', persamaan: f };
        return { nama: f.nama || 'f(x)', persamaan: f.persamaan || f.expr || 'x' };
      }) : [];
    }
    if (out.jenis === 'koordinat' && !Array.isArray(out.titik) && Array.isArray(out.points)) out.titik = out.points;
    if (out.jenis === 'koordinat' && Array.isArray(out.titik)) {
      out.titik = out.titik.map(function (p, i) { return { nama: p.nama || p.name || String.fromCharCode(65 + i), x: number(p.x, 0), y: number(p.y, 0) }; });
    }
    if (out.jenis === 'line' && !Array.isArray(out.kategori) && Array.isArray(out.labels)) out.kategori = out.labels;
    if (out.jenis === 'line' && Array.isArray(out.datasets)) {
      out.datasets = out.datasets.map(function (d) { return { nama: d.nama || d.label || 'Dataset', nilai: d.nilai || d.data || [] }; });
    }
    return out;
  }

  /* Math.js parser with a strict AST allowlist. No eval(), Function(), assignments,
     property access, arrays, objects, or arbitrary function calls are permitted. */
  function compileSafe(expression) {
    var text = String(expression || '').trim().replace(/^\s*y\s*=\s*/i, '');
    if (!text || text.length > 180) throw new Error('Persamaan kosong atau terlalu panjang.');
    if (!window.math || typeof window.math.parse !== 'function') throw new Error('Parser matematika belum termuat. Periksa koneksi lalu muat ulang halaman.');
    var tree;
    try { tree = window.math.parse(text); } catch (e) { throw new Error('Persamaan tidak dapat dibaca: ' + e.message); }
    var count = 0;
    var symbols = { x: true, pi: true, e: true };
    var funcs = { sqrt: true, abs: true, sin: true, cos: true, tan: true, asin: true, acos: true, atan: true, exp: true, log: true, log10: true, ln: true };
    function inspect(node, depth) {
      count++;
      if (count > 100 || depth > 18) throw new Error('Persamaan terlalu kompleks.');
      if (node.isConstantNode) {
        if (typeof node.value !== 'number' || !Number.isFinite(node.value)) throw new Error('Hanya konstanta angka yang diperbolehkan.');
        return;
      }
      if (node.isSymbolNode) {
        if (!symbols[node.name]) throw new Error('Simbol "' + node.name + '" tidak diizinkan. Gunakan variabel x.');
        return;
      }
      if (node.isOperatorNode) {
        if (['+', '-', '*', '/', '^', '%'].indexOf(node.op) < 0) throw new Error('Operator "' + node.op + '" tidak diizinkan.');
        node.args.forEach(function (arg) { inspect(arg, depth + 1); });
        return;
      }
      if (node.isParenthesisNode) { inspect(node.content, depth + 1); return; }
      if (node.isFunctionNode) {
        var fnName = node.fn && node.fn.name ? node.fn.name : node.name;
        if (!funcs[fnName]) throw new Error('Fungsi "' + fnName + '" tidak diizinkan.');
        node.args.forEach(function (arg) { inspect(arg, depth + 1); });
        return;
      }
      throw new Error('Bentuk persamaan ini tidak diizinkan.');
    }
    inspect(tree, 0);
    var compiled = tree.compile();
    return function (x) {
      try {
        var value = compiled.evaluate({ x: x, pi: Math.PI, e: Math.E });
        return typeof value === 'number' && Number.isFinite(value) ? value : NaN;
      } catch (e) { return NaN; }
    };
  }
  function validation(g) {
    if (!g || typeof g !== 'object') return 'Grafik belum dipilih.';
    if (String(g.judul || '').length > 120) return 'Judul grafik maksimal 120 karakter.';
    if (['bar', 'line', 'pie', 'fungsi', 'koordinat', 'pertidaksamaan', 'bangun_ruang', 'bangun_datar', 'geometry_scene'].indexOf(g.jenis) < 0) return 'Jenis visualisasi tidak dikenal.';
    if (g.jenis === 'bar') {
      if (!Array.isArray(g.kategori) || !g.kategori.length) return 'Grafik batang membutuhkan minimal satu kategori.';
      if (g.kategori.length > 40) return 'Maksimal 40 kategori.';
      if (g.kategori.some(function (x) { return !String(x.nama || '').trim() || !Number.isFinite(Number(x.nilai)); })) return 'Setiap kategori grafik batang harus memiliki nama dan nilai angka yang valid.';
    }
    if (g.jenis === 'line') {
      if (!Array.isArray(g.kategori) || !g.kategori.length || !Array.isArray(g.datasets) || !g.datasets.length) return 'Grafik garis membutuhkan kategori dan minimal satu dataset.';
      if (g.kategori.length > 40 || g.datasets.length > 8) return 'Grafik garis dibatasi hingga 40 titik dan 8 dataset.';
      if (g.datasets.some(function (d) { return !String(d.nama || '').trim() || !Array.isArray(d.nilai) || d.nilai.length !== g.kategori.length || d.nilai.some(function (v) { return !Number.isFinite(Number(v)); }); })) return 'Jumlah nilai setiap dataset harus sama dengan jumlah kategori dan semuanya berupa angka.';
    }
    if (g.jenis === 'pie') {
      if (!Array.isArray(g.kategori) || !g.kategori.length || g.kategori.length > 30) return 'Diagram lingkaran membutuhkan 1–30 kategori.';
      if (g.kategori.some(function (x) { return !String(x.nama || '').trim() || !Number.isFinite(Number(x.nilai)) || Number(x.nilai) < 0; })) return 'Kategori diagram lingkaran harus memiliki nama dan nilai nol atau lebih.';
      if (g.kategori.reduce(function (a, x) { return a + Number(x.nilai); }, 0) <= 0) return 'Jumlah nilai diagram lingkaran harus lebih dari nol.';
    }
    if (g.jenis === 'geometry_scene') {
      if (!Array.isArray(g.objects) || !g.objects.length) return 'Kanvas harus memiliki minimal satu objek.';
      if (g.objects.length > 100) return 'Maksimal 100 objek dalam satu kanvas.';
      var allowedGeometry = ['point','segment','line','ray','circle','rectangle','triangle','text'], ids = {};
      for (var gi=0; gi<g.objects.length; gi++) {
        var ob=g.objects[gi];
        if (!ob || allowedGeometry.indexOf(ob.type)<0) return 'Ada objek geometri dengan jenis yang tidak dikenal.';
        if (!String(ob.id||'') || ids[ob.id]) return 'ID setiap objek harus unik.';
        ids[ob.id]=true;
        if ([ob.x,ob.y].some(function(v){return !Number.isFinite(Number(v)) || Math.abs(Number(v))>10000;})) return 'Posisi objek harus berupa koordinat yang valid.';
        if ([ob.w,ob.h,ob.size,ob.strokeWidth].some(function(v){return v!=null && (!Number.isFinite(Number(v)) || Math.abs(Number(v))>10000);})) return 'Ukuran objek tidak valid.';
        if (String(ob.label||'').length>60) return 'Label objek maksimal 60 karakter.';
      }
      return '';
    }
    if (g.jenis === 'fungsi') {
      if (!Array.isArray(g.fungsi) || !g.fungsi.length || g.fungsi.length > 8) return 'Tambahkan 1–8 fungsi.';
      try { g.fungsi.forEach(function (f) { compileSafe(f.persamaan); }); } catch (e) { return e.message; }
    }
    if (g.jenis === 'koordinat') {
      if (!Array.isArray(g.titik) || !g.titik.length || g.titik.length > 40) return 'Grafik koordinat membutuhkan 1–40 titik.';
      if (g.titik.some(function (p) { return !String(p.nama || '').trim() || !Number.isFinite(Number(p.x)) || !Number.isFinite(Number(p.y)); })) return 'Setiap titik harus memiliki nama serta koordinat X dan Y berupa angka.';
    }
    if (g.jenis === 'bangun_datar') {
      var dv=['persegi','persegi_panjang','segitiga_sama_sisi','segitiga_siku_siku','segitiga_sama_kaki','jajar_genjang','belah_ketupat','trapesium','layang_layang','lingkaran','setengah_lingkaran'];
      if(dv.indexOf(String(g.bentuk||''))<0)return 'Pilih jenis bangun datar yang tersedia.';
      var dk=['lingkaran','setengah_lingkaran'].indexOf(g.bentuk)>=0?['jariJari']:g.bentuk==='persegi'||g.bentuk==='segitiga_sama_sisi'?['sisi']:g.bentuk==='persegi_panjang'?['panjang','lebar']:g.bentuk==='belah_ketupat'||g.bentuk==='layang_layang'?['sisi','diagonal']:['alas','tinggi'];
      if(dk.some(function(k){return !Number.isFinite(Number(g[k]))||Number(g[k])<=0||Number(g[k])>10000;}))return 'Ukuran bangun datar harus lebih dari 0 dan maksimal 10.000.';
    }
    if (g.jenis === 'bangun_ruang') {
      var bentuk = String(g.bentuk || '');
      var bentukValid = ['kubus','balok','prisma_segitiga','prisma_segi_lima','prisma_segi_enam','prisma_segi_tujuh','prisma_segi_delapan','prisma_segi_sepuluh','prisma_segi_duabelas','limas_segitiga','limas_segiempat','limas_segi_lima','limas_segi_enam','limas_segi_tujuh','limas_segi_delapan','limas_segi_sepuluh','limas_segi_duabelas','tabung','kerucut','bola','komposit'];
      if (bentukValid.indexOf(bentuk) < 0) return 'Pilih jenis bangun ruang yang tersedia.';
      if (bentuk === 'komposit') {
        if (!Array.isArray(g.komponen3D) || !g.komponen3D.length || g.komponen3D.length > 40) return 'Model gabungan membutuhkan 1–40 komponen 3D.';
        var allowedParts = ['bola','tabung','kerucut','balok'];
        for (var ci=0; ci<g.komponen3D.length; ci++) {
          var part=g.komponen3D[ci];
          if (!part || allowedParts.indexOf(part.bentuk)<0) return 'Setiap komponen harus berupa bola, tabung, kerucut, atau balok.';
          if (!Array.isArray(part.posisi)||part.posisi.length!==3||!part.posisi.every(function(v){return Number.isFinite(Number(v))&&Math.abs(Number(v))<=10000;})) return 'Posisi komponen harus memiliki koordinat X, Y, Z yang valid.';
          if (!Array.isArray(part.skala)||part.skala.length!==3||!part.skala.every(function(v){return Number.isFinite(Number(v))&&Number(v)>0&&Number(v)<=1000;})) return 'Skala X, Y, Z setiap komponen harus lebih dari 0 dan maksimal 1.000.';
          if (part.rotasi!=null&&(!Array.isArray(part.rotasi)||part.rotasi.length!==3||!part.rotasi.every(function(v){return Number.isFinite(Number(v))&&Math.abs(Number(v))<=3600;}))) return 'Rotasi komponen harus berupa tiga sudut yang valid.';
          if (part.warna!=null&&!validSolidColor(part.warna)) return 'Warna komponen tidak valid.';
        }
      } else {
        var keys = bentuk === 'kubus' ? ['sisi'] :
          bentuk === 'balok' ? ['panjang', 'lebar', 'tinggi'] :
          bentuk === 'prisma_segitiga' ? ['alas', 'tinggiAlas', 'panjangPrisma'] :
          bentuk === 'limas_segiempat' ? ['panjangAlas', 'lebarAlas', 'tinggi'] :
          bentuk === 'limas_segitiga' ? ['jariJari','tinggi'] :
          (bentuk === 'tabung' || bentuk === 'kerucut') ? ['jariJari', 'tinggi'] :
          bentuk.indexOf('prisma_segi_')===0 ? ['jariJari','tinggi','panjangPrisma'] :
          bentuk.indexOf('limas_segi_')===0 && bentuk!=='limas_segiempat' ? ['jariJari','tinggi'] : ['jariJari'];
        if (keys.some(function (key) { return !Number.isFinite(Number(g[key])) || Number(g[key]) <= 0 || Number(g[key]) > 10000; })) return 'Semua ukuran bangun ruang harus berupa angka lebih dari 0 dan maksimal 10.000.';
      }
      if(g.warnaRusuk&&Object.keys(g.warnaRusuk).some(function(key){return !/^\d+$/.test(key)||!validSolidColor(g.warnaRusuk[key]);}))return 'Warna rusuk tidak valid.';
      if(g.warnaSisi&&Object.keys(g.warnaSisi).some(function(key){return !/^\d+$/.test(key)||!validSolidColor(g.warnaSisi[key]);}))return 'Warna bidang tidak valid.';
      if(g.opasitasSisi&&Object.keys(g.opasitasSisi).some(function(key){return !/^\d+$/.test(key)||!validSolidOpacity(g.opasitasSisi[key]);}))return 'Opasitas bidang harus antara 0% dan 100%.';
      if(g.sisiTersembunyi!=null&&(!Array.isArray(g.sisiTersembunyi)||g.sisiTersembunyi.some(function(index){return !Number.isInteger(Number(index))||Number(index)<0;})))return 'Daftar bidang tersembunyi tidak valid.';
      if(g.potongan){
        if([g.potongan.arah,g.potongan.kemiringan,g.potongan.posisi].some(function(value){return value!=null&&!Number.isFinite(Number(value));}))return 'Parameter bidang potong harus berupa angka.';
        if(g.potongan.kemiringan!=null&&(Number(g.potongan.kemiringan)<-90||Number(g.potongan.kemiringan)>90))return 'Kemiringan bidang potong harus antara -90° dan 90°.';
        if(g.potongan.warna!=null&&!validSolidColor(g.potongan.warna))return 'Warna bidang potong tidak valid.';
        if(g.potongan.sisi!=null&&['positif','negatif'].indexOf(g.potongan.sisi)<0)return 'Sisi potongan tidak valid.';
      }
      var measureGeometry=solidGeometry(g);
      if(g.titikBantu3D!=null&&(!Array.isArray(g.titikBantu3D)||g.titikBantu3D.length>30||
        g.titikBantu3D.some(function(point){
          return !point||typeof point.nama!=='string'||!point.nama.trim()||point.nama.length>12||
            [point.x,point.y,point.z].some(function(value){
              return value===null||value===undefined||String(value).trim()===''||
                !Number.isFinite(Number(value))||Math.abs(Number(value))>10000;
            });
        })))return 'Titik bantu 3D harus memiliki nama dan koordinat X, Y, Z yang valid.';
      if(g.dimensiCerdas!=null&&(!Array.isArray(g.dimensiCerdas)||g.dimensiCerdas.length>20))return 'Maksimal 20 anotasi ukuran dapat ditambahkan.';
      if(Array.isArray(g.dimensiCerdas)){
        for(var mdi=0;mdi<g.dimensiCerdas.length;mdi++){
          var measure=g.dimensiCerdas[mdi],kind=measure&&measure.jenis;
          if(!measure||['jarak','sudut'].indexOf(kind)<0)return 'Jenis pengukuran harus berupa jarak atau sudut.';
          var pointA=resolveSolidMeasurePoint(measure.a,g,measureGeometry);
          var pointB=resolveSolidMeasurePoint(measure.b,g,measureGeometry);
          var pointC=kind==='sudut'?resolveSolidMeasurePoint(measure.c,g,measureGeometry):null;
          if(!pointA||!pointB||(kind==='sudut'&&!pointC))return 'Pilih titik yang tersedia untuk setiap pengukuran.';
          if(!validSolidColor(measure.warna||'#0f172a'))return 'Warna anotasi ukuran tidak valid.';
          if(measure.label!=null&&String(measure.label).length>36)return 'Nama ukuran maksimal 36 karakter.';
          if(measure.satuan!=null&&String(measure.satuan).length>12)return 'Satuan ukuran maksimal 12 karakter.';
          var ab=pointA.point.map(function(value,index){return value-pointB.point[index];});
          if(Math.hypot(ab[0],ab[1],ab[2])<1e-9)return 'Dua titik pengukuran jarak tidak boleh berimpit.';
          if(kind==='sudut'){
            var cb=pointC.point.map(function(value,index){return value-pointB.point[index];});
            if(Math.hypot(cb[0],cb[1],cb[2])<1e-9)return 'Titik pembentuk sudut tidak boleh berimpit.';
          }
        }
      }
    }
    if (g.jenis === 'pertidaksamaan') {
      var m = String(g.pertidaksamaan || '').replace(/≥/g, '>=').replace(/≤/g, '<=').match(/^\s*y\s*(>=|<=|>|<)\s*(.+)$/i);
      if (!m) return 'Gunakan bentuk pertidaksamaan seperti y >= 2*x + 1.';
      try { compileSafe(m[2]); } catch (e) { return e.message; }
    }
    return '';
  }


  /* Renderer bangun ruang 3D berbasis proyeksi ortografis. */
  function solidGeometry(g) {
    var v=[],edges=[],faces=[],i,n=40,b=g.bentuk;
    function edge(a,c){edges.push([a,c]);}
    if(b==='komposit'){
      var faceColors=[],edgeColors=[],parts=Array.isArray(g.komponen3D)?g.komponen3D:[];
      parts.forEach(function(part){
        var child={bentuk:part.bentuk,isCompositePart:true,sisi:1,panjang:1,lebar:1,tinggi:1,jariJari:1};
        var shape=solidGeometry(child),offset=v.length,position=part.posisi||[0,0,0],scale=part.skala||[1,1,1],rotation=part.rotasi||[0,0,0];
        var rx=Number(rotation[0]||0)*Math.PI/180,ry=Number(rotation[1]||0)*Math.PI/180,rz=Number(rotation[2]||0)*Math.PI/180;
        var cx=Math.cos(rx),sx=Math.sin(rx),cy=Math.cos(ry),sy=Math.sin(ry),cz=Math.cos(rz),sz=Math.sin(rz);
        function transform(point){
          var x=point[0]*Number(scale[0]),y=point[1]*Number(scale[1]),z=point[2]*Number(scale[2]);
          var y1=y*cx-z*sx,z1=y*sx+z*cx;
          var x2=x*cy+z1*sy,z2=-x*sy+z1*cy;
          var x3=x2*cz-y1*sz,y3=x2*sz+y1*cz;
          return [x3+Number(position[0]),y3+Number(position[1]),z2+Number(position[2])];
        }
        shape.vertices.forEach(function(point){v.push(transform(point));});
        shape.edges.forEach(function(item){edges.push([item[0]+offset,item[1]+offset]);edgeColors.push(part.warna||'#6b6258');});
        shape.faces.forEach(function(face){faces.push(face.map(function(index){return index+offset;}));faceColors.push(part.warna||'#a59a8a');});
      });
      return {vertices:v,edges:edges,faces:faces,faceColors:faceColors,edgeColors:edgeColors};
    }else if(b==='kubus'||b==='balok'){
      var p=b==='kubus'?Number(g.sisi):Number(g.panjang),l=b==='kubus'?Number(g.sisi):Number(g.lebar),t=b==='kubus'?Number(g.sisi):Number(g.tinggi);
      v=[[-p/2,-l/2,0],[p/2,-l/2,0],[p/2,l/2,0],[-p/2,l/2,0],[-p/2,-l/2,t],[p/2,-l/2,t],[p/2,l/2,t],[-p/2,l/2,t]];
      [[0,1],[1,2],[2,3],[3,0],[4,5],[5,6],[6,7],[7,4],[0,4],[1,5],[2,6],[3,7]].forEach(function(e){edge(e[0],e[1]);});
      faces=[[0,1,2,3],[4,5,6,7],[0,1,5,4],[1,2,6,5],[2,3,7,6],[3,0,4,7]];
    }else if(b==='limas_segiempat'){
      var pw=Number(g.panjangAlas),lw=Number(g.lebarAlas),ht=Number(g.tinggi);
      v=[[-pw/2,-lw/2,0],[pw/2,-lw/2,0],[pw/2,lw/2,0],[-pw/2,lw/2,0],[0,0,ht]];
      [[0,1],[1,2],[2,3],[3,0],[0,4],[1,4],[2,4],[3,4]].forEach(function(e){edge(e[0],e[1]);});
      faces=[[0,1,2,3],[0,1,4],[1,2,4],[2,3,4],[3,0,4]];
    }else if(b==='limas_segitiga'){
      var triRadius=Number(g.jariJari),triHeight=Number(g.tinggi);
      for(i=0;i<3;i++){var triAngle=-Math.PI/2+2*Math.PI*i/3;v.push([triRadius*Math.cos(triAngle),triRadius*Math.sin(triAngle),0]);}
      v.push([0,0,triHeight]);
      for(i=0;i<3;i++){var triNext=(i+1)%3;edge(i,triNext);edge(i,3);faces.push([i,triNext,3]);}
      faces.push([2,1,0]);
    }else if(b==='prisma_segitiga'){
      var a=Number(g.alas),h=Number(g.tinggiAlas),len=Number(g.panjangPrisma),tri=[[-a/2,-h/3],[a/2,-h/3],[0,2*h/3]];
      tri.forEach(function(p){v.push([p[0],p[1],-len/2]);});tri.forEach(function(p){v.push([p[0],p[1],len/2]);});
      [[0,1],[1,2],[2,0],[3,4],[4,5],[5,3],[0,3],[1,4],[2,5]].forEach(function(e){edge(e[0],e[1]);});
      faces=[[0,1,2],[3,4,5],[0,1,4,3],[1,2,5,4],[2,0,3,5]];
    }else if(b.indexOf('prisma_segi_')===0||b.indexOf('limas_segi_')===0){
      var sideToken=b.replace(/^(prisma|limas)_segi_/,'');var sideMap={lima:5,enam:6,tujuh:7,delapan:8,sepuluh:10,duabelas:12};var sides=b==='limas_segiempat'?4:(b.indexOf('segitiga')>=0?3:(sideMap[sideToken]||5)),rad=Number(g.jariJari),height=Number(g.tinggi),isPrism=b.indexOf('prisma_')===0,depth=isPrism?Number(g.panjangPrisma):0,base=[];
      for(i=0;i<sides;i++){var ang=-Math.PI/2+2*Math.PI*i/sides;base.push([rad*Math.cos(ang),rad*Math.sin(ang)]);}
      if(isPrism){base.forEach(function(p){v.push([p[0],p[1],-depth/2]);});base.forEach(function(p){v.push([p[0],p[1],depth/2]);});for(i=0;i<sides;i++){var nx=(i+1)%sides;edge(i,nx);edge(sides+i,sides+nx);edge(i,sides+i);faces.push([i,nx,sides+nx,sides+i]);}faces.push(Array.from({length:sides},function(_,k){return sides-1-k;}));faces.push(Array.from({length:sides},function(_,k){return sides+k;}));}
      else{base.forEach(function(p){v.push([p[0],p[1],0]);});var apex=v.length;v.push([0,0,height]);for(i=0;i<sides;i++){var nn=(i+1)%sides;edge(i,nn);edge(i,apex);faces.push([i,nn,apex]);}faces.push(Array.from({length:sides},function(_,k){return sides-1-k;}));}
    }else if(b==='tabung'){
      var r=Number(g.jariJari),hh=Number(g.tinggi);
      for(i=0;i<n;i++){var an=2*Math.PI*i/n;v.push([r*Math.cos(an),r*Math.sin(an),0]);}
      for(i=0;i<n;i++){var an2=2*Math.PI*i/n;v.push([r*Math.cos(an2),r*Math.sin(an2),hh]);}
      for(i=0;i<n;i++){var j=(i+1)%n;edge(i,j);edge(n+i,n+j);if(i%5===0)edge(i,n+i);faces.push([i,j,n+j,n+i]);}
      faces.push(Array.from({length:n},function(_,k){return n-1-k;}));faces.push(Array.from({length:n},function(_,k){return n+k;}));
    }else if(b==='kerucut'){
      var rc=Number(g.jariJari),hc=Number(g.tinggi),apex=n;
      for(i=0;i<n;i++){var ac=2*Math.PI*i/n;v.push([rc*Math.cos(ac),rc*Math.sin(ac),0]);}
      v.push([0,0,hc]);
      for(i=0;i<n;i++){var k=(i+1)%n;edge(i,k);if(i%4===0)edge(i,apex);faces.push([i,k,apex]);}
      faces.push(Array.from({length:n},function(_,k){return n-1-k;}));
    }else if(b==='bola'){
      var rb=Number(g.jariJari),lat=12,lon=28;
      for(var il=0;il<=lat;il++){var phi=-Math.PI/2+Math.PI*il/lat;for(var jl=0;jl<lon;jl++){var theta=2*Math.PI*jl/lon;v.push([rb*Math.cos(phi)*Math.cos(theta),rb*Math.cos(phi)*Math.sin(theta),rb*Math.sin(phi)]);}}
      for(var row=0;row<=lat;row++)for(var col=0;col<lon;col++){
        var idx=row*lon+col,next=row*lon+(col+1)%lon;
        if(row<lat){
          if(!g.isCompositePart||col%4===0)edge(idx,(row+1)*lon+col);
          if(g.isCompositePart||col%4===0)faces.push([idx,next,(row+1)*lon+(col+1)%lon,(row+1)*lon+col]);
        }
        if(row>0&&(!g.isCompositePart||row%3===0))edge(idx,next);
      }
    }
    return {vertices:v,edges:edges,faces:faces};
  }


  // Shared edited geometry for projection and net modes, including manual cuts.
  function makeEditedSolidGeometry(base,g){
    var cut=g.potongan||{},active=!!cut.aktif;
    if(!active)return{vertices:base.vertices,edges:base.edges,faces:base.faces,
      faceSourceIndices:base.faces.map(function(_,i){return i;}),edgeSourceIndices:base.edges.map(function(_,i){return i;})};
    var normal=solidCutNormal(cut.arah,cut.kemiringan),offset=Number(cut.posisi)||0,keepPositive=cut.sisi!=='negatif';
    function signedDistance(p){return p[0]*normal[0]+p[1]*normal[1]+p[2]*normal[2]-offset;}
    function kept(p){var d=signedDistance(p);return keepPositive?d>=-1e-8:d<=1e-8;}
    function intersect(a,b,da,db){var den=da-db,t=Math.abs(den)<1e-12?.5:da/den;t=Math.max(0,Math.min(1,t));return[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,a[2]+(b[2]-a[2])*t];}
    function close(a,b){return Math.hypot(a[0]-b[0],a[1]-b[1],a[2]-b[2])<1e-7;}
    function pointOnSegment(p,a,b){
      var ab=[b[0]-a[0],b[1]-a[1],b[2]-a[2]],ap=[p[0]-a[0],p[1]-a[1],p[2]-a[2]],l2=ab[0]*ab[0]+ab[1]*ab[1]+ab[2]*ab[2];
      if(l2<1e-14)return close(p,a);var t=(ap[0]*ab[0]+ap[1]*ab[1]+ap[2]*ab[2])/l2;
      if(t< -1e-7||t>1+1e-7)return false;return close(p,[a[0]+t*ab[0],a[1]+t*ab[1],a[2]+t*ab[2]]);
    }
    function sourceEdgeForSegment(a,b,face){
      for(var i=0;i<face.length;i++){
        var ia=face[i],ib=face[(i+1)%face.length],pa=base.vertices[ia],pb=base.vertices[ib];
        if(pointOnSegment(a,pa,pb)&&pointOnSegment(b,pa,pb)){
          for(var ei=0;ei<base.edges.length;ei++){var e=base.edges[ei];if((e[0]===ia&&e[1]===ib)||(e[0]===ib&&e[1]===ia))return ei;}
        }
      }return -1;
    }
    var out={vertices:[],edges:[],faces:[],faceSourceIndices:[],edgeSourceIndices:[]},vertexMap=Object.create(null),edgeMap=Object.create(null),section=[];
    function addVertex(p){
      var key=p.map(function(x){return Math.round(x*1e7);}).join(',');if(vertexMap[key]!=null)return vertexMap[key];
      var i=out.vertices.length;out.vertices.push(p.slice());vertexMap[key]=i;
      if(Math.abs(signedDistance(p))<1e-6&&!section.some(function(q){return close(q,p);}))section.push(p.slice());return i;
    }
    function addEdge(a,b,source){
      if(a===b)return;var key=a<b?a+':'+b:b+':'+a;
      if(edgeMap[key]!=null){var ix=edgeMap[key];if(out.edgeSourceIndices[ix]<0&&source>=0)out.edgeSourceIndices[ix]=source;return;}
      edgeMap[key]=out.edges.length;out.edges.push([a,b]);out.edgeSourceIndices.push(source==null?-1:source);
    }
    base.faces.forEach(function(face,faceIndex){
      if(!Array.isArray(face)||face.length<3)return;
      var input=face.map(function(i){return base.vertices[i];}),clipped=[];
      for(var i=0;i<input.length;i++){
        var a=input[i],b=input[(i+input.length-1)%input.length],da=signedDistance(a),db=signedDistance(b),ia=kept(a),ib=kept(b);
        if(ia){if(!ib)clipped.push(intersect(b,a,db,da));clipped.push(a);}else if(ib)clipped.push(intersect(b,a,db,da));
      }
      var ids=[];clipped.forEach(function(p){var id=addVertex(p);if(!ids.length||ids[ids.length-1]!==id)ids.push(id);});
      if(ids.length>2&&ids[0]===ids[ids.length-1])ids.pop();if(ids.length<3)return;
      out.faces.push(ids);out.faceSourceIndices.push(faceIndex);
      for(var ei=0;ei<ids.length;ei++){var ia=ids[ei],ib=ids[(ei+1)%ids.length];addEdge(ia,ib,sourceEdgeForSegment(out.vertices[ia],out.vertices[ib],face));}
    });
    if(section.length>=3){
      var center=[0,0,0];section.forEach(function(p){center[0]+=p[0]/section.length;center[1]+=p[1]/section.length;center[2]+=p[2]/section.length;});
      var ref=Math.abs(normal[2])<.9?[0,0,1]:[0,1,0],u=[normal[1]*ref[2]-normal[2]*ref[1],normal[2]*ref[0]-normal[0]*ref[2],normal[0]*ref[1]-normal[1]*ref[0]];
      var ul=Math.hypot(u[0],u[1],u[2])||1;u=u.map(function(x){return x/ul;});var v=[normal[1]*u[2]-normal[2]*u[1],normal[2]*u[0]-normal[0]*u[2],normal[0]*u[1]-normal[1]*u[0]];
      section.sort(function(a,b){function angle(p){var d=[p[0]-center[0],p[1]-center[1],p[2]-center[2]];return Math.atan2(d[0]*v[0]+d[1]*v[1]+d[2]*v[2],d[0]*u[0]+d[1]*u[1]+d[2]*u[2]);}return angle(a)-angle(b);});
      var cap=section.map(addVertex);if(cap.length>=3){out.faces.push(cap);out.faceSourceIndices.push(-1);for(var ci=0;ci<cap.length;ci++)addEdge(cap[ci],cap[(ci+1)%cap.length],-1);}
    }
    return out;
  }

  function solidVertexNames(g, count){
    var custom=Array.isArray(g.namaTitik)?g.namaTitik:[];
    return Array.from({length:count},function(_,i){
      return String(custom[i]||String.fromCharCode(65+(i%26)));
    });
  }
  function resolveSolidMeasurePoint(spec,g,geo){
    var parts=String(spec||'').split(':'),kind=parts[0],index=Number(parts[1]);
    if(!Number.isInteger(index)||index<0)return null;
    if(kind==='v'&&geo.vertices[index]){
      var names=solidVertexNames(g,geo.vertices.length);
      var semanticVertices=['kubus','balok','prisma_segitiga','prisma_segi_lima','prisma_segi_enam','prisma_segi_tujuh','prisma_segi_delapan','prisma_segi_sepuluh','prisma_segi_duabelas','limas_segitiga','limas_segiempat','limas_segi_lima','limas_segi_enam','limas_segi_tujuh','limas_segi_delapan','limas_segi_sepuluh','limas_segi_duabelas'].indexOf(g.bentuk)>=0;
      return {point:geo.vertices[index],name:semanticVertices?String(names[index]||('Titik '+(index+1))):('P'+(index+1))};
    }
    if(kind==='h'&&Array.isArray(g.titikBantu3D)&&g.titikBantu3D[index]){
      var helper=g.titikBantu3D[index],point=[Number(helper.x),Number(helper.y),Number(helper.z)];
      if(point.every(Number.isFinite))return {point:point,name:String(helper.nama||('P'+(index+1)))};
    }
    return null;
  }
  function formatSolidMeasure(value){
    if(!Number.isFinite(value))return '—';
    var rounded=Math.round(value*100)/100;
    return rounded.toLocaleString('id-ID',{maximumFractionDigits:2});
  }
  function solidEdgeLabel(g, edge, index, names){
    if(g.bentuk==='komposit')return 'Rusuk komponen '+(index+1);
    if(['tabung','kerucut','bola'].indexOf(g.bentuk)>=0)return 'Garis lengkung '+(index+1);
    return String(names[edge[0]]||('?'+edge[0]))+String(names[edge[1]]||('?'+edge[1]));
  }
  function solidFaceLabel(g, face, index, names){
    if(g.bentuk==='komposit')return 'Bidang komponen '+(index+1);
    if(g.bentuk==='bola')return 'Bagian permukaan '+(index+1);
    if(g.bentuk==='tabung')return index===40?'Alas bawah':index===41?'Alas atas':'Bidang lengkung '+(index+1);
    if(g.bentuk==='kerucut')return index===40?'Alas lingkaran':'Bidang lengkung '+(index+1);
    return 'Bidang '+face.map(function(vertex){return names[vertex]||String(vertex+1);}).join('');
  }
  function solidCutNormal(angleDeg, tiltDeg){
    var a=(Number(angleDeg)||0)*Math.PI/180,t=(Number(tiltDeg)||0)*Math.PI/180,ct=Math.cos(t);
    return [ct*Math.cos(a),ct*Math.sin(a),Math.sin(t)];
  }
  function validSolidColor(value){
    return typeof value==='string'&&/^#[0-9a-f]{6}$/i.test(value);
  }
  function validSolidOpacity(value){
    return Number.isFinite(Number(value))&&Number(value)>=0&&Number(value)<=100;
  }
  function solidColorWithOpacity(color,opacity){
    if(!validSolidColor(color))return color;
    var hex=color.slice(1),r=parseInt(hex.slice(0,2),16),g=parseInt(hex.slice(2,4),16),b=parseInt(hex.slice(4,6),16);
    var alpha=Math.max(0,Math.min(100,Number(opacity)))/100;
    return 'rgba('+r+','+g+','+b+','+alpha+')';
  }
  function solidCaption(g){
    var labels={kubus:'Kubus',balok:'Balok',prisma_segitiga:'Prisma segitiga',prisma_segi_lima:'Prisma segi lima',prisma_segi_enam:'Prisma segi enam',prisma_segi_tujuh:'Prisma segi tujuh',prisma_segi_delapan:'Prisma segi delapan',prisma_segi_sepuluh:'Prisma segi sepuluh',prisma_segi_duabelas:'Prisma segi dua belas',limas_segitiga:'Limas segitiga',limas_segiempat:'Limas segiempat',limas_segi_lima:'Limas segi lima',limas_segi_enam:'Limas segi enam',limas_segi_tujuh:'Limas segi tujuh',limas_segi_delapan:'Limas segi delapan',limas_segi_sepuluh:'Limas segi sepuluh',limas_segi_duabelas:'Limas segi dua belas',tabung:'Tabung',kerucut:'Kerucut',bola:'Bola'},b=g.bentuk,d=[];
    if(b==='komposit')return (g.labelModel||'Model 3D gabungan')+' · '+(Array.isArray(g.komponen3D)?g.komponen3D.length:0)+' komponen geometri';
    if(b==='kubus')d.push('s = '+g.sisi);
    if(b==='balok')d.push('p = '+g.panjang,'l = '+g.lebar,'t = '+g.tinggi);
    if(b==='prisma_segitiga')d.push('alas = '+g.alas,'tinggi segitiga = '+g.tinggiAlas,'panjang = '+g.panjangPrisma);
    if(b.indexOf('prisma_segi_')===0)d.push('r = '+g.jariJari,'tinggi = '+g.tinggi,'panjang = '+g.panjangPrisma);
    if(b.indexOf('limas_segi_')===0&&b!=='limas_segiempat')d.push('r = '+g.jariJari,'tinggi = '+g.tinggi);
    if(b==='limas_segiempat')d.push('alas = '+g.panjangAlas+' × '+g.lebarAlas,'tinggi = '+g.tinggi);
    if(b==='limas_segitiga')d.push('r = '+g.jariJari,'tinggi = '+g.tinggi);
    if(b==='tabung'||b==='kerucut')d.push('r = '+g.jariJari,'t = '+g.tinggi);
    if(b==='bola')d.push('r = '+g.jariJari);
    return (labels[b]||'Bangun ruang')+(g.labelUkuran!==false?' · '+d.join(' · '):'');
  }
  function drawSolidGeometry(box,g,editorPreview,labControls,studentControls){
    box.style.height='auto';
    var controlsEnabled=!!(editorPreview||labControls||studentControls);
    var toolbarEnabled=!!(!studentControls&&(editorPreview||labControls));
    var persistControls=!!(editorPreview||labControls);
    // Kontrol rotasi ditempatkan di luar kotak kanvas agar tidak ikut menjadi bagian gambar.
    var toolbar=document.createElement('div');toolbar.className='ng-solid-toolbar';toolbar.hidden=!toolbarEnabled;
    if(!toolbarEnabled)toolbar.style.display='none';
    var help=document.createElement('span');help.className='ng-solid-help';
    help.textContent='Sentuh bangun untuk memutar. Scroll atau cubit dua jari untuk zoom.';
    var zoomOut=document.createElement('button');zoomOut.type='button';zoomOut.className='btn btn-secondary btn-kecil';zoomOut.textContent='−';zoomOut.setAttribute('aria-label','Perkecil bangun ruang');
    var zoomIn=document.createElement('button');zoomIn.type='button';zoomIn.className='btn btn-secondary btn-kecil';zoomIn.textContent='+';zoomIn.setAttribute('aria-label','Perbesar bangun ruang');
    var resetButton=document.createElement('button');resetButton.type='button';
    resetButton.className='btn btn-secondary btn-kecil';resetButton.setAttribute('data-solid-reset','');
    resetButton.textContent='Atur ulang sudut';
    toolbar.appendChild(help);toolbar.appendChild(zoomOut);toolbar.appendChild(zoomIn);toolbar.appendChild(resetButton);
    if(box.parentNode)box.parentNode.insertBefore(toolbar,box);
    var wrap=document.createElement('div');wrap.className='ng-solid-wrap';
    var canvas=document.createElement('canvas');canvas.className='ng-solid-canvas';canvas.tabIndex=controlsEnabled?0:-1;canvas.style.cursor=controlsEnabled?'grab':'default';
    var requestedCanvasHeight=Number(g.tinggiKanvas);
    if(Number.isFinite(requestedCanvasHeight)&&requestedCanvasHeight>=280&&requestedCanvasHeight<=680)canvas.style.height=requestedCanvasHeight+'px';
    var caption=document.createElement('div');caption.className='ng-solid-caption';caption.textContent=solidCaption(g);
    wrap.appendChild(canvas);box.appendChild(wrap);box.appendChild(caption);
    var ctx=canvas.getContext('2d');canvas.setAttribute('role','img');canvas.setAttribute('aria-label',(g.judul||'Visualisasi')+' · '+solidCaption(g));
    var geo=solidGeometry(g),viewGeo=makeEditedSolidGeometry(geo,g),dragging=null,solidHitPolygons=[],solidHitSegments=[],solidPointers=Object.create(null),solidPinch=null;
    var savedConfigView=g.tampilanAwal?{
      mode:g.tampilanAwal,rotation:g.rotasiTampilanAwal,zoom:g.zoomTampilanAwal,
      panX:g.geserTampilanAwal&&g.geserTampilanAwal.x,panY:g.geserTampilanAwal&&g.geserTampilanAwal.y,
      netProgress:g.progresJaringAwal,faceOffsets:g.posisiBidangJaringAwal
    }:null;
    var savedView=editorPreview&&solidEditorViewMemory?solidEditorViewMemory:(labControls&&solidLabViewMemory?solidLabViewMemory:savedConfigView);
    var validViewModes=['3d','front','back','right','left','top','bottom','all','net'];
    var displayMode=savedView&&validViewModes.indexOf(savedView.mode)>=0?savedView.mode:'3d';
    var netViewState={zoom:savedView&&Number.isFinite(savedView.zoom)?savedView.zoom:1,panX:savedView&&Number.isFinite(savedView.panX)?savedView.panX:0,panY:savedView&&Number.isFinite(savedView.panY)?savedView.panY:0,
      selectedFace:savedView&&Number.isInteger(savedView.selectedFace)?savedView.selectedFace:-1,
      selectedSourceFace:savedView&&Number.isInteger(savedView.selectedSourceFace)?savedView.selectedSourceFace:-1,
      selectedSourceEdge:savedView&&Number.isInteger(savedView.selectedSourceEdge)?savedView.selectedSourceEdge:-1,
      faceOffsets:savedView&&savedView.faceOffsets?clone(savedView.faceOffsets):{},screenPolygons:[],screenEdges:[],projectionFaces:[],projectionEdges:[]};
    var netProgress=savedView&&Number.isFinite(savedView.netProgress)?Math.max(0,Math.min(100,savedView.netProgress)):100,netAnimationFrame=0,netDrag=null;
    var viewSelect=document.createElement('select');
    viewSelect.className='input btn btn-secondary btn-kecil';
    viewSelect.setAttribute('aria-label','Pilih tampilan bangun ruang');
    viewSelect.title='Ubah tampilan 3D, proyeksi, atau jaring-jaring';
    [
      ['3d','3D interaktif'],['front','Tampak depan'],['back','Tampak belakang'],
      ['right','Tampak kanan'],['left','Tampak kiri'],['top','Tampak atas'],
      ['bottom','Tampak bawah'],['all','Proyeksi lengkap'],['net','Jaring-jaring']
    ].forEach(function(option){
      var item=document.createElement('option');item.value=option[0];item.textContent=option[1];viewSelect.appendChild(item);
    });
    viewSelect.value=displayMode;
    toolbar.insertBefore(viewSelect,resetButton);
    resetButton.textContent='Atur ulang tampilan';
    var netControls=document.createElement('div');netControls.className='ng-net-controls';netControls.hidden=true;
    var netControlTitle=document.createElement('strong');netControlTitle.className='ng-net-control-title';netControlTitle.textContent='Proses pembentangan';
    var netProgressLabel=document.createElement('label');netProgressLabel.className='ng-net-progress-label';
    var netProgressInput=document.createElement('input');netProgressInput.type='range';netProgressInput.min='0';netProgressInput.max='100';netProgressInput.step='1';netProgressInput.value='100';netProgressInput.setAttribute('aria-label','Tingkat pembentangan jaring-jaring');
    var netProgressValue=document.createElement('span');netProgressValue.textContent='100%';
    netProgressLabel.appendChild(netProgressInput);netProgressLabel.appendChild(netProgressValue);
    var netControlButtons=document.createElement('div');netControlButtons.className='ng-net-control-buttons';
    function netButton(label,title,action){
      var button=document.createElement('button');button.type='button';button.className='btn btn-secondary btn-kecil';button.textContent=label;button.title=title;
      button.addEventListener('click',action);netControlButtons.appendChild(button);return button;
    }
    var netAnimateButton=netButton('▶ Bentangkan','Animasi buka dan lipat jaring-jaring',function(){

      stopNetAnimation();
      var start=netProgress,target=netProgress>=99?0:100,startTime=0,duration=2200;
      function step(time){
        if(!startTime)startTime=time;
        var t=Math.min(1,(time-startTime)/duration);
        netProgress=start+(target-start)*(t*t*(3-2*t));
        netProgressInput.value=String(Math.round(netProgress));netProgressValue.textContent=Math.round(netProgress)+'%';render();
        if(t<1)netAnimationFrame=window.requestAnimationFrame(step);
        else{netAnimationFrame=0;netAnimateButton.textContent=target===100?'▶ Lipat':'▶ Bentangkan';}
      }
      netAnimateButton.textContent='Ⅱ Jeda';netAnimationFrame=window.requestAnimationFrame(step);
    });
    netAnimateButton.textContent=netProgress>=99?'▶ Lipat':'▶ Bentangkan';
    netProgressInput.value=String(Math.round(netProgress));netProgressValue.textContent=Math.round(netProgress)+'%';
    netButton('↶ X','Putar sudut vertikal -15°',function(){rotateByAxis([1,0,0],-Math.PI/12);render();});
    netButton('↷ X','Putar sudut vertikal +15°',function(){rotateByAxis([1,0,0],Math.PI/12);render();});
    netButton('↶ Y','Putar sudut horizontal -15°',function(){rotateByAxis([0,1,0],-Math.PI/12);render();});
    netButton('↷ Y','Putar sudut horizontal +15°',function(){rotateByAxis([0,1,0],Math.PI/12);render();});
    netButton('−','Perkecil tampilan',function(){netViewState.zoom=Math.max(.35,netViewState.zoom/1.2);render();});
    netButton('+','Perbesar tampilan',function(){netViewState.zoom=Math.min(4,netViewState.zoom*1.2);render();});
    netControls.appendChild(netControlTitle);netControls.appendChild(netProgressLabel);netControls.appendChild(netControlButtons);toolbar.appendChild(netControls);
    netControls.hidden=displayMode!=='net';
    if(displayMode==='net')help.textContent='Jaring-jaring 3D: geser untuk rotasi bebas semua sumbu · Alt + geser untuk menggeser · Shift + geser bidang untuk memisahkan · scroll untuk zoom.';
    else if(displayMode!=='3d')help.textContent='Klik bidang/rusuk untuk memilihnya · geser untuk menggeser proyeksi · scroll untuk zoom.';
    canvas.setAttribute('data-view',displayMode);canvas.style.cursor=controlsEnabled?'grab':'default';
    if(editorPreview)help.textContent+=' Mode yang aktif saat disimpan akan menjadi tampilan awal siswa.';
    function stopNetAnimation(){
      if(netAnimationFrame){window.cancelAnimationFrame(netAnimationFrame);netAnimationFrame=0;}
      if(netAnimateButton)netAnimateButton.textContent=netProgress>=99?'▶ Lipat':'▶ Bentangkan';
    }
    netProgressInput.addEventListener('input',function(){
      stopNetAnimation();netProgress=Number(netProgressInput.value)||0;netProgressValue.textContent=netProgress+'%';netAnimateButton.textContent=netProgress>=99?'▶ Lipat':'▶ Bentangkan';render();
    });
    function resetNetView(){
      stopNetAnimation();netViewState.zoom=1;netViewState.panX=0;netViewState.panY=0;rotation=initialRotation.slice();
      netViewState.selectedFace=-1;netViewState.selectedSourceFace=-1;netViewState.selectedSourceEdge=-1;netViewState.faceOffsets={};netProgress=100;
      netProgressInput.value='100';netProgressValue.textContent='100%';netAnimateButton.textContent='▶ Lipat';render();
    }
    function netShapeData(){
      var data={polygons:[],circles:[],parents:[],message:'',unfoldable:true},b=g.bentuk;
      if(b==='komposit'){data.unfoldable=false;data.message='Model gabungan terdiri dari beberapa bangun ruang; jaring-jaring tunggal tidak berlaku. Gunakan tampilan 3D atau proyeksi.';return data;}
      function addPolygon(points,kind,faceIndex,vertexIndices,parentInfo){
        var sourceFace=vertexIndices&&faceIndex!=null&&faceIndex>=0?(viewGeo.faceSourceIndices[faceIndex]==null?faceIndex:viewGeo.faceSourceIndices[faceIndex]):-1;
        data.polygons.push({points:points,kind:kind||'side',faceIndex:faceIndex==null?-1:faceIndex,sourceFaceIndex:sourceFace,vertexIndices:vertexIndices||null,parentInfo:parentInfo||null});
      }
      function addCircle(x,y,r,kind){data.circles.push({x:x,y:y,r:r,kind:kind||'base'});}
      function distance(a,c){return Math.hypot(a[0]-c[0],a[1]-c[1],(a[2]||0)-(c[2]||0));}
      if(b==='bola'){
        data.message='Bola tidak memiliki jaring-jaring datar yang tepat tanpa distorsi.';
        data.unfoldable=false;return data;
      }
      if(b==='tabung'&&g.potongan&&g.potongan.aktif){data.message='Jaring-jaring potongan tabung miring belum dapat dibentangkan secara eksak. Proyeksi dan model 3D tetap mengikuti hasil potongan.';data.unfoldable=false;return data;}
      if(b==='kerucut'&&g.potongan&&g.potongan.aktif){data.message='Jaring-jaring potongan kerucut belum dapat dibentangkan secara eksak. Proyeksi dan model 3D tetap mengikuti hasil potongan.';data.unfoldable=false;return data;}
      if(b==='tabung'){
        var r=Number(g.jariJari)||1,h=Number(g.tinggi)||1,circumference=2*Math.PI*r;
        addPolygon([[0,0],[circumference,0],[circumference,h],[0,h]],'side',0,null);
        addCircle(circumference/2,h+r*1.35,r,'base');addCircle(circumference/2,-r*1.35,r,'base');
        data.unfoldable=false;return data;
      }
      if(b==='kerucut'){
        var coneR=Number(g.jariJari)||1,coneH=Number(g.tinggi)||1,slant=Math.hypot(coneR,coneH);
        var angle=2*Math.PI*coneR/slant,sector=[[0,0]],steps=Math.max(36,Math.ceil(angle*32));
        for(var si=0;si<=steps;si++){
          var theta=-angle/2+angle*si/steps;
          sector.push([slant*Math.cos(theta),slant*Math.sin(theta)]);
        }
        addPolygon(sector,'side',0,null);addCircle(slant*1.6,0,coneR,'base');
        data.unfoldable=false;return data;
      }
      var faces=viewGeo.faces.filter(function(face){return Array.isArray(face)&&face.length>=3;});
      if(!faces.length){data.message='Jaring-jaring tidak tersedia untuk bangun ini.';data.unfoldable=false;return data;}
      function localFace(face){
        var origin=viewGeo.vertices[face[0]],p1=viewGeo.vertices[face[1]],u=[p1[0]-origin[0],p1[1]-origin[1],p1[2]-origin[2]];
        var ul=Math.hypot(u[0],u[1],u[2])||1;u=u.map(function(v){return v/ul;});
        var normal=null;
        for(var i=2;i<face.length;i++){
          var p=viewGeo.vertices[face[i]],v=[p[0]-origin[0],p[1]-origin[1],p[2]-origin[2]];
          var cross=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]];
          var length=Math.hypot(cross[0],cross[1],cross[2]);
          if(length>1e-8){normal=cross.map(function(value){return value/length;});break;}
        }
        if(!normal)return null;
        var vAxis=[normal[1]*u[2]-normal[2]*u[1],normal[2]*u[0]-normal[0]*u[2],normal[0]*u[1]-normal[1]*u[0]];
        var points=face.map(function(index){
          var p=viewGeo.vertices[index],d=[p[0]-origin[0],p[1]-origin[1],p[2]-origin[2]];
          return[d[0]*u[0]+d[1]*u[1]+d[2]*u[2],d[0]*vAxis[0]+d[1]*vAxis[1]+d[2]*vAxis[2]];
        });
        return{face:face,points:points};
      }
      function adjacent(face,a,b){
        for(var i=0;i<face.length;i++)if(face[i]===a&&face[(i+1)%face.length]===b||face[i]===b&&face[(i+1)%face.length]===a)return true;
        return false;
      }
      var local=faces.map(localFace),root=0;
      for(var ri=1;ri<faces.length;ri++)if(faces[ri].length>faces[root].length)root=ri;
      var placed={},queue=[];
      data.rootFace=root;data.parents[root]=null;
      if(!local[root]){data.message='Bidang bangun tidak dapat dibentangkan.';data.unfoldable=false;return data;}
      placed[root]=local[root].points.map(function(p){return p.slice();});queue.push(root);
      while(queue.length){
        var parentIndex=queue.shift(),parentFace=faces[parentIndex],parentPoints=placed[parentIndex];
        for(var childIndex=0;childIndex<faces.length;childIndex++){
          if(placed[childIndex]||!local[childIndex])continue;
          var childFace=faces[childIndex],shared=parentFace.filter(function(index){return childFace.indexOf(index)>=0;});
          if(shared.length!==2||!adjacent(parentFace,shared[0],shared[1])||!adjacent(childFace,shared[0],shared[1]))continue;
          var pa=parentFace.indexOf(shared[0]),pb=parentFace.indexOf(shared[1]);
          var ca=childFace.indexOf(shared[0]),cb=childFace.indexOf(shared[1]);
          var targetA=parentPoints[pa],targetB=parentPoints[pb],sourceA=local[childIndex].points[ca],sourceB=local[childIndex].points[cb];
          var targetVector=[targetB[0]-targetA[0],targetB[1]-targetA[1]],sourceVector=[sourceB[0]-sourceA[0],sourceB[1]-sourceA[1]];
          var targetLength=Math.hypot(targetVector[0],targetVector[1])||1,sourceLength=Math.hypot(sourceVector[0],sourceVector[1])||1;
          var targetUnit=[targetVector[0]/targetLength,targetVector[1]/targetLength],sourceUnit=[sourceVector[0]/sourceLength,sourceVector[1]/sourceLength];
          var targetNormal=[-targetUnit[1],targetUnit[0]];
          var parentCenter=[0,0],childCenter=[0,0];
          parentPoints.forEach(function(p){parentCenter[0]+=p[0]/parentPoints.length;parentCenter[1]+=p[1]/parentPoints.length;});
          local[childIndex].points.forEach(function(p){childCenter[0]+=p[0]/local[childIndex].points.length;childCenter[1]+=p[1]/local[childIndex].points.length;});
          var parentSide=targetVector[0]*(parentCenter[1]-targetA[1])-targetVector[1]*(parentCenter[0]-targetA[0]);
          var sourceSide=sourceVector[0]*(childCenter[1]-sourceA[1])-sourceVector[1]*(childCenter[0]-sourceA[0]);
          var perpendicularSign=parentSide*sourceSide>=0?-1:1;
          data.parents[childIndex]={parent:parentIndex,hinge:shared.slice()};
          placed[childIndex]=local[childIndex].points.map(function(p){
            var dx=p[0]-sourceA[0],dy=p[1]-sourceA[1];
            var along=dx*sourceUnit[0]+dy*sourceUnit[1],perpendicular=(sourceVector[0]*dy-sourceVector[1]*dx)/sourceLength;
            return[
              targetA[0]+along*targetUnit[0]+perpendicular*perpendicularSign*targetNormal[0],
              targetA[1]+along*targetUnit[1]+perpendicular*perpendicularSign*targetNormal[1]
            ];
          });
          queue.push(childIndex);
        }
      }
      for(var fi=0;fi<faces.length;fi++){
        if(!placed[fi])continue;
        addPolygon(placed[fi],viewGeo.faceSourceIndices[fi]<0?'cut':(fi===root?'base':'side'),fi,faces[fi].slice(),data.parents[fi]||null);
      }
      if(data.polygons.length!==faces.length){
        data.message='Sebagian bidang tidak terhubung. Periksa geometri bangun ruang.';
        data.unfoldable=false;return data;
      }
      return data;
    }

    function drawProjectionPanel(area,mode,title){
      var maps={front:{x:0,y:2,depth:1,sign:-1},back:{x:0,y:2,depth:1,sign:1},right:{x:1,y:2,depth:0,sign:1},left:{x:1,y:2,depth:0,sign:-1},top:{x:0,y:1,depth:2,sign:1},bottom:{x:0,y:1,depth:2,sign:-1}};
      var map=maps[mode],projected=viewGeo.vertices.map(function(v){return{x:v[map.x],y:v[map.y],d:v[map.depth]*map.sign};});
      var minX=Infinity,maxX=-Infinity,minY=Infinity,maxY=-Infinity;
      projected.forEach(function(p){minX=Math.min(minX,p.x);maxX=Math.max(maxX,p.x);minY=Math.min(minY,p.y);maxY=Math.max(maxY,p.y);});
      if(!Number.isFinite(minX)||!Number.isFinite(maxX))return;
      var pad=34,topPad=42,availableW=Math.max(20,area.w-pad*2),availableH=Math.max(20,area.h-topPad-pad),spanX=Math.max(.001,maxX-minX),spanY=Math.max(.001,maxY-minY);
      var scale=Math.min(availableW/spanX,availableH/spanY)*netViewState.zoom;
      var ox=area.x+area.w/2+netViewState.panX-(minX+maxX)/2*scale,oy=area.y+topPad+availableH/2+netViewState.panY+(minY+maxY)/2*scale;
      function pt(index){var p=projected[index];return{x:ox+p.x*scale,y:oy-p.y*scale,d:p.d};}
      function projectPoint(p){return{x:ox+p[map.x]*scale,y:oy-p[map.y]*scale,d:p[map.depth]*map.sign};}
      function insideCut(p){
        var cut=g.potongan||{};if(!cut.aktif)return true;var n=solidCutNormal(cut.arah,cut.kemiringan),d=p[0]*n[0]+p[1]*n[1]+p[2]*n[2]-(Number(cut.posisi)||0);
        return cut.sisi==='negatif'?d<=1e-7:d>=-1e-7;
      }
      ctx.save();ctx.fillStyle='#172b4d';ctx.font='bold 14px Arial';ctx.textAlign='center';ctx.fillText(title,area.x+area.w/2,area.y+22);
      var clipX=area.x+4,clipY=area.y+31,clipW=Math.max(1,area.w-8),clipH=Math.max(1,area.h-35);
      ctx.beginPath();ctx.rect(clipX,clipY,clipW,clipH);ctx.clip();
      var hidden=Array.isArray(g.sisiTersembunyi)?g.sisiTersembunyi.map(Number):[];
      var faceItems=viewGeo.faces.map(function(face,index){var points=face.map(pt),depth=points.reduce(function(s,p){return s+p.d;},0)/points.length;return{points:points,depth:depth,index:index,source:viewGeo.faceSourceIndices[index]};}).sort(function(a,b){return a.depth-b.depth;});
      faceItems.forEach(function(item){if(item.source>=0&&hidden.indexOf(item.source)<0&&item.points.length>=3)netViewState.projectionFaces.push({faceIndex:item.index,sourceFaceIndex:item.source,points:item.points});});
      viewGeo.edges.forEach(function(edge,index){var source=viewGeo.edgeSourceIndices[index];if(source>=0)netViewState.projectionEdges.push({sourceEdgeIndex:source,a:pt(edge[0]),b:pt(edge[1])});});
      faceItems.forEach(function(item){
        if(item.points.length<3||(item.source>=0&&hidden.indexOf(item.source)>=0))return;
        ctx.beginPath();ctx.moveTo(item.points[0].x,item.points[0].y);for(var i=1;i<item.points.length;i++)ctx.lineTo(item.points[i].x,item.points[i].y);ctx.closePath();
        var cutColor=g.potongan&&validSolidColor(g.potongan.warna)?g.potongan.warna:'#f59e0b';
        var fill=item.source<0?cutColor:(g.warnaSisi&&validSolidColor(g.warnaSisi[item.source])?g.warnaSisi[item.source]:(geo.faceColors&&validSolidColor(geo.faceColors[item.source])?geo.faceColors[item.source]:'#bfdbfe'));
        var opacity=item.source<0?100:(g.opasitasSisi&&validSolidOpacity(g.opasitasSisi[item.source])?Number(g.opasitasSisi[item.source]):(geo.faceColors&&geo.faceColors[item.source]?100:34));
        ctx.fillStyle=solidColorWithOpacity(fill,opacity);ctx.fill();
        if(item.source<0||item.source===netViewState.selectedSourceFace){ctx.strokeStyle=item.source<0?cutColor:'#f59e0b';ctx.lineWidth=item.source<0?2:2.5;ctx.stroke();}
      });
      viewGeo.edges.forEach(function(edge,index){
        var a=pt(edge[0]),b=pt(edge[1]),source=viewGeo.edgeSourceIndices[index];
        ctx.beginPath();ctx.strokeStyle=source<0?(g.potongan&&validSolidColor(g.potongan.warna)?g.potongan.warna:'#f59e0b'):(g.warnaRusuk&&validSolidColor(g.warnaRusuk[source])?g.warnaRusuk[source]:(geo.edgeColors&&validSolidColor(geo.edgeColors[source])?geo.edgeColors[source]:'#2456a6'));
        var edgeSelected=source>=0&&source===netViewState.selectedSourceEdge;
        ctx.strokeStyle=edgeSelected?'#f59e0b':ctx.strokeStyle;ctx.lineWidth=edgeSelected?2.8:(source<0?2:1.7);
        ctx.setLineDash((a.d+b.d)/2<0?[5,4]:[]);ctx.moveTo(a.x,a.y);ctx.lineTo(b.x,b.y);ctx.stroke();
      });
      ctx.setLineDash([]);
      if(g.labelTitik!==false){
        var names=solidVertexNames(g,geo.vertices.length);
        viewGeo.vertices.forEach(function(v,index){
          var source=-1;for(var i=0;i<geo.vertices.length;i++)if(Math.hypot(v[0]-geo.vertices[i][0],v[1]-geo.vertices[i][1],v[2]-geo.vertices[i][2])<1e-7){source=i;break;}
          if(source<0||!insideCut(v))return;var q=pt(index),name=String(names[source]||'');if(!name)return;
          ctx.font='bold 11px Arial';ctx.textAlign='center';ctx.lineWidth=2;ctx.strokeStyle='rgba(255,255,255,.85)';ctx.strokeText(name,q.x+8,q.y-8);ctx.fillStyle='#102a43';ctx.fillText(name,q.x+8,q.y-8);
        });
      }
      (Array.isArray(g.titikBantu3D)?g.titikBantu3D:[]).forEach(function(point){
        var p=[Number(point.x),Number(point.y),Number(point.z)];if(!p.every(Number.isFinite)||!insideCut(p))return;var q=projectPoint(p);
        ctx.beginPath();ctx.arc(q.x,q.y,3.5,0,Math.PI*2);ctx.fillStyle='#dc2626';ctx.fill();
        if(point.nama){ctx.font='bold 11px Arial';ctx.textAlign='left';ctx.fillStyle='#991b1b';ctx.fillText(String(point.nama),q.x+6,q.y-6);}
      });
      (Array.isArray(g.dimensiCerdas)?g.dimensiCerdas:[]).forEach(function(dimension){
        if(!dimension||dimension.tampil===false)return;
        var a=resolveSolidMeasurePoint(dimension.a,g,geo),b=resolveSolidMeasurePoint(dimension.b,g,geo),cc=dimension.jenis==='sudut'?resolveSolidMeasurePoint(dimension.c,g,geo):null;
        if(!a||!b||(dimension.jenis==='sudut'&&!cc)||!insideCut(a.point)||!insideCut(b.point)||(cc&&!insideCut(cc.point)))return;
        var pa=projectPoint(a.point),pb=projectPoint(b.point),color=validSolidColor(dimension.warna)?dimension.warna:'#0f172a',label=String(dimension.label||'').trim();
        ctx.save();ctx.strokeStyle=color;ctx.fillStyle=color;ctx.lineWidth=1.7;ctx.beginPath();ctx.moveTo(pa.x,pa.y);ctx.lineTo(pb.x,pb.y);
        if(dimension.jenis==='sudut'&&cc){
          var pc=projectPoint(cc.point);ctx.moveTo(pb.x,pb.y);ctx.lineTo(pc.x,pc.y);ctx.stroke();
          var va=a.point.map(function(v,i){return v-b.point[i];}),vc=cc.point.map(function(v,i){return v-b.point[i];}),la=Math.hypot(va[0],va[1],va[2]),lc=Math.hypot(vc[0],vc[1],vc[2]);
          var angle=Math.acos(Math.max(-1,Math.min(1,(va[0]*vc[0]+va[1]*vc[1]+va[2]*vc[2])/((la||1)*(lc||1)))))*180/Math.PI;
          var aa=Math.atan2(pa.y-pb.y,pa.x-pb.x),ac=Math.atan2(pc.y-pb.y,pc.x-pb.x),delta=ac-aa;while(delta>Math.PI)delta-=Math.PI*2;while(delta<-Math.PI)delta+=Math.PI*2;
          ctx.beginPath();ctx.arc(pb.x,pb.y,15,aa,aa+delta,delta<0);ctx.stroke();ctx.font='bold 11px Arial';ctx.textAlign='center';ctx.fillText((label?label+' = ':'')+formatSolidMeasure(angle)+'°',pb.x+24*Math.cos(aa+delta/2),pb.y+24*Math.sin(aa+delta/2));
        }else{
          ctx.stroke();var distance=Math.hypot(a.point[0]-b.point[0],a.point[1]-b.point[1],a.point[2]-b.point[2]),suffix=String(dimension.satuan||''),value=(label?label+' = ':'')+formatSolidMeasure(distance)+(suffix?' '+suffix:'');
          ctx.font='bold 11px Arial';ctx.textAlign='center';ctx.lineWidth=2.5;ctx.strokeStyle='rgba(255,255,255,.9)';ctx.strokeText(value,(pa.x+pb.x)/2,(pa.y+pb.y)/2-7);ctx.fillStyle=color;ctx.fillText(value,(pa.x+pb.x)/2,(pa.y+pb.y)/2-7);
        }ctx.restore();
      });
      (Array.isArray(g.garisBantu3D)?g.garisBantu3D:[]).forEach(function(line){
        if(!line||!Array.isArray(line.dari)||!Array.isArray(line.ke)||!line.dari.concat(line.ke).every(function(v){return Number.isFinite(Number(v));})||!insideCut(line.dari)||!insideCut(line.ke))return;
        var a=projectPoint(line.dari),b=projectPoint(line.ke);ctx.save();ctx.strokeStyle=validSolidColor(line.warna)?line.warna:'#475569';ctx.lineWidth=Number(line.tebal)||1.5;ctx.setLineDash(line.putusPutus===false?[]:[5,4]);ctx.beginPath();ctx.moveTo(a.x,a.y);ctx.lineTo(b.x,b.y);ctx.stroke();ctx.restore();
      });
      (Array.isArray(g.dimensiTambahan)?g.dimensiTambahan:[]).forEach(function(dimension){
        if(!dimension||!Array.isArray(dimension.dari)||!Array.isArray(dimension.ke)||!dimension.dari.concat(dimension.ke).every(function(v){return Number.isFinite(Number(v));})||!insideCut(dimension.dari)||!insideCut(dimension.ke))return;
        var a=projectPoint(dimension.dari),b=projectPoint(dimension.ke),color=validSolidColor(dimension.warna)?dimension.warna:'#334155';
        ctx.save();ctx.strokeStyle=color;ctx.lineWidth=1.4;ctx.setLineDash(dimension.putusPutus===false?[]:[4,3]);ctx.beginPath();ctx.moveTo(a.x,a.y);ctx.lineTo(b.x,b.y);ctx.stroke();ctx.setLineDash([]);
        if(dimension.label||dimension.nilai){var txt=String(dimension.label||dimension.nilai)+' cm';ctx.font='bold 11px Arial';ctx.textAlign='center';ctx.lineWidth=2.5;ctx.strokeStyle='rgba(255,255,255,.9)';ctx.strokeText(txt,(a.x+b.x)/2,(a.y+b.y)/2-7);ctx.fillStyle=color;ctx.fillText(txt,(a.x+b.x)/2,(a.y+b.y)/2-7);}ctx.restore();
      });
      (Array.isArray(g.labelTitikTambahan)?g.labelTitikTambahan:[]).forEach(function(item){
        if(!item||!Array.isArray(item.titik)||item.titik.length!==3||!item.titik.every(function(v){return Number.isFinite(Number(v));})||!insideCut(item.titik)||!item.label)return;
        var p=projectPoint(item.titik);ctx.font='bold 11px Arial';ctx.textAlign='left';ctx.fillStyle='#102a43';ctx.fillText(String(item.label),p.x+number(item.dx,6),p.y+number(item.dy,-8));
      });
      ctx.restore();ctx.save();ctx.strokeStyle='#d7dfeb';ctx.lineWidth=1;ctx.strokeRect(area.x+0.5,area.y+0.5,Math.max(1,area.w-1),Math.max(1,area.h-1));ctx.restore();
    }
    function drawProjectionView(w,h,mode){
      netViewState.projectionFaces=[];netViewState.projectionEdges=[];
      ctx.save();ctx.fillStyle='#fff';ctx.fillRect(0,0,w,h);
      if(mode==='all'){
        var gap=12,pad=12,pw=(w-pad*2-gap)/2,ph=(h-pad*2-gap)/2;
        drawProjectionPanel({x:pad,y:pad,w:pw,h:ph},'front','Tampak depan');
        drawProjectionPanel({x:pad+pw+gap,y:pad,w:pw,h:ph},'right','Tampak kanan');
        drawProjectionPanel({x:pad,y:pad+ph+gap,w:pw,h:ph},'top','Tampak atas');
        ctx.strokeStyle='#e2e8f0';ctx.strokeRect(pad+pw+gap,pad+ph+gap,pw,ph);
        ctx.restore();return;
      }
      var labels={front:'Tampak depan',back:'Tampak belakang',right:'Tampak kanan',left:'Tampak kiri',top:'Tampak atas',bottom:'Tampak bawah'};
      drawProjectionPanel({x:0,y:0,w:w,h:h},mode,labels[mode]||'Proyeksi ortogonal');
      ctx.restore();
    }
    function drawNetView(w,h){
      ctx.save();ctx.fillStyle='#fff';ctx.fillRect(0,0,w,h);
      var net=netShapeData();
      netProgressInput.disabled=!net.unfoldable;
      netAnimateButton.disabled=!net.unfoldable;
      netProgressLabel.title=net.unfoldable?'Geser slider untuk melihat setiap bidang berputar pada rusuk engsel.':'Bangun ini memakai jaring-jaring selimut khusus; animasi engsel poliedron tidak tersedia.';
      if(net.message){
        ctx.fillStyle='#334155';ctx.font='bold 14px Arial';ctx.textAlign='center';
        ctx.fillText(net.message,w/2,h/2-5);
        if(g.bentuk==='bola')ctx.fillText('Gunakan proyeksi atau tampilan 3D untuk mempelajari permukaannya.',w/2,h/2+20);
        ctx.restore();netViewState.screenPolygons=[];return;
      }
      var progress=net.unfoldable?netProgress/100:1;
      function add(a,b){return[a[0]+b[0],a[1]+b[1],a[2]+b[2]];}
      function sub(a,b){return[a[0]-b[0],a[1]-b[1],a[2]-b[2]];}
      function dot(a,b){return a[0]*b[0]+a[1]*b[1]+a[2]*b[2];}
      function cross(a,b){return[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];}
      function unit(a){var length=Math.hypot(a[0],a[1],a[2])||1;return a.map(function(v){return v/length;});}
      function rotateVector(q,p){
        var r=quaternionMultiply(quaternionMultiply(q,[0,p[0],p[1],p[2]]),[q[0],-q[1],-q[2],-q[3]]);
        return[r[1],r[2],r[3]];
      }
      var solidCenter=[0,0,0];
      viewGeo.vertices.forEach(function(vertex){solidCenter=add(solidCenter,vertex.map(function(value){return value/Math.max(1,viewGeo.vertices.length);}));});
      function faceNormal(face){
        if(!face||face.length<3)return[0,0,1];
        var origin=viewGeo.vertices[face[0]],normal=[0,0,0],faceCenter=[0,0,0];
        face.forEach(function(index){faceCenter=add(faceCenter,viewGeo.vertices[index].map(function(value){return value/face.length;}));});
        for(var i=1;i<face.length-1;i++){
          var a=sub(viewGeo.vertices[face[i]],origin),b=sub(viewGeo.vertices[face[i+1]],origin);
          normal=cross(a,b);
          if(Math.hypot(normal[0],normal[1],normal[2])>1e-8)break;
        }
        normal=unit(normal);
        // Pastikan normal mengarah keluar dari pusat bangun, terlepas dari urutan vertex.
        if(dot(normal,sub(faceCenter,solidCenter))<0)normal=normal.map(function(value){return-value;});
        return normal;
      }
      function applyTransform(transform,point){
        return add(rotateVector(transform.q,point),transform.t);
      }
      var faces=viewGeo.faces;
      function buildHingeTransforms(unfoldAmount){
        var result={};
        if(net.unfoldable&&net.polygons.length&&net.polygons[0].vertexIndices){
          var root=net.rootFace,rootTransform={q:[1,0,0,0],t:[0,0,0]};
          result[root]=rootTransform;
          var pending=[root],guard=0;
          while(pending.length&&guard++<faces.length*faces.length){
            var parentIndex=pending.shift(),parentTransform=result[parentIndex];
            net.parents.forEach(function(info,childIndex){
              if(!info||info.parent!==parentIndex||result[childIndex])return;
              var hingeA=viewGeo.vertices[info.hinge[0]],hingeB=viewGeo.vertices[info.hinge[1]];
              var worldA=applyTransform(parentTransform,hingeA),worldB=applyTransform(parentTransform,hingeB);
              var axis=unit(sub(worldB,worldA));
              var parentNormal=rotateVector(parentTransform.q,faceNormal(faces[parentIndex]));
              var childNormal=rotateVector(parentTransform.q,faceNormal(faces[childIndex]));
              // Saat dibentangkan, sisi luar kedua bidang harus menghadap arah yang sama.
              var sine=dot(axis,cross(childNormal,parentNormal));
              var cosine=Math.max(-1,Math.min(1,dot(childNormal,parentNormal)));
              var foldAngle=Math.atan2(sine,cosine);
              var hingeRotation=quaternionFromAxisAngle(axis,foldAngle*unfoldAmount);
              var childQ=normalizeQuaternion(quaternionMultiply(hingeRotation,parentTransform.q));
              var childT=add(rotateVector(hingeRotation,sub(parentTransform.t,worldA)),worldA);
              result[childIndex]={q:childQ,t:childT};
              pending.push(childIndex);
            });
          }
        }
        return result;
      }
      // Transformasi saat ini untuk animasi; transformasi penuh hanya untuk
      // menentukan kamera tetap agar skala tidak berubah sepanjang slider.
      var transforms=buildHingeTransforms(progress);
      var frameTransforms=buildHingeTransforms(1);
      var panels=[],worldPoints=[],circleItems=[];
      net.polygons.forEach(function(poly){
        if(poly.vertexIndices&&poly.faceIndex>=0){
          var transform=transforms[poly.faceIndex]||{q:[1,0,0,0],t:[0,0,0]};
          var points=poly.vertexIndices.map(function(index){return applyTransform(transform,viewGeo.vertices[index]);});
          panels.push({faceIndex:poly.faceIndex,sourceFaceIndex:poly.sourceFaceIndex,kind:poly.kind,points:points,vertexIndices:poly.vertexIndices});
          points.forEach(function(point){worldPoints.push(point);});
        }else{
          var points=poly.points.map(function(point){return[point[0],point[1],0];});
          panels.push({faceIndex:poly.faceIndex,sourceFaceIndex:poly.sourceFaceIndex,kind:poly.kind,points:points});
          points.forEach(function(point){worldPoints.push(point);});
        }
      });
      net.circles.forEach(function(circleItem){
        var center=[circleItem.x,circleItem.y,0];circleItems.push({center:center,r:circleItem.r});
        worldPoints.push([center[0]-circleItem.r,center[1],0],[center[0]+circleItem.r,center[1],0],
          [center[0],center[1]-circleItem.r,0],[center[0],center[1]+circleItem.r,0]);
      });
      if(!worldPoints.length){ctx.restore();return;}
      // Bingkai kamera dihitung dari gabungan bangun utuh dan jaring-jaring 100%.
      // Karena framePoints tidak bergantung pada progress slider, zoom dan pusat
      // proyeksi terkunci selama semua bidang sedang membuka maupun melipat.
      var framePoints=[];
      if(net.unfoldable&&net.polygons.length&&net.polygons[0].vertexIndices){
        net.polygons.forEach(function(poly){
          if(!poly.vertexIndices||poly.faceIndex<0)return;
          var frameTransform=frameTransforms[poly.faceIndex]||{q:[1,0,0,0],t:[0,0,0]};
          poly.vertexIndices.forEach(function(index){
            framePoints.push(applyTransform(frameTransform,viewGeo.vertices[index]));
          });
        });
        // Sertakan bangun utuh agar muat pada ukuran kamera yang sama saat progress 0%.
        viewGeo.vertices.forEach(function(vertex){framePoints.push(vertex);});
      }else{
        framePoints=worldPoints.slice();
      }
      if(!framePoints.length)framePoints=worldPoints.slice();
      var minFrame=[Infinity,Infinity,Infinity],maxFrame=[-Infinity,-Infinity,-Infinity];
      framePoints.forEach(function(point){
        for(var axis=0;axis<3;axis++){
          minFrame[axis]=Math.min(minFrame[axis],point[axis]);
          maxFrame[axis]=Math.max(maxFrame[axis],point[axis]);
        }
      });
      // Pusat jaring-jaring dihitung dari batas terluar seluruh bidang,
      // bukan rata-rata vertex yang bias karena setiap bidang punya jumlah titik berbeda.
      var center=minFrame.map(function(value,axis){return(value+maxFrame[axis])/2;});
      var radius=0;
      framePoints.forEach(function(point){
        radius=Math.max(radius,Math.hypot(point[0]-center[0],point[1]-center[1],point[2]-center[2]));
      });
      radius=Math.max(.001,radius);
      var scale=Math.min((w-92)/(2*radius),(h-100)/(2*radius))*.88*netViewState.zoom;
      function project(point,screenOffset){
        var local=sub(point,center),view=rotateVector(rotation,local);
        return{x:w/2+netViewState.panX+view[0]*scale+(screenOffset?screenOffset[0]:0),
          y:h/2+netViewState.panY-view[1]*scale+(screenOffset?screenOffset[1]:0),depth:view[2]};
      }
      var screenPanels=panels.map(function(panel){
        var offset=netViewState.faceOffsets[panel.faceIndex]||[0,0];
        var points=panel.points.map(function(point){return project(point,offset);});
        return{faceIndex:panel.faceIndex,sourceFaceIndex:panel.sourceFaceIndex,kind:panel.kind,points:points,
          depth:points.reduce(function(sum,p){return sum+p.depth;},0)/points.length};
      }).sort(function(a,b){return a.depth-b.depth;});
      ctx.font='bold 14px Arial';ctx.fillStyle='#172b4d';ctx.textAlign='center';
      ctx.fillText(progress<=.01?'Bangun ruang utuh':(progress>=.99?'Jaring-jaring terbentang':'Proses pembentangan jaring-jaring'),w/2,20);
      screenPanels.forEach(function(panel){
        if(panel.points.length<3)return;
        ctx.beginPath();ctx.moveTo(panel.points[0].x,panel.points[0].y);
        for(var i=1;i<panel.points.length;i++)ctx.lineTo(panel.points[i].x,panel.points[i].y);
        ctx.closePath();
        var faceIndex=panel.faceIndex,sourceFace=panel.sourceFaceIndex,isCutFace=panel.kind==='cut',custom=sourceFace>=0&&g.warnaSisi&&validSolidColor(g.warnaSisi[sourceFace])?g.warnaSisi[sourceFace]:null;
        var color=isCutFace?((g.potongan&&validSolidColor(g.potongan.warna))?g.potongan.warna:'#f59e0b'):(custom||(panel.kind==='base'?'#0ea5e9':'#2563eb'));
        var hidden=sourceFace>=0&&Array.isArray(g.sisiTersembunyi)&&g.sisiTersembunyi.map(Number).indexOf(sourceFace)>=0;
        var opacity=hidden?0:(isCutFace?100:(sourceFace>=0&&g.opasitasSisi&&validSolidOpacity(g.opasitasSisi[sourceFace])?Number(g.opasitasSisi[sourceFace]):32));
        ctx.fillStyle=solidColorWithOpacity(color,Math.max(0,Math.min(100,opacity)));ctx.fill();
        var faceSelected=panel.faceIndex===netViewState.selectedFace||sourceFace===netViewState.selectedSourceFace;
        ctx.lineWidth=faceSelected?3:1.7;
        ctx.strokeStyle=faceSelected?'#f59e0b':color;ctx.stroke();
      });
      // Rusuk digambar mengikuti bidang masing-masing, sehingga saat sebuah bidang
      // ditarik menjauh, rusuknya ikut bergerak dan engsel terlihat terpisah.
      screenPanels.forEach(function(panel){
        var source=net.polygons.filter(function(poly){return poly.faceIndex===panel.faceIndex;})[0];
        if(!source||!source.vertexIndices)return;
        for(var ei=0;ei<panel.points.length;ei++){
          var aIndex=source.vertexIndices[ei],bIndex=source.vertexIndices[(ei+1)%source.vertexIndices.length];
          var edgeIndex=viewGeo.edges.findIndex(function(edge){
            return(edge[0]===aIndex&&edge[1]===bIndex)||(edge[0]===bIndex&&edge[1]===aIndex);
          });
          var aPoint=panel.points[ei],bPoint=panel.points[(ei+1)%panel.points.length];
          ctx.beginPath();
          var sourceEdge=edgeIndex>=0?viewGeo.edgeSourceIndices[edgeIndex]:-1;
          ctx.strokeStyle=(panel.faceIndex===netViewState.selectedFace||panel.sourceFaceIndex===netViewState.selectedSourceFace||sourceEdge===netViewState.selectedSourceEdge)?'#f59e0b':(panel.kind==='cut'?((g.potongan&&validSolidColor(g.potongan.warna))?g.potongan.warna:'#f59e0b'):(sourceEdge>=0&&g.warnaRusuk&&validSolidColor(g.warnaRusuk[sourceEdge])?g.warnaRusuk[sourceEdge]:'#2456a6'));
          ctx.lineWidth=(panel.faceIndex===netViewState.selectedFace||panel.sourceFaceIndex===netViewState.selectedSourceFace||sourceEdge===netViewState.selectedSourceEdge)?2.5:1.45;
          ctx.moveTo(aPoint.x,aPoint.y);ctx.lineTo(bPoint.x,bPoint.y);ctx.stroke();
        }
      });
      circleItems.forEach(function(item){
        var centerPoint=project(item.center),radiusScreen=item.r*scale;
        var steps=64;ctx.beginPath();
        for(var i=0;i<=steps;i++){
          var angle=Math.PI*2*i/steps,p=project([item.center[0]+item.r*Math.cos(angle),item.center[1]+item.r*Math.sin(angle),0]);
          if(i===0)ctx.moveTo(p.x,p.y);else ctx.lineTo(p.x,p.y);
        }
        ctx.closePath();ctx.fillStyle='rgba(14,165,233,.18)';ctx.strokeStyle='#0284c7';ctx.lineWidth=1.8;ctx.fill();ctx.stroke();
      });
      var screenPolygons=screenPanels.filter(function(panel){return panel.faceIndex>=0;}).map(function(panel){return{faceIndex:panel.faceIndex,sourceFaceIndex:panel.sourceFaceIndex,points:panel.points};});
      netViewState.screenPolygons=screenPolygons;
      var screenEdges=[];
      screenPanels.forEach(function(panel){
        var source=net.polygons.filter(function(poly){return poly.faceIndex===panel.faceIndex;})[0];if(!source||!source.vertexIndices)return;
        for(var ei=0;ei<panel.points.length;ei++){
          var aIndex=source.vertexIndices[ei],bIndex=source.vertexIndices[(ei+1)%source.vertexIndices.length];
          var viewEdge=viewGeo.edges.findIndex(function(edge){return(edge[0]===aIndex&&edge[1]===bIndex)||(edge[0]===bIndex&&edge[1]===aIndex);});
          var sourceEdge=viewEdge>=0?viewGeo.edgeSourceIndices[viewEdge]:-1;
          if(sourceEdge>=0)screenEdges.push({sourceEdgeIndex:sourceEdge,a:panel.points[ei],b:panel.points[(ei+1)%panel.points.length]});
        }
      });
      netViewState.screenEdges=screenEdges;
      if(g.labelTitik!==false&&net.unfoldable&&progress<.12){
        var labelPoints={};
        screenPanels.forEach(function(panel){
          var poly=net.polygons.filter(function(p){return p.faceIndex===panel.faceIndex;})[0];
          if(!poly||!poly.vertexIndices)return;
          poly.vertexIndices.forEach(function(vertexIndex,i){if(!labelPoints[vertexIndex])labelPoints[vertexIndex]=panel.points[i];});
        });
        Object.keys(labelPoints).forEach(function(key){
          var index=Number(key),p=labelPoints[key],label=String((g.namaTitik&&g.namaTitik[index])||String.fromCharCode(65+index));
          if(label){ctx.font='bold 11px Arial';ctx.textAlign='center';ctx.fillStyle='#102a43';ctx.fillText(label,p.x+8,p.y-8);}
        });
      }
      
      // Smart Dimension ikut dipetakan ke bidang tempat titik asal berada.
      function faceForNetPoint(point){
        for(var fi=0;fi<viewGeo.faces.length;fi++){
          var face=viewGeo.faces[fi];if(!face||face.length<3)continue;
          var origin=viewGeo.vertices[face[0]],a=viewGeo.vertices[face[1]],b=viewGeo.vertices[face[2]];
          var u=sub(a,origin),v=sub(b,origin),normal=cross(u,v),nl=Math.hypot(normal[0],normal[1],normal[2])||1;
          var delta=sub(point,origin),plane=Math.abs(dot(delta,normal))/nl;
          if(plane<1e-5){
            if(face.some(function(index){var p=viewGeo.vertices[index];return Math.hypot(p[0]-point[0],p[1]-point[1],p[2]-point[2])<1e-6;}))return fi;
            // Helper point on a face is accepted when it lies within the face's coordinate bounds.
            var xs=face.map(function(index){return viewGeo.vertices[index][0];}),ys=face.map(function(index){return viewGeo.vertices[index][1];}),zs=face.map(function(index){return viewGeo.vertices[index][2];});
            if(point[0]>=Math.min.apply(Math,xs)-1e-6&&point[0]<=Math.max.apply(Math,xs)+1e-6&&point[1]>=Math.min.apply(Math,ys)-1e-6&&point[1]<=Math.max.apply(Math,ys)+1e-6&&point[2]>=Math.min.apply(Math,zs)-1e-6&&point[2]<=Math.max.apply(Math,zs)+1e-6)return fi;
          }
        }return -1;
      }
      function unfoldMeasurePoint(point){
        var faceIndex=faceForNetPoint(point);if(faceIndex<0)return null;
        var transform=transforms[faceIndex]||{q:[1,0,0,0],t:[0,0,0]};return project(applyTransform(transform,point));
      }
      (Array.isArray(g.dimensiCerdas)?g.dimensiCerdas:[]).forEach(function(dimension){
        if(!dimension||dimension.tampil===false)return;
        var a=resolveSolidMeasurePoint(dimension.a,g,geo),b=resolveSolidMeasurePoint(dimension.b,g,geo),cc=dimension.jenis==='sudut'?resolveSolidMeasurePoint(dimension.c,g,geo):null;
        if(!a||!b||(dimension.jenis==='sudut'&&!cc))return;
        var cut=g.potongan||{};
        function isKept(p){if(!cut.aktif)return true;var n=solidCutNormal(cut.arah,cut.kemiringan),d=p[0]*n[0]+p[1]*n[1]+p[2]*n[2]-(Number(cut.posisi)||0);return cut.sisi==='negatif'?d<=1e-7:d>=-1e-7;}
        if(!isKept(a.point)||!isKept(b.point)||(cc&&!isKept(cc.point)))return;
        var pa=unfoldMeasurePoint(a.point),pb=unfoldMeasurePoint(b.point),pc=cc?unfoldMeasurePoint(cc.point):null;if(!pa||!pb||(cc&&!pc))return;
        var color=validSolidColor(dimension.warna)?dimension.warna:'#0f172a',label=String(dimension.label||'').trim();
        ctx.save();ctx.strokeStyle=color;ctx.fillStyle=color;ctx.lineWidth=1.6;ctx.beginPath();ctx.moveTo(pa.x,pa.y);ctx.lineTo(pb.x,pb.y);
        if(cc&&pc){
          ctx.moveTo(pb.x,pb.y);ctx.lineTo(pc.x,pc.y);ctx.stroke();
          var va=a.point.map(function(v,i){return v-b.point[i];}),vc=cc.point.map(function(v,i){return v-b.point[i];}),la=Math.hypot(va[0],va[1],va[2]),lc=Math.hypot(vc[0],vc[1],vc[2]);
          var angle=Math.acos(Math.max(-1,Math.min(1,(va[0]*vc[0]+va[1]*vc[1]+va[2]*vc[2])/((la||1)*(lc||1)))))*180/Math.PI;
          var text=(label?label+' = ':'')+formatSolidMeasure(angle)+'°';ctx.font='bold 11px Arial';ctx.textAlign='center';ctx.fillText(text,(pa.x+pb.x+pc.x)/3,(pa.y+pb.y+pc.y)/3-8);
        }else{
          ctx.stroke();var dist=Math.hypot(a.point[0]-b.point[0],a.point[1]-b.point[1],a.point[2]-b.point[2]),suffix=String(dimension.satuan||''),text=(label?label+' = ':'')+formatSolidMeasure(dist)+(suffix?' '+suffix:'');
          ctx.font='bold 11px Arial';ctx.textAlign='center';ctx.lineWidth=2.5;ctx.strokeStyle='rgba(255,255,255,.9)';ctx.strokeText(text,(pa.x+pb.x)/2,(pa.y+pb.y)/2-7);ctx.fillStyle=color;ctx.fillText(text,(pa.x+pb.x)/2,(pa.y+pb.y)/2-7);
        }ctx.restore();
      });
      // Titik bantu, garis konstruksi, dan dimensi tambahan ikut mengikuti
      // bidang tempat koordinatnya berada ketika jaring-jaring dibentangkan.
      (Array.isArray(g.titikBantu3D)?g.titikBantu3D:[]).forEach(function(point){
        var raw=[Number(point.x),Number(point.y),Number(point.z)];if(!raw.every(Number.isFinite))return;
        var p=unfoldMeasurePoint(raw);if(!p)return;
        ctx.beginPath();ctx.arc(p.x,p.y,3.5,0,Math.PI*2);ctx.fillStyle='#dc2626';ctx.fill();
        if(point.nama){ctx.font='bold 11px Arial';ctx.textAlign='left';ctx.fillStyle='#991b1b';ctx.fillText(String(point.nama),p.x+6,p.y-6);}
      });
      (Array.isArray(g.garisBantu3D)?g.garisBantu3D:[]).concat(Array.isArray(g.dimensiTambahan)?g.dimensiTambahan:[]).forEach(function(line){
        if(!line||!Array.isArray(line.dari)||!Array.isArray(line.ke)||!line.dari.concat(line.ke).every(function(v){return Number.isFinite(Number(v));}))return;
        var a=unfoldMeasurePoint(line.dari),b=unfoldMeasurePoint(line.ke);if(!a||!b)return;
        ctx.save();ctx.strokeStyle=validSolidColor(line.warna)?line.warna:'#475569';ctx.lineWidth=Number(line.tebal)||1.4;ctx.setLineDash(line.putusPutus===false?[]:[4,3]);ctx.beginPath();ctx.moveTo(a.x,a.y);ctx.lineTo(b.x,b.y);ctx.stroke();ctx.setLineDash([]);
        if(line.label||line.nilai){var txt=String(line.label||line.nilai)+(line.nilai?'':' cm');ctx.font='bold 11px Arial';ctx.textAlign='center';ctx.lineWidth=2.5;ctx.strokeStyle='rgba(255,255,255,.9)';ctx.strokeText(txt,(a.x+b.x)/2,(a.y+b.y)/2-7);ctx.fillStyle=validSolidColor(line.warna)?line.warna:'#334155';ctx.fillText(txt,(a.x+b.x)/2,(a.y+b.y)/2-7);}ctx.restore();
      });
      (Array.isArray(g.labelTitikTambahan)?g.labelTitikTambahan:[]).forEach(function(item){
        if(!item||!Array.isArray(item.titik)||item.titik.length!==3||!item.titik.every(function(v){return Number.isFinite(Number(v));})||!item.label)return;
        var p=unfoldMeasurePoint(item.titik);if(!p)return;ctx.font='bold 11px Arial';ctx.textAlign='left';ctx.fillStyle='#102a43';ctx.fillText(String(item.label),p.x+6,p.y-8);
      });
      if(netViewState.selectedFace>=0){
        ctx.fillStyle='#92400e';ctx.font='bold 12px Arial';ctx.textAlign='left';
        ctx.fillText('Bidang terpilih: '+(netViewState.selectedFace+1),12,42);
      }
      ctx.fillStyle='#64748b';ctx.font='11px Arial';ctx.textAlign='center';
      ctx.fillText(net.unfoldable?'Drag: rotasi 3D bebas · Alt + drag: geser · Shift + drag bidang: pisahkan · Scroll: zoom':'Drag: rotasi 3D bebas · Alt + drag: geser · Scroll: zoom',w/2,h-12);
      ctx.restore();
    }
    // Orientasi disimpan sebagai quaternion agar rotasi bebas tidak terkunci pada
    // batas pitch dan tidak mengalami gimbal lock.
    function quaternionMultiply(a,b){
      return [
        a[0]*b[0]-a[1]*b[1]-a[2]*b[2]-a[3]*b[3],
        a[0]*b[1]+a[1]*b[0]+a[2]*b[3]-a[3]*b[2],
        a[0]*b[2]-a[1]*b[3]+a[2]*b[0]+a[3]*b[1],
        a[0]*b[3]+a[1]*b[2]-a[2]*b[1]+a[3]*b[0]
      ];
    }
    function normalizeQuaternion(q){
      var length=Math.hypot(q[0],q[1],q[2],q[3])||1;
      return q.map(function(value){return value/length;});
    }
    function quaternionFromAxisAngle(axis,angle){
      var half=angle/2,s=Math.sin(half);
      return [Math.cos(half),axis[0]*s,axis[1]*s,axis[2]*s];
    }
    var initialRotation=normalizeQuaternion(quaternionMultiply(
      quaternionFromAxisAngle([1,0,0],-.46),
      quaternionFromAxisAngle([0,0,1],.68)
    ));
    var rotation=savedView&&Array.isArray(savedView.rotation)&&savedView.rotation.length===4?normalizeQuaternion(savedView.rotation):initialRotation.slice();
    function persistEditorViewState(){if(!persistControls)return;var view={mode:displayMode,rotation:rotation.slice(),zoom:netViewState.zoom,panX:netViewState.panX,panY:netViewState.panY,selectedFace:netViewState.selectedFace,selectedSourceFace:netViewState.selectedSourceFace,selectedSourceEdge:netViewState.selectedSourceEdge,faceOffsets:clone(netViewState.faceOffsets),netProgress:netProgress};if(editorPreview)solidEditorViewMemory=view;else solidLabViewMemory=view;}
    function rotateByAxis(axis,angle){
      rotation=normalizeQuaternion(quaternionMultiply(quaternionFromAxisAngle(axis,angle),rotation));
    }
    function pointerToTrackball(clientX,clientY){
      var rect=canvas.getBoundingClientRect();
      var radius=Math.max(1,Math.min(rect.width,rect.height)*.48);
      var x=(clientX-(rect.left+rect.width/2))/radius;
      var y=((rect.top+rect.height/2)-clientY)/radius;
      var distanceSquared=x*x+y*y;
      if(distanceSquared<=1)return[x,y,Math.sqrt(1-distanceSquared)];
      var distance=Math.sqrt(distanceSquared);
      return[x/distance,y/distance,0];
    }
    function applyTrackballDelta(from,to){
      var dot=Math.max(-1,Math.min(1,from[0]*to[0]+from[1]*to[1]+from[2]*to[2]));
      var axis=[
        from[1]*to[2]-from[2]*to[1],
        from[2]*to[0]-from[0]*to[2],
        from[0]*to[1]-from[1]*to[0]
      ];
      var axisLength=Math.hypot(axis[0],axis[1],axis[2]);
      if(axisLength<1e-8){
        if(dot>-0.999999)return;
        axis=Math.abs(from[0])<.8
          ?[0,from[2],-from[1]]
          :[from[2],0,-from[0]];
        axisLength=Math.hypot(axis[0],axis[1],axis[2])||1;
      }
      var angle=Math.acos(dot);
      axis=axis.map(function(value){return value/axisLength;});
      rotation=normalizeQuaternion(quaternionMultiply(quaternionFromAxisAngle(axis,angle),rotation));
    }
    if(!ctx){box.innerHTML='<div class="ng-gagal">Pratinjau bangun ruang tidak tersedia di browser ini.</div>';return;}

    // Titik putar dan skala model dihitung sekali dari geometri 3D asli.
    // Keduanya tidak berubah saat yaw/pitch berubah, sehingga drag hanya memutar,
    // bukan melakukan auto-zoom berdasarkan bounding box hasil proyeksi.
    var modelCenter=[0,0,0],modelRadius=0;
    function updateModelBounds(){
      modelCenter=[0,0,0];modelRadius=0;
      if(geo.vertices.length){
        var minBounds=[Infinity,Infinity,Infinity],maxBounds=[-Infinity,-Infinity,-Infinity];
        geo.vertices.forEach(function(v){
          for(var axis=0;axis<3;axis++){
            minBounds[axis]=Math.min(minBounds[axis],Number(v[axis]));
            maxBounds[axis]=Math.max(maxBounds[axis],Number(v[axis]));
          }
        });
        // Pusat rentang ruang (bounding-box center) tetap berada di tengah
        // meskipun tinggi bangun tidak simetris terhadap bidang alas.
        modelCenter=minBounds.map(function(value,axis){return(value+maxBounds[axis])/2;});
        geo.vertices.forEach(function(v){
          var dx=v[0]-modelCenter[0],dy=v[1]-modelCenter[1],dz=v[2]-modelCenter[2];
          modelRadius=Math.max(modelRadius,Math.sqrt(dx*dx+dy*dy+dz*dz));
        });
      }
      modelRadius=Math.max(.001,modelRadius);
    }
    updateModelBounds();

    function render(){
      solidHitPolygons=[];solidHitSegments=[];
      persistEditorViewState();
      var rect=canvas.getBoundingClientRect(),w=Math.max(240,rect.width||600),h=Math.max(220,rect.height||560),dpr=Math.min(2,window.devicePixelRatio||1);
      var cw=Math.round(w*dpr),ch=Math.round(h*dpr);if(canvas.width!==cw||canvas.height!==ch){canvas.width=cw;canvas.height=ch;}
      ctx.setTransform(dpr,0,0,dpr,0,0);ctx.clearRect(0,0,w,h);
      if(displayMode!=='3d'){
        if(displayMode==='net')drawNetView(w,h);else drawProjectionView(w,h,displayMode);
        return;
      }
      // Offset label dihitung pada koordinat model, bukan koordinat layar.
      // Posisi label karena itu tetap melekat pada bangun saat quaternion berubah.
      function stablePointLabelPoint(point,distance){
        var dx=point[0]-modelCenter[0],dy=point[1]-modelCenter[1],dz=point[2]-modelCenter[2];
        var length=Math.hypot(dx,dy,dz);
        if(length<1e-8){dx=1;dy=0;dz=0;length=1;}
        var amount=distance==null?Math.max(.12,modelRadius*.055):distance;
        return [point[0]+dx/length*amount,point[1]+dy/length*amount,point[2]+dz/length*amount];
      }
      function stableSegmentLabelOffset(a,b,distance){
        var direction=[b[0]-a[0],b[1]-a[1],b[2]-a[2]];
        var directionLength=Math.hypot(direction[0],direction[1],direction[2])||1;
        direction=direction.map(function(value){return value/directionLength;});
        var midpoint=[(a[0]+b[0])/2,(a[1]+b[1])/2,(a[2]+b[2])/2];
        var radial=[midpoint[0]-modelCenter[0],midpoint[1]-modelCenter[1],midpoint[2]-modelCenter[2]];
        var along=radial[0]*direction[0]+radial[1]*direction[1]+radial[2]*direction[2];
        var offset=[radial[0]-direction[0]*along,radial[1]-direction[1]*along,radial[2]-direction[2]*along];
        var length=Math.hypot(offset[0],offset[1],offset[2]);
        if(length<1e-8){
          var reference=Math.abs(direction[2])<.85?[0,0,1]:[0,1,0];
          offset=[
            direction[1]*reference[2]-direction[2]*reference[1],
            direction[2]*reference[0]-direction[0]*reference[2],
            direction[0]*reference[1]-direction[1]*reference[0]
          ];
          length=Math.hypot(offset[0],offset[1],offset[2])||1;
        }
        var amount=distance==null?Math.max(.12,modelRadius*.06):distance;
        return offset.map(function(value){return value/length*amount;});
      }
      function placeCanvasLabel(value,x,y,color,fontSize){
        var label=String(value==null?'':value).trim();if(!label)return;
        var size=fontSize||13;
        ctx.save();ctx.font='bold '+size+'px Arial';ctx.textAlign='center';ctx.textBaseline='middle';
        // Tidak ada collision solver per frame: posisi berasal dari koordinat 3D.
        ctx.lineWidth=2.6;ctx.strokeStyle='rgba(255,255,255,.82)';ctx.strokeText(label,x,y);
        ctx.fillStyle=color;ctx.fillText(label,x,y);
        ctx.restore();
      }
      function rotatePoint(v){
        var vx=v[0]-modelCenter[0],vy=v[1]-modelCenter[1],vz=v[2]-modelCenter[2];
        var qv=quaternionMultiply(
          quaternionMultiply(rotation,[0,vx,vy,vz]),
          [rotation[0],-rotation[1],-rotation[2],-rotation[3]]
        );
        return{x:qv[1],y:qv[2],z:qv[3]};
      }
      var rotated=geo.vertices.map(rotatePoint);
      var scale=Math.min((w-64)/(2*modelRadius),(h-64)/(2*modelRadius))*.97*netViewState.zoom;
      var cx=w/2,baseY=h/2;
      function projectLocal(v){
        var p=rotatePoint(v);
        return{x:cx+p.x*scale,y:baseY-p.y*scale,z:p.z};
      }
      var pts=rotated.map(function(p){return{x:cx+p.x*scale,y:baseY-p.y*scale,z:p.z};});
      ctx.lineJoin='round';ctx.lineCap='round';

      // Bidang potong berada pada koordinat lokal bangun sehingga ikut berputar
      // bersama objek. Normal bidang dapat diarahkan bebas melalui dua sudut.
      var cut=g.potongan||{},cutActive=!!cut.aktif;
      var cutNormal=solidCutNormal(cut.arah,cut.kemiringan);
      var cutOffset=Number(cut.posisi)||0;
      var keepPositive=cut.sisi!=='negatif';
      var cutColor=validSolidColor(cut.warna)?cut.warna:'#f59e0b';
      function cutDistance(v){return v[0]*cutNormal[0]+v[1]*cutNormal[1]+v[2]*cutNormal[2]-cutOffset;}
      function insideCut(v){return !cutActive||(keepPositive?cutDistance(v)>=-1e-8:cutDistance(v)<=1e-8);}
      function cutIntersection(a,b,da,db){
        var denominator=da-db;
        var t=Math.abs(denominator)<1e-12?.5:da/denominator;
        t=Math.max(0,Math.min(1,t));
        return [a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,a[2]+(b[2]-a[2])*t];
      }
      function clipFace(face){
        var input=face.map(function(index){return geo.vertices[index];});
        if(!cutActive)return input;
        var output=[];
        for(var ci=0;ci<input.length;ci++){
          var current=input[ci],previous=input[(ci+input.length-1)%input.length];
          var currentInside=insideCut(current),previousInside=insideCut(previous);
          var dc=cutDistance(current),dp=cutDistance(previous);
          if(currentInside){
            if(!previousInside)output.push(cutIntersection(previous,current,dp,dc));
            output.push(current);
          }else if(previousInside)output.push(cutIntersection(previous,current,dp,dc));
        }
        return output;
      }
      var hiddenFaces=Array.isArray(g.sisiTersembunyi)?g.sisiTersembunyi.map(Number):[];
      var faceItems=[];
      geo.faces.forEach(function(face,faceIndex){
        var clipped=clipFace(face);
        if(clipped.length<3||hiddenFaces.indexOf(faceIndex)>=0)return;
        var projected=clipped.map(function(v){return projectLocal(v);});
        faceItems.push({points:projected,faceIndex:faceIndex,depth:projected.reduce(function(sum,p){return sum+p.z;},0)/projected.length});
      });

      // Hitung poligon penampang dari titik-titik perpotongan bidang dengan rusuk.
      var cutPoints=[],cutPointLabels=[];
      function labelForSectionEdge(edge){
        if(g.bentuk!=='limas_segiempat')return '';
        var apexIndex=geo.vertices.length-1;
        var baseIndex=edge[0]===apexIndex?edge[1]:(edge[1]===apexIndex?edge[0]:-1);
        return baseIndex>=0&&g.namaTitikPotongan
          ?String(g.namaTitikPotongan[baseIndex]||'')
          :'';
      }
      if(cutActive){
        function addCutPoint(point,label){
          var existingIndex=-1;
          for(var pi=0;pi<cutPoints.length;pi++){
            if(Math.hypot(cutPoints[pi][0]-point[0],cutPoints[pi][1]-point[1],cutPoints[pi][2]-point[2])<1e-6){existingIndex=pi;break;}
          }
          if(existingIndex>=0){
            if(label&&!cutPointLabels[existingIndex])cutPointLabels[existingIndex]=label;
            return;
          }
          cutPoints.push(point);cutPointLabels.push(label||'');
        }
        function inspectSectionEdge(edge){
          var a=geo.vertices[edge[0]],b=geo.vertices[edge[1]],da=cutDistance(a),db=cutDistance(b);
          var pointLabel=labelForSectionEdge(edge);
          if(Math.abs(da)<1e-8)addCutPoint(a,pointLabel);
          if(Math.abs(db)<1e-8)addCutPoint(b,pointLabel);
          if(da*db<0)addCutPoint(cutIntersection(a,b,da,db),pointLabel);
        }
        geo.edges.forEach(inspectSectionEdge);
        // Sebagian rusuk silinder hanya digambar berselang-seling agar kanvas
        // tidak terlalu padat. Untuk hitungan penampang, pakai semua batas bidang.
        geo.faces.forEach(function(face){
          face.forEach(function(vertexIndex,index){
            inspectSectionEdge([vertexIndex,face[(index+1)%face.length]]);
          });
        });
      }
      var capPoints=[];
      if(cutPoints.length>=3){
        var center=[0,0,0];
        cutPoints.forEach(function(p){center[0]+=p[0]/cutPoints.length;center[1]+=p[1]/cutPoints.length;center[2]+=p[2]/cutPoints.length;});
        var reference=Math.abs(cutNormal[2])<.9?[0,0,1]:[0,1,0];
        var u=[cutNormal[1]*reference[2]-cutNormal[2]*reference[1],cutNormal[2]*reference[0]-cutNormal[0]*reference[2],cutNormal[0]*reference[1]-cutNormal[1]*reference[0]];
        var uLength=Math.hypot(u[0],u[1],u[2])||1;u=u.map(function(value){return value/uLength;});
        var v=[cutNormal[1]*u[2]-cutNormal[2]*u[1],cutNormal[2]*u[0]-cutNormal[0]*u[2],cutNormal[0]*u[1]-cutNormal[1]*u[0]];
        var cutOrder=cutPoints.map(function(_,index){return index;});
        cutOrder.sort(function(indexA,indexB){
          function angle(p){var dx=p[0]-center[0],dy=p[1]-center[1],dz=p[2]-center[2];return Math.atan2(dx*v[0]+dy*v[1]+dz*v[2],dx*u[0]+dy*u[1]+dz*u[2]);}
          return angle(cutPoints[indexA])-angle(cutPoints[indexB]);
        });
        cutPoints=cutOrder.map(function(index){return cutPoints[index];});
        cutPointLabels=cutOrder.map(function(index){return cutPointLabels[index];});
        capPoints=cutPoints.map(projectLocal);
        faceItems.push({points:capPoints,faceIndex:-1,depth:capPoints.reduce(function(sum,p){return sum+p.z;},0)/capPoints.length});
      }
      solidHitPolygons=faceItems.filter(function(item){return item.points&&item.points.length>=3;}).map(function(item){return item.points.map(function(point){return{x:point.x,y:point.y};});});
      faceItems.sort(function(a,b){return a.depth-b.depth;}).forEach(function(item,index){
        var poly=item.points;if(poly.length<3)return;
        ctx.beginPath();ctx.moveTo(poly[0].x,poly[0].y);for(var q=1;q<poly.length;q++)ctx.lineTo(poly[q].x,poly[q].y);ctx.closePath();
        var customColor=item.faceIndex>=0&&g.warnaSisi&&validSolidColor(g.warnaSisi[item.faceIndex])?g.warnaSisi[item.faceIndex]:(item.faceIndex>=0&&geo.faceColors&&validSolidColor(geo.faceColors[item.faceIndex])?geo.faceColors[item.faceIndex]:null);
        var customOpacity=item.faceIndex>=0&&g.opasitasSisi&&validSolidOpacity(g.opasitasSisi[item.faceIndex])?Number(g.opasitasSisi[item.faceIndex]):100;
        ctx.fillStyle=item.faceIndex<0?cutColor:(customColor?solidColorWithOpacity(customColor,customOpacity):(g.bentuk==='bola'?'rgba(59,130,246,0.07)':'rgba(37,99,235,'+(.055+(index%3)*.025)+')'));
        ctx.fill();
        if(item.faceIndex<0){ctx.save();ctx.strokeStyle=cutColor;ctx.lineWidth=2;ctx.stroke();ctx.restore();}
      });

      // Setiap rusuk mempunyai warna independen. Rusuk yang melintasi bidang
      // potong dipangkas sehingga bagian di sisi yang dibuang tidak ikut terlihat.
      function clipEdge(a,b){
        if(!cutActive)return[a,b];
        var da=cutDistance(a),db=cutDistance(b),ia=insideCut(a),ib=insideCut(b);
        if(!ia&&!ib)return null;
        if(ia&&ib)return[a,b];
        var point=cutIntersection(a,b,da,db);
        return ia?[a,point]:[point,b];
      }
      geo.edges.forEach(function(edge,edgeIndex){
        var originalA=geo.vertices[edge[0]],originalB=geo.vertices[edge[1]],clipped=clipEdge(originalA,originalB);
        if(!clipped)return;
        var a=projectLocal(clipped[0]),b=projectLocal(clipped[1]),depth=(a.z+b.z)/2;
        solidHitSegments.push({a:{x:a.x,y:a.y},b:{x:b.x,y:b.y}});
        ctx.strokeStyle=g.warnaRusuk&&validSolidColor(g.warnaRusuk[edgeIndex])?g.warnaRusuk[edgeIndex]:(geo.edgeColors&&validSolidColor(geo.edgeColors[edgeIndex])?geo.edgeColors[edgeIndex]:'#2456a6');
        ctx.lineWidth=1.8;ctx.setLineDash(depth<0?[6,5]:[]);
        ctx.beginPath();ctx.moveTo(a.x,a.y);ctx.lineTo(b.x,b.y);ctx.stroke();
      });
      ctx.setLineDash([]);
      // Garis konstruksi 3D opsional: misalnya perpanjangan rusuk limas menuju
      // puncak yang berada di sisi bangun yang dipotong.
      (Array.isArray(g.garisBantu3D)?g.garisBantu3D:[]).forEach(function(line){
        if(!line||!Array.isArray(line.dari)||!Array.isArray(line.ke)||line.dari.length!==3||line.ke.length!==3)return;
        if(line.dari.concat(line.ke).some(function(value){return !Number.isFinite(Number(value));}))return;
        var a=projectLocal(line.dari),b=projectLocal(line.ke);
        ctx.save();ctx.strokeStyle=validSolidColor(line.warna)?line.warna:'#475569';ctx.lineWidth=Number(line.tebal)||1.5;
        ctx.setLineDash(line.putusPutus===false?[]:[6,5]);
        ctx.beginPath();ctx.moveTo(a.x,a.y);ctx.lineTo(b.x,b.y);ctx.stroke();ctx.restore();
      });
      if(capPoints.length>=3){
        ctx.save();ctx.strokeStyle=cutColor;ctx.lineWidth=2.2;ctx.setLineDash([]);
        ctx.beginPath();ctx.moveTo(capPoints[0].x,capPoints[0].y);
        for(var cp=1;cp<capPoints.length;cp++)ctx.lineTo(capPoints[cp].x,capPoints[cp].y);
        ctx.closePath();ctx.stroke();ctx.restore();
      }
      function labelPadaSisi(a,b,value,localA,localB){
        if(!a||!b||!Array.isArray(localA)||!Array.isArray(localB))return;
        var offset=stableSegmentLabelOffset(localA,localB,Math.max(.12,modelRadius*.06));
        var anchor=[
          (localA[0]+localB[0])/2+offset[0],
          (localA[1]+localB[1])/2+offset[1],
          (localA[2]+localB[2])/2+offset[2]
        ];
        var projectedAnchor=projectLocal(anchor);
        placeCanvasLabel(String(value)+' cm',projectedAnchor.x,projectedAnchor.y,'#172b4d',14);
      }
      if(g.labelTitik!==false && ['kubus','balok','prisma_segitiga','prisma_segi_lima','prisma_segi_enam','prisma_segi_tujuh','prisma_segi_delapan','prisma_segi_sepuluh','prisma_segi_duabelas','limas_segitiga','limas_segiempat','limas_segi_lima','limas_segi_enam','limas_segi_tujuh','limas_segi_delapan','limas_segi_sepuluh','limas_segi_duabelas'].indexOf(g.bentuk)>=0){
        var vertexNames=Array.isArray(g.namaTitik)?g.namaTitik:[];
        pts.forEach(function(p,index){
          if(!insideCut(geo.vertices[index]))return;
          var name=String(vertexNames[index]||String.fromCharCode(65+index));
          if(!name.trim())return;
          var anchoredPoint=stablePointLabelPoint(geo.vertices[index],Math.max(.12,modelRadius*.055));
          var screenPoint=projectLocal(anchoredPoint);
          placeCanvasLabel(name,screenPoint.x,screenPoint.y,'#102a43',15);
        });
      }
      if(g.labelUkuran!==false){
        var dim=[];
        if(g.bentuk==='kubus')dim=[[0,1,g.sisi],[0,4,g.sisi],[1,5,g.sisi]];
        else if(g.bentuk==='balok')dim=[[0,1,g.panjang],[1,2,g.lebar],[0,4,g.tinggi]];
        else if(g.bentuk==='prisma_segitiga')dim=[[0,1,g.alas],[0,3,g.panjangPrisma]];
        else if(g.bentuk==='limas_segiempat')dim=[[0,1,g.panjangAlas],[1,2,g.lebarAlas],[0,4,g.tinggi]];
        else if(g.bentuk==='tabung'||g.bentuk==='kerucut'||g.bentuk==='limas_segitiga')dim=[];
        else if(g.bentuk==='bola'||g.bentuk==='komposit')dim=[];
        // Model komposit menyusun beberapa primitive dengan ukuran dan koordinat
        // masing-masing. Jangan jatuhkan model gabungan ke label generik r/t,
        // karena jariJari/tinggi tidak didefinisikan pada level induknya.
        else dim=[[0,1,'r '+g.jariJari],[0,Math.max(1,geo.vertices.length-1),'t '+g.tinggi]];
        dim.forEach(function(d){labelPadaSisi(pts[d[0]],pts[d[1]],d[2],geo.vertices[d[0]],geo.vertices[d[1]]);});
        if(g.bentuk==='limas_segitiga'){
          var triangleR=Number(g.jariJari)||0,triangleH=Number(g.tinggi)||0;
          labelPadaSisi(projectLocal([0,0,0]),projectLocal([0,-triangleR,0]),'r '+triangleR,[0,0,0],[0,-triangleR,0]);
          labelPadaSisi(projectLocal([0,0,0]),projectLocal([0,0,triangleH]),'t '+triangleH,[0,0,0],[0,0,triangleH]);
        }

        // Tinggi segitiga adalah garis tegak lurus dari titik tengah alas ke puncak,
        // bukan sisi miring A-C. Garis bantu ini ikut berputar sebagai bagian model.
        if(g.bentuk==='prisma_segitiga'){
          var triHeight=Number(g.tinggiAlas)||0,triLength=Number(g.panjangPrisma)||0;
          var altitudeStart=projectLocal([0,-triHeight/3,-triLength/2]);
          var altitudeEnd=projectLocal([0,2*triHeight/3,-triLength/2]);
          ctx.save();ctx.strokeStyle='rgba(71,85,105,.8)';ctx.lineWidth=1.25;ctx.setLineDash([4,3]);
          ctx.beginPath();ctx.moveTo(altitudeStart.x,altitudeStart.y);ctx.lineTo(altitudeEnd.x,altitudeEnd.y);ctx.stroke();ctx.restore();
          labelPadaSisi(altitudeStart,altitudeEnd,triHeight,[0,-triHeight/3,-triLength/2],[0,2*triHeight/3,-triLength/2]);
        }

        if(g.bentuk==='tabung'||g.bentuk==='kerucut'||g.bentuk==='bola'){
          var radius=Number(g.jariJari)||0,height=Number(g.tinggi)||0;
          if(g.bentuk==='tabung'||g.bentuk==='kerucut'){
            labelPadaSisi(projectLocal([0,0,0]),projectLocal([radius,0,0]),'r '+radius,[0,0,0],[radius,0,0]);
            labelPadaSisi(projectLocal([0,0,0]),projectLocal([0,0,height]),'t '+height,[0,0,0],[0,0,height]);
          }else{
            labelPadaSisi(projectLocal([0,0,0]),projectLocal([radius,0,0]),'r '+radius,[0,0,0],[radius,0,0]);
          }
        }
      }
      // Dimensi tambahan dapat ditentukan pada koordinat model agar ukuran
      // penting tampil langsung di gambar, bukan hanya di tabel soal.
      (Array.isArray(g.dimensiTambahan)?g.dimensiTambahan:[]).forEach(function(dimension){
        if(!dimension||!Array.isArray(dimension.dari)||!Array.isArray(dimension.ke)||dimension.dari.length!==3||dimension.ke.length!==3)return;
        if(dimension.dari.concat(dimension.ke).some(function(value){return !Number.isFinite(Number(value));}))return;
        var a=projectLocal(dimension.dari),b=projectLocal(dimension.ke);
        if(dimension.garis){
          ctx.save();ctx.strokeStyle=validSolidColor(dimension.warna)?dimension.warna:'#334155';ctx.lineWidth=1.35;
          ctx.setLineDash(dimension.putusPutus===false?[]:[4,3]);
          ctx.beginPath();ctx.moveTo(a.x,a.y);ctx.lineTo(b.x,b.y);ctx.stroke();
          if(dimension.panah){
            function arrowHead(tip,other){
              var angle=Math.atan2(other.y-tip.y,other.x-tip.x),size=6,spread=.48;
              ctx.beginPath();ctx.moveTo(tip.x,tip.y);
              ctx.lineTo(tip.x+size*Math.cos(angle+spread),tip.y+size*Math.sin(angle+spread));
              ctx.moveTo(tip.x,tip.y);
              ctx.lineTo(tip.x+size*Math.cos(angle-spread),tip.y+size*Math.sin(angle-spread));
              ctx.stroke();
            }
            arrowHead(a,b);arrowHead(b,a);
          }
          ctx.restore();
        }
        if(dimension.label||dimension.nilai)labelPadaSisi(a,b,dimension.label||dimension.nilai,dimension.dari,dimension.ke);
      });

      // Nama titik pada bidang potong mengikuti rusuk asal yang dipotong.
      if(capPoints.length>=3&&cutPointLabels.some(function(label){return !!label;})){
        var capCenterX=capPoints.reduce(function(sum,p){return sum+p.x;},0)/capPoints.length;
        var capCenterY=capPoints.reduce(function(sum,p){return sum+p.y;},0)/capPoints.length;
        cutPointLabels.forEach(function(label,index){
          if(!label||!capPoints[index])return;
          var localPoint=cutPoints[index],dx=localPoint[0]-center[0],dy=localPoint[1]-center[1],dz=localPoint[2]-center[2];
          var distance=Math.hypot(dx,dy,dz)||1,offset=Math.max(.12,modelRadius*.055);
          var anchoredPoint=[localPoint[0]+dx/distance*offset,localPoint[1]+dy/distance*offset,localPoint[2]+dz/distance*offset];
          var screenPoint=projectLocal(anchoredPoint);
          placeCanvasLabel(label,screenPoint.x,screenPoint.y,'#172b4d',14);
        });
      }
      // Titik tambahan digunakan untuk menandai puncak/rujukan yang tidak lagi
      // berada pada bagian bangun yang dipertahankan setelah pemotongan.
      (Array.isArray(g.labelTitikTambahan)?g.labelTitikTambahan:[]).forEach(function(pointLabel){
        if(!pointLabel||!Array.isArray(pointLabel.titik)||pointLabel.titik.length!==3)return;
        if(pointLabel.titik.some(function(value){return !Number.isFinite(Number(value));}))return;
        var labelPoint3D=stablePointLabelPoint(pointLabel.titik,Math.max(.12,modelRadius*.055));
        labelPoint3D[0]+=number(pointLabel.dx,0)/Math.max(scale,1);
        labelPoint3D[1]-=number(pointLabel.dy,-14)/Math.max(scale,1);
        var p=projectLocal(labelPoint3D);
        var label=String(pointLabel.label||'');if(!label)return;
        placeCanvasLabel(label,p.x,p.y,'#102a43',15);
      });
      // Smart Dimension Engine: ukuran dihitung langsung dari koordinat geometri,
      // lalu anotasi diproyeksikan ulang setiap kali bangun diputar.
      var smartMeasurements=Array.isArray(g.dimensiCerdas)?g.dimensiCerdas:[];
      smartMeasurements.forEach(function(measure){
        if(!measure||measure.tampil===false)return;
        var pointA=resolveSolidMeasurePoint(measure.a,g,geo);
        var pointB=resolveSolidMeasurePoint(measure.b,g,geo);
        var pointC=measure.jenis==='sudut'?resolveSolidMeasurePoint(measure.c,g,geo):null;
        if(!pointA||!pointB||(measure.jenis==='sudut'&&!pointC))return;
        var color=validSolidColor(measure.warna)?measure.warna:'#0f172a';
        var projectedA=projectLocal(pointA.point),projectedB=projectLocal(pointB.point);
        var label=String(measure.label||'').trim();
        ctx.save();ctx.lineJoin='round';ctx.lineCap='round';
        if(measure.jenis==='sudut'&&pointC){
          var projectedC=projectLocal(pointC.point);
          var va=pointA.point.map(function(value,index){return value-pointB.point[index];});
          var vc=pointC.point.map(function(value,index){return value-pointB.point[index];});
          var lengthA=Math.hypot(va[0],va[1],va[2]),lengthC=Math.hypot(vc[0],vc[1],vc[2]);
          var cosine=(va[0]*vc[0]+va[1]*vc[1]+va[2]*vc[2])/(lengthA*lengthC);
          var angle=Math.acos(Math.max(-1,Math.min(1,cosine)))*180/Math.PI;
          var angleA=Math.atan2(projectedA.y-projectedB.y,projectedA.x-projectedB.x);
          var angleC=Math.atan2(projectedC.y-projectedB.y,projectedC.x-projectedB.x);
          var delta=angleC-angleA;
          while(delta>Math.PI)delta-=Math.PI*2;
          while(delta<-Math.PI)delta+=Math.PI*2;
          ctx.strokeStyle=color;ctx.lineWidth=2;
          ctx.beginPath();ctx.moveTo(projectedB.x,projectedB.y);ctx.lineTo(projectedA.x,projectedA.y);ctx.moveTo(projectedB.x,projectedB.y);ctx.lineTo(projectedC.x,projectedC.y);ctx.stroke();
          ctx.beginPath();ctx.arc(projectedB.x,projectedB.y,18,angleA,angleA+delta,delta<0);ctx.stroke();
          var unitA=va.map(function(value){return value/(lengthA||1);});
          var unitC=vc.map(function(value){return value/(lengthC||1);});
          var bisector=[unitA[0]+unitC[0],unitA[1]+unitC[1],unitA[2]+unitC[2]];
          var bisectorLength=Math.hypot(bisector[0],bisector[1],bisector[2]);
          if(bisectorLength<1e-8)bisector=stableSegmentLabelOffset(pointA.point,pointC.point,1);
          else bisector=bisector.map(function(value){return value/bisectorLength;});
          var labelDistance=Math.max(.18,modelRadius*.13);
          var angleLabelPoint=[pointB.point[0]+bisector[0]*labelDistance,pointB.point[1]+bisector[1]*labelDistance,pointB.point[2]+bisector[2]*labelDistance];
          var angleLabelScreen=projectLocal(angleLabelPoint);
          var angleName=label||('∠'+pointA.name+pointB.name+pointC.name);
          var angleText=angleName+' = '+formatSolidMeasure(angle)+'°';
          placeCanvasLabel(angleText,angleLabelScreen.x,angleLabelScreen.y,color,12);
        }else{
          var offset=stableSegmentLabelOffset(pointA.point,pointB.point,Math.max(.12,modelRadius*.07));
          var dimensionA3D=[pointA.point[0]+offset[0],pointA.point[1]+offset[1],pointA.point[2]+offset[2]];
          var dimensionB3D=[pointB.point[0]+offset[0],pointB.point[1]+offset[1],pointB.point[2]+offset[2]];
          var dimensionA=projectLocal(dimensionA3D),dimensionB=projectLocal(dimensionB3D);
          ctx.strokeStyle=color;ctx.lineWidth=1.35;
          ctx.setLineDash([3,3]);
          ctx.beginPath();ctx.moveTo(projectedA.x,projectedA.y);ctx.lineTo(dimensionA.x,dimensionA.y);ctx.moveTo(projectedB.x,projectedB.y);ctx.lineTo(dimensionB.x,dimensionB.y);ctx.stroke();
          ctx.setLineDash([]);
          ctx.beginPath();ctx.moveTo(dimensionA.x,dimensionA.y);ctx.lineTo(dimensionB.x,dimensionB.y);ctx.stroke();
          function dimensionArrow(tip,other){
            var arrowAngle=Math.atan2(other.y-tip.y,other.x-tip.x),size=7,spread=.48;
            ctx.beginPath();ctx.moveTo(tip.x,tip.y);
            ctx.lineTo(tip.x+size*Math.cos(arrowAngle+spread),tip.y+size*Math.sin(arrowAngle+spread));
            ctx.moveTo(tip.x,tip.y);
            ctx.lineTo(tip.x+size*Math.cos(arrowAngle-spread),tip.y+size*Math.sin(arrowAngle-spread));
            ctx.stroke();
          }
          dimensionArrow(dimensionA,dimensionB);
          dimensionArrow(dimensionB,dimensionA);
          var actualDistance=Math.hypot(
            pointA.point[0]-pointB.point[0],
            pointA.point[1]-pointB.point[1],
            pointA.point[2]-pointB.point[2]
          );
          var measureName=label||(pointA.name+pointB.name);
          var measureText=measureName+' = '+formatSolidMeasure(actualDistance)+(String(measure.satuan||'cm')?' '+String(measure.satuan||'cm'):'');
          var textPoint3D=[
            (dimensionA3D[0]+dimensionB3D[0])/2+offset[0]*.45,
            (dimensionA3D[1]+dimensionB3D[1])/2+offset[1]*.45,
            (dimensionA3D[2]+dimensionB3D[2])/2+offset[2]*.45
          ];
          var textPoint=projectLocal(textPoint3D);
          placeCanvasLabel(measureText,textPoint.x,textPoint.y,color,12);
        }
        ctx.restore();
      });
      // Titik bantu merupakan koordinat bebas yang dapat dipakai sebagai kaki
      // tinggi, pusat bidang, proyeksi, atau titik acuan pengukuran lainnya.
      (Array.isArray(g.titikBantu3D)?g.titikBantu3D:[]).forEach(function(helper){
        var point=[Number(helper.x),Number(helper.y),Number(helper.z)];
        if(!point.every(Number.isFinite))return;
        var p=projectLocal(point),name=String(helper.nama||'P');
        var anchoredPoint=stablePointLabelPoint(point,Math.max(.12,modelRadius*.055));
        var labelPoint=projectLocal(anchoredPoint);
        ctx.save();ctx.fillStyle='#ffffff';ctx.strokeStyle='#0f172a';ctx.lineWidth=1.6;
        ctx.beginPath();ctx.arc(p.x,p.y,3.5,0,Math.PI*2);ctx.fill();ctx.stroke();
        placeCanvasLabel(name,labelPoint.x,labelPoint.y,'#0f172a',13);ctx.restore();
      });
      if(g.bentuk==='bola'){var sphereRadius=Math.max(8,(Number(g.jariJari)||0)*scale);ctx.strokeStyle='rgba(36,86,166,0.24)';ctx.lineWidth=.8;ctx.beginPath();ctx.ellipse(cx,baseY,sphereRadius,sphereRadius,0,0,Math.PI*2);ctx.stroke();}
    }
    viewSelect.addEventListener('change',function(){
      displayMode=viewSelect.value;canvas.setAttribute('data-view',displayMode);canvas.style.cursor='grab';
      netControls.hidden=displayMode!=='net';
      if(displayMode==='3d')help.textContent='Sentuh bangun ruang untuk memutar. Geser area kosong di sekelilingnya untuk menggeser tampilan.';
      else if(displayMode==='net')help.textContent='Jaring-jaring 3D: geser untuk rotasi bebas semua sumbu · Alt + geser untuk menggeser · Shift + geser bidang untuk memisahkan · scroll untuk zoom.';
      else help.textContent='Klik bidang/rusuk untuk memilihnya · geser untuk menggeser proyeksi · scroll untuk zoom.';
      if(editorPreview)help.textContent+=' Mode yang aktif saat disimpan akan menjadi tampilan awal siswa.';
      render();
    });
    function pointInPolygon(point,polygon){
      var inside=false;
      for(var i=0,j=polygon.length-1;i<polygon.length;j=i++){
        var xi=polygon[i].x,yi=polygon[i].y,xj=polygon[j].x,yj=polygon[j].y;
        var intersect=((yi>point.y)!==(yj>point.y))&&(point.x<(xj-xi)*(point.y-yi)/(yj-yi||1e-9)+xi);
        if(intersect)inside=!inside;
      }
      return inside;
    }
    function hitNetFaceInfo(x,y){
      for(var i=netViewState.screenPolygons.length-1;i>=0;i--){var poly=netViewState.screenPolygons[i];if(poly.faceIndex>=0&&pointInPolygon({x:x,y:y},poly.points))return{faceIndex:poly.faceIndex,sourceFaceIndex:poly.sourceFaceIndex};}
      return null;
    }
    function hitProjectionFace(x,y){
      for(var i=netViewState.projectionFaces.length-1;i>=0;i--){var item=netViewState.projectionFaces[i];if(pointInPolygon({x:x,y:y},item.points))return item;}
      return null;
    }
    function distanceToScreenSegment(point,a,b){
      var dx=b.x-a.x,dy=b.y-a.y,l2=dx*dx+dy*dy,t=l2?Math.max(0,Math.min(1,((point.x-a.x)*dx+(point.y-a.y)*dy)/l2)):0;
      return Math.hypot(point.x-(a.x+t*dx),point.y-(a.y+t*dy));
    }
    function hitScreenEdge(x,y,edges){
      var best=null,bestDistance=8,point={x:x,y:y};
      (edges||[]).forEach(function(edge){var d=distanceToScreenSegment(point,edge.a,edge.b);if(d<bestDistance){bestDistance=d;best=edge;}});
      return best;
    }
    canvas.__ngSolidHitTest=function(clientX,clientY,pointerType){
      if(displayMode!=='3d')return true;
      var rect=canvas.getBoundingClientRect();
      if(!rect.width||!rect.height)return false;
      var point={x:clientX-rect.left,y:clientY-rect.top};
      for(var i=solidHitPolygons.length-1;i>=0;i--){if(pointInPolygon(point,solidHitPolygons[i]))return true;}
      var tolerance=pointerType==='touch'?14:9;
      for(var j=0;j<solidHitSegments.length;j++){
        if(distanceToScreenSegment(point,solidHitSegments[j].a,solidHitSegments[j].b)<=tolerance)return true;
      }
      return false;
    };
    function selectEditorComponent(kind,index){
      if(!editorPreview||!editorRoot||!Number.isInteger(index)||index<0)return;
      var selector=editorRoot.querySelector(kind==='face'?'[data-ng-solid-face-select]':'[data-ng-solid-edge-select]');
      if(!selector||Number(selector.value)===index)return;
      selector.value=String(index);selector.dispatchEvent(new Event('change',{bubbles:true}));
    }
    canvas.addEventListener('pointerdown',function(e){
      if(e.pointerType==='mouse'&&e.button!==0)return;
      if(displayMode==='3d'){
        solidPointers[e.pointerId]={x:e.clientX,y:e.clientY};
        var solidIds=Object.keys(solidPointers);
        if(solidIds.length>=2){var first=solidPointers[solidIds[0]],second=solidPointers[solidIds[1]];solidPinch={distance:Math.max(1,Math.hypot(first.x-second.x,first.y-second.y)),zoom:netViewState.zoom};dragging=null;try{canvas.setPointerCapture(e.pointerId);}catch(ignore){}e.preventDefault();return;}
        if(canvas.__ngSolidHitTest&&!canvas.__ngSolidHitTest(e.clientX,e.clientY,e.pointerType)){delete solidPointers[e.pointerId];return;}
        dragging={id:e.pointerId,last:pointerToTrackball(e.clientX,e.clientY)};
        if(e.pointerType==='mouse')canvas.style.cursor='grabbing';
      }else{
        var rect=canvas.getBoundingClientRect(),x=e.clientX-rect.left,y=e.clientY-rect.top;
        var faceHit=editorPreview?(displayMode==='net'?(function(){for(var i=netViewState.screenPolygons.length-1;i>=0;i--){var p=netViewState.screenPolygons[i];if(p.faceIndex>=0&&pointInPolygon({x:x,y:y},p.points))return{faceIndex:p.faceIndex,sourceFaceIndex:p.sourceFaceIndex};}return null;})():hitProjectionFace(x,y)):null;
        var localFace=faceHit?faceHit.faceIndex:-1,sourceFace=faceHit?faceHit.sourceFaceIndex:-1;
        var edgeHit=editorPreview?hitScreenEdge(x,y,displayMode==='net'?netViewState.screenEdges:netViewState.projectionEdges):null;
        if(editorPreview){netViewState.selectedFace=displayMode==='net'?localFace:-1;netViewState.selectedSourceFace=sourceFace;
        netViewState.selectedSourceEdge=edgeHit?edgeHit.sourceEdgeIndex:-1;}
        netDrag={id:e.pointerId,mode:displayMode==='net'?(editorPreview&&e.shiftKey&&localFace>=0?'face':(editorPreview&&e.altKey?'pan':'rotate')):'pan',
          faceIndex:localFace,sourceFaceIndex:sourceFace,sourceEdgeIndex:edgeHit?edgeHit.sourceEdgeIndex:-1,
          last:e.pointerType==='mouse'&&displayMode==='net'&&!e.altKey?pointerToTrackball(e.clientX,e.clientY):null,
          lastX:e.clientX,lastY:e.clientY,startX:e.clientX,startY:e.clientY,moved:false};
      }
      try{canvas.setPointerCapture(e.pointerId);}catch(err){}
      if(editorPreview)render();e.preventDefault();
    });
    canvas.addEventListener('pointermove',function(e){
      if(displayMode==='3d'){
        if(Object.prototype.hasOwnProperty.call(solidPointers,e.pointerId))solidPointers[e.pointerId]={x:e.clientX,y:e.clientY};
        var activeSolidIds=Object.keys(solidPointers);
        if(solidPinch&&activeSolidIds.length>=2){var first=solidPointers[activeSolidIds[0]],second=solidPointers[activeSolidIds[1]],distance=Math.max(1,Math.hypot(first.x-second.x,first.y-second.y));netViewState.zoom=Math.max(.35,Math.min(4,solidPinch.zoom*distance/solidPinch.distance));render();e.preventDefault();return;}
        if(!dragging||dragging.id!==e.pointerId){
          if(e.pointerType==='mouse')canvas.style.cursor=canvas.__ngSolidHitTest&&canvas.__ngSolidHitTest(e.clientX,e.clientY,'mouse')?'grab':'move';
          return;
        }
        if(e.pointerType==='mouse')canvas.style.cursor='grabbing';
        var next=pointerToTrackball(e.clientX,e.clientY);applyTrackballDelta(dragging.last,next);dragging.last=next;
      }else{
        if(!netDrag||netDrag.id!==e.pointerId)return;
        var dx=e.clientX-netDrag.lastX,dy=e.clientY-netDrag.lastY;
        if(Math.hypot(e.clientX-netDrag.startX,e.clientY-netDrag.startY)>3)netDrag.moved=true;
        if(editorPreview&&netDrag.mode==='face'&&netDrag.faceIndex>=0){
          var offset=netViewState.faceOffsets[netDrag.faceIndex]||[0,0];
          netViewState.faceOffsets[netDrag.faceIndex]=[offset[0]+dx,offset[1]+dy];
        }else if(netDrag.mode==='rotate'){
          var nextTrackball=pointerToTrackball(e.clientX,e.clientY);
          if(netDrag.last)applyTrackballDelta(netDrag.last,nextTrackball);
          netDrag.last=nextTrackball;
        }else{netViewState.panX+=dx;netViewState.panY+=dy;}
        netDrag.lastX=e.clientX;netDrag.lastY=e.clientY;
      }
      render();e.preventDefault();
    });
    function stop(e){
      if(e&&e.pointerId!=null&&displayMode==='3d'){
        delete solidPointers[e.pointerId];
        var remaining=Object.keys(solidPointers);
        if(remaining.length<2)solidPinch=null;
        if(remaining.length===1)dragging=null;
      }
      if(dragging&&(!e||e.pointerId==null||e.pointerId===dragging.id)){
        dragging=null;
        if(e&&e.pointerType==='mouse')canvas.style.cursor=canvas.__ngSolidHitTest&&canvas.__ngSolidHitTest(e.clientX,e.clientY,'mouse')?'grab':'move';
      }
      if(netDrag&&(!e||e.pointerId==null||e.pointerId===netDrag.id)){
        var completed=netDrag;netDrag=null;
        if(!completed.moved){
          if(editorPreview&&completed.sourceEdgeIndex>=0)selectEditorComponent('edge',completed.sourceEdgeIndex);
          else if(editorPreview&&completed.sourceFaceIndex>=0)selectEditorComponent('face',completed.sourceFaceIndex);
          else if(controlsEnabled)persistEditorViewState();
        }else if(controlsEnabled)persistEditorViewState();
      }
    }
    canvas.addEventListener('pointerup',stop);canvas.addEventListener('pointercancel',stop);canvas.addEventListener('lostpointercapture',stop);
    function resetRotation(){rotation=initialRotation.slice();render();}
    canvas.addEventListener('wheel',function(e){
      e.preventDefault();
      netViewState.zoom=Math.max(.35,Math.min(4,netViewState.zoom*Math.exp(-e.deltaY*.0012)));
      render();
    },{passive:false});
    canvas.addEventListener('dblclick',function(){if(editorPreview&&displayMode==='3d')resetRotation();});
    canvas.addEventListener('keydown',function(e){
      if(!controlsEnabled||displayMode!=='3d')return;
      var step=.12,changed=true;
      if(e.key==='ArrowLeft')rotateByAxis([0,1,0],step);
      else if(e.key==='ArrowRight')rotateByAxis([0,1,0],-step);
      else if(e.key==='ArrowUp')rotateByAxis([1,0,0],step);
      else if(e.key==='ArrowDown')rotateByAxis([1,0,0],-step);
      else if(e.key==='q'||e.key==='Q')rotateByAxis([0,0,1],step);
      else if(e.key==='e'||e.key==='E')rotateByAxis([0,0,1],-step);
      else changed=false;
      if(!changed)return;
      e.preventDefault();render();
    });
    zoomOut.addEventListener('click',function(){netViewState.zoom=Math.max(.35,netViewState.zoom/1.25);render();});
    zoomIn.addEventListener('click',function(){netViewState.zoom=Math.min(4,netViewState.zoom*1.25);render();});
    resetButton.addEventListener('click',function(){if(displayMode==='3d')resetRotation();else resetNetView();});
    if(typeof ResizeObserver!=='undefined'){var ro=new ResizeObserver(render);ro.__ngSolidTarget=wrap;solidObservers.add(ro);ro.observe(wrap);}
    render();

    // Slider laboratorium memperbarui model pada kanvas yang sama. DOM, observer,
    // rotasi, zoom, proyeksi, dan posisi jaring-jaring tidak perlu dibuat ulang.
    function updateSolidGraph(nextGraph){
      if(!nextGraph||nextGraph.jenis!=='bangun_ruang')return false;
      g=nextGraph;
      geo=solidGeometry(g);
      viewGeo=makeEditedSolidGeometry(geo,g);
      updateModelBounds();
      netViewState.selectedFace=-1;
      netViewState.selectedSourceFace=-1;
      netViewState.selectedSourceEdge=-1;
      netViewState.screenPolygons=[];
      netViewState.screenEdges=[];
      netViewState.projectionFaces=[];
      netViewState.projectionEdges=[];
      solidHitPolygons=[];
      solidHitSegments=[];
      caption.textContent=solidCaption(g);
      canvas.setAttribute('aria-label',(g.judul||'Visualisasi')+' · '+solidCaption(g));
      render();
      return true;
    }
    return updateSolidGraph;
  }

  function drawPlanarGeometry(box,g,staticMode){
    staticMode=!!staticMode;
    var c=document.createElement('canvas'),x=c.getContext('2d');c.width=1000;c.height=680;c.tabIndex=0;c.style.cssText='display:block;width:100%;height:auto;max-height:none;background:transparent;border:0;border-radius:0;box-shadow:none;touch-action:pan-y;cursor:default';c.setAttribute('role','img');c.setAttribute('aria-label',(g.judul||'Bangun datar')+' '+g.bentuk);box.appendChild(c);if(!x)return;
    var view={zoom:1},level=null,minus=null,plus=null,reset=null;
    if(!staticMode){
      box.style.position='relative';
      var toolbar=document.createElement('div');toolbar.className='ng-planar-toolbar';toolbar.setAttribute('role','group');toolbar.setAttribute('aria-label','Kontrol zoom bidang geometri');
      var group=document.createElement('div');group.className='ng-planar-zoom-group';
      function control(label,aria,extraClass){var button=document.createElement('button');button.type='button';button.className='ng-planar-zoom-button'+(extraClass?' '+extraClass:'');button.textContent=label;button.setAttribute('aria-label',aria);button.title=aria;return button;}
      minus=control('−','Perkecil bidang geometri');level=document.createElement('span');level.className='ng-planar-zoom-level';level.setAttribute('aria-live','polite');level.setAttribute('aria-atomic','true');
      plus=control('+','Perbesar bidang geometri');reset=control('Reset','Kembalikan ukuran awal','ng-planar-zoom-reset');
      group.appendChild(minus);group.appendChild(level);group.appendChild(plus);group.appendChild(reset);toolbar.appendChild(group);box.insertBefore(toolbar,c);
    }
    function updatePlanar(nextGraph){
      if(nextGraph)g=nextGraph;
      x.clearRect(0,0,c.width,c.height);
      var cx=c.width/2,cy=c.height/2,S=34,b=g.bentuk,p=[],e=[],d=[],m=[];
      x.save();x.translate(cx,cy);x.scale(view.zoom,view.zoom);x.translate(-cx,-cy);
      if(!staticMode){
        var rawGridUnit=40/(S*view.zoom),gridPower=Math.pow(10,Math.floor(Math.log10(rawGridUnit))),gridRatio=rawGridUnit/gridPower;
        var gridUnit=(gridRatio<=1?1:gridRatio<=2?2:gridRatio<=5?5:10)*gridPower,gridStep=S*gridUnit;
        // Grid bantu hanya untuk editor. Ilustrasi soal ditampilkan tanpa bidang kotak.
        var canvasCssScale=Math.max(.2,(c.clientWidth||c.getBoundingClientRect().width||c.width)/c.width);
        var mobileCanvasLabels=!!(window.matchMedia&&window.matchMedia('(max-width:560px)').matches);
        var coordinateFont=mobileCanvasLabels?12/canvasCssScale:13;
        var coordinateOffset=mobileCanvasLabels?1/canvasCssScale:1;
        x.save();x.lineWidth=1/view.zoom;x.strokeStyle='#e8edf4';
        for(var gx=cx%gridStep;gx<c.width;gx+=gridStep){x.beginPath();x.moveTo(gx,0);x.lineTo(gx,c.height);x.stroke();}
        for(var gy=cy%gridStep;gy<c.height;gy+=gridStep){x.beginPath();x.moveTo(0,gy);x.lineTo(c.width,gy);x.stroke();}
        x.strokeStyle='#8b929c';x.lineWidth=1.5/view.zoom;x.beginPath();x.moveTo(0,cy);x.lineTo(c.width,cy);x.moveTo(cx,0);x.lineTo(cx,c.height);x.stroke();
        x.fillStyle='#667085';x.font=(coordinateFont/view.zoom)+'px Arial';x.textAlign='center';x.textBaseline='top';
        for(var tx=-Math.floor(cx/gridStep);tx<=Math.floor(cx/gridStep);tx++){if(tx){var txp=cx+tx*gridStep;x.fillText((tx*gridUnit).toLocaleString('id-ID',{maximumFractionDigits:4}),txp+2*coordinateOffset/view.zoom,cy+5*coordinateOffset/view.zoom);}}
        x.textAlign='right';x.textBaseline='middle';
        for(var ty=-Math.floor(cy/gridStep);ty<=Math.floor(cy/gridStep);ty++){if(ty){var typ=cy-ty*gridStep;x.fillText((ty*gridUnit).toLocaleString('id-ID',{maximumFractionDigits:4}),cx-7*coordinateOffset/view.zoom,typ);}}
        x.restore();
      }
    function poly(v){p=v;for(var i=0;i<v.length;i++)e.push([i,(i+1)%v.length]);}function cm(v){return Number(v).toLocaleString('id-ID')+' cm';}
    if(b==='persegi'){var a=Number(g.sisi)*S/2;poly([[-a,-a],[a,-a],[a,a],[-a,a]]);d=[[0,cm(g.sisi)],[1,cm(g.sisi)],[2,cm(g.sisi)],[3,cm(g.sisi)]];m=[0,1,2,3];}
    else if(b==='persegi_panjang'){var w=Number(g.panjang)*S/2,h=Number(g.lebar)*S/2;poly([[-w,-h],[w,-h],[w,h],[-w,h]]);d=[[0,cm(g.panjang)],[1,cm(g.lebar)],[2,cm(g.panjang)],[3,cm(g.lebar)]];m=[0,2];}
    else if(b.indexOf('segitiga_')===0){var base=Number(b==='segitiga_sama_sisi'?g.sisi:g.alas)*S,ht=(b==='segitiga_sama_sisi'?Math.sqrt(3)*base/2:Number(g.tinggi)*S);poly([[-base/2,-ht/2],[base/2,-ht/2],[-base/2,ht/2]]);d=[[0,cm(b==='segitiga_sama_sisi'?g.sisi:g.alas)]];e[2]=[2,0];}
    else if(b==='jajar_genjang'||b==='trapesium'){var base=Number(g.alas)*S,ht=Number(g.tinggi)*S,top=b==='trapesium'?base*.58:base,off=base*.18;poly([[-base/2,-ht/2],[base/2,-ht/2],[top/2+off,ht/2],[-top/2+off,ht/2]]);d=[[0,cm(g.alas)],[2,cm(g.sisi||g.alas)]];m=[0,2];e[3]=[3,0];}
    else if(b==='belah_ketupat'||b==='layang_layang'){var diag=Number(g.diagonal)*S/2,side=Number(g.sisi)*S/2;poly([[0,-diag],[side,0],[0,diag],[-side,0]]);d=[[0,cm(g.sisi)],[1,cm(g.sisi)]];if(b==='belah_ketupat')m=[0,1,2,3];}
    else {var r=Number(g.jariJari)*S;if(b==='lingkaran'||b==='setengah_lingkaran'){
      var circleFit=Math.min(2.5,(c.width-200)/(2*r),(c.height-180)/(2*r));r*=Math.max(.1,circleFit);
      x.beginPath();if(b==='lingkaran'){x.arc(cx,cy,r,0,Math.PI*2);x.fillStyle='rgba(37,99,235,.08)';x.fill();x.strokeStyle='#2456a6';x.lineWidth=3/view.zoom;x.stroke();}else{x.arc(cx,cy,r,Math.PI,0);x.lineTo(cx-r,cy);x.closePath();x.fillStyle='rgba(37,99,235,.08)';x.fill();x.strokeStyle='#2456a6';x.lineWidth=3/view.zoom;x.stroke();}x.setLineDash([8/view.zoom,7/view.zoom]);x.beginPath();x.moveTo(cx-r,cy);x.lineTo(cx+r,cy);x.stroke();x.setLineDash([]);if(g.labelUkuran!==false){x.fillStyle='#172b4d';x.font='bold '+(22/view.zoom)+'px Arial';x.fillText('r = '+cm(g.jariJari),cx+12/view.zoom,cy-14/view.zoom);}x.restore();updatePlanarZoomControls();return;}poly([[-r,0],[r,0],[0,-r]]);d=[[0,'r = '+cm(g.jariJari)]];}
    // Pusatkan bangun pada centroid poligonnya, bukan hanya pada koordinat
    // awal canvas; ini juga menyeimbangkan segitiga siku-siku dan trapesium.
    var twiceArea=0,centroidX=0,centroidY=0,minX=Infinity,maxX=-Infinity,minY=Infinity,maxY=-Infinity;
    for(var pi=0;pi<p.length;pi++){
      var current=p[pi],next=p[(pi+1)%p.length],cross=current[0]*next[1]-next[0]*current[1];
      twiceArea+=cross;centroidX+=(current[0]+next[0])*cross;centroidY+=(current[1]+next[1])*cross;
      minX=Math.min(minX,current[0]);maxX=Math.max(maxX,current[0]);minY=Math.min(minY,current[1]);maxY=Math.max(maxY,current[1]);
    }
    if(Math.abs(twiceArea)>1e-8){centroidX/=3*twiceArea;centroidY/=3*twiceArea;}
    else{centroidX=(minX+maxX)/2;centroidY=(minY+maxY)/2;}
    var spanX=Math.max(1,maxX-minX),spanY=Math.max(1,maxY-minY);
    var fitScale=Math.max(.1,Math.min(2.5,(c.width-200)/spanX,(c.height-180)/spanY));
    var q=p.map(function(v){return{x:cx+(v[0]-centroidX)*fitScale,y:cy-(v[1]-centroidY)*fitScale};});x.fillStyle='rgba(37,99,235,.08)';x.beginPath();x.moveTo(q[0].x,q[0].y);q.slice(1).forEach(function(v){x.lineTo(v.x,v.y);});x.closePath();x.fill();x.strokeStyle='#2456a6';x.lineWidth=3/view.zoom;e.forEach(function(v){x.beginPath();x.moveTo(q[v[0]].x,q[v[0]].y);x.lineTo(q[v[1]].x,q[v[1]].y);x.stroke();});
    x.setLineDash([9/view.zoom,7/view.zoom]);x.strokeStyle='#64748b';x.lineWidth=2/view.zoom;if(p.length===4){x.beginPath();x.moveTo(q[0].x,q[0].y);x.lineTo(q[2].x,q[2].y);x.stroke();}x.setLineDash([]);
    if(g.labelTitik2D!==false){
      var planarNames=Array.isArray(g.namaTitik2D)?g.namaTitik2D:[];
      q.forEach(function(point,index){
        var name=String(planarNames[index]||String.fromCharCode(65+index));
        if(!name.trim())return;
        var vx=point.x-cx,vy=point.y-cy,dist=Math.hypot(vx,vy)||1;
        x.font='bold '+(21/view.zoom)+'px Arial';x.fillStyle='#102a43';x.textAlign='center';x.textBaseline='middle';
        x.fillText(name,point.x+(vx/dist)*20/view.zoom,point.y+(vy/dist)*20/view.zoom);
      });
    }
    if(g.labelUkuran!==false)d.forEach(function(v){var z=e[v[0]],u=q[z[0]],t=q[z[1]],dx=t.x-u.x,dy=t.y-u.y,n=Math.hypot(dx,dy)||1;x.font='bold '+(21/view.zoom)+'px Arial';x.fillStyle='#172b4d';x.textAlign='center';x.fillText(v[1],(u.x+t.x)/2-dy/n*22/view.zoom,(u.y+t.y)/2+dx/n*22/view.zoom);});
    if(g.tandaKongruen!==false)m.forEach(function(i){var z=e[i],u=q[z[0]],t=q[z[1]],dx=t.x-u.x,dy=t.y-u.y,n=Math.hypot(dx,dy)||1,mx=(u.x+t.x)/2,my=(u.y+t.y)/2;x.beginPath();x.moveTo(mx-dy/n*8/view.zoom,my+dx/n*8/view.zoom);x.lineTo(mx+dy/n*8/view.zoom,my-dx/n*8/view.zoom);x.strokeStyle='#0f766e';x.lineWidth=2.5/view.zoom;x.stroke();});
    x.fillStyle='#64748b';x.font=(18/view.zoom)+'px Arial';x.textAlign='center';x.fillText('Ukuran dalam sentimeter (cm)',cx,c.height-25);
      x.restore();updatePlanarZoomControls();
    }
    function updatePlanarZoomControls(){if(!level)return;level.textContent=Math.round(view.zoom*100).toLocaleString('id-ID')+'%';minus.disabled=view.zoom<=.351;plus.disabled=view.zoom>=4.999;reset.disabled=Math.abs(view.zoom-1)<.001;}
    function setPlanarZoom(factor){var next=Math.max(.35,Math.min(5,view.zoom*factor));if(Math.abs(next-view.zoom)<1e-4)return;view.zoom=next;updatePlanar();}
    if(!staticMode){
      minus.addEventListener('click',function(){setPlanarZoom(1/1.25);});plus.addEventListener('click',function(){setPlanarZoom(1.25);});reset.addEventListener('click',function(){view.zoom=1;updatePlanar();});
      c.addEventListener('wheel',function(event){event.preventDefault();var delta=event.deltaY;if(event.deltaMode===1)delta*=16;else if(event.deltaMode===2)delta*=c.clientHeight||300;setPlanarZoom(Math.exp(-delta*.0015));},{passive:false});
      c.addEventListener('keydown',function(event){if(event.key==='+'||event.key==='='){event.preventDefault();setPlanarZoom(1.25);}else if(event.key==='-'){event.preventDefault();setPlanarZoom(1/1.25);}else if(event.key==='0'){event.preventDefault();view.zoom=1;updatePlanar();}});
    }
    updatePlanar();
    if(staticMode){
      var image=document.createElement('img');
      image.className='ng-planar-static';
      image.src=c.toDataURL('image/png');
      image.alt=(g.judul||'Bangun datar')+' '+String(g.bentuk||'');
      image.width=c.width;image.height=c.height;image.decoding='sync';
      c.replaceWith(image);
      box.style.height='auto';box.style.minHeight='0';box.style.overflow='visible';
      return function(){return false;};
    }
    return updatePlanar;
  }

  /* Kanvas geometri 2D bebas: model scene tersimpan terpisah dari SVG renderer. */
  function geometrySceneSvg(g, interactive, studentMode, showGrid) {
    var objects=Array.isArray(g.objects)?g.objects:[];
    var student=!!studentMode;
    var parts=['<svg class="ng-geometry-scene" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1000 620" role="img" aria-label="'+esc(g.judul||'Kanvas geometri')+(student?'. Pilih objek lalu geser untuk mengubah posisinya.':'')+'" preserveAspectRatio="xMidYMid meet">'];
    parts.push('<defs><pattern id="ng-geo-grid" width="25" height="25" patternUnits="userSpaceOnUse"><path d="M 25 0 L 0 0 0 25" fill="none" stroke="#e8edf4" stroke-width="1"/></pattern><marker id="ng-geo-arrow" markerWidth="9" markerHeight="9" refX="7" refY="4" orient="auto"><path d="M0,0 L8,4 L0,8" fill="none" stroke="#2456a6" stroke-width="1.4"/></marker></defs>');
    if(interactive||showGrid)parts.push('<rect width="1000" height="620" fill="url(#ng-geo-grid)" pointer-events="none"/>');
    objects.forEach(function(o,i){
      var x=number(o.x,100),y=number(o.y,100),isLinearObject=(o.type==='segment'||o.type==='line'||o.type==='ray'),w=isLinearObject?number(o.w,0):Math.max(24,number(o.w,120)),h=isLinearObject?number(o.h,0):Math.max(24,number(o.h,90));
      var stroke=esc(o.stroke||'#2456a6'),fill=esc(o.fill||'none'),sw=Math.max(1,number(o.strokeWidth,3)),label=esc(o.label||''),size=Math.max(10,number(o.size,20));
      var selected=interactive&&!student&&String(g.selectedId||'')===String(o.id);
      parts.push('<g data-geo-index="'+i+'" transform="translate('+x+' '+y+')"'+(interactive?' tabindex="0" role="button" aria-label="'+(student?'Geser objek ':'Pilih objek ')+(label||o.type)+'"':'')+'>');
      if(selected)parts.push('<rect class="ng-geo-selection" x="-13" y="-13" width="'+(o.type==='point'?44:w+26)+'" height="'+(o.type==='point'?44:h+26)+'" rx="3"/>');
      if(o.type==='point'){parts.push('<circle r="7" fill="'+fill+'" stroke="'+stroke+'" stroke-width="'+sw+'"/>');if(label)parts.push('<text x="12" y="-13" font-size="'+size+'" font-weight="700" fill="#172b4d">'+label+'</text>');}
      else if(o.type==='segment'||o.type==='line'||o.type==='ray'){
        var x1=0,y1=0,x2=w,y2=h;if(o.type==='line'){x1=-w*.35;y1=-h*.35;x2=w*1.35;y2=h*1.35;}
        parts.push('<line x1="'+x1+'" y1="'+y1+'" x2="'+x2+'" y2="'+y2+'" stroke="'+stroke+'" stroke-width="'+sw+'" stroke-linecap="round"'+(o.type==='ray'?' marker-end="url(#ng-geo-arrow)"':'')+(o.type==='line'?' marker-start="url(#ng-geo-arrow)" marker-end="url(#ng-geo-arrow)"':'')+'/>');
        if(label)parts.push('<text x="'+(w/2)+'" y="'+(h/2-12)+'" font-size="'+size+'" font-weight="700" text-anchor="middle" fill="#172b4d">'+label+'</text>');
      }else if(o.type==='circle'){parts.push('<circle cx="'+w/2+'" cy="'+h/2+'" r="'+Math.min(w,h)/2+'" fill="'+fill+'" stroke="'+stroke+'" stroke-width="'+sw+'"/>');if(label)parts.push('<text x="'+w/2+'" y="'+(h/2+size/3)+'" font-size="'+size+'" text-anchor="middle" fill="#172b4d">'+label+'</text>');}
      else if(o.type==='rectangle'){parts.push('<rect width="'+w+'" height="'+h+'" fill="'+fill+'" stroke="'+stroke+'" stroke-width="'+sw+'"/>');if(label)parts.push('<text x="'+w/2+'" y="'+(h/2+size/3)+'" font-size="'+size+'" text-anchor="middle" fill="#172b4d">'+label+'</text>');}
      else if(o.type==='triangle'){parts.push('<polygon points="0,'+h+' '+w+','+h+' '+w/2+',0" fill="'+fill+'" stroke="'+stroke+'" stroke-width="'+sw+'" stroke-linejoin="round"/>');if(label)parts.push('<text x="'+w/2+'" y="'+h*.68+'" font-size="'+size+'" text-anchor="middle" fill="#172b4d">'+label+'</text>');}
      else if(o.type==='text')parts.push('<text y="'+size+'" font-size="'+size+'" fill="'+stroke+'" font-weight="600">'+label+'</text>');
      if(selected&&['point','text'].indexOf(o.type)<0)parts.push('<rect data-geo-handle="resize" x="'+w+'" y="'+h+'" width="14" height="14" rx="2" class="ng-geo-resize-handle"/>');
      parts.push('</g>');
    });
    parts.push('</svg>');return parts.join('');
  }
  function drawGeometryScene(box,g,interactive,studentMode,showGrid) {
    var student=!!studentMode;
    box.classList.add('ng-geometry-box');
    box.innerHTML=geometrySceneSvg(g,interactive,student,showGrid);
    if(!interactive)return;
    var svg=box.querySelector('svg'),drag=null;
    if(!svg)return;
    if(student){
      // Siswa dapat menggeser titik, garis, dan bangun sebagai eksplorasi lokal.
      // Perubahan hanya hidup pada salinan konfigurasi visual di sesi ini.
      svg.dataset.ngStudentInteractive='1';
      svg.style.touchAction='none';
      function pointFromEvent(e){
        var p=svg.createSVGPoint();p.x=e.clientX;p.y=e.clientY;
        var m=svg.getScreenCTM();
        return m?p.matrixTransform(m.inverse()):{x:0,y:0};
      }
      function selesai(e){
        if(!drag|| (e&&e.pointerId!=null&&e.pointerId!==drag.id))return;
        drag=null;
        if(e){e.preventDefault();e.stopPropagation();}
      }
      svg.addEventListener('pointerdown',function(e){
        if(e.pointerType==='mouse'&&e.button!==0)return;
        var group=e.target.closest('[data-geo-index]');
        if(!group)return;
        var obj=objects[Number(group.getAttribute('data-geo-index'))];
        if(!obj)return;
        var p=pointFromEvent(e);
        drag={id:e.pointerId,obj:obj,group:group,sx:p.x,sy:p.y,x:number(obj.x,100),y:number(obj.y,100)};
        try{svg.setPointerCapture(e.pointerId);}catch(ignore){}
        e.preventDefault();
        e.stopPropagation();
      });
      svg.addEventListener('pointermove',function(e){
        if(!drag||drag.id!==e.pointerId)return;
        var p=pointFromEvent(e),dx=p.x-drag.sx,dy=p.y-drag.sy;
        drag.obj.x=Math.max(-100,Math.min(1000,drag.x+dx));
        drag.obj.y=Math.max(-100,Math.min(620,drag.y+dy));
        drag.group.setAttribute('transform','translate('+drag.obj.x+' '+drag.obj.y+')');
        e.preventDefault();
        e.stopPropagation();
      });
      svg.addEventListener('pointerup',selesai);
      svg.addEventListener('pointercancel',selesai);
      svg.addEventListener('lostpointercapture',selesai);
      svg.addEventListener('keydown',function(e){
        var group=e.target.closest('[data-geo-index]');
        if(!group)return;
        var obj=objects[Number(group.getAttribute('data-geo-index'))];
        if(!obj)return;
        var step=e.shiftKey?10:1,dx=0,dy=0;
        if(e.key==='ArrowLeft')dx=-step;
        else if(e.key==='ArrowRight')dx=step;
        else if(e.key==='ArrowUp')dy=-step;
        else if(e.key==='ArrowDown')dy=step;
        else return;
        obj.x=Math.max(-100,Math.min(1000,number(obj.x,100)+dx));
        obj.y=Math.max(-100,Math.min(620,number(obj.y,100)+dy));
        group.setAttribute('transform','translate('+obj.x+' '+obj.y+')');
        e.preventDefault();
        e.stopPropagation();
      });
      return;
    }
    function pointFromEvent(e){var p=svg.createSVGPoint();p.x=e.clientX;p.y=e.clientY;var m=svg.getScreenCTM();return m?p.matrixTransform(m.inverse()):{x:0,y:0};}
    svg.addEventListener('pointerdown',function(e){
      var group=e.target.closest('[data-geo-index]');
      if(!group){if(e.target===svg||e.target.hasAttribute('fill')){draft.selectedId='';renderEditor();}return;}
      var obj=draft.objects[Number(group.getAttribute('data-geo-index'))];if(!obj)return;draft.selectedId=obj.id;
      var p=pointFromEvent(e);drag={obj:obj,group:group,resize:!!e.target.closest('[data-geo-handle]'),sx:p.x,sy:p.y,x:number(obj.x,0),y:number(obj.y,0),w:number(obj.w,120),h:number(obj.h,90)};
      try{svg.setPointerCapture(e.pointerId);}catch(ex){}e.preventDefault();
    });
    svg.addEventListener('pointermove',function(e){
      if(!drag)return;var p=pointFromEvent(e),dx=p.x-drag.sx,dy=p.y-drag.sy;
      if(drag.resize){drag.obj.w=Math.max(24,Math.min(900,drag.w+dx));drag.obj.h=Math.max(24,Math.min(540,drag.h+dy));}
      else{drag.obj.x=Math.max(-100,Math.min(1000,drag.x+dx));drag.obj.y=Math.max(-100,Math.min(620,drag.y+dy));}
      drag.group.setAttribute('transform','translate('+drag.obj.x+' '+drag.obj.y+')');
      var handle=drag.group.querySelector('[data-geo-handle]');
      if(handle&&drag.resize){handle.setAttribute('x',drag.obj.w);handle.setAttribute('y',drag.obj.h);}
      if(drag.resize){
        var shape=Array.prototype.filter.call(drag.group.children,function(el){return !el.hasAttribute('data-geo-handle')&&!el.classList.contains('ng-geo-selection');})[0];
        if(shape&&drag.obj.type==='circle'){shape.setAttribute('cx',drag.obj.w/2);shape.setAttribute('cy',drag.obj.h/2);shape.setAttribute('r',Math.min(drag.obj.w,drag.obj.h)/2);}
        else if(shape&&drag.obj.type==='rectangle'){shape.setAttribute('width',drag.obj.w);shape.setAttribute('height',drag.obj.h);}
        else if(shape&&drag.obj.type==='triangle'){shape.setAttribute('points','0,'+drag.obj.h+' '+drag.obj.w+','+drag.obj.h+' '+(drag.obj.w/2)+',0');}
        else if(shape&&(drag.obj.type==='segment'||drag.obj.type==='line'||drag.obj.type==='ray')){shape.setAttribute('x2',drag.obj.type==='line'?drag.obj.w*1.35:drag.obj.w);shape.setAttribute('y2',drag.obj.type==='line'?drag.obj.h*1.35:drag.obj.h);}
        var frame=drag.group.querySelector('.ng-geo-selection');if(frame){frame.setAttribute('width',drag.obj.w+26);frame.setAttribute('height',drag.obj.h+26);}
      }
      e.preventDefault();
    });
    function finish(){if(!drag)return;drag=null;renderEditor();}
    svg.addEventListener('pointerup',finish);svg.addEventListener('pointercancel',finish);
    svg.addEventListener('dblclick',function(e){var group=e.target.closest('[data-geo-index]');if(!group)return;var obj=draft.objects[Number(group.getAttribute('data-geo-index'))];if(!obj)return;draft.selectedId=obj.id;renderEditor();var input=editorRoot.querySelector('[data-ng-geo-prop="label"]');if(input){input.focus();input.select();}});
  }

  function graphHTML(g) {
    if (!g) return '';
    return '<div class="ng-visualisasi" data-ng-graph="' + encodeURIComponent(JSON.stringify(g)) + '"></div>';
  }
  function updateGraph(node,g){
    if(!node||!g)return false;
    var next=normalize(g),error=validation(next);
    if(error)return false;
    var update=node.__ngUpdateGeometryGraph;
    if(typeof update!=='function')return false;
    try{
      if(update(next)===false)return false;
      node.setAttribute('data-ng-graph',encodeURIComponent(JSON.stringify(next)));
      return true;
    }catch(error){
      console.warn('Pembaruan visual geometri gagal:',error&&error.message||'Gagal memperbarui visual');
      return false;
    }
  }
  function destroyDisconnected() {
    chartInstances.forEach(function (chart) {
      if (!chart.canvas || !document.documentElement.contains(chart.canvas)) {
        try { chart.destroy(); } catch (e) {}
        chartInstances.delete(chart);
      }
    });
    zoomInstances.forEach(function (zoom) {
      if (!zoom.frame.isConnected) {
        if (zoom.observer) zoom.observer.disconnect();
        if (zoom.inkTools) zoom.inkTools.destroy();
        if (zoom.cleanup) zoom.cleanup();
        zoomInstances.delete(zoom);
      }
    });
    solidObservers.forEach(function (observer) {
      if (!observer.__ngSolidTarget || !document.documentElement.contains(observer.__ngSolidTarget)) {
        observer.disconnect(); solidObservers.delete(observer);
      }
    });
  }
  function paletteColor(i) { return palette[i % palette.length]; }
  function cssColor(name, fallback) {
    try { return getComputedStyle(document.documentElement).getPropertyValue(name).trim() || fallback; }
    catch (e) { return fallback; }
  }
  function drawChart(node, g, staticMode) {
    staticMode = !!staticMode;
    if (!window.Chart) {
      node.innerHTML = '<div class="ng-gagal">Library grafik statistik tidak berhasil dimuat. Muat ulang halaman untuk mencoba kembali.</div>';
      return;
    }
    var canvas = document.createElement('canvas');
    canvas.setAttribute('role', 'img');
    canvas.setAttribute('aria-label', g.judul || 'Grafik statistik');
    node.appendChild(canvas);
    var labels, datasets, type, options = {
      responsive: true, maintainAspectRatio: false, animation: false,
      plugins: {
        legend: { display: true, position: 'bottom', labels: { color: cssColor('--muted', '#5f6b85'), boxWidth: 12, usePointStyle: true } },
        title: { display: false },
        tooltip: { enabled: !staticMode }
      }
    };
    var pieCategoryLabelPlugin = {
      id: 'nalarinePieCategoryLabels',
      afterDatasetsDraw: function (chart) {
        var settings = chart.options.plugins && chart.options.plugins.nalarinePieCategoryLabels;
        if (!settings || settings.display !== true || chart.config.type !== 'pie') return;
        var meta = chart.getDatasetMeta(0);
        var dataset = chart.data.datasets[0];
        if (!meta || !Array.isArray(meta.data) || !dataset) return;

        var ctx = chart.ctx;
        var colors = dataset.backgroundColor;
        ctx.save();
        meta.data.forEach(function (arc, index) {
          var name = String(chart.data.labels[index] || '').trim();
          var start = Number(arc && arc.startAngle);
          var end = Number(arc && arc.endAngle);
          var outerRadius = Number(arc && arc.outerRadius);
          var innerRadius = Number(arc && arc.innerRadius) || 0;
          if (!name || !Number.isFinite(start) || !Number.isFinite(end) || !Number.isFinite(outerRadius) || outerRadius <= 0) return;

          var angle = Math.abs(end - start);
          var radius = innerRadius + (outerRadius - innerRadius) * 0.52;
          var availableWidth = 2 * radius * Math.sin(Math.min(Math.PI, angle) / 2);
          if (angle < 0.22 || availableWidth < 24) return;

          var fontSize = Math.max(11, Math.min(13, Math.round(outerRadius * 0.12)));
          ctx.font = '600 ' + fontSize + 'px Fredoka, sans-serif';
          if (ctx.measureText(name).width + 10 > availableWidth) return;

          var point = typeof arc.getCenterPoint === 'function'
            ? arc.getCenterPoint()
            : {
                x: arc.x + Math.cos((start + end) / 2) * radius,
                y: arc.y + Math.sin((start + end) / 2) * radius
              };
          var background = Array.isArray(colors) ? colors[index] : colors;
          var match = String(background || '').match(/^#([0-9a-f]{6})$/i);
          var textColor = '#ffffff';
          var outlineColor = 'rgba(15, 23, 42, 0.42)';
          if (match) {
            var hex = match[1];
            var channels = [0, 2, 4].map(function (offset) {
              var value = parseInt(hex.slice(offset, offset + 2), 16) / 255;
              return value <= 0.04045 ? value / 12.92 : Math.pow((value + 0.055) / 1.055, 2.4);
            });
            var luminance = 0.2126 * channels[0] + 0.7152 * channels[1] + 0.0722 * channels[2];
            var whiteContrast = 1.05 / (luminance + 0.05);
            var darkContrast = (luminance + 0.05) / (0.014 + 0.05);
            if (darkContrast > whiteContrast) {
              textColor = '#172033';
              outlineColor = 'rgba(255, 255, 255, 0.78)';
            }
          }

          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.lineJoin = 'round';
          ctx.lineWidth = 2.5;
          ctx.strokeStyle = outlineColor;
          ctx.fillStyle = textColor;
          ctx.strokeText(name, point.x, point.y);
          ctx.fillText(name, point.x, point.y);
        });
        ctx.restore();
      }
    };
    if (g.jenis === 'bar') {
      type = 'bar';
      labels = g.kategori.map(function (x) { return x.nama; });
      datasets = [{ label: g.namaDataset || 'Dataset 1', data: g.kategori.map(function (x) { return Number(x.nilai); }), backgroundColor: g.kategori.map(function (x, i) { return /^#[0-9a-f]{6}$/i.test(x.warna || '') ? x.warna : paletteColor(i); }), borderRadius: 5, maxBarThickness: 56 }];
    } else if (g.jenis === 'line') {
      type = 'line';
      labels = g.kategori;
      datasets = g.datasets.map(function (d, i) {
        return { label: d.nama, data: d.nilai.map(Number), borderColor: paletteColor(i), backgroundColor: paletteColor(i), tension: 0.22, pointRadius: 3.5, pointHoverRadius: 5, fill: false };
      });
    } else {
      type = 'pie';
      labels = g.kategori.map(function (x) { return x.nama; });
      datasets = [{ label: g.judul || 'Proporsi', data: g.kategori.map(function (x) { return Number(x.nilai); }), backgroundColor: g.kategori.map(function (_, i) { return paletteColor(i); }), borderColor: cssColor('--card', '#fff'), borderWidth: 2 }];
      options.plugins.legend.position = 'bottom';
      options.plugins.nalarinePieCategoryLabels = { display: g.tampilkanNamaKategori !== false };
    }
    if (type !== 'pie') {
      options.scales = {
        x: { title: { display: true, text: g.sumbuX || 'Kategori', color: cssColor('--muted', '#5f6b85') }, ticks: { color: cssColor('--muted', '#5f6b85') }, grid: { color: cssColor('--border', '#e1e7f3') } },
        y: { beginAtZero: true, title: { display: true, text: g.sumbuY || 'Nilai', color: cssColor('--muted', '#5f6b85') }, ticks: { color: cssColor('--muted', '#5f6b85') }, grid: { color: cssColor('--border', '#e1e7f3') } }
      };
    }
    try {
      if (staticMode) options.events = [];
      var chart = new window.Chart(canvas.getContext('2d'), {
        type: type,
        data: { labels: labels, datasets: datasets },
        options: options,
        plugins: type === 'pie' ? [pieCategoryLabelPlugin] : []
      });
      chartInstances.add(chart);
      if (staticMode) {
        var png = canvas.toDataURL('image/png');
        var image = document.createElement('img');
        image.className = 'ng-chart-static';
        image.src = png;
        image.alt = g.judul || 'Grafik statistik';
        image.width = canvas.width;
        image.height = canvas.height;
        image.decoding = 'sync';
        chart.destroy();
        chartInstances.delete(chart);
        canvas.replaceWith(image);
      }
    } catch (e) {
      node.innerHTML = '<div class="ng-gagal">Grafik tidak dapat dirender: ' + esc(e.message) + '</div>';
    }
  }
  function niceStep(span, target) {
    var raw = span / target, power = Math.pow(10, Math.floor(Math.log10(raw))), unit = raw / power;
    return (unit <= 1 ? 1 : unit <= 2 ? 2 : unit <= 5 ? 5 : 10) * power;
  }
  function fmt(v) {
    if (Math.abs(v) < 0.000001) return '0';
    return Number(v.toPrecision(4)).toString();
  }
  /* Cari titik potong antar-kurva secara numerik. Bisection menangani perpotongan biasa,
     sedangkan pencarian minimum lokal menangani kurva yang hanya bersinggungan. */
  function findFunctionIntersections(functions, x0, x1, y0, y1) {
    if (!Array.isArray(functions) || functions.length < 2) return [];
    var steps = 840;
    var yScale = Math.max(1, Math.abs(y0), Math.abs(y1), y1 - y0);
    var tolerance = yScale * 1e-7;
    var xDedup = Math.max((x1 - x0) * 1e-5, 1e-8);
    var yDedup = Math.max((y1 - y0) * 1e-5, 1e-8);
    var found = [];

    function difference(fnA, fnB, x) {
      var a = fnA(x), b = fnB(x);
      return Number.isFinite(a) && Number.isFinite(b) ? a - b : NaN;
    }
    function addPoint(fnA, fnB, x) {
      if (!Number.isFinite(x) || x < x0 - xDedup || x > x1 + xDedup) return;
      var a = fnA(x), b = fnB(x);
      if (!Number.isFinite(a) || !Number.isFinite(b) || Math.abs(a - b) > tolerance * 8) return;
      var y = (a + b) / 2;
      if (!Number.isFinite(y) || y < y0 - tolerance || y > y1 + tolerance) return;
      x = Math.max(x0, Math.min(x1, x));
      y = Math.max(y0, Math.min(y1, y));
      for (var q = 0; q < found.length; q++) {
        if (Math.abs(found[q].x - x) <= xDedup && Math.abs(found[q].y - y) <= yDedup) return;
      }
      found.push({ x: x, y: y });
    }
    function bisect(fnA, fnB, left, right, dLeft, dRight) {
      if (Math.abs(dLeft) <= tolerance) return left;
      if (Math.abs(dRight) <= tolerance) return right;
      if (!Number.isFinite(dLeft) || !Number.isFinite(dRight) || dLeft * dRight > 0) return null;
      var mid = (left + right) / 2;
      for (var n = 0; n < 64; n++) {
        mid = (left + right) / 2;
        var dMid = difference(fnA, fnB, mid);
        if (!Number.isFinite(dMid)) return null;
        if (Math.abs(dMid) <= tolerance * 0.05) return mid;
        if (dLeft * dMid <= 0) {
          right = mid;
          dRight = dMid;
        } else {
          left = mid;
          dLeft = dMid;
        }
      }
      return Math.abs(difference(fnA, fnB, mid)) <= tolerance * 8 ? mid : null;
    }
    function minimizeDifference(fnA, fnB, left, right) {
      var ratio = (Math.sqrt(5) - 1) / 2;
      var c = right - ratio * (right - left);
      var d = left + ratio * (right - left);
      var fc = Math.abs(difference(fnA, fnB, c));
      var fd = Math.abs(difference(fnA, fnB, d));
      for (var n = 0; n < 42; n++) {
        if (!Number.isFinite(fc)) fc = Infinity;
        if (!Number.isFinite(fd)) fd = Infinity;
        if (fc <= fd) {
          right = d;
          d = c;
          fd = fc;
          c = right - ratio * (right - left);
          fc = Math.abs(difference(fnA, fnB, c));
        } else {
          left = c;
          c = d;
          fc = fd;
          d = left + ratio * (right - left);
          fd = Math.abs(difference(fnA, fnB, d));
        }
      }
      var x = (left + right) / 2;
      return Number.isFinite(difference(fnA, fnB, x)) && Math.abs(difference(fnA, fnB, x)) <= tolerance * 2 ? x : null;
    }

    for (var i = 0; i < functions.length - 1; i++) {
      var fnA;
      try { fnA = compileSafe(functions[i].persamaan); } catch (e) { continue; }
      for (var j = i + 1; j < functions.length; j++) {
        var fnB;
        try { fnB = compileSafe(functions[j].persamaan); } catch (e) { continue; }
        var values = [], nearCount = 0;
        for (var k = 0; k <= steps; k++) {
          var x = x0 + (x1 - x0) * k / steps;
          var diff = difference(fnA, fnB, x);
          values.push(diff);
          if (Number.isFinite(diff) && Math.abs(diff) <= tolerance) nearCount++;
        }
        /* Dua persamaan yang berhimpit pada hampir seluruh rentang tidak punya
           satu titik potong yang terpisah untuk ditandai. */
        if (nearCount > steps * 0.95) continue;

        if (Number.isFinite(values[0]) && Math.abs(values[0]) <= tolerance) addPoint(fnA, fnB, x0);
        if (Number.isFinite(values[steps]) && Math.abs(values[steps]) <= tolerance) addPoint(fnA, fnB, x1);

        for (var n = 1; n <= steps; n++) {
          var d0 = values[n - 1], d1 = values[n];
          if (!Number.isFinite(d0) || !Number.isFinite(d1)) continue;
          if (d0 * d1 < 0) {
            var root = bisect(fnA, fnB, x0 + (x1 - x0) * (n - 1) / steps,
              x0 + (x1 - x0) * n / steps, d0, d1);
            if (root !== null) addPoint(fnA, fnB, root);
          }
        }

        /* Perpotongan singgung tidak mengubah tanda selisih kedua fungsi.
           Cari minimum lokal |f(x)-g(x)| untuk menangkap kasus tersebut. */
        for (var m = 1; m < steps; m++) {
          var before = values[m - 1], current = values[m], after = values[m + 1];
          if (!Number.isFinite(before) || !Number.isFinite(current) || !Number.isFinite(after)) continue;
          var absCurrent = Math.abs(current);
          if (absCurrent > Math.abs(before) || absCurrent > Math.abs(after)) continue;
          var leftX = x0 + (x1 - x0) * (m - 1) / steps;
          var centerX = x0 + (x1 - x0) * m / steps;
          var rightX = x0 + (x1 - x0) * (m + 1) / steps;
          if (absCurrent <= tolerance) {
            addPoint(fnA, fnB, centerX);
          } else if (before * after > 0) {
            var tangent = minimizeDifference(fnA, fnB, leftX, rightX);
            if (tangent !== null) addPoint(fnA, fnB, tangent);
          }
        }
      }
    }
    found.sort(function (a, b) { return a.x - b.x; });
    return found;
  }

  function graphViewRanges(g) {
    var xRange = g && g.jenis === 'fungsi' ? [-5, 5] : [-10, 10];
    var yRange = [-10, 10];

    if (g && g.jenis === 'fungsi' && Array.isArray(g.fungsi) && g.fungsi.length) {
      var minY = 0, maxY = 0, found = false;
      g.fungsi.forEach(function (f) {
        var fn;
        try { fn = compileSafe(f.persamaan); } catch (e) { return; }
        for (var i = 0; i <= 600; i++) {
          var x = xRange[0] + (xRange[1] - xRange[0]) * i / 600;
          var y = fn(x);
          if (!Number.isFinite(y) || Math.abs(y) > 1e8) continue;
          minY = Math.min(minY, y);
          maxY = Math.max(maxY, y);
          found = true;
        }
      });
      if (found) {
        var spanY = maxY - minY;
        var paddingY = Math.max(spanY * 0.1, 0.5);
        yRange = [minY - paddingY, maxY + paddingY];
      }
    } else if (g && g.jenis === 'pertidaksamaan') {
      var match = String(g.pertidaksamaan || '').replace(/≥/g, '>=').replace(/≤/g, '<=').match(/^\s*y\s*(>=|<=|>|<)\s*(.+)$/i);
      if (match) {
        try {
          var boundary = compileSafe(match[2]);
          var minBoundaryY = 0, maxBoundaryY = 0, hasBoundary = false;
          for (var k = 0; k <= 600; k++) {
            var sampleX = xRange[0] + (xRange[1] - xRange[0]) * k / 600;
            var sampleY = boundary(sampleX);
            if (!Number.isFinite(sampleY) || Math.abs(sampleY) > 1e8) continue;
            minBoundaryY = Math.min(minBoundaryY, sampleY);
            maxBoundaryY = Math.max(maxBoundaryY, sampleY);
            hasBoundary = true;
          }
          if (hasBoundary) {
            var boundaryPadding = Math.max((maxBoundaryY - minBoundaryY) * 0.1, 0.5);
            yRange = [minBoundaryY - boundaryPadding, maxBoundaryY + boundaryPadding];
          }
        } catch (e) {}
      }
    } else if (g && g.jenis === 'koordinat' && Array.isArray(g.titik) && g.titik.length) {
      var xs = g.titik.map(function (p) { return Number(p.x); }).filter(Number.isFinite);
      var ys = g.titik.map(function (p) { return Number(p.y); }).filter(Number.isFinite);
      if (xs.length && ys.length) {
        var minX = Math.min.apply(Math, xs), maxX = Math.max.apply(Math, xs);
        var minPointY = Math.min.apply(Math, ys), maxPointY = Math.max.apply(Math, ys);
        var padX = Math.max((maxX - minX) * 0.15, 1);
        var padY = Math.max((maxPointY - minPointY) * 0.15, 1);
        xRange = [minX - padX, maxX + padX];
        yRange = [minPointY - padY, maxPointY + padY];
        if (xRange[0] >= 0) xRange[0] = 0;
        if (yRange[0] >= 0) yRange[0] = 0;
      }
    }

    return { x: xRange, y: yRange };
  }

  function plotSvg(g) {
    var width = 760, height = 560, left = 64, right = 26, top = 26, bottom = 54;
    var hasLiveView = Array.isArray(g.__viewX) && Array.isArray(g.__viewY);
    var defaultRanges = hasLiveView ? null : graphViewRanges(g);
    var xRange = hasLiveView ? g.__viewX : defaultRanges.x;
    var yRange = hasLiveView ? g.__viewY : defaultRanges.y;
    var x0 = Number(xRange[0]), x1 = Number(xRange[1]), y0 = Number(yRange[0]), y1 = Number(yRange[1]);
    var pw = width - left - right, ph = height - top - bottom;
    var px = function (x) { return left + (x - x0) / (x1 - x0) * pw; };
    var py = function (y) { return top + (y1 - y) / (y1 - y0) * ph; };
    var sx = niceStep(x1 - x0, 9), sy = niceStep(y1 - y0, 8), grid = '';
    var xstart = Math.ceil(x0 / sx) * sx, ystart = Math.ceil(y0 / sy) * sy;
    for (var tx = xstart, ct = 0; tx <= x1 + sx * 0.0001 && ct < 50; tx += sx, ct++) {
      var xx = px(tx);
      grid += '<line x1="' + xx + '" y1="' + top + '" x2="' + xx + '" y2="' + (height - bottom) + '" class="ng-grid"/><text x="' + xx + '" y="' + (height - bottom + 21) + '" class="ng-tick" text-anchor="middle">' + esc(fmt(tx)) + '</text>';
    }
    for (var ty = ystart, cy = 0; ty <= y1 + sy * 0.0001 && cy < 50; ty += sy, cy++) {
      var yy = py(ty);
      grid += '<line x1="' + left + '" y1="' + yy + '" x2="' + (width - right) + '" y2="' + yy + '" class="ng-grid"/><text x="' + (left - 9) + '" y="' + (yy + 4) + '" class="ng-tick" text-anchor="end">' + esc(fmt(ty)) + '</text>';
    }
    var axisX = y0 <= 0 && y1 >= 0 ? py(0) : height - bottom;
    var axisY = x0 <= 0 && x1 >= 0 ? px(0) : left;
    var axes = '<line x1="' + left + '" y1="' + axisX + '" x2="' + (width - right) + '" y2="' + axisX + '" class="ng-axis"/><line x1="' + axisY + '" y1="' + top + '" x2="' + axisY + '" y2="' + (height - bottom) + '" class="ng-axis"/><text x="' + (width - right) + '" y="' + (axisX - 9) + '" class="ng-axis-label" text-anchor="end">X</text><text x="' + (axisY + 10) + '" y="' + (top + 5) + '" class="ng-axis-label">Y</text>';
    var clipId = 'ngclip' + (++nextSvgId);
    var defs = '<defs><clipPath id="' + clipId + '"><rect x="' + left + '" y="' + top + '" width="' + pw + '" height="' + ph + '"/></clipPath></defs>';
    var marks = '';
    if (g.jenis === 'fungsi') {
      g.fungsi.forEach(function (f, fi) {
        var fn;
        try { fn = compileSafe(f.persamaan); } catch (e) { return; }
        var path = '', active = false, steps = 280;
        for (var i = 0; i <= steps; i++) {
          var x = x0 + (x1 - x0) * i / steps, y = fn(x);
          if (!Number.isFinite(y) || y < y0 - (y1 - y0) * 2 || y > y1 + (y1 - y0) * 2) { active = false; continue; }
          var cmd = active ? 'L' : 'M';
          path += cmd + px(x).toFixed(2) + ' ' + py(y).toFixed(2) + ' ';
          active = true;
        }
        marks += '<path d="' + path + '" class="ng-curve" stroke="' + paletteColor(fi) + '"/>';
      });
      var intersections = findFunctionIntersections(g.fungsi, x0, x1, y0, y1);
      intersections.forEach(function (point) {
        var cx = px(point.x), cy = py(point.y);
        var labelY = cy < top + 26 ? cy + 19 : cy - 10;
        var labelX = cx > width - right - 105 ? cx - 9 : cx + 9;
        var anchor = cx > width - right - 105 ? 'end' : 'start';
        var label = '(' + fmt(point.x) + ', ' + fmt(point.y) + ')';
        marks += '<circle cx="' + cx.toFixed(2) + '" cy="' + cy.toFixed(2) + '" r="6" class="ng-intersection-point"/>'
          + '<circle cx="' + cx.toFixed(2) + '" cy="' + cy.toFixed(2) + '" r="2.3" class="ng-intersection-center"/>'
          + '<text x="' + labelX.toFixed(2) + '" y="' + labelY.toFixed(2) + '" text-anchor="' + anchor + '" class="ng-intersection-label">' + esc(label) + '</text>';
      });
    } else if (g.jenis === 'pertidaksamaan') {
      var m = String(g.pertidaksamaan).replace(/≥/g, '>=').replace(/≤/g, '<=').match(/^\s*y\s*(>=|<=|>|<)\s*(.+)$/i);
      var fn = compileSafe(m[2]), topLine = m[1] === '>=' || m[1] === '>', line = '', region = '', pts = [], steps = 260;
      for (var j = 0; j <= steps; j++) {
        var xx2 = x0 + (x1 - x0) * j / steps, yy2 = fn(xx2);
        if (!Number.isFinite(yy2)) yy2 = topLine ? y0 : y1;
        pts.push({ x: xx2, y: Math.max(y0, Math.min(y1, yy2)) });
      }
      pts.forEach(function (p, k) { line += (k ? 'L' : 'M') + px(p.x).toFixed(2) + ' ' + py(p.y).toFixed(2) + ' '; });
      if (topLine) region = line + 'L' + px(x1) + ' ' + py(y1) + 'L' + px(x0) + ' ' + py(y1) + 'Z';
      else region = line + 'L' + px(x1) + ' ' + py(y0) + 'L' + px(x0) + ' ' + py(y0) + 'Z';
      marks += '<path d="' + region + '" class="ng-region"/><path d="' + line + '" class="ng-curve" stroke-dasharray="' + (m[1] === '>' || m[1] === '<' ? '7 5' : 'none') + '"/>';
    } else if (g.jenis === 'koordinat') {
      if (g.hubungkan && g.titik.length > 1) {
        var poly = g.titik.filter(function (p) { return p.x >= x0 && p.x <= x1 && p.y >= y0 && p.y <= y1; })
          .map(function (p, i) { return (i ? 'L' : 'M') + px(p.x) + ' ' + py(p.y); }).join(' ');
        marks += '<path d="' + poly + '" class="ng-curve" stroke="' + paletteColor(0) + '"/>';
      }
      g.titik.forEach(function (p) {
        if (p.x < x0 || p.x > x1 || p.y < y0 || p.y > y1) return;
        marks += '<circle cx="' + px(p.x) + '" cy="' + py(p.y) + '" r="5" class="ng-point"/><text x="' + (px(p.x) + 9) + '" y="' + (py(p.y) - 9) + '" class="ng-point-label">' + esc(p.nama) + '</text>';
      });
    }
    var legend = '';
    if (g.jenis === 'fungsi') {
      legend = '<div class="ng-legend ng-function-equations">' + g.fungsi.map(function (f, i) {
        var equation = '';
        try {
          var parsed = window.math.parse(String(f.persamaan || '').replace(/^\\s*y\\s*=\\s*/i, ''));
          equation = parsed.toTex({ parenthesis: 'keep' });
        } catch (e) {
          equation = esc(f.persamaan);
        }
        return '<span class="ng-function-equation"><i style="background:' + paletteColor(i) + '"></i><span>\\(' + esc(f.nama || 'f(x)') + ' = ' + equation + '\\)</span>' + (f.keterangan ? '<small class="ng-function-description">' + esc(f.keterangan) + '</small>' : '') + '</span>';
      }).join('') + '</div>';
    }
    var svg = '<svg class="ng-plot" viewBox="0 0 ' + width + ' ' + height + '" role="img" aria-label="' + esc(g.judul || 'Grafik koordinat') + '">' + defs + grid + axes + '<g clip-path="url(#' + clipId + ')">' + marks + '</g></svg>';
    return svg + legend;
  }
  function typesetGraphMath(root) {
    if (!root || !root.isConnected) return;
    // Semua pemanggilan MathJax memakai satu antrean agar tidak saling bertabrakan.
    if (window.NalarineMathJax && typeof window.NalarineMathJax.typeset === 'function') {
      window.NalarineMathJax.typeset(root).catch(function (err) {
        console.warn('MathJax pada visualisasi gagal dirender:', err);
      });
      return;
    }
    var attempts = 0;
    var finished = false;
    function render() {
      if (finished || !root.isConnected) return;
      var mj = window.MathJax;
      if (mj && mj.startup && mj.startup.promise && typeof mj.typesetPromise === 'function') {
        mj.startup.promise.then(function () {
          if (finished || !root.isConnected) return;
          finished = true;
          try { mj.typesetClear && mj.typesetClear([root]); } catch (e) {}
          return mj.typesetPromise([root]);
        }).catch(function () {
          finished = false;
          if (attempts++ < 300) window.setTimeout(render, 100);
        });
        return;
      }
      if (mj && typeof mj.typesetPromise === 'function') {
        finished = true;
        mj.typesetPromise([root]).catch(function () {});
        return;
      }
      if (attempts++ < 300) window.setTimeout(render, 100);
    }
    render();
  }

  var zoomInstances = new Set();

  function zoomDistance(touches) {
    var dx = touches[0].clientX - touches[1].clientX;
    var dy = touches[0].clientY - touches[1].clientY;
    return Math.sqrt(dx * dx + dy * dy);
  }
  function zoomMidpoint(touches) {
    return { x: (touches[0].clientX + touches[1].clientX) / 2, y: (touches[0].clientY + touches[1].clientY) / 2 };
  }
  function createInkTools(frame, host, visualRoot) {
    if (!frame || !host || !visualRoot) return null;
    host.style.position = host.style.position || 'relative';

    var strokes = [];
    var activeStroke = null;
    var activePointerId = null;
    var drawingEnabled = false;
    var selectedTool = 'pen';
    var selectedColor = '#2456a6';
    var canvas = document.createElement('canvas');
    canvas.className = 'ng-ink-layer';
    canvas.setAttribute('aria-label', 'Lapisan coretan siswa');
    canvas.setAttribute('role', 'img');
    canvas.style.pointerEvents = 'none';
    host.appendChild(canvas);

    var toolbar = document.createElement('div');
    toolbar.className = 'ng-ink-toolbar';
    toolbar.hidden = true;
    toolbar.setAttribute('role', 'group');
    toolbar.setAttribute('aria-label', 'Alat coretan pengerjaan soal');

    function toolButton(label, title) {
      var button = document.createElement('button');
      button.type = 'button';
      button.className = 'ng-ink-tool';
      button.textContent = label;
      button.title = title;
      button.setAttribute('aria-label', title);
      toolbar.appendChild(button);
      return button;
    }

    var penButton = toolButton('✎ Coret', 'Aktifkan atau nonaktifkan pena');
    var eraserButton = toolButton('⌫ Penghapus', 'Hapus bagian yang digores');
    var undoButton = toolButton('↶ Urungkan', 'Urungkan coretan terakhir');
    var clearButton = toolButton('Bersihkan', 'Hapus semua coretan pada visual ini');
    var colorSelect = document.createElement('select');
    colorSelect.className = 'ng-ink-color';
    colorSelect.setAttribute('aria-label', 'Warna pena');
    [
      ['#2456a6', 'Biru'],
      ['#dc3545', 'Merah'],
      ['#16845b', 'Hijau'],
      ['#111827', 'Hitam'],
      ['#d97706', 'Oranye']
    ].forEach(function (option) {
      var item = document.createElement('option');
      item.value = option[0];
      item.textContent = option[1];
      colorSelect.appendChild(item);
    });
    colorSelect.value = selectedColor;
    toolbar.appendChild(colorSelect);
    var hint = document.createElement('span');
    hint.className = 'ng-ink-hint';
    hint.textContent = 'Coretan tetap terlihat setelah layar penuh ditutup.';
    toolbar.appendChild(hint);
    var viewport = frame.querySelector('.ng-zoom-viewport');
    if (viewport) frame.insertBefore(toolbar, viewport);
    else frame.appendChild(toolbar);

    var resizeObserver = null;
    function updateToolButtons() {
      penButton.classList.toggle('is-active', drawingEnabled && selectedTool === 'pen');
      eraserButton.classList.toggle('is-active', drawingEnabled && selectedTool === 'eraser');
      penButton.setAttribute('aria-pressed', String(drawingEnabled && selectedTool === 'pen'));
      eraserButton.setAttribute('aria-pressed', String(drawingEnabled && selectedTool === 'eraser'));
      canvas.style.pointerEvents = drawingEnabled ? 'auto' : 'none';
      canvas.style.cursor = drawingEnabled ? (selectedTool === 'eraser' ? 'cell' : 'crosshair') : 'default';
      frame.classList.toggle('is-drawing', drawingEnabled);
    }

    function redraw() {
      var width = Math.max(1, host.clientWidth || 1);
      var height = Math.max(1, host.clientHeight || 1);
      var ratio = Math.min(2.5, Math.max(1, Number(window.devicePixelRatio) || 1));
      var pixelWidth = Math.max(1, Math.round(width * ratio));
      var pixelHeight = Math.max(1, Math.round(height * ratio));
      if (canvas.width !== pixelWidth || canvas.height !== pixelHeight) {
        canvas.width = pixelWidth;
        canvas.height = pixelHeight;
      }
      canvas.style.width = '100%';
      canvas.style.height = '100%';
      var context = canvas.getContext('2d');
      if (!context) return;
      context.setTransform(ratio, 0, 0, ratio, 0, 0);
      context.clearRect(0, 0, width, height);
      strokes.forEach(function (stroke) {
        if (!stroke.points.length) return;
        context.save();
        context.globalCompositeOperation = stroke.tool === 'eraser' ? 'destination-out' : 'source-over';
        context.strokeStyle = stroke.color;
        context.fillStyle = stroke.color;
        context.lineWidth = stroke.tool === 'eraser' ? 18 : stroke.width;
        context.lineCap = 'round';
        context.lineJoin = 'round';
        context.beginPath();
        var first = stroke.points[0];
        context.moveTo(first.x * width, first.y * height);
        if (stroke.points.length === 1) {
          context.lineTo(first.x * width + 0.01, first.y * height + 0.01);
        } else {
          for (var i = 1; i < stroke.points.length; i++) {
            var point = stroke.points[i];
            context.lineTo(point.x * width, point.y * height);
          }
        }
        context.stroke();
        context.restore();
      });
    }

    function setDrawing(enabled, tool) {
      if (tool) selectedTool = tool;
      drawingEnabled = !!enabled;
      if (!drawingEnabled) {
        activeStroke = null;
        activePointerId = null;
      }
      updateToolButtons();
    }

    function pointFromEvent(event) {
      var rect = canvas.getBoundingClientRect();
      return {
        x: Math.max(0, Math.min(1, (event.clientX - rect.left) / Math.max(1, rect.width))),
        y: Math.max(0, Math.min(1, (event.clientY - rect.top) / Math.max(1, rect.height)))
      };
    }

    function stopEvent(event) {
      event.preventDefault();
      event.stopPropagation();
    }

    canvas.addEventListener('pointerdown', function (event) {
      if (!drawingEnabled || activePointerId !== null) return;
      if (event.pointerType === 'mouse' && event.button !== 0) return;
      stopEvent(event);
      activePointerId = event.pointerId;
      activeStroke = {
        tool: selectedTool,
        color: selectedColor,
        width: 3,
        points: [pointFromEvent(event)]
      };
      strokes.push(activeStroke);
      try { canvas.setPointerCapture(event.pointerId); } catch (e) {}
      redraw();
    });
    canvas.addEventListener('pointermove', function (event) {
      if (!drawingEnabled || activePointerId !== event.pointerId || !activeStroke) return;
      stopEvent(event);
      var point = pointFromEvent(event);
      var last = activeStroke.points[activeStroke.points.length - 1];
      if (!last || Math.hypot(point.x - last.x, point.y - last.y) > 0.0007) {
        activeStroke.points.push(point);
        redraw();
      }
    });
    function finishStroke(event) {
      if (activePointerId !== event.pointerId) return;
      stopEvent(event);
      activePointerId = null;
      activeStroke = null;
      redraw();
    }
    canvas.addEventListener('pointerup', finishStroke);
    canvas.addEventListener('pointercancel', finishStroke);
    canvas.addEventListener('lostpointercapture', function (event) {
      if (activePointerId === event.pointerId) {
        activePointerId = null;
        activeStroke = null;
        redraw();
      }
    });

    penButton.addEventListener('click', function () {
      if (drawingEnabled && selectedTool === 'pen') setDrawing(false);
      else setDrawing(true, 'pen');
    });
    eraserButton.addEventListener('click', function () {
      if (drawingEnabled && selectedTool === 'eraser') setDrawing(false);
      else setDrawing(true, 'eraser');
    });
    undoButton.addEventListener('click', function () {
      strokes.pop();
      redraw();
    });
    clearButton.addEventListener('click', function () {
      strokes = [];
      activeStroke = null;
      activePointerId = null;
      redraw();
    });
    colorSelect.addEventListener('change', function () {
      selectedColor = colorSelect.value;
      if (selectedTool === 'pen') redraw();
    });

    function sync() { redraw(); }
    function setFullscreen(open) {
      toolbar.hidden = !open;
      if (!open) setDrawing(false);
      sync();
    }
    function destroy() {
      if (resizeObserver) resizeObserver.disconnect();
      window.removeEventListener('resize', sync);
    }
    if (typeof ResizeObserver !== 'undefined') {
      resizeObserver = new ResizeObserver(sync);
      resizeObserver.observe(host);
    }
    window.addEventListener('resize', sync, { passive: true });
    sync();
    updateToolButtons();

    async function captureSnapshot() {
      if (!strokes.length || !canvas.width || !canvas.height) return null;
      var source = visualRoot.matches && visualRoot.matches('canvas, svg, img')
        ? visualRoot
        : visualRoot.querySelector('canvas:not(.ng-ink-layer), svg, img');
      if (!source) return null;

      // Snapshot memakai ukuran seluruh viewport agar posisi coretan di ruang
      // kosong tetap sinkron dengan posisi visual yang tampak di layar.
      var hostRect = host.getBoundingClientRect();
      var hostWidth = Math.max(1, hostRect.width);
      var hostHeight = Math.max(1, hostRect.height);
      var ratio = Math.min(1, 1400 / Math.max(hostWidth, hostHeight));
      var output = document.createElement('canvas');
      output.width = Math.max(1, Math.round(hostWidth * ratio));
      output.height = Math.max(1, Math.round(hostHeight * ratio));
      var sourceWidth = 0, sourceHeight = 0;
      if (source instanceof HTMLCanvasElement) {
        sourceWidth = source.width;
        sourceHeight = source.height;
      } else if (source instanceof SVGElement) {
        var viewBox = source.viewBox && source.viewBox.baseVal;
        sourceWidth = Number(source.getAttribute('width')) || Number(viewBox && viewBox.width) || source.getBoundingClientRect().width;
        sourceHeight = Number(source.getAttribute('height')) || Number(viewBox && viewBox.height) || source.getBoundingClientRect().height;
      } else if (source instanceof HTMLImageElement) {
        sourceWidth = source.naturalWidth;
        sourceHeight = source.naturalHeight;
      }
      if (!sourceWidth || !sourceHeight) return null;

      var sourceRect = source.getBoundingClientRect();
      var drawX = (sourceRect.left - hostRect.left) * ratio;
      var drawY = (sourceRect.top - hostRect.top) * ratio;
      var drawWidth = sourceRect.width * ratio;
      var drawHeight = sourceRect.height * ratio;
      var context = output.getContext('2d', { alpha: false });
      if (!context) return null;
      context.fillStyle = '#fff';
      context.fillRect(0, 0, output.width, output.height);

      var drawable = source;
      var objectUrl = '';
      if (source instanceof SVGElement) {
        var clone = source.cloneNode(true);
        clone.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
        clone.setAttribute('width', String(sourceWidth));
        clone.setAttribute('height', String(sourceHeight));
        var originalNodes = [source].concat(Array.prototype.slice.call(source.querySelectorAll('*')));
        var cloneNodes = [clone].concat(Array.prototype.slice.call(clone.querySelectorAll('*')));
        var properties = ['fill','fill-opacity','stroke','stroke-width','stroke-linecap','stroke-linejoin','stroke-dasharray','opacity','color','font-family','font-size','font-weight','text-anchor','dominant-baseline','visibility','display','paint-order','clip-path','marker-start','marker-mid','marker-end'];
        originalNodes.forEach(function (original, index) {
          var copy = cloneNodes[index];
          if (!copy || !copy.style) return;
          var computed = window.getComputedStyle(original);
          properties.forEach(function (property) {
            var value = computed.getPropertyValue(property);
            if (value) copy.style.setProperty(property, value);
          });
        });
        objectUrl = URL.createObjectURL(new Blob(
          [new XMLSerializer().serializeToString(clone)],
          { type: 'image/svg+xml;charset=utf-8' }
        ));
        drawable = new Image();
        await new Promise(function (resolve, reject) {
          drawable.onload = resolve;
          drawable.onerror = function () { reject(new Error('Visual SVG gagal dirender untuk NARO.')); };
          drawable.src = objectUrl;
        });
      }
      try {
        context.drawImage(drawable, drawX, drawY, drawWidth, drawHeight);
        context.drawImage(canvas, 0, 0, output.width, output.height);
        var dataUrl = output.toDataURL('image/jpeg', 0.86);
        if (dataUrl.length > 620000) dataUrl = output.toDataURL('image/jpeg', 0.72);
        if (dataUrl.length > 620000) return null;
        var wrapper = visualRoot.closest('.ng-visualisasi');
        var titleNode = wrapper && wrapper.querySelector('.ng-visual-title');
        return {
          dataUrl: dataUrl,
          label: titleNode && titleNode.textContent ? titleNode.textContent.trim() : 'Visualisasi dengan coretan siswa'
        };
      } finally {
        if (objectUrl) URL.revokeObjectURL(objectUrl);
      }
    }

    return {
      toolbar: toolbar,
      canvas: canvas,
      hasStrokes: function () { return strokes.length > 0; },
      setFullscreen: setFullscreen,
      sync: sync,
      destroy: destroy,
      capture: captureSnapshot
    };
  }

  function attachZoom(target, kind) {
    if (!target || target.dataset.ngZoomAttached === '1') return;
    if (kind === 'image' && (!target.complete || !target.naturalWidth)) {
      if (target.dataset.ngZoomPending !== '1') {
        target.dataset.ngZoomPending = '1';
        target.addEventListener('load', function () {
          target.dataset.ngZoomPending = '0';
          attachZoom(target, 'image');
        }, { once: true });
      }
      return;
    }
    var parent = target.parentNode;
    if (!parent) return;

    var frame = document.createElement('div');
    frame.className = 'ng-zoomable ng-zoomable-' + kind + (kind === 'graph' ? ' ng-zoomable-pan-enabled' : '');
    frame.dataset.ngZoomAttached = '1';
    // Semua visualisasi grafik memakai viewport dengan tinggi tetap.
    // Konten yang diperbesar tetap dapat digeser tanpa memanjangkan kolom soal.

    var toolbar = document.createElement('div');
    toolbar.className = 'ng-zoom-toolbar';
    toolbar.setAttribute('role', 'group');
    toolbar.setAttribute('aria-label', kind === 'image' ? 'Kontrol pembesaran gambar' : 'Kontrol pembesaran grafik');

    var level = document.createElement('span');
    level.className = 'ng-zoom-level';
    level.setAttribute('aria-live', 'polite');
    level.setAttribute('aria-atomic', 'true');

    function makeButton(label, aria) {
      var button = document.createElement('button');
      button.type = 'button';
      button.className = 'ng-zoom-button';
      button.textContent = label;
      button.setAttribute('aria-label', aria);
      button.title = aria;
      return button;
    }
    var minus = makeButton('−', 'Perkecil ' + (kind === 'image' ? 'gambar' : 'grafik'));
    var plus = makeButton('+', 'Perbesar ' + (kind === 'image' ? 'gambar' : 'grafik'));
    var reset = makeButton('Reset', 'Kembalikan ukuran semula');
    var fullscreen = makeButton('⛶', 'Buka visualisasi layar penuh');
    fullscreen.classList.add('ng-zoom-fullscreen');
    toolbar.appendChild(minus);
    toolbar.appendChild(level);
    toolbar.appendChild(plus);
    toolbar.appendChild(reset);
    var panHint = document.createElement('span');
    panHint.className = 'ng-pan-hint';
    panHint.textContent = kind === 'image' ? 'Seret untuk menggeser' : 'Seret untuk menggeser · Zoom untuk detail';
    toolbar.appendChild(panHint);
    toolbar.appendChild(fullscreen);

    var viewport = document.createElement('div');
    viewport.className = 'ng-zoom-viewport';
    viewport.tabIndex = 0;
    viewport.setAttribute('role', 'region');
    viewport.setAttribute('aria-label', kind === 'image'
      ? 'Area gambar soal. Gunakan tombol zoom, seret untuk menggeser, atau cubit layar.'
      : 'Area visualisasi. Seret untuk menggeser pada ukuran normal maupun diperbesar; cubit dua jari atau gunakan tombol zoom untuk memperbesar.');

    var stage = document.createElement('div');
    stage.className = 'ng-zoom-stage';
    parent.insertBefore(frame, target);
    frame.appendChild(toolbar);
    frame.appendChild(viewport);
    viewport.appendChild(stage);
    stage.appendChild(target);
    target.dataset.ngZoomAttached = '1';

    // Coretan menutupi seluruh viewport, bukan hanya batas elemen diagram.
    // Saat fullscreen, pengguna bebas menulis di ruang kosong di sekeliling visual.
    var inkTools = createInkTools(frame, viewport, target);

    var scale = 1;
    var minScale = 0.65;
    var maxScale = 3;
    var baseWidth = 0;
    var baseHeight = 0;
    var panOriginX = 0;
    var panOriginY = 0;
    var lastViewportWidth = 0;
    var lastViewportHeight = 0;
    var pinchStartDistance = 0;
    var pinchStartScale = 1;
    var observer = null;

    function measureBase() {
      var available = viewport.clientWidth || frame.clientWidth || 1;
      target.style.transform = '';
      target.style.transformOrigin = '';
      if (kind === 'image') {
        var rect = target.getBoundingClientRect();
        var naturalWidth = target.naturalWidth || rect.width || available;
        var naturalHeight = target.naturalHeight || rect.height || 1;
        baseWidth = Math.max(1, Math.min(naturalWidth, available));
        baseHeight = Math.max(1, baseWidth * naturalHeight / naturalWidth);
        target.style.width = baseWidth + 'px';
        target.style.height = 'auto';
      } else {
        // Diagram ditempatkan secara absolut di dalam ruang gerak virtual.
        // Ruang kosong di sekelilingnya memberi rentang pan bahkan pada zoom 100%.
        stage.style.position = 'relative';
        target.style.position = 'absolute';
        target.style.left = '0px';
        target.style.top = '0px';
        target.style.margin = '0';
        target.style.width = '100%';
        target.style.height = '';
        baseWidth = Math.max(1, available);
        target.style.width = baseWidth + 'px';
        var rectGraph = target.getBoundingClientRect();
        // Gunakan tinggi layout induk yang sebenarnya, bukan scrollHeight anak.
        // Chart.js dapat mempertahankan tinggi canvas fullscreen sesaat setelah keluar,
        // sehingga scrollHeight akan membuat kontainer terkunci pada tinggi layar penuh.
        baseHeight = Math.max(180, rectGraph.height);
        target.style.height = baseHeight + 'px';
        panOriginX = baseWidth;
        panOriginY = baseHeight;
        target.style.left = panOriginX + 'px';
        target.style.top = panOriginY + 'px';
        stage.style.width = (baseWidth + panOriginX * 2) + 'px';
        stage.style.height = (baseHeight + panOriginY * 2) + 'px';
        var plot = target.querySelector('.ng-plot');
        if (plot) plot.style.maxHeight = 'none';
      }
      target.style.maxWidth = 'none';
      target.style.maxHeight = 'none';
      if (kind === 'image') {
        stage.style.width = baseWidth + 'px';
        stage.style.height = baseHeight + 'px';
      } else {
        // Batasi viewport sebelum mengatur scroll offset. Stage sudah tiga kali
        // lebih besar dari kanvas; bila scrollTop dipasang saat tinggi masih auto,
        // browser akan menganggap tidak ada overflow vertikal dan memangkasnya ke 0.
        viewport.style.height = baseHeight + 'px';
        viewport.style.maxHeight = baseHeight + 'px';
        viewport.style.overflow = 'auto';
        // Paksa layout agar scroll range sudah tersedia pada saat posisi awal diatur.
        viewport.getBoundingClientRect();
        viewport.scrollLeft = panOriginX;
        viewport.scrollTop = panOriginY;
      }
      lastViewportWidth = viewport.clientWidth;
      lastViewportHeight = viewport.clientHeight;
      if (inkTools) inkTools.sync();
    }

    if(!isFunctionGraph)target.__ngRefreshCoordinateViewport=function(nextGraph){graph=nextGraph;renderPlot();};

    function updateControls() {
      level.textContent = Math.round(scale * 100) + '%';
      minus.disabled = scale <= minScale + 0.001;
      plus.disabled = scale >= maxScale - 0.001;
      reset.disabled = Math.abs(scale - 1) < 0.001;
      frame.classList.toggle('is-zoomed', Math.abs(scale - 1) >= 0.001);
      frame.dataset.zoom = String(Math.round(scale * 100));
    }

    function setScale(value, focalPoint) {
      var next = Math.max(minScale, Math.min(maxScale, Number(value) || 1));
      next = Math.round(next * 100) / 100;
      var old = scale;
      if (Math.abs(next - old) < 0.001) return;
      if (Math.abs(next - 1) < 0.001) {
        scale = 1;
        target.style.transform = '';
        target.style.transformOrigin = '';
        // measureBase mengembalikan kanvas ke offset tengah (baseWidth/baseHeight).
        // Jangan nolkan scroll lagi: kanvas berada pada posisi itu di dalam stage.
        measureBase();
        updateControls();
        return;
      }

      var rect = viewport.getBoundingClientRect();
      var focusX = focalPoint ? focalPoint.x - rect.left : viewport.clientWidth / 2;
      var focusY = focalPoint ? focalPoint.y - rect.top : viewport.clientHeight / 2;
      // Zoom dan pan sama-sama memakai koordinat scroll viewport. Jangan
      // menggabungkan translate pada elemen dengan scroll offset karena akan
      // menggeser bidang dua kali dan membuat tepinya terpotong.
      var logicalX = (viewport.scrollLeft + focusX - panOriginX * old) / old;
      var logicalY = (viewport.scrollTop + focusY - panOriginY * old) / old;
      scale = next;

      var width = baseWidth * scale;
      var height = baseHeight * scale;
      stage.style.width = (width + panOriginX * 2 * scale) + 'px';
      stage.style.height = (height + panOriginY * 2 * scale) + 'px';
      if (kind === 'graph') {
        target.style.position = 'absolute';
        target.style.left = (panOriginX * scale) + 'px';
        target.style.top = (panOriginY * scale) + 'px';
      }
      target.style.maxWidth = 'none';
      target.style.maxHeight = 'none';

      if (kind === 'graph') {
        // Perbesar seluruh visual sebagai satu bidang dengan rasio tetap.
        // Mengubah tinggi kontainer saja membuat kanvas 3D tetap kecil dan
        // menghasilkan ruang kosong panjang di bawah gambar.
        target.style.width = baseWidth + 'px';
        target.style.height = baseHeight + 'px';
        target.style.transformOrigin = 'top left';
        target.style.transform = 'scale(' + scale + ')';
      } else {
        target.style.transform = '';
        target.style.width = width + 'px';
        target.style.height = 'auto';
      }

      var plot = kind === 'graph' ? target.querySelector('.ng-plot') : null;
      if (plot) plot.style.maxHeight = 'none';
      window.requestAnimationFrame(function () {
        viewport.scrollLeft = Math.max(0, panOriginX * scale + logicalX * scale - focusX);
        viewport.scrollTop = Math.max(0, panOriginY * scale + logicalY * scale - focusY);
      });
      if (kind === 'graph') {
        chartInstances.forEach(function (chart) {
          if (chart.canvas && target.contains(chart.canvas)) {
            try { chart.resize(); } catch (e) {}
          }
        });
      }
      updateControls();
    }

    var wasFullscreen = false;
    function nativeFullscreenElement() {
      return document.fullscreenElement || document.webkitFullscreenElement || document.mozFullScreenElement || null;
    }
    function isFullscreenActive() {
      return nativeFullscreenElement() === frame || frame.classList.contains('ng-fullscreen-fallback');
    }
    function refreshAfterFullscreenChange() {
      if (!frame.isConnected) return;
      window.requestAnimationFrame(function () {
        if (!frame.isConnected) return;
        var active = isFullscreenActive();

        // Jangan ukur ulang dari viewport fullscreen. Tinggi viewport HP bisa
        // 2-3 kali tinggi grafik normal dan akan membuat diagram meregang.
        // Saat masuk fullscreen, pertahankan dimensi normal yang sudah direkam.
        scale = 1;
        target.style.transform = '';
        target.style.transformOrigin = '';
        if (active) {
          target.style.width = baseWidth + 'px';
          target.style.height = baseHeight + 'px';
          if (kind === 'graph') {
            // Pusatkan grafik pada viewport fullscreen, sambil menyisakan
            // ruang pan yang sama ke kiri/kanan dan atas/bawah.
            panOriginX = baseWidth + Math.max(0, (viewport.clientWidth - baseWidth) / 2);
            panOriginY = baseHeight + Math.max(0, (viewport.clientHeight - baseHeight) / 2);
            target.style.position = 'absolute';
            target.style.left = panOriginX + 'px';
            target.style.top = panOriginY + 'px';
            target.style.margin = '0';
            stage.style.position = 'relative';
            stage.style.width = (baseWidth + panOriginX * 2) + 'px';
            stage.style.height = (baseHeight + panOriginY * 2) + 'px';
            viewport.style.overflow = 'auto';
          } else {
            stage.style.width = baseWidth + 'px';
            stage.style.height = baseHeight + 'px';
          }
        } else {
          // Saat kembali ke halaman soal, lepaskan ukuran inline fullscreen
          // lalu ukur ulang dari aturan layout normal (mobile/desktop).
          target.style.width = '';
          target.style.height = '';
          stage.style.width = '';
          stage.style.height = '';
          measureBase();
        }
        viewport.scrollLeft = kind === 'graph' ? baseWidth : 0;
        viewport.scrollTop = kind === 'graph' ? baseHeight : 0;
        updateControls();

        chartInstances.forEach(function (chart) {
          if (chart.canvas && frame.contains(chart.canvas)) {
            try { chart.resize(); } catch (e) {}
          }
        });
      });
    }
    function syncFullscreenState() {
      var active = isFullscreenActive();
      fullscreen.textContent = active ? '×' : '⛶';
      fullscreen.setAttribute('aria-label', active ? 'Tutup layar penuh' : 'Buka visualisasi layar penuh');
      fullscreen.title = active ? 'Tutup layar penuh' : 'Buka visualisasi layar penuh';
      fullscreen.classList.toggle('is-active', active);
      if (inkTools) inkTools.setFullscreen(active);
      if (active !== wasFullscreen) {
        wasFullscreen = active;
        refreshAfterFullscreenChange();
      }
    }
    function enterFullscreen() {
      var request = frame.requestFullscreen || frame.webkitRequestFullscreen || frame.mozRequestFullScreen || frame.msRequestFullscreen;
      if (!request) {
        frame.classList.add('ng-fullscreen-fallback');
        syncFullscreenState();
        return;
      }
      try {
        var result = request.call(frame);
        if (result && typeof result.then === 'function') {
          result.then(syncFullscreenState).catch(function () {
            if (nativeFullscreenElement() !== frame) frame.classList.add('ng-fullscreen-fallback');
            syncFullscreenState();
          });
        } else {
          window.setTimeout(syncFullscreenState, 0);
        }
      } catch (e) {
        if (nativeFullscreenElement() !== frame) frame.classList.add('ng-fullscreen-fallback');
        syncFullscreenState();
      }
    }
    function exitFullscreen() {
      if (frame.classList.contains('ng-fullscreen-fallback')) {
        frame.classList.remove('ng-fullscreen-fallback');
        syncFullscreenState();
        return;
      }
      var exit = document.exitFullscreen || document.webkitExitFullscreen || document.mozCancelFullScreen || document.msExitFullscreen;
      if (exit) {
        try {
          var result = exit.call(document);
          if (result && typeof result.catch === 'function') result.catch(function () {
            frame.classList.remove('ng-fullscreen-fallback');
            syncFullscreenState();
          });
        } catch (e) {
          frame.classList.remove('ng-fullscreen-fallback');
          syncFullscreenState();
        }
      } else {
        frame.classList.remove('ng-fullscreen-fallback');
        syncFullscreenState();
      }
    }
    function toggleFullscreen() {
      if (isFullscreenActive()) exitFullscreen();
      else enterFullscreen();
    }
    function onFullscreenChange() {
      syncFullscreenState();
    }
    function onFullscreenKeydown(event) {
      if (event.key === 'Escape' && frame.classList.contains('ng-fullscreen-fallback')) {
        frame.classList.remove('ng-fullscreen-fallback');
        syncFullscreenState();
      }
    }
    fullscreen.addEventListener('click', toggleFullscreen);
    document.addEventListener('fullscreenchange', onFullscreenChange);
    document.addEventListener('webkitfullscreenchange', onFullscreenChange);
    document.addEventListener('mozfullscreenchange', onFullscreenChange);
    document.addEventListener('keydown', onFullscreenKeydown);
    minus.addEventListener('click', function () { setScale(scale - 0.25); });
    plus.addEventListener('click', function () { setScale(scale + 0.25); });
    reset.addEventListener('click', function () { setScale(1); });
    viewport.addEventListener('keydown', function (event) {
      if (event.key === '+' || event.key === '=') {
        event.preventDefault(); setScale(scale + 0.25);
      } else if (event.key === '-') {
        event.preventDefault(); setScale(scale - 0.25);
      } else if (event.key === '0') {
        event.preventDefault(); setScale(1);
      }
    });
    viewport.addEventListener('wheel', function (event) {
      /* Pada grafik, roda mouse/trackpad langsung mengatur zoom di posisi kursor.
         Pada gambar biasa, Ctrl + roda tetap menjadi pintasan agar scroll halaman tidak terganggu. */
      if (kind !== 'graph' && !event.ctrlKey) return;
      event.preventDefault();
      var delta = event.deltaY;
      if (event.deltaMode === 1) delta *= 16;
      else if (event.deltaMode === 2) delta *= viewport.clientHeight || 300;
      var factor = Math.exp(-delta * 0.0015);
      setScale(scale * factor, { x: event.clientX, y: event.clientY });
    }, { passive: false });
    if (typeof window.PointerEvent === 'function') {
      /* Satu jari/mouse menggeser bidang saat konten diperbesar; dua jari tetap pinch-zoom.
         Pada skala normal, satu jari dibiarkan menggulir halaman agar UX mobile tidak terkunci. */
      var activeTouchPoints = Object.create(null);
      var mousePan = null;
      var touchPan = null;
      function pointerPair() {
        var ids = Object.keys(activeTouchPoints);
        if (ids.length !== 2) return null;
        return [activeTouchPoints[ids[0]], activeTouchPoints[ids[1]]];
      }
      function isEditorObjectDrag(event) {
        if (!event.target || !event.target.closest) return false;
        if (editorRoot && editorRoot.contains(target) && event.target.closest('[data-geo-index]')) return true;
        var solidCanvas = event.target.closest('.ng-solid-canvas');
        if (!solidCanvas) return false;
        // Saat 3D aktif, canvas hanya mengambil gesture yang dimulai di bidang/rusuk objek.
        // Area kosong di dalam canvas tetap menjadi area geser viewport luar.
        if (typeof solidCanvas.__ngSolidHitTest !== 'function') return true;
        return solidCanvas.__ngSolidHitTest(event.clientX, event.clientY, event.pointerType);
      }
      function beginPan(event, pointerType) {
        var start = {
          pointerId: event.pointerId,
          x: event.clientX,
          y: event.clientY,
          scrollLeft: viewport.scrollLeft,
          scrollTop: viewport.scrollTop,
          moved: false
        };
        if (pointerType === 'touch') touchPan = start;
        else mousePan = start;
        try { viewport.setPointerCapture(event.pointerId); } catch (e) {}
      }
      function movePan(event, start) {
        if (!start || start.pointerId !== event.pointerId) return false;
        var dx = event.clientX - start.x;
        var dy = event.clientY - start.y;
        if (!start.moved && Math.hypot(dx, dy) < 3) return false;
        start.moved = true;
        frame.classList.add('is-panning');
        // Gunakan scroll viewport untuk menggeser semua visual. Dengan
        // transformasi scale saja, area gulir tetap sama dengan ukuran stage.
        viewport.scrollLeft = start.scrollLeft - dx;
        viewport.scrollTop = start.scrollTop - dy;
        event.preventDefault();
        return true;
      }
      function pointerDown(event) {
        if (event.pointerType === 'mouse') {
          if (event.button !== 0 || isEditorObjectDrag(event)) return;
          if (kind === 'graph' || scale > 1.001
            || viewport.scrollWidth > viewport.clientWidth + 1
            || viewport.scrollHeight > viewport.clientHeight + 1) beginPan(event, 'mouse');
          return;
        }
        if (event.pointerType !== 'touch') return;
        activeTouchPoints[event.pointerId] = { clientX: event.clientX, clientY: event.clientY };
        var ids = Object.keys(activeTouchPoints);
        var pair = pointerPair();
        if (pair) {
          touchPan = null;
          pinchStartDistance = zoomDistance(pair);
          pinchStartScale = scale;
          ids.forEach(function (id) { try { viewport.setPointerCapture(Number(id)); } catch (e) {} });
          event.preventDefault();
          return;
        }
        if (!isEditorObjectDrag(event) && (kind === 'graph' || scale > 1.001)) {
          beginPan(event, 'touch');
          if (kind === 'graph') event.preventDefault();
        }
      }
      function pointerMove(event) {
        if (event.pointerType === 'mouse') {
          movePan(event, mousePan);
          return;
        }
        if (event.pointerType !== 'touch' || !Object.prototype.hasOwnProperty.call(activeTouchPoints, event.pointerId)) return;
        activeTouchPoints[event.pointerId] = { clientX: event.clientX, clientY: event.clientY };
        var pair = pointerPair();
        if (pair && pinchStartDistance) {
          event.preventDefault();
          setScale(pinchStartScale * zoomDistance(pair) / pinchStartDistance, zoomMidpoint(pair));
          return;
        }
        if (kind === 'graph' || scale > 1.001) movePan(event, touchPan);
      }
      function pointerEnd(event) {
        if (mousePan && mousePan.pointerId === event.pointerId) mousePan = null;
        if (Object.prototype.hasOwnProperty.call(activeTouchPoints, event.pointerId)) {
          delete activeTouchPoints[event.pointerId];
        }
        var ids = Object.keys(activeTouchPoints);
        if (ids.length < 2) pinchStartDistance = 0;
        if (ids.length === 1 && (kind === 'graph' || scale > 1.001)) {
          var remainingId = ids[0], remaining = activeTouchPoints[remainingId];
          touchPan = {
            pointerId: Number(remainingId),
            x: remaining.clientX,
            y: remaining.clientY,
            scrollLeft: viewport.scrollLeft,
            scrollTop: viewport.scrollTop,
            moved: false
          };
        } else if (!ids.length) touchPan = null;
        if (!mousePan && !touchPan) frame.classList.remove('is-panning');
      }
      viewport.addEventListener('pointerdown', pointerDown, { passive: false });
      viewport.addEventListener('pointermove', pointerMove, { passive: false });
      viewport.addEventListener('pointerup', pointerEnd, { passive: true });
      viewport.addEventListener('pointercancel', pointerEnd, { passive: true });
      viewport.addEventListener('lostpointercapture', pointerEnd, { passive: true });
    } else {
      /* Fallback browser lama: native scroll satu jari, pinch custom dua jari. */
      viewport.addEventListener('touchstart', function (event) {
        if (event.touches.length === 2) {
          pinchStartDistance = zoomDistance(event.touches);
          pinchStartScale = scale;
        }
      }, { passive: true });
      viewport.addEventListener('touchmove', function (event) {
        if (event.touches.length !== 2 || !pinchStartDistance) return;
        event.preventDefault();
        setScale(pinchStartScale * zoomDistance(event.touches) / pinchStartDistance, zoomMidpoint(event.touches));
      }, { passive: false });
      viewport.addEventListener('touchend', function (event) {
        if (event.touches.length < 2) pinchStartDistance = 0;
      }, { passive: true });
      viewport.addEventListener('touchcancel', function () { pinchStartDistance = 0; }, { passive: true });
    }

    measureBase();
    updateControls();
    if (typeof ResizeObserver !== 'undefined') {
      observer = new ResizeObserver(function () {
        if (scale !== 1 || !frame.isConnected) return;
        var width = viewport.clientWidth;
        var height = viewport.clientHeight;
        // Jangan mengukur ulang saat induk masih tersembunyi; tunggu sampai
        // viewport benar-benar memiliki lebar. Pantau tinggi juga, bukan lebar saja.
        if (width < 2) return;
        if (Math.abs(width - lastViewportWidth) < 2
          && Math.abs(height - lastViewportHeight) < 2) return;
        measureBase();
      });
      observer.observe(viewport);
    }
    zoomInstances.add({
      frame: frame,
      observer: observer,
      inkTools: inkTools,
      visualRoot: target,
      cleanup: function () {
        document.removeEventListener('fullscreenchange', onFullscreenChange);
        document.removeEventListener('webkitfullscreenchange', onFullscreenChange);
        document.removeEventListener('mozfullscreenchange', onFullscreenChange);
        document.removeEventListener('keydown', onFullscreenKeydown);
      }
    });
    syncFullscreenState();
  }

  function attachFunctionViewport(target) {
    if (!target || target.dataset.ngFunctionViewport === '1') return;
    var graph = target.__ngInteractiveGraph;
    if (!graph || ['fungsi','pertidaksamaan','koordinat'].indexOf(graph.jenis)<0) return;
    var isFunctionGraph = graph.jenis === 'fungsi';
    var defaultRanges = graphViewRanges(graph);
    var initial = {x:Array.isArray(graph.__viewX)?graph.__viewX.slice():defaultRanges.x.slice(),y:Array.isArray(graph.__viewY)?graph.__viewY.slice():defaultRanges.y.slice()};
    var view = { x: initial.x.slice(), y: initial.y.slice() };
    var initialSpanX = view.x[1] - view.x[0];
    var activePointers = Object.create(null);
    var navigationMode = '';
    var panStart = null;
    var pinchStart = null;

    var parent = target.parentNode;
    if (!parent) return;
    var frame = document.createElement('div');
    frame.className = 'ng-zoomable ng-zoomable-graph ng-zoomable-function';
    frame.dataset.ngFunctionViewport = '1';

    var toolbar = document.createElement('div');
    toolbar.className = 'ng-zoom-toolbar';
    toolbar.setAttribute('role', 'group');
    toolbar.setAttribute('aria-label', 'Kontrol tampilan grafik');

    var level = document.createElement('span');
    level.className = 'ng-zoom-level';
    level.setAttribute('aria-live', 'polite');
    level.setAttribute('aria-atomic', 'true');

    function makeButton(label, aria) {
      var button = document.createElement('button');
      button.type = 'button';
      button.className = 'ng-zoom-button';
      button.textContent = label;
      button.setAttribute('aria-label', aria);
      button.title = aria;
      return button;
    }
    var minus = makeButton('−', 'Perkecil skala grafik');
    var plus = makeButton('+', 'Perbesar skala grafik');
    var reset = makeButton('Reset', 'Kembalikan tampilan awal grafik');
    var fullscreen = makeButton('⛶', 'Buka grafik layar penuh');
    fullscreen.classList.add('ng-zoom-fullscreen');
    toolbar.appendChild(minus);
    toolbar.appendChild(level);
    toolbar.appendChild(plus);
    toolbar.appendChild(reset);
    toolbar.appendChild(fullscreen);

    var viewport = document.createElement('div');
    viewport.className = 'ng-zoom-viewport ng-function-viewport';
    viewport.tabIndex = 0;
    viewport.setAttribute('role', 'region');
    viewport.setAttribute('aria-label', 'Grafik interaktif. Gunakan roda mouse atau cubit dua jari untuk zoom, dan geser untuk menjelajahi bidang koordinat. Pada grafik fungsi, tahan kurva untuk membaca koordinat.');

    var stage = document.createElement('div');
    stage.className = 'ng-zoom-stage ng-function-stage';
    parent.insertBefore(frame, target);
    frame.appendChild(toolbar);
    frame.appendChild(viewport);
    viewport.appendChild(stage);
    stage.appendChild(target);
    target.style.width = '100%';
    target.style.height = 'auto';
    target.style.maxWidth = 'none';
    target.style.maxHeight = 'none';
    stage.style.width = '100%';
    stage.style.height = 'auto';
    stage.style.maxWidth = '100%';
    stage.style.margin = '0';
    viewport.style.overflow = 'hidden';

    function cloneForView() {
      var current = clone(graph);
      current.__viewX = view.x.slice();
      current.__viewY = view.y.slice();
      return current;
    }

    var inkTools = null;
    function renderPlot() {
      target.innerHTML = plotSvg(cloneForView());
      target.style.width = '100%';
      target.style.height = 'auto';
      var svg = target.querySelector('.ng-plot');
      if (svg && isFunctionGraph) attachFunctionReadout(svg, graph.fungsi, { x: view.x, y: view.y });
      typesetGraphMath(target);
      updateControls();
      if (inkTools) inkTools.sync();
    }

    if(!isFunctionGraph)target.__ngRefreshCoordinateViewport=function(nextGraph){graph=nextGraph;renderPlot();};

    function updateControls() {
      var percentage = Math.round((initialSpanX / (view.x[1] - view.x[0])) * 100);
      percentage = Math.max(1, Math.min(999999, percentage));
      level.textContent = percentage.toLocaleString('id-ID') + '%';
      minus.disabled = (view.x[1] - view.x[0]) >= 1e8;
      plus.disabled = (view.x[1] - view.x[0]) <= 1e-5;
      reset.disabled = Math.abs(view.x[0] - initial.x[0]) < 1e-8
        && Math.abs(view.x[1] - initial.x[1]) < 1e-8
        && Math.abs(view.y[0] - initial.y[0]) < 1e-8
        && Math.abs(view.y[1] - initial.y[1]) < 1e-8;
      frame.dataset.zoom = String(percentage);
    }

    function pointInPlot(clientX, clientY) {
      var svg = target.querySelector('.ng-plot');
      if (!svg) return { x: 0.5, y: 0.5 };
      var matrix = svg.getScreenCTM();
      var p;
      if (matrix && typeof svg.createSVGPoint === 'function') {
        p = svg.createSVGPoint();
        p.x = clientX;
        p.y = clientY;
        try { p = p.matrixTransform(matrix.inverse()); } catch (e) { p = null; }
      }
      if (!p) {
        var rect = svg.getBoundingClientRect();
        p = {
          x: (clientX - rect.left) * 760 / Math.max(1, rect.width),
          y: (clientY - rect.top) * 560 / Math.max(1, rect.height)
        };
      }
      return {
        x: Math.max(0, Math.min(1, (p.x - 64) / (760 - 64 - 26))),
        y: Math.max(0, Math.min(1, (p.y - 26) / (560 - 26 - 54)))
      };
    }

    function zoomAt(factor, normalizedX, normalizedY, baseView) {
      var source = baseView || view;
      var oldSpanX = source.x[1] - source.x[0];
      var oldSpanY = source.y[1] - source.y[0];
      var nextSpanX = Math.max(1e-5, Math.min(1e8, oldSpanX / factor));
      var nextSpanY = Math.max(1e-5, Math.min(1e8, oldSpanY / factor));
      var anchorX = source.x[0] + oldSpanX * normalizedX;
      var anchorY = source.y[1] - oldSpanY * normalizedY;
      var nextX0 = anchorX - nextSpanX * normalizedX;
      var nextY1 = anchorY + nextSpanY * normalizedY;
      view.x = [nextX0, nextX0 + nextSpanX];
      view.y = [nextY1 - nextSpanY, nextY1];
      renderPlot();
    }

    function zoomCenter(factor) {
      zoomAt(factor, 0.5, 0.5);
    }

    function panBy(dx, dy, startView, startClient) {
      var svg = target.querySelector('.ng-plot');
      if (!svg) return;
      var rect = svg.getBoundingClientRect();
      var plotPixelWidth = Math.max(1, rect.width * (670 / 760));
      var plotPixelHeight = Math.max(1, rect.height * (480 / 560));
      var spanX = startView.x[1] - startView.x[0];
      var spanY = startView.y[1] - startView.y[0];
      var shiftX = -dx / plotPixelWidth * spanX;
      var shiftY = dy / plotPixelHeight * spanY;
      view.x = [startView.x[0] + shiftX, startView.x[1] + shiftX];
      view.y = [startView.y[0] + shiftY, startView.y[1] + shiftY];
      renderPlot();
    }

    function isNearFunction(clientX, clientY) {
      var normalized = pointInPlot(clientX, clientY);
      var cursorY = normalized.y;
      var bestDistance = Infinity;
      var spanY = view.y[1] - view.y[0];
      var svg = target.querySelector('.ng-plot');
      var rect = svg ? svg.getBoundingClientRect() : { height: 390 };
      var plotHeightPixels = Math.max(1, rect.height * (320 / 390));
      if (!isFunctionGraph) return false;
      graph.fungsi.forEach(function (f) {
        var fn;
        try { fn = compileSafe(f.persamaan); } catch (e) { return; }
        var x = view.x[0] + normalized.x * (view.x[1] - view.x[0]);
        var y = fn(x);
        if (!Number.isFinite(y) || y < view.y[0] || y > view.y[1]) return;
        var expectedY = (view.y[1] - y) / spanY;
        bestDistance = Math.min(bestDistance, Math.abs(expectedY - cursorY) * plotHeightPixels);
      });
      return bestDistance <= 34;
    }

    function isCurveTarget(targetNode) {
      return !!(targetNode && targetNode.closest
        && targetNode.closest('.ng-curve,.ng-intersection-point,.ng-intersection-center,.ng-point,.ng-point-label,.ng-intersection-label'));
    }

    function pointerDown(event) {
      if (event.pointerType === 'mouse' && event.button !== 0) return;
      activePointers[event.pointerId] = { x: event.clientX, y: event.clientY };
      var pointerIds = Object.keys(activePointers);
      if (pointerIds.length >= 2) {
        var a = activePointers[pointerIds[0]], b = activePointers[pointerIds[1]];
        var dx = a.x - b.x, dy = a.y - b.y;
        var distance = Math.sqrt(dx * dx + dy * dy);
        var midpoint = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
        var normalized = pointInPlot(midpoint.x, midpoint.y);
        navigationMode = 'pinch';
        panStart = null;
        pinchStart = {
          distance: Math.max(1, distance),
          view: { x: view.x.slice(), y: view.y.slice() },
          normalized: normalized
        };
        pointerIds.forEach(function (id) {
          try { viewport.setPointerCapture(Number(id)); } catch (e) {}
        });
        event.preventDefault();
        return;
      }

      /* Klik pada kurva digunakan untuk membaca koordinat. Area kosong dapat digeser. */
      if (isFunctionGraph && (isCurveTarget(event.target) || isNearFunction(event.clientX, event.clientY))) {
        navigationMode = '';
        panStart = null;
        return;
      }
      navigationMode = 'pan';
      panStart = {
        pointerId: event.pointerId,
        x: event.clientX,
        y: event.clientY,
        view: { x: view.x.slice(), y: view.y.slice() }
      };
      try { viewport.setPointerCapture(event.pointerId); } catch (e) {}
      event.preventDefault();
    }

    function pointerMove(event) {
      if (!Object.prototype.hasOwnProperty.call(activePointers, event.pointerId)) return;
      activePointers[event.pointerId] = { x: event.clientX, y: event.clientY };
      var pointerIds = Object.keys(activePointers);
      if (navigationMode === 'pinch' && pointerIds.length >= 2 && pinchStart) {
        var a = activePointers[pointerIds[0]], b = activePointers[pointerIds[1]];
        var dx = a.x - b.x, dy = a.y - b.y;
        var distance = Math.max(1, Math.sqrt(dx * dx + dy * dy));
        zoomAt(distance / pinchStart.distance, pinchStart.normalized.x, pinchStart.normalized.y, pinchStart.view);
        event.preventDefault();
        return;
      }
      if (navigationMode === 'pan' && panStart && event.pointerId === panStart.pointerId) {
        panBy(event.clientX - panStart.x, event.clientY - panStart.y, panStart.view, panStart);
        event.preventDefault();
      }
    }

    function pointerEnd(event) {
      delete activePointers[event.pointerId];
      var pointerIds = Object.keys(activePointers);
      if (pointerIds.length < 2) pinchStart = null;
      if (!pointerIds.length) {
        navigationMode = '';
        panStart = null;
      }
    }

    minus.addEventListener('click', function () { zoomCenter(1 / 1.25); });
    plus.addEventListener('click', function () { zoomCenter(1.25); });
    reset.addEventListener('click', function () {
      view = { x: initial.x.slice(), y: initial.y.slice() };
      renderPlot();
    });

    viewport.addEventListener('wheel', function (event) {
      event.preventDefault();
      var delta = event.deltaY;
      if (event.deltaMode === 1) delta *= 16;
      else if (event.deltaMode === 2) delta *= viewport.clientHeight || 300;
      var factor = Math.exp(-delta * 0.0015);
      var normalized = pointInPlot(event.clientX, event.clientY);
      zoomAt(factor, normalized.x, normalized.y);
    }, { passive: false });

    viewport.addEventListener('pointerdown', pointerDown, { passive: false });
    viewport.addEventListener('pointermove', pointerMove, { passive: false });
    viewport.addEventListener('pointerup', pointerEnd, { passive: true });
    viewport.addEventListener('pointercancel', pointerEnd, { passive: true });
    viewport.addEventListener('lostpointercapture', pointerEnd, { passive: true });
    viewport.addEventListener('keydown', function (event) {
      if (event.key === '+' || event.key === '=') {
        event.preventDefault(); zoomCenter(1.25);
      } else if (event.key === '-') {
        event.preventDefault(); zoomCenter(1 / 1.25);
      } else if (event.key === '0') {
        event.preventDefault();
        view = { x: initial.x.slice(), y: initial.y.slice() };
        renderPlot();
      }
    });

    var wasFullscreen = false;
    function nativeFullscreenElement() {
      return document.fullscreenElement || document.webkitFullscreenElement || document.mozFullScreenElement || null;
    }
    function fullscreenActive() {
      return nativeFullscreenElement() === frame || frame.classList.contains('ng-fullscreen-fallback');
    }
    function syncFunctionFullscreen() {
      var active = fullscreenActive();
      fullscreen.textContent = active ? '×' : '⛶';
      fullscreen.setAttribute('aria-label', active ? 'Tutup layar penuh' : 'Buka grafik layar penuh');
      fullscreen.title = active ? 'Tutup layar penuh' : 'Buka grafik layar penuh';
      fullscreen.classList.toggle('is-active', active);
      if (inkTools) inkTools.setFullscreen(active);
      if (active !== wasFullscreen) {
        wasFullscreen = active;
        window.requestAnimationFrame(function () {
          if (inkTools) inkTools.sync();
          renderPlot();
        });
      }
    }
    function enterFunctionFullscreen() {
      var request = frame.requestFullscreen || frame.webkitRequestFullscreen || frame.mozRequestFullScreen || frame.msRequestFullscreen;
      if (!request) {
        frame.classList.add('ng-fullscreen-fallback');
        syncFunctionFullscreen();
        return;
      }
      try {
        var result = request.call(frame);
        if (result && typeof result.then === 'function') {
          result.then(syncFunctionFullscreen).catch(function () {
            if (nativeFullscreenElement() !== frame) frame.classList.add('ng-fullscreen-fallback');
            syncFunctionFullscreen();
          });
        } else window.setTimeout(syncFunctionFullscreen, 0);
      } catch (e) {
        if (nativeFullscreenElement() !== frame) frame.classList.add('ng-fullscreen-fallback');
        syncFunctionFullscreen();
      }
    }
    function exitFunctionFullscreen() {
      if (frame.classList.contains('ng-fullscreen-fallback')) {
        frame.classList.remove('ng-fullscreen-fallback');
        syncFunctionFullscreen();
        return;
      }
      var exit = document.exitFullscreen || document.webkitExitFullscreen || document.mozCancelFullScreen || document.msExitFullscreen;
      if (exit) {
        try {
          var result = exit.call(document);
          if (result && typeof result.catch === 'function') result.catch(syncFunctionFullscreen);
        } catch (e) { syncFunctionFullscreen(); }
      }
    }
    fullscreen.addEventListener('click', function () {
      if (fullscreenActive()) exitFunctionFullscreen();
      else enterFunctionFullscreen();
    });
    function onFunctionFullscreenChange() { syncFunctionFullscreen(); }
    function onFunctionFullscreenKeydown(event) {
      if (event.key === 'Escape' && frame.classList.contains('ng-fullscreen-fallback')) {
        frame.classList.remove('ng-fullscreen-fallback');
        syncFunctionFullscreen();
      }
    }
    document.addEventListener('fullscreenchange', onFunctionFullscreenChange);
    document.addEventListener('webkitfullscreenchange', onFunctionFullscreenChange);
    document.addEventListener('mozfullscreenchange', onFunctionFullscreenChange);
    document.addEventListener('keydown', onFunctionFullscreenKeydown);

    renderPlot();
    // Gunakan viewport yang sama dengan diagram umum agar area coret memenuhi
    // seluruh ruang kerja fullscreen, bukan terkurung ukuran plot SVG.
    inkTools = createInkTools(frame, viewport, target);
    syncFunctionFullscreen();
    target.dataset.ngFunctionViewport = '1';
    zoomInstances.add({
      frame: frame,
      visualRoot: target,
      inkTools: inkTools,
      observer: null,
      cleanup: function () {
        document.removeEventListener('fullscreenchange', onFunctionFullscreenChange);
        document.removeEventListener('webkitfullscreenchange', onFunctionFullscreenChange);
        document.removeEventListener('mozfullscreenchange', onFunctionFullscreenChange);
        document.removeEventListener('keydown', onFunctionFullscreenKeydown);
        if (inkTools) inkTools.destroy();
      }
    });
  }

  function enhanceZoom(root) {
    if (!root || !root.querySelectorAll) return;
    var images = [];
    if (root.matches && root.matches('.konten img')) images.push(root);
    images = images.concat(Array.prototype.slice.call(root.querySelectorAll('.konten img')));
    images.forEach(function (image) {
      if(image.closest&&image.closest('#kuis'))return;
      attachZoom(image, 'image');
    });

    var graphAreas = [];
    if (root.matches && root.matches('.ng-visualisasi .ng-canvas-wrap')) graphAreas.push(root);
    graphAreas = graphAreas.concat(Array.prototype.slice.call(root.querySelectorAll('.ng-visualisasi .ng-canvas-wrap')));
    graphAreas.forEach(function (area) {
      // Hanya kanvas bangun ruang 3D yang mempertahankan gestur native di soal.
      // Visual 2D dan grafik tidak dibungkus kontrol zoom, layar penuh, atau coretan.
      if(area.closest&&area.closest('#kuis'))return;
      // Tab Koordinat memakai navigasi koordinat; bidang 2D dan model 3D
      // memiliki gestur tersendiri agar kotak visual tidak pernah ikut bergeser.
      if (area.closest && area.closest('.mt-geometry-lab')) {
        if(area.__ngInteractiveGraph&&area.__ngInteractiveGraph.jenis==='koordinat')attachFunctionViewport(area);
        return;
      }
      if (area.__ngInteractiveGraph) attachFunctionViewport(area);
      else if (!area.querySelector('.ng-gagal')) attachZoom(area, 'graph');
    });
  }

  function attachFunctionReadout(svg, functions, ranges) {
    if (!svg || !Array.isArray(functions) || !functions.length || svg.dataset.ngReadoutAttached === '1') return;
    var NS = 'http://www.w3.org/2000/svg';
    var width = 680, height = 390, left = 58, right = 22, top = 22, bottom = 48;
    var x0 = Number(ranges.x[0]), x1 = Number(ranges.x[1]);
    var y0 = Number(ranges.y[0]), y1 = Number(ranges.y[1]);
    var plotWidth = width - left - right, plotHeight = height - top - bottom;
    var compiled = functions.map(function (f, index) {
      try {
        return { nama: f.nama || ('f' + (index + 1) + '(x)'), fn: compileSafe(f.persamaan) };
      } catch (e) { return null; }
    }).filter(Boolean);
    if (!compiled.length) return;

    function element(tag, attrs, className) {
      var el = document.createElementNS(NS, tag);
      Object.keys(attrs || {}).forEach(function (key) { el.setAttribute(key, attrs[key]); });
      if (className) el.setAttribute('class', className);
      return el;
    }

    var readout = element('g', { 'display': 'none', 'aria-hidden': 'true' }, 'ng-coordinate-readout');
    var guideX = element('line', {}, 'ng-coordinate-guide');
    var guideY = element('line', {}, 'ng-coordinate-guide');
    var marker = element('circle', { r: 7 }, 'ng-coordinate-marker');
    var center = element('circle', { r: 2.5 }, 'ng-coordinate-center');
    var label = element('text', { 'text-anchor': 'start' }, 'ng-coordinate-label');
    readout.appendChild(guideX);
    readout.appendChild(guideY);
    readout.appendChild(marker);
    readout.appendChild(center);
    readout.appendChild(label);
    svg.appendChild(readout);

    var draggingPointerId = null;
    var draggingFunction = null;
    var lastPointerType = '';

    function hideReadout() {
      readout.setAttribute('display', 'none');
      readout.setAttribute('aria-hidden', 'true');
    }

    function svgPointFromClient(clientX, clientY) {
      var matrix = svg.getScreenCTM();
      if (matrix && typeof svg.createSVGPoint === 'function') {
        var point = svg.createSVGPoint();
        point.x = clientX;
        point.y = clientY;
        try { return point.matrixTransform(matrix.inverse()); } catch (e) {}
      }
      var rect = svg.getBoundingClientRect();
      return {
        x: (clientX - rect.left) * width / Math.max(1, rect.width),
        y: (clientY - rect.top) * height / Math.max(1, rect.height)
      };
    }

    function nearestFunction(cursor, preferredFunction) {
      var clampedX = Math.max(left, Math.min(width - right, cursor.x));
      var x = x0 + (clampedX - left) / plotWidth * (x1 - x0);
      var candidates = preferredFunction ? [preferredFunction] : compiled;
      var best = null;
      candidates.forEach(function (candidate) {
        var y = candidate.fn(x);
        if (!Number.isFinite(y) || y < y0 || y > y1) return;
        var yPosition = top + (y1 - y) / (y1 - y0) * plotHeight;
        var distance = Math.abs(yPosition - cursor.y);
        if (!best || distance < best.distance) {
          best = { candidate: candidate, nama: candidate.nama, x: x, y: y, xPosition: clampedX, yPosition: yPosition, distance: distance };
        }
      });
      return best;
    }

    function renderCoordinate(best) {
      if (!best) {
        hideReadout();
        return false;
      }
      var labelText = best.nama + ': (' + fmt(best.x) + ', ' + fmt(best.y) + ')';
      var approxTextWidth = Math.min(250, Math.max(90, labelText.length * 6.5));
      var useEnd = best.xPosition + approxTextWidth + 18 > width - right;
      var labelX = useEnd ? best.xPosition - 10 : best.xPosition + 10;
      var labelY = best.yPosition < top + 24 ? best.yPosition + 22 : best.yPosition - 12;

      guideX.setAttribute('x1', best.xPosition);
      guideX.setAttribute('x2', best.xPosition);
      guideX.setAttribute('y1', top);
      guideX.setAttribute('y2', height - bottom);
      guideY.setAttribute('x1', left);
      guideY.setAttribute('x2', width - right);
      guideY.setAttribute('y1', best.yPosition);
      guideY.setAttribute('y2', best.yPosition);
      marker.setAttribute('cx', best.xPosition);
      marker.setAttribute('cy', best.yPosition);
      center.setAttribute('cx', best.xPosition);
      center.setAttribute('cy', best.yPosition);
      label.setAttribute('x', Math.max(left + 4, Math.min(width - right - 4, labelX)));
      label.setAttribute('y', labelY);
      label.setAttribute('text-anchor', useEnd ? 'end' : 'start');
      label.textContent = labelText;
      readout.setAttribute('display', 'inline');
      readout.setAttribute('aria-hidden', 'false');
      return true;
    }

    function startTracking(event) {
      if (event.defaultPrevented || draggingPointerId != null) return;
      if (event.pointerType === 'mouse' && event.button !== 0) return;
      var cursor = svgPointFromClient(event.clientX, event.clientY);
      if (cursor.x < left || cursor.x > width - right || cursor.y < top || cursor.y > height - bottom) return;
      var rect = svg.getBoundingClientRect();
      var yScale = rect.height / height;
      var best = nearestFunction(cursor, null);

      /* Awal drag harus dimulai dekat salah satu kurva agar fungsi yang dipilih jelas. */
      if (!best || best.distance * yScale > 34) return;
      draggingPointerId = event.pointerId;
      draggingFunction = best.candidate;
      lastPointerType = event.pointerType || '';
      renderCoordinate(best);
      if (typeof svg.setPointerCapture === 'function' && event.pointerId != null) {
        try { svg.setPointerCapture(event.pointerId); } catch (e) {}
      }
      if (event.pointerType === 'mouse') event.preventDefault();
    }

    function moveTracking(event) {
      if (draggingPointerId == null || event.pointerId !== draggingPointerId) return;
      var cursor = svgPointFromClient(event.clientX, event.clientY);
      /* Selama drag, kunci pada kurva yang pertama dipilih supaya tidak lompat
         ke fungsi lain ketika kedua kurva berdekatan atau berpotongan. */
      var best = nearestFunction(cursor, draggingFunction);
      renderCoordinate(best);
      if (event.pointerType === 'mouse') event.preventDefault();
    }

    function stopTracking(event) {
      if (draggingPointerId == null || (event.pointerId != null && event.pointerId !== draggingPointerId)) return;
      var pointerId = draggingPointerId;
      draggingPointerId = null;
      draggingFunction = null;
      if (typeof svg.releasePointerCapture === 'function' && pointerId != null) {
        try {
          if (svg.hasPointerCapture(pointerId)) svg.releasePointerCapture(pointerId);
        } catch (e) {}
      }
    }

    svg.addEventListener('pointerdown', startTracking);
    svg.addEventListener('pointermove', moveTracking);
    svg.addEventListener('pointerup', stopTracking);
    svg.addEventListener('pointercancel', stopTracking);
    svg.addEventListener('lostpointercapture', stopTracking);

    /* Fallback untuk klik keyboard/aksesibilitas dan browser tanpa pointer event. */
    svg.addEventListener('click', function (event) {
      if (event.defaultPrevented || event.detail !== 0 || draggingPointerId != null) return;
      var cursor = svgPointFromClient(event.clientX, event.clientY);
      if (cursor.x < left || cursor.x > width - right || cursor.y < top || cursor.y > height - bottom) {
        hideReadout();
        return;
      }
      var best = nearestFunction(cursor, null);
      var rect = svg.getBoundingClientRect();
      if (!best || best.distance * (rect.height / height) > 34) {
        hideReadout();
        return;
      }
      renderCoordinate(best);
    });

    svg.dataset.ngReadoutAttached = '1';
    svg.style.cursor = 'crosshair';
    svg.style.touchAction = 'none';
    svg.setAttribute('aria-label', (svg.getAttribute('aria-label') || 'Grafik fungsi') + '. Tahan klik kiri atau sentuh kurva, lalu geser untuk membaca koordinat secara langsung.');
  }

  function attachStudentGraphZoomOnly(target, graph) {
    if(!target||target.dataset.ngStudentGraphZoom==='1')return;
    if(!graph||['fungsi','pertidaksamaan','koordinat'].indexOf(graph.jenis)<0)return;
    target.dataset.ngStudentGraphZoom='1';
    target.classList.add('ng-student-graph-zoom');
    target.tabIndex=0;
    target.setAttribute('role','group');
    target.setAttribute('aria-label','Grafik interaktif. Seret untuk menggeser bidang, gunakan roda gulir untuk zoom, atau cubit dua jari pada layar sentuh.');
    target.style.height='auto';
    target.style.minHeight='0';
    target.style.overflow='visible';
    target.style.touchAction='none';

    var defaults=graphViewRanges(graph);
    var view={
      x:Array.isArray(graph.__viewX)?graph.__viewX.slice():defaults.x.slice(),
      y:Array.isArray(graph.__viewY)?graph.__viewY.slice():defaults.y.slice()
    };
    var MIN_SPAN=1e-5,MAX_SPAN=1e8;
    var activePointers=Object.create(null);
    var navigationMode='';
    var panStart=null;
    var pinchStart=null;

    function copyView(source){return{x:source.x.slice(),y:source.y.slice()};}
    function graphForView(){
      var next=clone(graph);
      next.__viewX=view.x.slice();
      next.__viewY=view.y.slice();
      return next;
    }
    function render(){
      target.innerHTML=plotSvg(graphForView());
      var svg=target.querySelector('.ng-plot');
      if(svg){
        svg.setAttribute('aria-label',(graph.judul||'Grafik koordinat')+'. Skala sumbu X dan Y berubah mengikuti zoom dan pergeseran bidang.');
        svg.setAttribute('focusable','false');
      }
      typesetGraphMath(target);
    }
    function plotMetrics(){
      var svg=target.querySelector('.ng-plot');
      if(!svg)return null;
      var rect=svg.getBoundingClientRect();
      if(!rect.width||!rect.height)return null;
      return{
        rect:rect,
        left:rect.width*(64/760),
        width:rect.width*(670/760),
        top:rect.height*(26/560),
        height:rect.height*(480/560)
      };
    }
    function normalizedPoint(clientX,clientY){
      var m=plotMetrics();
      if(!m)return{x:.5,y:.5};
      return{
        x:Math.max(0,Math.min(1,(clientX-m.rect.left-m.left)/Math.max(1,m.width))),
        y:Math.max(0,Math.min(1,(clientY-m.rect.top-m.top)/Math.max(1,m.height)))
      };
    }
    function zoomFrom(source,factor,nx,ny){
      if(!Number.isFinite(factor)||factor<=0)return;
      var oldX=source.x[1]-source.x[0],oldY=source.y[1]-source.y[0];
      var spanX=Math.max(MIN_SPAN,Math.min(MAX_SPAN,oldX/factor));
      var spanY=Math.max(MIN_SPAN,Math.min(MAX_SPAN,oldY/factor));
      var anchorX=source.x[0]+oldX*nx;
      var anchorY=source.y[1]-oldY*ny;
      var left=anchorX-spanX*nx;
      var top=anchorY+spanY*ny;
      view={x:[left,left+spanX],y:[top-spanY,top]};
      render();
    }
    function zoomAt(factor,nx,ny){zoomFrom(view,factor,nx,ny);}
    function zoomCenter(factor){zoomAt(factor,.5,.5);}
    function panFrom(source,dx,dy){
      var m=plotMetrics();
      if(!m)return;
      var spanX=source.x[1]-source.x[0],spanY=source.y[1]-source.y[0];
      var shiftX=-dx/Math.max(1,m.width)*spanX;
      var shiftY=dy/Math.max(1,m.height)*spanY;
      view={
        x:[source.x[0]+shiftX,source.x[1]+shiftX],
        y:[source.y[0]+shiftY,source.y[1]+shiftY]
      };
      render();
    }
    function zoomByWheel(event){
      if(!event.cancelable)return;
      event.preventDefault();
      var delta=event.deltaY;
      if(event.deltaMode===1)delta*=16;
      else if(event.deltaMode===2)delta*=target.clientHeight||300;
      var point=normalizedPoint(event.clientX,event.clientY);
      zoomAt(Math.exp(-delta*.0015),point.x,point.y);
    }
    target.addEventListener('wheel',zoomByWheel,{passive:false});

    function pointerPair(){
      var ids=Object.keys(activePointers);
      if(ids.length<2)return null;
      var a=activePointers[ids[0]],b=activePointers[ids[1]];
      var dx=a.x-b.x,dy=a.y-b.y;
      return{
        ids:ids.slice(0,2),
        distance:Math.max(1,Math.sqrt(dx*dx+dy*dy)),
        x:(a.x+b.x)/2,
        y:(a.y+b.y)/2
      };
    }
    function capturePointer(event){
      try{target.setPointerCapture(event.pointerId);}catch(ignore){}
    }
    function pointerDown(event){
      if(event.pointerType==='mouse'&&event.button!==0)return;
      activePointers[event.pointerId]={x:event.clientX,y:event.clientY};
      capturePointer(event);
      var ids=Object.keys(activePointers);
      if(ids.length>=2){
        var pair=pointerPair(),point=normalizedPoint(pair.x,pair.y);
        navigationMode='pinch';
        panStart=null;
        pinchStart={
          distance:pair.distance,
          view:copyView(view),
          point:point,
          ids:pair.ids
        };
      }else{
        navigationMode='pan';
        panStart={
          pointerId:event.pointerId,
          x:event.clientX,
          y:event.clientY,
          view:copyView(view)
        };
      }
      target.classList.add('is-panning');
      if(event.cancelable)event.preventDefault();
    }
    function pointerMove(event){
      if(!Object.prototype.hasOwnProperty.call(activePointers,event.pointerId))return;
      activePointers[event.pointerId]={x:event.clientX,y:event.clientY};
      if(navigationMode==='pinch'&&pinchStart){
        var pair=pointerPair();
        if(!pair)return;
        zoomFrom(pinchStart.view,pair.distance/pinchStart.distance,pinchStart.point.x,pinchStart.point.y);
        if(event.cancelable)event.preventDefault();
        return;
      }
      if(navigationMode==='pan'&&panStart&&event.pointerId===panStart.pointerId){
        panFrom(panStart.view,event.clientX-panStart.x,event.clientY-panStart.y);
        if(event.cancelable)event.preventDefault();
      }
    }
    function pointerEnd(event){
      delete activePointers[event.pointerId];
      var ids=Object.keys(activePointers);
      if(ids.length===0){
        navigationMode='';
        panStart=null;
        pinchStart=null;
        target.classList.remove('is-panning');
        return;
      }
      if(ids.length===1){
        var remainingId=ids[0],point=activePointers[remainingId];
        navigationMode='pan';
        pinchStart=null;
        panStart={
          pointerId:Number(remainingId),
          x:point.x,
          y:point.y,
          view:copyView(view)
        };
        target.classList.add('is-panning');
        return;
      }
      var pair=pointerPair();
      if(pair){
        navigationMode='pinch';
        panStart=null;
        pinchStart={
          distance:pair.distance,
          view:copyView(view),
          point:normalizedPoint(pair.x,pair.y),
          ids:pair.ids
        };
      }
    }

    target.addEventListener('pointerdown',pointerDown,{passive:false});
    target.addEventListener('pointermove',pointerMove,{passive:false});
    target.addEventListener('pointerup',pointerEnd,{passive:true});
    target.addEventListener('pointercancel',pointerEnd,{passive:true});
    target.addEventListener('lostpointercapture',pointerEnd,{passive:true});
    target.addEventListener('keydown',function(event){
      if(event.key==='+'||event.key==='='){event.preventDefault();zoomCenter(1.25);}
      else if(event.key==='-'){event.preventDefault();zoomCenter(1/1.25);}
    });
    render();
  }

  function drawGraph(node, g) {
    var title = g.judul ? '<div class="ng-visual-title">' + esc(g.judul) + '</div>' : '';
    node.classList.add('ng-visualisasi');
    node.__ngUpdateGeometryGraph=null;
    node.innerHTML = title + '<div class="ng-canvas-wrap"></div>';
    var box = node.querySelector('.ng-canvas-wrap');
    var studentQuestion=!!(node.closest&&node.closest('#kuis'));
    if (g.jenis === 'bangun_ruang') {
      var editorPreview=!!(editorRoot&&node.closest&&node.closest('#ng-preview'));
      node.__ngUpdateGeometryGraph=drawSolidGeometry(box,g,editorPreview,!!g.labControls,studentQuestion);
    } else if (g.jenis === 'bangun_datar') {
      if(studentQuestion) drawPlanarGeometry(box,g,true);
      else node.__ngUpdateGeometryGraph=drawPlanarGeometry(box,g,false);
    } else if (g.jenis === 'geometry_scene') {
      var geometryEditorPreview=!!(editorRoot&&node.closest&&node.closest('#ng-preview'));
      drawGeometryScene(box,g,geometryEditorPreview,false,false);
      if(studentQuestion){box.style.height='auto';box.style.minHeight='0';box.style.overflow='visible';}
    } else if (['bar', 'line', 'pie'].indexOf(g.jenis) >= 0) {
      drawChart(box, g, studentQuestion);
    } else {
      try {
        box.innerHTML = plotSvg(g);
        if(studentQuestion){
          box.style.height='auto';box.style.minHeight='0';box.style.overflow='visible';
          attachStudentGraphZoomOnly(box,g);
        }
        if (!studentQuestion && (g.jenis === 'fungsi' || g.jenis === 'pertidaksamaan' || g.jenis === 'koordinat')) box.__ngInteractiveGraph = g;
        if (!studentQuestion && g.jenis === 'koordinat') {
          node.__ngUpdateGeometryGraph=function(nextGraph){
            box.__ngInteractiveGraph=nextGraph;
            if(box.dataset.ngFunctionViewport==='1'&&typeof box.__ngRefreshCoordinateViewport==='function')box.__ngRefreshCoordinateViewport(nextGraph);
            else box.innerHTML=plotSvg(nextGraph);
            return true;
          };
        }
      } catch (e) { box.innerHTML = '<div class="ng-gagal">Grafik tidak dapat dirender: ' + esc(e.message) + '</div>'; }
    }
    typesetGraphMath(box);
  }
  function renderAll(root) {
    destroyDisconnected();
    if (!root) return;
    var nodes = [];
    if (root.matches && root.matches('[data-ng-graph]')) nodes.push(root);
    if (root.querySelectorAll) nodes = nodes.concat(Array.prototype.slice.call(root.querySelectorAll('[data-ng-graph]')));
    nodes.forEach(function (node) {
      if (node.dataset.ngRendered === '1') return;
      try {
        var g = normalize(JSON.parse(decodeURIComponent(node.getAttribute('data-ng-graph'))));
        var err = validation(g);
        if (err) node.innerHTML = '<div class="ng-gagal">Konfigurasi grafik tidak valid: ' + esc(err) + '</div>';
        else drawGraph(node, g);
      } catch (e) {
        node.innerHTML = '<div class="ng-gagal">Grafik tidak dapat dimuat: ' + esc(e.message) + '</div>';
      }
      node.dataset.ngRendered = '1';
    });
    enhanceZoom(root);
  }

  function field(label, key, value, type, placeholder, hint) {
    return '<label class="ng-field"><span>' + esc(label) + '</span><input class="input" type="' + (type || 'text') + '"' + (type === 'number' ? ' step="any"' : '') + ' data-ng-field="' + esc(key) + '" value="' + esc(value == null ? '' : value) + '" placeholder="' + esc(placeholder || '') + '">' + (hint ? '<small>' + esc(hint) + '</small>' : '') + '</label>';
  }
  function rowButton(action, index, label) {
    return '<button type="button" class="btn btn-secondary btn-kecil" data-ng-action="' + action + '" data-index="' + index + '">' + esc(label || 'Hapus') + '</button>';
  }
  function rowInputs(rows, kind) {
    return rows.map(function (r, i) {
      if (kind === 'bar') return '<div class="ng-data-row ng-bar-row" data-ng-row="bar" data-index="' + i + '"><label><span>Nama kategori</span><input class="input" data-ng-key="nama" value="' + esc(r.nama) + '"></label><label><span>Nilai</span><input class="input" type="number" step="any" data-ng-key="nilai" value="' + esc(r.nilai) + '"></label><label class="ng-bar-color"><span>Warna batang</span><input class="input ng-color-input" type="color" data-ng-key="warna" value="' + esc(/^#[0-9a-f]{6}$/i.test(r.warna || '') ? r.warna : paletteColor(i)) + '"></label>' + rowButton('remove-bar', i, 'Hapus') + '</div>';
      if (kind === 'pie') return '<div class="ng-data-row" data-ng-row="pie" data-index="' + i + '"><label><span>Nama kategori</span><input class="input" data-ng-key="nama" value="' + esc(r.nama) + '"></label><label><span>Nilai</span><input class="input" type="number" step="any" data-ng-key="nilai" value="' + esc(r.nilai) + '"></label>' + rowButton('remove-pie', i, 'Hapus') + '</div>';
      if (kind === 'line-category') return '<div class="ng-data-row ng-category-row" data-ng-row="' + kind + '" data-index="' + i + '"><label><span>Kategori / titik X</span><input class="input" data-ng-key="nama" value="' + esc(r) + '"></label>' + rowButton('remove-category', i, 'Hapus') + '</div>';
      if (kind === 'line-dataset') return '<div class="ng-data-row ng-dataset-row" data-ng-row="' + kind + '" data-index="' + i + '"><label><span>Nama dataset</span><input class="input" data-ng-key="nama" value="' + esc(r.nama) + '"></label><label><span>Nilai (urut sesuai kategori, pisahkan dengan koma)</span><input class="input" data-ng-key="nilaiText" value="' + esc(r.nilai.join(', ')) + '"></label>' + rowButton('remove-dataset', i, 'Hapus') + '</div>';
      if (kind === 'fungsi') return '<div class="ng-data-row ng-function-row" data-ng-row="' + kind + '" data-index="' + i + '"><label><span>Nama kurva</span><input class="input" data-ng-key="nama" value="' + esc(r.nama) + '"></label><label><span>Persamaan y =</span><input class="input" data-ng-key="persamaan" value="' + esc(r.persamaan) + '" placeholder="2*x + 3"></label>' + rowButton('remove-fungsi', i, 'Hapus') + '</div>';
      return '<div class="ng-data-row ng-point-row" data-ng-row="titik" data-index="' + i + '"><label><span>Nama titik</span><input class="input" data-ng-key="nama" value="' + esc(r.nama) + '"></label><label><span>X</span><input class="input" type="number" step="any" data-ng-key="x" value="' + esc(r.x) + '"></label><label><span>Y</span><input class="input" type="number" step="any" data-ng-key="y" value="' + esc(r.y) + '"></label>' + rowButton('remove-titik', i, 'Hapus') + '</div>';
    }).join('');
  }
  function renderControls(g, type) {
    var html = field('Judul grafik', 'judul', g.judul || '');
    if (g.jenis === 'geometry_scene') {
      var geoTools=[['point','+ Titik'],['segment','+ Garis'],['line','+ Garis lurus'],['ray','+ Sinar'],['circle','+ Lingkaran'],['rectangle','+ Persegi panjang'],['triangle','+ Segitiga'],['text','+ Teks']];
      html+='<p class="ng-help">Pilih objek di kanvas untuk memindahkannya. Tarik gagang sudut untuk mengubah ukuran. Klik dua kali objek untuk mengedit label.</p><div class="ng-geometry-tools">'+geoTools.map(function(t){return '<button type="button" class="btn btn-secondary btn-kecil" data-ng-action="geo-add-'+t[0]+'">'+t[1]+'</button>';}).join('')+'</div>';
      var selected=(g.objects||[]).filter(function(o){return String(o.id)===String(g.selectedId);})[0];
      if(selected){
        html+='<div class="ng-subtitle">Objek terpilih · '+esc(selected.type)+'</div><div class="ng-grid-fields">';
        html+='<label class="ng-field"><span>Label / teks</span><input class="input" data-ng-geo-prop="label" maxlength="60" value="'+esc(selected.label||'')+'"></label>';
        html+='<label class="ng-field"><span>Warna garis / teks</span><input class="input ng-color-input" type="color" data-ng-geo-prop="stroke" value="'+esc(/^#[0-9a-f]{6}$/i.test(selected.stroke||'')?selected.stroke:'#2456a6')+'"></label>';
        html+='<label class="ng-field"><span>Warna isi</span><input class="input ng-color-input" type="color" data-ng-geo-prop="fill" value="'+esc(/^#[0-9a-f]{6}$/i.test(selected.fill||'')?selected.fill:'#ffffff')+'"></label>';
        html+='<label class="ng-field"><span>Ukuran teks</span><input class="input" type="number" min="10" max="64" data-ng-geo-prop="size" value="'+number(selected.size,20)+'"></label></div>';
        html+='<div class="ng-grid-fields">'+field('Posisi X','geo-x',number(selected.x,0),'number')+field('Posisi Y','geo-y',number(selected.y,0),'number')+field('Lebar','geo-w',number(selected.w,120),'number')+field('Tinggi','geo-h',number(selected.h,90),'number')+'</div>';
        html+='<button type="button" class="btn btn-secondary btn-kecil" data-ng-action="geo-remove-selected">Hapus objek terpilih</button>';
      }else html+='<p class="ng-help">Belum ada objek dipilih. Tambahkan objek atau pilih langsung dari kanvas.</p>';
      html+='<p class="ng-help">Kanvas menggunakan bidang 1.000 × 620 satuan. Data objek disimpan di dalam konfigurasi visualisasi soal.</p>';
    } else if (g.jenis === 'bangun_datar') {
      var opts=[['persegi','Persegi'],['persegi_panjang','Persegi panjang'],['segitiga_sama_sisi','Segitiga sama sisi'],['segitiga_siku_siku','Segitiga siku-siku'],['segitiga_sama_kaki','Segitiga sama kaki'],['jajar_genjang','Jajar genjang'],['belah_ketupat','Belah ketupat'],['trapesium','Trapesium'],['layang_layang','Layang-layang'],['lingkaran','Lingkaran'],['setengah_lingkaran','Setengah lingkaran']];
      html+='<label class="ng-field"><span>Jenis bangun datar</span><select class="input" data-ng-field="bentuk">'+opts.map(function(o){return '<option value="'+o[0]+'" '+(g.bentuk===o[0]?'selected':'')+'>'+o[1]+'</option>';}).join('')+'</select></label>';
      if(['persegi','segitiga_sama_sisi'].indexOf(g.bentuk)>=0)html+=field('Panjang sisi','sisi',g.sisi,'number');else if(g.bentuk==='persegi_panjang')html+='<div class="ng-grid-fields">'+field('Panjang','panjang',g.panjang,'number')+field('Lebar','lebar',g.lebar,'number')+'</div>';else if(['lingkaran','setengah_lingkaran'].indexOf(g.bentuk)>=0)html+=field('Jari-jari','jariJari',g.jariJari,'number');else if(g.bentuk==='belah_ketupat'||g.bentuk==='layang_layang')html+='<div class="ng-grid-fields">'+field('Sisi','sisi',g.sisi,'number')+field('Diagonal','diagonal',g.diagonal,'number')+'</div>';else html+='<div class="ng-grid-fields">'+field('Alas','alas',g.alas,'number')+field('Tinggi','tinggi',g.tinggi,'number')+field('Sisi miring','sisi',g.sisi,'number')+'</div>';
      html+='<label class="ng-check"><input type="checkbox" data-ng-field="labelUkuran" '+(g.labelUkuran!==false?'checked':'')+'> Tampilkan ukuran di sisi</label><label class="ng-check"><input type="checkbox" data-ng-field="tandaKongruen" '+(g.tandaKongruen!==false?'checked':'')+'> Tampilkan tanda kongruen</label>';
      var planarVertexCount=['lingkaran','setengah_lingkaran'].indexOf(g.bentuk)>=0?0:((g.bentuk==='segitiga_sama_sisi'||g.bentuk.indexOf('segitiga_')===0)?3:4);
      if(planarVertexCount){
        html+='<label class="ng-check"><input type="checkbox" data-ng-field="labelTitik2D" '+(g.labelTitik2D!==false?'checked':'')+'> Tampilkan huruf titik sudut</label><div class="ng-subtitle">Nama setiap titik sudut</div><div class="ng-grid-fields ng-vertex-labels">';
        for(var pi=0;pi<planarVertexCount;pi++){var planarDefault=String.fromCharCode(65+pi),planarName=Array.isArray(g.namaTitik2D)&&g.namaTitik2D[pi]!=null?g.namaTitik2D[pi]:planarDefault;html+='<label class="ng-field"><span>Titik '+planarDefault+'</span><input class="input" maxlength="8" data-ng-vertex2d-index="'+pi+'" value="'+esc(planarName)+'" placeholder="'+planarDefault+'"></label>';}
        html+='</div>';
      }
      html+='<p class="ng-help">Huruf titik sudut dapat diubah atau disembunyikan. Label mengikuti posisi setiap sudut bangun.</p>';
    } else if (g.jenis === 'bangun_ruang') {
      var options = [['kubus','Kubus'],['balok','Balok'],['prisma_segitiga','Prisma segitiga'],['prisma_segi_lima','Prisma segi lima'],['prisma_segi_enam','Prisma segi enam'],['prisma_segi_tujuh','Prisma segi tujuh'],['prisma_segi_delapan','Prisma segi delapan'],['prisma_segi_sepuluh','Prisma segi sepuluh'],['limas_segitiga','Limas segitiga'],['limas_segiempat','Limas segiempat'],['limas_segi_lima','Limas segi lima'],['limas_segi_enam','Limas segi enam'],['limas_segi_tujuh','Limas segi tujuh'],['limas_segi_delapan','Limas segi delapan'],['limas_segi_sepuluh','Limas segi sepuluh'],['limas_segi_duabelas','Limas segi dua belas'],['tabung','Tabung'],['kerucut','Kerucut'],['bola','Bola'],['komposit','Model gabungan 3D']];
      html += '<label class="ng-field"><span>Jenis bangun ruang</span><select class="input" data-ng-field="bentuk">' + options.map(function(o){return '<option value="'+o[0]+'" '+(g.bentuk===o[0]?'selected':'')+'>'+o[1]+'</option>';}).join('') + '</select></label>';
      if(g.bentuk==='kubus')html+=field('Panjang rusuk (s)','sisi',g.sisi,'number','5','Semua rusuk kubus sama panjang.');
      else if(g.bentuk==='balok')html+='<div class="ng-grid-fields">'+field('Panjang (p)','panjang',g.panjang,'number')+field('Lebar (l)','lebar',g.lebar,'number')+field('Tinggi (t)','tinggi',g.tinggi,'number')+'</div>';
      else if(g.bentuk==='prisma_segitiga')html+='<div class="ng-grid-fields">'+field('Alas segitiga','alas',g.alas,'number')+field('Tinggi segitiga','tinggiAlas',g.tinggiAlas,'number')+field('Panjang prisma','panjangPrisma',g.panjangPrisma,'number')+'</div>';
      else if(g.bentuk==='limas_segiempat')html+='<div class="ng-grid-fields">'+field('Panjang alas','panjangAlas',g.panjangAlas,'number')+field('Lebar alas','lebarAlas',g.lebarAlas,'number')+field('Tinggi limas','tinggi',g.tinggi,'number')+'</div>';
      else if(g.bentuk==='limas_segitiga')html+='<div class="ng-grid-fields">'+field('Jari-jari alas (r)','jariJari',g.jariJari,'number')+field('Tinggi limas (t)','tinggi',g.tinggi,'number')+'</div>';
      else if(g.bentuk.indexOf('prisma_segi_')===0||g.bentuk.indexOf('limas_segi_')===0)html+='<div class="ng-grid-fields">'+field('Jari-jari alas','jariJari',g.jariJari,'number')+field('Tinggi','tinggi',g.tinggi,'number')+(g.bentuk.indexOf('prisma_')===0?field('Panjang prisma','panjangPrisma',g.panjangPrisma,'number'):'')+'</div>';
      else if(g.bentuk==='tabung'||g.bentuk==='kerucut')html+='<div class="ng-grid-fields">'+field('Jari-jari (r)','jariJari',g.jariJari,'number')+field('Tinggi (t)','tinggi',g.tinggi,'number')+'</div>';
      else if(g.bentuk==='komposit'){
        var components=Array.isArray(g.komponen3D)?g.komponen3D:[];
        var componentShapes=[['bola','Bola / elipsoid'],['tabung','Tabung / silinder'],['kerucut','Kerucut'],['balok','Balok']];
        html+='<div class="ng-subtitle">Susun objek dari bangun ruang</div><p class="ng-help">Setiap komponen adalah bangun ruang 3D yang dapat dipindah, diputar, dan diubah skalanya. Bola dapat dibuat menjadi elipsoid dengan skala X, Y, Z yang berbeda.</p>';
        components.forEach(function(part,index){
          var pos=part.posisi||[0,0,0],scale=part.skala||[1,1,1],rot=part.rotasi||[0,0,0];
          html+='<div class="ng-smart-dimension-row" data-ng-component-row="'+index+'"><div class="ng-smart-dimension-head"><strong>Komponen '+(index+1)+'</strong>'+rowButton('remove-component',index,'Hapus')+'</div>';
          html+='<label class="ng-field"><span>Bangun ruang</span><select class="input" data-ng-component-key="bentuk">'+componentShapes.map(function(option){return '<option value="'+option[0]+'" '+(part.bentuk===option[0]?'selected':'')+'>'+option[1]+'</option>';}).join('')+'</select></label>';
          html+='<div class="ng-grid-fields">';
          ['X','Y','Z'].forEach(function(axis,i){html+='<label class="ng-field"><span>Posisi '+axis+'</span><input class="input" type="number" step="any" data-ng-component-key="pos'+axis+'" value="'+number(pos[i],0)+'"></label>';});
          html+='</div><div class="ng-grid-fields">';
          ['X','Y','Z'].forEach(function(axis,i){html+='<label class="ng-field"><span>Skala '+axis+'</span><input class="input" type="number" step="any" min="0.01" data-ng-component-key="scale'+axis+'" value="'+number(scale[i],1)+'"></label>';});
          html+='</div><div class="ng-grid-fields">';
          ['X','Y','Z'].forEach(function(axis,i){html+='<label class="ng-field"><span>Rotasi '+axis+' (°)</span><input class="input" type="number" step="any" data-ng-component-key="rot'+axis+'" value="'+number(rot[i],0)+'"></label>';});
          html+='</div><label class="ng-field"><span>Warna komponen</span><input class="input ng-color-input" type="color" data-ng-component-key="warna" value="'+(validSolidColor(part.warna)?part.warna:'#8a8175')+'"></label></div>';
        });
        html+='<div class="ng-geometry-tools"><button type="button" class="btn btn-secondary btn-kecil" data-ng-action="add-component-bola">+ Bola</button><button type="button" class="btn btn-secondary btn-kecil" data-ng-action="add-component-tabung">+ Tabung</button><button type="button" class="btn btn-secondary btn-kecil" data-ng-action="add-component-kerucut">+ Kerucut</button><button type="button" class="btn btn-secondary btn-kecil" data-ng-action="add-component-balok">+ Balok</button></div>';
      } else html+=field('Jari-jari (r)','jariJari',g.jariJari,'number');
      html+='<label class="ng-check"><input type="checkbox" data-ng-field="labelUkuran" '+(g.labelUkuran!==false?'checked':'')+'> Tampilkan keterangan ukuran</label>';
      var solidVertexCount=solidGeometry(g).vertices.length,solidHasNamedVertices=['kubus','balok','prisma_segitiga','prisma_segi_lima','prisma_segi_enam','prisma_segi_tujuh','prisma_segi_delapan','prisma_segi_sepuluh','prisma_segi_duabelas','limas_segitiga','limas_segiempat','limas_segi_lima','limas_segi_enam','limas_segi_tujuh','limas_segi_delapan','limas_segi_sepuluh','limas_segi_duabelas'].indexOf(g.bentuk)>=0;
      if(solidHasNamedVertices){
        html+='<label class="ng-check"><input type="checkbox" data-ng-field="labelTitik" '+(g.labelTitik!==false?'checked':'')+'> Tampilkan huruf titik sudut</label><div class="ng-subtitle">Nama setiap titik sudut</div><div class="ng-grid-fields ng-vertex-labels">';
        for(var vi=0;vi<solidVertexCount;vi++){var defaultVertexName=String.fromCharCode(65+vi),vertexName=Array.isArray(g.namaTitik)&&g.namaTitik[vi]!=null?g.namaTitik[vi]:defaultVertexName;html+='<label class="ng-field"><span>Titik '+defaultVertexName+'</span><input class="input" maxlength="8" data-ng-vertex-index="'+vi+'" value="'+esc(vertexName)+'" placeholder="'+defaultVertexName+'"></label>';}
        html+='</div>';
      }
      var solidGeoForEditor=solidGeometry(g),solidNames=solidVertexNames(g,solidGeoForEditor.vertices.length);
      var selectedEdge=Number.isInteger(Number(g.rusukTerpilih))?Number(g.rusukTerpilih):0;
      if(selectedEdge<0||selectedEdge>=solidGeoForEditor.edges.length)selectedEdge=0;
      var selectedFace=Number.isInteger(Number(g.sisiTerpilih))?Number(g.sisiTerpilih):0;
      if(selectedFace<0||selectedFace>=solidGeoForEditor.faces.length)selectedFace=0;
      // Simpan indeks aktif pada draft agar perubahan dropdown tidak salah
      // menerapkan warna kontrol lama ke komponen yang baru dipilih.
      g.rusukTerpilih=selectedEdge;
      g.sisiTerpilih=selectedFace;
      var edgeOptions=g.bentuk==='komposit'?'':solidGeoForEditor.edges.map(function(edge,index){return '<option value="'+index+'" '+(index===selectedEdge?'selected':'')+'>'+esc(solidEdgeLabel(g,edge,index,solidNames))+'</option>';}).join('');
      var faceOptions=g.bentuk==='komposit'?'':solidGeoForEditor.faces.map(function(face,index){return '<option value="'+index+'" '+(index===selectedFace?'selected':'')+'>'+esc(solidFaceLabel(g,face,index,solidNames))+'</option>';}).join('');
      var edgeColor=g.warnaRusuk&&validSolidColor(g.warnaRusuk[selectedEdge])?g.warnaRusuk[selectedEdge]:'#2456a6';
      var faceColor=g.warnaSisi&&validSolidColor(g.warnaSisi[selectedFace])?g.warnaSisi[selectedFace]:'#dbeafe';
      var faceOpacity=g.opasitasSisi&&validSolidOpacity(g.opasitasSisi[selectedFace])?Number(g.opasitasSisi[selectedFace]):100;
      var hiddenCurrent=Array.isArray(g.sisiTersembunyi)&&g.sisiTersembunyi.map(Number).indexOf(selectedFace)>=0;
      var helperPoints=Array.isArray(g.titikBantu3D)?g.titikBantu3D:[];
      var semanticMeasureVertices=['kubus','balok','prisma_segitiga','prisma_segi_lima','prisma_segi_enam','prisma_segi_tujuh','prisma_segi_delapan','prisma_segi_sepuluh','prisma_segi_duabelas','limas_segitiga','limas_segiempat','limas_segi_lima','limas_segi_enam','limas_segi_tujuh','limas_segi_delapan','limas_segi_sepuluh','limas_segi_duabelas'].indexOf(g.bentuk)>=0;
      var measurePoints=(g.bentuk==='komposit'?[]:solidNames.slice(0,120)).map(function(name,index){
        return {value:'v:'+index,label:semanticMeasureVertices?name:('P'+(index+1))};
      });
      helperPoints.forEach(function(point,index){measurePoints.push({value:'h:'+index,label:String(point.nama||('Titik bantu '+(index+1)))});});
      var smartPointOptions=function(selected){return measurePoints.map(function(point){return '<option value="'+point.value+'" '+(String(selected||'')===point.value?'selected':'')+'>'+esc(point.label)+'</option>';}).join('');};
      if(g.bentuk!=='komposit'){
        html+='<div class="ng-solid-editor"><div class="ng-subtitle">Warna setiap rusuk</div><div class="ng-grid-fields">';
        html+='<label class="ng-field"><span>Pilih rusuk</span><select class="input" data-ng-solid-edge-select>'+edgeOptions+'</select></label>';
        html+='<label class="ng-field"><span>Warna rusuk terpilih</span><input class="input ng-color-input" type="color" data-ng-solid-edge-color value="'+edgeColor+'"></label></div>';
        html+='<div class="ng-subtitle">Atur setiap bidang sisi</div><div class="ng-grid-fields">';
        html+='<label class="ng-field"><span>Pilih bidang</span><select class="input" data-ng-solid-face-select>'+faceOptions+'</select></label>';
        html+='<label class="ng-field"><span>Warna bidang terpilih</span><input class="input ng-color-input" type="color" data-ng-solid-face-color value="'+faceColor+'"></label></div>';
        html+='<label class="ng-field"><span>Opasitas bidang terpilih · <strong data-ng-solid-face-opacity-value>'+faceOpacity+'%</strong></span><input class="input" type="range" min="0" max="100" step="1" data-ng-solid-face-opacity value="'+faceOpacity+'"><small>0% = transparan · 100% = warna penuh / solid.</small></label>';
        html+='<label class="ng-check"><input type="checkbox" data-ng-solid-face-hidden '+(hiddenCurrent?'':'checked')+'> Tampilkan bidang terpilih</label>';
        html+='<p class="ng-help">Warna dan visibilitas diatur satu per satu. Menyembunyikan bidang hanya menghilangkan permukaannya; rusuk tetap dapat terlihat.</p>';
      }else{
        html+='<p class="ng-help">Warna permukaan dan rusuk tiap bangun diatur dari warna komponen.</p>';
      }
      var cutConfig=g.potongan||{},cutRadius=0;
      solidGeoForEditor.vertices.forEach(function(v){cutRadius=Math.max(cutRadius,Math.hypot(v[0],v[1],v[2]));});
      cutRadius=Math.max(1,Math.ceil(cutRadius*10)/10);
      if(g.bentuk!=='komposit'){
      html+='<div class="ng-subtitle">Potong bangun secara manual</div>';
      html+='<label class="ng-check"><input type="checkbox" data-ng-cut-active '+(cutConfig.aktif?'checked':'')+'> Aktifkan bidang potong</label>';
      html+='<div class="ng-grid-fields">';
      html+='<label class="ng-field"><span>Arah bidang (0–360°)</span><input class="input" type="range" min="0" max="360" step="1" data-ng-cut-angle value="'+number(cutConfig.arah,0)+'"><small>Memutar arah garis normal bidang potong.</small></label>';
      html+='<label class="ng-field"><span>Kemiringan (-90°–90°)</span><input class="input" type="range" min="-90" max="90" step="1" data-ng-cut-tilt value="'+number(cutConfig.kemiringan,0)+'"><small>Mengubah kemiringan bidang potong.</small></label>';
      html+='<label class="ng-field"><span>Posisi potongan</span><input class="input" type="range" min="'+(-cutRadius)+'" max="'+cutRadius+'" step="0.1" data-ng-cut-position value="'+Math.max(-cutRadius,Math.min(cutRadius,number(cutConfig.posisi,0)))+'"><small>Rentang posisi: '+(-cutRadius)+' sampai '+cutRadius+' satuan.</small></label>';
      html+='<label class="ng-field"><span>Bagian yang dipertahankan</span><select class="input" data-ng-cut-side><option value="positif" '+(cutConfig.sisi!=='negatif'?'selected':'')+'>Sisi positif bidang</option><option value="negatif" '+(cutConfig.sisi==='negatif'?'selected':'')+'>Sisi negatif bidang</option></select></label>';
      html+='<label class="ng-field"><span>Warna bidang potong</span><input class="input ng-color-input" type="color" data-ng-cut-color value="'+(validSolidColor(cutConfig.warna)?cutConfig.warna:'#f59e0b')+'"></label>';
      html+='</div><p class="ng-help">Bidang potong dapat diarahkan secara diagonal dan digeser menembus bangun. Penampang hasil potongan akan ditampilkan dengan warna tersendiri.</p>';
      }
      html+='<div class="ng-subtitle">Titik bantu 3D</div><p class="ng-help">Tambahkan titik seperti pusat alas O atau kaki tinggi T. Koordinatnya mengikuti sistem geometri bangun dan dapat dipakai untuk pengukuran.</p>';
      helperPoints.forEach(function(point,index){
        html+='<div class="ng-data-row ng-smart-helper-row" data-ng-helper-row="'+index+'">';
        html+='<label><span>Nama titik</span><input class="input" maxlength="12" data-ng-helper-key="nama" value="'+esc(point.nama||('P'+(index+1)))+'"></label>';
        html+='<label><span>X</span><input class="input" type="number" step="any" data-ng-helper-key="x" value="'+esc(point.x)+'"></label>';
        html+='<label><span>Y</span><input class="input" type="number" step="any" data-ng-helper-key="y" value="'+esc(point.y)+'"></label>';
        html+='<label><span>Z</span><input class="input" type="number" step="any" data-ng-helper-key="z" value="'+esc(point.z)+'"></label>';
        html+=rowButton('remove-helper-point',index,'Hapus')+'</div>';
      });
      html+='<button type="button" class="btn btn-secondary btn-kecil" data-ng-action="add-helper-point">+ Tambah titik bantu</button>';
      html+='<div class="ng-subtitle">Smart Dimension · ukuran otomatis</div>';
      html+='<p class="ng-help">Jarak dihitung dari koordinat 3D, bukan dari panjang garis pada layar. Pilih dua titik untuk panjang; pilih tiga titik untuk sudut A–B–C. Nilai sudut dihitung di ruang 3D, sedangkan busur hanya penanda pada tampilan 2D.</p>';
      var smartDimensions=Array.isArray(g.dimensiCerdas)?g.dimensiCerdas:[];
      smartDimensions.forEach(function(dimension,index){
        var kind=dimension.jenis==='sudut'?'sudut':'jarak';
        html+='<div class="ng-smart-dimension-row" data-ng-smart-row="'+index+'">';
        html+='<div class="ng-smart-dimension-head"><strong>Ukuran '+(index+1)+'</strong>'+rowButton('remove-smart-dimension',index,'Hapus')+'</div>';
        html+='<div class="ng-grid-fields">';
        html+='<label class="ng-field"><span>Jenis</span><select class="input" data-ng-smart-type><option value="jarak" '+(kind==='jarak'?'selected':'')+'>Panjang / jarak</option><option value="sudut" '+(kind==='sudut'?'selected':'')+'>Sudut 3 titik</option></select></label>';
        html+='<label class="ng-field"><span>Titik A</span><select class="input" data-ng-smart-a>'+smartPointOptions(dimension.a)+'</select></label>';
        html+='<label class="ng-field"><span>'+(kind==='sudut'?'Titik sudut B':'Titik B')+'</span><select class="input" data-ng-smart-b>'+smartPointOptions(dimension.b)+'</select></label>';
        if(kind==='sudut')html+='<label class="ng-field"><span>Titik C</span><select class="input" data-ng-smart-c>'+smartPointOptions(dimension.c)+'</select></label>';
        html+='</div><div class="ng-grid-fields">';
        html+='<label class="ng-field"><span>Nama ukuran (opsional)</span><input class="input" maxlength="36" data-ng-smart-label value="'+esc(dimension.label||'')+'" placeholder="Otomatis: AB / ∠ABC"></label>';
        html+='<label class="ng-field"><span>Warna anotasi</span><input class="input ng-color-input" type="color" data-ng-smart-color value="'+(validSolidColor(dimension.warna)?dimension.warna:'#0f172a')+'"></label>';
        if(kind==='jarak')html+='<label class="ng-field"><span>Satuan</span><input class="input" maxlength="12" data-ng-smart-unit value="'+esc(dimension.satuan||'cm')+'"></label>';
        html+='</div><label class="ng-check"><input type="checkbox" data-ng-smart-visible '+(dimension.tampil===false?'':'checked')+'> Tampilkan anotasi</label></div>';
      });
      html+='<button type="button" class="btn btn-secondary btn-kecil" data-ng-action="add-smart-dimension">+ Tambah ukuran otomatis</button>';
      html+='<p class="ng-help">Ukuran tetap mengikuti bangun saat diputar. Untuk mengukur tinggi tegak lurus atau pusat alas, buat titik bantu di koordinat yang sesuai lalu pilih titik tersebut.</p></div>';
      html+='<p class="ng-help">Geser objek pada pratinjau untuk memutarnya bebas 360°. Nama rusuk dan bidang mengikuti huruf titik sudut yang kamu atur.</p>';
    } else if (g.jenis === 'bar') {
      html += '<div class="ng-grid-fields">' + field('Nama sumbu X', 'sumbuX', g.sumbuX || 'Kategori') + field('Nama sumbu Y', 'sumbuY', g.sumbuY || 'Nilai') + field('Nama dataset', 'namaDataset', g.namaDataset || 'Jumlah') + '</div>';
      html += '<div class="ng-subtitle">Kategori dan nilai</div><div id="ng-row-list">' + rowInputs(g.kategori, 'bar') + '</div><button type="button" class="btn btn-secondary btn-kecil" data-ng-action="add-kategori">+ Tambah kategori</button>';
    } else if (g.jenis === 'line') {
      html += '<div class="ng-grid-fields">' + field('Nama sumbu X', 'sumbuX', g.sumbuX || 'Kategori') + field('Nama sumbu Y', 'sumbuY', g.sumbuY || 'Nilai') + '</div>';
      html += '<div class="ng-subtitle">Kategori / titik X</div><div id="ng-row-list">' + rowInputs(g.kategori, 'line-category') + '</div><button type="button" class="btn btn-secondary btn-kecil" data-ng-action="add-category">+ Tambah kategori</button>';
      html += '<div class="ng-subtitle">Dataset garis</div><div id="ng-dataset-list">' + rowInputs(g.datasets, 'line-dataset') + '</div><button type="button" class="btn btn-secondary btn-kecil" data-ng-action="add-dataset">+ Tambah dataset</button><p class="ng-help">Jumlah nilai setiap dataset harus sama dengan jumlah kategori. Contoh: 3, 5, 7.</p>';
    } else if (g.jenis === 'pie') {
      html += '<div class="ng-subtitle">Kategori dan nilai</div><div id="ng-row-list">' + rowInputs(g.kategori, 'pie') + '</div><button type="button" class="btn btn-secondary btn-kecil" data-ng-action="add-kategori">+ Tambah kategori</button>';
      html += '<label class="ng-check"><input type="checkbox" data-ng-field="tampilkanNamaKategori" ' + (g.tampilkanNamaKategori !== false ? 'checked' : '') + '> Tampilkan nama kategori di dalam irisan</label>';
      html += '<p class="ng-help">Label pada irisan yang terlalu kecil akan disembunyikan agar tidak bertumpuk. Nama lengkap tetap tersedia di legenda.</p>';
    } else if (g.jenis === 'fungsi') {
      html += '<div class="ng-subtitle">Persamaan fungsi</div><div id="ng-row-list">' + rowInputs(g.fungsi, 'fungsi') + '</div><button type="button" class="btn btn-secondary btn-kecil" data-ng-action="add-fungsi">+ Tambah fungsi</button><p class="ng-help">Gunakan x sebagai variabel. Operator yang didukung: +, −, ×, ÷, pangkat (^), serta sqrt, abs, sin, cos, tan, exp, log. Contoh: 2*x+3 atau x^2-4.</p>';
    } else if (g.jenis === 'koordinat') {
      html += '<div class="ng-subtitle">Titik koordinat</div><div id="ng-row-list">' + rowInputs(g.titik, 'titik') + '</div><button type="button" class="btn btn-secondary btn-kecil" data-ng-action="add-titik">+ Tambah titik</button><label class="ng-check"><input type="checkbox" data-ng-field="hubungkan" ' + (g.hubungkan ? 'checked' : '') + '> Hubungkan titik sesuai urutan</label>';
    } else if (g.jenis === 'pertidaksamaan') {
      html += field('Pertidaksamaan', 'pertidaksamaan', g.pertidaksamaan || 'y >= 2*x+1', 'text', 'y >= 2*x + 1', 'Gunakan tanda >=, <=, >, atau <. Area penyelesaian akan diarsir.');
    }
    return html;
  }
  function readEditorForm() {
    if (!editorRoot || editorMode !== 'on') return null;
    var type = editorRoot.querySelector('[data-ng-type]').value;
    var g = { versi: 1, judul: editorRoot.querySelector('[data-ng-field="judul"]').value.trim() };
    if (type === 'geometry-2d') { var scene=clone(draft)||blank(type); scene.judul=g.judul; return scene; }
    function val(key) { var el = editorRoot.querySelector('[data-ng-field="' + key + '"]'); return el ? el.value.trim() : ''; }
    if (type === 'bangun-datar') {
      var old=draft||{};g.jenis='bangun_datar';g.bentuk=val('bentuk')||old.bentuk||'persegi_panjang';['panjang','lebar','alas','tinggi','sisi','diagonal','jariJari'].forEach(function(k){var el=editorRoot.querySelector('[data-ng-field="'+k+'"]');if(el)g[k]=el.value.trim()===''?NaN:Number(el.value);else if(old[k]!=null)g[k]=old[k];});['labelUkuran','tandaKongruen'].forEach(function(k){var el=editorRoot.querySelector('[data-ng-field="'+k+'"]');g[k]=el?el.checked:old[k]!==false;});
      var planarCheck=editorRoot.querySelector('[data-ng-field="labelTitik2D"]');g.labelTitik2D=planarCheck?planarCheck.checked:old.labelTitik2D!==false;
      var planarInputs=Array.prototype.slice.call(editorRoot.querySelectorAll('[data-ng-vertex2d-index]'));
      g.namaTitik2D=planarInputs.map(function(input,index){return input.value.trim()||String.fromCharCode(65+index);});
      if(!planarInputs.length&&Array.isArray(old.namaTitik2D))g.namaTitik2D=old.namaTitik2D.slice();
    } else if (type === 'bangun-ruang') {
      var previous=draft||{};g.jenis='bangun_ruang';g.bentuk=val('bentuk')||previous.bentuk||'kubus';
      ['sisi','panjang','lebar','tinggi','alas','tinggiAlas','panjangPrisma','panjangAlas','lebarAlas','jariJari','jumlahSisi'].forEach(function(key){var el=editorRoot.querySelector('[data-ng-field="'+key+'"]');if(el)g[key]=el.value.trim()===''?NaN:Number(el.value);else if(previous[key]!=null)g[key]=previous[key];});
      var labelCheck=editorRoot.querySelector('[data-ng-field="labelUkuran"]');g.labelUkuran=labelCheck?labelCheck.checked:previous.labelUkuran!==false;
      var vertexCheck=editorRoot.querySelector('[data-ng-field="labelTitik"]');g.labelTitik=vertexCheck?vertexCheck.checked:previous.labelTitik!==false;
      var vertexInputs=Array.prototype.slice.call(editorRoot.querySelectorAll('[data-ng-vertex-index]'));
      g.namaTitik=vertexInputs.map(function(input,index){return input.value.trim()||String.fromCharCode(65+index);});
      if(!vertexInputs.length&&Array.isArray(previous.namaTitik))g.namaTitik=previous.namaTitik.slice();
      g.warnaRusuk=clone(previous.warnaRusuk||{});
      g.warnaSisi=clone(previous.warnaSisi||{});
      g.opasitasSisi=clone(previous.opasitasSisi||{});
      g.sisiTersembunyi=Array.isArray(previous.sisiTersembunyi)?previous.sisiTersembunyi.map(Number):[];
      ['tinggiKanvas','namaTitikPotongan','garisBantu3D','dimensiTambahan','labelTitikTambahan','tampilanAwal','rotasiTampilanAwal','zoomTampilanAwal','geserTampilanAwal','progresJaringAwal','posisiBidangJaringAwal','komponen3D','labelModel'].forEach(function(key){
        if(previous[key]!==undefined)g[key]=clone(previous[key]);
      });
      var helperRows=Array.prototype.slice.call(editorRoot.querySelectorAll('[data-ng-helper-row]'));
      g.titikBantu3D=helperRows.map(function(row){
        return {
          nama:(row.querySelector('[data-ng-helper-key="nama"]')||{}).value.trim(),
          x:number((row.querySelector('[data-ng-helper-key="x"]')||{}).value,NaN),
          y:number((row.querySelector('[data-ng-helper-key="y"]')||{}).value,NaN),
          z:number((row.querySelector('[data-ng-helper-key="z"]')||{}).value,NaN)
        };
      });
      var componentRows=Array.prototype.slice.call(editorRoot.querySelectorAll('[data-ng-component-row]'));
      if(componentRows.length)g.komponen3D=componentRows.map(function(row){
        function partVal(key){return (row.querySelector('[data-ng-component-key="'+key+'"]')||{}).value||'';}
        return {
          bentuk:partVal('bentuk'),
          posisi:[number(partVal('posX'),NaN),number(partVal('posY'),NaN),number(partVal('posZ'),NaN)],
          skala:[number(partVal('scaleX'),NaN),number(partVal('scaleY'),NaN),number(partVal('scaleZ'),NaN)],
          rotasi:[number(partVal('rotX'),0),number(partVal('rotY'),0),number(partVal('rotZ'),0)],
          warna:partVal('warna')||'#8a8175'
        };
      });
      else if(g.bentuk==='komposit')g.komponen3D=Array.isArray(previous.komponen3D)?clone(previous.komponen3D):[];
      var smartRows=Array.prototype.slice.call(editorRoot.querySelectorAll('[data-ng-smart-row]'));
      g.dimensiCerdas=smartRows.map(function(row){
        var kind=(row.querySelector('[data-ng-smart-type]')||{}).value||'jarak';
        var measure={
          jenis:kind,
          a:(row.querySelector('[data-ng-smart-a]')||{}).value||'v:0',
          b:(row.querySelector('[data-ng-smart-b]')||{}).value||'v:1',
          label:(row.querySelector('[data-ng-smart-label]')||{}).value.trim(),
          warna:(row.querySelector('[data-ng-smart-color]')||{}).value||'#0f172a',
          tampil:!!((row.querySelector('[data-ng-smart-visible]')||{}).checked)
        };
        if(kind==='sudut')measure.c=(row.querySelector('[data-ng-smart-c]')||{}).value||'v:2';
        else measure.satuan=(row.querySelector('[data-ng-smart-unit]')||{}).value.trim()||'cm';
        return measure;
      });
      var edgeSelect=editorRoot.querySelector('[data-ng-solid-edge-select]'),edgeColorInput=editorRoot.querySelector('[data-ng-solid-edge-color]');
      if(edgeSelect){
        var uiEdgeIndex=Number(edgeSelect.value),previousEdgeIndex=Number(previous.rusukTerpilih);
        g.rusukTerpilih=uiEdgeIndex;
        if((!Number.isFinite(previousEdgeIndex)||uiEdgeIndex===previousEdgeIndex)&&edgeColorInput&&validSolidColor(edgeColorInput.value))g.warnaRusuk[uiEdgeIndex]=edgeColorInput.value;
      }
      var faceSelect=editorRoot.querySelector('[data-ng-solid-face-select]'),faceColorInput=editorRoot.querySelector('[data-ng-solid-face-color]'),faceHiddenInput=editorRoot.querySelector('[data-ng-solid-face-hidden]'),faceOpacityInput=editorRoot.querySelector('[data-ng-solid-face-opacity]');
      if(faceSelect){
        var uiFaceIndex=Number(faceSelect.value),previousFaceIndex=Number(previous.sisiTerpilih);
        g.sisiTerpilih=uiFaceIndex;
        if(!Number.isFinite(previousFaceIndex)||uiFaceIndex===previousFaceIndex){
          if(faceColorInput&&validSolidColor(faceColorInput.value))g.warnaSisi[uiFaceIndex]=faceColorInput.value;
          if(faceOpacityInput&&validSolidOpacity(faceOpacityInput.value))g.opasitasSisi[uiFaceIndex]=Number(faceOpacityInput.value);
          g.sisiTersembunyi=g.sisiTersembunyi.filter(function(index){return index!==uiFaceIndex;});
          if(faceHiddenInput&&!faceHiddenInput.checked)g.sisiTersembunyi.push(uiFaceIndex);
        }
      }
      var cutActiveInput=editorRoot.querySelector('[data-ng-cut-active]');
      g.potongan={
        aktif:cutActiveInput?cutActiveInput.checked:!!(previous.potongan&&previous.potongan.aktif),
        arah:number(editorRoot.querySelector('[data-ng-cut-angle]')&&editorRoot.querySelector('[data-ng-cut-angle]').value,number(previous.potongan&&previous.potongan.arah,0)),
        kemiringan:number(editorRoot.querySelector('[data-ng-cut-tilt]')&&editorRoot.querySelector('[data-ng-cut-tilt]').value,number(previous.potongan&&previous.potongan.kemiringan,0)),
        posisi:number(editorRoot.querySelector('[data-ng-cut-position]')&&editorRoot.querySelector('[data-ng-cut-position]').value,number(previous.potongan&&previous.potongan.posisi,0)),
        sisi:(editorRoot.querySelector('[data-ng-cut-side]')||{}).value||((previous.potongan&&previous.potongan.sisi)||'positif'),
        warna:(editorRoot.querySelector('[data-ng-cut-color]')||{}).value||(previous.potongan&&previous.potongan.warna)||'#f59e0b'
      };
    } else if (type === 'bar') {
      g.jenis = 'bar'; g.sumbuX = val('sumbuX'); g.sumbuY = val('sumbuY'); g.namaDataset = val('namaDataset');
      g.kategori = Array.prototype.slice.call(editorRoot.querySelectorAll('[data-ng-row="bar"]')).map(function (r) { return { nama: r.querySelector('[data-ng-key="nama"]').value.trim(), nilai: (r.querySelector('[data-ng-key="nilai"]').value.trim() === '' ? NaN : Number(r.querySelector('[data-ng-key="nilai"]').value)), warna: (r.querySelector('[data-ng-key="warna"]') || {}).value || '' }; });
    } else if (type === 'pie') {
      g.jenis = 'pie';
      g.kategori = Array.prototype.slice.call(editorRoot.querySelectorAll('[data-ng-row="pie"]')).map(function (r) { return { nama: r.querySelector('[data-ng-key="nama"]').value.trim(), nilai: (r.querySelector('[data-ng-key="nilai"]').value.trim() === '' ? NaN : Number(r.querySelector('[data-ng-key="nilai"]').value)) }; });
      var pieLabelToggle = editorRoot.querySelector('[data-ng-field="tampilkanNamaKategori"]');
      g.tampilkanNamaKategori = pieLabelToggle ? pieLabelToggle.checked : (draft || {}).tampilkanNamaKategori !== false;
    } else if (type === 'line') {
      g.jenis = 'line'; g.sumbuX = val('sumbuX'); g.sumbuY = val('sumbuY');
      g.kategori = Array.prototype.slice.call(editorRoot.querySelectorAll('[data-ng-row="line-category"]')).map(function (r) { return r.querySelector('[data-ng-key="nama"]').value.trim(); });
      g.datasets = Array.prototype.slice.call(editorRoot.querySelectorAll('[data-ng-row="line-dataset"]')).map(function (r) {
        var text = r.querySelector('[data-ng-key="nilaiText"]').value;
        return { nama: r.querySelector('[data-ng-key="nama"]').value.trim(), nilai: text.split(',').map(function (v) { return v.trim() === '' ? NaN : Number(v.trim()); }) };
      });
    } else if (type.indexOf('fungsi-') === 0) {
      g.jenis = 'fungsi'; g.subjenis = type.slice(7);
      g.fungsi = Array.prototype.slice.call(editorRoot.querySelectorAll('[data-ng-row="fungsi"]')).map(function (r) { return { nama: r.querySelector('[data-ng-key="nama"]').value.trim(), persamaan: r.querySelector('[data-ng-key="persamaan"]').value.trim() }; });
    } else if (type === 'koordinat') {
      g.jenis = 'koordinat';
      g.titik = Array.prototype.slice.call(editorRoot.querySelectorAll('[data-ng-row="titik"]')).map(function (r) { return { nama: r.querySelector('[data-ng-key="nama"]').value.trim(), x: (r.querySelector('[data-ng-key="x"]').value.trim() === '' ? NaN : Number(r.querySelector('[data-ng-key="x"]').value)), y: (r.querySelector('[data-ng-key="y"]').value.trim() === '' ? NaN : Number(r.querySelector('[data-ng-key="y"]').value)) }; });
      var check = editorRoot.querySelector('[data-ng-field="hubungkan"]'); g.hubungkan = !!(check && check.checked);
      
    } else if (type === 'pertidaksamaan') {
      g.jenis = 'pertidaksamaan'; g.pertidaksamaan = val('pertidaksamaan');
    } else {
      // Do not silently reinterpret an unknown/empty editor type as an inequality.
      g.jenis = '__jenis_visualisasi_tidak_dikenal__';
    }
    return g;
  }
  function drawEditorPreview() {
    if (!editorRoot) return;
    var preview = editorRoot.querySelector('#ng-preview');
    if (!preview) return;
    var g = readEditorForm();
    if (!g) { preview.innerHTML = '<p class="ng-empty">Aktifkan grafik untuk melihat pratinjau.</p>'; return; }
    var err = validation(g);
    if (err) {
      preview.innerHTML = '<div class="ng-gagal">' + esc(err) + '</div>';
      return;
    }
    preview.innerHTML = graphHTML(g);
    renderAll(preview);
  }
  function renderEditor() {
    if (!editorRoot) return;
    var mode = editorRoot.querySelector('[data-ng-mode]');
    var typeSelect = editorRoot.querySelector('[data-ng-type]');
    mode.value = editorMode;
    editorRoot.querySelector('[data-ng-config]').hidden = editorMode !== 'on';
    if (editorMode !== 'on') {
      editorRoot.querySelector('#ng-controls').innerHTML = '';
      editorRoot.querySelector('#ng-preview').innerHTML = '<p class="ng-empty">Belum ada grafik. Pilih "Tambah grafik" untuk memulai.</p>';
      return;
    }
    var type = typeFromGraph(draft);
    typeSelect.value = type;
    editorRoot.querySelector('#ng-controls').innerHTML = renderControls(draft, type);
    drawEditorPreview();
  }
  var nextGeometryId = 10;
  function mutateRows(action, index) {
    var g = readEditorForm(), type = editorRoot.querySelector('[data-ng-type]').value;
    if (type === 'geometry-2d') {
      var kinds={point:{w:40,h:40,label:'A'},segment:{w:180,h:0,label:'AB'},line:{w:180,h:0,label:'g'},ray:{w:180,h:0,label:'r'},circle:{w:120,h:120,label:''},rectangle:{w:150,h:100,label:''},triangle:{w:150,h:120,label:''},text:{w:180,h:40,label:'Teks'}};
      if(action.indexOf('geo-add-')===0){var kind=action.slice(8),d=kinds[kind];if(d&&g.objects.length<100){var id;do{id='geo-'+(nextGeometryId++);}while(g.objects.some(function(o){return String(o.id)===id;}));g.objects.push({id:id,type:kind,x:130+(g.objects.length%4)*45,y:100+(g.objects.length%5)*42,w:d.w,h:d.h,label:d.label,stroke:'#2456a6',fill:kind==='point'?'#ffffff':(kind==='text'?'none':'#eff6ff'),strokeWidth:3,size:20});g.selectedId=id;}}
      if(action==='geo-remove-selected'){g.objects=g.objects.filter(function(o){return String(o.id)!==String(g.selectedId);});g.selectedId=g.objects.length?g.objects[g.objects.length-1].id:'';}
      draft=g;renderEditor();return;
    }
    if(type==='bangun-ruang'&&g.bentuk==='komposit'&&(action.indexOf('add-component-')===0||action==='remove-component')){
      g.komponen3D=Array.isArray(g.komponen3D)?g.komponen3D:[];
      if(action.indexOf('add-component-')===0){
        var componentShape=action.slice('add-component-'.length),partColors={bola:'#8f887c',tabung:'#756f64',kerucut:'#e6d8b7',balok:'#756f64'};
        if(['bola','tabung','kerucut','balok'].indexOf(componentShape)>=0&&g.komponen3D.length<40){
          g.komponen3D.push({bentuk:componentShape,posisi:[0,0,0],skala:[1,1,1],rotasi:[0,0,0],warna:partColors[componentShape]||'#8a8175'});
        }
      }else g.komponen3D.splice(index,1);
      draft=g;renderEditor();return;
    }
    if(type==='bangun-ruang'&&['add-smart-dimension','remove-smart-dimension','add-helper-point','remove-helper-point'].indexOf(action)>=0){
      g.titikBantu3D=Array.isArray(g.titikBantu3D)?g.titikBantu3D:[];
      g.dimensiCerdas=Array.isArray(g.dimensiCerdas)?g.dimensiCerdas:[];
      if(action==='add-smart-dimension'){
        var palette=['#0f172a','#2563eb','#dc2626','#0f766e','#7c3aed','#c2410c'];
        g.dimensiCerdas.push({jenis:'jarak',a:'v:0',b:'v:1',satuan:'cm',warna:palette[g.dimensiCerdas.length%palette.length],tampil:true,label:''});
      }else if(action==='remove-smart-dimension')g.dimensiCerdas.splice(index,1);
      else if(action==='add-helper-point'){
        // Titik O bawaan ditempatkan di pusat alas, bukan centroid seluruh
        // titik sudut. Untuk prisma, bidang alas pertama berada pada z=-panjang/2.
        var helperOrigin=[0,0,0];
        if(g.bentuk==='prisma_segitiga'||String(g.bentuk).indexOf('prisma_segi_')===0){
          helperOrigin[2]=-Number(g.panjangPrisma||0)/2;
        }
        var helperName='O',helperSuffix=2;
        while(g.titikBantu3D.some(function(point){return String(point.nama).toLowerCase()===helperName.toLowerCase();})){
          helperName='O'+helperSuffix++;
        }
        g.titikBantu3D.push({nama:helperName,x:helperOrigin[0],y:helperOrigin[1],z:helperOrigin[2]});
      }else if(action==='remove-helper-point'){
        g.titikBantu3D.splice(index,1);
        g.dimensiCerdas=g.dimensiCerdas.filter(function(measure){
          return ['a','b','c'].every(function(key){
            var spec=String(measure[key]||'').split(':');
            return !(spec[0]==='h'&&Number(spec[1])===index);
          });
        }).map(function(measure){
          ['a','b','c'].forEach(function(key){
            var spec=String(measure[key]||'').split(':');
            if(spec[0]==='h'&&Number(spec[1])>index)measure[key]='h:'+(Number(spec[1])-1);
          });
          return measure;
        });
      }
      draft=g;renderEditor();return;
    }
    if (type === 'bar' || type === 'pie') {
      if (action === 'add-kategori') g.kategori.push({ nama: 'Kategori ' + (g.kategori.length + 1), nilai: 1, warna: type === 'bar' ? paletteColor(g.kategori.length) : undefined });
      if (action === 'remove-' + type) g.kategori.splice(index, 1);
    } else if (type === 'line') {
      if (action === 'add-category') {
        g.kategori.push('Titik ' + (g.kategori.length + 1));
        g.datasets.forEach(function (d) { d.nilai.push(0); });
      }
      if (action === 'remove-category') {
        g.kategori.splice(index, 1);
        g.datasets.forEach(function (d) { d.nilai.splice(index, 1); });
      }
      if (action === 'add-dataset') g.datasets.push({ nama: 'Dataset ' + (g.datasets.length + 1), nilai: g.kategori.map(function () { return 0; }) });
      if (action === 'remove-dataset') g.datasets.splice(index, 1);
    } else if (type.indexOf('fungsi-') === 0) {
      if (action === 'add-fungsi') g.fungsi.push({ nama: 'g(x)', persamaan: 'x' });
      if (action === 'remove-fungsi') g.fungsi.splice(index, 1);
    } else if (type === 'koordinat') {
      if (action === 'add-titik') g.titik.push({ nama: String.fromCharCode(65 + g.titik.length), x: 0, y: 0 });
      if (action === 'remove-titik') g.titik.splice(index, 1);
    }
    draft = g;
    renderEditor();
  }
  function updateGeometryProperty(input){
    if(!draft||draft.jenis!=='geometry_scene')return;
    var obj=(draft.objects||[]).filter(function(o){return String(o.id)===String(draft.selectedId);})[0];if(!obj)return;
    var key=input.getAttribute('data-ng-geo-prop');
    if(!key){var map={'geo-x':'x','geo-y':'y','geo-w':'w','geo-h':'h'};key=map[input.getAttribute('data-ng-field')];}
    if(!key)return;
    var numeric=['size','strokeWidth','x','y','w','h'].indexOf(key)>=0;
    obj[key]=numeric?(input.value.trim()===''?0:Number(input.value)):input.value;drawEditorPreview();
  }
  function initEditor(root) {
    solidEditorViewMemory=null;
    editorRoot = root;
    if (!editorRoot) return;
    editorRoot.innerHTML = '<div class="ng-head"><div><h3>Grafik &amp; Visualisasi</h3><p class="muted">Tambahkan visual yang akan muncul bersama teks soal.</p></div><label class="ng-field ng-mode-field"><span>Visualisasi soal</span><select class="input" data-ng-mode><option value="off">Tanpa grafik</option><option value="on">Tambahkan grafik</option></select></label></div>'
      + '<div class="ng-actions"><button type="button" class="btn btn-secondary btn-kecil" data-ng-action="enable">+ Tambah grafik</button><button type="button" class="btn btn-secondary btn-kecil" data-ng-action="delete">Hapus grafik</button><button type="button" class="btn btn-secondary btn-kecil" data-ng-action="reset">Reset grafik</button></div>'
      + '<div data-ng-config hidden><label class="ng-field"><span>Jenis visualisasi</span><select class="input" data-ng-type><option value="bar">Grafik batang</option><option value="line">Grafik garis</option><option value="pie">Diagram lingkaran</option><option value="fungsi-linear">Grafik fungsi linear</option><option value="fungsi-kuadrat">Grafik fungsi kuadrat</option><option value="fungsi-eksponen">Grafik fungsi eksponen</option><option value="fungsi-lainnya">Grafik fungsi lainnya</option><option value="fungsi-gabungan">Grafik fungsi gabungan (beberapa kurva)</option><option value="koordinat">Grafik koordinat Kartesius</option><option value="pertidaksamaan">Grafik pertidaksamaan</option><option value="bangun-datar">Bangun datar parametrik 2D</option><option value="geometry-2d">Kanvas geometri 2D bebas</option><option value="bangun-ruang">Bangun ruang 3D</option></select></label>'
      + '<div class="ng-editor-layout"><div class="ng-editor-fields" id="ng-controls"></div><div class="ng-preview-wrap"><div class="ng-preview-heading">Pratinjau siswa</div><div id="ng-preview" class="ng-preview"><p class="ng-empty">Belum ada grafik.</p></div></div></div></div>';
    editorMode = 'off'; draft = null;
    editorRoot.addEventListener('change', function (e) {
      if(e.target.matches('[data-ng-geo-prop]')){updateGeometryProperty(e.target);return;}
      if(e.target.matches('[data-ng-field="geo-x"],[data-ng-field="geo-y"],[data-ng-field="geo-w"],[data-ng-field="geo-h"]')){updateGeometryProperty(e.target);return;}
      if(e.target.matches('[data-ng-vertex-index]')){draft=readEditorForm();renderEditor();return;}
      if(e.target.matches('[data-ng-solid-edge-select],[data-ng-solid-face-select],[data-ng-smart-type]')){draft=readEditorForm();renderEditor();return;}
      if(e.target.matches('[data-ng-smart-a],[data-ng-smart-b],[data-ng-smart-c],[data-ng-helper-key],[data-ng-smart-label],[data-ng-smart-color],[data-ng-smart-unit],[data-ng-smart-visible],[data-ng-component-key]')){draft=readEditorForm();drawEditorPreview();return;}
      if(e.target.matches('[data-ng-solid-edge-color],[data-ng-solid-face-color],[data-ng-solid-face-opacity],[data-ng-solid-face-hidden],[data-ng-cut-active],[data-ng-cut-angle],[data-ng-cut-tilt],[data-ng-cut-position],[data-ng-cut-side],[data-ng-cut-color]')){draft=readEditorForm();drawEditorPreview();return;}
      if (e.target.matches('[data-ng-mode]')) {
        editorMode = e.target.value;
        if (editorMode === 'on' && !draft) draft = blank(editorRoot.querySelector('[data-ng-type]').value);
        renderEditor();
      } else if (e.target.matches('[data-ng-type]')) {
        solidEditorViewMemory=null;
        draft = blank(e.target.value);
        renderEditor();
      } else if (e.target.matches('[data-ng-field="bentuk"]')) {
        var current=readEditorForm()||clone(draft)||blank(editorRoot.querySelector('[data-ng-type]').value);current.bentuk=e.target.value;draft=current;renderEditor();
      } else if (e.target.matches('[data-ng-field="hubungkan"], [data-ng-field="labelUkuran"], [data-ng-field="tandaKongruen"], [data-ng-field="labelTitik"], [data-ng-field="labelTitik2D"], [data-ng-field="tampilkanNamaKategori"]')) drawEditorPreview();
    });
    editorRoot.addEventListener('input', function (e) {
      if(e.target.matches('[data-ng-component-key]')){draft=readEditorForm();drawEditorPreview();return;}
      if(e.target.matches('[data-ng-solid-face-opacity]')){
        var opacityLabel=editorRoot.querySelector('[data-ng-solid-face-opacity-value]');
        if(opacityLabel)opacityLabel.textContent=e.target.value+'%';
        draft=readEditorForm();drawEditorPreview();return;
      }
      if(e.target.matches('[data-ng-geo-prop]')){updateGeometryProperty(e.target);return;}
      if(e.target.matches('[data-ng-field="geo-x"],[data-ng-field="geo-y"],[data-ng-field="geo-w"],[data-ng-field="geo-h"]')){updateGeometryProperty(e.target);return;}
      if(e.target.matches('[data-ng-solid-edge-color],[data-ng-solid-face-color],[data-ng-solid-face-opacity],[data-ng-solid-face-hidden],[data-ng-cut-active],[data-ng-cut-angle],[data-ng-cut-tilt],[data-ng-cut-position],[data-ng-cut-side],[data-ng-cut-color],[data-ng-helper-key],[data-ng-smart-a],[data-ng-smart-b],[data-ng-smart-c],[data-ng-smart-label],[data-ng-smart-color],[data-ng-smart-unit],[data-ng-smart-visible]')){draft=readEditorForm();drawEditorPreview();return;}
      if ((e.target.matches('[data-ng-field]') && !e.target.matches('[data-ng-field="hubungkan"]')) || e.target.matches('[data-ng-vertex-index], [data-ng-vertex2d-index]')) drawEditorPreview();
    });
    editorRoot.addEventListener('click', function (e) {
      var b = e.target.closest('[data-ng-action]');
      if (!b) return;
      var action = b.getAttribute('data-ng-action'), index = Number(b.getAttribute('data-index'));
      if (action === 'enable') {
        if (!draft) solidEditorViewMemory=null;
        editorMode = 'on';
        if (!draft) draft = blank(editorRoot.querySelector('[data-ng-type]').value);
        renderEditor();
      } else if (action === 'delete') {
        solidEditorViewMemory=null;
        editorMode = 'off'; draft = null; renderEditor();
      } else if (action === 'reset') {
        solidEditorViewMemory=null;
        if (editorMode === 'off') { editorMode = 'on'; }
        draft = blank(editorRoot.querySelector('[data-ng-type]').value);
        renderEditor();
      } else if (action.indexOf('geo-add-')===0 || action==='geo-remove-selected' || action.indexOf('add-')===0 || action.indexOf('remove-')===0) {
        mutateRows(action, index);
      }
    });
    renderEditor();
  }
  function setEditorValue(g) {
    solidEditorViewMemory=null;
    draft = normalize(g);
    editorMode = draft ? 'on' : 'off';
    renderEditor();
  }
  function getEditorValue() {
    if (editorMode !== 'on') return null;
    var value=normalize(readEditorForm());
    if(value&&value.jenis==='bangun_ruang'&&solidEditorViewMemory){
      var view=solidEditorViewMemory;
      value.tampilanAwal=view.mode||'3d';
      value.rotasiTampilanAwal=Array.isArray(view.rotation)?view.rotation.slice():null;
      value.zoomTampilanAwal=Number.isFinite(view.zoom)?view.zoom:1;
      value.geserTampilanAwal={x:Number(view.panX)||0,y:Number(view.panY)||0};
      value.progresJaringAwal=Number.isFinite(view.netProgress)?Math.max(0,Math.min(100,view.netProgress)):100;
      value.posisiBidangJaringAwal=clone(view.faceOffsets||{});
    }
    return normalize(value);
  }
  function validateEditor() {
    if (editorMode !== 'on') return '';
    return validation(getEditorValue());
  }

  async function captureAnnotatedVisuals(root) {
    var records = [];
    for (const item of zoomInstances) {
      if (!item || !item.inkTools || !item.inkTools.hasStrokes() || !item.visualRoot) continue;
      if (root && root !== item.visualRoot && !root.contains(item.visualRoot)) continue;
      try {
        var snapshot = await item.inkTools.capture();
        if (snapshot && snapshot.dataUrl) {
          records.push({
            container: item.visualRoot,
            dataUrl: snapshot.dataUrl,
            label: snapshot.label || 'Visualisasi dengan coretan siswa'
          });
        }
      } catch (error) {
        console.warn('Coretan visual tidak dapat disiapkan untuk NARO:', error && error.message || 'Gagal mengambil snapshot');
      }
    }
    return records;
  }

  window.NalarineGraph = {
    graphHTML: graphHTML,
    renderAll: renderAll,
    updateGraph: updateGraph,
    captureAnnotatedVisuals: captureAnnotatedVisuals,
    initEditor: initEditor,
    setEditorValue: setEditorValue,
    getEditorValue: getEditorValue,
    validateEditor: validateEditor,
    validate: function (g) { return validation(normalize(g)); }
  };
})();
