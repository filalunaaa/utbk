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
  var _rs=null;window.addEventListener('resize',function(){clearTimeout(_rs);_rs=setTimeout(function(){if(!$('materi').hidden){var isiMateri=document.querySelector('#materi [data-materi-content]');if(isiMateri)tandaiRumusMandiriMateri(isiMateri);sinkronKontrolStatistik();lukisStat(idx[mt.sel]||idx['s:'+mt.s])}},150)});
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

<p><strong>Inti materi:</strong> operasi bilangan menjadi lebih mudah ketika kamu memahami arti setiap angka dan hubungan di antara angka-angka tersebut. Pecahan, desimal, persentase, rasio, pangkat, dan akar bukan kumpulan aturan yang berdiri sendiri. Semuanya adalah cara berbeda untuk menyatakan atau mengolah nilai. Pahami situasinya, pilih bentuk yang paling sesuai, hitung dengan urutan yang benar, lalu periksa apakah hasilnya masuk akal.</p>`,
    'pk.aljabar': String.raw`<p>Aljabar adalah bagian dari matematika yang menggunakan huruf, angka, dan tanda operasi untuk menyatakan hubungan antarbesaran. Huruf dipakai ketika suatu nilai belum diketahui, dapat berubah, atau mewakili banyak kemungkinan sekaligus. Karena itu, aljabar tidak sekadar mengganti angka dengan huruf. Aljabar membantu kita menuliskan suatu hubungan secara ringkas, lalu menggunakannya untuk mencari nilai yang belum diketahui atau memahami bagaimana satu besaran bergantung pada besaran lain.</p>

<p>Misalnya, harga satu buku adalah Rp8.000. Jika seseorang membeli beberapa buku, total harganya bergantung pada banyak buku yang dibeli. Kita dapat memakai huruf $n$ untuk menyatakan jumlah buku. Total harga dalam rupiah menjadi $8.000n$. Bentuk ini tetap benar untuk satu buku, tiga buku, sepuluh buku, atau jumlah lainnya. Kita tidak perlu menulis perhitungan baru setiap kali jumlah buku berubah.</p>

<p>Di dalam rumpun Aljabar, hubungan seperti itu dikembangkan menjadi beberapa bentuk. Ada bentuk aljabar yang hanya menyatakan suatu nilai, seperti $3x+5$. Ada persamaan yang menyatakan dua bentuk bernilai sama, seperti $3x+5=20$. Ada pula pertidaksamaan yang membandingkan dua nilai, misalnya $3x+5&gt;20$. Perbedaan kecil pada tanda tersebut mengubah pertanyaan yang harus dijawab.</p>

<h4>Huruf, variabel, koefisien, dan suku</h4>
<p>Sebuah bentuk aljabar tersusun dari beberapa bagian. Huruf yang mewakili suatu nilai disebut <strong>variabel</strong>. Angka yang mengalikan variabel disebut <strong>koefisien</strong>, sedangkan angka yang berdiri sendiri disebut <strong>konstanta</strong>. Bagian-bagian yang dipisahkan oleh tanda tambah atau kurang disebut <strong>suku</strong>.</p>

<p>Ambil bentuk $4x+7$. Huruf $x$ adalah variabel karena nilainya belum ditentukan. Angka $4$ merupakan koefisien dari $x$. Angka $7$ adalah konstanta. Bentuk tersebut memiliki dua suku, yaitu $4x$ dan $7$. Jika $x=3$, nilainya menjadi $4(3)+7=19$.</p>

<table>
<thead><tr><th>Bagian</th><th>Contoh pada $-5x+2y-8$</th><th>Artinya</th></tr></thead>
<tbody>
<tr><td>Variabel</td><td>$x$ dan $y$</td><td>Huruf yang mewakili nilai.</td></tr>
<tr><td>Koefisien</td><td>$-5$ dan $2$</td><td>Angka yang mengalikan variabel.</td></tr>
<tr><td>Konstanta</td><td>$-8$</td><td>Angka yang tidak memuat variabel.</td></tr>
<tr><td>Suku</td><td>$-5x$, $2y$, dan $-8$</td><td>Bagian yang dipisahkan oleh tanda tambah atau kurang.</td></tr>
</tbody>
</table>

<p>Tanda negatif merupakan bagian dari suku. Pada bentuk $-5x+2y-8$, suku pertama bernilai $-5x$, bukan hanya $5x$. Hal yang sama berlaku untuk suku terakhir, yaitu $-8$. Memperhatikan tanda sejak awal akan mengurangi kesalahan saat menjumlahkan atau mengurangkan bentuk aljabar.</p>

<p>Koefisien yang tidak ditulis tetap memiliki nilai. Bentuk $x$ sebenarnya sama dengan $1x$, sedangkan $-x$ sama dengan $-1x$. Pada $y^2$, koefisiennya adalah $1$ dan pangkat variabelnya adalah $2$. Pangkat menunjukkan berapa kali variabel dikalikan dengan dirinya sendiri: $y^2=y\times y$. Jadi, $y^2$ berbeda dari $2y$. Yang pertama berarti $y$ dikalikan dengan $y$, sedangkan yang kedua berarti dua kali nilai $y$.</p>

<h4>Menyederhanakan bentuk aljabar</h4>
<p>Dalam sebuah bentuk aljabar, suku-suku yang sejenis dapat digabungkan. Suku sejenis adalah suku yang memiliki variabel dan pangkat variabel yang sama. Koefisiennya boleh berbeda, tetapi bagian variabelnya harus benar-benar cocok.</p>

<p>Contohnya, $3x$ dan $5x$ merupakan suku sejenis. Keduanya sama-sama memuat $x$ berpangkat satu. Karena itu, $3x+5x=8x$. Cara memahaminya sama seperti menjumlahkan tiga benda dengan lima benda sejenis: jumlahnya menjadi delapan benda. Sebaliknya, $3x$ tidak dapat langsung digabungkan dengan $5y$ karena jenis variabelnya berbeda.</p>

<p>Perhatikan bentuk berikut:</p>
<p>$$7a+3b-2a+5-4b.$$</p>
<p>Kelompokkan suku yang sejenis. Suku yang memuat $a$ adalah $7a$ dan $-2a$. Suku yang memuat $b$ adalah $3b$ dan $-4b$. Konstanta yang tersisa adalah $5$. Hasilnya:</p>
<p>$$\begin{aligned}7a-2a+3b-4b+5&=5a-b+5.\end{aligned}$$</p>

<p>Perlu dibedakan antara $x^2$ dan $x$. Keduanya bukan suku sejenis karena pangkat variabelnya berbeda. Jadi, $4x^2+3x-2x^2$ dapat disederhanakan menjadi $2x^2+3x$, bukan $5x^2$. Kita hanya menggabungkan bagian yang memang sejenis.</p>

<p>Menyederhanakan bentuk aljabar juga sering melibatkan tanda kurung. Jika ada tanda tambah di depan kurung, isi kurung dapat ditulis kembali tanpa mengubah tanda setiap suku. Contohnya, $5x+(2x-3)=5x+2x-3=7x-3$. Jika tanda di depan kurung berupa pengurangan, tanda semua suku di dalam kurung berubah. Karena itu, $5x-(2x-3)=5x-2x+3=3x+3$.</p>

<p>Kesalahan pada bagian ini biasanya terjadi karena hanya mengubah tanda suku pertama. Padahal, tanda pengurangan berlaku untuk seluruh isi kurung. Bentuk $-(a-b+c)$ harus menjadi $-a+b-c$, bukan $-a-b+c$.</p>

<h4>Operasi penjumlahan dan pengurangan bentuk aljabar</h4>
<p>Penjumlahan dan pengurangan bentuk aljabar mengikuti aturan suku sejenis. Jika suku-sukunya belum sejenis, biarkan tetap terpisah. Jangan memaksakan dua suku berbeda menjadi satu suku hanya karena keduanya memiliki angka atau huruf.</p>

<p>Misalnya, sebuah persegi panjang memiliki panjang $(3x+2)$ cm dan lebar $(x+4)$ cm. Kelilingnya adalah dua kali jumlah panjang dan lebar. Kita tulis lebih dulu hubungan yang sesuai:</p>
<p>$$K=2\big((3x+2)+(x+4)\big).$$</p>
<p>Di dalam kurung, suku yang memuat $x$ dapat digabungkan, begitu pula konstantanya. Hasilnya $2(4x+6)$, kemudian dikalikan dua menjadi $8x+12$ cm. Menulis hubungan sebelum menghitung membuat kita tahu mengapa setiap bagian muncul.</p>

<p>Pada pengurangan, berhati-hatilah ketika menghilangkan tanda kurung. Contohnya:</p>
<p>$$\begin{aligned}(6x+5)-(2x-3)&=6x+5-2x+3\\&=4x+8.\end{aligned}$$</p>
<p>Pengurangan terhadap $(2x-3)$ mengubah $2x$ menjadi $-2x$ dan $-3$ menjadi $+3$. Setelah itu, barulah suku sejenis digabungkan.</p>

<h4>Perkalian dan pembagian bentuk aljabar</h4>
<p>Perkalian bentuk aljabar memakai sifat distributif. Sifat ini berarti sebuah faktor di luar kurung dikalikan dengan setiap suku di dalam kurung. Sebagai contoh, $3(x+4)$ sama dengan $3x+12$. Angka $3$ mengalikan $x$ dan juga mengalikan $4$.</p>

<p>Jika kedua faktor sama-sama memiliki dua suku, setiap suku pada faktor pertama harus dikalikan dengan setiap suku pada faktor kedua. Misalnya:</p>
<p>$$\begin{aligned}(2x+3)(x-4)&=2x(x)+2x(-4)+3(x)+3(-4)\\&=2x^2-8x+3x-12\\&=2x^2-5x-12.\end{aligned}$$</p>
<p>Hasil perkalian pertama adalah $2x^2$, sebab $2x$ dikalikan dengan $x$. Dua hasil di tengah sama-sama memuat $x$, sehingga dapat digabungkan menjadi $-5x$. Terakhir, perkalian $3$ dengan $-4$ menghasilkan $-12$.</p>

<figure style="margin:20px 0 22px">
<svg viewBox="0 0 600 238" role="img" aria-label="Model luas untuk perkalian bentuk aljabar x ditambah 2 dikalikan x ditambah 3" style="display:block;width:100%;height:auto">
<g font-family="IBM Plex Sans, sans-serif" fill="#141413" font-size="15" text-anchor="middle">
<text x="250" y="20">x</text><text x="430" y="20">2</text>
<text x="75" y="92">x</text><text x="75" y="184">3</text>
</g>
<g stroke="#8B8982" stroke-width="1.4">
<rect x="130" y="35" width="240" height="92" fill="#E7E4DE"/>
<rect x="370" y="35" width="120" height="92" fill="#D8D3CA"/>
<rect x="130" y="127" width="240" height="72" fill="#D8D3CA"/>
<rect x="370" y="127" width="120" height="72" fill="#BEB8AD"/>
</g>
<g font-family="IBM Plex Sans, sans-serif" fill="#141413" font-size="17" text-anchor="middle">
<text x="250" y="86">x²</text><text x="430" y="86">2x</text>
<text x="250" y="170">3x</text><text x="430" y="170">6</text>
</g>
<g font-family="IBM Plex Sans, sans-serif" fill="#6E6D68" font-size="12">
<text x="130" y="222">Lebar total: x + 2</text><text x="370" y="222">Tinggi total: x + 3</text>
</g>
</svg>
<figcaption style="color:#6E6D68;font-size:12px;line-height:1.5">Luas seluruh persegi panjang adalah jumlah luas empat bagian: $x^2+2x+3x+6$. Itulah alasan $(x+2)(x+3)=x^2+5x+6$.</figcaption>
</figure>

<p>Pembagian bentuk aljabar dapat dilakukan jika pembilang dan penyebut memiliki faktor yang sama. Misalnya, $\frac{6x^2+9x}{3x}$. Kedua suku di pembilang dapat dibagi dengan $3x$, sehingga hasilnya $2x+3$, dengan syarat $x\neq0$. Syarat tersebut diperlukan karena pembagian dengan nol tidak diperbolehkan.</p>

<p>Jangan mencoret bagian yang hanya tampak sama tanpa mengubah bentuk menjadi perkalian faktor. Pada pecahan $\frac{x+3}{x}$, huruf $x$ tidak bisa dicoret begitu saja karena pembilang merupakan penjumlahan, bukan hasil perkalian $x$ dengan faktor lain. Bentuk tersebut berbeda dari $\frac{x(x+3)}{x}$ yang dapat disederhanakan menjadi $x+3$, dengan syarat $x\neq0$.</p>

<h4>Pemfaktoran bentuk aljabar</h4>
<p>Pemfaktoran adalah proses menulis suatu bentuk penjumlahan atau pengurangan sebagai perkalian beberapa faktor. Proses ini merupakan kebalikan dari menguraikan perkalian dengan sifat distributif. Bentuk $3x+12$, misalnya, dapat ditulis sebagai $3(x+4)$ karena angka $3$ merupakan faktor yang dimiliki kedua suku.</p>

<p>Langkah pertama yang baik adalah mencari faktor persekutuan terbesar. Pada $8x^2+12x$, kedua suku sama-sama memiliki faktor $4x$. Jika faktor tersebut dikeluarkan, hasilnya:</p>
<p>$$8x^2+12x=4x(2x+3).$$</p>
<p>Periksa kembali dengan mengalikan $4x$ ke dalam kurung. Hasilnya kembali menjadi $8x^2+12x$. Pemeriksaan ini memastikan bahwa pemfaktoran tidak mengubah nilai bentuk semula.</p>

<p>Bentuk kuadrat sederhana seperti $x^2+5x+6$ dapat difaktorkan dengan mencari dua bilangan yang hasil kalinya $6$ dan jumlahnya $5$. Bilangan tersebut adalah $2$ dan $3$. Maka:</p>
<p>$$x^2+5x+6=(x+2)(x+3).$$</p>
<p>Alasannya dapat dilihat dari perkalian kembali. Hasil perkalian $(x+2)(x+3)$ adalah $x^2+3x+2x+6$, lalu dua suku tengah digabungkan menjadi $5x$. Cara ini bekerja karena koefisien $x^2$ pada bentuk tersebut adalah $1$.</p>

<p>Ada pula bentuk selisih dua kuadrat. Bentuk $a^2-b^2$ dapat diuraikan menjadi $(a-b)(a+b)$. Contohnya, $x^2-25=(x-5)(x+5)$ karena $25=5^2$. Jika kedua faktor dikalikan kembali, suku tengahnya saling menghapus: $5x-5x=0$.</p>

<p>Untuk bentuk kuadrat dengan koefisien awal bukan satu, prosesnya membutuhkan perhatian lebih. Contohnya $2x^2+7x+3$. Bentuk ini dapat ditulis sebagai $(2x+1)(x+3)$. Perkalian kembali menghasilkan $2x^2+6x+x+3$, sehingga suku tengahnya menjadi $7x$. Tidak semua bentuk kuadrat dapat difaktorkan menggunakan bilangan bulat. Jika pasangan faktor tidak ditemukan, rumus kuadrat dapat digunakan untuk mencari akarnya.</p>

<h4>Identitas aljabar</h4>
<p>Identitas aljabar adalah kesamaan yang berlaku untuk semua nilai variabel yang diperbolehkan. Identitas berbeda dari persamaan yang hanya benar untuk nilai tertentu. Misalnya, $x+2=7$ hanya benar ketika $x=5$, sedangkan $(x+2)^2=x^2+4x+4$ benar untuk setiap nilai $x$.</p>

<p>Beberapa identitas yang sering digunakan adalah:</p>
<table>
<thead><tr><th>Bentuk perkalian</th><th>Hasil penguraian</th></tr></thead>
<tbody>
<tr><td>$(a+b)^2$</td><td>$a^2+2ab+b^2$</td></tr>
<tr><td>$(a-b)^2$</td><td>$a^2-2ab+b^2$</td></tr>
<tr><td>$(a+b)(a-b)$</td><td>$a^2-b^2$</td></tr>
</tbody>
</table>

<p>Identitas kuadrat jumlah berasal dari perkalian dua bentuk yang sama: $(a+b)(a+b)$. Setiap suku pada kurung pertama dikalikan dengan setiap suku pada kurung kedua. Hasilnya $a^2+ab+ab+b^2$. Dua suku tengah sama-sama bernilai $ab$, sehingga menjadi $2ab$.</p>

<p>Bagian tengah ini penting. Bentuk $(a+b)^2$ bukan $a^2+b^2$. Sebagai contoh, jika $a=2$ dan $b=3$, maka $(2+3)^2=25$, sedangkan $2^2+3^2=13$. Nilainya jelas berbeda karena dua hasil perkalian silang, yaitu $ab$ dan $ab$, tidak boleh dihilangkan.</p>

<p>Identitas dapat mempercepat perhitungan. Untuk mencari $49^2$, kita dapat menulis $49=50-1$. Maka $49^2=(50-1)^2=50^2-2(50)(1)+1^2=2.401$. Cara ini memanfaatkan angka yang lebih mudah dihitung, tetapi hasilnya tetap tepat.</p>

<h4>Persamaan linear satu variabel</h4>
<p>Persamaan menyatakan bahwa dua bentuk memiliki nilai yang sama. Tanda sama dengan bukan perintah untuk langsung menghitung dari kiri ke kanan, melainkan tanda bahwa nilai di kedua sisi harus seimbang. Menyelesaikan persamaan berarti mencari nilai variabel yang membuat kesamaan itu benar.</p>

<p>Pada persamaan linear satu variabel, variabel berpangkat satu dan hanya ada satu nilai yang belum diketahui. Contohnya $3x+5=20$. Kita ingin mengetahui nilai $x$ yang membuat ruas kiri sama dengan $20$. Kurangi kedua ruas dengan $5$, sehingga $3x=15$. Setelah itu, bagi kedua ruas dengan $3$. Hasilnya $x=5$.</p>

<p>Mengapa operasi harus dilakukan pada kedua ruas? Karena persamaan menyatakan dua nilai yang sama. Jika satu ruas dikurangi lima, ruas lainnya juga harus dikurangi lima agar kesamaannya tetap terjaga. Prinsip ini sama seperti timbangan seimbang: perubahan pada satu sisi harus diimbangi dengan perubahan yang sama pada sisi lain.</p>

<p>Contoh dengan tanda kurung:</p>
<p>$$3(2x-1)=2x+13.$$</p>
<p>Kalikan $3$ ke setiap suku di dalam kurung, sehingga $6x-3=2x+13$. Kurangi kedua ruas dengan $2x$. Kita memperoleh $4x-3=13$. Tambahkan $3$ pada kedua ruas sehingga $4x=16$. Terakhir, bagi dengan $4$ dan diperoleh $x=4$.</p>

<p>Nilai tersebut sebaiknya diperiksa dengan menggantinya ke persamaan awal. Ruas kiri menjadi $3(2(4)-1)=3(7)=21$. Ruas kanan menjadi $2(4)+13=21$. Kedua ruas sama, berarti $x=4$ benar.</p>

<p>Persamaan juga dapat memuat pecahan. Misalnya, $\frac{x}{3}+2=5$. Kurangi kedua ruas dengan $2$ sehingga $\frac{x}{3}=3$. Kalikan kedua ruas dengan $3$ dan diperoleh $x=9$. Cara lain adalah mengalikan seluruh persamaan dengan penyebut yang sama sejak awal. Tujuannya untuk menghilangkan pecahan agar perhitungan lebih ringkas.</p>

<p>Ada persamaan yang tidak memiliki satu jawaban saja. Bentuk $2x+4=2x+4$ benar untuk setiap nilai $x$, sehingga semua bilangan real menjadi penyelesaiannya. Sebaliknya, $2x+4=2x+7$ tidak mungkin benar karena setelah kedua ruas dikurangi $2x$, kita memperoleh $4=7$. Tidak ada nilai $x$ yang dapat membuat pernyataan tersebut benar.</p>

<h4>Sistem persamaan linear dua variabel</h4>
<p>Sistem persamaan linear dua variabel (SPLDV) terdiri dari dua persamaan yang memuat dua variabel, biasanya $x$ dan $y$. Penyelesaiannya adalah pasangan nilai $(x,y)$ yang memenuhi kedua persamaan sekaligus. Satu persamaan saja biasanya belum cukup untuk menentukan dua nilai yang belum diketahui.</p>

<p>Misalnya, sebuah soal menghasilkan hubungan berikut:</p>
<p>$$\begin{aligned}2x+y&=11\\x-y&=1.\end{aligned}$$</p>
<p>Dari persamaan kedua, kita tahu bahwa $x-y=1$. Jika kedua persamaan dijumlahkan, suku $+y$ dan $-y$ saling menghapus. Hasilnya $3x=12$, sehingga $x=4$. Masukkan nilai itu ke persamaan kedua: $4-y=1$, maka $y=3$.</p>
<p>Pasangan $(4,3)$ memenuhi persamaan pertama karena $2(4)+3=11$. Pasangan itu juga memenuhi persamaan kedua karena $4-3=1$. Kedua pemeriksaan diperlukan; nilai yang hanya memenuhi salah satu persamaan belum menjadi penyelesaian sistem.</p>

<p>Ada dua cara yang sering digunakan untuk menyelesaikan SPLDV. <strong>Substitusi</strong> berarti mengganti salah satu variabel dengan bentuk yang setara dari persamaan lain. <strong>Eliminasi</strong> berarti menggabungkan persamaan agar salah satu variabel hilang. Keduanya berangkat dari sifat bahwa persamaan dapat diubah tanpa menghilangkan pasangan penyelesaiannya.</p>

<p>Pada metode substitusi, jika dari satu persamaan diperoleh $y=x-1$, bentuk tersebut dapat dimasukkan ke persamaan lain. Pada metode eliminasi, kita dapat menjumlahkan atau mengurangkan kedua persamaan setelah koefisien salah satu variabel dibuat sama atau berlawanan. Pilih cara yang membuat angka lebih sederhana. Tidak ada keharusan memakai satu metode untuk semua soal.</p>

<figure style="margin:20px 0 22px">
<svg viewBox="0 0 600 300" role="img" aria-label="Grafik dua garis yang berpotongan pada titik empat koma tiga sebagai penyelesaian sistem persamaan linear dua variabel" style="display:block;width:100%;height:auto">
<g stroke="#E7E3DC" stroke-width="1">
<path d="M70 30V250 M140 30V250 M210 30V250 M280 30V250 M350 30V250 M420 30V250 M490 30V250"/>
<path d="M70 30H490 M70 74H490 M70 118H490 M70 162H490 M70 206H490 M70 250H490"/>
</g>
<g stroke="#8B8982" stroke-width="1.6">
<path d="M70 250H510 M70 265V20"/>
</g>
<g fill="#6E6D68" font-family="IBM Plex Sans, sans-serif" font-size="11" text-anchor="middle">
<text x="70" y="268">0</text><text x="140" y="268">1</text><text x="210" y="268">2</text><text x="280" y="268">3</text><text x="350" y="268">4</text><text x="420" y="268">5</text><text x="490" y="268">6</text>
<text x="55" y="254">0</text><text x="55" y="210">1</text><text x="55" y="166">2</text><text x="55" y="122">3</text><text x="55" y="78">4</text><text x="55" y="34">5</text>
<text x="520" y="254">x</text><text x="78" y="18">y</text>
</g>
<path d="M280 30 L490 294" fill="none" stroke="#141413" stroke-width="2.5"/>
<path d="M140 250 L490 30" fill="none" stroke="#77756F" stroke-width="2.5" stroke-dasharray="6 4"/>
<circle cx="350" cy="118" r="5.5" fill="#141413"/>
<path d="M350 118 L385 84" stroke="#141413" stroke-width="1.2"/>
<text x="390" y="80" fill="#141413" font-family="IBM Plex Sans, sans-serif" font-size="13">(4, 3)</text>
<text x="180" y="59" fill="#141413" font-family="IBM Plex Sans, sans-serif" font-size="12">Garis 1</text>
<text x="180" y="224" fill="#6E6D68" font-family="IBM Plex Sans, sans-serif" font-size="12">Garis 2</text>
</svg>
<figcaption style="color:#6E6D68;font-size:12px;line-height:1.5">Titik potong kedua garis menunjukkan pasangan nilai yang memenuhi kedua persamaan. Pada contoh ini, titik tersebut adalah $(4,3)$.</figcaption>
</figure>

<h4>Sistem persamaan linear tiga variabel</h4>
<p>Sistem persamaan linear tiga variabel (SPLTV) memuat tiga variabel, misalnya $x$, $y$, dan $z$, yang dihubungkan oleh beberapa persamaan. Dalam bentuk soal cerita, ketiga variabel dapat mewakili tiga jenis barang, tiga harga, atau tiga jumlah yang belum diketahui. Kita mencari nilai yang memenuhi semua persamaan secara bersamaan.</p>

<p>Perhatikan sistem berikut:</p>
<p>$$\begin{aligned}x+y+z&=6\\x-y+z&=2\\x+y-z&=4.\end{aligned}$$</p>
<p>Kurangkan persamaan kedua dari persamaan pertama. Suku $x$ dan $z$ hilang, tersisa $2y=4$, sehingga $y=2$. Selanjutnya, kurangkan persamaan ketiga dari persamaan pertama. Kita memperoleh $2z=2$, jadi $z=1$. Masukkan kedua nilai itu ke persamaan pertama: $x+2+1=6$, maka $x=3$.</p>
<p>Hasilnya adalah $(x,y,z)=(3,2,1)$. Periksa ke tiga persamaan: $3+2+1=6$, $3-2+1=2$, dan $3+2-1=4$. Semua benar. Pada soal yang angkanya lebih rumit, kita dapat mengeliminasi satu variabel terlebih dahulu, lalu menyelesaikan sistem dua variabel yang tersisa.</p>

<h4>Pertidaksamaan linear</h4>
<p>Pertidaksamaan membandingkan dua nilai dengan tanda $&lt;$, $&gt;$, $\le$, atau $\ge$. Tanda $&lt;$ berarti lebih kecil, sedangkan $&gt;$ berarti lebih besar. Tanda $\le$ dan $\ge$ juga memasukkan nilai yang sama dengan batasnya. Karena itu, pertidaksamaan biasanya memiliki lebih dari satu penyelesaian.</p>

<p>Contohnya, $x+3&gt;7$. Kurangi kedua ruas dengan $3$, sehingga $x&gt;4$. Artinya, setiap bilangan yang lebih besar dari empat memenuhi pertidaksamaan tersebut. Nilai $5$, $6$, atau $10$ benar, sedangkan $4$ tidak termasuk karena tandanya meminta nilai yang lebih besar, bukan sama dengan empat.</p>

<p>Aturan paling penting muncul ketika kedua ruas dikalikan atau dibagi dengan bilangan negatif. Arah tanda pertidaksamaan harus dibalik. Misalnya, $-2x\le4$. Jika kedua ruas dibagi dengan $-2$, tandanya berubah menjadi $x\ge-2$. Perubahan arah ini bukan aturan yang harus dihafal tanpa alasan. Mengalikan atau membagi bilangan negatif membalik urutan pada garis bilangan: $2$ lebih besar daripada $1$, tetapi $-2$ lebih kecil daripada $-1$.</p>

<figure style="margin:20px 0 22px">
<svg viewBox="0 0 600 118" role="img" aria-label="Garis bilangan untuk x lebih besar atau sama dengan minus dua, titik penuh pada minus dua dan arah ke kanan" style="display:block;width:100%;height:auto">
<line x1="55" y1="48" x2="545" y2="48" stroke="#8B8982" stroke-width="2"/>
<path d="M545 48 l-11 -6 v12 z" fill="#8B8982"/>
<g stroke="#8B8982" stroke-width="1.4">
<path d="M80 39v18 M150 39v18 M220 34v28 M290 39v18 M360 39v18 M430 39v18 M500 39v18"/>
</g>
<g fill="#6E6D68" font-family="IBM Plex Sans, sans-serif" font-size="12" text-anchor="middle">
<text x="80" y="80">−5</text><text x="150" y="80">−4</text><text x="220" y="80">−3</text><text x="290" y="80">−2</text><text x="360" y="80">−1</text><text x="430" y="80">0</text><text x="500" y="80">1</text>
</g>
<path d="M290 48H530" stroke="#141413" stroke-width="4" stroke-linecap="round"/>
<circle cx="290" cy="48" r="7" fill="#141413"/>
<text x="300" y="18" fill="#141413" font-family="IBM Plex Sans, sans-serif" font-size="13">x ≥ −2</text>
</svg>
<figcaption style="color:#6E6D68;font-size:12px;line-height:1.5">Titik penuh berarti nilai batas ikut menjadi penyelesaian. Garis ke kanan menunjukkan semua nilai yang lebih besar daripada −2.</figcaption>
</figure>

<p>Pada pertidaksamaan yang memuat dua variabel, seperti $2x+y\le10$, penyelesaian ditunjukkan oleh suatu daerah pada bidang koordinat. Garis $2x+y=10$ menjadi batasnya. Daerah di salah satu sisi garis memenuhi pertidaksamaan, sedangkan daerah di sisi lain tidak. Jika tandanya $\le$ atau $\ge$, garis batas ikut dihitung. Jika tandanya $&lt;$ atau $&gt;$, garis batas tidak termasuk.</p>

<p>Program linear menggunakan beberapa pertidaksamaan untuk membatasi pilihan yang mungkin. Misalnya, jumlah dua jenis barang tidak boleh melebihi kapasitas tertentu, dan jumlah tiap barang tidak mungkin negatif. Semua batas tersebut membentuk daerah penyelesaian. Jika soal meminta nilai maksimum atau minimum, nilai yang dicari diperiksa pada titik-titik sudut daerah tersebut. Cara ini membantu menentukan pilihan terbaik tanpa mencoba setiap kemungkinan satu per satu.</p>

<h4>Persamaan kuadrat</h4>
<p>Persamaan kuadrat adalah persamaan yang memuat variabel berpangkat tertinggi dua. Bentuk umumnya:</p>
<p>$$ax^2+bx+c=0,\qquad a\neq0.$$</p>
<p>Huruf $a$, $b$, dan $c$ adalah koefisien atau konstanta yang nilainya tetap dalam satu persamaan. Koefisien $a$ tidak boleh nol. Jika $a=0$, suku $x^2$ hilang dan persamaan tersebut bukan lagi persamaan kuadrat.</p>

<p>Persamaan kuadrat dapat memiliki dua akar berbeda, satu akar kembar, atau tidak memiliki akar real. Akar adalah nilai variabel yang membuat persamaan bernilai nol. Salah satu cara mencarinya adalah pemfaktoran. Ambil contoh:</p>
<p>$$x^2-5x+6=0.$$</p>
<p>Kita cari dua bilangan yang hasil kalinya $6$ dan jumlahnya $-5$. Bilangan tersebut adalah $-2$ dan $-3$. Maka persamaan dapat ditulis menjadi $(x-2)(x-3)=0$. Hasil kali dua faktor akan bernilai nol jika salah satu faktornya nol. Karena itu, $x-2=0$ atau $x-3=0$. Akar-akarnya adalah $x=2$ dan $x=3$.</p>

<p>Jika pemfaktoran tidak mudah ditemukan, gunakan rumus kuadrat:</p>
<p>$$x=\frac{-b\pm\sqrt{b^2-4ac}}{2a}.$$</p>
<p>Rumus ini dapat digunakan untuk semua persamaan kuadrat dengan $a\neq0$. Tanda $\pm$ berarti ada dua kemungkinan perhitungan: satu menggunakan penjumlahan, satu lagi menggunakan pengurangan.</p>

<p>Misalnya, $2x^2-3x-2=0$. Koefisiennya adalah $a=2$, $b=-3$, dan $c=-2$. Masukkan ke rumus:</p>
<p>$$\begin{aligned}x&=\frac{-(-3)\pm\sqrt{(-3)^2-4(2)(-2)}}{2(2)}\\&=\frac{3\pm\sqrt{9+16}}{4}\\&=\frac{3\pm5}{4}.\end{aligned}$$</p>
<p>Dengan tanda tambah diperoleh $x=2$. Dengan tanda kurang diperoleh $x=-\frac{1}{2}$. Kedua nilai tersebut merupakan akar persamaan. Substitusi ke persamaan awal dapat digunakan untuk memeriksa kebenarannya.</p>

<h4>Diskriminan persamaan kuadrat</h4>
<p>Bagian $b^2-4ac$ di dalam akar rumus kuadrat disebut <strong>diskriminan</strong>, biasanya ditulis $D$. Jadi, $D=b^2-4ac$. Nilai diskriminan memberi tahu jenis akar persamaan sebelum kita menghitung akar satu per satu.</p>

<table>
<thead><tr><th>Nilai diskriminan</th><th>Keadaan akar real</th><th>Artinya pada grafik</th></tr></thead>
<tbody>
<tr><td>$D&gt;0$</td><td>Dua akar real berbeda.</td><td>Grafik memotong sumbu $x$ di dua titik.</td></tr>
<tr><td>$D=0$</td><td>Satu akar real kembar.</td><td>Grafik menyentuh sumbu $x$ di satu titik.</td></tr>
<tr><td>$D&lt;0$</td><td>Tidak ada akar real.</td><td>Grafik tidak memotong sumbu $x$.</td></tr>
</tbody>
</table>

<p>Hubungan tersebut muncul dari rumus kuadrat. Jika $D$ positif, akar dari $D$ merupakan bilangan real positif sehingga rumus menghasilkan dua nilai yang berbeda. Jika $D$ nol, bagian akar hilang dan kedua hasil menyatu menjadi satu nilai. Jika $D$ negatif, akar kuadratnya bukan bilangan real, sehingga persamaan tidak memiliki akar real.</p>

<p>Contoh: pada $x^2-5x+6=0$, nilai $a=1$, $b=-5$, dan $c=6$. Diskriminannya adalah $D=(-5)^2-4(1)(6)=25-24=1$. Karena hasilnya positif, persamaan memiliki dua akar real berbeda. Kita sebelumnya menemukan kedua akar tersebut, yaitu $2$ dan $3$.</p>

<h4>Hubungan akar dan koefisien</h4>
<p>Akar persamaan kuadrat juga memiliki hubungan langsung dengan koefisiennya. Jika akar-akar persamaan $ax^2+bx+c=0$ adalah $x_1$ dan $x_2$, maka:</p>
<p>$$x_1+x_2=-\frac{b}{a},\qquad x_1x_2=\frac{c}{a}.$$</p>
<p>Hubungan ini berguna ketika soal menanyakan jumlah atau hasil kali akar tanpa meminta kita menyelesaikan persamaan secara lengkap. Tanda negatif pada jumlah akar perlu diperhatikan. Jumlah akar bukan $\frac{b}{a}$, melainkan $-\frac{b}{a}$.</p>

<p>Pada persamaan $x^2-5x+6=0$, koefisiennya $a=1$, $b=-5$, dan $c=6$. Jumlah akar adalah $-(-5)/1=5$, sedangkan hasil kali akar adalah $6/1=6$. Akar yang sudah ditemukan, yaitu $2$ dan $3$, memang memiliki jumlah lima dan hasil kali enam.</p>

<p>Hubungan ini juga dapat digunakan untuk menyusun persamaan baru. Jika jumlah dua akar adalah $7$ dan hasil kalinya $10$, persamaan kuadrat dengan koefisien $a=1$ dapat ditulis sebagai $x^2-7x+10=0$. Bentuk ini berasal dari $(x-x_1)(x-x_2)$, lalu hasil perkaliannya disederhanakan.</p>

<h4>Fungsi dan cara membacanya</h4>
<p>Fungsi adalah aturan yang memasangkan setiap nilai masukan dengan tepat satu nilai keluaran. Masukan biasanya ditulis sebagai $x$, sedangkan keluarannya ditulis sebagai $f(x)$. Notasi $f(x)$ dibaca “f dari x”. Notasi ini bukan berarti $f$ dikalikan $x$; ia menunjukkan nilai keluaran fungsi ketika masukannya adalah $x$.</p>

<p>Misalnya, $f(x)=2x+3$. Aturannya adalah mengalikan masukan dengan dua, lalu menambahkan tiga. Jika masukannya $4$, maka $f(4)=2(4)+3=11$. Jika masukannya $0$, hasilnya $f(0)=3$. Satu aturan yang sama dapat digunakan untuk banyak nilai masukan.</p>

<p>Dalam pembahasan fungsi, ada tiga istilah yang sering muncul. <strong>Domain</strong> adalah kumpulan nilai yang boleh menjadi masukan. <strong>Kodomain</strong> adalah kumpulan nilai keluaran yang ditetapkan sebagai tujuan. <strong>Range</strong> adalah nilai keluaran yang benar-benar dihasilkan dari masukan pada domain tersebut. Ketiganya tidak selalu sama.</p>

<p>Fungsi $f(x)=x^2$ dengan domain bilangan real menghasilkan keluaran yang tidak pernah negatif. Masukan $2$ menghasilkan $4$, begitu juga masukan $-2$. Nilai keluaran yang mungkin adalah nol dan semua bilangan positif. Inilah range fungsi tersebut jika domainnya semua bilangan real.</p>

<p>Syarat utama sebuah hubungan disebut fungsi adalah satu masukan tidak boleh memiliki dua keluaran berbeda. Dua masukan yang berbeda boleh saja menghasilkan keluaran yang sama. Contoh tadi menunjukkan bahwa $2$ dan $-2$ sama-sama menghasilkan $4$. Hal itu tidak membuatnya gagal menjadi fungsi.</p>

<h4>Fungsi linear dan grafik garis</h4>
<p>Fungsi linear memiliki bentuk umum $f(x)=mx+c$ atau $y=mx+c$. Grafiknya berupa garis lurus. Koefisien $m$ menunjukkan kemiringan garis, sedangkan $c$ menunjukkan titik potong garis dengan sumbu $y$. Jika $m$ positif, garis naik dari kiri ke kanan. Jika $m$ negatif, garis turun. Jika $m=0$, keluarannya tetap dan grafiknya mendatar.</p>

<p>Misalnya, $f(x)=2x+1$. Ketika $x=0$, diperoleh $y=1$, sehingga garis memotong sumbu $y$ di titik $(0,1)$. Setiap kali $x$ bertambah satu, nilai $y$ bertambah dua. Karena itu, titik-titik seperti $(1,3)$, $(2,5)$, dan $(3,7)$ berada pada garis yang sama.</p>

