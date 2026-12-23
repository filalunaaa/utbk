// ===== Jelajahi Materi: taksonomi bertingkat Subtes > Rumpun > Topik > Subtopik =====
// TAKSONOMI dipindahkan ke skrip sebelum skrip utama (dipakai saat inisialisasi)
(function(){
  var mt={s:'PK',q:'',st:'',sel:null,buka:{},sheet:false},idx={},cache={},base=null,lastHasil=[];
  function taksonomiMapel(k){return TAKSONOMI[k]||TAKSONOMI[k==='PK'?'Pengetahuan Kuantitatif':k==='PM'?'Penalaran Matematika':k];}
  function kodeMapel(k){return k==='Pengetahuan Kuantitatif'?'PK':k==='Penalaran Matematika'?'PM':k;}
  var REL={inti:'Inti',pendukung:'Pendukung',pengayaan:'Pengayaan'};
  var STATUS={belum:'Belum Dipelajari',sedang:'Berkembang',perlu:'Perlu Penguatan',dikuasai:'Dikuasai',kosong:'Belum Ada Soal'};
  // Aturan status (berdasarkan riwayat pengerjaan nyata)
  var MIN_PERLU=3,AKU_PERLU=50,MIN_KUASAI=5,AKU_KUASAI=80,MIN_UNIK=3;
  Object.keys(TAKSONOMI).forEach(function(k){
    var kode=kodeMapel(k);idx['s:'+kode]={type:'subtes',id:'s:'+kode,nama:TAKSONOMI[k].nama,s:kode,legacy:[]};
    TAKSONOMI[k].rumpun.forEach(function(r){
      var lr=r.umum.slice(),semuaSub=[];
      r.topik.forEach(function(t){
        var ids=t.sub.map(function(sb){return sb.id});
        t.sub.forEach(function(sb){semuaSub.push(sb.id);idx[sb.id]={type:'sub',id:sb.id,nama:sb.nama,s:kode,r:r,t:t,legacy:t.legacy,rel:t.rel}});
        idx[t.id]={type:'topik',id:t.id,nama:t.nama,s:kode,r:r,t:t,legacy:t.legacy,rel:t.rel,subIds:ids};
        lr=lr.concat(t.legacy)});
      idx[r.id+'.umum']={type:'umum',id:r.id+'.umum',nama:'Belum diklasifikasikan ke topik',s:kode,r:r,legacy:r.umum};
      idx[r.id]={type:'rumpun',id:r.id,nama:r.nama,s:kode,r:r,legacy:lr,subIds:semuaSub}})});
  function semuaSoal(){return Array.from(new Set(SOAL.concat(BankSoal.ambil())))}
  function cocokSub(x,id){return x.subtopikId===id||(x.subtopikIds||[]).indexOf(id)>-1}
  function anggota(n,x){
    if(x.mataPelajaran!==n.s)return false;
    if(n.type==='subtes')return true;
    if(n.type==='sub')return cocokSub(x,n.id);
    if(n.type==='topik'&&cocokSub(x,n.id))return true;
    if(n.type==='rumpun'&&String(x.subtopikId||'').indexOf(n.id+'.')===0)return true;
    if(n.legacy.indexOf(x.topik)>-1)return true;
    return !!n.subIds&&n.subIds.some(function(id){return cocokSub(x,id)})}
  function dasar(){if(base)return base;var S=semuaSoal(),by={};S.forEach(function(x){by[x.mataPelajaran+'|'+x.id]=x});return base={S:S,by:by,R:Riwayat.ambil()}}
  // soal = soal unik tersedia; uniq = soal unik yang pernah dikerjakan; n = jumlah percobaan (attempt); b = percobaan benar
  function ukur(n){if(cache[n.id])return cache[n.id];var d=dasar();
    var ms=d.S.filter(function(x){return anggota(n,x)}),ids={},np=0,b=0;
    d.R.forEach(function(e){if(e.mapel!==n.s)return;var x=d.by[e.mapel+'|'+e.id];
      var ok=x?anggota(n,x):(n.type==='subtes'||(n.type!=='sub'&&n.legacy.indexOf(e.topik)>-1));
      if(!ok)return;np++;if(e.b)b++;ids[e.id]=1});
    var uniq=Math.min(Object.keys(ids).length,ms.length),u={soal:ms.length,uniq:uniq,n:np,b:b,acc:np?Math.round(b/np*100):null,cov:ms.length?Math.round(uniq/ms.length*100):0};
    u.status=!u.soal?'kosong':!u.n?'belum':(u.n>=MIN_PERLU&&u.acc<AKU_PERLU)?'perlu':(u.n>=MIN_KUASAI&&u.acc>=AKU_KUASAI&&u.uniq>=Math.min(MIN_UNIK,u.soal))?'dikuasai':'sedang';
    return cache[n.id]=u}
  function alasan(u){var s=u.status;
    if(s==='kosong')return 'Belum ada soal yang terhubung ke materi ini.';
    if(s==='belum')return 'Kamu belum mengerjakan soal di materi ini.';
    if(s==='perlu')return 'Akurasi '+u.acc+'% dari '+u.n+' percobaan, di bawah batas '+AKU_PERLU+'%.';
    if(s==='dikuasai')return 'Akurasi '+u.acc+'% dari '+u.n+' percobaan pada '+u.uniq+' soal berbeda.';
    if(u.n<MIN_KUASAI)return 'Baru '+u.n+' percobaan. Dikuasai setelah minimal '+MIN_KUASAI+' percobaan dengan akurasi '+AKU_KUASAI+'% ke atas.';
    if(u.acc<AKU_KUASAI)return 'Akurasi '+u.acc+'%. Capai '+AKU_KUASAI+'% atau lebih untuk dikuasai.';
    return 'Kerjakan lebih banyak soal yang berbeda (baru '+u.uniq+' dari minimal '+Math.min(MIN_UNIK,u.soal)+').'}
  function topikTampak(r){return r.topik}
  function subDari(n){var o=[];
    if(n.type==='topik')n.t.sub.forEach(function(sb){o.push(idx[sb.id])});
    else if(n.type==='rumpun')topikTampak(n.r).forEach(function(t){t.sub.forEach(function(sb){o.push(idx[sb.id])})});
    else if(n.type==='subtes')taksonomiMapel(n.s).rumpun.forEach(function(r){topikTampak(r).forEach(function(t){t.sub.forEach(function(sb){o.push(idx[sb.id])})})});
    return o}
  // Samakan klasifikasi "Belum cukup data" dengan ringkasan Statistik.
  function statusTampil(u){return u.status==='sedang'&&u.n>0&&u.n<MIN_PERLU?'data':u.status}
  function filterAktif(){return !!mt.st}
  function cocokStatus(n){
    if(!mt.st)return true;
    // Filter pada topik/rumpun harus mengikuti status subtopiknya,
    // bukan status agregat induk yang dapat berbeda.
    if(n.type==='topik')return n.t.sub.some(function(sb){return lolos(idx[sb.id],true)});
    if(n.type==='rumpun')return n.r.topik.some(function(t){return t.sub.some(function(sb){return lolos(idx[sb.id],true)})});
    return true;
  }
  function lolos(n,abaikanInduk){
    var u=ukur(n),statusOk=!mt.st||mt.st===statusTampil(u);
    if(n.type==='subtes'||n.type==='rumpun'||n.type==='topik'){
      return abaikanInduk?statusOk:cocokStatus(n);
    }
    return statusOk;
  }
  function tampakTopik(r,t){return lolos(idx[t.id])}
  var CH='<svg viewBox="0 0 24 24"><path d="M9 6l6 6-6 6"/></svg>';
  function titik(u){var st=statusTampil(u),label=st==='data'?'Belum Cukup Data':STATUS[st];return '<span class="mt-dot st-'+st+'" role="img" aria-label="Status: '+label+'" title="'+label+'"></span>'}
  function hitungTeks(u){return u.soal?u.soal+' soal':'0 soal'}
  var IKON_RUMPUN = {
    'Bilangan dan Operasi': '/cdn-cgi/image/format=auto,width=96,quality=78/https://raw.githubusercontent.com/filalunaaa/utbk/544553dee8156a27cdbfc6b5300c8ffc63c80ee9/rumpun-bilangan-operasi.png.png',
    'Aljabar': '/cdn-cgi/image/format=auto,width=96,quality=78/https://raw.githubusercontent.com/filalunaaa/utbk/544553dee8156a27cdbfc6b5300c8ffc63c80ee9/rumpun-aljabar.png.png',
    'Geometri dan Pengukuran': '/cdn-cgi/image/format=auto,width=96,quality=78/https://raw.githubusercontent.com/filalunaaa/utbk/544553dee8156a27cdbfc6b5300c8ffc63c80ee9/rumpun-geometri-pengukuran.png.png',
    'Analisis Data dan Statistika': '/cdn-cgi/image/format=auto,width=96,quality=78/https://raw.githubusercontent.com/filalunaaa/utbk/544553dee8156a27cdbfc6b5300c8ffc63c80ee9/rumpun-analisis-data-statistika.png.png',
    'Peluang dan Kombinatorika': '/cdn-cgi/image/format=auto,width=96,quality=78/https://raw.githubusercontent.com/filalunaaa/utbk/544553dee8156a27cdbfc6b5300c8ffc63c80ee9/rumpun-peluang-kombinatorika.png.png',
    'Kuantitas dan Aritmetika': '/cdn-cgi/image/format=auto,width=96,quality=78/https://raw.githubusercontent.com/filalunaaa/utbk/544553dee8156a27cdbfc6b5300c8ffc63c80ee9/rumpun-kuantitas-aritmetika.png.png',
    'Aljabar dan Pemodelan': '/cdn-cgi/image/format=auto,width=96,quality=78/https://raw.githubusercontent.com/filalunaaa/utbk/544553dee8156a27cdbfc6b5300c8ffc63c80ee9/rumpun-aljabar-pemodelan.png.png',
    'Peluang dan Pengambilan Keputusan': '/cdn-cgi/image/format=auto,width=96,quality=78/https://raw.githubusercontent.com/filalunaaa/utbk/544553dee8156a27cdbfc6b5300c8ffc63c80ee9/rumpun-peluang-pengambilan-keputusan.png.png',
    'Topik Lanjutan': '/cdn-cgi/image/format=auto,width=96,quality=78/https://raw.githubusercontent.com/filalunaaa/utbk/544553dee8156a27cdbfc6b5300c8ffc63c80ee9/rumpun-topik-lanjutan.png.png'
  };
  function ikonRumpun(n) {
    var src = n.type === 'rumpun' ? IKON_RUMPUN[n.nama] : '';
    return src ? '<img class="mt-rumpun-icon" src="' + src + '" alt="" width="32" height="32" loading="eager" fetchpriority="high" decoding="async">' : '';
  }
  function baris(n,anak,lbl){var u=ukur(n),a=mt.sel===n.id,b=mt.buka[n.id];
    return '<div class="mt-row'+(a?' aktif':'')+'"><button type="button" class="mt-chev" data-tog="'+n.id+'" aria-expanded="'+(!!b)+'" aria-label="Buka atau tutup '+esc(n.nama)+'"'+(anak?'':' disabled')+'>'+CH+'</button><button type="button" class="mt-nama" data-pilih="'+n.id+'"'+(a?' aria-current="true"':'')+'>'+titik(u)+ikonRumpun(n)+'<span class="tx">'+esc(lbl||n.nama)+'</span><span class="mt-n'+(u.soal?'':' nol')+'">'+hitungTeks(u)+'</span></button></div>'}
  // ---------- Pencarian ----------
  function norm(s){return String(s||'').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g,'')}
  function sorot(teks,terms){var low=teks.toLowerCase(),mark=new Array(teks.length+1).join('0').split('');
    terms.forEach(function(t){if(!t)return;var i=low.indexOf(t);while(i>-1){for(var k=i;k<i+t.length;k++)mark[k]='1';i=low.indexOf(t,i+t.length)}});
    var o='',on=false;for(var j=0;j<teks.length;j++){var m=mark[j]==='1';if(m&&!on){o+='<mark>';on=true}if(!m&&on){o+='</mark>';on=false}o+=esc(teks[j])}
    return o+(on?'</mark>':'')}
  function cari(q){var terms=norm(q).split(/\s+/).filter(Boolean),out=[];
    Object.keys(TAKSONOMI).forEach(function(k){var sn=TAKSONOMI[k].nama;
      TAKSONOMI[k].rumpun.forEach(function(r){
        var tp=topikTampak(r);
        function tambah(n,path,desk,tipe){var nama=norm(n.nama),hay=nama+' '+norm(path)+' '+norm(desk),ok=terms.every(function(t){return hay.indexOf(t)>-1});if(!ok)return;
          var skor=terms.every(function(t){return nama.indexOf(t)===0||nama.indexOf(' '+t)>-1})?0:terms.every(function(t){return nama.indexOf(t)>-1})?1:2;
          out.push({n:n,path:path,tipe:tipe,skor:skor*10+({rumpun:0,topik:1,sub:2}[tipe])})}
        tambah(idx[r.id],sn,'','rumpun');
        tp.forEach(function(t){tambah(idx[t.id],sn+' › '+r.nama,t.desk,'topik');
          t.sub.forEach(function(sb){tambah(idx[sb.id],sn+' › '+r.nama+' › '+t.nama,t.desk,'sub')})})})});
    out.sort(function(a,b){return a.skor-b.skor||a.n.nama.localeCompare(b.n.nama)});
    return {terms:terms,hasil:out}}
  function renderNav(){var el=$('mt-nav'),q=mt.q.trim(),T=taksonomiMapel(mt.s);
    if(q){var c=cari(q),sh=c.hasil.slice(0,40);lastHasil=sh;
      el.innerHTML=sh.length?'<div class="mt-info-cari">'+c.hasil.length+' hasil'+(c.hasil.length>sh.length?' (menampilkan '+sh.length+' teratas)':'')+'. Tekan Enter untuk membuka yang pertama.</div>'+sh.map(function(x){var u=ukur(x.n);
        return '<button type="button" class="mt-hasil" data-pilih="'+x.n.id+'">'+titik(u)+'<span><b>'+sorot(x.n.nama,c.terms)+'</b><small>'+esc(x.path)+' · '+hitungTeks(u)+'</small></span><span class="mt-tipe">'+({rumpun:'Rumpun',topik:'Topik',sub:'Subtopik'}[x.tipe])+'</span></button>'}).join(''):'<p class="muted mt-kosong">Tidak ada materi yang cocok dengan &ldquo;'+esc(q)+'&rdquo;.</p>';return}
    lastHasil=[];
    // Saat filter status aktif, tampilkan hanya subtopik yang statusnya cocok.
    // Jangan tampilkan rumpun/topik induk: status agregat induk tidak menentukan
    // apakah setiap subtopik perlu penguatan atau masih kekurangan data.
    if(mt.st){
      var daftar=[];
      T.rumpun.forEach(function(r){r.topik.forEach(function(t){t.sub.forEach(function(sb){
        var n=idx[sb.id],u=ukur(n);
        if(statusTampil(u)===mt.st)daftar.push(n);
      })})});
      daftar.sort(function(a,b){return a.nama.localeCompare(b.nama)});
      el.innerHTML=daftar.length
        ?'<ul class="mt-tree mt-status-list" role="list">'+daftar.map(function(n){return '<li class="mt-s">'+baris(n,false)+'</li>'}).join('')+'</ul>'
        :'<p class="muted mt-kosong">Tidak ada subtopik dengan status '+esc(mt.st==='data'?'Belum cukup data':STATUS[mt.st]||mt.st)+' pada mapel ini.</p>';
      return;
    }
    var out='<ul class="mt-tree" role="tree">';
    T.rumpun.forEach(function(r){var tp=r.topik.filter(function(t){return tampakTopik(r,t)}),um=idx[r.id+'.umum'],umOk=r.umum.length&&ukur(um).soal>0&&lolos(um);
      if(!tp.length&&!umOk&&filterAktif())return;
      var rn=idx[r.id],ob=mt.buka[r.id];
      out+='<li class="mt-r" role="treeitem">'+baris(rn,true);
      if(ob){out+='<ul>';tp.forEach(function(t){var tn=idx[t.id],tb=mt.buka[t.id];
          out+='<li class="mt-t" role="treeitem">'+baris(tn,t.sub.length>0);
          if(tb&&t.sub.length){var subsTampil=t.sub.filter(function(sb){return !mt.st||lolos(idx[sb.id],true)});out+='<ul>'+subsTampil.map(function(sb){return '<li class="mt-s">'+baris(idx[sb.id],false)+'</li>'}).join('')+'</ul>'}
          out+='</li>'});
        if(umOk||(r.umum.length&&!filterAktif()&&ukur(um).soal>0))out+='<li class="mt-t">'+baris(um,false,'Belum diklasifikasikan')+'</li>';
        out+='</ul>'}
      out+='</li>'});
    el.innerHTML=out+'</ul>'+(out.indexOf('<li')<0?'<p class="muted mt-kosong">Tidak ada materi untuk filter ini.</p>':'')}
  // ---------- Detail kontekstual ----------
  function rantai(n){var a=[idx['s:'+n.s]];if(n.r)a.push(idx[n.r.id]);if(n.type==='sub'||n.type==='topik'){a.push(idx[n.t.id])}if(n.type==='sub'||n.type==='umum')a.push(n);return a}
  function crumbHTML(n){var a=rantai(n);
    return a.map(function(x,i){return i===a.length-1?'<span aria-current="page">'+esc(x.nama)+'</span>':'<button type="button" data-pilih="'+x.id+'">'+esc(x.nama)+'</button>'}).join('<span aria-hidden="true">›</span>')}
  function deskripsi(n){
    if(n.type==='subtes'){var rr=taksonomiMapel(n.s).rumpun.map(function(r){return topikTampak(r).length}).filter(Boolean).length;return 'Ringkasan seluruh materi '+n.nama+': '+rr+' rumpun, '+subDari(n).length+' subtopik.'}
    if(n.type==='rumpun'){var tp=topikTampak(n.r).map(function(t){return t.nama});return tp.length?'Mencakup '+tp.length+' topik: '+tp.slice(0,4).join(', ')+(tp.length>4?' dan '+(tp.length-4)+' lainnya':'')+'.':'Belum ada topik yang tampil di rumpun ini.'}
    if(n.type==='topik')return n.t.desk;
    if(n.type==='sub')return 'Subtopik dari topik “'+n.t.nama+'”. '+n.t.desk;
    return 'Soal dari topik lama yang belum dapat dipetakan ke topik atau subtopik secara meyakinkan. Soal tetap bisa dilatih.'}
  function distribusi(n){var subs=subDari(n);if(!subs.length)return '';
    var c={belum:0,sedang:0,perlu:0,dikuasai:0,kosong:0};subs.forEach(function(s){c[ukur(s).status]++});
    var tot=subs.length;
    if(c.kosong===tot)return '<p class="mt-alasan">Belum ada soal yang ditandai ke subtopik, jadi status subtopik belum tersedia. Status di atas dihitung dari kategori soal yang sudah ada.</p>';
    return '<div class="mt-bagian">Status '+tot+' subtopik</div><div class="mt-dist" role="img" aria-label="Distribusi status subtopik">'+['dikuasai','sedang','perlu','belum'].map(function(k){return c[k]?'<i class="st-'+k+'" style="width:'+(c[k]/tot*100)+'%"></i>':''}).join('')+'</div>'
      +'<div class="mt-legenda">'+['dikuasai','sedang','perlu','belum','kosong'].filter(function(k){return c[k]}).map(function(k){return '<span><span class="mt-dot st-'+k+'"></span>'+STATUS[k]+' '+c[k]+'</span>'}).join('')+'</div>'}
  function anakDari(n){
    if(n.type==='subtes')return taksonomiMapel(n.s).rumpun.filter(function(r){return topikTampak(r).length||ukur(idx[r.id]).soal}).map(function(r){return idx[r.id]});
    if(n.type==='rumpun'){var k=topikTampak(n.r).map(function(t){return idx[t.id]});var um=idx[n.r.id+'.umum'];if(n.r.umum.length&&ukur(um).soal>0)k.push(um);return k}
    if(n.type==='topik')return n.t.sub.map(function(sb){return idx[sb.id]});
    return []}
  // ===== Statistik per materi: ringkasan hasil, grafik perkembangan, dan akurasi per tingkat =====
  mt.gp='30';mt.gm='jumlah';
  // Ukuran grafik mengikuti lebar kontainer sebenarnya, termasuk setelah panel tersembunyi dibuka.
  var stGrafikObserver=null,stGrafikTarget=null;
  function pantauUkuranGrafik(el){
    if(typeof ResizeObserver==='undefined'||!el||stGrafikTarget===el)return;
    if(stGrafikObserver)stGrafikObserver.disconnect();
    stGrafikTarget=el;
    stGrafikObserver=new ResizeObserver(function(entries){
      var entry=entries&&entries[0],lebar=Math.round(entry&&entry.contentRect?entry.contentRect.width:0);
      if(lebar<1||!el.isConnected||$('materi').hidden)return;
      var target=Math.max(260,lebar),tergambar=Number(el.dataset.chartWidth||0);
      if(tergambar&&Math.abs(target-tergambar)<2)return;
      var aktif=idx[mt.sel]||idx['s:'+mt.s];
      if(aktif)lukisStat(aktif);
    });
    stGrafikObserver.observe(el);
  }
  function sinkronKontrolStatistik(){
    var mobile=window.matchMedia&&window.matchMedia('(max-width: 620px)').matches;
    var groups=[
      {selector:'.mt-stat-period',key:'sp',active:mt.gp},
      {selector:'.mt-stat-metric',key:'sm',active:mt.gm}
    ];
    groups.forEach(function(g){
      var wrap=$('mt-detail')&&$('mt-detail').querySelector(g.selector);
      if(!wrap)return;
      var set=function(el,styles){
        Object.keys(styles).forEach(function(k){el.style.setProperty(k,styles[k],'important')});
      };
      set(wrap,{
        display:'inline-flex', 'align-items':'center', 'flex-wrap':'nowrap',
        gap:'0', padding:'0', border:'0', 'border-radius':'9px',
        background:'#F2F0EC', overflow:'hidden', 'box-shadow':'none',
        width:mobile?'100%':'auto', 'max-width':'100%'
      });
      wrap.querySelectorAll('button').forEach(function(btn){
        var active=btn.dataset[g.key]===g.active;
        btn.setAttribute('aria-pressed',String(active));
        btn.dataset.active=String(active);
        set(btn,{
          display:'inline-flex', 'align-items':'center', 'justify-content':'center',
          'flex':mobile?'1 1 0':'0 0 auto', 'min-width':'0',
          'min-height':mobile?'34px':'35px', margin:'0',
          padding:mobile?'5px 9px':'6px 12px', border:'0',
          'border-radius':active?'9px':'0',
          background:active?'#141413':'transparent',
          color:active?'#FFFFFF':'#6E6D68',
          'font-family':'Fredoka, system-ui, sans-serif',
          'font-size':mobile?'.65rem':'.69rem',
          'font-weight':active?'600':'500', 'line-height':'1.2',
          'white-space':'nowrap', 'box-shadow':'none', transform:'none',
          cursor:'pointer'
        });
      });
    });
  }
  function entriNode(n){var d=dasar();return d.R.filter(function(e){if(e.mapel!==n.s||!isFinite(e.t))return false;var x=d.by[e.mapel+'|'+e.id];
      return x?anggota(n,x):(n.type==='subtes'||(n.type!=='sub'&&n.legacy.indexOf(e.topik)>-1))}).map(function(e){var x=d.by[e.mapel+'|'+e.id];return {t:e.t,b:!!e.b,k:e.j===null||e.j===undefined,lv:x&&x.tingkatKesulitan}})}
  function statCard(n){var u=ukur(n),h='<div class="card st-kartu"><b>Statistik</b>';
    if(!u.soal)return h+'<p class="muted" style="margin:6px 0 0">Statistik muncul setelah materi ini punya soal.</p></div>';
    var E=entriNode(n);
    if(!E.length)return h+'<div class="gr-kosong"><svg viewBox="0 0 24 24"><path d="M3 3v18h18"/><path d="M7 15l4-4 3 3 5-6"/></svg><b>Belum ada pengerjaan di materi ini.</b><p class="muted">Kerjakan soalnya dan grafik perkembanganmu akan muncul di sini.</p></div></div>';
    var tot=E.length,bn=E.filter(function(e){return !e.k&&e.b}).length,sl=E.filter(function(e){return !e.k&&!e.b}).length,ko=E.filter(function(e){return e.k}).length,pc=function(v){return Math.round(v/tot*100)};
    h+='<div class="st-bar" role="img" aria-label="Benar '+bn+', salah '+sl+', kosong '+ko+'">'+(bn?'<i class="st-b" style="width:'+(bn/tot*100)+'%"></i>':'')+(sl?'<i class="st-s" style="width:'+(sl/tot*100)+'%"></i>':'')+(ko?'<i class="st-k" style="width:'+(ko/tot*100)+'%"></i>':'')+'</div>'
      +'<div class="st-legend"><span class="lg-b">Benar '+bn+' ('+pc(bn)+'%)</span><span class="lg-s">Salah '+sl+' ('+pc(sl)+'%)</span>'+(ko?'<span class="lg-k">Kosong '+ko+'</span>':'')+'</div>'
      +'<div class="gr-ctrl"><div class="seg mt-stat-period" role="group" aria-label="Periode">'+[['7','7 Hari'],['30','30 Hari'],['semua','Semua Waktu']].map(function(p){return '<button type="button" data-sp="'+p[0]+'" aria-pressed="'+(mt.gp===p[0])+'">'+p[1]+'</button>'}).join('')+'</div>'
      +'<div class="seg mt-stat-metric" role="group" aria-label="Metrik">'+[['jumlah','Total Percobaan'],['akurasi','Akurasi Kumulatif']].map(function(p){return '<button type="button" data-sm="'+p[0]+'" aria-pressed="'+(mt.gm===p[0])+'">'+p[1]+'</button>'}).join('')+'</div></div>'
      +'<div id="st-grafik" class="grafik"></div>';
    var lv=['mudah','sedang','sulit'].map(function(k){var a=E.filter(function(e){return e.lv===k});if(!a.length)return '';var b=a.filter(function(e){return !e.k&&e.b}).length,ac=Math.round(b/a.length*100);
      return '<div class="st-lv"><span>'+k.charAt(0).toUpperCase()+k.slice(1)+'</span><div class="progress" role="progressbar" aria-valuenow="'+ac+'" aria-valuemin="0" aria-valuemax="100"><div class="progress-bar" style="width:'+ac+'%"></div></div><b>'+ac+'% <small>('+a.length+')</small></b></div>'}).join('');
    if(lv)h+='<p class="label" style="margin-bottom:4px">Akurasi per tingkat kesulitan</p>'+lv;
    return h+'</div>'}
  function tglKey(d){return d.getFullYear()+'-'+d.getMonth()+'-'+d.getDate()}
  function lukisStat(n){
    var el=$('st-grafik');if(!el||!n)return;
    pantauUkuranGrafik(el);
    var lebarAktual=Math.round(el.getBoundingClientRect().width||el.clientWidth||0);
    if(lebarAktual<1){el.dataset.chartWidth='';return}
    var E=entriNode(n);if(!E.length){el.innerHTML='';el.dataset.chartWidth='';return}
    var per={};
    E.forEach(function(e){
      var k=tglKey(new Date(e.t)),o=per[k]||(per[k]={n:0,b:0});
      o.n++;if(!e.k&&e.b)o.b++
    });
    var hi=new Date();hi.setHours(0,0,0,0);
    var awal=new Date(Math.min.apply(null,E.map(function(e){return e.t})));
    awal.setHours(0,0,0,0);
    var aw=new Date(awal);
    if(mt.gp!=='semua')aw.setTime(hi.getTime()-((Number(mt.gp)-1)*86400000));
    aw.setHours(0,0,0,0);
    var kumN=0,kumB=0;
    Object.keys(per).forEach(function(k){
      var z=k.split('-'),d=new Date(Number(z[0]),Number(z[1]),Number(z[2]));
      if(d<aw){kumN+=per[k].n;kumB+=per[k].b}
    });
    var pts=[];
    for(var d=new Date(aw);d<=hi;d.setDate(d.getDate()+1)){
      var o=per[tglKey(d)]||{n:0,b:0};
      kumN+=o.n;kumB+=o.b;
      pts.push({d:new Date(d),n:kumN,b:kumB,acc:kumN?Math.round(kumB/kumN*100):null,harian:o.n})
    }
    var m=mt.gm,val=function(p){return m==='jumlah'?p.n:p.acc};
    var ada=pts.filter(function(p){return m==='akurasi'?p.acc!==null:true});
    if(!ada.length){el.innerHTML='<p class="muted" style="text-align:center;padding:24px 0">Belum ada pengerjaan pada periode ini. Pilih periode yang lebih panjang.</p>';return}
    var W=Math.max(260,lebarAktual),H=220,pl=34,pr=10,pt=14,pb=28;
    var ymax=m==='akurasi'?100:Math.max(4,Math.ceil(Math.max.apply(null,pts.map(function(p){return p.n}))*1.15));
    var X=function(i){return pl+(pts.length===1?(W-pl-pr)/2:i*(W-pl-pr)/(pts.length-1))},Y=function(v){return pt+(H-pt-pb)*(1-v/ymax)};
    var ix=[];pts.forEach(function(p,i){if(m==='akurasi'?p.acc!==null:true)ix.push(i)});
    var path='';
    ix.forEach(function(i,k){
      var x=X(i),y=Y(val(pts[i]));
      if(!k)path='M'+x+' '+y;
      else{var px=X(ix[k-1]),py=Y(val(pts[ix[k-1]])),mx=(px+x)/2;path+=' C'+mx+' '+py+' '+mx+' '+y+' '+x+' '+y}
    });
    var base=H-pb,area=ix.length>1?path+' L'+X(ix[ix.length-1])+' '+base+' L'+X(ix[0])+' '+base+' Z':'',grid='';
    for(var g=0;g<=4;g++){
      var v=ymax*g/4,y=Y(v);
      grid+='<line x1="'+pl+'" x2="'+(W-pr)+'" y1="'+y+'" y2="'+y+'" stroke="var(--border)" stroke-width="1"/><text x="'+(pl-6)+'" y="'+(y+4)+'" text-anchor="end" font-size="10.5" fill="var(--muted)">'+Math.round(v)+(m==='akurasi'?'%':'')+'</text>'
    }
    var st=Math.ceil(pts.length/Math.max(2,Math.floor((W-pl-pr)/62))),lb='';
    pts.forEach(function(p,i){if(i%st===0)lb+='<text x="'+X(i)+'" y="'+(H-8)+'" text-anchor="middle" font-size="10.5" fill="var(--muted)">'+p.d.toLocaleDateString('id-ID',{day:'numeric',month:'short'})+'</text>'});
    var dots=pts.length<=45?ix.map(function(i){return '<circle cx="'+X(i)+'" cy="'+Y(val(pts[i]))+'" r="3.5" fill="var(--card)" stroke="var(--primary)" stroke-width="2"/>'}).join(''):'';
    el.innerHTML='<svg viewBox="0 0 '+W+' '+H+'" height="'+H+'" preserveAspectRatio="none" role="img" aria-label="Grafik kumulatif '+(m==='jumlah'?'total percobaan':'akurasi')+' untuk '+esc(n.nama)+'">'+grid+(area?'<defs><linearGradient id="mt-area-gradient" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="var(--primary)" stop-opacity=".18"/><stop offset="58%" stop-color="var(--primary)" stop-opacity=".08"/><stop offset="100%" stop-color="var(--primary)" stop-opacity="0"/></linearGradient></defs><path d="'+area+'" fill="url(#mt-area-gradient)"/>':'')+'<path d="'+path+'" fill="none" stroke="var(--primary)" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/>'+dots+lb+'<circle id="st-hov" r="5" fill="var(--primary)" stroke="#fff" stroke-width="2" display="none"/></svg><div class="gr-tip" id="st-tip" hidden></div>';
    el.dataset.chartWidth=String(W);
    var svg=el.querySelector('svg'),tip=$('st-tip'),hov=$('st-hov');
    var tunjuk=function(ev){
      var rc=svg.getBoundingClientRect(),x=(ev.clientX-rc.left)/rc.width*W,b=0,jb=1e9;
      pts.forEach(function(p,i){var j=Math.abs(X(i)-x);if(j<jb){jb=j;b=i}});
      var p=pts[b];
      tip.innerHTML='<b>'+p.d.toLocaleDateString('id-ID',{weekday:'short',day:'numeric',month:'short'})+'</b><br>'+p.n+' total percobaan · '+(p.acc===null?'belum ada akurasi':p.acc+'% akurasi kumulatif')+(p.harian?' · +'+p.harian+' hari ini':'');
      tip.hidden=false;
      var v=val(p);if(v!==null){hov.setAttribute('cx',X(b));hov.setAttribute('cy',Y(v));hov.removeAttribute('display')}else hov.setAttribute('display','none');
      tip.style.left=Math.min(Math.max(X(b)/W*rc.width,70),rc.width-70)+'px'
    };
    svg.addEventListener('pointermove',tunjuk);svg.addEventListener('pointerdown',tunjuk);
    svg.addEventListener('pointerleave',function(){tip.hidden=true;hov.setAttribute('display','none')})
  }
  $('mt-detail').addEventListener('click',function(e){var a=e.target.closest('[data-sp]'),b=e.target.closest('[data-sm]');if(!a&&!b)return;
    if(a)mt.gp=a.dataset.sp;if(b)mt.gm=b.dataset.sm;
    sinkronKontrolStatistik();
    lukisStat(idx[mt.sel]||idx['s:'+mt.s])});
  var _rs=null;window.addEventListener('resize',function(){clearTimeout(_rs);_rs=setTimeout(function(){if(!$('materi').hidden){sinkronKontrolStatistik();lukisStat(idx[mt.sel]||idx['s:'+mt.s])}},150)});
  // Materi disusun sesuai tingkat taksonomi. Rumpun berisi pengantar dan hubungan antartopik;
  // uraian yang lebih rinci akan ditempatkan pada halaman topik dan subtopik masing-masing.
  var MATERI_PEMBELAJARAN={
    'pk.bilangan-dan-operasi': "<p>Bilangan dipakai untuk menyatakan banyaknya sesuatu, ukuran, perubahan, dan perbandingan. Dalam soal Pengetahuan Kuantitatif, bilangan bisa muncul sebagai bilangan bulat, pecahan, desimal, persentase, rasio, atau bentuk pangkat. Tantangannya bukan sekadar menghitung, melainkan mengenali hubungan antarangka lalu memilih operasi yang paling tepat.</p>\n\n<h4>Cakupan pembelajaran</h4>\n<ol>\n<li><strong>Operasi Bilangan.</strong> Mengolah bilangan bulat, pecahan, dan desimal melalui penjumlahan, pengurangan, perkalian, pembagian, serta operasi campuran.</li>\n<li><strong>Rasio dan Perbandingan.</strong> Membandingkan dua besaran, memahami perbandingan senilai dan berbalik nilai, lalu menggunakan proporsi untuk mencari nilai yang belum diketahui.</li>\n<li><strong>Persentase.</strong> Menyatakan bagian dari keseluruhan dalam bentuk per seratus dan menggunakannya untuk menghitung diskon, kenaikan, penurunan, atau perubahan nilai.</li>\n<li><strong>Pangkat dan Bentuk Akar.</strong> Menyederhanakan perkalian berulang, menggunakan sifat-sifat pangkat, serta memahami hubungan antara pangkat dan akar.</li>\n</ol>\n<p>Keempat topik ini saling terhubung. Pecahan dapat diubah menjadi desimal atau persen; rasio dapat dinyatakan sebagai pecahan; dan operasi hitung menjadi alat untuk menyelesaikan semuanya.</p>\n\n<h4>1. Kenali bentuk bilangannya</h4>\n<p>Bilangan bulat mencakup bilangan negatif, nol, dan positif, misalnya $-4$, $0$, dan $7$. Pecahan menyatakan bagian dari suatu keseluruhan, misalnya $\\frac{3}{4}$. Desimal adalah cara lain menuliskan pecahan, misalnya $0{,}75 = \\frac{3}{4}$. Memilih bentuk yang tepat dapat membuat perhitungan jauh lebih sederhana.</p>\n<p>Contohnya, menghitung $25\\%$ dari $240$ sering lebih mudah dengan mengubah $25\\%$ menjadi $\\frac{1}{4}$, sehingga hasilnya $240 \\div 4 = 60$.</p>\n\n<h4>2. Pahami operasi dan tandanya</h4>\n<p>Penjumlahan menggabungkan nilai, pengurangan mencari selisih, perkalian dapat dipahami sebagai penjumlahan berulang, sedangkan pembagian membagi suatu jumlah menjadi bagian yang sama atau membandingkan berapa kali suatu nilai termuat di dalam nilai lain.</p>\n<p>Pada perkalian dan pembagian, tanda sejenis menghasilkan positif, sedangkan tanda berbeda menghasilkan negatif. Jadi, $(-6) \\times (-2) = 12$, tetapi $(-6) \\times 2 = -12$. Untuk penjumlahan bilangan berlainan tanda, bandingkan nilai mutlaknya: $-9 + 4 = -5$ karena nilai negatifnya lebih besar.</p>\n\n<h4>3. Ikuti urutan operasi</h4>\n<p>Operasi campuran tidak dikerjakan sembarang dari kiri ke kanan. Kerjakan tanda kurung terlebih dahulu, kemudian pangkat atau akar, lalu perkalian dan pembagian dari kiri ke kanan, terakhir penjumlahan dan pengurangan dari kiri ke kanan.</p>\n<p>Contoh: $18 - 2 \\times (3 + 4)$. Selesaikan kurung menjadi $7$, hitung perkalian $2 \\times 7 = 14$, lalu kurangkan: $18 - 14 = \\mathbf{4}$.</p>\n\n<h4>4. Operasi pecahan dan desimal</h4>\n<p>Untuk menjumlahkan atau mengurangkan pecahan, samakan penyebutnya terlebih dahulu. Untuk perkalian, kalikan pembilang dengan pembilang dan penyebut dengan penyebut. Untuk pembagian, kalikan pecahan pertama dengan kebalikan pecahan kedua.</p>\n<p>Misalnya, $\\frac{1}{2} + \\frac{1}{3} = \\frac{3}{6} + \\frac{2}{6} = \\frac{5}{6}$. Sementara itu, $\\frac{2}{3} \\div \\frac{4}{5} = \\frac{2}{3} \\times \\frac{5}{4} = \\frac{10}{12} = \\frac{5}{6}$. Sederhanakan hasil akhir selama pembilang dan penyebut masih memiliki faktor persekutuan.</p>\n<p>Pada desimal, perhatikan nilai tempat. Saat menjumlahkan atau mengurangkan, sejajarkan tanda koma. Saat mengalikan, hitung seperti bilangan bulat terlebih dahulu, lalu tentukan banyak angka di belakang koma pada hasilnya. Contoh: $2{,}4 \\times 0{,}5 = 1{,}20 = 1{,}2$.</p>\n\n<h4>5. Hubungkan rasio dan persentase</h4>\n<p>Rasio $2:3$ berarti setiap $2$ bagian dari besaran pertama berpasangan dengan $3$ bagian dari besaran kedua. Rasio hanya dapat dibandingkan dengan benar ketika satuan dan urutan besaran jelas. Pada perbandingan senilai, ketika satu besaran dikalikan faktor tertentu, besaran pasangannya ikut dikalikan faktor yang sama. Pada perbandingan berbalik nilai, hasil kali kedua besaran tetap.</p>\n<p>Persentase berarti bagian per seratus. Karena itu, $15\\% = \\frac{15}{100} = 0{,}15$. Jika sebuah barang seharga $\\text{Rp}\\,80.000$ mendapat diskon $15\\%$, besar diskonnya adalah $0{,}15 \\times \\text{Rp}\\,80.000 = \\text{Rp}\\,12.000$. Harga setelah diskon menjadi $\\text{Rp}\\,80.000 - \\text{Rp}\\,12.000 = \\mathbf{\\text{Rp}\\,68.000}$.</p>\n<p>Perhatikan dasar persentasenya. Kenaikan $20\\%$ lalu penurunan $20\\%$ tidak mengembalikan nilai ke angka semula, karena persentase kedua dihitung dari nilai yang sudah berubah.</p>\n\n<h4>6. Gunakan sifat pangkat dan bentuk akar</h4>\n<p>Pangkat menyatakan perkalian berulang. Contohnya, $2^3 = 2 \\times 2 \\times 2 = 8$. Untuk bilangan pokok yang sama, perkalian pangkat menjumlahkan eksponen: $2^3 \\times 2^2 = 2^5 = 32$. Pembagian pangkat dengan bilangan pokok sama mengurangkan eksponen, selama bilangan pokok tidak nol.</p>\n<p>Bentuk akar merupakan kebalikan dari pemangkatan tertentu. Karena $9^2 = 81$, maka $\\sqrt{81} = 9$. Jangan menjumlahkan akar secara langsung seperti bilangan biasa; sederhanakan bentuknya terlebih dahulu bila memungkinkan.</p>\n\n<h4>Contoh terpadu</h4>\n<p>Sebuah wadah berkapasitas $1{,}5$ liter diisi air hingga $\\frac{2}{3}$ bagian. Berapa liter air yang diperlukan untuk mengisi $12$ wadah dengan tingkat pengisian yang sama?</p>\n<p>Isi satu wadah adalah $\\frac{2}{3} \\times 1{,}5 = \\frac{2}{3} \\times \\frac{3}{2} = 1$ liter. Untuk $12$ wadah, jumlah airnya $12 \\times 1 = \\mathbf{12}$ liter.</p>\n<p>Urutan berpikirnya penting: tentukan bagian yang terisi, hitung isi satu wadah, baru kalikan dengan jumlah wadah. Dengan begitu, angka $1{,}5$ liter tidak langsung dikalikan $12$ seolah-olah semua wadah terisi penuh.</p>\n\n<h4>Strategi saat mengerjakan soal</h4>\n<ul>\n<li><strong>Identifikasi besaran.</strong> Catat apa yang diketahui, apa yang ditanyakan, dan satuan yang digunakan.</li>\n<li><strong>Pilih representasi.</strong> Ubah pecahan, desimal, atau persen ke bentuk yang membuat perhitungan lebih mudah.</li>\n<li><strong>Tentukan hubungan.</strong> Putuskan apakah situasinya membutuhkan operasi hitung, rasio, persentase, atau kombinasi beberapa konsep.</li>\n<li><strong>Hitung seperlunya.</strong> Sederhanakan pecahan dan hindari langkah panjang yang tidak membantu.</li>\n<li><strong>Periksa kewajaran.</strong> Perkiraan kasar dapat mendeteksi hasil yang terlalu besar, terlalu kecil, atau salah satuan.</li>\n</ul>\n\n<h4>Kesalahan yang perlu dihindari</h4>\n<ul>\n<li>Mengerjakan semua operasi dari kiri ke kanan tanpa mengikuti prioritas operasi.</li>\n<li>Menjumlahkan pembilang dan penyebut pecahan secara langsung, misalnya menganggap $\\frac{1}{2} + \\frac{1}{3} = \\frac{2}{5}$.</li>\n<li>Menghitung persentase tanpa memastikan nilai dasar yang dikenai persentase.</li>\n<li>Membalik urutan rasio atau mencampur satuan sebelum membandingkan dua besaran.</li>\n<li>Menganggap hasil hitungan pasti benar tanpa memeriksa kembali makna dan kewajarannya.</li>\n</ul>\n\n<p><strong>Inti materi:</strong> kuasai arti bilangan dan hubungan antarbesaran sebelum mengejar kecepatan. Ketika bentuk angka berubah, nilai yang diwakilinya tetap sama; pilih bentuk yang paling memudahkanmu menyelesaikan soal.</p>"
  };
  function typesetMateri(target){
    var render=function(){
      if(!target.isConnected||!window.MathJax||typeof window.MathJax.typesetPromise!=='function')return;
      Promise.resolve(window.MathJax.startup&&window.MathJax.startup.promise)
        .then(function(){if(!target.isConnected)return;if(window.MathJax.typesetClear)window.MathJax.typesetClear([target]);return window.MathJax.typesetPromise([target])})
        .catch(function(err){console.warn('MathJax gagal merender materi:',err)});
    };
    if(window.MathJax&&typeof window.MathJax.typesetPromise==='function')render();
    else{var script=document.getElementById('MathJax-script');if(script)script.addEventListener('load',render,{once:true})}
  }

  // ---------- Lab Interaktif: eksperimen pecahan ----------
  // Bagian dapat dipilih satu per satu; perubahan penyebut mempertahankan
  // proporsi pilihan agar pengguna dapat mengamati pecahan senilai.
  function mountLabPecahan(root){
    if(!root||root.dataset.labReady==='1')return;
    root.dataset.labReady='1';
    var state={den:4,units:1,mode:'bar',selected:{0:true,1:true,2:true},dragging:false};
    root.innerHTML=
      '<div class="mt-lab-heading">'+
        '<div class="mt-lab-heading-copy">'+
          '<div class="mt-lab-kicker"><span class="mt-lab-kicker-mark"></span><span>LAB MATEMATIKA</span><span class="mt-lab-kicker-index">01 / BILANGAN</span></div>'+
          '<h3 id="mt-lab-title">Rakit pecahan</h3>'+
          '<p>Susun bagian, ubah pembagiannya, lalu amati bagaimana satu nilai dapat ditulis dalam beberapa bentuk.</p>'+
        '</div>'+
        '<button type="button" class="mt-lab-reset" data-lab-action="reset"><svg viewBox="0 0 20 20" aria-hidden="true"><path d="M4.2 8a6 6 0 1 1-.1 4M4 4.5V8h3.5"/></svg><span>Ulangi eksperimen</span></button>'+
      '</div>'+
      '<div class="mt-lab-layout">'+
        '<div class="mt-lab-workbench">'+
          '<div class="mt-lab-workbench-head"><span>01 <i>/</i> RUANG EKSPERIMEN</span>'+
            '<div class="mt-lab-mode" role="group" aria-label="Bentuk representasi pecahan">'+
              '<button type="button" data-lab-mode="bar" aria-pressed="true"><span class="mt-lab-mode-index">01</span><span>Batang</span></button>'+
              '<button type="button" data-lab-mode="circle" aria-pressed="false"><span class="mt-lab-mode-index">02</span><span>Lingkaran</span></button>'+
              '<button type="button" data-lab-mode="line" aria-pressed="false"><span class="mt-lab-mode-index">03</span><span>Garis bilangan</span></button>'+
            '</div>'+
          '</div>'+
          '<div class="mt-lab-board" data-lab-board></div>'+
          '<div class="mt-lab-hint-row"><span class="mt-lab-hint-mark">↳</span><p class="mt-lab-hint" data-lab-hint>Sentuh bagian untuk mengambil atau melepaskannya. Susunan awal ini bebas kamu ubah.</p></div>'+
        '</div>'+
        '<aside class="mt-lab-controls" aria-label="Kendali variabel eksperimen">'+
          '<div class="mt-lab-controls-heading"><span>02 <i>/</i> KENDALI VARIABEL</span><span>ATUR</span></div>'+
          '<div class="mt-lab-control"><div class="mt-lab-control-label"><span class="mt-lab-control-index">A</span><label for="mt-lab-den">Potongan dalam satu utuh</label><output data-lab-den-value>4 bagian</output></div><input id="mt-lab-den" data-lab-den type="range" min="2" max="12" step="1" value="4"><div class="mt-lab-range-label"><span>2 bagian</span><span>12 bagian</span></div></div>'+
          '<div class="mt-lab-control"><div class="mt-lab-control-label"><span class="mt-lab-control-index">B</span><label for="mt-lab-units">Jumlah benda utuh</label><output data-lab-units-value>1 utuh</output></div><input id="mt-lab-units" data-lab-units type="range" min="1" max="3" step="1" value="1"><div class="mt-lab-range-label"><span>1 utuh</span><span>3 utuh</span></div></div>'+
          '<div class="mt-lab-actions" aria-label="Perintah cepat"><button type="button" data-lab-action="fill"><span aria-hidden="true">＋</span> Ambil semua</button><button type="button" data-lab-action="clear"><span aria-hidden="true">−</span> Lepaskan semua</button></div>'+
          '<div class="mt-lab-result" data-lab-result aria-live="polite"></div>'+
        '</aside>'+
      '</div>';

    function has(i){return Object.prototype.hasOwnProperty.call(state.selected,String(i))}
    function selectedCount(){return Object.keys(state.selected).length}
    function gcd(a,b){while(b){var t=b;b=a%b;a=t}return a||1}
    function decimal(v){var s=(v).toFixed(3).replace(/0+$/,'').replace(/\.$/,'');return s.replace('.',',')}
    function setFirst(count){state.selected={};var max=state.units*state.den;count=Math.max(0,Math.min(max,count));for(var i=0;i<count;i++)state.selected[i]=true}
    function resultMarkup(){
      var count=selectedCount(),den=state.den,div=gcd(count,den),simpleN=count/div,simpleD=den/div;
      var frac=count+'/'+den,shortFrac=simpleD===1?String(simpleN):simpleN+'/'+simpleD;
      var expression=frac;
      if(shortFrac!==frac)expression+=' = '+shortFrac;
      if(count>den){var whole=Math.floor(count/den),rem=count%den;expression+=' = '+whole+(rem?' '+rem+'/'+den:'')}
      expression+=' = '+decimal(count/den)+' = '+decimal(count/den*100)+'%';
      return '<div class="mt-lab-result-head"><span>03 <i>/</i> HASIL PENGAMATAN</span><span class="mt-lab-live">LIVE</span></div>'+
        '<div class="mt-lab-result-main"><div class="mt-lab-result-primary"><strong>'+shortFrac+'</strong><span>nilai pecahan</span></div><span class="mt-lab-piece-count">'+count+' / '+(state.units*den)+' potongan</span></div>'+
        '<div class="mt-lab-result-metrics"><div><span>Desimal</span><strong>'+decimal(count/den)+'</strong></div><div><span>Persentase</span><strong>'+decimal(count/den*100)+'%</strong></div></div>'+
        '<p>Satu potongan bernilai <b>1/'+den+'</b>. Ubah pilihanmu untuk melihat nilai yang ikut berubah.</p>'+
        '<div class="mt-lab-equation"><span>Kesetaraan</span><code>'+expression+'</code></div>';
    }
    function barBoard(){
      var out='<div class="mt-lab-bars">';
      for(var u=0;u<state.units;u++){
        out+='<div class="mt-lab-unit"><span class="mt-lab-unit-label">Utuh '+(u+1)+'</span><div class="mt-lab-pieces" style="--lab-den:'+state.den+'">';
        for(var p=0;p<state.den;p++){
          var index=u*state.den+p,on=has(index);
          out+='<button type="button" class="mt-lab-piece'+(on?' is-selected':'')+'" data-lab-piece="'+index+'" aria-pressed="'+on+'" aria-label="Utuh '+(u+1)+', bagian '+(p+1)+', '+(on?'dipilih':'belum dipilih')+'"><span>'+(p+1)+'</span></button>';
        }
        out+='</div></div>';
      }
      return out+'</div>';
    }
    function circleBoard(){
      var out='<div class="mt-lab-circles">';
      for(var u=0;u<state.units;u++){
        out+='<div class="mt-lab-circle-unit"><span class="mt-lab-unit-label">Utuh '+(u+1)+'</span><svg viewBox="0 0 140 140" role="group" aria-label="Lingkaran utuh '+(u+1)+' dibagi menjadi '+state.den+' bagian">';
        for(var p=0;p<state.den;p++){
          var index=u*state.den+p,a0=-Math.PI/2+(Math.PI*2*p/state.den),a1=-Math.PI/2+(Math.PI*2*(p+1)/state.den);
          var x0=70+55*Math.cos(a0),y0=70+55*Math.sin(a0),x1=70+55*Math.cos(a1),y1=70+55*Math.sin(a1);
          var path='M 70 70 L '+x0.toFixed(3)+' '+y0.toFixed(3)+' A 55 55 0 0 1 '+x1.toFixed(3)+' '+y1.toFixed(3)+' Z';
          var on=has(index);
          out+='<path class="mt-lab-wedge'+(on?' is-selected':'')+'" d="'+path+'" data-lab-piece="'+index+'" role="button" tabindex="0" aria-pressed="'+on+'" aria-label="Utuh '+(u+1)+', bagian '+(p+1)+', '+(on?'dipilih':'belum dipilih')+'"></path>';
        }
        out+='</svg></div>';
      }
      return out+'</div>';
    }
    function lineBoard(){
      var count=selectedCount(),max=state.units*state.den,x0=24,x1=376,y=43,step=(x1-x0)/max;
      var out='<div class="mt-lab-numberline-wrap"><svg class="mt-lab-numberline" viewBox="0 0 400 100" data-lab-line role="slider" tabindex="0" aria-label="Geser penanda untuk mengatur nilai pecahan" aria-valuemin="0" aria-valuemax="'+max+'" aria-valuenow="'+count+'"><line x1="'+x0+'" y1="'+y+'" x2="'+x1+'" y2="'+y+'" class="mt-lab-axis"></line>';
      for(var i=0;i<=max;i++){
        var x=x0+step*i,whole=i%state.den===0;
        out+='<line x1="'+x.toFixed(2)+'" y1="'+(whole?31:36)+'" x2="'+x.toFixed(2)+'" y2="'+(whole?55:50)+'" class="mt-lab-tick'+(whole?' is-whole':'')+'"></line>';
        if(whole)out+='<text x="'+x.toFixed(2)+'" y="72" text-anchor="middle" class="mt-lab-tick-label">'+(i/state.den)+'</text>';
      }
      var marker=x0+step*count;
      out+='<line x1="'+x0+'" y1="43" x2="'+marker.toFixed(2)+'" y2="43" class="mt-lab-filled-line"></line><circle cx="'+marker.toFixed(2)+'" cy="43" r="8" class="mt-lab-marker"></circle></svg><p>Seret titik pada garis untuk mengatur banyak bagian yang dipilih. Setiap langkah mewakili 1/'+state.den+'.</p></div>';
      return out;
    }
    function draw(){
      var board=root.querySelector('[data-lab-board]');
      if(!board)return;
      board.innerHTML=state.mode==='circle'?circleBoard():state.mode==='line'?lineBoard():barBoard();
      root.querySelector('[data-lab-result]').innerHTML=resultMarkup();
      root.querySelector('[data-lab-den-value]').textContent=state.den+' bagian';
      root.querySelector('[data-lab-units-value]').textContent=state.units+' utuh';
      root.querySelector('[data-lab-den]').value=state.den;
      root.querySelector('[data-lab-units]').value=state.units;
      root.querySelectorAll('[data-lab-mode]').forEach(function(b){b.setAttribute('aria-pressed',String(b.dataset.labMode===state.mode))});
      root.querySelector('[data-lab-hint]').textContent=state.mode==='line'?'Seret titik pada garis bilangan untuk mengatur banyak bagian yang dipilih.':state.mode==='circle'?'Pilih setiap irisan lingkaran untuk mengambil atau mengembalikannya.':'Ketuk bagian pada batang untuk mengambilnya atau melepaskannya kembali.';
    }
    function changeDen(next){
      next=Math.max(2,Math.min(12,Number(next)||4));
      var old=state.den;
      if(next!==old){
        var oldSelected=state.selected,updated={};
        for(var u=0;u<state.units;u++){
          var chosen=0;
          for(var p=0;p<old;p++)if(oldSelected[u*old+p])chosen++;
          var mapped=Math.round(chosen/old*next);
          for(var j=0;j<mapped;j++)updated[u*next+j]=true;
        }
        state.den=next;state.selected=updated;
      }
      draw();
    }
    root.addEventListener('input',function(e){
      if(e.target.matches('[data-lab-den]'))changeDen(e.target.value);
      else if(e.target.matches('[data-lab-units]')){
        var next=Math.max(1,Math.min(3,Number(e.target.value)||1));
        if(next<state.units){var max=next*state.den;Object.keys(state.selected).forEach(function(k){if(Number(k)>=max)delete state.selected[k]})}
        state.units=next;draw();
      }
    });
    // Hilangkan ring fokus yang hanya berasal dari pointer/touch.
    // Fokus keyboard tetap memakai :focus-visible agar navigasi aksesibel.
    root.addEventListener('pointerdown',function(){
      root.classList.add('mt-lab-pointer-active');
    },true);
    root.addEventListener('keydown',function(){
      root.classList.remove('mt-lab-pointer-active');
    },true);

    root.addEventListener('click',function(e){
      var mode=e.target.closest('[data-lab-mode]');
      if(mode){state.mode=mode.dataset.labMode;draw();return}
      var action=e.target.closest('[data-lab-action]');
      if(action){
        if(action.dataset.labAction==='fill'){state.selected={};for(var i=0;i<state.units*state.den;i++)state.selected[i]=true}
        else if(action.dataset.labAction==='clear')state.selected={};
        else if(action.dataset.labAction==='reset'){state.den=4;state.units=1;state.mode='bar';state.selected={0:true,1:true,2:true};}
        draw();return;
      }
      var piece=e.target.closest('[data-lab-piece]');
      if(piece){var index=Number(piece.dataset.labPiece);if(has(index))delete state.selected[index];else state.selected[index]=true;draw()}
    });
    root.addEventListener('keydown',function(e){
      var piece=e.target.closest('[data-lab-piece]');
      if(piece&&piece.tagName.toLowerCase()==='path'&&(e.key==='Enter'||e.key===' ')){
        e.preventDefault();var index=Number(piece.dataset.labPiece);if(has(index))delete state.selected[index];else state.selected[index]=true;draw();return;
      }
      if(e.target.matches('[data-lab-line]')&&['ArrowLeft','ArrowRight','Home','End'].indexOf(e.key)>-1){
        e.preventDefault();
        var count=selectedCount(),max=state.units*state.den;
        if(e.key==='ArrowLeft')count=Math.max(0,count-1);
        if(e.key==='ArrowRight')count=Math.min(max,count+1);
        if(e.key==='Home')count=0;
        if(e.key==='End')count=max;
        setFirst(count);draw();
      }
    });
    function setFromPointer(e){
      var svg=root.querySelector('[data-lab-line]');if(!svg)return;
      var rect=svg.getBoundingClientRect(),x=(e.clientX-rect.left)/Math.max(1,rect.width)*400;
      var ratio=Math.max(0,Math.min(1,(x-24)/352));
      setFirst(Math.round(ratio*state.units*state.den));draw();
    }
    root.addEventListener('pointerdown',function(e){
      var svg=e.target.closest('[data-lab-line]');if(!svg)return;
      state.dragging=true;setFromPointer(e);
      if(root.setPointerCapture&&e.pointerId!==undefined){try{root.setPointerCapture(e.pointerId)}catch(err){}}
    });
    root.addEventListener('pointermove',function(e){if(state.dragging)setFromPointer(e)});
    root.addEventListener('pointerup',function(){state.dragging=false});
    root.addEventListener('pointercancel',function(){state.dragging=false});
    draw();
  }

  function susunSegmenMateri(target){
    if(!target||target.dataset.segmented==='1')return;
    var nodes=Array.prototype.slice.call(target.childNodes),sections=[];
    var current={title:'Pengantar',nodes:[]};
    function simpan(){if(current.nodes.length)sections.push(current)}
    nodes.forEach(function(node){
      if(node.nodeType===1&&node.tagName==='H4'){
        simpan();
        current={title:String(node.textContent||'Bagian materi').trim(),nodes:[]};
        return;
      }
      if(node.nodeType===1&&node.tagName==='P'){
        var strong=node.querySelector('strong');
        if(strong&&String(strong.textContent||'').trim().indexOf('Inti materi:')===0){
          simpan();
          current={title:'Kesimpulan',nodes:[node]};
          return;
        }
      }
      current.nodes.push(node);
    });
    simpan();
    if(!sections.length)return;
    target.dataset.segmented='1';
    target.textContent='';
    var tools=document.createElement('div');
    tools.className='mt-lesson-tools';
    tools.innerHTML='<span>'+sections.length+' bagian materi</span><div><button type="button" data-materi-segments="open">Buka semua</button><button type="button" data-materi-segments="close">Tutup semua</button></div>';
    target.appendChild(tools);
    sections.forEach(function(section,index){
      var details=document.createElement('details');
      details.className='mt-lesson-segment';
      details.open=true;
      details.dataset.segment=String(index+1);
      var summary=document.createElement('summary');
      summary.textContent=section.title;
      var body=document.createElement('div');
      body.className='mt-lesson-segment-body';
      section.nodes.forEach(function(node){body.appendChild(node)});
      details.appendChild(summary);
      details.appendChild(body);
      target.appendChild(details);
    });
    target.addEventListener('click',function(e){
      var button=e.target.closest('[data-materi-segments]');
      if(!button||!target.contains(button))return;
      var shouldOpen=button.dataset.materiSegments==='open';
      target.querySelectorAll('.mt-lesson-segment').forEach(function(segment){segment.open=shouldOpen});
    });
  }
  function tampilkanMateri(n,el){var target=el.querySelector('[data-materi-content]');if(!target)return;var isi=MATERI_PEMBELAJARAN[n.id];if(isi){target.innerHTML=isi;susunSegmenMateri(target);typesetMateri(target)}if(n.id==='pk.bilangan-dan-operasi')mountLabPecahan(el.querySelector('[data-materi-lab]'))}

  function renderDetail(){var el=$('mt-detail'),n=idx[mt.sel]||idx['s:'+mt.s],u=ukur(n);
    var nsub=(n.type==='subtes'||n.type==='rumpun'||n.type==='topik')?subDari(n).length:null,ntop=n.type==='rumpun'?topikTampak(n.r).length:n.type==='subtes'?taksonomiMapel(n.s).rumpun.reduce(function(a,r){return a+topikTampak(r).length},0):null;
    var h='<button type="button" class="mt-balik" id="mt-balik">&lsaquo; Kembali ke daftar materi</button><div class="card"><div class="mt-crumb">'+crumbHTML(n)+'</div>'
      +'<h3 class="mt-judul">'+esc(n.nama)+(n.rel?'<span class="mt-rel">'+REL[n.rel]+'</span>':'')+'<span class="mt-badge st-'+u.status+'">'+STATUS[u.status]+'</span></h3>'
      +'<div class="mt-metrik">'+(ntop!==null?'<div><b>'+ntop+'</b><span>Topik</span></div>':'')+(nsub!==null?'<div><b>'+nsub+'</b><span>Subtopik</span></div>':'')
      +'<div><b>'+u.soal+'</b><span>Soal tersedia</span></div><div><b>'+u.uniq+' / '+u.soal+'</b><span>Soal unik dikerjakan</span></div><div><b>'+u.n+'</b><span>Percobaan (termasuk pengulangan)</span></div><div><b>'+(u.n?u.acc+'%':'–')+'</b><span>Akurasi percobaan</span></div></div>'
      +(u.soal?'<div class="mt-prog"><span>Cakupan soal</span><div class="progress" role="progressbar" aria-valuenow="'+u.cov+'" aria-valuemin="0" aria-valuemax="100"><div class="progress-bar" style="width:'+u.cov+'%"></div></div><b>'+u.cov+'%</b></div>':'')
      +'<p class="mt-alasan"><b>'+STATUS[u.status]+'.</b> '+esc(alasan(u))+'</p>'
      +distribusi(n)
      +(u.soal?'<button type="button" class="btn btn-primary" id="mt-latih">Mulai Latihan</button>':'<button type="button" class="btn btn-primary" disabled>Mulai Latihan</button><p class="muted" style="margin:8px 0 0">'+(n.type==='sub'?'Belum ada soal yang ditandai untuk subtopik ini.':'Belum ada soal yang terhubung ke materi ini.')+'</p>')
      +'</div>';
    if(n.type==='rumpun'||n.type==='topik'||n.type==='sub'){
      h+='<section class="card mt-lesson" data-materi-id="'+esc(n.id)+'" aria-labelledby="mt-lesson-title">'
        +'<header class="mt-lesson-header"><h4 id="mt-lesson-title">Materi pembelajaran</h4></header>'
        +'<article class="mt-lesson-content" data-materi-content="'+esc(n.id)+'" aria-label="Teks materi '+esc(n.nama)+'"></article>'
        +(n.id==='pk.bilangan-dan-operasi'?'<section class="mt-lab" data-materi-lab aria-labelledby="mt-lab-title"></section>':'')
        +'</section>';
    }
    h+=statCard(n);
    var kids=anakDari(n);
    if(kids.length){h+='<div class="card"><b>'+(n.type==='subtes'?'Progres per rumpun':n.type==='rumpun'?'Progres per topik':'Progres per subtopik')+'</b><ul class="mt-daftar">'+kids.map(function(k){var kk=ukur(k);
      return '<li><button type="button" class="mt-anak" data-pilih="'+k.id+'" data-buka="1"><span class="mt-anak-nama">'+esc(k.type==='umum'?'Belum diklasifikasikan':k.nama)+'</span><span class="mt-badge st-'+kk.status+'">'+STATUS[kk.status]+'</span><span class="mt-anak-meta">'+(kk.soal?kk.uniq+'/'+kk.soal+' soal dikerjakan'+(kk.n?' · akurasi '+kk.acc+'% ('+kk.n+' percobaan)':''):'Belum ada soal')+'</span>'+(kk.soal?'<span class="progress"><span class="progress-bar" style="width:'+kk.cov+'%"></span></span>':'')+'</button></li>'}).join('')+'</ul></div>'}
    else if(n.type==='topik')h+='<div class="card"><p class="muted" style="margin:0">Subtopik untuk topik ini belum disusun.</p></div>';
    h+='<div class="card mt-cara"><details><summary>Cara status dihitung</summary><ul><li><b>Belum Dipelajari</b>: ada soal, belum pernah dikerjakan.</li><li><b>Berkembang</b>: sudah dikerjakan dan akurasinya cukup, tetapi belum memenuhi kriteria Dikuasai.</li><li><b>Perlu Penguatan</b>: minimal '+MIN_PERLU+' percobaan dengan akurasi di bawah '+AKU_PERLU+'%.</li><li><b>Dikuasai</b>: minimal '+MIN_KUASAI+' percobaan, akurasi '+AKU_KUASAI+'% ke atas, pada minimal '+MIN_UNIK+' soal berbeda.</li><li>Soal unik dan percobaan dihitung terpisah: mengulang soal yang sama menambah percobaan, bukan soal unik.</li></ul></details></div>';
    el.innerHTML=h;tampilkanMateri(n,el);sinkronKontrolStatistik();lukisStat(n)}
  var STF=[['belum','Belum dipelajari'],['data','Belum cukup data'],['sedang','Berkembang'],['perlu','Perlu penguatan'],['dikuasai','Dikuasai']];
  function filterUI(){
    var st=STF.map(function(f){return '<button type="button" class="flt-btn" data-st="'+f[0]+'" aria-pressed="'+(mt.st===f[0])+'"><span class="flt-dot" aria-hidden="true"></span>'+f[1]+'</button>'}).join('');
    var tag='';
    if(mt.st){var nm=STF.filter(function(f){return f[0]===mt.st})[0][1];tag+='<span class="flt-tag">'+esc(nm)+'<button type="button" data-mt-hapus="st" aria-label="Hapus filter '+esc(nm)+'">&times;</button></span>'}
    $('mt-filter').innerHTML='<div class="flt-grup"><span class="flt-label">Status penguasaan</span><div class="flt-baris" role="group" aria-label="Status penguasaan">'+st+'</div></div>'
      +(tag?'<div class="flt-aktif"><span>Filter aktif:</span>'+tag+'<button type="button" class="flt-reset" data-mt-reset>Reset filter</button></div>':'')}

  function render(){cache={};base=null;$('materi').dataset.sheet=mt.sheet?'1':'0';filterUI();renderNav();renderDetail();
    document.querySelectorAll('#mt-subtes button').forEach(function(b){b.setAttribute('aria-pressed',String(b.dataset.s===mt.s))});
    var a=document.querySelector('#mt-nav .mt-row.aktif');if(a&&a.scrollIntoView)a.scrollIntoView({block:'nearest'})}
  window.renderMateri=render;
  function pilih(id,buka){var n=idx[id];if(!n)return;mt.s=n.s;mt.q='';$('mt-cari').value='';
    if(n.type==='subtes'){mt.sel=null;mt.sheet=false;render();return}
    mt.sel=id;
    [n.r&&n.r.id,n.t&&n.t.id].forEach(function(x){if(x&&(x!==id||buka))mt.buka[x]=true});
    if(n.type==='rumpun'||n.type==='topik')mt.buka[id]=true;mt.sheet=true;render();$('mt-detail').scrollTop=0;if(window.innerWidth<760)window.scrollTo(0,0)}
  $('materi').addEventListener('click',function(e){
    var tg=e.target.closest('[data-tog]');if(tg){mt.buka[tg.dataset.tog]=!mt.buka[tg.dataset.tog];renderNav();return}
    var pl=e.target.closest('[data-pilih]');if(pl){pilih(pl.dataset.pilih,!!pl.dataset.buka);return}
    if(e.target.closest('#mt-balik')){mt.sheet=false;render();return}
    var sb=e.target.closest('#mt-subtes [data-s]');if(sb){mt.s=sb.dataset.s;mt.sel=null;mt.sheet=false;mt.q='';$('mt-cari').value='';render();return}
    if(e.target.closest('#mt-latih'))mulaiMateri(mt.sel||('s:'+mt.s))});
  $('mt-cari').addEventListener('input',function(){mt.q=this.value;renderNav()});
  $('mt-cari').addEventListener('keydown',function(e){
    if(e.key==='Enter'&&lastHasil.length){e.preventDefault();pilih(lastHasil[0].n.id)}
    else if(e.key==='Escape'&&this.value){this.value='';mt.q='';renderNav()}});
  $('mt-filter').addEventListener('click',function(e){
    var t=e.target.closest('[data-st]'),h=e.target.closest('[data-mt-hapus]'),r=e.target.closest('[data-mt-reset]'),fok=null;
    if(t){mt.st=mt.st===t.dataset.st?'':t.dataset.st;fok='[data-st="'+t.dataset.st+'"]'}
    else if(h||r){mt.st=''}
    else return;
    render();var el=fok&&$('mt-filter').querySelector(fok);if(el)el.focus()});

  function mulaiMateri(id){var n=idx[id];if(!n)return;
    window._dariMateri=true;tampil('setup');
    document.querySelectorAll('input[name="sumber"]').forEach(function(i){i.checked=i.value==='semua'});
    document.querySelectorAll('input[name="mapel"]').forEach(function(i){i.checked=i.value===n.s});
    buatTopik();
    document.querySelectorAll('#pilih-topik input[data-tp]').forEach(function(i){i.checked=n.type==='subtes'?true:(i.value===n.nama||n.legacy.indexOf(i.value)>-1)});
    document.querySelectorAll('#pilih-topik input[data-sub]').forEach(function(i){i.checked=n.type==='sub'?i.dataset.sub===n.id:true});
    if(n.type==='sub'){var ptp=topikTaxById(n.id.slice(0,n.id.lastIndexOf('.')));
      if(ptp)document.querySelectorAll('#pilih-topik input[data-tp]').forEach(function(i){i.checked=i.value===ptp.topik.nama});
      var cb=document.querySelector('#pilih-topik input[data-sub="'+n.id+'"]'),bl=cb&&cb.closest('.tp-blok');
      if(bl){bl.classList.add('buka');bl.querySelector('.sb-isi').hidden=false}}
    document.querySelectorAll('#pilih-topik .tp-blok').forEach(labelSub);
    window._subAktif=null;
    var si=$('sub-info');si.hidden=!window._subAktif;if(window._subAktif)si.innerHTML='<span>Filter subtopik aktif: <b>'+esc(n.nama)+'</b></span><button type="button" class="tp-link" id="sub-hapus">Hapus filter</button>';
    document.querySelectorAll('#pilih-topik label,#pilih-topik .tp-blok').forEach(function(l){l.hidden=false});
    hitungSoal();ringkasSesi();$('pilih-topik').dispatchEvent(new Event('change',{bubbles:true}))}
  $('sub-info').addEventListener('click',function(e){if(e.target.id==='sub-hapus'){window._subAktif=null;this.hidden=true;hitungSoal();ringkasSesi()}});
  function bukaJelajahiMateri(e){
    if(e && typeof e.preventDefault==='function') e.preventDefault();
    mt.sheet=false;
    // Jangan menahan navigasi sambil menunggu seluruh bank soal diunduh.
    render();
    tampil('materi');
    if(typeof window.muatUlangSoalUntukMateri==='function'){
      Promise.resolve()
        .then(function(){return window.muatUlangSoalUntukMateri();})
        .then(function(berhasil){
          if(berhasil && document.body.dataset.hal==='materi'){
            mt.sheet=false;
            render();
          }
        })
        .catch(function(err){console.warn('Pembaruan hitungan materi gagal:',err);});
    }
  }
  document.querySelectorAll('.nav-link[data-hal="materi"]').forEach(function(a){a.addEventListener('click',bukaJelajahiMateri)});
  window._mt=function(){return {idx:idx,ukur:ukur,mt:mt,reset:function(){cache={};base=null},mulai:mulaiMateri,K:{MIN_PERLU:MIN_PERLU,AKU_PERLU:AKU_PERLU,MIN_KUASAI:MIN_KUASAI,AKU_KUASAI:AKU_KUASAI}}};
})();
