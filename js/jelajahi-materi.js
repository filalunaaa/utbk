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
    'pk.bilangan-dan-operasi': String.raw`<p>Bilangan muncul hampir di setiap jenis soal matematika. Kadang kamu diminta menghitung selisih dua nilai, kadang membandingkan bagian dari suatu jumlah, dan kadang mencari perubahan harga setelah diskon. Angkanya bisa ditulis sebagai bilangan bulat, pecahan, desimal, persentase, rasio, atau bentuk pangkat. Bentuk penulisannya berbeda, tetapi beberapa di antaranya dapat menyatakan nilai yang sama.</p>

<p>Hal yang sering membuat soal terasa sulit bukan hitungannya saja. Kita perlu mengenali hubungan antarangka lebih dulu. Setelah hubungan itu terlihat, pilihan operasi biasanya menjadi lebih jelas. Misalnya, menghitung $25\%$ dari $240$ dapat dilakukan dengan mengalikan $240$ dengan $0{,}25$. Namun, karena $25\%=\frac{1}{4}$, kita juga bisa langsung membagi $240$ menjadi empat bagian. Kedua cara menghasilkan $60$.</p>

<h4>Cakupan materi</h4>
<p>Rumpun Bilangan dan Operasi memuat empat kelompok bahasan. Keempatnya sering muncul sendiri-sendiri, tetapi dalam satu soal bisa juga saling berkaitan.</p>
<ol>
<li><strong>Operasi bilangan.</strong> Bagian ini membahas bilangan bulat, pecahan, dan desimal, termasuk penjumlahan, pengurangan, perkalian, pembagian, serta urutan operasi.</li>
<li><strong>Rasio dan perbandingan.</strong> Kamu akan mempelajari cara membandingkan dua besaran, membedakan perbandingan senilai dan berbalik nilai, serta mencari nilai yang belum diketahui.</li>
<li><strong>Persentase.</strong> Bagian ini menjelaskan hubungan antara persen, pecahan, dan desimal. Kita juga akan menggunakannya untuk menghitung diskon, kenaikan, penurunan, dan perubahan nilai.</li>
<li><strong>Pangkat dan bentuk akar.</strong> Topik ini membahas perkalian berulang, aturan pangkat, serta hubungan antara pemangkatan dan penarikan akar.</li>
</ol>
<p>Hubungan di antara topik-topik tersebut cukup dekat. Persentase, misalnya, sebenarnya adalah pecahan dengan penyebut $100$. Rasio juga dapat ditulis sebagai pecahan. Sementara itu, operasi hitung menjadi alat untuk mengolah semuanya. Karena itulah, memahami arti sebuah bilangan lebih berguna daripada hanya menghafal cara menghitungnya.</p>

<h4>Mengenal bilangan dan nilai tempat</h4>
<p>Bilangan adalah lambang yang kita gunakan untuk menyatakan jumlah, ukuran, urutan, atau perubahan. Angka $8$ dapat menyatakan delapan buku, suhu delapan derajat, atau jarak delapan kilometer. Angkanya sama, tetapi benda atau ukuran yang dibicarakan berbeda. Satuan dan konteks soal membantu kita mengetahui arti angka tersebut.</p>
<p>Bilangan yang sering digunakan dalam soal antara lain bilangan asli, bilangan cacah, bilangan bulat, pecahan, dan desimal. Bilangan asli dimulai dari $1,2,3,$ dan seterusnya. Bilangan cacah memuat bilangan asli beserta nol. Bilangan bulat mencakup bilangan negatif, nol, dan positif, seperti $-5,-2,0,3,$ dan $9$.</p>
<p>Pecahan dan desimal digunakan ketika nilai yang dibicarakan tidak harus berupa bilangan bulat. Contohnya, setengah meter dapat ditulis sebagai $\frac{1}{2}$ meter atau $0{,}5$ meter. Persentase adalah cara menyatakan bagian dari seratus. Jadi, $40\%$ sama dengan $\frac{40}{100}$ atau $0{,}4$.</p>
<p>Nilai tempat juga penting, terutama saat bekerja dengan desimal. Pada bilangan $3{,}47$, angka $3$ menunjukkan tiga satuan, angka $4$ menunjukkan empat persepuluh, dan angka $7$ menunjukkan tujuh perseratus. Artinya,</p>
<p>$$3{,}47=3+0{,}4+0{,}07.$$</p>
<p>Angka yang sama dapat memiliki nilai berbeda ketika posisinya berubah. Angka $5$ pada $5{,}2$ bernilai lima satuan, sedangkan angka $5$ pada $2{,}5$ bernilai lima persepuluh. Memahami nilai tempat akan membantu saat menjumlahkan, mengurangkan, atau membandingkan bilangan desimal.</p>

<h4>Bilangan bulat dan operasi hitung</h4>
<p>Bilangan bulat positif sering dipakai untuk menyatakan jumlah atau pertambahan. Bilangan negatif dapat menyatakan keadaan yang berada di bawah titik acuan, seperti suhu di bawah nol atau saldo yang kurang dari nol. Nol menjadi titik pemisah antara bilangan positif dan negatif. Nol sendiri bukan bilangan positif maupun negatif.</p>
<p>Garis bilangan membantu melihat hubungan tersebut. Semakin ke kanan, nilainya semakin besar. Semakin ke kiri, nilainya semakin kecil. Karena itu, $-2$ lebih besar daripada $-5$, meskipun angka $5$ tampak lebih besar daripada angka $2$. Pada garis bilangan, posisi $-2$ memang berada di sebelah kanan $-5$.</p>
<figure style="margin:20px 0 22px">
<svg viewBox="0 0 640 112" role="img" aria-label="Garis bilangan dari minus empat sampai empat, dengan titik pada minus dua" style="display:block;width:100%;height:auto">
<line x1="48" y1="43" x2="592" y2="43" stroke="#8B8982" stroke-width="2"/>
<path d="M48 43 l10 -5 v10 z M592 43 l-10 -5 v10 z" fill="#8B8982"/>
<g stroke="#77756F" stroke-width="1.5">
<path d="M64 34v18 M128 34v18 M192 30v26 M256 34v18 M320 27v32 M384 34v18 M448 30v26 M512 34v18 M576 34v18"/>
</g>
<g fill="#6E6D68" font-family="IBM Plex Sans, sans-serif" font-size="13" text-anchor="middle">
<text x="64" y="76">−4</text><text x="128" y="76">−3</text><text x="192" y="76">−2</text><text x="256" y="76">−1</text><text x="320" y="76">0</text><text x="384" y="76">1</text><text x="448" y="76">2</text><text x="512" y="76">3</text><text x="576" y="76">4</text>
</g>
<circle cx="192" cy="43" r="6" fill="#141413"/>
<text x="192" y="17" text-anchor="middle" fill="#141413" font-family="IBM Plex Sans, sans-serif" font-size="12">−2</text>
</svg>
<figcaption style="color:#6E6D68;font-size:12px;line-height:1.5">Pada garis bilangan, posisi yang lebih ke kanan selalu menunjukkan nilai yang lebih besar.</figcaption>
</figure>
<p>Empat operasi hitung dasar memiliki arti yang berbeda.</p>
<ul>
<li><strong>Penjumlahan</strong> menggabungkan dua nilai. Jika ada $4$ buku lalu mendapat $3$ buku lagi, jumlahnya menjadi $4+3=7$ buku.</li>
<li><strong>Pengurangan</strong> mencari selisih atau menunjukkan pengambilan suatu nilai. Jika ada $7$ buku dan $3$ di antaranya diberikan, sisanya $7-3=4$ buku.</li>
<li><strong>Perkalian</strong> dapat dibaca sebagai penjumlahan berulang. Tiga kelompok yang masing-masing berisi empat benda berjumlah $3\times4=12$ benda.</li>
<li><strong>Pembagian</strong> dapat berarti membagi suatu jumlah menjadi kelompok sama banyak, atau mencari berapa kali suatu nilai termuat dalam nilai lain. Sebanyak $12$ benda yang dibagi rata kepada $3$ orang menghasilkan $12\div3=4$ benda per orang.</li>
</ul>
<p>Untuk penjumlahan bilangan berlainan tanda, lihat besar nilainya terlebih dahulu. Misalnya, $-9+4$. Nilai negatifnya lebih besar daripada nilai positifnya, sehingga hasil tetap negatif. Selisihnya adalah $9-4=5$. Jadi, $-9+4=-5$.</p>
<p>Jika kedua bilangan memiliki tanda yang sama, jumlahkan nilai angkanya lalu pertahankan tandanya. Contohnya, $-6+(-3)=-9$. Jika tandanya berbeda, kurangkan nilai angkanya dan gunakan tanda dari bilangan yang nilai angkanya lebih besar.</p>
<p>Pada pengurangan, mengurangi suatu bilangan sama artinya dengan menambahkan lawannya. Karena itu, $7-(-4)$ berubah menjadi $7+4=11$. Tanda minus yang berhadapan dengan bilangan negatif tidak membuat hasilnya negatif; operasi tersebut justru menambah empat.</p>
<p>Perkalian dan pembagian bilangan bertanda mengikuti pola berikut.</p>
<table>
<thead><tr><th>Bilangan pertama</th><th>Bilangan kedua</th><th>Hasil perkalian atau pembagian</th></tr></thead>
<tbody>
<tr><td>Positif</td><td>Positif</td><td>Positif</td></tr>
<tr><td>Negatif</td><td>Negatif</td><td>Positif</td></tr>
<tr><td>Positif</td><td>Negatif</td><td>Negatif</td></tr>
<tr><td>Negatif</td><td>Positif</td><td>Negatif</td></tr>
</tbody>
</table>
<p>Contohnya, $(-6)\times(-2)=12$, sedangkan $(-6)\times2=-12$. Aturan ini juga berlaku untuk pembagian, selama pembaginya bukan nol. Pembagian dengan nol tidak memiliki hasil yang terdefinisi. Jadi, $8\div0$ bukan nol dan bukan delapan; operasi tersebut memang tidak dapat dilakukan.</p>

<h4>Urutan operasi hitung</h4>
<p>Ketika satu soal memuat beberapa operasi sekaligus, kita tidak boleh mengerjakannya sembarangan dari kiri ke kanan. Ada urutan yang harus diikuti supaya setiap orang memperoleh hasil yang sama. Kerjakan tanda kurung lebih dulu, lalu pangkat dan akar, kemudian perkalian atau pembagian, dan terakhir penjumlahan atau pengurangan.</p>
<p>Perhatikan contoh berikut.</p>
<p>$$18-2\times(3+4)$$</p>
<p>Bagian di dalam kurung dikerjakan lebih dulu. Hasilnya $3+4=7$. Setelah itu, lakukan perkalian: $2\times7=14$. Terakhir, hitung pengurangannya, yaitu $18-14=4$.</p>
<p>Hasilnya bukan $112$, sebab kita tidak boleh mengerjakan $18-2$ terlebih dahulu. Tanda kurung dan urutan operasi menentukan bagian mana yang harus dihitung lebih awal.</p>
<p>Ada satu hal yang sering tertukar: perkalian tidak selalu harus dikerjakan sebelum pembagian. Keduanya memiliki tingkat prioritas yang sama. Jika muncul berurutan, kerjakan dari kiri ke kanan. Hal yang sama berlaku untuk penjumlahan dan pengurangan.</p>
<p>Misalnya, $24\div6\times2$. Kita hitung pembagian lebih dulu karena letaknya di sebelah kiri: $24\div6=4$. Setelah itu, $4\times2=8$. Jika justru mengalikan $6\times2$ lebih dulu, hasilnya akan keliru.</p>

<h4>Pecahan dan cara menghitungnya</h4>
<p>Pecahan menyatakan bagian dari satu keseluruhan atau hasil pembagian dua bilangan. Bentuk umumnya adalah $\frac{a}{b}$, dengan $a$ sebagai pembilang dan $b$ sebagai penyebut. Pembilang menunjukkan berapa bagian yang sedang dibicarakan, sedangkan penyebut menunjukkan berapa bagian sama besar yang membentuk satu keseluruhan. Penyebut tidak boleh bernilai nol.</p>
<p>Pada pecahan $\frac{3}{4}$, satu keseluruhan dibagi menjadi empat bagian yang sama besar, lalu tiga bagian diambil. Pecahan itu tidak berarti tiga dibagi empat benda secara terpisah; ia menyatakan tiga dari empat bagian yang ukurannya sama.</p>
<p>Dua pecahan dapat terlihat berbeda, tetapi nilainya sama. Contohnya, $\frac{1}{2}$ dan $\frac{2}{4}$. Pecahan pertama membagi satu keseluruhan menjadi dua bagian dan mengambil satu bagian. Pecahan kedua membaginya menjadi empat bagian dan mengambil dua bagian. Bagian yang diambil tetap setengah dari keseluruhan.</p>
<figure style="margin:20px 0 22px">
<svg viewBox="0 0 600 126" role="img" aria-label="Perbandingan visual pecahan satu per dua dan dua per empat yang memiliki luas sama" style="display:block;width:100%;height:auto">
<g font-family="IBM Plex Sans, sans-serif" fill="#141413" font-size="14">
<text x="22" y="20">1/2</text><text x="322" y="20">2/4</text>
</g>
<g stroke="#FFFFFF" stroke-width="3">
<rect x="22" y="32" width="128" height="42" rx="3" fill="#141413"/>
<rect x="150" y="32" width="128" height="42" rx="3" fill="#E7E4DE" stroke="#D8D3CA"/>
<rect x="322" y="32" width="64" height="42" rx="3" fill="#141413"/>
<rect x="386" y="32" width="64" height="42" rx="3" fill="#141413"/>
<rect x="450" y="32" width="64" height="42" rx="3" fill="#E7E4DE" stroke="#D8D3CA"/>
<rect x="514" y="32" width="64" height="42" rx="3" fill="#E7E4DE" stroke="#D8D3CA"/>
</g>
<g font-family="IBM Plex Sans, sans-serif" font-size="12" fill="#6E6D68">
<text x="22" y="99">Satu dari dua bagian</text>
<text x="322" y="99">Dua dari empat bagian</text>
<text x="300" y="119" text-anchor="middle">Luas yang diarsir sama</text>
</g>
</svg>
<figcaption style="color:#6E6D68;font-size:12px;line-height:1.5">Mengubah banyaknya potongan tidak selalu mengubah nilai pecahan. Yang penting adalah bagian dari keseluruhan yang diambil.</figcaption>
</figure>
<p>Karena nilainya sama, pembilang dan penyebut boleh dikalikan atau dibagi dengan bilangan yang sama, selama bilangan tersebut bukan nol. Misalnya, $\frac{2}{3}=\frac{4}{6}$ karena pembilang dan penyebut sama-sama dikalikan dua. Cara ini disebut mencari pecahan senilai.</p>
<p>Jika pembilang dan penyebut masih memiliki pembagi yang sama, pecahan dapat disederhanakan. Pada $\frac{12}{18}$, keduanya dapat dibagi enam sehingga menjadi $\frac{2}{3}$. Nilainya tidak berubah; hanya penulisannya yang lebih ringkas.</p>
<p><strong>Penjumlahan dan pengurangan pecahan</strong> membutuhkan penyebut yang sama. Alasannya sederhana: kita hanya boleh menjumlahkan bagian yang ukurannya sama. Setengah kue dan sepertiga kue belum bisa dijumlahkan dengan menjumlahkan angka atas dan bawah begitu saja. Kita perlu mengubah keduanya menjadi bagian dengan ukuran yang sama.</p>
<p>Contohnya:</p>
<p>$$\frac{1}{2}+\frac{1}{3}=\frac{3}{6}+\frac{2}{6}=\frac{5}{6}.$$</p>
<p>Setengah sama dengan tiga perenam, sedangkan sepertiga sama dengan dua perenam. Setelah ukuran bagiannya sama, lima perenam tinggal diperoleh dengan menjumlahkan pembilangnya. Penyebut tetap enam karena ukuran tiap potongan tidak berubah.</p>
<p>Untuk <strong>perkalian pecahan</strong>, kalikan pembilang dengan pembilang dan penyebut dengan penyebut. Misalnya, $\frac{2}{3}\times\frac{3}{5}=\frac{6}{15}=\frac{2}{5}$. Hasilnya kemudian dapat disederhanakan.</p>
<p>Untuk <strong>pembagian pecahan</strong>, balik pecahan pembagi, lalu ubah operasi menjadi perkalian. Contohnya, $\frac{2}{3}\div\frac{4}{5}$ menjadi $\frac{2}{3}\times\frac{5}{4}=\frac{10}{12}=\frac{5}{6}$. Pecahan yang dibalik adalah pecahan setelah tanda bagi, bukan pecahan pertama.</p>
<p>Jika sebuah pecahan memiliki bilangan bulat, ubah dulu ke pecahan biasa sebelum melakukan operasi. Misalnya, $1\frac{1}{2}$ sama dengan $\frac{3}{2}$, sebab satu utuh sama dengan dua per dua. Jadi, $1\frac{1}{2}+\frac{1}{4}=\frac{3}{2}+\frac{1}{4}=\frac{6}{4}+\frac{1}{4}=\frac{7}{4}$.</p>

<h4>Desimal dan nilai tempat</h4>
<p>Desimal adalah cara menulis bilangan yang memiliki bagian di bawah satu satuan. Tanda koma memisahkan bagian bilangan bulat dan bagian pecahannya. Contohnya, $2{,}75$ berarti dua satuan, tujuh persepuluh, dan lima perseratus. Bilangan itu juga dapat ditulis sebagai $2+\frac{7}{10}+\frac{5}{100}$.</p>
<p>Saat menjumlahkan atau mengurangkan desimal, sejajarkan tanda komanya. Dengan begitu, satuan bertemu satuan, persepuluh bertemu persepuluh, dan perseratus bertemu perseratus. Contoh:</p>
<p>$$3{,}45+1{,}2=3{,}45+1{,}20=4{,}65.$$</p>
<p>Angka nol di belakang desimal boleh ditambahkan untuk membantu perhitungan. Nilai $1{,}2$ sama dengan $1{,}20$ karena keduanya menyatakan satu satuan dan dua persepuluh.</p>
<p>Pada perkalian desimal, kalikan angkanya seolah-olah belum memiliki koma. Setelah itu, tempatkan kembali koma dengan menghitung jumlah angka di belakang koma dari kedua bilangan. Sebagai contoh, $2{,}4\times0{,}5$. Hitung $24\times5=120$. Kedua bilangan memiliki dua angka di belakang koma jika ditulis sebagai $2{,}4$ dan $0{,}5$, sehingga hasilnya $1{,}20$ atau $1{,}2$.</p>
<p>Ada cara yang lebih mudah untuk memahami contoh itu. Mengalikan dengan $0{,}5$ sama artinya dengan mengambil setengah. Setengah dari $2{,}4$ adalah $1{,}2$. Cara membaca makna desimal seperti ini sering membantu kita memeriksa hasil hitungan.</p>
<p>Pembagian desimal bisa disederhanakan dengan mengubah pembagi menjadi bilangan bulat. Jika $4{,}8\div0{,}6$, kalikan kedua bilangan dengan sepuluh. Hasilnya menjadi $48\div6=8$. Nilai pembagian tidak berubah karena bilangan yang dibagi dan pembaginya sama-sama dikalikan dengan faktor yang sama.</p>

<h4>Rasio dan perbandingan</h4>
<p>Rasio atau perbandingan menunjukkan hubungan antara dua besaran. Penulisan $2:3$ dibaca dua banding tiga. Artinya, setiap dua bagian pada besaran pertama berpasangan dengan tiga bagian pada besaran kedua. Rasio tidak langsung memberi tahu jumlah sebenarnya; ia menunjukkan hubungan atau susunan bagian.</p>
<p>Misalnya, sebuah kelas memiliki perbandingan siswa laki-laki dan perempuan sebesar $2:3$. Artinya, jika jumlah siswa laki-laki dibagi menjadi dua bagian sama besar, jumlah siswa perempuan setara dengan tiga bagian yang ukurannya sama. Jumlah bagian seluruhnya adalah $2+3=5$ bagian.</p>
<p>Jika jumlah siswa di kelas tersebut $30$ orang, satu bagian berisi $30\div5=6$ orang. Siswa laki-laki berjumlah $2\times6=12$ orang, sedangkan siswa perempuan berjumlah $3\times6=18$ orang. Jumlah keduanya kembali menjadi $30$ orang. Pemeriksaan ini penting karena rasio harus tetap sesuai dengan jumlah keseluruhan.</p>
<p>Urutan besaran juga tidak boleh tertukar. Rasio siswa laki-laki terhadap perempuan sebesar $2:3$ berbeda dari rasio perempuan terhadap laki-laki, yaitu $3:2$. Sebelum menghitung, periksa lagi besaran mana yang disebut lebih dulu.</p>
<p><strong>Perbandingan senilai</strong> terjadi ketika dua besaran berubah dengan arah yang sama dan dengan faktor pengali yang sama. Contohnya, jika harga satu kilogram apel adalah Rp20.000, harga dua kilogram menjadi Rp40.000 dan harga tiga kilogram menjadi Rp60.000. Jumlah apel bertambah dua kali, harga totalnya juga bertambah dua kali, selama harga per kilogram tetap.</p>
<p>Perbandingan senilai dapat ditulis sebagai hubungan antara dua pecahan yang nilainya sama. Jika $3$ kilogram buah berharga Rp45.000, maka $5$ kilogram buah dengan harga per kilogram yang sama berharga:</p>
<p>$$\frac{45.000}{3}=15.000\text{ rupiah per kg}$$</p>
<p>$$5\times15.000=75.000\text{ rupiah}.$$</p>
<p><strong>Perbandingan berbalik nilai</strong> terjadi ketika satu besaran bertambah, sedangkan besaran pasangannya berkurang, dengan hasil kali keduanya tetap. Contoh yang sering digunakan adalah jumlah pekerja dan waktu untuk menyelesaikan pekerjaan yang sama. Jika empat pekerja menyelesaikan pekerjaan dalam enam hari, delapan pekerja dapat menyelesaikannya dalam tiga hari, dengan asumsi kemampuan setiap pekerja sama dan mereka bekerja dalam kondisi yang sama.</p>
<p>Perhatikan bahwa hubungan berbalik nilai tidak berlaku untuk semua keadaan. Jika jumlah pekerja ditambah, pekerjaan belum tentu selesai lebih cepat apabila alat, ruang kerja, atau pembagian tugas justru menjadi penghambat. Dalam soal matematika, asumsi biasanya dibuat sederhana. Tetap baca keterangannya sebelum memilih perbandingan senilai atau berbalik nilai.</p>

<h4>Persentase dalam perhitungan</h4>
<p>Persentase menyatakan banyaknya bagian dari seratus. Tanda persen (%) berarti “per seratus”. Jadi, $15\%$ sama dengan $\frac{15}{100}$ atau $0{,}15$. Begitu juga $50\%=\frac{1}{2}$, $25\%=\frac{1}{4}$, dan $10\%=\frac{1}{10}$.</p>
<p>Untuk mencari $x\%$ dari suatu nilai, ubah persentase menjadi pecahan per seratus, lalu kalikan dengan nilai tersebut. Misalnya, $20\%$ dari $150$ adalah $\frac{20}{100}\times150=30$. Hasilnya tiga puluh, bukan dua puluh, karena yang dicari adalah dua puluh persen dari seratus lima puluh.</p>
<p>Persentase sering muncul dalam soal harga. Sebuah barang berharga Rp80.000 mendapat diskon $15\%$. Besar diskonnya adalah:</p>
<p>$$15\%\times80.000=0{,}15\times80.000=12.000.$$</p>
<p>Harga yang dibayar adalah harga awal dikurangi diskon, yaitu Rp80.000 − Rp12.000 = Rp68.000. Diskon Rp12.000 bukan harga akhirnya; angka itu hanya jumlah potongan harga.</p>
<p>Kesalahan yang cukup sering terjadi adalah memakai nilai dasar yang salah. Ketika harga naik $20\%$, kenaikan dihitung dari harga sebelum naik. Jika harga awal Rp100.000, kenaikannya Rp20.000 dan harga baru menjadi Rp120.000.</p>
<p>Sekarang, jika harga baru itu turun lagi $20\%$, penurunannya dihitung dari Rp120.000, bukan dari harga awal. Dua puluh persen dari Rp120.000 adalah Rp24.000. Harga akhirnya menjadi Rp96.000. Jadi, kenaikan $20\%$ yang disusul penurunan $20\%$ tidak mengembalikan harga ke nilai semula.</p>
<p>Untuk perubahan persentase, gunakan nilai awal sebagai pembanding. Rumusnya adalah:</p>
<p>$$\text{Persentase perubahan}=\frac{\text{nilai akhir}-\text{nilai awal}}{\text{nilai awal}}\times100\%.$$</p>
<p>Hasil positif menunjukkan kenaikan, sedangkan hasil negatif menunjukkan penurunan. Nilai awal berada di penyebut karena kita sedang mengukur seberapa besar perubahan dibandingkan keadaan sebelum berubah.</p>

<h4>Pangkat dan bentuk akar</h4>
<p>Pangkat adalah cara singkat menuliskan perkalian berulang dengan bilangan yang sama. Pada $2^4$, angka $2$ disebut bilangan pokok, sedangkan angka $4$ menunjukkan berapa kali bilangan pokok dikalikan dengan dirinya sendiri. Jadi, $2^4=2\times2\times2\times2=16$.</p>
<p>Jika bilangan pokoknya sama, ada beberapa aturan yang membuat perhitungan lebih singkat. Saat dua bentuk berpangkat dikalikan, pangkatnya dijumlahkan: $a^m\times a^n=a^{m+n}$. Contohnya, $2^3\times2^2=2^{3+2}=2^5=32$.</p>
<p>Saat bentuk berpangkat dengan bilangan pokok sama dibagi, pangkatnya dikurangkan: $a^m\div a^n=a^{m-n}$, dengan syarat $a\neq0$. Contohnya, $5^4\div5^2=5^{4-2}=5^2=25$. Aturan tersebut berlaku karena dua faktor $5$ yang sama dapat dicoret dari pembilang dan penyebut.</p>
<p>Jika suatu bentuk berpangkat dipangkatkan lagi, kedua pangkat dikalikan: $(a^m)^n=a^{m\times n}$. Misalnya, $(2^2)^3=2^6=64$. Hasilnya bukan $2^5$, karena bentuk tersebut berarti $2^2$ dikalikan sebanyak tiga kali.</p>
<p>Pangkat nol memiliki nilai satu untuk setiap bilangan pokok selain nol: $a^0=1$. Sementara itu, pangkat negatif menunjukkan kebalikan dari pangkat positifnya. Misalnya, $2^{-3}=\frac{1}{2^3}=\frac{1}{8}$. Tanda negatif pada pangkat tidak berarti hasilnya selalu negatif.</p>
<p>Bentuk akar membalik proses pemangkatan. Jika $8^2=64$, maka $\sqrt{64}=8$. Simbol akar kuadrat menanyakan bilangan tidak negatif yang jika dikalikan dengan dirinya sendiri menghasilkan angka di dalam akar. Karena $8\times8=64$, akar kuadrat utama dari $64$ adalah $8$.</p>
<p>Akar juga dapat disederhanakan dengan mencari faktor kuadrat sempurna. Misalnya, $\sqrt{72}$. Angka $72$ dapat ditulis sebagai $36\times2$. Karena $\sqrt{36}=6$, hasilnya menjadi $6\sqrt{2}$. Cara ini membantu memisahkan bagian yang bisa dikeluarkan dari akar.</p>
<p>Jangan menerapkan akar pada penjumlahan seolah-olah tanda akar dapat dibagikan ke setiap suku. Secara umum, $\sqrt{a+b}$ tidak sama dengan $\sqrt{a}+\sqrt{b}$. Contohnya, $\sqrt{9+16}=\sqrt{25}=5$, sedangkan $\sqrt9+\sqrt{16}=3+4=7$. Hasilnya berbeda.</p>

<h4>Contoh penerapan beberapa konsep</h4>
<p>Sebuah wadah dapat menampung $1{,}5$ liter air. Saat ini, wadah tersebut terisi hingga $\frac{2}{3}$ kapasitasnya. Berapa liter air yang dibutuhkan untuk mengisi $12$ wadah dengan tingkat pengisian yang sama?</p>
<p>Informasi yang perlu digunakan ada dua: kapasitas satu wadah adalah $1{,}5$ liter, dan bagian yang terisi adalah $\frac{2}{3}$. Kita cari dulu isi satu wadah. Jangan langsung mengalikan $12$ dengan $1{,}5$, sebab angka $1{,}5$ liter adalah kapasitas penuh, sedangkan setiap wadah hanya terisi dua pertiga.</p>
<p>Ubah $1{,}5$ menjadi pecahan agar mudah dikalikan. Nilainya sama dengan $\frac{3}{2}$. Isi air dalam satu wadah adalah:</p>
<p>$$\frac{2}{3}\times1{,}5=\frac{2}{3}\times\frac{3}{2}=1\text{ liter}.$$</p>
<p>Setelah mengetahui isi satu wadah, barulah kita menghitung kebutuhan untuk $12$ wadah. Setiap wadah berisi satu liter, sehingga total air yang diperlukan adalah $12\times1=12$ liter.</p>
<p>Jawabannya masuk akal: kapasitas penuh dua belas wadah adalah $12\times1{,}5=18$ liter. Karena wadah hanya diisi dua pertiga, jumlah airnya harus lebih kecil daripada $18$ liter. Hasil $12$ liter memenuhi syarat tersebut.</p>
<p>Contoh ini memperlihatkan mengapa urutan berpikir penting. Kita menentukan bagian yang terisi, mencari isi satu wadah, lalu mengalikan dengan jumlah wadah. Setiap langkah menjawab satu pertanyaan, sehingga tidak ada angka yang digunakan tanpa memahami artinya.</p>

<h4>Strategi menyelesaikan soal Pengetahuan Kuantitatif</h4>
<p>Soal Pengetahuan Kuantitatif sering menggunakan cerita atau tabel untuk menyajikan informasi. Sebelum menghitung, tentukan dulu apa yang diketahui dan apa yang diminta. Langkah kecil ini mencegah kita memakai semua angka sekaligus tanpa tahu hubungannya.</p>
<ol>
<li><strong>Baca satuan dan konteksnya.</strong> Periksa apakah angka menyatakan orang, barang, meter, liter, rupiah, waktu, atau besaran lain. Dua angka tidak selalu boleh dibandingkan langsung jika satuannya berbeda.</li>
<li><strong>Tentukan hubungan antarangka.</strong> Apakah soal meminta jumlah, selisih, bagian dari keseluruhan, perbandingan, atau perubahan? Kata-kata dalam soal memberi petunjuk, tetapi hubungan matematikanya tetap harus diperiksa.</li>
<li><strong>Pilih bentuk bilangan yang memudahkan.</strong> Persentase tertentu lebih mudah diubah menjadi pecahan. Desimal dapat diubah menjadi pecahan, dan rasio dapat disederhanakan. Pilih bentuk yang membuat perhitungan lebih singkat tanpa mengubah nilai.</li>
<li><strong>Kerjakan langkah yang diperlukan.</strong> Tidak semua informasi harus diproses dalam satu operasi. Selesaikan bagian yang belum diketahui terlebih dahulu, lalu gunakan hasilnya untuk langkah berikutnya.</li>
<li><strong>Periksa hasilnya.</strong> Lihat kembali satuannya dan bandingkan dengan perkiraan. Jika yang dicari adalah bagian dari suatu jumlah, hasilnya biasanya tidak lebih besar dari keseluruhan. Jika menghitung harga setelah diskon, hasilnya harus lebih kecil daripada harga awal.</li>
</ol>
<p>Contoh pemilihan bentuk: jika soal menanyakan $25\%$ dari $240$, kamu tidak perlu menghitung perkalian desimal yang panjang. Karena $25\%=\frac{1}{4}$, cukup hitung $240\div4=60$. Cara cepat ini bukan trik tanpa alasan; ia berasal dari kesetaraan antara persen dan pecahan.</p>

<h4>Kesalahan yang sering terjadi</h4>
<p>Kesalahan dalam operasi bilangan sering muncul karena sebuah aturan dihafal tanpa memahami apa yang sedang dihitung. Beberapa kekeliruan berikut perlu diperhatikan saat berlatih.</p>
<ul>
<li><strong>Menjumlahkan pembilang dan penyebut sekaligus.</strong> Penjumlahan $\frac{1}{2}+\frac{1}{3}$ bukan $\frac{2}{5}$. Kedua pecahan harus diubah menjadi bagian dengan penyebut yang sama terlebih dahulu.</li>
<li><strong>Mengabaikan urutan operasi.</strong> Pada $18-2\times7$, perkalian dikerjakan sebelum pengurangan. Hasilnya $4$, bukan $112$.</li>
<li><strong>Menganggap dua tanda negatif selalu menghasilkan negatif.</strong> Pada perkalian dan pembagian, dua bilangan negatif menghasilkan nilai positif. Pada penjumlahan, aturan tandanya berbeda.</li>
<li><strong>Mengubah rasio tanpa menjaga urutan.</strong> Rasio siswa laki-laki terhadap perempuan tidak sama dengan rasio perempuan terhadap laki-laki. Periksa nama besaran sebelum menuliskan perbandingan.</li>
<li><strong>Menghitung persen dari nilai yang keliru.</strong> Kenaikan dan penurunan berturut-turut menggunakan nilai terbaru sebagai dasar perhitungan berikutnya, bukan selalu nilai awal.</li>
<li><strong>Menganggap pangkat negatif sebagai hasil negatif.</strong> Pangkat negatif menunjukkan kebalikan. Contohnya, $3^{-2}=\frac{1}{9}$, bukan $-9$.</li>
<li><strong>Lupa memeriksa satuan.</strong> Angka $2$ liter tidak dapat langsung dijumlahkan dengan $50$ mililiter sebelum satuannya disamakan.</li>
</ul>
<p>Jika hasil terasa aneh, jangan langsung mengulang seluruh perhitungan. Kembali ke langkah yang mengubah bentuk bilangan atau menentukan operasi. Sering kali letak kesalahannya ada di sana.</p>

<p><strong>Inti materi:</strong> operasi bilangan menjadi lebih mudah ketika kamu memahami arti setiap angka dan hubungan di antara angka-angka tersebut. Pecahan, desimal, persentase, rasio, pangkat, dan akar bukan kumpulan aturan yang berdiri sendiri. Semuanya adalah cara berbeda untuk menyatakan atau mengolah nilai. Pahami situasinya, pilih bentuk yang paling sesuai, hitung dengan urutan yang benar, lalu periksa apakah hasilnya masuk akal.</p>`
  };
  function typesetMateri(target){
    if(!target)return;
    var mathjax=window.MathJax;
    if(!mathjax||typeof mathjax.typesetPromise!=='function'){
      var script=document.getElementById('MathJax-script');
      if(script&&target.dataset.mathjaxWaiting!=='1'){
        target.dataset.mathjaxWaiting='1';
        script.addEventListener('load',function(){
          delete target.dataset.mathjaxWaiting;
          typesetMateri(target);
        },{once:true});
      }
      return;
    }
    if(target.dataset.mathjaxRunning==='1'){
      target.dataset.mathjaxPending='1';
      return;
    }
    target.dataset.mathjaxRunning='1';
    var proses=function(){
      if(!target.isConnected)return Promise.resolve();
      var mj=window.MathJax;
      if(!mj||typeof mj.typesetPromise!=='function')return Promise.resolve();
      if(mj.typesetClear)mj.typesetClear([target]);
      return mj.typesetPromise([target]).then(function(){
        if(target.dataset.mathjaxPending==='1'){
          delete target.dataset.mathjaxPending;
          return proses();
        }
      });
    };
    Promise.resolve(mathjax.startup&&mathjax.startup.promise)
      .then(proses)
      .catch(function(err){console.warn('MathJax gagal merender materi:',err)})
      .then(function(){
        delete target.dataset.mathjaxRunning;
        if(target.isConnected&&target.dataset.mathjaxPending==='1'){
          delete target.dataset.mathjaxPending;
          typesetMateri(target);
        }
      });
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
    function texFraction(n,d){return d===1?String(n):'\\frac{'+n+'}{'+d+'}'}
    function texDecimal(v){return decimal(v).replace(',', '{,}')}
    function texInline(value){return '\\('+value+'\\)'}
    function setFirst(count){state.selected={};var max=state.units*state.den;count=Math.max(0,Math.min(max,count));for(var i=0;i<count;i++)state.selected[i]=true}
    function resultMarkup(){
      var count=selectedCount(),den=state.den,div=gcd(count,den),simpleN=count/div,simpleD=den/div;
      var frac=texFraction(count,den),shortFrac=texFraction(simpleN,simpleD);
      var expression=frac;
      if(shortFrac!==frac)expression+=' = '+shortFrac;
      if(count>den){
        var whole=Math.floor(count/den),rem=count%den;
        expression+=' = '+(rem?whole+'\\, '+texFraction(rem,den):String(whole));
      }
      expression+=' = '+texDecimal(count/den)+' = '+texDecimal(count/den*100)+'\\%';
      return '<div class="mt-lab-result-head"><span>03 <i>/</i> HASIL PENGAMATAN</span><span class="mt-lab-live">LIVE</span></div>'+
        '<div class="mt-lab-result-main"><div class="mt-lab-result-primary"><strong>'+texInline(shortFrac)+'</strong><span>nilai pecahan</span></div><span class="mt-lab-piece-count">'+texInline(texFraction(count,state.units*den))+' potongan</span></div>'+
        '<div class="mt-lab-result-metrics"><div><span>Desimal</span><strong>'+texInline(texDecimal(count/den))+'</strong></div><div><span>Persentase</span><strong>'+texInline(texDecimal(count/den*100)+'\\%')+'</strong></div></div>'+
        '<p>Satu potongan bernilai '+texInline(texFraction(1,den))+'. Ubah pilihanmu untuk melihat nilai yang ikut berubah.</p>'+
        '<div class="mt-lab-equation"><span>Kesetaraan</span><div class="mt-lab-equation-math">'+texInline(expression)+'</div></div>';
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
      out+='<line x1="'+x0+'" y1="43" x2="'+marker.toFixed(2)+'" y2="43" class="mt-lab-filled-line"></line><circle cx="'+marker.toFixed(2)+'" cy="43" r="8" class="mt-lab-marker"></circle></svg><p>Seret titik pada garis untuk mengatur banyak bagian yang dipilih. Setiap langkah mewakili '+texInline(texFraction(1,state.den))+'.</p></div>';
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
      typesetMateri(root);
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
      section.nodes.forEach(function(node){
        if(node.nodeType===1&&node.tagName==='TABLE'){
          var scroll=document.createElement('div');
          scroll.className='mt-lesson-table-scroll';
          scroll.setAttribute('role','region');
          scroll.setAttribute('aria-label','Tabel materi. Gulir mendatar untuk membaca semua kolom.');
          scroll.tabIndex=0;
          scroll.appendChild(node);
          body.appendChild(scroll);
          return;
        }
        body.appendChild(node);
      });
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