<p>Kemiringan garis dapat dihitung dari dua titik. Jika titiknya $(x_1,y_1)$ dan $(x_2,y_2)$, kemiringan adalah perubahan nilai $y$ dibagi perubahan nilai $x$:</p>
<p>$$m=\frac{y_2-y_1}{x_2-x_1},\qquad x_2\neq x_1.$$</p>
<p>Jika diketahui titik $(1,3)$ dan $(3,7)$, kemiringannya adalah $\frac{7-3}{3-1}=\frac{4}{2}=2$. Setelah nilai kemiringan diketahui, masukkan salah satu titik untuk mencari konstanta. Dari $3=2(1)+c$, diperoleh $c=1$. Maka persamaan garisnya adalah $y=2x+1$.</p>

<h4>Fungsi kuadrat dan bentuk grafiknya</h4>
<p>Fungsi kuadrat memiliki bentuk umum $f(x)=ax^2+bx+c$ dengan $a\neq0$. Grafik fungsi kuadrat berbentuk parabola, yaitu kurva yang terbuka ke atas atau ke bawah. Jika $a$ positif, parabola terbuka ke atas. Jika $a$ negatif, parabola terbuka ke bawah.</p>

<p>Contohnya, $f(x)=x^2-4x+3$. Untuk mengetahui titik potong dengan sumbu $x$, cari nilai $x$ yang membuat $f(x)=0$. Bentuk tersebut dapat difaktorkan menjadi $(x-1)(x-3)=0$, sehingga titik potongnya berada pada $x=1$ dan $x=3$. Pada sumbu koordinat, titiknya adalah $(1,0)$ dan $(3,0)$.</p>

<p>Parabola memiliki satu titik puncak. Pada contoh ini, bentuk fungsi dapat diubah menjadi:</p>
<p>$$x^2-4x+3=(x-2)^2-1.$$</p>
<p>Dari bentuk tersebut terlihat bahwa titik puncaknya adalah $(2,-1)$. Karena koefisien $x^2$ positif, titik ini merupakan nilai paling rendah pada grafik. Sumbu simetrinya adalah garis $x=2$, yaitu garis yang membagi parabola menjadi dua bagian yang saling mencerminkan.</p>

<figure style="margin:20px 0 22px">
<svg viewBox="0 0 600 320" role="img" aria-label="Grafik fungsi kuadrat y sama dengan x kuadrat dikurangi empat x ditambah tiga, dengan akar satu dan tiga serta titik puncak dua koma minus satu" style="display:block;width:100%;height:auto">
<g stroke="#E7E3DC" stroke-width="1">
<path d="M80 30V275 M150 30V275 M220 30V275 M290 30V275 M360 30V275 M430 30V275 M500 30V275 M570 30V275"/>
<path d="M80 45H520 M80 90H520 M80 135H520 M80 180H520 M80 225H520 M80 270H520"/>
</g>
<g stroke="#8B8982" stroke-width="1.5">
<path d="M65 180H585 M290 285V22"/>
</g>
<g fill="#6E6D68" font-family="IBM Plex Sans, sans-serif" font-size="11" text-anchor="middle">
<text x="150" y="197">−2</text><text x="220" y="197">−1</text><text x="290" y="197">0</text><text x="360" y="197">1</text><text x="430" y="197">2</text><text x="500" y="197">3</text><text x="570" y="197">4</text>
<text x="50" y="184">0</text><text x="50" y="139">1</text><text x="50" y="94">2</text><text x="50" y="49">3</text><text x="50" y="229">−1</text>
<text x="545" y="184">x</text><text x="300" y="20">y</text>
</g>
<path d="M290 45 Q430 405 570 45" fill="none" stroke="#141413" stroke-width="2.7"/>
<circle cx="360" cy="180" r="5" fill="#141413"/><circle cx="500" cy="180" r="5" fill="#141413"/>
<circle cx="430" cy="225" r="5.5" fill="#141413"/>
<text x="365" y="166" fill="#141413" font-family="IBM Plex Sans, sans-serif" font-size="12">(1, 0)</text>
<text x="465" y="166" fill="#141413" font-family="IBM Plex Sans, sans-serif" font-size="12">(3, 0)</text>
<text x="440" y="244" fill="#141413" font-family="IBM Plex Sans, sans-serif" font-size="12">(2, −1)</text>
</svg>
<figcaption style="color:#6E6D68;font-size:12px;line-height:1.5">Grafik menunjukkan dua akar pada $x=1$ dan $x=3$, serta titik puncak pada $(2,-1)$. Sumbu simetrinya berada di tengah kedua akar.</figcaption>
</figure>

<p>Grafik membantu melihat hubungan antara akar dan bentuk parabola. Akar adalah titik ketika grafik bertemu sumbu $x$. Titik puncak menunjukkan nilai maksimum atau minimum fungsi. Sumbu simetri melewati titik puncak dan membagi grafik menjadi dua bagian yang sama bentuknya.</p>

<h4>Fungsi komposisi</h4>
<p>Komposisi fungsi berarti menggunakan hasil dari satu fungsi sebagai masukan untuk fungsi lain. Jika ada dua fungsi $f$ dan $g$, komposisi $f(g(x))$ dibaca “f dari g dari x”. Kerjakan fungsi yang berada di bagian dalam terlebih dahulu, baru masukkan hasilnya ke fungsi luar.</p>

<p>Misalnya, $f(x)=2x+1$ dan $g(x)=x^2$. Untuk mencari $f(g(3))$, hitung lebih dulu $g(3)=3^2=9$. Setelah itu, masukkan sembilan ke fungsi $f$: $f(9)=2(9)+1=19$. Jadi, $f(g(3))=19$.</p>

<p>Urutannya berpengaruh. Jika yang diminta adalah $g(f(3))$, hitung $f(3)$ terlebih dahulu. Hasilnya $7$, kemudian masukkan ke $g$: $g(7)=49$. Hasil $f(g(3))$ dan $g(f(3))$ tidak harus sama. Itulah sebabnya urutan penulisan komposisi tidak boleh ditukar.</p>

<h4>Fungsi invers</h4>
<p>Fungsi invers adalah aturan yang mengembalikan keluaran menjadi masukan semula. Jika fungsi awal mengubah suatu bilangan melalui langkah tertentu, fungsi invers melakukan langkah yang membalik proses tersebut. Notasinya adalah $f^{-1}(x)$, bukan $\frac{1}{f(x)}$. Pangkat $-1$ pada notasi ini menunjukkan invers fungsi, bukan kebalikan pecahan dari nilai fungsi.</p>

<p>Ambil fungsi $f(x)=2x+3$. Fungsi ini mengalikan masukan dengan dua lalu menambahkan tiga. Untuk membaliknya, kurangi hasil dengan tiga terlebih dahulu, kemudian bagi dua. Maka inversnya adalah $f^{-1}(x)=\frac{x-3}{2}$.</p>

<p>Langkah aljabarnya dapat ditulis dengan mengganti $f(x)$ menjadi $y$: $y=2x+3$. Tukar posisi $x$ dan $y$, sehingga $x=2y+3$. Kurangi kedua ruas dengan tiga, lalu bagi dengan dua. Hasilnya $y=\frac{x-3}{2}$. Itulah bentuk fungsi invers.</p>

<p>Tidak semua fungsi memiliki invers yang juga berupa fungsi pada seluruh domain awalnya. Fungsi kuadrat $f(x)=x^2$ memberi keluaran yang sama untuk masukan $2$ dan $-2$. Jika keluaran $4$ dikembalikan, kita tidak dapat menentukan apakah masukannya semula $2$ atau $-2$. Agar memiliki invers fungsi, domain dapat dibatasi, misalnya hanya pada $x\ge0$. Dengan batas tersebut, setiap keluaran memiliki satu masukan.</p>

<h4>Pola bilangan dan barisan</h4>
<p>Pola bilangan adalah susunan bilangan yang mengikuti aturan tertentu. Barisan adalah daftar bilangan yang urutannya diperhatikan. Setiap bilangan pada barisan disebut suku. Contohnya, $2,5,8,11,14,\ldots$ merupakan barisan dengan pola bertambah tiga setiap langkah.</p>

<p>Untuk memahami pola, jangan hanya melihat dua suku pertama. Periksa hubungan beberapa suku berikutnya. Selisih yang sama menunjukkan kemungkinan barisan aritmetika. Perbandingan atau rasio yang sama menunjukkan kemungkinan barisan geometri. Ada juga pola yang bertambah dengan selisih berubah, seperti $1,4,9,16,\ldots$, yaitu bilangan kuadrat.</p>

<p>Pola kuadrat tersebut dapat ditulis sebagai $U_n=n^2$. Huruf $U_n$ menyatakan suku ke-$n$. Suku pertama diperoleh dengan memasukkan $n=1$, suku kedua dengan $n=2$, dan seterusnya. Notasi ini berguna ketika soal menanyakan suku yang letaknya jauh tanpa harus menuliskan seluruh suku sebelumnya.</p>

<h4>Barisan aritmetika</h4>
<p>Barisan aritmetika adalah barisan yang selisih antara dua suku berurutan selalu sama. Selisih tetap tersebut disebut beda dan biasanya ditulis $d$. Pada barisan $4,7,10,13,\ldots$, bedanya adalah $3$ karena setiap suku bertambah tiga dari suku sebelumnya.</p>

<p>Rumus suku ke-$n$ adalah:</p>
<p>$$U_n=a+(n-1)d.$$</p>
<p>Huruf $a$ menyatakan suku pertama, $d$ adalah beda, dan $n$ menunjukkan posisi suku yang dicari. Mengapa menggunakan $n-1$? Dari suku pertama ke suku kedua hanya ada satu kali penambahan beda. Dari suku pertama ke suku kedelapan ada tujuh kali penambahan. Jadi, jumlah penambahan yang dilakukan selalu satu lebih sedikit daripada nomor suku.</p>

<p>Pada barisan $4,7,10,13,\ldots$, suku pertama $a=4$ dan beda $d=3$. Suku kedelapan adalah:</p>
<p>$$U_8=4+(8-1)(3)=4+21=25.$$</p>
<p>Rumus ini lebih singkat daripada menuliskan delapan suku satu per satu, tetapi tetap berasal dari pola pertambahannya.</p>

<h4>Deret aritmetika</h4>
<p>Deret adalah hasil penjumlahan suku-suku suatu barisan. Barisan $4,7,10,13$ menyatakan urutan bilangan. Deretnya adalah $4+7+10+13$. Perbedaan istilah ini penting karena rumus mencari suku tidak sama dengan rumus mencari jumlah beberapa suku.</p>

<p>Jumlah $n$ suku pertama barisan aritmetika dapat dihitung dengan:</p>
<p>$$S_n=\frac{n}{2}(a+U_n).$$</p>
<p>Rumus ini memasangkan suku pertama dengan suku terakhir, suku kedua dengan suku sebelum terakhir, dan seterusnya. Setiap pasangan memiliki jumlah yang sama. Jumlah seluruh pasangan kemudian dikalikan dengan banyak pasangan.</p>

<p>Untuk barisan $4,7,10,13,16,19,22,25$, jumlah delapan suku pertama adalah:</p>
<p>$$S_8=\frac{8}{2}(4+25)=4(29)=116.$$</p>
<p>Hasil ini sama dengan penjumlahan delapan suku tersebut satu per satu. Rumus hanya mengatur perhitungan agar lebih ringkas.</p>

<h4>Barisan geometri</h4>
<p>Barisan geometri adalah barisan yang perbandingan antara dua suku berurutan selalu sama. Perbandingan tetap ini disebut rasio dan biasanya ditulis $r$. Contohnya, $3,6,12,24,\ldots$ memiliki rasio $2$, karena setiap suku diperoleh dengan mengalikan suku sebelumnya dengan dua.</p>

<p>Rumus suku ke-$n$ barisan geometri adalah:</p>
<p>$$U_n=ar^{n-1}.$$</p>
<p>Huruf $a$ menunjukkan suku pertama, sedangkan $r$ adalah rasio. Pangkat $n-1$ digunakan karena dari suku pertama ke suku kedua hanya perlu satu kali perkalian dengan rasio.</p>

<p>Untuk barisan $3,6,12,24,\ldots$, suku pertama $a=3$ dan rasionya $r=2$. Suku keenam adalah $U_6=3(2^{5})=96$. Kita tidak perlu menghitung dan menulis semua suku jika posisi yang diminta cukup jauh.</p>

<h4>Deret geometri</h4>
<p>Deret geometri adalah penjumlahan suku-suku barisan geometri. Jumlah $n$ suku pertama, untuk $r\neq1$, dapat dihitung dengan:</p>
<p>$$S_n=a\frac{r^n-1}{r-1}.$$</p>
<p>Rumus lain yang bernilai sama adalah $S_n=a\frac{1-r^n}{1-r}$. Pilih bentuk yang paling mudah digunakan sesuai tanda rasionya. Jika $r=1$, setiap suku bernilai sama dengan $a$, sehingga jumlahnya cukup $S_n=na$.</p>

<p>Pada barisan $3,6,12,24,48,96$, suku pertama $a=3$ dan rasio $r=2$. Jumlah enam suku pertama adalah:</p>
<p>$$S_6=3\frac{2^6-1}{2-1}=3(63)=189.$$</p>
<p>Hasilnya sama dengan $3+6+12+24+48+96=189$. Pemeriksaan dengan penjumlahan langsung dapat membantu ketika baru pertama kali menggunakan rumus deret.</p>

<h4>Mengubah soal cerita menjadi bentuk aljabar</h4>
<p>Soal cerita sering memberikan hubungan dalam bentuk kalimat, bukan persamaan. Tugas kita adalah menerjemahkan informasi tersebut menjadi hubungan matematika. Mulailah dengan menentukan apa yang belum diketahui, beri nama pada nilai tersebut, lalu tulis hubungan antarbesaran berdasarkan cerita.</p>

<p>Contohnya, harga dua pensil dan satu buku adalah Rp11.000. Harga satu pensil dan satu buku lainnya adalah Rp8.000, dengan jenis buku yang sama. Misalkan harga pensil adalah $p$ dan harga buku adalah $b$. Informasi pertama menjadi $2p+b=11.000$. Informasi kedua menjadi $p+b=8.000$. Kurangkan persamaan kedua dari yang pertama, sehingga diperoleh $p=3.000$. Masukkan kembali ke persamaan kedua: $3.000+b=8.000$, jadi $b=5.000$.</p>

<p>Dalam soal seperti ini, penamaan variabel harus jelas. Jika $p$ dipakai untuk harga pensil, jangan tiba-tiba mengartikannya sebagai jumlah pensil di tengah penyelesaian. Periksa juga satuannya. Jika variabel menyatakan harga dalam rupiah, hasil akhirnya pun harus berupa harga dalam rupiah.</p>

<p>Beberapa kata dalam soal memberi petunjuk hubungan, tetapi tidak selalu berarti operasi tertentu. Kata “selisih” biasanya mengarah pada pengurangan, “jumlah” dapat merujuk pada penjumlahan, dan “dua kali” menunjukkan perkalian dengan dua. Meski demikian, susunan kalimat tetap perlu dibaca utuh. “Lima kurang dari suatu bilangan” berarti $x-5$, sedangkan “suatu bilangan kurang dari lima” berarti $5-x$.</p>

<h4>Kesalahan yang sering terjadi dalam aljabar</h4>
<p>Banyak kesalahan aljabar bukan berasal dari perhitungan panjang, melainkan dari perubahan bentuk yang kurang teliti. Beberapa hal berikut perlu diperiksa saat mengerjakan soal.</p>
<ul>
<li><strong>Menggabungkan suku yang tidak sejenis.</strong> Bentuk $3x+2y$ tidak dapat diubah menjadi $5xy$ atau $5x$. Variabelnya berbeda, sehingga kedua suku tetap ditulis terpisah.</li>
<li><strong>Melupakan satu suku ketika membuka kurung.</strong> Pada $-2(x-3)$, angka $-2$ harus mengalikan $x$ dan $-3$. Hasilnya $-2x+6$.</li>
<li><strong>Menganggap $(a+b)^2=a^2+b^2$.</strong> Ada dua perkalian silang. Bentuk yang benar adalah $a^2+2ab+b^2$.</li>
<li><strong>Mencoret suku pada pecahan penjumlahan.</strong> Faktor hanya dapat dicoret jika bentuknya berupa faktor perkalian. Pada $\frac{x+2}{x}$, suku $x$ tidak boleh dicoret dengan penyebut.</li>
<li><strong>Mengubah tanda pertidaksamaan secara sembarangan.</strong> Arah tanda hanya dibalik ketika kedua ruas dikalikan atau dibagi dengan bilangan negatif.</li>
<li><strong>Menerima nilai yang hanya memenuhi satu persamaan.</strong> Pada sistem persamaan, pasangan penyelesaian harus memenuhi seluruh persamaan yang diberikan.</li>
<li><strong>Lupa memeriksa nilai yang membuat penyebut nol.</strong> Jika ada variabel di penyebut, nilai yang membuat penyebut sama dengan nol harus dikeluarkan dari domain atau penyelesaian.</li>
<li><strong>Menyamakan barisan dan deret.</strong> Barisan adalah urutan suku, sedangkan deret adalah penjumlahan suku-suku tersebut. Karena yang dicari berbeda, rumusnya juga berbeda.</li>
</ul>

<h4>Langkah berpikir saat mengerjakan soal aljabar</h4>
<p>Aljabar menjadi lebih mudah ketika setiap langkah memiliki tujuan. Sebelum menghitung, baca apa yang sebenarnya diminta. Apakah soal meminta bentuk yang lebih sederhana, nilai variabel, akar persamaan, pasangan penyelesaian, nilai fungsi, atau jumlah beberapa suku? Jenis pertanyaan menentukan cara yang paling tepat.</p>

<ol>
<li><strong>Tentukan apa yang belum diketahui.</strong> Gunakan variabel yang jelas. Jika ada dua atau tiga besaran yang belum diketahui, beri nama yang berbeda dan tulis arti masing-masing.</li>
<li><strong>Catat hubungan yang diberikan.</strong> Ubah kalimat, tabel, atau informasi angka menjadi bentuk aljabar, persamaan, pertidaksamaan, atau fungsi. Jangan langsung melakukan operasi sebelum hubungan itu jelas.</li>
<li><strong>Pilih cara yang paling sederhana.</strong> Suku sejenis dapat digabungkan, faktor yang sama dapat dikeluarkan, dan sistem persamaan dapat diselesaikan dengan eliminasi atau substitusi. Pilih langkah yang mengurangi pekerjaan, bukan menambahnya.</li>
<li><strong>Jaga kesetaraan setiap langkah.</strong> Pada persamaan, lakukan operasi yang sama pada kedua ruas. Pada pertidaksamaan, perhatikan perubahan arah ketika mengalikan atau membagi dengan bilangan negatif.</li>
<li><strong>Periksa hasil dalam bentuk awal.</strong> Masukkan kembali nilai yang ditemukan ke persamaan atau aturan semula. Untuk soal cerita, periksa satuan dan apakah hasilnya masuk akal menurut keadaan yang dijelaskan.</li>
</ol>

<p>Misalnya, jika hasil perhitungan menyatakan jumlah barang adalah $-3$ buah, ada alasan untuk memeriksa kembali model atau perhitungannya. Jumlah barang tidak mungkin negatif dalam konteks tersebut. Sebaliknya, jika variabel menyatakan perubahan saldo, nilai negatif dapat saja masuk akal. Arti hasil selalu bergantung pada apa yang diwakili variabel.</p>

<p><strong>Inti materi:</strong> aljabar memberi cara untuk menuliskan hubungan dengan lebih ringkas. Bentuk aljabar digunakan untuk mewakili nilai, persamaan untuk mencari nilai yang belum diketahui, pertidaksamaan untuk menyatakan batas, dan fungsi untuk menggambarkan hubungan masukan serta keluaran. Persamaan kuadrat, grafik, dan barisan kemudian memperluas cara kita membaca hubungan tersebut. Memahami arti setiap bentuk akan membuat rumus lebih mudah dipilih dan langkah penyelesaian lebih mudah diperiksa.</p>`
,
    'pk.geometri-dan-pengukuran': String.raw`<p>Geometri mempelajari bentuk, ukuran, posisi, dan hubungan antara benda-benda di ruang. Kita memakainya ketika menghitung luas lantai, menentukan panjang pagar, membaca denah, memperkirakan isi sebuah wadah, atau mencari jarak dua tempat pada peta. Pengukuran membuat pembahasan bentuk menjadi lebih dekat dengan keadaan nyata: panjang dinyatakan dengan satuan panjang, luas dengan satuan persegi, dan isi ruang dengan satuan kubik.</p>

<p>Kesulitan dalam soal geometri biasanya bukan karena rumusnya terlalu banyak. Masalah sering muncul ketika kita belum mengenali apa yang sedang diukur. Garis di sekeliling taman adalah keliling, sedangkan bagian permukaan tanah yang ditutupi rumput adalah luas. Banyak air yang dapat ditampung bak berkaitan dengan volume. Ketiganya memakai ukuran yang berbeda, meskipun berasal dari benda yang sama.</p>

<p>Karena itu, pelajari bentuk dan maknanya lebih dulu. Setelah tahu bagian mana yang diketahui dan apa yang ditanyakan, rumus akan lebih mudah dipilih. Perhitungan juga dapat diperiksa melalui gambar, satuan, dan perkiraan hasilnya.</p>

<h4>Cakupan materi Geometri dan Pengukuran</h4>
<p>Materi ini disusun mengikuti kelompok bahasan Pengetahuan Kuantitatif. Ada bagian yang membahas bentuk dua dimensi, ada yang membahas benda tiga dimensi, dan ada pula yang menghubungkan ukuran dengan posisi atau skala.</p>
<ol>
<li><strong>Bangun datar.</strong> Segitiga, segiempat, poligon, lingkaran, keliling, luas, serta bangun gabungan.</li>
<li><strong>Bangun ruang.</strong> Kubus, balok, prisma, limas, tabung, kerucut, dan bola, termasuk volume serta luas permukaannya.</li>
<li><strong>Geometri koordinat.</strong> Titik pada bidang Kartesius, jarak antartitik, dan perubahan posisi melalui transformasi.</li>
<li><strong>Kesebangunan dan kekongruenan.</strong> Hubungan ukuran sisi, sudut, dan bentuk dua bangun.</li>
<li><strong>Pengukuran.</strong> Satuan panjang, luas, volume, dan kapasitas serta cara mengubah satuannya.</li>
<li><strong>Trigonometri dasar.</strong> Perbandingan sisi pada segitiga siku-siku sebagai materi pengayaan.</li>
</ol>
<p>Kelompok-kelompok ini saling berhubungan. Jarak pada bidang koordinat, misalnya, dapat dihitung memakai Teorema Pythagoras. Kesebangunan membantu menentukan tinggi benda yang sulit diukur langsung. Sementara itu, luas dan volume dipakai ketika ukuran bangun diterapkan pada benda nyata.</p>

<h4>Titik, garis, ruas garis, dan sudut</h4>
<p>Titik menunjukkan letak. Titik tidak memiliki panjang maupun lebar; ia hanya menandai suatu posisi. Garis berbeda dari ruas garis. Garis memanjang tanpa batas ke dua arah, sedangkan ruas garis memiliki dua ujung sehingga panjangnya dapat diukur. Ada pula sinar garis, yaitu bagian garis yang memiliki satu titik pangkal dan terus memanjang ke satu arah.</p>
<p>Hubungan antara dua garis dapat membantu kita membaca gambar. Dua garis sejajar tidak berpotongan meskipun diperpanjang. Dua garis tegak lurus berpotongan dan membentuk sudut siku-siku, yaitu sudut sebesar $90^\circ$. Garis yang berpotongan belum tentu tegak lurus; besar sudutnya bisa berbeda.</p>
<p>Sudut terbentuk ketika dua sinar garis bertemu pada satu titik pangkal. Titik tersebut disebut titik sudut, sedangkan kedua sinar menjadi kaki sudut. Besar sudut mengukur seberapa jauh satu kaki berputar dari kaki yang lain. Satuan yang paling sering dipakai adalah derajat ($^\circ$).</p>
<figure class="mt-angle-figure">
  <div class="mt-angle-grid">
    <div class="mt-angle-item">
      <svg viewBox="0 0 220 145" role="img" aria-label="Sudut lancip, kurang dari 90 derajat">
        <path class="mt-angle-rays" d="M110 112H198 M110 112L155 34"/>
        <path class="mt-angle-mark" d="M134 112A24 24 0 0 0 122 91"/>
        <circle class="mt-angle-vertex" cx="110" cy="112" r="3.5"/>
      </svg>
      <div class="mt-angle-copy"><strong>Lancip</strong><span>Kurang dari 90°</span></div>
    </div>
    <div class="mt-angle-item">
      <svg viewBox="0 0 220 145" role="img" aria-label="Sudut siku-siku, tepat 90 derajat">
        <path class="mt-angle-rays" d="M110 112H198 M110 112V25"/>
        <path class="mt-angle-mark" d="M134 112V88H110"/>
        <circle class="mt-angle-vertex" cx="110" cy="112" r="3.5"/>
      </svg>
      <div class="mt-angle-copy"><strong>Siku-siku</strong><span>Tepat 90°</span></div>
    </div>
    <div class="mt-angle-item">
      <svg viewBox="0 0 220 145" role="img" aria-label="Sudut tumpul, lebih dari 90 derajat dan kurang dari 180 derajat">
        <path class="mt-angle-rays" d="M110 112H198 M110 112L32 67"/>
        <path class="mt-angle-mark" d="M134 112A24 24 0 0 0 89 100"/>
        <circle class="mt-angle-vertex" cx="110" cy="112" r="3.5"/>
      </svg>
      <div class="mt-angle-copy"><strong>Tumpul</strong><span>Lebih dari 90° dan kurang dari 180°</span></div>
    </div>
    <div class="mt-angle-item">
      <svg viewBox="0 0 220 145" role="img" aria-label="Sudut lurus, tepat 180 derajat">
        <path class="mt-angle-rays" d="M22 112H198"/>
        <path class="mt-angle-mark" d="M134 112A24 24 0 0 0 86 112"/>
        <circle class="mt-angle-vertex" cx="110" cy="112" r="3.5"/>
      </svg>
      <div class="mt-angle-copy"><strong>Lurus</strong><span>Tepat 180°</span></div>
    </div>
  </div>
  <figcaption class="mt-angle-caption">Jenis sudut dibedakan berdasarkan besar putarannya. Gambar menunjukkan bentuk umum; ukuran sudut tidak ditentukan dengan mengukur tampilan di layar.</figcaption>
</figure>
<p>Sudut kurang dari $90^\circ$ disebut sudut lancip. Sudut tepat $90^\circ$ disebut sudut siku-siku. Sudut yang lebih dari $90^\circ$ tetapi kurang dari $180^\circ$ disebut sudut tumpul. Sudut sebesar $180^\circ$ disebut sudut lurus, sedangkan satu putaran penuh besarnya $360^\circ$.</p>
<p>Dua sudut yang jumlahnya $90^\circ$ disebut saling berpenyiku. Jika jumlahnya $180^\circ$, keduanya saling berpelurus. Sudut bertolak belakang, yaitu sudut yang saling berhadapan ketika dua garis berpotongan, selalu sama besar. Pada dua garis sejajar yang dipotong garis lain, sudut sehadap dan sudut dalam berseberangan juga sama besar. Hubungan ini sering dipakai untuk mencari sudut yang belum diketahui tanpa mengukur gambar.</p>
<p>Misalnya, dua sudut berpelurus masing-masing besarnya $(3x+10)^\circ$ dan $(2x+20)^\circ$. Karena jumlahnya $180^\circ$, diperoleh $3x+10+2x+20=180$. Jadi $5x=150$ dan $x=30$. Sudut pertama adalah $100^\circ$, sedangkan sudut kedua $80^\circ$. Jumlah keduanya tepat $180^\circ$.</p>

<h4>Besaran dan satuan pengukuran</h4>
<p>Pengukuran membandingkan suatu besaran dengan satuan yang disepakati. Panjang meja dapat dinyatakan dalam sentimeter atau meter. Luas lantai dinyatakan dalam meter persegi. Kapasitas botol dapat dinyatakan dalam liter atau mililiter. Angka saja belum cukup; satuannya memberi tahu ukuran apa yang sedang dibicarakan.</p>
<p>Satuan panjang dalam sistem metrik tersusun bertingkat. Setiap turun satu tingkat menuju satuan yang lebih kecil, nilainya dikalikan sepuluh. Setiap naik satu tingkat menuju satuan yang lebih besar, nilainya dibagi sepuluh.</p>
<table>
<thead><tr><th>Satuan</th><th>Hubungan dengan meter</th><th>Contoh</th></tr></thead>
<tbody>
<tr><td>1 kilometer (km)</td><td>1.000 meter</td><td>2 km = 2.000 m</td></tr>
<tr><td>1 hektometer (hm)</td><td>100 meter</td><td>3 hm = 300 m</td></tr>
<tr><td>1 dekameter (dam)</td><td>10 meter</td><td>4 dam = 40 m</td></tr>
<tr><td>1 meter (m)</td><td>1 meter</td><td>1 m = 100 cm</td></tr>
<tr><td>1 desimeter (dm)</td><td>0,1 meter</td><td>1 dm = 10 cm</td></tr>
<tr><td>1 sentimeter (cm)</td><td>0,01 meter</td><td>1 cm = 10 mm</td></tr>
<tr><td>1 milimeter (mm)</td><td>0,001 meter</td><td>1.000 mm = 1 m</td></tr>
</tbody>
</table>
<p>Perhatikan perbedaan antara satuan panjang, luas, dan volume. Panjang hanya mengukur satu arah. Luas mengukur permukaan, sehingga satuannya berbentuk persegi, seperti $\text{cm}^2$ atau $\text{m}^2$. Volume mengukur ruang yang ditempati benda, sehingga satuannya berbentuk kubik, seperti $\text{cm}^3$ atau $\text{m}^3$.</p>
<p>Perbedaan pangkat satuan itu membuat faktor konversinya juga berbeda. Satu meter sama dengan $100$ sentimeter. Namun, satu meter persegi sama dengan $10.000$ sentimeter persegi, bukan $100$. Sebab, $1\text{ m}^2$ berarti persegi berukuran $1\text{ m}\times1\text{ m}$, sedangkan setiap sisinya setara dengan $100$ cm. Jadi luasnya menjadi $100\times100=10.000\text{ cm}^2$.</p>
<p>Untuk volume, faktor konversi bertingkat tiga. Karena $1\text{ m}=100\text{ cm}$, maka $1\text{ m}^3=100\times100\times100=1.000.000\text{ cm}^3$. Mengubah satuan kubik tanpa memperhatikan tiga dimensi adalah salah satu sumber kesalahan yang cukup umum.</p>

<h4>Keliling dan luas bangun datar</h4>
<p>Bangun datar adalah bentuk dua dimensi. Bangun ini memiliki panjang dan lebar, tetapi tidak memiliki ketebalan. Dua ukuran yang sering diminta adalah keliling dan luas. Keliling mengukur panjang seluruh batas bangun. Luas mengukur besar daerah yang berada di dalam batas tersebut.</p>
<p>Jika sebuah taman berbentuk persegi panjang memiliki panjang $8$ meter dan lebar $5$ meter, panjang pagar yang mengelilinginya adalah $2(8+5)=26$ meter. Rumput yang menutupi permukaan taman memiliki luas $8\times5=40$ meter persegi. Angka $26$ dan $40$ menjawab dua pertanyaan yang berbeda, sehingga satuannya pun berbeda.</p>
<table>
<thead><tr><th>Bangun datar</th><th>Keliling</th><th>Luas</th></tr></thead>
<tbody>
<tr><td>Persegi, sisi $s$</td><td>$4s$</td><td>$s^2$</td></tr>
<tr><td>Persegi panjang, panjang $p$, lebar $l$</td><td>$2(p+l)$</td><td>$p\times l$</td></tr>
<tr><td>Jajar genjang, sisi $a,b$</td><td>$2(a+b)$</td><td>alas $\times$ tinggi</td></tr>
<tr><td>Segitiga, sisi $a,b,c$</td><td>$a+b+c$</td><td>$\frac12\times$ alas $\times$ tinggi</td></tr>
<tr><td>Trapesium, sisi sejajar $a,b$</td><td>Jumlah seluruh sisi</td><td>$\frac12(a+b)\times$ tinggi</td></tr>
<tr><td>Belah ketupat, sisi $s$</td><td>$4s$</td><td>$\frac12d_1d_2$</td></tr>
<tr><td>Layang-layang</td><td>Jumlah seluruh sisi</td><td>$\frac12d_1d_2$</td></tr>
<tr><td>Lingkaran, jari-jari $r$</td><td>$2\pi r$</td><td>$\pi r^2$</td></tr>
</tbody>
</table>
<p>Rumus luas jajar genjang memakai alas dan tinggi yang tegak lurus terhadap alas. Sisi miringnya bukan tinggi. Jika alasnya $10$ cm dan tinggi tegaknya $6$ cm, luasnya $60\text{ cm}^2$. Panjang sisi miring tidak perlu dimasukkan ke rumus luas, meskipun tetap dipakai ketika menghitung keliling.</p>
<p>Rumus trapesium memakai jumlah dua sisi yang sejajar, kemudian dikalikan setengah tinggi. Tinggi diukur tegak lurus terhadap kedua sisi sejajar tersebut. Sisi miring bukan pengganti tinggi. Hal ini penting karena trapesium yang tampak miring tetap mempunyai jarak tegak lurus antara dua sisi sejajarnya.</p>

<h4>Segitiga dan sifat-sifatnya</h4>
<p>Segitiga memiliki tiga sisi, tiga titik sudut, dan tiga sudut. Jumlah ketiga sudut dalam segitiga selalu $180^\circ$. Jika dua sudut sudah diketahui, sudut ketiga dapat dicari dengan mengurangkan jumlah keduanya dari $180^\circ$.</p>
<p>Segitiga dapat dikelompokkan berdasarkan panjang sisi atau besar sudutnya. Berdasarkan sisi, ada segitiga sama sisi, sama kaki, dan sembarang. Segitiga sama sisi memiliki tiga sisi sama panjang, sehingga ketiga sudutnya juga sama besar, masing-masing $60^\circ$. Segitiga sama kaki memiliki dua sisi sama panjang dan dua sudut alas yang sama besar. Segitiga sembarang memiliki panjang sisi yang tidak sama satu sama lain.</p>
<p>Berdasarkan sudutnya, segitiga dibagi menjadi segitiga lancip, siku-siku, dan tumpul. Segitiga lancip mempunyai tiga sudut kurang dari $90^\circ$. Segitiga siku-siku memiliki satu sudut $90^\circ$. Segitiga tumpul memiliki satu sudut lebih dari $90^\circ$.</p>
<figure class="mt-triangle-figure mt-triangle-angle-figure" aria-label="Tiga jenis segitiga berdasarkan besar sudut">
<div class="mt-triangle-grid">
  <div class="mt-triangle-item">
    <svg viewBox="0 0 220 160" role="img" aria-label="Segitiga lancip dengan ketiga sudut kurang dari 90 derajat">
      <path class="mt-triangle-shape" d="M38 126L182 126L108 28Z"/>
      <path class="mt-triangle-angle-mark" d="M51 126A13 13 0 0 0 45 115 M169 126A13 13 0 0 1 174 115 M99 40A15 15 0 0 1 117 40"/>
      <circle class="mt-triangle-vertex" cx="38" cy="126" r="3"/><circle class="mt-triangle-vertex" cx="182" cy="126" r="3"/><circle class="mt-triangle-vertex" cx="108" cy="28" r="3"/>
    </svg>
    <div class="mt-triangle-copy"><strong>Segitiga lancip</strong><span>Ketiga sudutnya kurang dari 90°</span></div>
  </div>
  <div class="mt-triangle-item">
    <svg viewBox="0 0 220 160" role="img" aria-label="Segitiga siku-siku dengan satu sudut tepat 90 derajat">
      <path class="mt-triangle-shape" d="M42 126L42 34L178 126Z"/>
      <path class="mt-triangle-angle-mark" d="M42 108H60V126"/>
      <circle class="mt-triangle-vertex" cx="42" cy="126" r="3"/><circle class="mt-triangle-vertex" cx="42" cy="34" r="3"/><circle class="mt-triangle-vertex" cx="178" cy="126" r="3"/>
    </svg>
    <div class="mt-triangle-copy"><strong>Segitiga siku-siku</strong><span>Satu sudutnya tepat 90°</span></div>
  </div>
  <div class="mt-triangle-item">
    <svg viewBox="0 0 220 160" role="img" aria-label="Segitiga tumpul dengan satu sudut lebih dari 90 derajat">
      <path class="mt-triangle-shape" d="M22 126L192 126L58 76Z"/>
      <path class="mt-triangle-angle-mark" d="M49.8 87.4A14 14 0 0 0 71.1 80.9"/>
      <circle class="mt-triangle-vertex" cx="22" cy="126" r="3"/><circle class="mt-triangle-vertex" cx="192" cy="126" r="3"/><circle class="mt-triangle-vertex" cx="58" cy="76" r="3"/>
    </svg>
    <div class="mt-triangle-copy"><strong>Segitiga tumpul</strong><span>Satu sudutnya lebih dari 90°</span></div>
  </div>
</div>
<figcaption class="mt-triangle-caption">Penanda hijau menunjukkan sudut yang menjadi ciri setiap jenis segitiga.</figcaption>
</figure>
<figure class="mt-triangle-figure mt-triangle-side-figure" aria-label="Tiga jenis segitiga berdasarkan panjang sisi">
<div class="mt-triangle-grid">
  <div class="mt-triangle-item">
    <svg viewBox="0 0 220 160" role="img" aria-label="Segitiga sama sisi dengan tiga sisi sama panjang">
      <path class="mt-triangle-shape" d="M110 22L36 150L184 150Z"/>
      <path class="mt-triangle-equal-mark" d="M68 83L78 89 M142 89L152 83 M110 143L110 157"/>
      <circle class="mt-triangle-vertex" cx="110" cy="22" r="3"/><circle class="mt-triangle-vertex" cx="36" cy="150" r="3"/><circle class="mt-triangle-vertex" cx="184" cy="150" r="3"/>
    </svg>
    <div class="mt-triangle-copy"><strong>Sama sisi</strong><span>Ketiga sisinya sama panjang</span></div>
  </div>
  <div class="mt-triangle-item">
    <svg viewBox="0 0 220 160" role="img" aria-label="Segitiga sama kaki dengan dua sisi sama panjang">
      <path class="mt-triangle-shape" d="M110 22L54 150L166 150Z"/>
      <path class="mt-triangle-equal-mark" d="M76.5 83.6L87.5 88.4 M132.5 88.4L143.5 83.6"/>
      <circle class="mt-triangle-vertex" cx="110" cy="22" r="3"/><circle class="mt-triangle-vertex" cx="54" cy="150" r="3"/><circle class="mt-triangle-vertex" cx="166" cy="150" r="3"/>
    </svg>
    <div class="mt-triangle-copy"><strong>Sama kaki</strong><span>Dua sisinya sama panjang</span></div>
  </div>
  <div class="mt-triangle-item">
    <svg viewBox="0 0 220 160" role="img" aria-label="Segitiga sembarang dengan ketiga sisi berbeda panjang">
      <path class="mt-triangle-shape" d="M30 150L190 150L76 28Z"/>
      <path class="mt-triangle-equal-mark" d="M110 143L110 157 M43 100L54 104 M50 82L61 86 M112 75L120 67 M129 93L137 85 M146 111L154 103"/>
      <circle class="mt-triangle-vertex" cx="30" cy="150" r="3"/><circle class="mt-triangle-vertex" cx="190" cy="150" r="3"/><circle class="mt-triangle-vertex" cx="76" cy="28" r="3"/>
    </svg>
    <div class="mt-triangle-copy"><strong>Sembarang</strong><span>Ketiga sisinya berbeda panjang</span></div>
  </div>
</div>
<figcaption class="mt-triangle-caption">Tanda garis kecil pada sisi menunjukkan sisi-sisi yang sama panjang. Bentuk gambar dapat berubah, tetapi tanda kesamaan panjang tetap menjadi acuannya.</figcaption>
</figure>
<p>Luas segitiga diperoleh dari setengah hasil kali alas dan tinggi. Mengapa ada faktor setengah? Dua segitiga yang sama dapat disusun menjadi sebuah jajar genjang dengan alas dan tinggi yang sama. Luas setiap segitiga berarti setengah luas jajar genjang tersebut.</p>
<p>Contohnya, segitiga memiliki alas $12$ cm dan tinggi $7$ cm. Luasnya adalah $\frac12\times12\times7=42\text{ cm}^2$. Tinggi $7$ cm harus merupakan jarak tegak lurus dari titik puncak ke garis alas, bukan sembarang sisi miring.</p>
<p>Panjang sisi segitiga juga memiliki batas. Jumlah panjang dua sisi mana pun harus lebih besar daripada panjang sisi ketiga. Jika sebuah segitiga memiliki dua sisi $4$ cm dan $7$ cm, sisi ketiganya harus lebih dari $3$ cm dan kurang dari $11$ cm. Sisi sepanjang $12$ cm tidak mungkin membentuk segitiga dengan dua sisi tersebut.</p>

<h4>Teorema Pythagoras</h4>
<p>Teorema Pythagoras berlaku pada segitiga siku-siku. Jika $a$ dan $b$ adalah dua sisi yang membentuk sudut siku-siku, sedangkan $c$ adalah sisi di hadapan sudut siku-siku, maka berlaku:</p>
<p>$$a^2+b^2=c^2.$$</p>
<p>Sisi $c$ disebut hipotenusa atau sisi miring. Sisi ini selalu menjadi sisi terpanjang pada segitiga siku-siku. Jangan menentukan hipotenusa hanya berdasarkan posisi gambar. Cari sudut $90^\circ$ terlebih dahulu, lalu perhatikan sisi yang berada tepat di hadapannya.</p>
<figure style="margin:20px 0 22px">
<svg viewBox="0 0 620 280" role="img" aria-label="Segitiga siku-siku 3, 4, 5 dengan persegi pada ketiga sisinya" style="display:block;width:100%;height:auto">
<g stroke-width="1.6" stroke-linejoin="round">
<path d="M140 160L80 160L80 100L140 100Z" fill="#EAE7E1" stroke="#A8A298"/>
<path d="M140 160L140 240L220 240L220 160Z" fill="#D8D3CA" stroke="#A8A298"/>
<path d="M140 100L220 160L280 80L200 20Z" fill="#F2F0EC" stroke="#A8A298"/>
</g>
<path d="M140 100L140 160L220 160Z" fill="#FFFFFF" stroke="#141413" stroke-width="2.2" stroke-linejoin="round"/>
<path d="M140 144H156V160" fill="none" stroke="#141413" stroke-width="1.5"/>
<g fill="#141413" font-family="IBM Plex Sans, sans-serif" font-size="13">
<text x="126" y="132" text-anchor="end">3</text>
<text x="181" y="178" text-anchor="middle">4</text>
<text x="187" y="119">5</text>
<text x="355" y="72" font-size="16">3² + 4² = 5²</text>
<text x="355" y="104">9 + 16 = 25</text>
<text x="355" y="145">Luas persegi pada kedua</text>
<text x="355" y="166">sisi siku-siku berjumlah</text>
<text x="355" y="187">sama dengan luas persegi</text>
<text x="355" y="208">pada sisi miring.</text>
</g>
</svg>
<figcaption style="color:#6E6D68;font-size:12px;line-height:1.5">Pada segitiga 3–4–5, kuadrat kedua sisi yang lebih pendek berjumlah sama dengan kuadrat sisi miring.</figcaption>
</figure>
<p>Misalnya, dua sisi siku-siku sebuah segitiga panjangnya $6$ cm dan $8$ cm. Sisi miringnya memenuhi $c^2=6^2+8^2=36+64=100$. Karena panjang sisi tidak negatif, $c=10$ cm.</p>
<p>Jika yang diketahui adalah hipotenusa dan satu sisi siku-siku, gunakan pengurangan. Contohnya, hipotenusa $13$ cm dan salah satu sisi $5$ cm. Sisi lainnya memenuhi $b^2=13^2-5^2=169-25=144$, sehingga $b=12$ cm.</p>
<p>Beberapa kelompok bilangan sering muncul sebagai sisi segitiga siku-siku, misalnya $3,4,5$; $5,12,13$; dan $8,15,17$. Kelompok seperti ini disebut tripel Pythagoras. Mengenalinya dapat mempercepat hitungan, tetapi rumusnya tetap menjadi dasar pemeriksaan.</p>
<p>Teorema ini juga membantu menghitung jarak diagonal. Jika seseorang berjalan $9$ meter ke timur lalu $12$ meter ke utara, jarak lurus dari titik awal ke titik akhir adalah $\sqrt{9^2+12^2}=15$ meter. Jarak berjalan sebenarnya adalah $21$ meter, sedangkan jarak lurusnya $15$ meter. Pertanyaannya menentukan ukuran mana yang harus dicari.</p>

<h4>Segiempat dan hubungan sisi-sisinya</h4>
<p>Segiempat adalah poligon yang memiliki empat sisi. Jumlah sudut dalamnya selalu $360^\circ$. Bentuk segiempat dapat memiliki sifat yang berbeda, sehingga jangan memakai rumus satu jenis untuk jenis lain hanya karena keduanya mempunyai empat sisi.</p>
<p><strong>Persegi</strong> memiliki empat sisi sama panjang dan empat sudut siku-siku. <strong>Persegi panjang</strong> memiliki dua pasang sisi berhadapan yang sama panjang dan empat sudut siku-siku. <strong>Jajar genjang</strong> memiliki dua pasang sisi berhadapan yang sejajar dan sama panjang. Sudut-sudut yang berhadapan sama besar, sedangkan dua sudut berdekatan jumlahnya $180^\circ$.</p>
<p><strong>Belah ketupat</strong> memiliki empat sisi sama panjang. Sisi-sisi yang berhadapan sejajar dan sudut yang berhadapan sama besar. Kedua diagonalnya saling tegak lurus dan saling membagi dua, tetapi panjang kedua diagonal tidak harus sama. <strong>Layang-layang</strong> memiliki dua pasang sisi berdekatan yang masing-masing sama panjang. Diagonalnya juga saling tegak lurus, tetapi hanya satu diagonal yang membagi diagonal lainnya menjadi dua bagian sama panjang.</p>
<p><strong>Trapesium</strong> memiliki sepasang sisi sejajar. Pada trapesium sama kaki, kedua sisi miring sama panjang dan sudut-sudut pada masing-masing sisi sejajar sama besar. Trapesium siku-siku mempunyai dua sudut siku-siku. Mengenali jenisnya membantu membaca sifat sudut dan panjang sisi.</p>
<p>Contoh: sebuah belah ketupat mempunyai diagonal $10$ cm dan $24$ cm. Luasnya adalah $\frac12\times10\times24=120\text{ cm}^2$. Setengah dari diagonalnya membentuk segitiga siku-siku dengan panjang kaki $5$ cm dan $12$ cm. Sisi belah ketupat menjadi hipotenusa, sehingga panjangnya $\sqrt{5^2+12^2}=13$ cm. Kelilingnya $4\times13=52$ cm.</p>
<p>Contoh ini menunjukkan bahwa satu gambar dapat memuat beberapa hubungan. Diagonal dipakai untuk menghitung luas, sedangkan Pythagoras dipakai untuk mencari sisi. Setelah sisi diketahui, keliling dapat dihitung.</p>

<h4>Poligon atau segi banyak</h4>
<p>Poligon adalah bangun datar tertutup yang dibentuk oleh ruas-ruas garis. Segitiga merupakan poligon dengan tiga sisi, segiempat memiliki empat sisi, segilima lima sisi, dan seterusnya. Lingkaran bukan poligon karena batasnya bukan rangkaian ruas garis lurus.</p>
<p>Poligon beraturan memiliki semua sisi sama panjang dan semua sudut dalam sama besar. Contohnya adalah segilima beraturan dan segienam beraturan. Pada poligon tidak beraturan, panjang sisi atau besar sudutnya dapat berbeda.</p>
<p>Jumlah sudut dalam poligon dengan $n$ sisi dapat dihitung dengan:</p>
<p>$$S=(n-2)\times180^\circ.$$</p>
<p>Rumus tersebut berasal dari pembagian poligon menjadi beberapa segitiga. Dari satu titik sudut, kita dapat menarik diagonal ke titik-titik sudut yang tidak bersebelahan. Poligon dengan $n$ sisi terbagi menjadi $n-2$ segitiga. Karena jumlah sudut setiap segitiga $180^\circ$, jumlah sudut dalam poligon menjadi $(n-2)\times180^\circ$.</p>
<p>Untuk segilima, jumlah sudut dalamnya $(5-2)\times180^\circ=540^\circ$. Jika segilima itu beraturan, setiap sudut dalamnya $540^\circ\div5=108^\circ$. Untuk segienam beraturan, setiap sudut dalamnya $720^\circ\div6=120^\circ$.</p>
<p>Jumlah satu sudut luar pada setiap titik sudut, jika diambil dengan arah yang sama, selalu $360^\circ$. Karena itu, setiap sudut luar poligon beraturan dengan $n$ sisi besarnya $360^\circ\div n$. Segienam beraturan, misalnya, memiliki sudut luar $60^\circ$.</p>
<p>Jumlah diagonal poligon dengan $n$ sisi adalah $\frac{n(n-3)}{2}$. Dari satu titik sudut, ada $n-3$ diagonal yang dapat dibuat karena titik itu tidak dapat dihubungkan ke dirinya sendiri atau dua titik tetangganya. Setelah dihitung dari seluruh titik, setiap diagonal terhitung dua kali. Itulah sebabnya hasilnya dibagi dua.</p>

<h4>Lingkaran, jari-jari, dan diameter</h4>
<p>Lingkaran adalah kumpulan titik pada bidang yang memiliki jarak sama dari satu titik pusat. Jarak dari pusat ke tepi disebut jari-jari, ditulis $r$. Garis lurus yang melewati pusat dan menghubungkan dua titik pada lingkaran disebut diameter, ditulis $d$. Hubungan keduanya adalah $d=2r$.</p>
<p>Keliling lingkaran merupakan panjang garis lengkung yang membatasi daerah lingkaran. Luas lingkaran mengukur seluruh daerah di dalam batas tersebut. Rumusnya:</p>
<p>$$K=2\pi r=\pi d$$</p>
<p>$$L=\pi r^2.$$</p>
<p>Simbol $\pi$ dibaca pi. Nilainya tidak dapat ditulis sebagai pecahan desimal yang berakhir, tetapi dalam perhitungan sekolah sering digunakan pendekatan $3{,}14$ atau $\frac{22}{7}$. Pilih pendekatan yang sesuai dengan angka pada soal. Jika jari-jari kelipatan tujuh, pecahan $\frac{22}{7}$ sering membuat perhitungan lebih singkat.</p>
<figure style="margin:20px 0 22px">
<svg viewBox="0 0 620 220" role="img" aria-label="Lingkaran dengan titik pusat O, jari-jari r, diameter d, dan busur pada keliling" style="display:block;width:100%;height:auto">
<circle cx="170" cy="108" r="75" fill="#F2F0EC" stroke="#141413" stroke-width="2.2"/>
<path d="M95 108H245" stroke="#141413" stroke-width="2"/>
<path d="M170 108L223.03 54.97" stroke="#141413" stroke-width="2.3"/>
<path d="M223.03 54.97A75 75 0 0 1 245 108" fill="none" stroke="#2E7D5B" stroke-width="3.2" stroke-linecap="round"/>
<path d="M95 108l8 -4v8z M245 108l-8 -4v8z" fill="#141413"/>
<circle cx="170" cy="108" r="3.5" fill="#141413"/>
<g fill="#141413" font-family="IBM Plex Sans, sans-serif" font-size="13">
<text x="157" y="126">O</text><text x="202" y="73">r</text><text x="188" y="101">d</text>
<text x="262" y="78" fill="#2E7D5B">Busur</text>
<text x="170" y="199" text-anchor="middle">Diameter d = 2r</text>
<text x="320" y="58" font-size="16">Jari-jari</text><text x="320" y="81">Ruas garis dari pusat ke keliling.</text>
<text x="320" y="116" font-size="16">Diameter</text><text x="320" y="139">Ruas garis yang melalui pusat</text><text x="320" y="159">dan menghubungkan dua titik</text><text x="320" y="179">pada keliling.</text>
</g>
</svg>
<figcaption style="color:#6E6D68;font-size:12px;line-height:1.5">Jari-jari menghubungkan pusat dengan keliling. Diameter melewati pusat, sedangkan busur merupakan bagian lengkung dari keliling.</figcaption>
</figure>
<p>Misalnya, sebuah roda memiliki diameter $70$ cm. Kelilingnya adalah $\pi\times70$. Dengan $\pi=\frac{22}{7}$, diperoleh $220$ cm. Artinya, satu putaran penuh membuat titik pada tepi roda menempuh jarak sekitar $220$ cm jika roda menggelinding tanpa selip.</p>
<p>Luas lingkaran dengan jari-jari $7$ cm adalah $\frac{22}{7}\times7^2=154\text{ cm}^2$. Perhatikan bahwa keliling memakai satu faktor panjang, sedangkan luas memakai kuadrat jari-jari. Jangan memasukkan diameter ke rumus luas tanpa mengubahnya menjadi jari-jari atau memakai bentuk rumus yang setara.</p>

<h4>Busur, tali busur, dan juring</h4>
<p>Bagian lengkung dari lingkaran disebut busur. Garis lurus yang menghubungkan dua titik pada lingkaran disebut tali busur. Diameter merupakan tali busur terpanjang karena melewati pusat. Daerah yang dibatasi dua jari-jari dan sebuah busur disebut juring.</p>
<p>Jika sudut pusat juring adalah $\theta$, maka bagian keliling dan luasnya sebanding dengan sudut pusat terhadap satu putaran penuh. Satu lingkaran memiliki sudut pusat $360^\circ$. Karena itu:</p>
<p>$$\text{Panjang busur}=\frac{\theta}{360^\circ}\times2\pi r$$</p>
<p>$$\text{Luas juring}=\frac{\theta}{360^\circ}\times\pi r^2.$$</p>
<p>Misalnya, juring memiliki sudut pusat $90^\circ$ dan jari-jari $14$ cm. Sudut $90^\circ$ adalah seperempat dari $360^\circ$. Jadi panjang busurnya seperempat keliling lingkaran, yaitu $\frac14\times2\times\frac{22}{7}\times14=22$ cm. Luasnya seperempat luas lingkaran, yaitu $\frac14\times\frac{22}{7}\times14^2=154\text{ cm}^2$.</p>
<p>Juring tidak sama dengan tembereng. Juring dibatasi oleh dua jari-jari dan busur, sedangkan tembereng dibatasi oleh tali busur dan busur. Perbedaan batas ini membuat cara menghitung luasnya juga berbeda.</p>

<h4>Bangun gabungan dan daerah yang diarsir</h4>
<p>Soal geometri tidak selalu menyajikan satu bentuk sederhana. Ada gambar yang tersusun dari beberapa persegi panjang, setengah lingkaran, segitiga, atau bentuk lain. Cara yang aman adalah memecah bangun menjadi bagian-bagian yang rumusnya sudah dikenal, lalu menjumlahkan atau mengurangkan hasil sesuai daerah yang ditanyakan.</p>
<p>Untuk keliling bangun gabungan, hitung hanya garis yang menjadi batas luar. Garis yang berada di dalam bangun dan menjadi pertemuan dua bagian tidak ikut dihitung. Untuk luas, seluruh bagian yang termasuk daerah harus dijumlahkan. Jika ada lubang atau daerah yang tidak diarsir, luasnya dikurangkan.</p>
<p>Misalnya, sebuah bentuk terdiri dari persegi panjang berukuran $12$ cm kali $8$ cm dan sebuah setengah lingkaran yang menempel pada salah satu sisi pendeknya. Diameter setengah lingkaran adalah $8$ cm, sehingga jari-jarinya $4$ cm. Luas gabungan adalah:</p>
<p>$$12\times8+\frac12\pi(4)^2=96+8\pi\text{ cm}^2.$$</p>
<p>Keliling luarnya tidak memasukkan sisi sepanjang $8$ cm yang menjadi garis pertemuan persegi panjang dan setengah lingkaran. Yang dihitung adalah tiga sisi persegi panjang yang terlihat serta busur setengah lingkaran. Jadi kelilingnya $12+12+8+\pi\times4=32+4\pi$ cm.</p>
<p>Sebelum menghitung, tandai garis mana yang menjadi batas luar dan daerah mana yang benar-benar diminta. Dua langkah ini lebih berguna daripada langsung memasukkan semua ukuran ke rumus.</p>

<h4>Mengenal bangun ruang</h4>
<p>Bangun ruang memiliki tiga ukuran: panjang, lebar, dan tinggi. Bangun ini menempati ruang sehingga dapat memiliki volume. Permukaannya tersusun dari satu atau beberapa bidang. Bidang pembatas disebut sisi, pertemuan dua sisi disebut rusuk, dan pertemuan beberapa rusuk disebut titik sudut.</p>
<p>Kubus dan balok memiliki sisi-sisi datar. Tabung, kerucut, dan bola memiliki permukaan lengkung. Prisma dan limas juga tersusun dari bidang datar, tetapi bentuk alas dan susunan sisinya berbeda. Mengenali alas, tinggi tegak, serta bentuk sisi membantu kita memilih rumus yang tepat.</p>
<figure style="margin:20px 0 22px">
<svg viewBox="0 0 620 230" role="img" aria-label="Sketsa kubus, prisma segitiga, tabung, dan kerucut dengan garis bagian belakang alas ditampilkan putus-putus" style="display:block;width:100%;height:auto">
<g stroke="#141413" stroke-width="2" stroke-linejoin="round">
<path d="M48 92L95 65L142 92L95 119Z M48 92V150L95 177V119 M95 119L142 92V150L95 177Z" fill="#F2F0EC"/>
<path d="M205 145L230 101L255 145Z M245 123L270 79L295 123Z M205 145L245 123 M230 101L270 79 M255 145L295 123" fill="#F2F0EC"/>
</g>
<g fill="#F2F0EC" stroke="none">
<path d="M355 90C355 70 445 70 445 90V153C445 173 355 173 355 153Z"/>
<path d="M505 153L548 74L591 153Z"/>
<ellipse cx="548" cy="153" rx="43" ry="13"/>
</g>
<g fill="none" stroke="#141413" stroke-width="2" stroke-linejoin="round">
<path d="M355 90C355 70 445 70 445 90C445 110 355 110 355 90 M355 90V153 M445 90V153 M355 153C355 173 445 173 445 153"/>
<path d="M505 153L548 74L591 153"/>
</g>
<g fill="none" stroke="#A8A298" stroke-width="1.5" stroke-dasharray="4 4">
<path d="M445 153C445 140 355 140 355 153"/>
<path d="M505 153C505 146 591 146 591 153"/>
</g>
<path d="M505 153C505 160 591 160 591 153" fill="none" stroke="#141413" stroke-width="2"/>
<g fill="#141413" font-family="IBM Plex Sans, sans-serif" font-size="13" text-anchor="middle">
<text x="95" y="207">Kubus</text><text x="249" y="207">Prisma segitiga</text><text x="400" y="207">Tabung</text><text x="548" y="207">Kerucut</text>
</g>
</svg>
<figcaption style="color:#6E6D68;font-size:12px;line-height:1.5">Pada tabung dan kerucut, garis belakang alas yang tertutup ditunjukkan putus-putus; garis depan alas terlihat utuh.</figcaption>
</figure>
<p>Satu hal yang perlu dibedakan sejak awal adalah tinggi bangun dan garis miring pada sisinya. Tinggi bangun biasanya diukur tegak lurus dari bidang alas ke bidang atas atau ke titik puncak. Pada kerucut dan limas, tinggi tegak berbeda dari tinggi sisi atau garis pelukis yang berada pada permukaan miring.</p>

<h4>Kubus dan balok</h4>
<p>Kubus memiliki enam sisi berbentuk persegi yang sama besar. Semua rusuknya sama panjang. Jika panjang rusuknya $s$, luas satu sisi adalah $s^2$. Karena ada enam sisi, luas permukaannya $6s^2$. Volume kubus adalah hasil kali tiga rusuk yang saling tegak lurus, yaitu $s^3$.</p>
<p>Balok memiliki enam sisi berbentuk persegi panjang. Sisi-sisi yang berhadapan sama ukuran. Jika panjang, lebar, dan tingginya berturut-turut $p$, $l$, dan $t$, maka volumenya $p\times l\times t$. Luas permukaannya adalah jumlah luas tiga pasang sisi:</p>
<p>$$L_p=2(pl+pt+lt).$$</p>
<p>Contoh: sebuah balok berukuran panjang $12$ cm, lebar $5$ cm, dan tinggi $4$ cm. Volumenya $12\times5\times4=240\text{ cm}^3$. Luas permukaannya $2(12\times5+12\times4+5\times4)=2(60+48+20)=256\text{ cm}^2$.</p>
<p>Diagonal juga dapat ditemukan dengan Teorema Pythagoras. Diagonal bidang pada sisi persegi panjang berukuran $p$ kali $l$ adalah $\sqrt{p^2+l^2}$. Diagonal ruang balok yang menghubungkan dua titik sudut berhadapan adalah $\sqrt{p^2+l^2+t^2}$. Untuk kubus, diagonal bidangnya $s\sqrt2$ dan diagonal ruangnya $s\sqrt3$.</p>
<p>Jangan tertukar antara diagonal bidang dan diagonal ruang. Diagonal bidang berada pada satu sisi, sedangkan diagonal ruang melintasi bagian dalam bangun. Karena melibatkan satu ukuran tambahan, panjang diagonal ruang balok umumnya lebih besar daripada diagonal bidang pada salah satu sisinya.</p>

<h4>Prisma dan limas</h4>
<p>Prisma memiliki dua alas yang sejajar, sama bentuk, dan sama ukuran. Sisi-sisi yang menghubungkan kedua alas membentuk bidang tegak. Nama prisma mengikuti bentuk alasnya, misalnya prisma segitiga atau prisma segilima. Pada prisma tegak, rusuk tegaknya tegak lurus terhadap alas.</p>
<p>Volume prisma dihitung dengan mengalikan luas alas dan tinggi prisma:</p>
<p>$$V=L_{alas}\times t.$$</p>
<p>Untuk prisma tegak, luas permukaannya dapat dihitung dengan menjumlahkan dua alas dan seluruh sisi tegak. Jika keliling alasnya $K_{alas}$, luas selimutnya adalah $K_{alas}\times t$. Maka:</p>
<p>$$L_p=2L_{alas}+K_{alas}\times t.$$</p>
<p>Contoh: prisma segitiga memiliki alas segitiga dengan luas $24\text{ cm}^2$ dan keliling $24$ cm. Tinggi prisma $10$ cm. Volumenya $24\times10=240\text{ cm}^3$. Jika prisma itu tegak, luas selimutnya $24\times10=240\text{ cm}^2$, sehingga luas permukaan totalnya $240+2(24)=288\text{ cm}^2$.</p>
<p>Limas memiliki satu alas dan sisi-sisi tegak berbentuk segitiga yang bertemu pada satu titik puncak. Nama limas juga mengikuti bentuk alasnya. Limas segiempat memiliki alas segiempat, sedangkan limas segitiga memiliki alas segitiga.</p>
<p>Volume limas adalah sepertiga hasil kali luas alas dan tinggi tegaknya:</p>
<p>$$V=\frac13L_{alas}\times t.$$</p>
<p>Faktor sepertiga bukan berarti semua limas harus memiliki bentuk sisi yang sama. Faktor itu berlaku karena hubungan volume limas dengan prisma yang memiliki alas dan tinggi sama. Luas permukaan limas diperoleh dengan menjumlahkan luas alas dan seluruh sisi segitiganya. Tinggi segitiga pada sisi miring perlu dihitung sesuai bidang masing-masing; jangan otomatis memakai tinggi tegak limas.</p>
<p>Misalnya, limas memiliki luas alas $90\text{ cm}^2$ dan tinggi tegak $12$ cm. Volumenya $\frac13\times90\times12=360\text{ cm}^3$. Untuk mencari luas permukaan, informasi tinggi tegak saja belum cukup jika panjang sisi-sisi tegak atau tinggi segitiga pada bidang sisinya belum diketahui.</p>

<h4>Tabung</h4>
<p>Tabung memiliki dua alas berbentuk lingkaran yang sama besar dan sejajar. Selimutnya berupa bidang lengkung. Jika selimut tabung dibuka dan dibentangkan, bentuknya menjadi persegi panjang. Panjang persegi panjang itu sama dengan keliling lingkaran alas, sedangkan lebarnya sama dengan tinggi tabung.</p>
<p>Jika jari-jari alasnya $r$ dan tinggi tabungnya $t$, luas selimut tabung adalah $2\pi rt$. Karena tabung tertutup memiliki dua lingkaran sebagai alas dan tutup, luas permukaan totalnya:</p>
<p>$$L_p=2\pi r^2+2\pi rt=2\pi r(r+t).$$</p>
<p>Volume tabung sama dengan luas alas dikalikan tinggi:</p>
<p>$$V=\pi r^2t.$$</p>
<p>Contoh: tabung memiliki jari-jari $7$ cm dan tinggi $10$ cm. Dengan $\pi=\frac{22}{7}$, volumenya adalah $\frac{22}{7}\times7^2\times10=1.540\text{ cm}^3$. Luas selimutnya $2\times\frac{22}{7}\times7\times10=440\text{ cm}^2$. Luas permukaan totalnya $440+2(154)=748\text{ cm}^2$.</p>
<p>Perhatikan apakah soal meminta tabung tertutup atau tanpa tutup. Jika tabung tidak memiliki tutup, luas permukaannya hanya terdiri dari satu lingkaran alas dan selimut. Jadi, rumusnya menjadi $\pi r^2+2\pi rt$. Bentuk benda yang dijelaskan soal menentukan bagian permukaan mana yang dihitung.</p>

<h4>Kerucut</h4>
<p>Kerucut memiliki satu alas berbentuk lingkaran dan satu titik puncak. Jarak tegak lurus dari puncak ke pusat alas disebut tinggi kerucut, ditulis $t$. Garis dari puncak ke tepi alas pada permukaan kerucut disebut garis pelukis, ditulis $s$. Keduanya bukan ukuran yang sama.</p>
<p>Jika kerucut tegak, jari-jari alas, tinggi, dan garis pelukis membentuk segitiga siku-siku. Karena itu berlaku:</p>
<p>$$s=\sqrt{r^2+t^2}.$$</p>
<p>Luas selimut kerucut adalah $\pi rs$. Luas permukaan totalnya merupakan luas selimut ditambah luas alas, yaitu $\pi rs+\pi r^2$. Volume kerucut adalah sepertiga volume tabung yang memiliki alas dan tinggi sama:</p>
<p>$$V=\frac13\pi r^2t.$$</p>
<p>Misalnya, kerucut memiliki jari-jari $6$ cm dan tinggi $8$ cm. Garis pelukisnya $\sqrt{6^2+8^2}=10$ cm. Luas selimutnya $\pi\times6\times10=60\pi\text{ cm}^2$, sedangkan luas permukaan totalnya $60\pi+36\pi=96\pi\text{ cm}^2$. Volumenya $\frac13\pi\times36\times8=96\pi\text{ cm}^3$.</p>
<p>Kesalahan yang perlu dihindari adalah menggunakan garis pelukis sebagai tinggi pada rumus volume. Volume memakai tinggi tegak $t$, sedangkan luas selimut memakai garis pelukis $s$. Keduanya dapat muncul dalam satu soal, tetapi memiliki peran berbeda.</p>

<h4>Bola</h4>
<p>Bola adalah bangun ruang yang seluruh titik pada permukaannya memiliki jarak sama dari satu titik pusat. Jarak tersebut adalah jari-jari $r$. Bola tidak memiliki rusuk, titik sudut, atau alas datar. Contoh benda yang mendekati bentuk bola adalah kelereng dan bola permainan.</p>
<p>Luas permukaan bola dan volumenya dihitung dengan rumus:</p>
<p>$$L_p=4\pi r^2$$</p>
<p>$$V=\frac43\pi r^3.$$</p>
<p>Jika jari-jari bola $3$ cm, luas permukaannya $4\pi\times3^2=36\pi\text{ cm}^2$. Volumenya $\frac43\pi\times3^3=36\pi\text{ cm}^3$. Angka hasilnya sama dalam bentuk koefisien $\pi$, tetapi satuannya berbeda: luas memakai sentimeter persegi dan volume memakai sentimeter kubik.</p>
<p>Jika soal membahas setengah bola, periksa apakah yang dimaksud hanya luas sisi lengkung atau luas seluruh permukaan termasuk bidang lingkaran yang dipotong. Luas sisi lengkung setengah bola adalah $2\pi r^2$. Jika bidang datarnya ikut dihitung, tambahkan luas lingkaran $\pi r^2$, sehingga totalnya $3\pi r^2$.</p>
<p>Volume setengah bola adalah setengah volume bola, yaitu $\frac23\pi r^3$. Untuk benda yang berupa setengah bola padat, volume ini berlaku langsung. Jangan mencampur luas permukaan dengan volume hanya karena keduanya memakai jari-jari yang sama.</p>

<h4>Jaring-jaring dan luas permukaan</h4>
<p>Jaring-jaring adalah susunan bidang datar yang dapat dilipat menjadi bangun ruang. Jaring-jaring kubus terdiri dari enam persegi. Jaring-jaring balok terdiri dari enam persegi panjang. Jaring-jaring tabung terdiri dari dua lingkaran dan satu persegi panjang, sedangkan jaring-jaring kerucut terdiri dari satu lingkaran dan satu juring.</p>
<p>Jaring-jaring membantu memahami luas permukaan. Ketika bangun ruang dibuka, seluruh bidang pembatasnya terlihat. Luas permukaan berarti jumlah luas semua bidang yang menyusun kulit luar bangun tersebut. Bidang yang saling bertemu pada rusuk tetap dihitung masing-masing satu kali, karena keduanya merupakan bagian dari permukaan yang berbeda.</p>
<p>Misalnya, kotak tanpa tutup berbentuk balok memiliki panjang $10$ cm, lebar $6$ cm, dan tinggi $4$ cm. Luas permukaannya bukan rumus balok tertutup. Kotak itu memiliki alas, dua sisi panjang, dan dua sisi lebar, sehingga luas karton yang dibutuhkan adalah $10\times6+2(10\times4)+2(6\times4)=60+80+48=188\text{ cm}^2$.</p>
<p>Pada soal kemasan, kardus, atau bahan pelapis, periksa bagian mana yang tertutup. Jika ada sisi yang terbuka, luas sisi itu tidak dimasukkan. Jika bahan harus dilipat atau disambung, soal dapat menambahkan kebutuhan lipatan, tetapi hal tersebut harus dinyatakan dalam informasi soal.</p>

<h4>Volume dan kapasitas</h4>
<p>Volume menyatakan banyaknya ruang yang ditempati suatu benda atau ruang yang dapat diisi. Kapasitas sering dipakai untuk menyatakan banyaknya cairan atau bahan yang dapat ditampung wadah. Volume benda dan kapasitas wadah dapat menggunakan satuan yang saling berhubungan, misalnya liter dan sentimeter kubik.</p>
<p>Hubungan yang penting untuk diingat adalah:</p>
<ul>
<li>$1\text{ cm}^3=1\text{ mL}$.</li>
<li>$1\text{ dm}^3=1\text{ L}$.</li>
<li>$1\text{ m}^3=1.000\text{ L}$.</li>
<li>$1\text{ L}=1.000\text{ mL}$.</li>
</ul>
<p>Karena $1$ liter sama dengan $1.000$ mililiter, wadah berkapasitas $2{,}5$ liter dapat menampung $2.500$ mL. Jika sebuah akuarium memiliki volume $120.000\text{ cm}^3$, kapasitas ruangnya setara dengan $120.000$ mL atau $120$ liter, dengan asumsi seluruh ruang dapat diisi air hingga batas yang dihitung.</p>
<p>Contoh lain: bak berbentuk balok berukuran panjang $80$ cm, lebar $50$ cm, dan tinggi $60$ cm. Volume maksimumnya adalah $80\times50\times60=240.000\text{ cm}^3$. Karena $1.000\text{ cm}^3=1$ liter, kapasitasnya $240$ liter.</p>
<p>Dalam keadaan nyata, bak mungkin tidak diisi sampai tepi. Jika air hanya mencapai tinggi $45$ cm, volume airnya harus dihitung memakai tinggi air tersebut, bukan tinggi penuh bak. Hasilnya $80\times50\times45=180.000\text{ cm}^3=180$ liter. Tinggi wadah dan tinggi isi merupakan dua informasi yang berbeda.</p>

<h4>Koordinat Kartesius</h4>
<p>Bidang koordinat Kartesius digunakan untuk menunjukkan letak titik dengan dua bilangan. Garis mendatar disebut sumbu-$x$, sedangkan garis tegak disebut sumbu-$y$. Keduanya bertemu pada titik asal, yaitu $(0,0)$. Nilai pertama pada pasangan berurutan $(x,y)$ menunjukkan posisi mendatar, sedangkan nilai kedua menunjukkan posisi tegak.</p>
<p>Jika titik A berada di (3, 2), artinya dari titik asal bergerak tiga satuan ke kanan, lalu dua satuan ke atas. Titik B di (−2, 4) berada dua satuan ke kiri dan empat satuan ke atas. Tanda positif atau negatif menunjukkan arah terhadap titik asal.</p>
<figure style="margin:20px 0 22px">
<svg viewBox="0 0 620 330" role="img" aria-label="Bidang koordinat Kartesius dengan dua segitiga siku-siku dari titik asal menuju A (3,2) dan B (-2,4)" style="display:block;width:100%;height:auto">
<rect x="0" y="0" width="620" height="330" fill="#FFFFFF"/>
<g stroke="#E5E1D8" stroke-width="1">
<path d="M70 34V270 M110 34V270 M150 34V270 M190 34V270 M230 34V270 M270 34V270 M310 34V270 M350 34V270 M390 34V270 M430 34V270 M470 34V270 M510 34V270 M550 34V270"/>
<path d="M70 50H550 M70 90H550 M70 130H550 M70 170H550 M70 210H550 M70 250H550 M70 290H550"/>
</g>
<path class="mt-kartesius-triangle mt-kartesius-triangle-a" d="M310 210 L430 210 L430 130 Z" fill="#DCEBFA" fill-opacity="1" stroke="#587EA9" stroke-width="1.8" stroke-linejoin="round"/>
<path class="mt-kartesius-triangle mt-kartesius-triangle-b" d="M310 210 L230 210 L230 50 Z" fill="#DDECE3" fill-opacity="1" stroke="#5C866C" stroke-width="1.8" stroke-linejoin="round"/>
<g stroke="#141413" stroke-width="1.8">
<path d="M70 210H565 M310 322V24"/>
<path d="M565 170l-8 -4v8z M310 24l-4 8h8z" fill="#141413"/>
</g>
<g fill="#6E6D68" font-family="IBM Plex Sans, sans-serif" font-size="11" text-anchor="middle">
<text x="230" y="228">−2</text><text x="270" y="228">−1</text><text x="350" y="228">1</text><text x="390" y="228">2</text><text x="430" y="228">3</text><text x="470" y="228">4</text><text x="510" y="228">5</text>
<text x="294" y="174">1</text><text x="294" y="134">2</text><text x="294" y="94">3</text><text x="294" y="54">4</text><text x="294" y="254">−1</text><text x="294" y="294">−2</text>
</g>
<g fill="none" stroke="#A8A298" stroke-dasharray="4 4" stroke-width="1.3">
<path class="mt-kartesius-projection" fill="none" d="M430 130V210H310 M230 50V210H310"/>
</g>
<g fill="#141413">
<circle cx="430" cy="130" r="4.5"/><circle cx="230" cy="50" r="4.5"/>
<text x="442" y="122" font-family="IBM Plex Sans, sans-serif" font-size="13">A (3, 2)</text>
<text x="166" y="42" font-family="IBM Plex Sans, sans-serif" font-size="13">B (−2, 4)</text>
<text x="575" y="214" font-family="IBM Plex Sans, sans-serif" font-size="13">x</text>
<text x="320" y="20" font-family="IBM Plex Sans, sans-serif" font-size="13">y</text>
<text x="322" y="225" font-family="IBM Plex Sans, sans-serif" font-size="11">0</text>
</g>
</svg>
<figcaption style="color:#6E6D68;font-size:12px;line-height:1.5">Arsiran biru muda menunjukkan segitiga O–A (3,2), sedangkan arsiran hijau muda menunjukkan segitiga O–B (−2,4). Bidang segitiga menutupi garis kisi di bawahnya; garis kisi hanya tampak di luar arsiran.</figcaption>
</figure>
<p>Bidang koordinat terbagi menjadi empat kuadran. Kuadran I berada di kanan atas dan memiliki $x$ serta $y$ positif. Kuadran II berada di kiri atas, sehingga $x$ negatif dan $y$ positif. Kuadran III berada di kiri bawah dan kedua koordinat negatif. Kuadran IV berada di kanan bawah, dengan $x$ positif dan $y$ negatif. Titik yang berada tepat pada sumbu tidak termasuk kuadran.</p>
<p>Koordinat sering dipakai untuk membaca denah dan grafik. Namun, posisi titik tidak selalu menunjukkan ukuran sebenarnya jika skala gambar tidak diberikan. Pada bidang koordinat matematika, jarak satu satuan pada sumbu-$x$ dan sumbu-$y$ biasanya dianggap sama, kecuali soal menyatakan pengaturan lain.</p>

<h4>Jarak antara dua titik</h4>
<p>Jarak mendatar antara dua titik dapat diperoleh dari selisih koordinat-$x$, sedangkan jarak tegak dari selisih koordinat-$y$. Jika kedua titik tidak berada pada satu garis mendatar atau tegak, jarak lurusnya membentuk sisi miring segitiga siku-siku. Teorema Pythagoras kemudian dapat digunakan.</p>
<p>Untuk titik $A(x_1,y_1)$ dan $B(x_2,y_2)$, jaraknya adalah:</p>
<p>$$AB=\sqrt{(x_2-x_1)^2+(y_2-y_1)^2}.$$</p>
<p>Contoh: titik $A(2,1)$ dan $B(8,9)$. Selisih koordinat mendatarnya adalah $8-2=6$, sedangkan selisih koordinat tegaknya $9-1=8$. Maka jarak kedua titik:</p>
<p>$$AB=\sqrt{6^2+8^2}=\sqrt{100}=10.$$</p>
<p>Tanda selisih tidak perlu selalu positif saat ditulis, karena selisih tersebut dikuadratkan. Namun, menuliskan urutan titik secara konsisten akan membantu mengurangi kekeliruan. Jarak juga tidak pernah bernilai negatif.</p>
<p>Jika yang diminta adalah jarak perjalanan pada dua ruas jalan yang saling tegak lurus, jumlahkan panjang kedua ruas. Jika yang diminta jarak lurus antara titik awal dan akhir, gunakan rumus jarak. Dua situasi ini menghasilkan nilai berbeda ketika perjalanan membentuk sudut.</p>

<h4>Transformasi geometri</h4>
<p>Transformasi geometri adalah perubahan posisi, arah, atau ukuran suatu bangun pada bidang. Bentuknya dapat digeser, dicerminkan, diputar, atau diperbesar maupun diperkecil. Setiap titik pada bangun mengikuti aturan perubahan yang sama, sehingga hubungan antartitik tetap dapat dilacak.</p>
<p><strong>Translasi</strong> menggeser bangun tanpa memutar atau mengubah ukurannya. Jika setiap titik digeser $a$ satuan mendatar dan $b$ satuan tegak, koordinat $(x,y)$ berubah menjadi $(x+a,y+b)$. Contohnya, titik $(2,-1)$ yang digeser tiga satuan ke kanan dan dua satuan ke atas menjadi $(5,1)$.</p>
<p><strong>Refleksi</strong> mencerminkan titik terhadap garis tertentu. Refleksi terhadap sumbu-$x$ mengubah $(x,y)$ menjadi $(x,-y)$. Terhadap sumbu-$y$ menjadi $(-x,y)$. Terhadap titik asal menjadi $(-x,-y)$. Pencerminan terhadap garis $y=x$ menukar koordinat menjadi $(y,x)$.</p>
<p><strong>Rotasi</strong> memutar bangun terhadap pusat tertentu. Untuk rotasi berpusat di titik asal, aturan yang sering digunakan adalah: $90^\circ$ berlawanan arah jarum jam mengubah $(x,y)$ menjadi $(-y,x)$; $180^\circ$ mengubahnya menjadi $(-x,-y)$; dan $270^\circ$ berlawanan arah jarum jam menjadi $(y,-x)$. Arah putaran perlu diperhatikan karena rotasi searah jarum jam menghasilkan aturan yang berbeda.</p>
<p><strong>Dilatasi</strong> mengubah ukuran bangun terhadap satu pusat dengan faktor skala $k$. Jika pusatnya titik asal, koordinat $(x,y)$ menjadi $(kx,ky)$. Untuk $k$ lebih besar dari satu, jarak titik terhadap pusat bertambah. Jika $0<k<1$, bangun mengecil. Bentuk dan besar sudut tetap, sedangkan panjang sisi berubah dengan faktor $k$.</p>
<p>Perubahan panjang dan luas pada dilatasi tidak memakai faktor yang sama. Panjang menjadi $k$ kali, sedangkan luas menjadi $k^2$ kali. Pada bangun ruang yang sebangun, volume menjadi $k^3$ kali. Perbedaan pangkat ini muncul karena luas melibatkan dua ukuran panjang, sementara volume melibatkan tiga ukuran panjang.</p>

<h4>Perbandingan sisi dan skala</h4>
<p>Perbandingan menyatakan hubungan antara dua ukuran. Dalam geometri, perbandingan sering digunakan untuk membandingkan sisi bangun, menentukan panjang yang belum diketahui, atau membaca skala denah dan peta. Pastikan ukuran yang dibandingkan sejenis dan menggunakan satuan yang sama.</p>
<p>Skala peta adalah perbandingan jarak pada gambar dengan jarak sebenarnya. Skala $1:100.000$ berarti satu satuan panjang pada peta mewakili $100.000$ satuan yang sama di lapangan. Jika jarak dua kota pada peta adalah $3$ cm, jarak sebenarnya $3\times100.000=300.000$ cm atau $3$ km.</p>
<p>Untuk mengubah jarak sebenarnya kembali menjadi jarak pada peta, bagi jarak sebenarnya dengan penyebut skala. Misalnya, jalan sepanjang $8$ km digambar pada peta berskala $1:200.000$. Ubah dahulu $8$ km menjadi $800.000$ cm. Panjang pada peta adalah $800.000\div200.000=4$ cm.</p>
<p>Kesalahan yang sering terjadi adalah mencampur satuan. Skala tidak mengubah sentimeter menjadi kilometer dengan sendirinya. Samakan satuan terlebih dahulu, lakukan perbandingan, lalu ubah ke satuan yang diminta.</p>

<h4>Kesebangunan</h4>
<p>Dua bangun disebut sebangun jika bentuknya sama, meskipun ukurannya dapat berbeda. Syaratnya, sudut-sudut yang bersesuaian sama besar dan perbandingan panjang sisi-sisi yang bersesuaian tetap. Bangun yang sebangun dapat tampak seperti hasil pembesaran atau pengecilan satu sama lain.</p>
<p>Misalnya, dua segitiga memiliki sudut-sudut bersesuaian sebesar $40^\circ$, $60^\circ$, dan $80^\circ$. Jika sisi-sisi segitiga pertama adalah $3$, $4$, dan $5$ cm, sedangkan segitiga kedua $6$, $8$, dan $10$ cm, semua sisi segitiga kedua dua kali sisi pertama. Kedua segitiga sebangun dengan faktor skala $2$.</p>
<figure style="margin:20px 0 22px">
<svg viewBox="0 0 620 220" role="img" aria-label="Dua segitiga sebangun dengan sisi berkorespondensi dalam perbandingan dua banding satu" style="display:block;width:100%;height:auto">
<g fill="#F2F0EC" stroke="#141413" stroke-width="2" stroke-linejoin="round">
<path d="M55 170L55 110L135 170Z"/>
<path d="M290 170L290 50L450 170Z"/>
</g>
<g fill="#141413" font-family="IBM Plex Sans, sans-serif" font-size="13">
<text x="43" y="143" text-anchor="end">3</text><text x="95" y="188" text-anchor="middle">4</text><text x="101" y="128">5</text>
<text x="275" y="125" text-anchor="end">6</text><text x="360" y="188" text-anchor="middle">8</text><text x="377" y="112">10</text>
<text x="190" y="65" text-anchor="middle" font-size="15">Faktor skala = 2</text>
<text x="190" y="92" text-anchor="middle">3 → 6, 4 → 8, 5 → 10</text>
</g>
</svg>
<figcaption style="color:#6E6D68;font-size:12px;line-height:1.5">Semua sisi bersesuaian dikalikan faktor yang sama. Bentuk dan sudutnya tetap.</figcaption>
</figure>
<p>Jika diketahui satu sisi yang bersesuaian, sisi lainnya dapat dicari melalui perbandingan. Contohnya, dua bangun sebangun memiliki sisi bersesuaian $5$ cm dan $15$ cm. Faktor skala dari bangun kecil ke besar adalah $15\div5=3$. Jika sisi lain pada bangun kecil panjangnya $7$ cm, sisi pasangannya pada bangun besar adalah $7\times3=21$ cm.</p>
<p>Perbandingan luas dua bangun sebangun adalah kuadrat faktor skalanya. Jika panjang sisi menjadi tiga kali, luas menjadi sembilan kali. Perbandingan volumenya pada bangun ruang sebangun menjadi pangkat tiga faktor skala, yaitu dua puluh tujuh kali. Jangan mengalikan luas atau volume hanya dengan faktor panjang.</p>
<p>Kesebangunan dapat digunakan pada situasi yang tidak mudah diukur langsung. Tinggi tiang dapat diperkirakan dari panjang bayangannya jika dibandingkan dengan benda lain yang tinggi dan bayangannya diketahui. Cara ini bekerja ketika sinar matahari dapat dianggap sejajar, sehingga sudut datang cahaya sama dan segitiga yang terbentuk sebangun.</p>
<p>Misalnya, tongkat setinggi $1{,}5$ m memiliki bayangan $2$ m. Pada waktu yang sama, sebuah tiang memiliki bayangan $12$ m. Perbandingan tinggi terhadap bayangan sama, sehingga tinggi tiang adalah $\frac{1{,}5}{2}\times12=9$ m.</p>

<h4>Kekongruenan</h4>
<p>Dua bangun disebut kongruen jika bentuk dan ukurannya sama. Sisi-sisi yang bersesuaian mempunyai panjang sama dan sudut-sudut yang bersesuaian juga sama besar. Kedua bangun dapat dipindahkan, diputar, atau dicerminkan hingga tepat saling menutupi.</p>
<p>Kesebangunan dan kekongruenan sama-sama membandingkan bentuk. Perbedaannya ada pada ukuran. Bangun sebangun boleh memiliki ukuran berbeda selama faktor perbandingan sisinya tetap. Bangun kongruen harus memiliki ukuran yang sama, sehingga faktor skalanya satu.</p>
<p>Pada segitiga, kekongruenan dapat dibuktikan melalui beberapa kriteria. <strong>SSS</strong> berarti ketiga pasang sisi bersesuaian sama panjang. <strong>SAS</strong> berarti dua sisi dan sudut apitnya sama. <strong>ASA</strong> berarti dua sudut dan sisi di antara keduanya sama. Ada pula kriteria segitiga siku-siku yang memakai hipotenusa dan satu sisi siku-siku yang sama panjang.</p>
<p>Contoh: dua segitiga memiliki sisi-sisi bersesuaian sepanjang $5$ cm, $7$ cm, dan $9$ cm. Karena ketiga pasang sisinya sama panjang, kedua segitiga kongruen menurut kriteria SSS. Tidak diperlukan perhitungan sudut tambahan untuk membuktikan kekongruenannya.</p>
<p>Jangan menyimpulkan dua bangun kongruen hanya karena gambarnya tampak sama. Gambar dapat dibuat tidak sesuai skala. Gunakan informasi panjang dan sudut yang diberikan, lalu periksa apakah syarat kongruen benar-benar terpenuhi.</p>

<h4>Trigonometri dasar pada segitiga siku-siku</h4>
<p>Trigonometri mempelajari hubungan antara sudut dan perbandingan sisi. Pada tingkat dasar, pembahasannya dapat dimulai dari segitiga siku-siku. Tiga perbandingan yang sering digunakan adalah sinus, kosinus, dan tangen. Ketiganya membandingkan panjang sisi terhadap sudut lancip yang sedang diperhatikan.</p>
<p>Untuk satu sudut $\theta$, sisi di hadapannya disebut sisi depan. Sisi yang menempel pada sudut tersebut selain hipotenusa disebut sisi samping. Sisi terpanjang yang berada di hadapan sudut siku-siku adalah hipotenusa. Maka:</p>
<p>$$\sin\theta=\frac{\text{sisi depan}}{\text{hipotenusa}}$$</p>
<p>$$\cos\theta=\frac{\text{sisi samping}}{\text{hipotenusa}}$$</p>
<p>$$\tan\theta=\frac{\text{sisi depan}}{\text{sisi samping}}.$$</p>
<p>Nama depan dan samping bergantung pada sudut yang dipilih. Jika sudut yang diperhatikan berpindah ke sudut lancip lainnya, sisi depan dan samping bertukar. Hipotenusa tetap sama karena selalu berhadapan dengan sudut $90^\circ$.</p>
<p>Contoh: sebuah segitiga siku-siku memiliki sisi depan terhadap sudut $\theta$ sepanjang $3$ cm, sisi samping $4$ cm, dan hipotenusa $5$ cm. Nilai sinusnya $\frac35$, kosinusnya $\frac45$, dan tangennya $\frac34$. Ketiga nilai tersebut merupakan perbandingan, bukan panjang baru.</p>
<p>Untuk sudut istimewa, nilai perbandingan trigonometri dapat dipelajari dari segitiga khusus. Segitiga siku-siku sama kaki memiliki dua sudut lancip $45^\circ$, sehingga sisi-sisi siku-sikunya sama panjang. Segitiga $30^\circ$–$60^\circ$–$90^\circ$ memiliki perbandingan sisi $1:\sqrt3:2$, dengan sisi terpendek berada di hadapan sudut $30^\circ$.</p>
<table>
<thead><tr><th>Sudut</th><th>$\sin$</th><th>$\cos$</th><th>$\tan$</th></tr></thead>
<tbody>
<tr><td>$30^\circ$</td><td>$\frac12$</td><td>$\frac{\sqrt3}{2}$</td><td>$\frac{\sqrt3}{3}$</td></tr>
<tr><td>$45^\circ$</td><td>$\frac{\sqrt2}{2}$</td><td>$\frac{\sqrt2}{2}$</td><td>$1$</td></tr>
<tr><td>$60^\circ$</td><td>$\frac{\sqrt3}{2}$</td><td>$\frac12$</td><td>$\sqrt3$</td></tr>
</tbody>
</table>
<p>Trigonometri berguna untuk menentukan tinggi atau jarak yang tidak mudah diukur langsung. Jika jarak mendatar ke kaki menara diketahui dan sudut elevasi ke puncaknya dapat diukur, tangen dapat dipakai untuk mencari tinggi relatif terhadap posisi pengamat. Pastikan tinggi mata pengamat diperhitungkan jika pengukuran dilakukan dari atas permukaan tanah.</p>

<h4>Memilih rumus dari informasi soal</h4>
<p>Dalam soal geometri, rumus yang tepat bergantung pada bentuk dan ukuran yang diketahui. Jangan mulai dari menghafal semua rumus sekaligus. Periksa bentuk gambar, tandai data yang tersedia, lalu tentukan apa yang ditanyakan.</p>
<p>Beberapa petunjuk dapat membantu. Jika soal menanyakan panjang pagar atau pita yang mengelilingi bangun, yang dicari adalah keliling. Jika soal menanyakan banyak ubin untuk menutup lantai, yang dicari berkaitan dengan luas. Jika soal menanyakan banyak air yang dapat mengisi wadah, gunakan volume atau kapasitas.</p>
<p>Perhatikan juga ukuran yang belum diketahui. Untuk segitiga siku-siku, Pythagoras dapat mencari sisi yang hilang. Untuk bangun sebangun, gunakan faktor skala. Untuk dua titik pada bidang koordinat, gunakan rumus jarak. Jika bangun ruang memiliki alas dan tinggi, tentukan apakah bentuknya prisma, limas, tabung, atau kerucut sebelum memasukkan angka.</p>
<p>Jika satu soal menggabungkan beberapa konsep, pecah menjadi pertanyaan kecil. Hitung ukuran yang belum diketahui terlebih dahulu. Setelah itu, gunakan hasilnya untuk menghitung luas, keliling, atau volume. Menuliskan satuan pada setiap langkah membantu menemukan kesalahan sebelum jawaban akhir diperoleh.</p>

<h4>Kesalahan yang sering terjadi</h4>
<p>Kesalahan geometri sering berasal dari salah membaca bentuk atau satuan, bukan dari operasi hitungnya. Hal-hal berikut perlu diperiksa ketika hasil terasa tidak masuk akal.</p>
<ul>
<li><strong>Menganggap keliling sama dengan luas.</strong> Keliling mengukur batas bangun dan memakai satuan panjang. Luas mengukur daerah di dalamnya dan memakai satuan persegi.</li>
<li><strong>Menggunakan sisi miring sebagai tinggi.</strong> Pada segitiga, jajar genjang, dan trapesium, tinggi adalah jarak tegak lurus terhadap alas atau sisi sejajar yang dipakai.</li>
<li><strong>Tertukar antara jari-jari dan diameter.</strong> Diameter dua kali jari-jari. Jika rumus memakai $r$, jangan langsung memasukkan diameter.</li>
<li><strong>Menganggap semua segiempat memiliki rumus luas yang sama.</strong> Persegi, jajar genjang, trapesium, belah ketupat, dan layang-layang memiliki sifat dan rumus yang berbeda.</li>
<li><strong>Menggunakan tinggi miring pada volume kerucut atau limas.</strong> Volume memakai tinggi tegak. Garis pelukis kerucut atau tinggi sisi limas dipakai ketika menghitung luas sisi miring.</li>
<li><strong>Menghitung semua sisi kotak yang tidak tertutup.</strong> Periksa apakah benda memiliki tutup atau ada sisi yang terbuka. Luas permukaan mengikuti bentuk benda yang dijelaskan.</li>
<li><strong>Mengubah satuan luas seperti satuan panjang.</strong> Dari meter persegi ke sentimeter persegi, faktor konversinya dikuadratkan. Untuk volume, faktor tersebut dipangkatkan tiga.</li>
<li><strong>Mencampur jarak rute dan jarak lurus.</strong> Menjumlahkan ruas jalan berbeda dengan mencari jarak dua titik menggunakan Pythagoras.</li>
<li><strong>Mengalikan luas dengan faktor skala panjang.</strong> Pada bangun sebangun, luas berubah menurut kuadrat faktor skala, bukan faktor skala itu sendiri.</li>
<li><strong>Menyimpulkan bentuk dari gambar yang tidak berskala.</strong> Ukuran harus diambil dari keterangan soal, bukan diperkirakan dengan melihat panjang garis di layar.</li>
</ul>
<p>Ketika menemukan kesalahan, periksa kembali nama ukuran yang sedang dicari, satuan, dan bagian gambar yang digunakan. Biasanya, ketiga hal itu cukup untuk menemukan letak kekeliruan.</p>

<h4>Langkah berpikir saat mengerjakan soal geometri</h4>
<p>Mulailah dengan membaca apa yang diminta. Apakah soal menanyakan panjang, besar sudut, luas, keliling, volume, kapasitas, atau jarak? Kata-kata tersebut menunjukkan jenis hasil yang perlu dicari.</p>
<ol>
<li><strong>Kenali bentuknya.</strong> Tentukan apakah gambar berupa segitiga, segiempat, lingkaran, bangun gabungan, atau bangun ruang. Periksa tanda sudut siku-siku, garis sejajar, sisi sama panjang, dan titik pusat.</li>
<li><strong>Tulis ukuran beserta satuannya.</strong> Pisahkan panjang, lebar, tinggi, jari-jari, diameter, dan sudut. Jangan menggabungkan ukuran yang belum sejenis.</li>
<li><strong>Gambar ulang jika diperlukan.</strong> Tambahkan garis tinggi, diagonal, atau garis bantu. Pada bangun ruang, tandai alas dan tinggi tegaknya. Gambar bantu tidak perlu indah; yang penting hubungan ukurannya jelas.</li>
<li><strong>Pilih hubungan yang sesuai.</strong> Gunakan rumus luas atau keliling untuk bangun datar, Pythagoras untuk segitiga siku-siku, skala untuk peta, dan rumus volume untuk bangun ruang.</li>
<li><strong>Hitung secara bertahap.</strong> Cari ukuran yang belum diketahui sebelum menghitung bagian berikutnya. Simpan satuan pada setiap hasil agar tidak tertukar.</li>
<li><strong>Periksa kewajaran jawaban.</strong> Luas harus bernilai positif dan sesuai dengan ukuran bangun. Volume sebuah wadah tidak boleh melebihi kapasitasnya. Panjang sisi segitiga harus memenuhi ketentuan pembentukan segitiga.</li>
</ol>
<p>Contoh penerapan: sebuah taman berbentuk persegi panjang berukuran $18$ m kali $12$ m. Di salah satu sudutnya terdapat kolam berbentuk persegi dengan sisi $4$ m. Jika bagian selain kolam akan ditanami rumput, luas rumput adalah luas taman dikurangi luas kolam.</p>
<p>Luas taman adalah $18\times12=216\text{ m}^2$. Luas kolam adalah $4\times4=16\text{ m}^2$. Jadi luas yang ditanami rumput adalah $216-16=200\text{ m}^2$. Jika yang ditanyakan panjang pagar di sekeliling taman, kolam tidak mengubah keliling luar. Pagar tetap mengelilingi taman berukuran $18$ m kali $12$ m, sehingga panjangnya $2(18+12)=60$ m.</p>
<p>Satu gambar dapat menghasilkan dua pertanyaan yang berbeda. Rumput berkaitan dengan luas daerah, sedangkan pagar berkaitan dengan batas luar. Memahami maksud soal lebih penting daripada sekadar mengenali angka yang tersedia.</p>

<h4>Kesimpulan</h4>
<p><strong>Inti materi:</strong> geometri membantu kita memahami bentuk, posisi, ukuran, dan ruang. Bangun datar membahas keliling serta luas, sedangkan bangun ruang membahas volume dan luas permukaan. Koordinat menunjukkan letak dan jarak. Kesebangunan serta kekongruenan menjelaskan hubungan ukuran dan bentuk. Pengukuran memastikan setiap hasil memakai satuan yang tepat, sementara trigonometri dasar menghubungkan sudut dengan perbandingan sisi.</p>
<p>Rumus akan lebih mudah diingat ketika kamu memahami apa yang dihitung. Keliling adalah panjang batas, luas adalah besar permukaan, dan volume adalah ruang yang ditempati atau ditampung. Tandai bagian gambar yang relevan, pilih hubungan yang sesuai, hitung dengan satuan yang benar, lalu periksa apakah hasilnya masuk akal. Itulah kebiasaan yang membuat soal geometri lebih mudah diurai.</p>`,
    'pk.analisis-data-dan-statistika': String.raw`<p>Data hadir dalam banyak keputusan sehari-hari. Kita membandingkan harga sebelum membeli barang, membaca perubahan jumlah pengunjung dari bulan ke bulan, memeriksa hasil survei, atau melihat nilai ujian untuk mengetahui bagian yang perlu dipelajari kembali. Angka-angka tersebut baru menjadi informasi yang berguna setelah dikumpulkan dengan cara yang tepat, disusun, lalu dibaca sesuai konteksnya.</p>

<p>Statistika mempelajari cara merencanakan pengumpulan data, mengatur dan menyajikannya, kemudian menganalisis serta menafsirkan hasilnya. Analisis data adalah proses menggunakan langkah-langkah tersebut untuk menjawab pertanyaan tertentu. Keduanya saling berkaitan: statistika menyediakan cara berpikir dan alat, sedangkan analisis data menerapkannya pada persoalan yang sedang dihadapi.</p>

<p>Hal pertama yang perlu ditentukan bukan rumus, melainkan pertanyaan. Kita perlu tahu apa yang ingin diketahui, data apa yang dapat menjawabnya, siapa atau apa yang akan diamati, dan batas kesimpulan yang dapat dibuat. Pertanyaan yang jelas membantu menghindari pengumpulan angka yang banyak tetapi tidak benar-benar menjelaskan masalah.</p>

<h4>Ruang lingkup Analisis Data dan Statistika</h4>
<p>Rumpun ini mempelajari empat kelompok bahasan yang saling melengkapi.</p>
<ol>
<li><strong>Penyajian data.</strong> Mengubah kumpulan angka atau kategori menjadi tabel dan diagram agar susunannya mudah dibaca. Bentuk yang dibahas meliputi tabel, diagram batang, diagram garis, dan diagram lingkaran.</li>
<li><strong>Ukuran pemusatan.</strong> Menentukan nilai yang dapat mewakili bagian tengah atau nilai yang paling sering muncul. Ukuran utamanya adalah mean, median, dan modus.</li>
<li><strong>Ukuran penyebaran.</strong> Melihat seberapa jauh data tersebar. Pembahasan dasarnya mencakup jangkauan dan kuartil, termasuk jangkauan interkuartil.</li>
<li><strong>Interpretasi data.</strong> Membaca pola, membandingkan kelompok, menilai apakah sebuah pernyataan didukung oleh data, dan menyusun kesimpulan yang tidak melampaui bukti.</li>
</ol>
<p>Keempat kelompok tersebut tidak sebaiknya dipelajari sebagai bagian yang terpisah. Diagram membantu melihat pola, ukuran pemusatan merangkum nilai, ukuran penyebaran menunjukkan variasinya, dan interpretasi menghubungkan semua hasil itu dengan pertanyaan awal.</p>

<h4>Data, variabel, populasi, dan sampel</h4>
<p><strong>Data</strong> adalah catatan hasil pengamatan atau pengukuran. Satu catatan disebut pengamatan. Hal yang dicatat disebut <strong>variabel</strong>. Jika sebuah survei mencatat waktu belajar setiap siswa, variabelnya adalah waktu belajar dan setiap siswa yang disurvei memberikan satu pengamatan.</p>
<p>Variabel dapat berupa kategori atau angka. Data kategorikal menyatakan kelompok atau jenis, misalnya jenis kendaraan, pilihan ekstrakurikuler, atau metode pembayaran. Data numerik menyatakan jumlah atau ukuran yang dapat dihitung. Data numerik dapat bersifat diskrit, seperti jumlah buku, atau kontinu, seperti waktu dan panjang yang dapat diukur dengan tingkat ketelitian berbeda.</p>
<p>Pembedaan ini berpengaruh pada cara data diringkas. Rata-rata waktu belajar dapat dihitung karena waktunya dinyatakan dengan angka. Sebaliknya, menghitung rata-rata jenis kendaraan tidak memiliki arti matematis. Untuk data kategori, kita biasanya membandingkan frekuensi atau persentase setiap kategori.</p>
<p><strong>Populasi</strong> adalah seluruh kelompok yang menjadi sasaran penelitian. <strong>Sampel</strong> adalah sebagian anggota populasi yang benar-benar diamati. Jika ingin mengetahui kebiasaan membaca siswa di sebuah sekolah, populasi dapat mencakup seluruh siswa sekolah tersebut. Beberapa siswa yang dipilih untuk mengisi survei menjadi sampelnya.</p>
<p>Mengamati setiap anggota populasi disebut sensus. Cara ini dapat memberi gambaran lengkap, tetapi tidak selalu praktis karena memerlukan waktu dan biaya. Sampel sering digunakan agar pengumpulan data lebih memungkinkan. Agar hasilnya dapat menggambarkan populasi, pemilihan sampel harus dilakukan dengan cara yang masuk akal dan tidak hanya mengambil orang yang paling mudah ditemui.</p>
<p>Sampel yang besar belum tentu mewakili populasi jika cara memilihnya keliru. Misalnya, survei tentang kebiasaan belajar yang hanya dibagikan kepada siswa yang mengikuti bimbingan belajar dapat menghasilkan gambaran yang berbeda dari seluruh siswa. Keadaan ketika cara pengambilan data membuat sebagian kelompok lebih mungkin terpilih disebut <strong>bias</strong>. Karena itu, laporan yang baik perlu menjelaskan dari siapa data dikumpulkan dan bagaimana pemilihannya dilakukan.</p>

<h4>Mengumpulkan dan merapikan data</h4>
<p>Pengumpulan data dimulai dengan merumuskan pertanyaan yang dapat dijawab melalui pengamatan. Setelah itu, tentukan siapa yang akan diamati, variabel apa yang dicatat, satuan yang digunakan, dan rentang waktu pengamatan. Pertanyaan “berapa lama kamu belajar?” masih terlalu terbuka jika tidak dijelaskan apakah yang dimaksud per hari, per minggu, atau hanya waktu belajar di luar sekolah.</p>
<p>Data dapat diperoleh secara langsung, misalnya melalui pengukuran, pengamatan, wawancara, atau kuesioner. Data juga dapat berasal dari catatan yang sudah tersedia, seperti laporan resmi atau hasil pencatatan sebelumnya. Apa pun sumbernya, periksa apakah data tersebut sesuai dengan pertanyaan, memiliki satuan yang jelas, dan dikumpulkan pada periode yang relevan.</p>
<p>Setelah terkumpul, data perlu diperiksa. Perhatikan nilai yang kosong, catatan ganda, salah ketik, satuan yang tidak konsisten, dan angka yang tidak mungkin menurut konteks. Jika waktu belajar dicatat dalam jam pada sebagian jawaban dan menit pada jawaban lain, satuannya harus disamakan sebelum dihitung. Nilai yang tampak jauh berbeda juga perlu diperiksa, bukan langsung dihapus.</p>
<p>Untuk kumpulan data yang kecil, nilai dapat ditulis berurutan dari yang terkecil ke terbesar. Untuk data yang lebih banyak, tabel frekuensi membantu meringkas jumlah kemunculan setiap nilai atau kategori. <strong>Frekuensi</strong> adalah banyaknya pengamatan yang masuk ke suatu nilai atau kelompok.</p>
<table>
<thead><tr><th>Waktu belajar per minggu</th><th>Frekuensi</th><th>Frekuensi relatif</th></tr></thead>
<tbody>
<tr><td>2 jam</td><td>1</td><td>10%</td></tr>
<tr><td>3 jam</td><td>2</td><td>20%</td></tr>
<tr><td>4 jam</td><td>3</td><td>30%</td></tr>
<tr><td>5 jam</td><td>2</td><td>20%</td></tr>
<tr><td>6 jam</td><td>1</td><td>10%</td></tr>
<tr><td>10 jam</td><td>1</td><td>10%</td></tr>
<tr><th>Jumlah</th><th>10</th><th>100%</th></tr>
</tbody>
</table>
<p>Tabel tersebut menggunakan sepuluh pengamatan contoh. Frekuensi relatif menyatakan bagian setiap kelompok terhadap seluruh data. Nilainya diperoleh dengan membagi frekuensi kelompok dengan jumlah pengamatan, kemudian mengalikannya dengan $100\%$. Karena seluruh pengamatan harus terhitung, jumlah frekuensi relatif pada tabel lengkap adalah $100\%$.</p>
<p>Jika rentang nilai sangat lebar, beberapa nilai dapat dikelompokkan ke dalam interval. Misalnya, waktu dapat disajikan dalam kelompok 0–2 jam, lebih dari 2–4 jam, dan seterusnya. Pengelompokan membuat tabel lebih ringkas, tetapi sebagian rincian nilai asli tidak lagi terlihat. Batas interval harus dibuat konsisten agar setiap pengamatan hanya masuk ke satu kelompok.</p>

<h4>Menyajikan data dengan tabel dan diagram</h4>
<p>Tabel cocok ketika pembaca perlu melihat angka secara tepat. Diagram lebih membantu ketika tujuan utamanya membandingkan kategori, melihat perubahan dari waktu ke waktu, atau memahami bagian terhadap keseluruhan. Tidak ada satu jenis diagram yang paling baik untuk semua data. Bentuk penyajian harus mengikuti jenis variabel dan pertanyaan yang ingin dijawab.</p>
<p><strong>Diagram batang</strong> digunakan untuk membandingkan jumlah atau frekuensi antarkategori. Setiap kategori memiliki batang terpisah dan panjang atau tinggi batang menunjukkan nilainya. Jarak antarbarnya membantu menegaskan bahwa kategori yang dibandingkan berbeda satu sama lain.</p>
<p><strong>Diagram garis</strong> tepat untuk memperlihatkan perubahan menurut urutan waktu, misalnya jumlah pengunjung setiap bulan atau suhu setiap jam. Titik-titik pengamatan dihubungkan untuk menunjukkan arah perubahan. Garis penghubung tidak berarti bahwa setiap nilai di antara dua pengamatan benar-benar sudah diukur; garis hanya membantu membaca kecenderungan.</p>
<p><strong>Diagram lingkaran</strong> menunjukkan bagian dari satu keseluruhan. Setiap sektor mewakili proporsi kategori terhadap jumlah total. Karena seluruh lingkaran menyatakan $100\%$, kategori yang ditampilkan harus saling terpisah dan mencakup keseluruhan yang sedang dibahas. Besar sudut sektor dapat dihitung dengan:</p>
<p>$\text{Sudut sektor}=\frac{\text{frekuensi kategori}}{\text{jumlah seluruh data}}\times360^\circ.$</p>
<p>Diagram lingkaran kurang sesuai jika kategori terlalu banyak atau nilainya hampir sama, karena perbedaan antarsektor menjadi sulit dibandingkan. Dalam keadaan seperti itu, diagram batang biasanya lebih mudah dibaca.</p>
<p>Untuk contoh waktu belajar pada tabel sebelumnya, frekuensi tertinggi berada pada kelompok 4 jam. Diagram batang berikut memperlihatkan berapa kali setiap nilai muncul. Angka pada sumbu mendatar menunjukkan waktu belajar, sedangkan tinggi batang menunjukkan frekuensinya.</p>
<figure style="margin:18px 0 20px">
<svg viewBox="0 0 420 270" role="img" aria-label="Diagram batang frekuensi waktu belajar: 2 jam satu siswa, 3 jam dua siswa, 4 jam tiga siswa, 5 jam dua siswa, 6 jam satu siswa, dan 10 jam satu siswa" style="display:block;width:100%;height:auto">
<g stroke="#e5e1da" stroke-width="1">
<path d="M42 214H400 M42 160H400 M42 106H400 M42 52H400"/>
</g>
<g stroke="#5c5a54" stroke-width="1.4" fill="none">
<path d="M42 30V214H402"/>
</g>
<g fill="#625f58" font-family="Arial,sans-serif" font-size="13" text-anchor="end">
<text x="34" y="218">0</text><text x="34" y="164">1</text><text x="34" y="110">2</text><text x="34" y="56">3</text>
</g>
<g fill="#537b61">
<rect x="60" y="160" width="34" height="54" rx="2"/>
<rect x="116" y="106" width="34" height="108" rx="2"/>
<rect x="172" y="52" width="34" height="162" rx="2"/>
<rect x="228" y="106" width="34" height="108" rx="2"/>
<rect x="284" y="160" width="34" height="54" rx="2"/>
<rect x="340" y="160" width="34" height="54" rx="2"/>
</g>
<g fill="#34332f" font-family="Arial,sans-serif" font-size="13" text-anchor="middle">
<text x="77" y="151">1</text><text x="133" y="97">2</text><text x="189" y="43">3</text><text x="245" y="97">2</text><text x="301" y="151">1</text><text x="357" y="151">1</text>
<text x="77" y="236">2</text><text x="133" y="236">3</text><text x="189" y="236">4</text><text x="245" y="236">5</text><text x="301" y="236">6</text><text x="357" y="236">10</text>
</g>
<g fill="#625f58" font-family="Arial,sans-serif" font-size="12">
<text x="218" y="260" text-anchor="middle">Waktu belajar per minggu (jam)</text>
<text x="13" y="125" text-anchor="middle" transform="rotate(-90 13 125)">Frekuensi</text>
</g>
</svg>
<figcaption>Diagram batang dari data contoh. Frekuensi tertinggi adalah 3 pengamatan pada waktu belajar 4 jam per minggu.</figcaption>
</figure>
<p>Diagram batang perlu dibedakan dari <strong>histogram</strong>. Diagram batang biasanya membandingkan kategori yang terpisah, sehingga batangnya memiliki jarak. Histogram digunakan untuk melihat sebaran data numerik yang dikelompokkan ke dalam interval; batangnya saling berdempetan karena interval tersebut berurutan pada satu skala ukuran.</p>
<p>Beberapa penyajian lain juga berguna. Diagram titik memperlihatkan setiap pengamatan sebagai titik dan cocok untuk kumpulan data kecil. Diagram kotak atau <em>box plot</em> merangkum letak data melalui kuartil dan membantu membandingkan sebaran. Diagram pencar menempatkan pasangan nilai dua variabel numerik untuk melihat apakah keduanya cenderung berubah bersama. Pemilihan bentuk tersebut bergantung pada jenis data dan pertanyaan yang sedang diperiksa.</p>

<h4>Ukuran pemusatan: mean, median, dan modus</h4>
<p>Ukuran pemusatan merangkum sekumpulan data dengan satu nilai yang menggambarkan bagian tengah atau nilai yang paling sering muncul. Tiga ukuran yang paling umum adalah mean, median, dan modus. Ketiganya tidak selalu menghasilkan angka yang sama karena masing-masing melihat data dari sudut yang berbeda.</p>
<p><strong>Mean</strong> atau rata-rata hitung diperoleh dengan menjumlahkan seluruh nilai, lalu membaginya dengan banyaknya pengamatan. Jika data ditulis sebagai $x_1,x_2,\ldots,x_n$, rumusnya adalah:</p>
<p>$\bar{x}=\frac{x_1+x_2+\cdots+x_n}{n}=\frac{\sum x_i}{n}.$</p>
<p>Untuk sepuluh waktu belajar pada contoh sebelumnya, jumlah seluruhnya adalah $2+3+3+4+4+4+5+5+6+10=46$ jam. Maka mean-nya:</p>
<p>$\bar{x}=\frac{46}{10}=4{,}6\text{ jam}.$</p>
<p>Artinya, jumlah waktu belajar seluruh pengamatan jika dibagi sama rata akan menghasilkan 4,6 jam per orang. Nilai tersebut tidak berarti ada seseorang yang benar-benar belajar tepat 4,6 jam. Mean adalah hasil peringkasan, bukan selalu salah satu nilai yang muncul di dalam data.</p>
<p>Jika data disajikan dalam tabel frekuensi, mean dapat dihitung dengan mengalikan setiap nilai dengan frekuensinya. Jumlah hasil perkalian tersebut kemudian dibagi jumlah seluruh frekuensi:</p>
<p>$\bar{x}=\frac{\sum f_i x_i}{\sum f_i}.$</p>
<p>Di sini $f_i$ menyatakan frekuensi dan $x_i$ menyatakan nilai yang bersesuaian. Cara ini memberi hasil yang sama seperti menjumlahkan semua pengamatan satu per satu, selama tabel frekuensi memuat data yang sama dan tidak kehilangan rincian melalui pengelompokan interval.</p>
<p><strong>Median</strong> adalah nilai tengah setelah data diurutkan dari yang terkecil ke terbesar. Jika jumlah pengamatan ganjil, median berada pada satu posisi tengah. Jika jumlahnya genap, median diperoleh dari rata-rata dua nilai yang berada di tengah. Karena memperhatikan urutan, median tidak berubah terlalu jauh hanya karena satu nilai yang sangat besar atau sangat kecil.</p>
<p>Data waktu belajar yang sudah diurutkan adalah $2,3,3,4,4,4,5,5,6,10$. Karena ada sepuluh pengamatan, dua nilai tengah berada pada posisi kelima dan keenam. Keduanya sama-sama $4$, sehingga mediannya adalah $\frac{4+4}{2}=4$ jam.</p>
<p><strong>Modus</strong> adalah nilai atau kategori yang paling sering muncul. Pada data tersebut, nilai $4$ muncul tiga kali, lebih banyak daripada nilai lainnya. Jadi modusnya adalah $4$ jam. Suatu kumpulan data dapat memiliki satu modus, lebih dari satu modus, atau tidak memiliki modus yang menonjol jika seluruh nilai muncul dengan frekuensi sama.</p>
<p>Mean, median, dan modus sebaiknya dipilih berdasarkan bentuk data. Mean menggunakan semua nilai sehingga peka terhadap nilai ekstrem. Median lebih tahan terhadap nilai yang sangat jauh dari sebagian besar data. Modus berguna untuk menemukan nilai yang paling sering muncul dan dapat digunakan pada data kategori yang tidak dapat dirata-ratakan.</p>

<h4>Ukuran penyebaran: jangkauan dan kuartil</h4>
<p>Ukuran pemusatan belum menjelaskan apakah data berkumpul rapat atau tersebar jauh. Dua kelompok dapat memiliki mean dan median yang sama, tetapi variasi nilainya berbeda. Ukuran penyebaran digunakan untuk melengkapi informasi tersebut.</p>
<p><strong>Jangkauan</strong> adalah selisih antara nilai terbesar dan nilai terkecil:</p>
<p>$R=x_{\text{maks}}-x_{\text{min}}.$</p>
<p>Pada data waktu belajar, nilai terbesar adalah $10$ jam dan nilai terkecil adalah $2$ jam. Jangkauannya $10-2=8$ jam. Jangkauan mudah dihitung, tetapi hanya menggunakan dua nilai ujung. Perubahan pada salah satu nilai ekstrem dapat mengubah jangkauan secara besar meskipun sebagian besar data tetap sama.</p>
<p><strong>Kuartil</strong> membagi data yang sudah diurutkan menjadi empat bagian yang kira-kira sama banyak. Kuartil pertama ($Q_1$) menunjukkan batas sekitar seperempat bagian bawah data. Kuartil kedua ($Q_2$) adalah median. Kuartil ketiga ($Q_3$) menunjukkan batas sekitar tiga perempat bagian data. Sebelum menentukan kuartil, urutkan data terlebih dahulu.</p>
<p>Salah satu cara yang umum digunakan untuk data berjumlah genap adalah membagi data menjadi dua bagian sama banyak. $Q_1$ merupakan median bagian bawah, sedangkan $Q_3$ merupakan median bagian atas. Untuk data $2,3,3,4,4,4,5,5,6,10$, bagian bawahnya adalah $2,3,3,4,4$ dan bagian atasnya adalah $4,5,5,6,10$. Maka $Q_1=3$, median $=4$, dan $Q_3=5$.</p>
<p>Jangkauan interkuartil atau <strong>IQR</strong> mengukur lebar bagian tengah data yang mencakup sekitar 50% pengamatan:</p>
<p>$IQR=Q_3-Q_1.$</p>
<p>Pada contoh tersebut, $IQR=5-3=2$ jam. Artinya, jarak antara kuartil pertama dan kuartil ketiga adalah 2 jam. Berbeda dari jangkauan, IQR tidak ditentukan langsung oleh nilai terkecil dan terbesar sehingga lebih tahan terhadap satu nilai ekstrem.</p>
<p>Ada beberapa konvensi untuk menentukan kuartil, terutama ketika jumlah data ganjil atau ketika posisi kuartil jatuh di antara dua pengamatan. Karena itu, ikuti metode yang dinyatakan dalam soal atau buku yang digunakan. Jangan mencampur dua metode dalam satu perhitungan.</p>
<p>Kuartil dapat ditampilkan melalui diagram kotak. Bagian kotak membentang dari $Q_1$ sampai $Q_3$, garis di dalam kotak menunjukkan median, dan garis di luar kotak menunjukkan jangkauan nilai yang ditampilkan oleh metode diagram tersebut. Pada sebagian box plot, nilai yang sangat jauh ditandai sebagai titik tersendiri, bukan disatukan ke ujung garis.</p>
<p>Nilai yang jauh berbeda dari sebagian besar data sering disebut <strong>pencilan</strong> atau <em>outlier</em>. Salah satu aturan pemeriksaan menggunakan batas $Q_1-1{,}5\times IQR$ dan $Q_3+1{,}5\times IQR$. Nilai di luar batas tersebut dapat ditandai sebagai calon pencilan. Pada contoh ini, batas atasnya adalah $5+1{,}5(2)=8$ jam, sehingga nilai $10$ jam perlu diperiksa lebih lanjut.</p>
<p>Calon pencilan tidak otomatis salah dan tidak boleh langsung dihapus. Nilai itu mungkin berasal dari kesalahan pencatatan, tetapi mungkin juga menunjukkan keadaan yang memang berbeda. Periksa sumbernya dan alasan kemunculannya sebelum memutuskan bagaimana nilai tersebut diperlakukan.</p>

<h4>Membaca pola dan menafsirkan hasil</h4>
<p>Analisis tidak berhenti setelah rumus menghasilkan angka. Hasil perlu dikembalikan ke pertanyaan awal. Jika mean waktu belajar adalah 4,6 jam per minggu, jelaskan kelompok yang diamati, periode pengukurannya, dan apa arti rata-rata tersebut. Tanpa konteks itu, angka 4,6 hanya menjadi nilai yang sulit ditafsirkan.</p>
<p>Perhatikan bentuk sebaran data. Jika nilai terkumpul di sekitar bagian tengah dan kedua sisinya relatif seimbang, distribusinya dapat disebut kurang lebih simetris. Jika sebagian besar nilai berada di bagian rendah tetapi ada beberapa nilai yang jauh lebih tinggi, distribusinya memiliki ekor ke kanan. Sebaliknya, jika ekornya memanjang ke kiri, distribusinya menceng ke kiri. Bentuk distribusi membantu menjelaskan mengapa mean dan median dapat berbeda.</p>
<p>Perbandingan dua kelompok sebaiknya tidak hanya mengandalkan satu ukuran. Misalnya, kelompok A memiliki data $3,3,4,4,4,5,5$, sedangkan kelompok B memiliki data $1,2,4,4,4,6,7$. Keduanya memiliki mean $4$, median $4$, dan modus $4$. Namun jangkauan kelompok A adalah $2$, sedangkan kelompok B adalah $6$. Jadi, pusat kedua kelompok sama menurut tiga ukuran tersebut, tetapi data kelompok B lebih tersebar.</p>
<p>Ketika membandingkan diagram, periksa skala sumbu dan satuannya. Diagram batang yang sumbu vertikalnya dimulai dari angka selain nol dapat membuat perbedaan tampak lebih besar daripada keadaan sebenarnya. Lebar interval histogram juga memengaruhi bentuk yang terlihat. Judul, label, sumber, dan periode data perlu dibaca sebelum menarik kesimpulan.</p>
<p>Jika dua variabel numerik diamati bersama, diagram pencar dapat membantu melihat apakah keduanya cenderung bergerak searah atau berlawanan. Pola seperti itu disebut asosiasi. Namun, adanya asosiasi tidak dengan sendirinya membuktikan bahwa perubahan pada satu variabel menyebabkan perubahan pada variabel lain. Bisa saja ada faktor ketiga yang memengaruhi keduanya, atau hubungan yang terlihat muncul karena cara data dipilih.</p>
<p>Kesimpulan yang baik membedakan hal yang benar-benar terlihat dari dugaan yang belum diuji. Gunakan kalimat seperti “pada data yang diamati, kelompok A memiliki median lebih tinggi” ketika itulah yang didukung data. Hindari mengubahnya menjadi pernyataan tentang seluruh populasi jika sampel belum mewakili populasi tersebut.</p>

<h4>Contoh membaca satu kumpulan data secara utuh</h4>
<p>Sebuah catatan pembelajaran memuat waktu belajar sepuluh siswa selama satu minggu: $2,3,3,4,4,4,5,5,6,10$ jam. Pertanyaannya adalah bagaimana menggambarkan kebiasaan belajar kelompok tersebut, bukan menilai apakah setiap siswa sudah belajar cukup lama.</p>
<p>Pertama, data diurutkan dan diperiksa. Tidak ada nilai yang berada di luar konteks satuan jam. Jumlah pengamatan adalah sepuluh. Tabel frekuensi menunjukkan bahwa nilai yang paling banyak muncul adalah 4 jam, sedangkan hanya satu pengamatan berada pada 10 jam.</p>
<p>Kedua, ukuran pemusatan dihitung. Mean-nya 4,6 jam, median 4 jam, dan modus 4 jam. Perbedaan mean dan median terjadi karena nilai 10 jam menarik rata-rata ke arah yang lebih tinggi. Karena itu, median dapat menjadi gambaran yang lebih mewakili bagian tengah kelompok ini, sementara mean tetap berguna untuk menggambarkan jumlah waktu secara keseluruhan jika dibagi rata.</p>
<p>Ketiga, penyebaran diperiksa. Jangkauannya 8 jam, sedangkan IQR-nya 2 jam. Artinya, nilai ujung berjauhan, tetapi separuh bagian tengah data berada dalam rentang yang relatif sempit. Nilai 10 jam juga melewati batas atas pemeriksaan pencilan berbasis IQR, sehingga sumbernya patut diperiksa. Nilai itu tidak boleh dihapus hanya karena berbeda dari yang lain.</p>
<p>Kesimpulan yang wajar adalah: pada sepuluh pengamatan contoh ini, waktu belajar paling sering tercatat 4 jam per minggu. Nilai tengahnya 4 jam, sedangkan rata-ratanya 4,6 jam karena ada satu catatan yang lebih tinggi. Sebagian besar nilai berada di sekitar 3–5 jam, tetapi terdapat satu catatan 10 jam yang perlu diperiksa. Kesimpulan tersebut hanya menggambarkan sepuluh pengamatan ini; belum cukup untuk menyatakan kebiasaan seluruh siswa di sekolah.</p>
<p>Contoh ini memperlihatkan mengapa analisis data menggunakan beberapa alat sekaligus. Tabel memperlihatkan frekuensi, diagram membantu melihat pola, ukuran pemusatan merangkum nilai tipikal, ukuran penyebaran menjelaskan variasi, dan interpretasi menghubungkan hasil dengan batas data yang tersedia.</p>

<h4>Kesalahan yang perlu dihindari</h4>
<ul>
<li><strong>Menghitung sebelum memeriksa data.</strong> Salah ketik, data ganda, dan satuan yang berbeda dapat menghasilkan kesimpulan keliru meskipun operasi hitungnya benar.</li>
<li><strong>Menganggap mean selalu paling mewakili.</strong> Nilai ekstrem dapat menarik mean menjauh dari sebagian besar data. Bandingkan dengan median dan bentuk distribusinya.</li>
<li><strong>Mengabaikan penyebaran.</strong> Dua kelompok dengan rata-rata sama belum tentu memiliki pola yang sama. Periksa jangkauan atau kuartil ketika variasi penting.</li>
<li><strong>Menggunakan diagram yang tidak sesuai.</strong> Diagram lingkaran bukan pilihan yang baik untuk data yang kategorinya tumpang tindih; diagram garis bukan pilihan utama untuk kategori tanpa urutan waktu.</li>
<li><strong>Membaca grafik tanpa memeriksa skala.</strong> Titik awal sumbu, jarak antarinterval, satuan, dan periode pengamatan dapat mengubah cara pembaca melihat perbedaan.</li>
<li><strong>Menyamakan hubungan dengan sebab-akibat.</strong> Dua variabel yang bergerak bersama belum tentu berarti salah satunya menyebabkan yang lain.</li>
<li><strong>Menghapus pencilan tanpa penyelidikan.</strong> Nilai yang tidak biasa bisa menjadi kesalahan, tetapi juga bisa memuat informasi penting.</li>
</ul>

<h4>Inti materi</h4>
<p>Analisis data dan statistika membantu mengubah pengamatan menjadi informasi yang dapat digunakan untuk memahami suatu persoalan. Prosesnya dimulai dengan pertanyaan yang jelas, pengumpulan data yang tepat, pemeriksaan dan penyusunan data, lalu pemilihan tabel, diagram, serta ukuran statistik yang sesuai. Mean, median, dan modus merangkum pemusatan; jangkauan dan kuartil menjelaskan penyebaran; sedangkan interpretasi memastikan hasil dibaca sesuai konteks dan keterbatasannya. Tujuan akhirnya bukan sekadar memperoleh angka, melainkan membuat kesimpulan yang masuk akal dan benar-benar didukung oleh data.</p>

`,
    'pk.peluang-dan-kombinatorika': String.raw`<p>Dalam sebuah percobaan, hasil yang muncul belum tentu dapat diketahui sebelum percobaan dilakukan. Namun, ketidakpastian itu tidak selalu berarti bahwa semua hasil sama mungkin. Matematika menyediakan cara untuk menggambarkan kemungkinan hasil, menghitung peluang suatu kejadian, dan menentukan banyaknya susunan atau pilihan yang dapat dibentuk.</p>

<p>Dua gagasan utama dalam rumpun ini adalah <strong>peluang</strong> dan <strong>kombinatorika</strong>. Peluang mengukur kemungkinan suatu kejadian. Kombinatorika mempelajari cara menghitung banyaknya kemungkinan tanpa harus menuliskan semuanya satu per satu. Keduanya saling berkaitan: pencacahan dapat digunakan untuk menentukan banyaknya hasil yang memenuhi suatu kejadian, sedangkan peluang membandingkannya dengan seluruh hasil yang mungkin.</p>

<h4>Percobaan acak, hasil, dan ruang sampel</h4>
<p><strong>Percobaan acak</strong> adalah kegiatan yang hasil akhirnya belum dapat dipastikan sebelum dilakukan, meskipun kemungkinan hasilnya dapat ditentukan. Melempar sebuah keping uang logam dan mengamati sisi yang muncul merupakan contoh percobaan acak. Sebaliknya, menghitung $2+3$ bukan percobaan acak karena hasilnya selalu $5$.</p>
<p>Setiap hasil yang mungkin dari suatu percobaan disebut <strong>hasil percobaan</strong> atau <em>outcome</em>. Himpunan yang memuat seluruh hasil yang mungkin disebut <strong>ruang sampel</strong> dan biasanya dilambangkan dengan $S$. Anggota ruang sampel disebut <strong>titik sampel</strong>. Istilah titik sampel tidak berarti titik pada bidang koordinat; istilah ini hanya menyatakan satu hasil yang mungkin.</p>
<p>Misalnya, sebuah keping uang logam memiliki dua sisi yang diberi lambang $A$ dan $B$. Jika keping dilempar satu kali, ruang sampelnya adalah:</p>
<p>$S=\{A,B\}.$</p>
<p>Jika dua keping yang dapat dibedakan dilempar bersama, setiap hasil perlu mencatat sisi pada keping pertama dan keping kedua. Ruang sampelnya adalah:</p>
<p>$S=\{(A,A),(A,B),(B,A),(B,B)\}.$</p>
<p>Pasangan $(A,B)$ berbeda dari $(B,A)$ karena urutan keping yang diamati berbeda. Menentukan apakah dua hasil perlu dibedakan merupakan bagian penting ketika menyusun ruang sampel. Jika dua objek dapat dibedakan, hasil yang tertukar posisinya dapat menjadi dua titik sampel yang berbeda.</p>
<p>Banyak anggota ruang sampel ditulis $n(S)$. Pada contoh dua keping, terdapat empat titik sampel sehingga $n(S)=4$. Ruang sampel harus memuat seluruh hasil yang mungkin dan tidak boleh menghitung satu hasil yang sama lebih dari satu kali.</p>

<h4>Kejadian sebagai bagian dari ruang sampel</h4>
<p><strong>Kejadian</strong> adalah himpunan bagian dari ruang sampel. Artinya, sebuah kejadian terdiri atas satu atau beberapa titik sampel yang memenuhi kondisi tertentu. Kejadian biasanya dilambangkan dengan huruf kapital, seperti $A$ atau $B$.</p>
<p>Pada percobaan melempar satu keping dengan ruang sampel $S=\{A,B\}$, misalkan kejadian $K$ adalah munculnya sisi $A$. Maka $K=\{A\}$. Kejadian yang memuat seluruh ruang sampel disebut kejadian pasti, sedangkan kejadian yang tidak mempunyai anggota disebut kejadian mustahil dan ditulis sebagai himpunan kosong, $\varnothing$.</p>
<p>Untuk ruang sampel yang lebih besar, kejadian dapat memuat beberapa hasil. Misalnya, sebuah bilangan dipilih secara acak dari himpunan $S=\{1,2,3,4,5,6\}$. Kejadian $G$ berupa terpilihnya bilangan genap adalah $G=\{2,4,6\}$. Banyak titik sampel yang termasuk kejadian tersebut adalah $n(G)=3$.</p>
<p>Notasi himpunan membantu memeriksa hubungan antarkejadian. Irisan $A\cap B$ memuat hasil yang menjadi anggota kejadian $A$ sekaligus $B$. Gabungan $A\cup B$ memuat hasil yang termasuk $A$, termasuk $B$, atau keduanya. Komplemen $A^c$ memuat semua hasil dalam ruang sampel yang tidak termasuk kejadian $A$.</p>

<h4>Pengertian dan nilai peluang</h4>
<p><strong>Peluang</strong> adalah ukuran numerik untuk menyatakan seberapa mungkin suatu kejadian terjadi dalam model percobaan. Peluang suatu kejadian $A$ ditulis $P(A)$. Nilainya selalu berada di antara $0$ dan $1$, termasuk kedua batas tersebut:</p>
<p>$0\leq P(A)\leq 1.$</p>
<p>Peluang $0$ menyatakan kejadian mustahil, sedangkan peluang $1$ menyatakan kejadian pasti. Nilai di antara keduanya menunjukkan tingkat kemungkinan yang berbeda. Semakin dekat peluang ke $1$, semakin besar kemungkinan kejadian menurut model yang digunakan.</p>
<p>Perlu dibedakan antara <strong>kemungkinan suatu hasil</strong> dan <strong>keyakinan bahwa hasil itu akan muncul pada satu percobaan tertentu</strong>. Peluang tidak menjamin hasil pada satu percobaan. Kejadian dengan peluang besar tetap mungkin tidak muncul, sedangkan kejadian berpeluang kecil tetap dapat terjadi.</p>
<p>Untuk setiap ruang sampel, peluang seluruh hasil harus berjumlah $1$. Hal ini karena satu dari hasil yang mungkin pasti terjadi ketika percobaan dilakukan. Dalam model peluang, aturan dasar ini ditulis $P(S)=1$, sedangkan peluang kejadian mustahil adalah $P(\varnothing)=0$.</p>

<h4>Peluang teoretis pada hasil yang sama mungkin</h4>
<p>Jika semua titik sampel memiliki peluang yang sama, peluang suatu kejadian dapat dihitung dengan membandingkan banyak titik sampel yang memenuhi kejadian dengan banyak seluruh titik sampel. Untuk kejadian $A$ pada ruang sampel berhingga yang seluruh hasilnya sama mungkin:</p>
<p>$P(A)=\frac{n(A)}{n(S)}.$</p>
<p>Rumus tersebut hanya dapat digunakan langsung ketika setiap titik sampel memang sama mungkin. Kesamaan bentuk atau jumlah hasil saja tidak cukup untuk menjamin kesamaan peluang; model percobaannya harus mendukung asumsi tersebut.</p>
<p>Misalkan satu bilangan dipilih secara acak dan dengan peluang sama dari $S=\{1,2,3,4,5,6\}$. Kejadian $A$ adalah terpilihnya bilangan genap, yaitu $A=\{2,4,6\}$. Karena terdapat tiga hasil yang memenuhi kejadian dari enam hasil yang mungkin, diperoleh:</p>
<p>$P(A)=\frac{n(A)}{n(S)}=\frac{3}{6}=\frac12.$</p>
<p>Peluang tersebut dapat dibaca sebagai satu per dua. Dalam jangka panjang, jika percobaan dilakukan berulang kali dengan kondisi yang sama, frekuensi relatif hasil genap cenderung mendekati nilai tersebut. Namun, pada sejumlah percobaan yang terbatas, perbandingan hasil genap dan ganjil tidak harus tepat sama.</p>
<p>Contoh lain menggunakan dua keping yang dapat dibedakan. Ruang sampelnya memiliki empat titik sampel. Kejadian muncul tepat satu sisi $A$ adalah $\{(A,B),(B,A)\}$. Jika keempat hasil sama mungkin, peluang kejadian tersebut adalah $2/4=1/2$. Menuliskan ruang sampel secara lengkap membantu menghindari kekeliruan karena $(A,B)$ dan $(B,A)$ merupakan hasil yang berbeda.</p>

<h4>Peluang komplemen</h4>
<p>Untuk setiap kejadian $A$, terdapat kejadian yang memuat semua hasil yang tidak termasuk $A$. Kejadian tersebut disebut <strong>komplemen</strong> dari $A$ dan dilambangkan $A^c$. Kejadian $A$ dan komplemennya tidak memiliki hasil yang sama, serta gabungannya mencakup seluruh ruang sampel.</p>
<p>Karena salah satu dari $A$ atau $A^c$ pasti terjadi, jumlah peluang keduanya adalah $1$:</p>
<p>$P(A)+P(A^c)=1.$</p>
<p>Dengan memindahkan salah satu suku, diperoleh aturan peluang komplemen:</p>
<p>$P(A^c)=1-P(A).$</p>
<p>Aturan ini berguna ketika menghitung peluang suatu kejadian secara langsung lebih rumit dibandingkan menghitung peluang bahwa kejadian itu tidak terjadi. Misalnya, jika peluang suatu kondisi adalah $0{,}35$, peluang kondisi tersebut tidak terjadi adalah $1-0{,}35=0{,}65$.</p>
<p>Perhatikan kata yang digunakan pada soal. “Tidak lebih dari dua” berarti paling banyak dua, sedangkan komplemennya adalah lebih dari dua. “Setidaknya satu” berarti satu atau lebih; komplemennya adalah tidak ada satu pun. Menentukan kejadian komplemen secara tepat sering menjadi langkah terpenting sebelum menggunakan rumus.</p>

<h4>Peluang teoretis, peluang empiris, dan frekuensi relatif</h4>
<p>Peluang dapat ditentukan melalui model matematis atau diamati dari hasil percobaan. <strong>Peluang teoretis</strong> dihitung berdasarkan asumsi dan struktur model, misalnya semua sisi pada keping yang adil memiliki kemungkinan sama. <strong>Peluang empiris</strong> diperoleh dari hasil pengamatan setelah percobaan dilakukan berulang kali.</p>
<p>Jika suatu kejadian muncul sebanyak $f$ kali dalam $N$ percobaan, frekuensi relatifnya adalah:</p>
<p>$f_r=\frac{f}{N}.$</p>
<p>Dalam konteks percobaan, frekuensi relatif tersebut dapat digunakan sebagai peluang empiris. Misalnya, suatu kejadian muncul $18$ kali dalam $40$ percobaan. Frekuensi relatifnya $18/40=0{,}45$ atau $45\%$. Angka ini menggambarkan proporsi hasil yang benar-benar tercatat pada rangkaian percobaan itu.</p>
<p>Peluang empiris dapat berubah ketika jumlah percobaan bertambah. Hasil pada percobaan awal mungkin berbeda cukup jauh dari peluang teoretis. Ketika jumlah percobaan semakin besar dan kondisi percobaan tetap, frekuensi relatif umumnya cenderung mendekati peluang teoretis. Kedekatan ini merupakan kecenderungan jangka panjang, bukan janji bahwa hasil akan selalu mendekati nilai teoretis pada setiap rangkaian pendek.</p>
<p><strong>Frekuensi harapan</strong> adalah banyaknya kemunculan suatu kejadian yang diperkirakan dalam sejumlah percobaan berdasarkan peluang teoretisnya. Jika peluang kejadian adalah $p$ dan percobaan dilakukan sebanyak $N$ kali dalam kondisi yang sama, frekuensi harapannya:</p>
<p>$F_h=N\times p.$</p>
<p>Jika peluang suatu kejadian adalah $0{,}3$ dan percobaan dilakukan sebanyak $100$ kali, frekuensi harapannya adalah $100\times0{,}3=30$. Nilai $30$ merupakan nilai harapan, bukan jumlah yang wajib muncul. Hasil sebenarnya dapat lebih kecil atau lebih besar.</p>
<p>Perbedaan ketiga istilah ini perlu dijaga. Peluang teoretis berasal dari model, peluang empiris berasal dari pengamatan, sedangkan frekuensi harapan memperkirakan jumlah kemunculan dalam banyak percobaan. Ketiganya berhubungan, tetapi tidak menyatakan hal yang sama.</p>

<h4>Gabungan dua kejadian</h4>
<p>Dalam satu percobaan, pertanyaan dapat melibatkan dua kejadian sekaligus. Gabungan kejadian $A$ dan $B$, ditulis $A\cup B$, berarti hasil yang termasuk $A$ atau $B$, termasuk hasil yang berada pada keduanya. Kata “atau” dalam matematika biasanya bersifat inklusif: hasil yang memenuhi kedua kondisi tetap termasuk gabungan.</p>
<p>Untuk menghitung peluang gabungan, jumlahkan peluang kedua kejadian, kemudian kurangi peluang irisan yang telah terhitung dua kali:</p>
<p>$P(A\cup B)=P(A)+P(B)-P(A\cap B).$</p>
<p>Irisan $A\cap B$ adalah kejadian bahwa $A$ dan $B$ terjadi pada hasil yang sama. Pengurangan diperlukan karena ketika $P(A)$ dan $P(B)$ dijumlahkan, bagian irisan ikut dihitung sekali dari $A$ dan sekali lagi dari $B$. Menguranginya satu kali membuat setiap hasil dalam gabungan dihitung tepat satu kali.</p>
<p>Dua kejadian disebut <strong>saling lepas</strong> jika tidak memiliki titik sampel yang sama. Dalam hal ini $A\cap B=\varnothing$ dan $P(A\cap B)=0$. Rumus gabungannya menjadi lebih sederhana:</p>
<p>$P(A\cup B)=P(A)+P(B).$</p>
<p>Jika dua kejadian dapat terjadi bersamaan, keduanya disebut <strong>tidak saling lepas</strong>. Peluang irisannya tidak nol, sehingga bagian yang bertumpang tindih harus dikurangkan. Menggunakan penjumlahan langsung tanpa mengurangi irisan akan menghasilkan hitungan yang terlalu besar.</p>
<p>Misalkan satu bilangan dipilih sama mungkin dari $S=\{1,2,3,4,5,6\}$. Kejadian $A$ adalah bilangan genap, yaitu $\{2,4,6\}$, sedangkan kejadian $B$ adalah bilangan lebih besar dari $3$, yaitu $\{4,5,6\}$. Irisannya adalah $\{4,6\}$ sehingga $P(A)=3/6$, $P(B)=3/6$, dan $P(A\cap B)=2/6$. Dengan demikian:</p>
<p>$P(A\cup B)=\frac36+\frac36-\frac26=\frac46=\frac23.$</p>
<p>Hasil tersebut sesuai dengan gabungan $A\cup B=\{2,4,5,6\}$, yang memiliki empat anggota. Contoh ini juga menunjukkan bahwa ungkapan “genap atau lebih besar dari tiga” mencakup bilangan yang memenuhi salah satu kondisi maupun keduanya.</p>

<h4>Kaidah pencacahan</h4>
<p>Kadang-kadang ruang sampel memuat terlalu banyak hasil untuk dituliskan satu per satu. <strong>Kaidah pencacahan</strong> menyediakan aturan untuk menentukan banyaknya hasil yang mungkin melalui struktur pilihan atau tahapan. Dengan cara ini, kita dapat menghitung jumlah kemungkinan secara sistematis tanpa mendaftar semuanya.</p>
<p>Ada dua prinsip dasar yang menjadi fondasi: aturan penjumlahan dan aturan perkalian. Keduanya sama-sama menghitung banyak cara, tetapi digunakan pada struktur masalah yang berbeda. Aturan penjumlahan digunakan untuk pilihan alternatif yang terpisah, sedangkan aturan perkalian digunakan ketika suatu proses terdiri atas beberapa tahap yang dilakukan bersama-sama secara berurutan.</p>

<h4>Aturan penjumlahan dalam pencacahan</h4>
<p>Misalkan suatu pilihan dapat dilakukan melalui cara pertama sebanyak $m$ cara atau melalui cara kedua sebanyak $n$ cara. Jika kedua kelompok cara tersebut tidak memiliki hasil yang sama, banyak seluruh pilihan adalah:</p>
<p>$m+n.$</p>
<p>Inilah <strong>aturan penjumlahan</strong>. Syarat pentingnya adalah kedua kelompok pilihan saling terpisah. Jika ada hasil yang tercatat dalam kedua kelompok, hasil tersebut akan dihitung dua kali. Untuk kelompok yang beririsan, banyak anggota gabungannya harus dihitung dengan mengurangi bagian yang sama.</p>
<p>Misalkan tersedia $4$ pilihan pada kelompok $A$ dan $3$ pilihan pada kelompok $B$. Jika seseorang hanya memilih satu pilihan dari salah satu kelompok dan tidak ada pilihan yang sama di antara keduanya, banyak pilihan yang tersedia adalah $4+3=7$. Kata “atau” sering menjadi petunjuk penggunaan aturan penjumlahan, tetapi keputusan akhirnya tetap ditentukan oleh apakah kelompok hasilnya saling terpisah.</p>

<h4>Aturan perkalian dalam pencacahan</h4>
<p>Jika suatu proses terdiri atas beberapa tahap dan setiap hasil pada suatu tahap dapat dilanjutkan dengan sejumlah pilihan pada tahap berikutnya, banyak seluruh rangkaian diperoleh dengan mengalikan banyak pilihan pada setiap tahap. Untuk dua tahap, jika tahap pertama memiliki $m$ pilihan dan setiap pilihan dapat dilanjutkan oleh $n$ pilihan pada tahap kedua, banyak rangkaiannya adalah:</p>
<p>$m\times n.$</p>
<p>Prinsip ini disebut <strong>aturan perkalian</strong> atau prinsip dasar pencacahan. Untuk tiga tahap dengan banyak pilihan masing-masing $m$, $n$, dan $k$, jumlah rangkaiannya adalah $m\times n\times k$. Jika jumlah pilihan pada tahap berikutnya bergantung pada pilihan sebelumnya, gunakan jumlah pilihan yang benar-benar tersedia pada setiap cabang, bukan mengalikan angka yang tidak sesuai.</p>
<p>Misalkan suatu kode terdiri atas dua posisi. Posisi pertama diisi salah satu dari huruf $A$, $B$, atau $C$, sedangkan posisi kedua diisi angka $1$ atau $2$. Setiap huruf dapat dipasangkan dengan kedua angka. Banyak kode yang dapat terbentuk adalah $3\times2=6$, yaitu $A1$, $A2$, $B1$, $B2$, $C1$, dan $C2$.</p>
<figure style="margin:18px 0 20px">
<svg viewBox="0 0 560 250" role="img" aria-label="Diagram pohon pencacahan dua tahap: pilihan A, B, atau C pada tahap pertama, lalu pilihan 1 atau 2 pada tahap kedua, menghasilkan enam pasangan" style="display:block;width:100%;height:auto">
<g fill="none" stroke="#a7a29a" stroke-width="1.6" stroke-linecap="round">
<path d="M88 124L210 42 M88 124L210 124 M88 124L210 206"/>
<path d="M210 42L352 20 M210 42L352 64 M210 124L352 108 M210 124L352 152 M210 206L352 196 M210 206L352 238"/>
</g>
<g fill="#ffffff" stroke="#6f6b63" stroke-width="1.5">
<circle cx="88" cy="124" r="24"/>
<circle cx="210" cy="42" r="19"/><circle cx="210" cy="124" r="19"/><circle cx="210" cy="206" r="19"/>
</g>
<g fill="#20201e" font-family="Arial,sans-serif" font-size="15" text-anchor="middle">
<text x="88" y="129">Mulai</text>
<text x="210" y="47">A</text><text x="210" y="129">B</text><text x="210" y="211">C</text>
</g>
<g fill="#f3f2ee" stroke="#6f6b63" stroke-width="1">
<rect x="350" y="7" width="54" height="26" rx="5"/><rect x="350" y="51" width="54" height="26" rx="5"/>
<rect x="350" y="95" width="54" height="26" rx="5"/><rect x="350" y="139" width="54" height="26" rx="5"/>
<rect x="350" y="183" width="54" height="26" rx="5"/><rect x="350" y="225" width="54" height="22" rx="5"/>
</g>
<g fill="#20201e" font-family="Arial,sans-serif" font-size="14" text-anchor="middle">
<text x="377" y="25">A1</text><text x="377" y="69">A2</text>
<text x="377" y="113">B1</text><text x="377" y="157">B2</text>
<text x="377" y="201">C1</text><text x="377" y="241">C2</text>
</g>
<g fill="#6b6861" font-family="Arial,sans-serif" font-size="12">
<text x="88" y="166" text-anchor="middle">Tahap 1</text>
<text x="210" y="240" text-anchor="middle">Pilihan huruf</text>
<text x="378" y="265" text-anchor="middle">Hasil akhir</text>
</g>
</svg>
<figcaption>Diagram pohon memperlihatkan bahwa setiap pilihan huruf memiliki dua cabang lanjutan. Jumlah hasil akhirnya adalah $3\times2=6$.</figcaption>
</figure>
<p>Diagram pohon membantu memeriksa apakah semua rangkaian sudah dihitung. Setiap jalur dari awal sampai akhir mewakili satu hasil. Jika jumlah cabang pada tahap-tahapnya jelas, aturan perkalian dapat digunakan tanpa harus menuliskan seluruh jalur.</p>

<h4>Faktorial</h4>
<p>Dalam pencacahan susunan, sering muncul perkalian bilangan asli secara berurutan dari suatu bilangan hingga $1$. Bentuk perkalian tersebut ditulis menggunakan <strong>faktorial</strong>. Untuk bilangan bulat nonnegatif $n$:</p>
<p>$n!=n\times(n-1)\times(n-2)\times\cdots\times2\times1.$</p>
<p>Misalnya, $5!=5\times4\times3\times2\times1=120$. Secara khusus, $1!=1$ dan $0!=1$. Nilai $0!$ ditetapkan sama dengan $1$ agar rumus pencacahan tetap konsisten, termasuk ketika tidak ada objek yang dipilih.</p>
<p>Faktorial dapat disederhanakan menggunakan hubungan $n!=n(n-1)!$. Misalnya, $7!=7\times6!$. Dalam pecahan yang memuat faktorial, faktor yang sama dapat dicoret setelah perkalian diuraikan. Cara ini biasanya lebih praktis daripada menghitung faktorial besar secara terpisah.</p>

<h4>Permutasi: susunan yang memperhatikan urutan</h4>
<p><strong>Permutasi</strong> adalah susunan objek yang memperhatikan urutan. Dua susunan yang memakai objek sama dapat dihitung sebagai hasil berbeda jika posisi objeknya berubah. Sebagai contoh, susunan $ABC$ berbeda dari $BAC$ karena posisi huruf pertama dan kedua bertukar.</p>
<p>Jika $n$ objek berbeda disusun seluruhnya dalam satu baris, banyak susunannya adalah $n!$. Posisi pertama dapat diisi dengan $n$ pilihan, posisi kedua dengan $n-1$ pilihan karena satu objek sudah digunakan, lalu posisi berikutnya berturut-turut memiliki satu pilihan lebih sedikit. Aturan perkalian menghasilkan:</p>
<p>$n\times(n-1)\times\cdots\times2\times1=n!.$</p>
<p>Jika hanya $r$ posisi yang diisi dari $n$ objek berbeda tanpa pengulangan, banyak susunannya adalah:</p>
<p>$P(n,r)=\frac{n!}{(n-r)!},\qquad 0\leq r\leq n.$</p>
<p>Pembilang menghitung pilihan berurutan untuk mengisi posisi. Penyebut menghilangkan faktor dari objek yang tidak digunakan. Rumus ini mengasumsikan objek berbeda dan satu objek tidak dapat digunakan kembali pada susunan yang sama.</p>
<p>Misalkan tersedia $5$ huruf berbeda dan akan disusun kode sepanjang tiga huruf tanpa pengulangan. Posisi pertama memiliki $5$ pilihan, posisi kedua memiliki $4$ pilihan, dan posisi ketiga memiliki $3$ pilihan. Banyak susunannya:</p>
<p>$P(5,3)=\frac{5!}{(5-3)!}=5\times4\times3=60.$</p>
<p>Permutasi digunakan ketika posisi atau urutan menghasilkan perbedaan yang bermakna, misalnya urutan penyajian, peringkat, atau penempatan objek pada posisi berbeda. Jika menukar dua objek tidak mengubah hasil yang dimaksud, permutasi bukan model yang tepat.</p>

<h4>Kombinasi: pemilihan tanpa memperhatikan urutan</h4>
<p><strong>Kombinasi</strong> adalah pemilihan beberapa objek dari suatu kumpulan ketika urutan pemilihan tidak menghasilkan pilihan yang berbeda. Kelompok $\{A,B,C\}$ sama dengan $\{B,A,C\}$ karena anggotanya tetap sama. Yang diperhatikan adalah objek yang terpilih, bukan urutan saat memilihnya.</p>
<p>Hubungan kombinasi dan permutasi dapat diturunkan dari cara menghitung susunan. Pertama, pilih $r$ objek sekaligus susun urutannya. Untuk setiap kelompok yang sama, terdapat $r!$ urutan berbeda. Karena kombinasi tidak membedakan urutan tersebut, banyak permutasi harus dibagi dengan $r!$.</p>
<p>Rumus kombinasi untuk memilih $r$ objek dari $n$ objek berbeda tanpa pengulangan adalah:</p>
<p>$\binom nr=C(n,r)=\frac{n!}{r!(n-r)!},\qquad 0\leq r\leq n.$</p>
<p>Misalkan terdapat $5$ objek berbeda dan akan dipilih $3$ objek sebagai satu kelompok. Banyak kelompok yang dapat dibentuk:</p>
<p>$C(5,3)=\frac{5!}{3!2!}=\frac{5\times4}{2\times1}=10.$</p>
<p>Jumlahnya lebih kecil daripada permutasi $P(5,3)=60$ karena setiap kelompok beranggotakan tiga objek mempunyai $3!=6$ urutan yang tidak dibedakan dalam kombinasi. Dengan demikian, $60/6=10$ kelompok.</p>
<p>Kombinasi digunakan ketika susunan anggota tidak penting, misalnya membentuk kelompok, memilih beberapa objek untuk diperiksa, atau menentukan himpunan anggota. Jika posisi, jabatan, atau urutan ditetapkan, masalahnya berubah menjadi permutasi.</p>

<h4>Menentukan apakah menggunakan permutasi atau kombinasi</h4>
<p>Kesalahan yang sering terjadi adalah memilih rumus hanya berdasarkan kata “memilih” atau “menyusun”. Kata-kata tersebut dapat muncul pada berbagai situasi. Keputusan harus didasarkan pada apa yang dihitung sebagai satu hasil yang berbeda.</p>
<p>Gunakan pertanyaan berikut: <strong>apakah menukar urutan objek yang sama menghasilkan hasil baru?</strong> Jika ya, urutan diperhitungkan dan permutasi dapat digunakan. Jika tidak, urutan diabaikan dan kombinasi dapat digunakan. Setelah itu, periksa apakah objek boleh digunakan kembali. Rumus dasar permutasi dan kombinasi di atas menganggap objek berbeda dan tidak digunakan berulang dalam satu pilihan.</p>
<table>
<thead><tr><th>Karakteristik masalah</th><th>Metode</th></tr></thead>
<tbody>
<tr><td>Memilih satu dari beberapa alternatif yang saling terpisah</td><td>Aturan penjumlahan</td></tr>
<tr><td>Menyelesaikan beberapa tahap secara berurutan</td><td>Aturan perkalian</td></tr>
<tr><td>Menyusun semua objek berbeda</td><td>$n!$</td></tr>
<tr><td>Menyusun sebagian objek berbeda dan posisi diperhitungkan</td><td>Permutasi</td></tr>
<tr><td>Memilih sebagian objek berbeda tanpa memperhatikan urutan</td><td>Kombinasi</td></tr>
</tbody>
</table>
<p>Contoh pembeda: dari lima objek berbeda, tiga objek dapat ditempatkan pada posisi pertama, kedua, dan ketiga dengan $P(5,3)$ cara. Jika tiga objek yang sama hanya dikumpulkan sebagai satu kelompok tanpa posisi, banyak pilihannya adalah $C(5,3)$. Perbedaan hasil muncul karena definisi satu hasil yang dianggap berbeda juga berubah.</p>

<h4>Menggunakan pencacahan untuk menghitung peluang</h4>
<p>Kaidah pencacahan dapat membantu menentukan banyak anggota ruang sampel dan banyak anggota kejadian. Setelah keduanya diketahui, peluang dapat dihitung jika seluruh titik sampel dalam model sama mungkin. Dengan demikian, pencacahan dan peluang bukan rumus yang berdiri sendiri; pencacahan menyediakan jumlah hasil, sedangkan peluang membandingkan jumlah hasil yang memenuhi kejadian dengan jumlah seluruh hasil.</p>
<p>Misalkan suatu kode dibentuk dengan memilih satu huruf dari $\{A,B,C\}$, lalu satu angka dari $\{1,2\}$. Jika semua enam kode sama mungkin, ruang sampelnya adalah $\{A1,A2,B1,B2,C1,C2\}$. Kejadian kode berawal dengan huruf $B$ memiliki dua hasil, yaitu $\{B1,B2\}$. Peluangnya adalah $2/6=1/3$.</p>
<p>Contoh ini menggunakan aturan perkalian untuk menghitung seluruh hasil, kemudian menggunakan perbandingan banyak hasil untuk menentukan peluang. Jika setiap kode tidak sama mungkin dipilih, rumus perbandingan jumlah hasil tidak dapat langsung digunakan. Peluang tiap hasil harus diperhitungkan sesuai model pemilihannya.</p>

<h4>Contoh analisis terpadu</h4>
<p>Misalkan terdapat himpunan $S=\{1,2,3,4,5,6,7,8\}$ dan satu anggota dipilih secara acak dengan peluang sama. Kejadian $A$ adalah terpilihnya bilangan kelipatan $2$, sedangkan kejadian $B$ adalah terpilihnya bilangan lebih besar dari $5$.</p>
<p><strong>Menentukan ruang sampel dan kejadian.</strong> Ruang sampelnya memiliki delapan anggota. Kejadian $A=\{2,4,6,8\}$ dan kejadian $B=\{6,7,8\}$. Irisannya adalah $A\cap B=\{6,8\}$.</p>
<p><strong>Menghitung peluang masing-masing kejadian.</strong> Terdapat empat hasil pada $A$ dan tiga hasil pada $B$, sehingga $P(A)=4/8$ dan $P(B)=3/8$. Irisannya memiliki dua hasil sehingga $P(A\cap B)=2/8$.</p>
<p><strong>Menghitung peluang gabungan.</strong> Karena $A$ dan $B$ tidak saling lepas, gunakan aturan gabungan umum:</p>
<p>$P(A\cup B)=\frac48+\frac38-\frac28=\frac58.$</p>
<p>Gabungan tersebut adalah $\{2,4,6,7,8\}$, berisi lima dari delapan anggota ruang sampel. Hasil perhitungan sesuai dengan banyak anggota gabungan.</p>
<p><strong>Menghitung peluang komplemen.</strong> Komplemen gabungan adalah hasil yang tidak termasuk $A$ maupun $B$, yaitu $\{1,3,5\}$. Peluangnya $3/8$. Dengan aturan komplemen, hasil yang sama diperoleh dari $1-5/8=3/8$.</p>
<p>Contoh ini memperlihatkan bahwa ruang sampel, kejadian, irisan, gabungan, dan komplemen saling terhubung. Menuliskan anggota himpunan terlebih dahulu membantu memastikan rumus yang digunakan sesuai dengan kondisi kejadian.</p>

<h4>Kesalahan penalaran yang perlu dihindari</h4>
<ul>
<li><strong>Ruang sampel tidak lengkap.</strong> Semua hasil yang mungkin harus dicantumkan, termasuk hasil yang urutannya berbeda jika objek dapat dibedakan.</li>
<li><strong>Menganggap semua hasil pasti sama mungkin.</strong> Rumus $n(A)/n(S)$ hanya berlaku langsung jika setiap titik sampel sama mungkin.</li>
<li><strong>Mencampur hasil dan kejadian.</strong> Titik sampel adalah satu hasil, sedangkan kejadian merupakan himpunan satu atau beberapa hasil.</li>
<li><strong>Menganggap peluang menjamin hasil.</strong> Peluang menggambarkan model ketidakpastian, bukan memastikan hasil pada satu percobaan.</li>
<li><strong>Menyamakan peluang empiris dengan teoretis.</strong> Frekuensi relatif berasal dari data percobaan; peluang teoretis berasal dari model matematis.</li>
<li><strong>Mengartikan frekuensi harapan sebagai hasil pasti.</strong> Frekuensi harapan adalah nilai perkiraan, bukan jumlah kemunculan yang harus terjadi.</li>
<li><strong>Menjumlahkan peluang tanpa memeriksa irisan.</strong> Jika dua kejadian tidak saling lepas, peluang irisannya harus dikurangkan satu kali.</li>
<li><strong>Menggunakan aturan penjumlahan untuk tahapan berurutan.</strong> Tahapan yang harus dijalani bersama-sama biasanya dihitung dengan aturan perkalian.</li>
<li><strong>Memilih permutasi atau kombinasi hanya dari kata kerja.</strong> Periksa apakah pertukaran urutan menghasilkan susunan yang berbeda.</li>
<li><strong>Menggunakan rumus dasar pada kondisi pengulangan yang tidak sesuai.</strong> Pastikan objek berbeda dan tidak digunakan kembali jika memakai rumus permutasi atau kombinasi dasar.</li>
</ul>

<h4>Inti materi</h4>
<p>Peluang menyatakan kemungkinan suatu kejadian berdasarkan ruang sampel dan model percobaan. Kejadian merupakan bagian dari ruang sampel, sedangkan komplemen memuat semua hasil yang tidak termasuk kejadian tersebut. Untuk hasil yang sama mungkin, peluang dapat dihitung dari perbandingan banyak titik sampel kejadian dan seluruh titik sampel.</p>
<p>Peluang teoretis berasal dari model, peluang empiris berasal dari frekuensi relatif hasil percobaan, dan frekuensi harapan memperkirakan banyak kemunculan dalam sejumlah percobaan. Untuk gabungan dua kejadian, peluang irisan harus diperhitungkan agar hasil yang sama tidak terhitung dua kali.</p>
<p>Kaidah pencacahan menghitung banyak kemungkinan melalui aturan penjumlahan dan perkalian. Faktorial menjadi dasar rumus permutasi dan kombinasi. Permutasi memperhatikan urutan, sedangkan kombinasi hanya memperhatikan objek yang dipilih. Pemilihan metode yang benar selalu dimulai dengan memahami apa yang dianggap sebagai satu hasil berbeda.</p>



`,
  };
  // Tandai hanya rumus display yang menjadi satu-satunya isi paragraf.
  // Rumus pendek diratakan ke tengah; rumus yang melampaui lebar wadah tetap
  // rata kiri agar bagian awalnya tidak terpotong ketika digulir.
  function tandaiRumusMandiriMateri(target){
    if(!target)return;
    if(typeof window.tandaiRumusMandiri==='function'){
      window.tandaiRumusMandiri(target);
    }
  }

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
        tandaiRumusMandiriMateri(target);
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
        '<h3 id="mt-lab-title">Rakit pecahan</h3>'+
        '<button type="button" class="mt-lab-reset" data-lab-action="reset" aria-label="Reset eksperimen"><svg viewBox="0 0 20 20" aria-hidden="true"><path d="M4.2 8a6 6 0 1 1-.1 4M4 4.5V8h3.5"/></svg><span>Reset</span></button>'+
      '</div>'+
      '<div class="mt-lab-layout">'+
        '<section class="mt-lab-workbench" aria-label="Ruang eksperimen">'+
          '<div class="mt-lab-workbench-head">'+
            '<div class="mt-lab-mode" role="group" aria-label="Bentuk representasi pecahan">'+
              '<button type="button" data-lab-mode="bar" aria-pressed="true">Batang</button>'+
              '<button type="button" data-lab-mode="circle" aria-pressed="false">Lingkaran</button>'+
              '<button type="button" data-lab-mode="line" aria-pressed="false">Garis bilangan</button>'+
            '</div>'+
          '</div>'+
          '<div class="mt-lab-board" data-lab-board></div>'+
        '</section>'+
        '<aside class="mt-lab-controls" aria-label="Kendali eksperimen">'+
          '<div class="mt-lab-control"><div class="mt-lab-control-label"><label for="mt-lab-den">Bagian per utuh</label><output data-lab-den-value>4 bagian</output></div><input id="mt-lab-den" data-lab-den type="range" min="2" max="12" step="1" value="4"></div>'+
          '<div class="mt-lab-control"><div class="mt-lab-control-label"><label for="mt-lab-units">Jumlah utuh</label><output data-lab-units-value>1 utuh</output></div><input id="mt-lab-units" data-lab-units type="range" min="1" max="3" step="1" value="1"></div>'+
          '<div class="mt-lab-actions" aria-label="Perintah cepat"><button type="button" data-lab-action="fill">Ambil semua</button><button type="button" data-lab-action="clear">Lepaskan semua</button></div>'+
          '<div class="mt-lab-result" data-lab-result aria-live="polite"></div>'+
        '</aside>'+
      '</div>';

    function has(i){return Object.prototype.hasOwnProperty.call(state.selected,String(i))}
    function selectedCount(){return Object.keys(state.selected).length}
    function gcd(a,b){while(b){var t=b;b=a%b;a=t}return a||1}
    function decimal(v){var s=(v).toFixed(3).replace(/0+$/,'').replace(/\.$/,'');return s.replace('.',',')}
    function texNumber(value){return '\\text{'+String(value)+'}'}
    function texFraction(n,d){return d===1?texNumber(n):'\\frac{'+texNumber(n)+'}{'+texNumber(d)+'}'}
    function texDecimal(v){return texNumber(decimal(v))}
    function texInline(value){return '\\('+value+'\\)'}
    function setFirst(count){state.selected={};var max=state.units*state.den;count=Math.max(0,Math.min(max,count));for(var i=0;i<count;i++)state.selected[i]=true}
    function resultMarkup(){
      var count=selectedCount(),den=state.den,div=gcd(count,den),simpleN=count/div,simpleD=den/div;
      var shortFrac=texFraction(simpleN,simpleD);
      var percent=texDecimal(count/den*100)+'\\%';
      return '<div class="mt-lab-result-main"><div class="mt-lab-result-primary"><strong>'+texInline(shortFrac)+'</strong></div></div>'+
        '<div class="mt-lab-result-metrics"><div><span>Desimal</span><strong>'+texInline(texDecimal(count/den))+'</strong></div><div><span>Persentase</span><strong>'+texInline(percent)+'</strong></div></div>';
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
      out+='<line x1="'+x0+'" y1="43" x2="'+marker.toFixed(2)+'" y2="43" class="mt-lab-filled-line"></line><circle cx="'+marker.toFixed(2)+'" cy="43" r="8" class="mt-lab-marker"></circle></svg></div>';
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



  // ---------- Lab Analisis Data dan Statistika: data mentah, visualisasi, dan ringkasan ----------
  function mountLabStatistika(root){
    if(!root||root.dataset.labReady==='statistics')return;
    root.dataset.labReady='statistics';
    root.classList.add('mt-stat-lab');

    var initialData={
      study:{kind:'numeric',name:'Data kuantitatif diskrit',unit:'bebas',values:[2,3,3,4,4,4,5,5,6,10]},
      visitors:{kind:'numeric',name:'Data deret waktu',unit:'bebas',labels:['Periode 1','Periode 2','Periode 3','Periode 4','Periode 5','Periode 6','Periode 7','Periode 8'],values:[18,20,19,24,27,25,31,34]},
      transport:{kind:'category',name:'Data kualitatif nominal',categories:[{name:'Kategori A',value:4},{name:'Kategori B',value:5},{name:'Kategori C',value:12},{name:'Kategori D',value:7},{name:'Kategori E',value:2}] },
      relationship:{kind:'pair',name:'Data bivariat',xLabel:'Variabel X',yLabel:'Variabel Y',points:[[1,62],[2,65],[2,69],[3,70],[4,75],[4,76],[5,82],[6,84]]}
    };
    var data=JSON.parse(JSON.stringify(initialData));
    var state={dataset:'study',tab:'data',view:'dot',bins:4,selectedIndex:0};

    function escapeHtml(value){
      return String(value==null?'':value).replace(/[&<>"']/g,function(char){
        return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char];
      });
    }
    function current(){return data[state.dataset]}
    function fmt(value){
      var number=Number(value);
      if(!Number.isFinite(number))return '–';
      if(Math.abs(number)<0.0000001)number=0;
      return new Intl.NumberFormat('id-ID',{maximumFractionDigits:2}).format(number);
    }
    function median(values){
      if(!values.length)return NaN;
      var middle=Math.floor(values.length/2);
      return values.length%2?values[middle]:(values[middle-1]+values[middle])/2;
    }
    function summarize(values){
      var sorted=values.map(Number).filter(Number.isFinite).sort(function(a,b){return a-b});
      if(!sorted.length)return null;
      var counts=new Map();
      sorted.forEach(function(value){counts.set(value,(counts.get(value)||0)+1)});
      var highest=0,modes=[];
      counts.forEach(function(count,value){
        if(count>highest){highest=count;modes=[value]}
        else if(count===highest)modes.push(value);
      });
      var lower=sorted.slice(0,Math.floor(sorted.length/2));
      var upper=sorted.slice(Math.ceil(sorted.length/2));
      var q1=median(lower),q3=median(upper);
      var iqr=q3-q1,lowFence=q1-1.5*iqr,highFence=q3+1.5*iqr;
      var outliers=sorted.filter(function(value){return value<lowFence||value>highFence});
      return {
        sorted:sorted,
        count:sorted.length,
        min:sorted[0],
        max:sorted[sorted.length-1],
        mean:sorted.reduce(function(total,value){return total+value},0)/sorted.length,
        median:median(sorted),
        mode:highest>1?modes:[],
        modeCount:highest,
        q1:q1,
        q3:q3,
        range:sorted[sorted.length-1]-sorted[0],
        iqr:iqr,
        lowFence:lowFence,
        highFence:highFence,
        outliers:outliers
      };
    }
    function domain(values){
      var min=Math.min.apply(null,values),max=Math.max.apply(null,values);
      if(!Number.isFinite(min)||!Number.isFinite(max))return [0,1];
      if(min===max){min-=1;max+=1}
      var pad=(max-min)*0.08;
      return [min-pad,max+pad];
    }
    function xPosition(value,limits,left,right){
      return left+(value-limits[0])/(limits[1]-limits[0])*(right-left);
    }
    function dotSvg(values,centres){
      if(!values.length)return '<p class="sd-empty">Belum ada data untuk ditampilkan.</p>';
      var limits=domain(values),left=48,right=594,baseline=174,counts=new Map();
      values.forEach(function(value){counts.set(Number(value),(counts.get(Number(value))||0)+1)});
      var keys=Array.from(counts.keys()).sort(function(a,b){return a-b});
      var svg='<svg class="sd-svg" viewBox="0 0 620 224" role="img" aria-label="Diagram titik dari data numerik">';
      for(var grid=0;grid<=4;grid++){
        var gx=left+(right-left)*grid/4;
        var tick=limits[0]+(limits[1]-limits[0])*grid/4;
        svg+='<line x1="'+gx+'" y1="28" x2="'+gx+'" y2="'+baseline+'" class="sd-grid-line"/>';
        svg+='<text x="'+gx+'" y="198" class="sd-axis-label" text-anchor="middle">'+fmt(tick)+'</text>';
      }
      svg+='<line x1="'+left+'" y1="'+baseline+'" x2="'+right+'" y2="'+baseline+'" class="sd-axis-line"/>';
      keys.forEach(function(value){
        var cx=xPosition(value,limits,left,right),count=counts.get(value);
        for(var i=0;i<count;i++)svg+='<circle cx="'+cx+'" cy="'+(baseline-13-i*19)+'" r="5.5" class="sd-dot"/>';
      });
      if(centres){
        var stats=summarize(values);
        var meanX=xPosition(stats.mean,limits,left,right),medianX=xPosition(stats.median,limits,left,right);
        svg+='<line x1="'+meanX+'" y1="22" x2="'+meanX+'" y2="'+baseline+'" class="sd-centre-mean"/>';
        svg+='<line x1="'+medianX+'" y1="22" x2="'+medianX+'" y2="'+baseline+'" class="sd-centre-median"/>';
      }
      return svg+'</svg>';
    }
    function histogramSvg(values,bins){
      if(!values.length)return '<p class="sd-empty">Belum ada data untuk ditampilkan.</p>';
      var limits=domain(values),left=48,right=594,top=28,bottom=174,width=(right-left)/bins,counts=new Array(bins).fill(0);
      values.forEach(function(value){
        var index=Math.floor((value-limits[0])/(limits[1]-limits[0])*bins);
        index=Math.max(0,Math.min(bins-1,index));
        counts[index]++;
      });
      var maxCount=Math.max.apply(null,counts.concat([1]));
      var svg='<svg class="sd-svg" viewBox="0 0 620 224" role="img" aria-label="Histogram distribusi frekuensi">';
      for(var grid=0;grid<=3;grid++){
        var gy=bottom-(bottom-top)*grid/3,number=Math.round(maxCount*grid/3);
        svg+='<line x1="'+left+'" y1="'+gy+'" x2="'+right+'" y2="'+gy+'" class="sd-grid-line"/>';
        svg+='<text x="36" y="'+(gy+4)+'" class="sd-axis-label" text-anchor="end">'+number+'</text>';
      }
      counts.forEach(function(count,index){
        var bh=(bottom-top)*count/maxCount,bx=left+index*width+1;
        svg+='<rect x="'+bx+'" y="'+(bottom-bh)+'" width="'+Math.max(1,width-2)+'" height="'+bh+'" class="sd-hist-bar"/>';
      });
      svg+='<line x1="'+left+'" y1="'+bottom+'" x2="'+right+'" y2="'+bottom+'" class="sd-axis-line"/>';
      for(var t=0;t<=4;t++){
        var tx=left+(right-left)*t/4,number=limits[0]+(limits[1]-limits[0])*t/4;
        svg+='<text x="'+tx+'" y="198" class="sd-axis-label" text-anchor="middle">'+fmt(number)+'</text>';
      }
      return svg+'</svg>';
    }
    function lineSvg(values,labels){
      if(!values.length)return '<p class="sd-empty">Belum ada data untuk ditampilkan.</p>';
      var min=Math.min.apply(null,values),max=Math.max.apply(null,values);
      if(min===max){min-=1;max+=1}
      var pad=(max-min)*0.12;min-=pad;max+=pad;
      var left=48,right=594,top=70,bottom=174;
      var points=values.map(function(value,index){
        return {
          x:left+(values.length===1?0:index/(values.length-1))*(right-left),
          y:bottom-(value-min)/(max-min)*(bottom-top),
          value:value,
          label:labels[index]||String(index+1)
        };
      });
      var svg='<svg class="sd-svg" viewBox="0 0 620 242" role="img" aria-label="Diagram garis perubahan data dari waktu ke waktu">';
      for(var grid=0;grid<=3;grid++){
        var gy=bottom-(bottom-top)*grid/3;
        svg+='<line x1="'+left+'" y1="'+gy+'" x2="'+right+'" y2="'+gy+'" class="sd-grid-line"/>';
      }
      svg+='<line x1="'+left+'" y1="'+bottom+'" x2="'+right+'" y2="'+bottom+'" class="sd-axis-line"/>';
      svg+='<polyline points="'+points.map(function(point){return point.x+','+point.y}).join(' ')+'" class="sd-line-path"/>';
      var valueStep=Math.max(1,Math.ceil(points.length/12)),shown=0;
      points.forEach(function(point,index){
        svg+='<circle cx="'+point.x+'" cy="'+point.y+'" r="5" class="sd-line-dot"/>';
        if(index%valueStep===0||index===points.length-1){
          var labelY=shown%2?51:31;
          var anchor=index===0?'start':index===points.length-1?'end':'middle';
          svg+='<text x="'+point.x+'" y="'+labelY+'" class="sd-point-label" text-anchor="'+anchor+'">'+fmt(point.value)+'</text>';
          shown++;
        }
      });
      var tickStep=Math.max(1,Math.ceil((points.length-1)/4));
      points.forEach(function(point,index){
        if(index%tickStep!==0&&index!==points.length-1)return;
        var anchor=index===0?'start':index===points.length-1?'end':'middle';
        svg+='<text x="'+point.x+'" y="202" class="sd-axis-label" text-anchor="'+anchor+'">'+(index+1)+'</text>';
      });
      svg+='<text x="'+((left+right)/2)+'" y="230" class="sd-axis-title" text-anchor="middle">Periode</text>';
      return svg+'</svg>';
    }
    function boxSvg(values){
      if(!values.length)return '<p class="sd-empty">Belum ada data untuk ditampilkan.</p>';
      var stats=summarize(values),limits=domain(values),left=48,right=594,y=98;
      var inside=stats.sorted.filter(function(value){return value>=stats.lowFence&&value<=stats.highFence});
      if(!inside.length)inside=stats.sorted.slice();
      var whiskerMin=inside[0],whiskerMax=inside[inside.length-1];
      var xLow=xPosition(whiskerMin,limits,left,right),xHigh=xPosition(whiskerMax,limits,left,right);
      var xQ1=xPosition(stats.q1,limits,left,right),xQ3=xPosition(stats.q3,limits,left,right),xMed=xPosition(stats.median,limits,left,right);
      var svg='<svg class="sd-svg sd-box-svg" viewBox="0 0 620 302" role="img" aria-label="Diagram kotak yang menunjukkan kuartil dan jangkauan">';
      svg+='<line x1="'+left+'" y1="'+y+'" x2="'+right+'" y2="'+y+'" class="sd-axis-line"/>';
      for(var t=0;t<=4;t++){
        var tx=left+(right-left)*t/4;
        svg+='<line x1="'+tx+'" y1="54" x2="'+tx+'" y2="140" class="sd-grid-line"/>';
        svg+='<text x="'+tx+'" y="166" class="sd-axis-label" text-anchor="middle">'+fmt(limits[0]+(limits[1]-limits[0])*t/4)+'</text>';
      }
      svg+='<line x1="'+xLow+'" y1="'+y+'" x2="'+xQ1+'" y2="'+y+'" class="sd-whisker"/>';
      svg+='<line x1="'+xQ3+'" y1="'+y+'" x2="'+xHigh+'" y2="'+y+'" class="sd-whisker"/>';
      svg+='<line x1="'+xLow+'" y1="82" x2="'+xLow+'" y2="114" class="sd-whisker"/>';
      svg+='<line x1="'+xHigh+'" y1="82" x2="'+xHigh+'" y2="114" class="sd-whisker"/>';
      svg+='<rect x="'+xQ1+'" y="68" width="'+Math.max(2,xQ3-xQ1)+'" height="60" class="sd-box"/>';
      svg+='<line x1="'+xMed+'" y1="68" x2="'+xMed+'" y2="128" class="sd-box-median"/>';
      stats.outliers.forEach(function(value){svg+='<circle cx="'+xPosition(value,limits,left,right)+'" cy="'+y+'" r="5.5" class="sd-outlier"/>'});
      var labels=[[stats.min,'Min'],[stats.q1,'Q1'],[stats.median,'Median'],[stats.q3,'Q3'],[stats.max,'Maks']];
      labels.forEach(function(item,index){
        var x=xPosition(item[0],limits,left,right),anchor=x<90?'start':x>550?'end':'middle';
        svg+='<text x="'+x+'" y="'+(192+index*22)+'" class="sd-marker-label" text-anchor="'+anchor+'">'+item[1]+' '+fmt(item[0])+'</text>';
      });
      return svg+'</svg>';
    }
    function categoryBarSvg(categories){
      var max=Math.max.apply(null,categories.map(function(item){return item.value}).concat([1]));
      var left=190,right=570,top=24,rowHeight=30,height=Math.max(224,top+categories.length*rowHeight+18);
      var svg='<svg class="sd-svg" viewBox="0 0 680 '+height+'" role="img" aria-label="Diagram batang frekuensi kategori">';
      categories.forEach(function(item,index){
        var y=top+index*rowHeight+6,w=(right-left)*item.value/max;
        svg+='<text x="'+(left-10)+'" y="'+(y+13)+'" class="sd-axis-label" text-anchor="end">'+escapeHtml(item.name)+'</text>';
        svg+='<rect x="'+left+'" y="'+y+'" width="'+Math.max(0,w)+'" height="16" class="sd-bar"/>';
        svg+='<text x="'+(left+w+10)+'" y="'+(y+13)+'" class="sd-point-label">'+fmt(item.value)+'</text>';
      });
      return svg+'</svg>';
    }
    function pieSvg(categories){
      var total=categories.reduce(function(sum,item){return sum+Math.max(0,item.value)},0);
      if(!total)return '<p class="sd-empty">Masukkan frekuensi lebih dari nol untuk melihat diagram.</p>';
      var cx=188,cy=108,r=82,angle=-Math.PI/2,colors=['#3F6655','#8A9B78','#C18D55','#66859A','#A7A29A','#9A786F','#6B6B83'];
      var legendStep=32,legendTop=38,height=Math.max(224,legendTop+categories.length*legendStep+16);
      var svg='<svg class="sd-svg sd-pie-svg" viewBox="0 0 620 '+height+'" role="img" aria-label="Diagram lingkaran proporsi kategori">';
      if(categories.filter(function(item){return item.value>0}).length===1){
        svg+='<circle cx="'+cx+'" cy="'+cy+'" r="'+r+'" fill="'+colors[0]+'"/>';
      }else{
        categories.forEach(function(item,index){
          if(item.value<=0)return;
          var end=angle+item.value/total*Math.PI*2;
          svg+='<path d="'+piePath(cx,cy,r,angle,end)+'" fill="'+colors[index%colors.length]+'" stroke="#FFFFFF" stroke-width="2"/>';
          angle=end;
        });
      }
      svg+='<g transform="translate(330 '+legendTop+')">';
      categories.forEach(function(item,index){
        var y=index*legendStep;
        svg+='<rect x="0" y="'+y+'" width="11" height="11" rx="2" fill="'+colors[index%colors.length]+'"/>';
        svg+='<text x="19" y="'+(y+12)+'" class="sd-axis-label">'+escapeHtml(item.name)+' · '+fmt(item.value)+' ('+fmt(total?item.value/total*100:0)+'%)</text>';
      });
      return svg+'</g></svg>';
    }
    function scatterSvg(points){
      if(!points.length)return '<p class="sd-empty">Tambahkan pasangan data untuk membuat diagram pencar.</p>';
      var xs=points.map(function(point){return point[0]}),ys=points.map(function(point){return point[1]});
      var dx=domain(xs),dy=domain(ys),left=58,right=592,top=24,bottom=170;
      var svg='<svg class="sd-svg" viewBox="0 0 620 224" role="img" aria-label="Diagram pencar dua variabel numerik">';
      for(var t=0;t<=4;t++){
        var gx=left+(right-left)*t/4,gy=top+(bottom-top)*t/4;
        svg+='<line x1="'+gx+'" y1="'+top+'" x2="'+gx+'" y2="'+bottom+'" class="sd-grid-line"/>';
        svg+='<line x1="'+left+'" y1="'+gy+'" x2="'+right+'" y2="'+gy+'" class="sd-grid-line"/>';
        svg+='<text x="'+gx+'" y="190" class="sd-axis-label" text-anchor="middle">'+fmt(dx[0]+(dx[1]-dx[0])*t/4)+'</text>';
        svg+='<text x="46" y="'+(gy+4)+'" class="sd-axis-label" text-anchor="end">'+fmt(dy[1]-(dy[1]-dy[0])*t/4)+'</text>';
      }
      svg+='<line x1="'+left+'" y1="'+bottom+'" x2="'+right+'" y2="'+bottom+'" class="sd-axis-line"/>';
      points.forEach(function(point){
        var x=xPosition(point[0],dx,left,right),y=bottom-(point[1]-dy[0])/(dy[1]-dy[0])*(bottom-top);
        svg+='<circle cx="'+x+'" cy="'+y+'" r="5.5" class="sd-dot"/>';
      });
      return svg+'</svg>';
    }
    function association(points){
      if(points.length<3)return 'Tambahkan setidaknya tiga pasangan data untuk membaca kecenderungannya.';
      var meanX=points.reduce(function(total,p){return total+p[0]},0)/points.length;
      var meanY=points.reduce(function(total,p){return total+p[1]},0)/points.length;
      var covariance=0,varX=0,varY=0;
      points.forEach(function(p){
        var dx=p[0]-meanX,dy=p[1]-meanY;
        covariance+=dx*dy;varX+=dx*dx;varY+=dy*dy;
      });
      if(!varX||!varY)return 'Belum terlihat variasi pada kedua variabel.';
      var r=covariance/Math.sqrt(varX*varY);
      if(r>=0.35)return 'Titik-titik menunjukkan kecenderungan positif: nilai pada sumbu mendatar cenderung meningkat bersama nilai pada sumbu tegak.';
      if(r<=-0.35)return 'Titik-titik menunjukkan kecenderungan negatif: ketika nilai pada sumbu mendatar meningkat, nilai pada sumbu tegak cenderung menurun.';
      return 'Titik-titik belum menunjukkan kecenderungan linear yang kuat. Perhatikan pola sebarannya sebelum membuat kesimpulan.';
    }
    function metric(label,value,note){
      return '<div class="sd-metric"><span>'+label+'</span><strong>'+value+'</strong>'+(note?'<small>'+note+'</small>':'')+'</div>';
    }
    function tabs(){
      var d=current(),items=[
        ['data','Data & diagram',true],
        ['pemusatan','Pemusatan',d.kind==='numeric'],
        ['penyebaran','Penyebaran',d.kind==='numeric'],
        ['hubungan','Hubungan',d.kind==='pair']
      ];
      return '<nav class="sd-tabs" role="tablist" aria-label="Eksperimen statistika">'+items.map(function(item){
        return '<button type="button" role="tab" data-sd-tab="'+item[0]+'" aria-selected="'+(state.tab===item[0])+'"'+(item[2]?'':' disabled')+'>'+item[1]+'</button>';
      }).join('')+'</nav>';
    }
    function datasetSelect(){
      var labels=[
        ['study','Data kuantitatif diskrit'],
        ['visitors','Data deret waktu'],
        ['transport','Data kualitatif nominal'],
        ['relationship','Data bivariat']
      ];
      return '<label class="sd-dataset"><span>Dataset</span><select class="input" data-sd-dataset aria-label="Pilih kumpulan data">'+labels.map(function(item){
        return '<option value="'+item[0]+'"'+(state.dataset===item[0]?' selected':'')+'>'+item[1]+'</option>';
      }).join('')+'</select></label>';
    }
    function numericEditor(d){
      var rows=d.values.map(function(value,index){
        return '<div class="sd-value-row"><label><span>'+String(index+1).padStart(2,'0')+'</span><input type="number" step="any" data-sd-value="'+index+'" value="'+escapeHtml(value)+'" aria-label="Nilai data ke-'+(index+1)+'"></label><button type="button" data-sd-remove="'+index+'" aria-label="Hapus data ke-'+(index+1)+'"'+(d.values.length<=3?' disabled':'')+'>Hapus</button></div>';
      }).join('');
      return '<section class="sd-editor"><h4>Data mentah</h4><div class="sd-value-list">'+rows+'</div><div class="sd-add-row"><input type="number" step="any" data-sd-new placeholder="Nilai baru" aria-label="Nilai baru"><button type="button" data-sd-add>Tambah nilai</button></div><small>'+d.values.length+' pengamatan</small></section>';
    }
    function categoryEditor(d){
      var rows=d.categories.map(function(item,index){
        return '<div class="sd-category-row"><input type="text" data-sd-category-name="'+index+'" value="'+escapeHtml(item.name)+'" aria-label="Nama kategori '+(index+1)+'"><input type="number" min="0" step="1" data-sd-category-value="'+index+'" value="'+item.value+'" aria-label="Frekuensi '+escapeHtml(item.name)+'"><button type="button" data-sd-remove-category="'+index+'" aria-label="Hapus kategori '+escapeHtml(item.name)+'"'+(d.categories.length<=1?' disabled':'')+'>Hapus</button></div>';
      }).join('');
      return '<section class="sd-editor"><h4>Frekuensi kategori</h4><div class="sd-category-list">'+rows+'</div><div class="sd-add-category"><input type="text" data-sd-new-category placeholder="Nama kategori" aria-label="Nama kategori baru"><input type="number" min="0" step="1" data-sd-new-category-value value="1" aria-label="Frekuensi kategori baru"><button type="button" data-sd-add-category>Tambah</button></div><small>'+d.categories.reduce(function(total,item){return total+item.value},0)+' pengamatan keseluruhan</small></section>';
    }
    function pairEditor(d){
      var rows=d.points.map(function(point,index){
        return '<tr><td>'+(index+1)+'</td><td><input type="number" step="any" data-sd-pair-x="'+index+'" value="'+point[0]+'" aria-label="'+escapeHtml(d.xLabel)+' titik '+(index+1)+'"></td><td><input type="number" step="any" data-sd-pair-y="'+index+'" value="'+point[1]+'" aria-label="'+escapeHtml(d.yLabel)+' titik '+(index+1)+'"></td><td><button type="button" data-sd-remove-pair="'+index+'" aria-label="Hapus pasangan data '+(index+1)+'"'+(d.points.length<=2?' disabled':'')+'>Hapus</button></td></tr>';
      }).join('');
      return '<section class="sd-editor"><h4>Pasangan data</h4><div class="sd-table-wrap"><table class="sd-pair-table"><thead><tr><th>No.</th><th>'+escapeHtml(d.xLabel)+'</th><th>'+escapeHtml(d.yLabel)+'</th><th></th></tr></thead><tbody>'+rows+'</tbody></table></div><div class="sd-add-category"><input type="number" step="any" data-sd-new-pair-x placeholder="Nilai X" aria-label="Nilai X baru"><input type="number" step="any" data-sd-new-pair-y placeholder="Nilai Y" aria-label="Nilai Y baru"><button type="button" data-sd-add-pair>Tambah titik</button></div><small>'+d.points.length+' pasangan pengamatan</small></section>';
    }
    function chartForData(d){
      if(d.kind==='numeric'){
        if(state.view==='hist')return histogramSvg(d.values,state.bins);
        if(state.view==='line'&&d.labels)return lineSvg(d.values,d.labels);
        return dotSvg(d.values,false);
      }
      if(d.kind==='category')return state.view==='pie'?pieSvg(d.categories):categoryBarSvg(d.categories);
      return scatterSvg(d.points);
    }
    function dataTab(d){
      var views=[];
      if(d.kind==='numeric'){
        views=[['dot','Diagram titik'],['hist','Histogram']];
        if(d.labels)views.push(['line','Diagram garis']);
      }else if(d.kind==='category')views=[['bar','Diagram batang'],['pie','Diagram lingkaran']];
      var viewButtons=views.map(function(item){
        return '<button type="button" data-sd-view="'+item[0]+'" aria-pressed="'+(state.view===item[0])+'">'+item[1]+'</button>';
      }).join('');
      return '<div class="sd-data-layout"><section class="sd-chart-panel"><div class="sd-chart-head"><div><h4>'+escapeHtml(d.name)+'</h4></div><div class="sd-view-switch" role="group" aria-label="Pilih bentuk diagram">'+viewButtons+'</div></div><div class="sd-chart-visual" data-sd-visual>'+chartForData(d)+'</div></section>'+(d.kind==='numeric'?numericEditor(d):d.kind==='category'?categoryEditor(d):pairEditor(d))+'</div>';
    }
    function centralTab(d){
      var stats=summarize(d.values);
      var modes=stats.mode.length?stats.mode.map(fmt).join(', '):'Tidak ada';
      var value=Number(d.values[state.selectedIndex]??d.values[0]);
      var min=Math.min.apply(null,d.values),max=Math.max.apply(null,d.values);
      var span=Math.max(1,max-min);
      var minSlider=Math.floor(min-span*.5),maxSlider=Math.ceil(max+span*.5);
      var options=d.values.map(function(item,index){return '<option value="'+index+'"'+(state.selectedIndex===index?' selected':'')+'>Pengamatan '+(index+1)+' · '+fmt(item)+'</option>'}).join('');
      return '<div class="sd-analysis"><section class="sd-chart-panel"><div class="sd-chart-head"><div><h4>Letak pusat data</h4></div></div><div class="sd-chart-visual">'+dotSvg(d.values,true)+'</div><div class="sd-legend"><span><i class="sd-legend-mean"></i>Mean</span><span><i class="sd-legend-median"></i>Median</span><span><i class="sd-legend-dot"></i>Data</span></div></section><div class="sd-analysis-side"><div class="sd-metrics sd-metrics-three">'+metric('Mean',fmt(stats.mean),'Rata-rata hitung')+metric('Median',fmt(stats.median),'Nilai tengah')+metric('Modus',modes,'Nilai paling sering muncul')+'</div><section class="sd-editor sd-adjust"><h4>Uji satu nilai</h4><label for="sd-point-index">Pengamatan</label><select class="input" id="sd-point-index" data-sd-index>'+options+'</select><label for="sd-point-adjust">Nilai pengamatan</label><input id="sd-point-adjust" type="range" min="'+minSlider+'" max="'+maxSlider+'" step="1" value="'+value+'" data-sd-adjust><output data-sd-adjust-value>'+fmt(value)+' '+escapeHtml(d.unit||'')+'</output></section></div></div>';
    }
    function spreadTab(d){
      var stats=summarize(d.values);
      var outlierText=stats.outliers.length?'Calon pencilan yang terdeteksi: '+stats.outliers.map(fmt).join(', ')+'. Nilai ini perlu diperiksa berdasarkan konteks; jangan langsung dihapus.':'Tidak ada calon pencilan menurut batas 1,5 × IQR pada data ini.';
      return '<div class="sd-analysis"><section class="sd-chart-panel"><div class="sd-chart-head"><div><h4>Diagram kotak</h4></div></div><div class="sd-chart-visual">'+boxSvg(d.values)+'</div><div class="sd-legend"><span><i class="sd-legend-box"></i>50% bagian tengah</span><span><i class="sd-legend-dot"></i>Calon pencilan</span></div></section><div class="sd-analysis-side"><div class="sd-metrics sd-metrics-two">'+metric('Jangkauan',fmt(stats.range),fmt(stats.max)+' − '+fmt(stats.min))+metric('Kuartil bawah (Q1)',fmt(stats.q1),'Median bagian bawah')+metric('Kuartil atas (Q3)',fmt(stats.q3),'Median bagian atas')+metric('IQR',fmt(stats.iqr),'Q3 − Q1')+'</div><section class="sd-observation"><strong>Ringkasan sebaran</strong><p>IQR mencakup 50% data bagian tengah. '+outlierText+'</p></section></div></div>';
    }
    function relationshipTab(d){
      return '<div class="sd-analysis"><section class="sd-chart-panel"><div class="sd-chart-head"><div><h4>Diagram pencar</h4><p>X: '+escapeHtml(d.xLabel)+' · Y: '+escapeHtml(d.yLabel)+'</p></div></div><div class="sd-chart-visual">'+scatterSvg(d.points)+'</div></section><div class="sd-analysis-side"><section class="sd-observation"><strong>Hasil pengamatan</strong><p>'+association(d.points)+'</p><p>Korelasi tidak membuktikan sebab-akibat.</p><button type="button" data-sd-edit-data>Edit pasangan data</button></section></div></div>';
    }
    function render(){
      var d=current();
      if(state.tab==='pemusatan'&&d.kind!=='numeric')state.tab='data';
      if(state.tab==='penyebaran'&&d.kind!=='numeric')state.tab='data';
      if(state.tab==='hubungan'&&d.kind!=='pair')state.tab='data';
      if(d.kind==='category'&&state.view!=='pie')state.view='bar';
      if(d.kind==='pair')state.view='scatter';
      if(d.kind==='numeric'&&state.view==='pie')state.view=d.labels?'line':'dot';
      var description=d.kind==='numeric'?d.values.length+' pengamatan':d.kind==='category'?d.categories.length+' kategori':d.points.length+' pasangan';
      var panel=state.tab==='data'?dataTab(d):state.tab==='pemusatan'?centralTab(d):state.tab==='penyebaran'?spreadTab(d):relationshipTab(d);
      root.innerHTML=
        '<div class="mt-lab-heading"><h3 id="mt-lab-title">Eksploratorium Data</h3><button type="button" class="mt-lab-reset" data-sd-reset aria-label="Reset data dan eksperimen"><svg viewBox="0 0 20 20" aria-hidden="true"><path d="M4.2 8a6 6 0 1 1-.1 4M4 4.5V8h3.5"/></svg><span>Reset</span></button></div>'+
        '<div class="sd-toolbar">'+datasetSelect()+'<span class="sd-dataset-meta">'+description+'</span>'+tabs()+'</div>'+
        panel;
    }

    root.addEventListener('click',function(event){
      var target=event.target;
      var button=target.closest('button');
      if(!button||!root.contains(button))return;
      if(button.hasAttribute('data-sd-reset')){
        data=JSON.parse(JSON.stringify(initialData));
        state={dataset:'study',tab:'data',view:'dot',bins:4,selectedIndex:0};
        render();return;
      }
      if(button.dataset.sdTab){
        state.tab=button.dataset.sdTab;render();return;
      }
      if(button.dataset.sdView){
        state.view=button.dataset.sdView;render();return;
      }
      if(button.hasAttribute('data-sd-edit-data')){
        state.tab='data';render();return;
      }
      var d=current();
      if(button.hasAttribute('data-sd-add')){
        var numericInput=root.querySelector('[data-sd-new]'),number=numericInput?Number(numericInput.value):NaN;
        if(Number.isFinite(number)&&d.values.length<50){d.values.push(number);state.selectedIndex=d.values.length-1;render()}
        return;
      }
      if(button.dataset.sdRemove!==undefined){
        var removeIndex=Number(button.dataset.sdRemove);
        if(d.kind==='numeric'&&d.values.length>3){
          d.values.splice(removeIndex,1);
          state.selectedIndex=Math.min(state.selectedIndex,d.values.length-1);
          render();
        }
        return;
      }
      if(button.hasAttribute('data-sd-add-category')){
        var nameInput=root.querySelector('[data-sd-new-category]'),valueInput=root.querySelector('[data-sd-new-category-value]');
        var name=nameInput?nameInput.value.trim():'',value=valueInput?Number(valueInput.value):NaN;
        if(name&&Number.isFinite(value)&&value>=0&&d.categories.length<12){
          d.categories.push({name:name,value:Math.floor(value)});render();
        }
        return;
      }
      if(button.dataset.sdRemoveCategory!==undefined){
        if(d.categories.length>1){d.categories.splice(Number(button.dataset.sdRemoveCategory),1);render()}
        return;
      }
      if(button.hasAttribute('data-sd-add-pair')){
        var xInput=root.querySelector('[data-sd-new-pair-x]'),yInput=root.querySelector('[data-sd-new-pair-y]');
        var x=xInput?Number(xInput.value):NaN,y=yInput?Number(yInput.value):NaN;
        if(Number.isFinite(x)&&Number.isFinite(y)&&d.points.length<30){d.points.push([x,y]);render()}
        return;
      }
      if(button.dataset.sdRemovePair!==undefined){
        if(d.points.length>2){d.points.splice(Number(button.dataset.sdRemovePair),1);render()}
      }
    });
    root.addEventListener('change',function(event){
      var target=event.target,d=current();
      if(target.matches('[data-sd-dataset]')){
        if(!data[target.value])return;
        state.dataset=target.value;state.tab='data';state.selectedIndex=0;
        var next=current();
        state.view=next.kind==='category'?'bar':next.kind==='pair'?'scatter':next.labels?'line':'dot';
        render();return;
      }
      if(target.matches('[data-sd-value]')){
        var index=Number(target.dataset.sdValue),value=Number(target.value);
        if(Number.isFinite(value)&&index>=0&&index<d.values.length){d.values[index]=value;render()}
        return;
      }
      if(target.matches('[data-sd-category-name]')){
        var nameIndex=Number(target.dataset.sdCategoryName),newName=target.value.trim();
        if(newName&&d.categories[nameIndex]){d.categories[nameIndex].name=newName;render()}
        return;
      }
      if(target.matches('[data-sd-category-value]')){
        var categoryIndex=Number(target.dataset.sdCategoryValue),frequency=Number(target.value);
        if(Number.isFinite(frequency)&&frequency>=0&&d.categories[categoryIndex]){d.categories[categoryIndex].value=Math.floor(frequency);render()}
        return;
      }
      if(target.matches('[data-sd-pair-x]')||target.matches('[data-sd-pair-y]')){
        var pairIndex=Number(target.matches('[data-sd-pair-x]')?target.dataset.sdPairX:target.dataset.sdPairY),coordinate=Number(target.value);
        if(Number.isFinite(coordinate)&&d.points[pairIndex]){
          d.points[pairIndex][target.matches('[data-sd-pair-x]')?0:1]=coordinate;render();
        }
        return;
      }
      if(target.matches('[data-sd-index]')){
        state.selectedIndex=Math.max(0,Math.min(d.values.length-1,Number(target.value)||0));render();return;
      }
      if(target.matches('[data-sd-adjust]')){
        var adjusted=Number(target.value);
        if(Number.isFinite(adjusted)&&d.values[state.selectedIndex]!==undefined){
          d.values[state.selectedIndex]=adjusted;render();
        }
      }
    });
    render();
  }


  // ---------- Lab Peluang dan Kombinatorika: percobaan, ruang sampel, pencacahan ----------
  function mountLabPeluang(root){
    if(!root||root.dataset.labReady==='probability')return;
    root.dataset.labReady='probability';
    root.classList.add('mt-probability-lab');
    var state={
      tab:'empirical',kind:'coin',trials:100,total:0,counts:{},last:'—',weights:{A:1,B:1,C:1,D:1},
      event:'sum7',selectedCell:'',
      mode:'permutation',n:4,r:2,chosen:[]
    };
    var content=null;
    var eventNames={
      all:'Semua hasil',
      sum7:'Jumlah kedua dadu = 7',
      even:'Jumlah kedua dadu genap',
      prime:'Jumlah kedua dadu bilangan prima',
      doubles:'Kedua dadu menunjukkan angka sama'
    };
    root.innerHTML=
      '<div class="mt-lab-heading">'+
        '<h3 id="mt-lab-title">Lab Peluang dan Kombinatorika</h3>'+
        '<button type="button" class="mt-lab-reset" data-pb-action="reset-all" aria-label="Reset semua eksperimen"><svg viewBox="0 0 20 20" aria-hidden="true"><path d="M4.2 8a6 6 0 1 1-.1 4M4 4.5V8h3.5"/></svg><span>Reset</span></button>'+
      '</div>'+
      '<p class="pbl-intro">Ubah kondisi percobaan, jalankan simulasi, lalu amati bagaimana peluang dan banyaknya kemungkinan dapat dihitung.</p>'+
      '<div class="pbl-tabs" role="group" aria-label="Pilih eksperimen">'+
        '<button type="button" data-pb-tab="empirical" aria-pressed="true">Peluang empiris</button>'+
        '<button type="button" data-pb-tab="space" aria-pressed="false">Ruang sampel</button>'+
        '<button type="button" data-pb-tab="counting" aria-pressed="false">Permutasi dan kombinasi</button>'+
      '</div>'+
      '<div class="pbl-content" data-pb-content></div>';
    content=root.querySelector('[data-pb-content]');

    function outcomes(){
      if(state.kind==='coin')return ['Angka','Gambar'];
      if(state.kind==='die')return ['1','2','3','4','5','6'];
      return ['A','B','C','D'];
    }
    function chanceFor(name){
      var list=outcomes();
      if(state.kind!=='spinner')return 100/list.length;
      var total=list.reduce(function(sum,item){return sum+(state.weights[item]||1)},0);
      return total?(state.weights[name]||1)/total*100:0;
    }
    function randomOutcome(){
      if(state.kind==='coin')return Math.random()<0.5?'Angka':'Gambar';
      if(state.kind==='die')return String(Math.floor(Math.random()*6)+1);
      var list=outcomes(),total=list.reduce(function(sum,item){return sum+(state.weights[item]||1)},0);
      var draw=Math.random()*total;
      for(var i=0;i<list.length;i++){
        draw-=state.weights[list[i]]||1;
        if(draw<0)return list[i];
      }
      return list[list.length-1];
    }
    function percentage(value,total){
      return total?((value/total)*100).toFixed(1).replace('.',',')+'%':'0,0%';
    }
    function empiricalMarkup(){
      return '<section class="pbl-panel pbl-empirical" aria-label="Eksperimen peluang empiris">'+
        '<div class="pbl-config">'+
          '<label class="pbl-field"><span>Jenis percobaan</span><select data-pb-kind aria-label="Jenis percobaan">'+
            '<option value="coin" '+(state.kind==='coin'?'selected':'')+'>Lempar koin</option>'+
            '<option value="die" '+(state.kind==='die'?'selected':'')+'>Lempar dadu</option>'+
            '<option value="spinner" '+(state.kind==='spinner'?'selected':'')+'>Putar spinner</option>'+
          '</select></label>'+
          (state.kind==='spinner'?'<div class="pbl-spinner-config"><div class="pbl-spinner-preview" data-pb-spinner-preview aria-label="Perbandingan bobot sektor spinner"></div><div class="pbl-spinner-weights">'+['A','B','C','D'].map(function(name){return '<label class="pbl-spinner-weight"><span>Sektor '+name+'</span><output data-pb-weight-value="'+name+'">'+state.weights[name]+'</output><input type="range" data-pb-weight="'+name+'" min="1" max="5" step="1" value="'+state.weights[name]+'"></label>'}).join('')+'</div></div>':'')+
          '<label class="pbl-range"><span><span>Jumlah percobaan</span><output data-pb-trials-value>'+state.trials+' kali</output></span>'+
            '<input type="range" data-pb-trials min="10" max="1000" step="10" value="'+state.trials+'">'+
          '</label>'+
          '<div class="pbl-actions">'+
            '<button type="button" class="pbl-button pbl-secondary" data-pb-action="one">Coba sekali</button>'+
            '<button type="button" class="pbl-button pbl-primary" data-pb-action="run">Jalankan percobaan</button>'+
          '</div>'+
        '</div>'+
        '<div class="pbl-empirical-layout">'+
          '<section class="pbl-chart-area" aria-label="Frekuensi relatif hasil percobaan">'+
            '<div class="pbl-section-head"><h4>Hasil pengamatan</h4><p>Batang menunjukkan frekuensi relatif. Garis tipis menandai peluang teoretis.</p></div>'+
            '<div class="pbl-frequency-list" data-pb-frequencies></div>'+
          '</section>'+
          '<aside class="pbl-observation" aria-live="polite">'+
            '<span class="pbl-overline">Hasil terakhir</span>'+
            '<strong class="pbl-last-value" data-pb-last>—</strong>'+
            '<div class="pbl-observation-rule"></div>'+
            '<div class="pbl-observation-metrics" data-pb-observation></div>'+
          '</aside>'+
        '</div>'+
        '<p class="pbl-footnote">Simulasi menggunakan hasil acak. Frekuensi relatif dapat berubah setiap kali percobaan diulang; peluang teoretisnya tetap.</p>'+
      '</section>';
    }
    function renderEmpiricalDynamic(){
      if(!content||state.tab!=='empirical')return;
      var frequencyNode=content.querySelector('[data-pb-frequencies]');
      var lastNode=content.querySelector('[data-pb-last]');
      var observationNode=content.querySelector('[data-pb-observation]');
      var trialOutput=content.querySelector('[data-pb-trials-value]');
      if(!frequencyNode||!lastNode||!observationNode)return;
      if(trialOutput)trialOutput.textContent=state.trials+' kali';
      var list=outcomes(),html='';
      var preview=content.querySelector('[data-pb-spinner-preview]');
      if(preview){
        var totalWeight=list.reduce(function(sum,name){return sum+(state.weights[name]||1)},0);
        preview.innerHTML=list.map(function(name){return '<span class="pbl-spinner-sector" style="flex:'+((state.weights[name]||1)/totalWeight)+'">'+name+'</span>'}).join('');
      }
      list.forEach(function(name){
        var chance=chanceFor(name),count=state.counts[name]||0;
        var ratio=state.total?count/state.total*100:0;
        html+='<div class="pbl-frequency-row">'+
          '<div class="pbl-frequency-head"><span>'+name+'</span><strong>'+count+' kali <small>'+percentage(count,state.total)+'</small></strong></div>'+
          '<div class="pbl-track" role="img" aria-label="'+name+': '+percentage(count,state.total)+'; peluang teoretis '+chance.toFixed(1).replace('.',',')+' persen">'+
            '<span class="pbl-track-fill" style="width:'+ratio.toFixed(2)+'%"></span>'+
            '<i class="pbl-expected-mark" style="left:'+chance.toFixed(2)+'%"></i>'+
          '</div>'+
          '<div class="pbl-track-meta"><span>Frekuensi relatif '+percentage(count,state.total)+'</span><span>Teoretis '+chance.toFixed(1).replace('.',',')+'%</span></div>'+
        '</div>';
      });
      frequencyNode.innerHTML=html;
      lastNode.textContent=state.last;
      observationNode.innerHTML=
        '<div><strong>'+state.total+'</strong><span>Jumlah hasil</span></div>'+
        '<div><strong>'+(state.kind==='spinner'?'Beragam':percentage(1,list.length))+'</strong><span>'+(state.kind==='spinner'?'Peluang sesuai bobot sektor':'Peluang tiap hasil secara teoretis')+'</span></div>';
    }
    function renderSpaceMarkup(){
      var options=Object.keys(eventNames).map(function(key){
        return '<button type="button" class="pbl-event-button" data-pb-event="'+key+'" aria-pressed="'+(state.event===key)+'">'+eventNames[key]+'</button>';
      }).join('');
      return '<section class="pbl-panel pbl-space" aria-label="Eksperimen ruang sampel dua dadu">'+
        '<div class="pbl-section-head"><h4>Ruang sampel dua dadu</h4><p>Setiap sel mewakili satu pasangan hasil. Pilih kejadian untuk melihat titik sampel yang memenuhinya.</p></div>'+
        '<div class="pbl-event-list" role="group" aria-label="Pilih kejadian">'+options+'</div>'+
        '<div class="pbl-space-layout">'+
          '<div class="pbl-sample-board">'+
            '<div class="pbl-grid-caption"><span>Dadu pertama ↓</span><span>Dadu kedua →</span></div>'+
            '<div class="pbl-sample-grid" data-pb-grid></div>'+
          '</div>'+
          '<aside class="pbl-space-result" aria-live="polite" data-pb-space-result></aside>'+
        '</div>'+
        '<p class="pbl-footnote">Kedua dadu dianggap adil dan saling bebas, sehingga setiap pasangan hasil memiliki peluang yang sama.</p>'+
      '</section>';
    }
    function matchesEvent(a,b){
      var sum=a+b;
      if(state.event==='all')return true;
      if(state.event==='sum7')return sum===7;
      if(state.event==='even')return sum%2===0;
      if(state.event==='prime')return [2,3,5,7,11].indexOf(sum)>-1;
      if(state.event==='doubles')return a===b;
      return false;
    }
    function fraction(n,d){
      return '<span class="pbl-fraction" aria-label="'+n+' per '+d+'"><span>'+n+'</span><span>'+d+'</span></span>';
    }
    function renderSpaceDynamic(){
      if(!content||state.tab!=='space')return;
      var grid=content.querySelector('[data-pb-grid]');
      var result=content.querySelector('[data-pb-space-result]');
      if(!grid||!result)return;
      var count=0,html='';
      for(var a=1;a<=6;a++){
        for(var b=1;b<=6;b++){
          var match=matchesEvent(a,b),key=a+'-'+b;
          if(match)count++;
          html+='<button type="button" class="pbl-sample-cell'+(match?' is-match':'')+(state.selectedCell===key?' is-picked':'')+'" data-pb-cell="'+key+'" aria-pressed="'+(state.selectedCell===key)+'" aria-label="Dadu pertama '+a+', dadu kedua '+b+', jumlah '+(a+b)+'">'+
            '<span>'+a+' · '+b+'</span><small>'+(a+b)+'</small></button>';
        }
      }
      grid.innerHTML=html;
      var picked=state.selectedCell?state.selectedCell.split('-'):[];
      var pickedText=picked.length?'Pasangan ('+picked[0]+', '+picked[1]+') menghasilkan jumlah '+(Number(picked[0])+Number(picked[1]))+'.':'Pilih salah satu sel untuk memeriksa hasilnya.';
      result.innerHTML=
        '<span class="pbl-overline">Kejadian yang diamati</span>'+
        '<h4>'+eventNames[state.event]+'</h4>'+
        '<div class="pbl-space-big">'+count+' <span>dari 36 hasil</span></div>'+
        '<div class="pbl-equation"><span>P(A)</span><span>=</span>'+fraction(count,36)+'<span>=</span><strong>'+percentage(count,36)+'</strong></div>'+
        '<div class="pbl-observation-rule"></div>'+
        '<p class="pbl-picked-sample">'+pickedText+'</p>'+
        '<p class="pbl-footnote">Banyak titik sampel dalam kejadian dibagi dengan banyak seluruh titik sampel.</p>';
      root.querySelectorAll('[data-pb-event]').forEach(function(button){
        button.setAttribute('aria-pressed',String(button.dataset.pbEvent===state.event));
      });
    }
    function factorial(n){
      var value=1;
      for(var i=2;i<=n;i++)value*=i;
      return value;
    }
    function enumerate(items,r,ordered){
      var results=[],used=[];
      function walk(path,start){
        if(path.length===r){results.push(path.join(''));return}
        for(var i=ordered?0:start;i<items.length;i++){
          if(ordered&&used[i])continue;
          if(!ordered&&i<start)continue;
          used[i]=true;
          path.push(items[i]);
          walk(path,ordered?0:i+1);
          path.pop();
          used[i]=false;
        }
      }
      walk([],0);
      return results;
    }
    function currentCount(){
      return state.mode==='permutation'
        ?factorial(state.n)/factorial(state.n-state.r)
        :factorial(state.n)/(factorial(state.r)*factorial(state.n-state.r));
    }
    function itemNames(){
      return ['A','B','C','D','E','F','G'].slice(0,state.n);
    }
    function renderCountingMarkup(){
      return '<section class="pbl-panel pbl-counting" aria-label="Eksperimen permutasi dan kombinasi">'+
        '<div class="pbl-section-head"><h4>Menyusun atau memilih objek</h4><p>Gunakan objek yang sama untuk membandingkan hasil ketika urutan diperhitungkan dan ketika urutan diabaikan.</p></div>'+
        '<div class="pbl-count-modes" role="group" aria-label="Pilih aturan pencacahan">'+
          '<button type="button" data-pb-mode="permutation" aria-pressed="'+(state.mode==='permutation')+'">Permutasi · urutan penting</button>'+
          '<button type="button" data-pb-mode="combination" aria-pressed="'+(state.mode==='combination')+'">Kombinasi · urutan tidak penting</button>'+
        '</div>'+
        '<div class="pbl-count-layout">'+
          '<div class="pbl-count-controls">'+
            '<label class="pbl-range"><span><span>Jumlah objek (n)</span><output data-pb-n-value>'+state.n+' objek</output></span><input type="range" data-pb-n min="3" max="7" step="1" value="'+state.n+'"></label>'+
            '<label class="pbl-range"><span><span>Objek yang dipilih (r)</span><output data-pb-r-value>'+state.r+' objek</output></span><input type="range" data-pb-r min="1" max="'+state.n+'" step="1" value="'+state.r+'"></label>'+
            '<div class="pbl-pool-wrap"><span class="pbl-control-title">Pilih objek untuk contohmu</span><div class="pbl-object-pool" data-pb-pool></div><div class="pbl-picked" data-pb-picked></div></div>'+
          '</div>'+
          '<div class="pbl-count-output" data-pb-count-output></div>'+
        '</div>'+
        '<p class="pbl-footnote">Contoh susunan ditampilkan sebagian agar mudah diperiksa. Angka total tetap menghitung seluruh kemungkinan yang berbeda.</p>'+
      '</section>';
    }
    function renderCountingDynamic(){
      if(!content||state.tab!=='counting')return;
      var names=itemNames(),pool=content.querySelector('[data-pb-pool]');
      var picked=content.querySelector('[data-pb-picked]');
      var output=content.querySelector('[data-pb-count-output]');
      if(!pool||!picked||!output)return;
      if(state.mode==='combination')state.chosen.sort(function(a,b){return names.indexOf(a)-names.indexOf(b)});
      pool.innerHTML=names.map(function(name){
        var active=state.chosen.indexOf(name)>-1;
        return '<button type="button" class="pbl-object'+(active?' is-selected':'')+'" data-pb-item="'+name+'" aria-pressed="'+active+'" '+(!active&&state.chosen.length>=state.r?'disabled':'')+'>'+name+'</button>';
      }).join('');
      picked.innerHTML=
        '<div class="pbl-picked-head"><span>Contoh pilihanmu</span><button type="button" data-pb-action="clear-picked" '+(!state.chosen.length?'disabled':'')+'>Kosongkan</button></div>'+
        '<div class="pbl-picked-slots">'+Array.from({length:state.r},function(_,i){
          return '<span class="pbl-picked-slot'+(state.chosen[i]?' is-filled':'')+'">'+(state.chosen[i]||'·')+'</span>';
        }).join('')+'</div>'+
        '<small>'+(state.chosen.length===state.r?'Pilihan lengkap':state.chosen.length+' dari '+state.r+' objek dipilih')+'</small>';
      var total=currentCount(),ordered=state.mode==='permutation';
      var results=enumerate(names,state.r,ordered);
      var symbol=ordered?'P':'C';
      var formula=ordered
        ?'<span class="pbl-fraction"><span>n!</span><span>(n − r)!</span></span>'
        :'<span class="pbl-fraction"><span>n!</span><span>r!(n − r)!</span></span>';
      output.innerHTML=
        '<div class="pbl-total-block"><span class="pbl-overline">Banyak kemungkinan</span><strong class="pbl-total">'+total.toLocaleString('id-ID')+'</strong>'+
        '<div class="pbl-equation"><span>'+symbol+'('+state.n+','+state.r+')</span><span>=</span>'+formula+'<span>=</span><b>'+total.toLocaleString('id-ID')+'</b></div>'+
        '<p>'+(ordered?'Setiap perubahan urutan menghasilkan susunan yang berbeda.':'Kelompok yang berisi objek sama dihitung satu kali, meskipun urutannya berubah.')+'</p></div>'+
        '<div class="pbl-examples"><div class="pbl-examples-head"><h5>Contoh kemungkinan</h5><span>'+Math.min(results.length,12)+' dari '+results.length+'</span></div>'+
          '<div class="pbl-example-list">'+results.slice(0,12).map(function(value){return '<span class="pbl-example">'+value.split('').join(' · ')+'</span>'}).join('')+'</div>'+
          (results.length>12?'<p class="pbl-more-examples">Menampilkan 12 contoh pertama dari '+results.length+' kemungkinan.</p>':'')+
        '</div>';
      content.querySelector('[data-pb-n-value]').textContent=state.n+' objek';
      content.querySelector('[data-pb-r-value]').textContent=state.r+' objek';
      content.querySelector('[data-pb-r]').max=state.n;
      content.querySelector('[data-pb-r]').value=state.r;
      content.querySelectorAll('[data-pb-mode]').forEach(function(button){
        button.setAttribute('aria-pressed',String(button.dataset.pbMode===state.mode));
      });
    }
    function renderTab(){
      root.querySelectorAll('[data-pb-tab]').forEach(function(button){
        button.setAttribute('aria-pressed',String(button.dataset.pbTab===state.tab));
      });
      if(state.tab==='empirical'){
        content.innerHTML=empiricalMarkup();
        renderEmpiricalDynamic();
      }else if(state.tab==='space'){
        content.innerHTML=renderSpaceMarkup();
        renderSpaceDynamic();
      }else{
        content.innerHTML=renderCountingMarkup();
        renderCountingDynamic();
      }
    }
    function resetAll(){
      state.tab='empirical';state.kind='coin';state.trials=100;state.total=0;state.counts={};state.last='—';state.weights={A:1,B:1,C:1,D:1};
      state.event='sum7';state.selectedCell='';state.mode='permutation';state.n=4;state.r=2;state.chosen=[];
      renderTab();
    }

    root.addEventListener('click',function(event){
      var target=event.target.closest('[data-pb-tab],[data-pb-action],[data-pb-event],[data-pb-cell],[data-pb-mode],[data-pb-item]');
      if(!target||!root.contains(target))return;
      if(target.hasAttribute('data-pb-tab')){
        state.tab=target.dataset.pbTab;renderTab();return;
      }
      if(target.hasAttribute('data-pb-action')){
        var action=target.dataset.pbAction;
        if(action==='reset-all'){resetAll();return}
        if(action==='one'||action==='run'){
          var amount=action==='one'?1:state.trials;
          for(var i=0;i<amount;i++){
            var outcome=randomOutcome();
            state.counts[outcome]=(state.counts[outcome]||0)+1;
            state.total++;
            state.last=outcome;
          }
          renderEmpiricalDynamic();return;
        }
        if(action==='clear-picked'){
          state.chosen=[];renderCountingDynamic();return;
        }
      }
      if(target.hasAttribute('data-pb-event')){
        state.event=target.dataset.pbEvent;renderSpaceDynamic();return;
      }
      if(target.hasAttribute('data-pb-cell')){
        state.selectedCell=target.dataset.pbCell;renderSpaceDynamic();return;
      }
      if(target.hasAttribute('data-pb-mode')){
        state.mode=target.dataset.pbMode;
        if(state.mode==='combination')state.chosen.sort(function(a,b){return a.localeCompare(b)});
        renderCountingDynamic();return;
      }
      if(target.hasAttribute('data-pb-item')){
        var item=target.dataset.pbItem,index=state.chosen.indexOf(item);
        if(index>-1)state.chosen.splice(index,1);
        else if(state.chosen.length<state.r)state.chosen.push(item);
        if(state.mode==='combination')state.chosen.sort(function(a,b){return a.localeCompare(b)});
        renderCountingDynamic();
      }
    });
    root.addEventListener('input',function(event){
      var target=event.target;
      if(target.matches('[data-pb-trials]')){
        state.trials=Number(target.value)||10;
        var output=content.querySelector('[data-pb-trials-value]');
        if(output)output.textContent=state.trials+' kali';
      }else if(target.matches('[data-pb-n]')){
        state.n=Number(target.value)||3;
        if(state.r>state.n)state.r=state.n;
        state.chosen=state.chosen.filter(function(item){return itemNames().indexOf(item)>-1}).slice(0,state.r);
        renderCountingDynamic();
      }else if(target.matches('[data-pb-r]')){
        state.r=Number(target.value)||1;
        state.chosen=state.chosen.slice(0,state.r);
        renderCountingDynamic();
      }else if(target.matches('[data-pb-weight]')){
        var sector=target.dataset.pbWeight;
        state.weights[sector]=Number(target.value)||1;
        var weightOutput=content.querySelector('[data-pb-weight-value="'+sector+'"]');
        if(weightOutput)weightOutput.textContent=String(state.weights[sector]);
        renderEmpiricalDynamic();
      }
    });
    root.addEventListener('change',function(event){
      var target=event.target;
      if(target.matches('[data-pb-kind]')){
        state.kind=target.value;state.total=0;state.counts={};state.last='—';
        content.innerHTML=empiricalMarkup();
        renderEmpiricalDynamic();
      }
    });
    renderTab();
  }

  // ---------- Lab Aljabar: eksperimen bentuk, persamaan, fungsi, dan barisan ----------
  function mountLabAljabar(root){
    if(!root||root.dataset.labReady==='1')return;
    root.dataset.labReady='1';
    root.classList.add('mt-algebra-lab');
    var defaults={tab:'expression',a:2,x:3,b:4,ea:2,eb:4,ec:10,m:2,k:1,lx:2,qa:1,qb:-2,qc:-3,seq:'arithmetic',first:2,diff:3,ratio:2,count:6};
    var state={};
    Object.keys(defaults).forEach(function(k){state[k]=defaults[k]});
    root.innerHTML=
      '<div class="mt-lab-heading"><h3 id="mt-lab-title">Lab Aljabar</h3>'+
      '<button type="button" class="mt-lab-reset" data-ma-action="reset" aria-label="Reset semua eksperimen"><svg viewBox="0 0 20 20" aria-hidden="true"><path d="M4.2 8a6 6 0 1 1-.1 4M4 4.5V8h3.5"/></svg><span>Reset</span></button></div>'+
      '<p class="ma-intro">Ubah nilai variabel dan koefisien. Amati bagaimana bentuk aljabar, penyelesaian, grafik, dan pola bilangan ikut berubah.</p>'+
      '<div class="ma-tabs" role="group" aria-label="Pilih eksperimen Aljabar">'+
        '<button type="button" class="ma-tab" data-ma-tab="expression" aria-pressed="true">Bentuk aljabar</button>'+
        '<button type="button" class="ma-tab" data-ma-tab="equation" aria-pressed="false">Persamaan</button>'+
        '<button type="button" class="ma-tab" data-ma-tab="linear" aria-pressed="false">Fungsi linear</button>'+
        '<button type="button" class="ma-tab" data-ma-tab="quadratic" aria-pressed="false">Fungsi kuadrat</button>'+
        '<button type="button" class="ma-tab" data-ma-tab="sequence" aria-pressed="false">Barisan</button>'+
      '</div>'+
      '<div class="mt-lab-layout ma-layout">'+
        '<section class="mt-lab-workbench" aria-label="Visual eksperimen">'+
          '<div class="mt-lab-workbench-head"><span class="ma-board-title" data-ma-title>Bentuk aljabar</span></div>'+
          '<div class="mt-lab-board ma-board" data-ma-board></div>'+
          '<div class="ma-observation" data-ma-note aria-live="polite"></div>'+
        '</section>'+
        '<aside class="mt-lab-controls ma-controls" data-ma-controls aria-label="Kendali eksperimen"></aside>'+
      '</div>';

    var controls=root.querySelector('[data-ma-controls]');
    var board=root.querySelector('[data-ma-board]');
    var note=root.querySelector('[data-ma-note]');
    var layout=root.querySelector('.ma-layout');
    function fmt(value){
      var n=Number(value);
      if(!Number.isFinite(n))return '—';
      if(Math.abs(n)<0.0000001)n=0;
      return String(Number(n.toFixed(2))).replace('.',',');
    }
    function term(value,variable,first){
      if(value===0)return '';
      var body=(Math.abs(value)===1&&variable?'':fmt(Math.abs(value)))+variable;
      return first?(value<0?'−':'')+body:(value<0?' − ':' + ')+body;
    }
    function expression(coef,variable,constant){
      var out=term(coef,variable,true);
      if(!out)out='0';
      if(constant)out+=(constant<0?' − ':' + ')+fmt(Math.abs(constant));
      return out;
    }
    function metric(label,value){
      return '<div class="ma-metric"><span>'+label+'</span><strong>'+value+'</strong></div>';
    }
    function slider(key,label,min,max,step,value,unit){
      return '<div class="mt-lab-control ma-control"><div class="mt-lab-control-label">'+
        '<label for="ma-'+key+'">'+label+'</label><output data-ma-value="'+key+'" for="ma-'+key+'">'+fmt(value)+(unit?' '+unit:'')+'</output></div>'+
        '<input id="ma-'+key+'" type="range" data-ma-param="'+key+'" min="'+min+'" max="'+max+'" step="'+step+'" value="'+value+'"></div>';
    }
    function controlMarkup(){
      var out='';
      if(state.tab==='expression'){
        out+=slider('a','Koefisien a',-5,5,1,state.a,'');
        out+=slider('x','Nilai x',-5,5,1,state.x,'');
        out+=slider('b','Konstanta b',-10,10,1,state.b,'');
        out+='<p class="ma-control-hint">Coba ubah x, lalu perhatikan nilai ax. Konstanta b tidak ikut berubah.</p>';
      }else if(state.tab==='equation'){
        out+=slider('ea','Koefisien a',-5,5,1,state.ea,'');
        out+=slider('eb','Konstanta b',-10,10,1,state.eb,'');
        out+=slider('ec','Ruas kanan c',-10,10,1,state.ec,'');
        out+='<p class="ma-control-hint">Persamaan yang diuji berbentuk ax + b = c. Coba juga nilai a = 0 untuk melihat kasus khusus.</p>';
      }else if(state.tab==='linear'){
        out+=slider('m','Gradien m',-4,4,0.5,state.m,'');
        out+=slider('k','Titik potong k',-8,8,1,state.k,'');
        out+=slider('lx','Nilai x',-5,5,1,state.lx,'');
        out+='<p class="ma-control-hint">Gradien mengatur kemiringan garis. Nilai k menentukan titik potong garis dengan sumbu y.</p>';
      }else if(state.tab==='quadratic'){
        out+=slider('qa','Koefisien a',-2,2,0.25,state.qa,'');
        out+=slider('qb','Koefisien b',-6,6,1,state.qb,'');
        out+=slider('qc','Konstanta c',-6,6,1,state.qc,'');
        out+='<p class="ma-control-hint">Koefisien a mengatur arah buka parabola. Nilai b dan c ikut menentukan letaknya.</p>';
      }else{
        out+='<div class="ma-sequence-mode" role="group" aria-label="Jenis barisan">'+
          '<button type="button" data-ma-seq="arithmetic" aria-pressed="'+(state.seq==='arithmetic')+'">Aritmetika</button>'+
          '<button type="button" data-ma-seq="geometric" aria-pressed="'+(state.seq==='geometric')+'">Geometri</button></div>';
        out+=slider('first','Suku pertama',-5,5,1,state.first,'');
        out+=state.seq==='arithmetic'?slider('diff','Beda',-4,4,1,state.diff,''):slider('ratio','Rasio',-2,2,0.25,state.ratio,'');
        out+=slider('count','Banyak suku',3,8,1,state.count,'suku');
        out+='<p class="ma-control-hint">Ubah suku pertama, beda atau rasio, dan banyak suku. Batang menunjukkan nilai setiap suku.</p>';
      }
      return out;
    }
    function expressionBoard(){
      var ax=state.a*state.x,total=ax+state.b;
      var operation=fmt(state.a)+' × '+fmt(state.x)+(state.b<0?' − '+fmt(Math.abs(state.b)):' + '+fmt(state.b));
      return '<div class="ma-expression"><div class="ma-formula">'+expression(state.a,'x',state.b)+
        ' <span>untuk x = '+fmt(state.x)+'</span></div>'+
        '<div class="ma-term-grid">'+
          '<div class="ma-term-card"><span>Bagian ax</span><strong>'+fmt(ax)+'</strong><small>'+fmt(state.a)+' × '+fmt(state.x)+'</small></div>'+
          '<div class="ma-term-operator" aria-hidden="true">+</div>'+
          '<div class="ma-term-card"><span>Konstanta b</span><strong>'+fmt(state.b)+'</strong><small>Nilai tetap</small></div>'+
        '</div><div class="ma-equals"><span>'+operation+'</span><strong>= '+fmt(total)+'</strong></div>'+
        '<div class="ma-metrics">'+metric('Hasil bentuk aljabar',fmt(total))+metric('Perubahan hasil saat x naik 1',fmt(state.a))+'</div></div>';
    }
    function equationBoard(){
      var a=state.ea,b=state.eb,c=state.ec;
      var html='<div class="ma-formula">'+expression(a,'x',b)+' = '+fmt(c)+'</div>';
      if(a===0){
        return '<div class="ma-equation">'+html+
          '<p class="ma-solution-state">'+(b===c?'Semua nilai x memenuhi persamaan ini.':'Tidak ada nilai x yang memenuhi persamaan ini.')+'</p>'+
          '<p class="ma-explain">'+(b===c?'Karena suku x bernilai nol dan kedua ruas sama, pernyataan ini selalu benar.':'Karena koefisien x nol, nilai x tidak berpengaruh. Kedua ruas berbeda sehingga persamaan tidak dapat dipenuhi.')+'</p></div>';
      }
      var num=c-b,x=num/a,approx=Number(x.toFixed(4)),undo=b<0?'Tambahkan kedua ruas dengan '+fmt(Math.abs(b)):'Kurangi kedua ruas dengan '+fmt(b);
      var checked=a*approx+b;
      var xText=String(approx).replace('.',',');
      return '<div class="ma-equation">'+html+
        '<ol class="ma-equation-steps">'+
          '<li><span>'+undo+'</span><strong>'+fmt(a)+'x = '+fmt(num)+'</strong></li>'+
          '<li><span>Bagi kedua ruas dengan '+fmt(a)+'</span><strong>x = '+fmt(num)+' ÷ '+fmt(a)+'</strong></li>'+
          '<li class="is-answer"><span>Nilai x</span><strong>x ≈ '+xText+'</strong></li>'+
        '</ol><p class="ma-explain">Pemeriksaan dengan nilai pendekatan: '+fmt(a)+' × '+xText+' + '+fmt(b)+' ≈ '+fmt(checked)+'. Ruas kanan = '+fmt(c)+'.</p></div>';
    }
    var GRAPH_LEFT=48,GRAPH_RIGHT=552,GRAPH_TOP=18,GRAPH_BOTTOM=522;
    var graphZoom={linear:1,quadratic:1};
    var graphSvgSequence=0;
    function graphRange(){
      var halfRange=10/(graphZoom[state.tab]||1);
      return {min:-halfRange,max:halfRange};
    }
    function graphTickStep(span){
      var raw=Math.max(span/10,0.000001),power=Math.pow(10,Math.floor(Math.log10(raw))),ratio=raw/power;
      return (ratio<=1?1:ratio<=2?2:ratio<=5?5:10)*power;
    }
    function graphX(value){
      var range=graphRange();
      return GRAPH_LEFT+(value-range.min)/(range.max-range.min)*(GRAPH_RIGHT-GRAPH_LEFT);
    }
    function graphY(value){
      var range=graphRange();
      return GRAPH_TOP+(range.max-value)/(range.max-range.min)*(GRAPH_BOTTOM-GRAPH_TOP);
    }
    function chartSvg(path,label){
      var x0=GRAPH_LEFT,x1=GRAPH_RIGHT,y0=GRAPH_TOP,y1=GRAPH_BOTTOM,range=graphRange();
      var step=graphTickStep(range.max-range.min),grid='',xStart=Math.ceil(range.min/step)*step,yStart=Math.ceil(range.min/step)*step;
      for(var xi=0,x=xStart;x<=range.max+step*0.0001&&xi<80;xi++,x=xStart+xi*step){
        var px=graphX(x);
        grid+='<line x1="'+px+'" y1="'+y0+'" x2="'+px+'" y2="'+y1+'" class="ma-grid-line"></line>';
        if(Math.abs(x)>step*0.0001)grid+='<text x="'+px+'" y="542" text-anchor="middle" class="ma-axis-label">'+fmt(x)+'</text>';
      }
      for(var yi=0,y=yStart;y<=range.max+step*0.0001&&yi<80;yi++,y=yStart+yi*step){
        var py=graphY(y);
        grid+='<line x1="'+x0+'" y1="'+py+'" x2="'+x1+'" y2="'+py+'" class="ma-grid-line"></line>';
        if(Math.abs(y)>step*0.0001)grid+='<text x="38" y="'+(py+4)+'" text-anchor="end" class="ma-axis-label">'+fmt(y)+'</text>';
      }
      grid+='<line x1="'+x0+'" y1="'+graphY(0)+'" x2="'+x1+'" y2="'+graphY(0)+'" class="ma-axis"></line>'+
        '<line x1="'+graphX(0)+'" y1="'+y0+'" x2="'+graphX(0)+'" y2="'+y1+'" class="ma-axis"></line>'+
        '<text x="561" y="'+(graphY(0)+4)+'" class="ma-axis-name">x</text><text x="'+(graphX(0)+8)+'" y="14" class="ma-axis-name">y</text>';
      var clipId='ma-plot-clip-'+(++graphSvgSequence),zoomValue=graphZoom[state.tab]||1,zoomPercent=Math.round(zoomValue*100);
      var toolbar='<div class="ng-planar-toolbar" role="group" aria-label="Kontrol zoom grafik">'+
        '<div class="ng-planar-zoom-group">'+
          '<button type="button" class="ng-planar-zoom-button" data-ma-graph-zoom="out" aria-label="Perkecil grafik" title="Perkecil grafik"'+(zoomValue<=.351?' disabled':'')+'>−</button>'+
          '<span class="ng-planar-zoom-level" aria-live="polite" aria-atomic="true">'+zoomPercent.toLocaleString("id-ID")+'%</span>'+
          '<button type="button" class="ng-planar-zoom-button" data-ma-graph-zoom="in" aria-label="Perbesar grafik" title="Perbesar grafik"'+(zoomValue>=4.999?' disabled':'')+'>+</button>'+
          '<button type="button" class="ng-planar-zoom-button ng-planar-zoom-reset" data-ma-graph-zoom="reset" aria-label="Kembalikan tampilan awal grafik" title="Kembalikan tampilan awal grafik"'+(Math.abs(zoomValue-1)<.001?' disabled':'')+'>Reset</button>'+
        '</div></div>';
      return '<div class="ma-graph-frame" data-ma-graph-frame="'+state.tab+'" tabindex="0" role="group" aria-label="'+label+'; gunakan roda mouse atau tombol zoom untuk mengubah skala">'+toolbar+
        '<svg class="ma-graph" viewBox="0 0 600 552" role="img" aria-label="'+label+'">'+
        '<defs><clipPath id="'+clipId+'"><rect x="'+x0+'" y="'+y0+'" width="'+(x1-x0)+'" height="'+(y1-y0)+'"></rect></clipPath></defs>'+
        grid+'<path d="'+path+'" class="ma-curve" clip-path="url(#'+clipId+')"></path></svg></div>';
    }
    function zoomAlgebraGraph(factor,reset){
      var current=graphZoom[state.tab]||1,next=reset?1:Math.max(.35,Math.min(5,current*factor));
      if(Math.abs(next-current)<0.0001)return;
      graphZoom[state.tab]=next;
      renderBoard();updateControls();
    }
    function linearBoard(){
      var m=state.m,k=state.k,x=state.lx,y=m*x+k,path='',range=graphRange();
      for(var i=0;i<=200;i++){
        var xx=range.min+(range.max-range.min)*i/200,yy=m*xx+k;
        path+=(i?' L ':'M ')+graphX(xx).toFixed(2)+' '+graphY(yy).toFixed(2);
      }
      return '<div class="ma-function"><div class="ma-formula">y = '+expression(m,'x',k)+'</div>'+
        chartSvg(path,'Grafik fungsi linear')+
        '<div class="ma-metrics">'+metric('Saat x = '+fmt(x),'y = '+fmt(y))+metric('Gradien',fmt(m))+metric('Potong sumbu y','(0; '+fmt(k)+')')+'</div></div>';
    }
    function quadraticBoard(){
      var a=state.qa,b=state.qb,c=state.qc,path='',disc=b*b-4*a*c,formula='',info='',description='';
      if(a===0){
        formula='y = '+expression(b,'x',c);
        var linearRange=graphRange();
        for(var i=0;i<=200;i++){
          var lx=linearRange.min+(linearRange.max-linearRange.min)*i/200,ly=b*lx+c;
          path+=(i?' L ':'M ')+graphX(lx).toFixed(2)+' '+graphY(ly).toFixed(2);
        }
        info=metric('Jenis grafik','Garis lurus')+metric('Gradien',fmt(b))+metric('Potong sumbu y',fmt(c));
        description='Saat a = 0, suku x² hilang sehingga grafik berubah menjadi garis lurus.';
      }else{
        formula='y = '+term(a,'x²',true)+(b?(b<0?' − ':' + ')+fmt(Math.abs(b))+'x':'')+(c?(c<0?' − ':' + ')+fmt(Math.abs(c)):'');
        var quadraticRange=graphRange();
        for(var j=0;j<=200;j++){
          var qx=quadraticRange.min+(quadraticRange.max-quadraticRange.min)*j/200,qy=a*qx*qx+b*qx+c;
          path+=(j?' L ':'M ')+graphX(qx).toFixed(2)+' '+graphY(qy).toFixed(2);
        }
        var vx=-b/(2*a),vy=a*vx*vx+b*vx+c,roots=disc>=0;
        info=metric('Diskriminan',fmt(disc))+metric('Titik puncak','('+fmt(vx)+'; '+fmt(vy)+')')+
          metric('Akar real',roots?(fmt((-b-Math.sqrt(disc))/(2*a))+' dan '+fmt((-b+Math.sqrt(disc))/(2*a))):'Tidak ada');
        description=(a>0?'Parabola terbuka ke atas. ':'Parabola terbuka ke bawah. ')+
          (disc>0?'Grafik memotong sumbu x di dua titik.':disc===0?'Grafik menyentuh sumbu x di satu titik.':'Grafik tidak memotong sumbu x.');
      }
      return '<div class="ma-function"><div class="ma-formula">'+formula+'</div>'+
        chartSvg(path,'Grafik fungsi kuadrat')+'<div class="ma-metrics">'+info+'</div><p class="ma-explain">'+description+'</p></div>';
    }
    function sequenceBoard(){
      var vals=[],sum=0;
      for(var i=0;i<state.count;i++){
        var v=state.seq==='arithmetic'?state.first+i*state.diff:state.first*Math.pow(state.ratio,i);
        vals.push(v);sum+=v;
      }
      var chartWidth=720,chartHeight=392,plotLeft=28,plotRight=692,plotWidth=plotRight-plotLeft;
      var max=Math.max(1,...vals.map(function(v){return Math.abs(v)})),base=192,out='';
      var barW=Math.min(84,plotWidth/(state.count+2)),gap=(plotWidth-state.count*barW)/(state.count+1);
      vals.forEach(function(v,i){
        var x=plotLeft+gap+(barW+gap)*i,h=Math.max(3,Math.abs(v)*126/max),y=v>=0?base-h:base;
        var labelY=v>=0?Math.max(38,y-12):Math.min(344,y+h+18);
        out+='<rect class="ma-sequence-bar'+(v<0?' is-negative':'')+'" x="'+x.toFixed(2)+'" y="'+y.toFixed(2)+'" width="'+barW.toFixed(2)+'" height="'+h.toFixed(2)+'"></rect>'+
          '<text x="'+(x+barW/2).toFixed(2)+'" y="'+labelY.toFixed(2)+'" text-anchor="middle" class="ma-bar-value">'+fmt(v)+'</text>'+
          '<text x="'+(x+barW/2).toFixed(2)+'" y="372" text-anchor="middle" class="ma-axis-label">U'+(i+1)+'</text>';
      });
      var next=state.seq==='arithmetic'?state.first+state.count*state.diff:state.first*Math.pow(state.ratio,state.count);
      return '<div class="ma-sequence"><div class="ma-formula">'+(state.seq==='arithmetic'?'Barisan aritmetika':'Barisan geometri')+'</div>'+
        '<svg class="ma-sequence-chart" viewBox="0 0 '+chartWidth+' '+chartHeight+'" role="img" aria-label="Diagram batang nilai setiap suku">'+
        '<line x1="'+plotLeft+'" y1="'+base+'" x2="'+plotRight+'" y2="'+base+'" class="ma-axis"></line>'+out+'</svg>'+
        '<p class="ma-sequence-values">'+vals.map(fmt).join(', ')+'</p>'+
        '<div class="ma-metrics">'+metric('Suku berikutnya',fmt(next))+metric('Jumlah '+state.count+' suku',fmt(sum))+
          metric(state.seq==='arithmetic'?'Beda tetap':'Rasio tetap',fmt(state.seq==='arithmetic'?state.diff:state.ratio))+'</div></div>';
    }
    function renderBoard(){
      var graphFocus=state.tab==='linear'||state.tab==='quadratic'||state.tab==='sequence';
      layout.classList.toggle('ma-graph-focus',graphFocus);
      var titles={expression:'Nilai bentuk aljabar',equation:'Keseimbangan kedua ruas',linear:'Gradien dan titik potong',quadratic:'Bentuk dan akar parabola',sequence:'Pola barisan bilangan'};
      root.querySelector('[data-ma-title]').textContent=titles[state.tab];
      if(state.tab==='expression')board.innerHTML=expressionBoard();
      else if(state.tab==='equation')board.innerHTML=equationBoard();
      else if(state.tab==='linear')board.innerHTML=linearBoard();
      else if(state.tab==='quadratic')board.innerHTML=quadraticBoard();
      else board.innerHTML=sequenceBoard();
      var descriptions={
        expression:'Koefisien a mengalikan x. Konstanta b ditambahkan sebagai nilai tetap. Mengubah x akan mengubah ax, tetapi tidak mengubah b.',
        equation:'Operasi yang dilakukan pada satu ruas harus dilakukan juga pada ruas lainnya. Dengan begitu, kesetaraan persamaan tetap terjaga.',
        linear:'Gradien positif membuat garis naik dari kiri ke kanan. Gradien negatif membuatnya turun. Nilai k mengatur titik potong sumbu y.',
        quadratic:'Koefisien a menentukan arah buka parabola. Diskriminan menunjukkan apakah persamaan memiliki dua, satu, atau tidak memiliki akar real.',
        sequence:'Pada barisan aritmetika, selisih suku berurutan tetap. Pada barisan geometri, perbandingan suku berurutan tetap.'
      };
      note.textContent=descriptions[state.tab];
    }
    function updateControls(){
      controls.querySelectorAll('[data-ma-param]').forEach(function(input){
        var output=controls.querySelector('[data-ma-value="'+input.dataset.maParam+'"]');
        if(output)output.textContent=fmt(state[input.dataset.maParam])+(input.dataset.maParam==='count'?' suku':'');
      });
      controls.querySelectorAll('[data-ma-seq]').forEach(function(button){
        button.setAttribute('aria-pressed',String(button.dataset.maSeq===state.seq));
      });
    }
    function draw(rebuild){
      if(rebuild){
        controls.innerHTML=controlMarkup();
        root.querySelectorAll('[data-ma-tab]').forEach(function(button){
          button.setAttribute('aria-pressed',String(button.dataset.maTab===state.tab));
        });
      }
      renderBoard();updateControls();
    }
    root.addEventListener('input',function(e){
      var input=e.target.closest('[data-ma-param]');
      if(!input)return;
      state[input.dataset.maParam]=Number(input.value);
      renderBoard();updateControls();
    });
    root.addEventListener('click',function(e){
      var graphZoomButton=e.target.closest('[data-ma-graph-zoom]');
      if(graphZoomButton){
        var graphAction=graphZoomButton.dataset.maGraphZoom;
        zoomAlgebraGraph(graphAction==='in'?1.25:graphAction==='out'?1/1.25:1,graphAction==='reset');
        return;
      }
      var tab=e.target.closest('[data-ma-tab]');
      if(tab){state.tab=tab.dataset.maTab;draw(true);return}
      var seq=e.target.closest('[data-ma-seq]');
      if(seq){state.seq=seq.dataset.maSeq;draw(true);return}
      var reset=e.target.closest('[data-ma-action="reset"]');
      if(reset){Object.keys(defaults).forEach(function(k){state[k]=defaults[k]});graphZoom.linear=1;graphZoom.quadratic=1;draw(true)}
    });
    root.addEventListener('wheel',function(e){
      var frame=e.target.closest('[data-ma-graph-frame]');
      if(!frame)return;
      e.preventDefault();
      var delta=e.deltaY;
      if(e.deltaMode===1)delta*=16;
      else if(e.deltaMode===2)delta*=frame.clientHeight||300;
      zoomAlgebraGraph(Math.exp(-delta*0.0015));
    },{passive:false});
    root.addEventListener('keydown',function(e){
      var frame=e.target.closest('[data-ma-graph-frame]');
      if(!frame)return;
      if(e.key==='+'||e.key==='='){e.preventDefault();zoomAlgebraGraph(1.25)}
      else if(e.key==='-'){e.preventDefault();zoomAlgebraGraph(1/1.25)}
      else if(e.key==='0'){e.preventDefault();zoomAlgebraGraph(1,true)}
    });
    draw(true);
  }

  // ---------- Lab Geometri dan Pengukuran: memakai renderer visual yang sama dengan Bank Soal ----------
  function mountLabGeometri(root){
    if(!root||root.dataset.labReady==='geometry')return;
    root.dataset.labReady='geometry';
    root.classList.add('mt-geometry-lab');
    var defaults={
      tab:'plane',plane:'persegi',side:6,length:8,width:5,base:6,height:4,radius:4,
      solid:'kubus',edge:5,depth:4,solidWidth:6,solidHeight:5,prismBase:6,prismHeight:4,prismLength:8,
      xA:-3,yA:-3,xB:3,yB:3
    };
    var state={};
    Object.keys(defaults).forEach(function(key){state[key]=defaults[key]});
    var controls=root;
    root.innerHTML=
      '<div class="mt-lab-heading"><h3 id="mt-lab-title">Lab Geometri dan Pengukuran</h3>'+
      '<button type="button" class="mt-lab-reset" data-mg-action="reset" aria-label="Reset semua eksperimen"><svg viewBox="0 0 20 20" aria-hidden="true"><path d="M4.2 8a6 6 0 1 1-.1 4M4 4.5V8h3.5"/></svg><span>Reset</span></button></div>'+
      '<p class="mg-intro">Ubah ukuran, putar bangun, dan amati hubungan antara bentuk, luas, volume, serta jarak.</p>'+
      '<div class="mg-tabs" role="group" aria-label="Pilih eksperimen geometri">'+
        '<button type="button" data-mg-tab="plane" aria-pressed="true">Bangun datar</button>'+
        '<button type="button" data-mg-tab="solid" aria-pressed="false">Bangun ruang</button>'+
        '<button type="button" data-mg-tab="coordinate" aria-pressed="false">Koordinat</button>'+
      '</div>'+
      '<div class="mt-lab-layout mg-layout">'+
        '<section class="mt-lab-workbench mg-workbench" aria-label="Visual eksperimen geometri">'+
          '<div class="mt-lab-workbench-head"><span class="mg-board-title" data-mg-title>Bangun datar</span></div>'+
          '<div class="mt-lab-board mg-board" data-mg-board></div>'+
          '<div class="mg-observation" data-mg-note aria-live="polite"></div>'+
        '</section>'+
        '<aside class="mt-lab-controls mg-controls" data-mg-controls aria-label="Kendali eksperimen geometri"></aside>'+
      '</div>';
    var board=root.querySelector('[data-mg-board]');
    var controlsNode=root.querySelector('[data-mg-controls]');
    var note=root.querySelector('[data-mg-note]');
    var title=root.querySelector('[data-mg-title]');
    var currentGraphNode=null;
    function fmt(value){
      var n=Number(value);
      if(!Number.isFinite(n))return '—';
      if(Math.abs(n)<0.0000001)n=0;
      var text=String(Number(n.toFixed(2)));
      return text.replace('.',',');
    }
    function field(key,label,min,max,step,value,unit){
      return '<div class="mt-lab-control mg-control"><div class="mt-lab-control-label">'+
        '<label for="mg-'+key+'">'+label+'</label><output data-mg-value="'+key+'" for="mg-'+key+'">'+fmt(value)+(unit?' '+unit:'')+'</output></div>'+
        '<input id="mg-'+key+'" type="range" data-mg-param="'+key+'" min="'+min+'" max="'+max+'" step="'+step+'" value="'+value+'"></div>';
    }
    function selector(key,label,options,value){
      return '<label class="mg-select-control"><span>'+label+'</span><select class="input" data-mg-select="'+key+'" aria-label="'+label+'">'+
        options.map(function(option){return '<option value="'+option[0]+'" '+(option[0]===value?'selected':'')+'>'+option[1]+'</option>'}).join('')+
        '</select></label>';
    }
    function metric(label,value){
      return '<div class="mg-metric"><span>'+label+'</span><strong>'+value+'</strong></div>';
    }
    function planeControls(){
      var out=selector('plane','Pilih bangun datar',[
        ['persegi','Persegi'],['persegi_panjang','Persegi panjang'],
        ['segitiga_siku_siku','Segitiga siku-siku'],['lingkaran','Lingkaran']
      ],state.plane);
      if(state.plane==='persegi')out+=field('side','Panjang sisi',1,12,0.5,state.side,'cm');
      else if(state.plane==='persegi_panjang'){
        out+=field('length','Panjang',1,16,0.5,state.length,'cm');
        out+=field('width','Lebar',1,12,0.5,state.width,'cm');
      }else if(state.plane==='segitiga_siku_siku'){
        out+=field('base','Alas',1,16,0.5,state.base,'cm');
        out+=field('height','Tinggi',1,12,0.5,state.height,'cm');
      }else out+=field('radius','Jari-jari',1,10,0.5,state.radius,'cm');
      return out+'<p class="mg-control-hint">Ubah ukuran bangun. Gambar dan hasil pengukurannya akan ikut berubah.</p>';
    }
    function solidControls(){
      var out=selector('solid','Pilih bangun ruang',[
        ['kubus','Kubus'],['balok','Balok'],['prisma_segitiga','Prisma segitiga'],
        ['tabung','Tabung'],['kerucut','Kerucut'],['bola','Bola']
      ],state.solid);
      if(state.solid==='kubus')out+=field('edge','Panjang rusuk',1,12,0.5,state.edge,'cm');
      else if(state.solid==='balok'){
        out+=field('solidWidth','Panjang',1,14,0.5,state.solidWidth,'cm');
        out+=field('depth','Lebar',1,12,0.5,state.depth,'cm');
        out+=field('solidHeight','Tinggi',1,12,0.5,state.solidHeight,'cm');
      }else if(state.solid==='prisma_segitiga'){
        out+=field('prismBase','Alas segitiga',1,12,0.5,state.prismBase,'cm');
        out+=field('prismHeight','Tinggi segitiga',1,10,0.5,state.prismHeight,'cm');
        out+=field('prismLength','Panjang prisma',1,14,0.5,state.prismLength,'cm');
      }else{
        out+=field('radius','Jari-jari',1,10,0.5,state.radius,'cm');
        if(state.solid!=='bola')out+=field('solidHeight','Tinggi',1,14,0.5,state.solidHeight,'cm');
      }
      return out+'<p class="mg-control-hint">Sentuh dan seret bangun untuk memutar. Pilih tampilan jaring-jaring pada menu di atas kanvas untuk mengamati pembentangannya.</p>';
    }
    function coordinateControls(){
      return field('xA','Koordinat x titik A',-10,10,1,state.xA,'')+
        field('yA','Koordinat y titik A',-10,10,1,state.yA,'')+
        field('xB','Koordinat x titik B',-10,10,1,state.xB,'')+
        field('yB','Koordinat y titik B',-10,10,1,state.yB,'')+
        '<p class="mg-control-hint">Geser koordinat kedua titik. Jarak dan titik tengah dihitung dari posisi A dan B.</p>';
    }
    function planeResult(){
      var perimeter=0,area=0,description='',g={versi:1,jenis:'bangun_datar',judul:'Bangun datar · ukuran dalam cm',labelUkuran:true,tandaKongruen:true,labelTitik2D:true};
      if(state.plane==='persegi'){
        var a=state.side;g.bentuk='persegi';g.sisi=a;
        perimeter=4*a;area=a*a;description='Keempat sisi persegi sama panjang. Luas diperoleh dari sisi × sisi.';
      }else if(state.plane==='persegi_panjang'){
        var p=state.length,l=state.width;g.bentuk='persegi_panjang';g.panjang=p;g.lebar=l;
        perimeter=2*(p+l);area=p*l;description='Keliling menjumlahkan keempat sisi. Luas diperoleh dari panjang × lebar.';
      }else if(state.plane==='segitiga_siku_siku'){
        var b=state.base,h=state.height,hyp=Math.hypot(b,h);g.bentuk='segitiga_siku_siku';g.alas=b;g.tinggi=h;
        perimeter=b+h+hyp;area=b*h/2;description='Luas segitiga adalah setengah dari alas × tinggi. Sisi miring dihitung dengan Teorema Pythagoras.';
      }else{
        var r=state.radius;g.bentuk='lingkaran';g.jariJari=r;
        perimeter=2*Math.PI*r;area=Math.PI*r*r;description='Keliling lingkaran memakai 2πr, sedangkan luasnya memakai πr².';
      }
      return {graph:g,metrics:metric('Keliling',fmt(perimeter)+' cm')+metric('Luas',fmt(area)+' cm²'),note:description};
    }
    function solidResult(){
      var g={versi:1,jenis:'bangun_ruang',judul:'Bangun ruang · ukuran dalam cm',labControls:true,tinggiKanvas:600,labelUkuran:true};
      var volume=0,surface=0,description='';
      if(state.solid==='kubus'){
        var a=state.edge;g.bentuk='kubus';g.sisi=a;
        volume=a*a*a;surface=6*a*a;description='Kubus memiliki enam sisi persegi yang sama. Volume adalah rusuk³ dan luas permukaan adalah 6 × rusuk².';
      }else if(state.solid==='balok'){
        var p=state.solidWidth,l=state.depth,h=state.solidHeight;g.bentuk='balok';g.panjang=p;g.lebar=l;g.tinggi=h;
        volume=p*l*h;surface=2*(p*l+p*h+l*h);description='Volume balok adalah panjang × lebar × tinggi. Luas permukaan menjumlahkan luas keenam sisinya.';
      }else if(state.solid==='prisma_segitiga'){
        var b=state.prismBase,h=state.prismHeight,len=state.prismLength,side=Math.hypot(b,h),baseArea=b*h/2,basePerimeter=b+h+side;
        g.bentuk='prisma_segitiga';g.alas=b;g.tinggiAlas=h;g.panjangPrisma=len;
        volume=baseArea*len;surface=2*baseArea+basePerimeter*len;
        description='Volume prisma adalah luas alas × panjang prisma. Luas permukaan terdiri dari dua alas segitiga dan tiga sisi tegak.';
      }else if(state.solid==='tabung'){
        var r=state.radius,t=state.solidHeight;g.bentuk='tabung';g.jariJari=r;g.tinggi=t;
        volume=Math.PI*r*r*t;surface=2*Math.PI*r*(r+t);description='Tabung memiliki dua lingkaran sebagai alas dan tutup, serta satu sisi lengkung.';
      }else if(state.solid==='kerucut'){
        var r2=state.radius,t2=state.solidHeight,slant=Math.hypot(r2,t2);g.bentuk='kerucut';g.jariJari=r2;g.tinggi=t2;
        volume=Math.PI*r2*r2*t2/3;surface=Math.PI*r2*(r2+slant);description='Volume kerucut adalah sepertiga volume tabung dengan alas dan tinggi yang sama. Garis pelukis diperoleh dari Pythagoras.';
      }else{
        var r3=state.radius;g.bentuk='bola';g.jariJari=r3;
        volume=4*Math.PI*r3*r3*r3/3;surface=4*Math.PI*r3*r3;description='Volume bola adalah 4/3 πr³ dan luas permukaannya 4πr².';
      }
      return {graph:g,metrics:metric('Volume',fmt(volume)+' cm³')+metric('Luas permukaan',fmt(surface)+' cm²'),note:description};
    }
    function coordinateResult(){
      var dx=state.xB-state.xA,dy=state.yB-state.yA,distance=Math.hypot(dx,dy),mx=(state.xA+state.xB)/2,my=(state.yA+state.yB)/2;
      var graph={versi:1,jenis:'koordinat',judul:'Bidang koordinat Kartesius',__viewX:[-10,10],__viewY:[-10,10],hubungkan:true,titik:[
        {nama:'A',x:state.xA,y:state.yA},{nama:'B',x:state.xB,y:state.yB}
      ]};
      return {graph:graph,metrics:metric('Jarak AB',fmt(distance)+' satuan')+metric('Titik tengah','('+fmt(mx)+'; '+fmt(my)+')')+metric('Perubahan koordinat','Δx = '+fmt(dx)+', Δy = '+fmt(dy)),note:'Jarak dihitung dari selisih koordinat X dan Y dengan Teorema Pythagoras.'};
    }
    function renderBoard(updateExisting){
      var result=state.tab==='plane'?planeResult():state.tab==='solid'?solidResult():coordinateResult();
      if(updateExisting&&currentGraphNode&&document.documentElement.contains(currentGraphNode)&&
        window.NalarineGraph&&typeof window.NalarineGraph.updateGraph==='function'&&
        window.NalarineGraph.updateGraph(currentGraphNode,result.graph)){
        var metricsNode=board.querySelector('.mg-metrics');
        if(metricsNode)metricsNode.innerHTML=result.metrics;
        note.textContent=result.note;
        return;
      }
      var graph='';
      if(window.NalarineGraph&&typeof window.NalarineGraph.graphHTML==='function'){
        graph=window.NalarineGraph.graphHTML(result.graph);
      }else{
        graph='<div class="mg-engine-error">Mesin visual Bank Soal belum tersedia. Muat ulang halaman untuk mencoba kembali.</div>';
      }
      board.innerHTML=graph+'<div class="mg-metrics">'+result.metrics+'</div>';
      currentGraphNode=board.querySelector('[data-ng-graph]');
      if(window.NalarineGraph&&typeof window.NalarineGraph.renderAll==='function')window.NalarineGraph.renderAll(board);
      note.textContent=result.note;
    }
    function controlMarkup(){
      if(state.tab==='plane')return planeControls();
      if(state.tab==='solid')return solidControls();
      return coordinateControls();
    }
    function titles(){
      var map={plane:'Bentuk dua dimensi',solid:'Bentuk tiga dimensi',coordinate:'Posisi dan jarak pada bidang'};
      title.textContent=map[state.tab];
    }
    function updateValues(){
      controlsNode.querySelectorAll('[data-mg-param]').forEach(function(input){
        var output=controlsNode.querySelector('[data-mg-value="'+input.dataset.mgParam+'"]');
        if(output)output.textContent=fmt(state[input.dataset.mgParam])+(input.dataset.mgParam==='side'||input.dataset.mgParam==='length'||input.dataset.mgParam==='width'||input.dataset.mgParam==='base'||input.dataset.mgParam==='height'||input.dataset.mgParam==='radius'||input.dataset.mgParam==='edge'||input.dataset.mgParam==='solidWidth'||input.dataset.mgParam==='depth'||input.dataset.mgParam==='solidHeight'||input.dataset.mgParam==='prismBase'||input.dataset.mgParam==='prismHeight'||input.dataset.mgParam==='prismLength'?' cm':'');
      });
    }
    function draw(rebuild){
      root.querySelectorAll('[data-mg-tab]').forEach(function(button){
        button.setAttribute('aria-pressed',String(button.dataset.mgTab===state.tab));
      });
      titles();
      if(rebuild)controlsNode.innerHTML=controlMarkup();
      renderBoard();
      updateValues();
    }
    root.addEventListener('input',function(event){
      var input=event.target.closest('[data-mg-param]');
      if(!input||!root.contains(input))return;
      state[input.dataset.mgParam]=Number(input.value);
      renderBoard(true);updateValues();
    });
    root.addEventListener('change',function(event){
      var select=event.target.closest('[data-mg-select]');
      if(!select||!root.contains(select))return;
      state[select.dataset.mgSelect]=select.value;
      draw(true);
    });
    root.addEventListener('click',function(event){
      var tab=event.target.closest('[data-mg-tab]');
      if(tab){state.tab=tab.dataset.mgTab;draw(true);return}
      var reset=event.target.closest('[data-mg-action="reset"]');
      if(reset){Object.keys(defaults).forEach(function(key){state[key]=defaults[key]});draw(true)}
    });
    draw(true);
  }

  function susunSegmenMateri(target){
    if(!target||target.dataset.segmented==='1')return;
    var nodes=Array.prototype.slice.call(target.childNodes),sections=[];
    var current={title:'Pengantar',nodes:[]};
    function simpan(){
      var isi=current.nodes.filter(function(node){
        return node.nodeType!==3||String(node.textContent||'').trim();
      });
      if(isi.length)sections.push({title:current.title,nodes:isi});
    }
    nodes.forEach(function(node){
      if(node.nodeType===1&&node.tagName==='H4'){
        simpan();
        current={title:String(node.textContent||'Bagian materi').trim(),nodes:[]};
        return;
      }
      if(node.nodeType===1&&node.tagName==='P'){
        var strong=node.querySelector('strong');
        if(strong&&String(strong.textContent||'').trim().indexOf('Inti materi:')===0){
          if(String(current.title||'').trim().toLowerCase()==='kesimpulan'){
            current.nodes.push(node);
          }else{
            simpan();
            current={title:'Kesimpulan',nodes:[node]};
          }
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
  function tampilkanMateri(n,el){
    var target=el.querySelector('[data-materi-content]'),isi=MATERI_PEMBELAJARAN[n.id];
    if(target&&isi){target.innerHTML=isi;susunSegmenMateri(target);typesetMateri(target)}
    var lab=el.querySelector('[data-materi-lab]');
    if(!lab)return;
    // Pointer/touch focus should not draw a full-width outline around sliders and controls.
    // Keyboard navigation removes this class so accessible focus indicators remain visible.
    if(lab.dataset.pointerFocusMode!=='1'){
      lab.dataset.pointerFocusMode='1';
      lab.addEventListener('pointerdown',function(){lab.classList.add('mt-lab-pointer-active')},true);
      lab.addEventListener('keydown',function(){lab.classList.remove('mt-lab-pointer-active')},true);
    }
    if(n.id==='pk.bilangan-dan-operasi')mountLabPecahan(lab);
    else if(n.id==='pk.peluang-dan-kombinatorika')mountLabPeluang(lab);
    else if(n.id==='pk.aljabar')mountLabAljabar(lab);
    else if(n.id==='pk.geometri-dan-pengukuran'||n.id==='pm.geometri-dan-pengukuran')mountLabGeometri(lab);
    else if(n.id==='pk.analisis-data-dan-statistika')mountLabStatistika(lab);
  }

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
        +(n.id==='pk.bilangan-dan-operasi'||n.id==='pk.aljabar'||n.id==='pk.geometri-dan-pengukuran'||n.id==='pm.geometri-dan-pengukuran'||n.id==='pk.analisis-data-dan-statistika'||n.id==='pk.peluang-dan-kombinatorika'?'<section class="mt-lab" data-materi-lab aria-labelledby="mt-lab-title"></section>':'')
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
