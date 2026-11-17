/* SUWEREN: collaborative drafting of citizens' bills, plugged into the mObywatel.ai prototype (MIT).
   Browsing (projects, version tree, comparisons) lives in one sheet; confirmations, AI drafting and
   signing happen in the chat, like every other matter in the app. Data: suweren/dane.js. */
(()=>{
const D=window.SUWEREN_DANE;if(!D)return;
const fmt=n=>Number(n).toLocaleString('pl-PL');
const K=OS.plec==='K',rz=(k,m)=>K?k:m;
const proj=id=>D.projekty.find(p=>p.id===id);
const ver=(p,id)=>p.wersje.find(v=>v.id===id);
const dniDo=d=>Math.max(0,Math.ceil((new Date(d)-new Date())/864e5));
const dataPL=d=>new Date(d).toLocaleDateString('pl-PL',{day:'numeric',month:'long'});
const autor=()=>OS.imie+' '+OS.nazwisko[0]+'.';
const maskP=p=>p.slice(0,6)+'•••'+p.slice(-2);
const OLLAMA='http://127.0.0.1:11434';
const BIELIK_MODEL='SpeakLeash/bielik-11b-v3.1-instruct:Q4_K_M';

Object.assign(I,{
 para:'<path d="M14.6 6.4c-.5-1.3-1.8-2.1-3.4-2.1-2 0-3.5 1.2-3.5 2.9 0 3.7 8.6 2.6 8.6 6.9 0 1.2-.8 2.2-2 2.7M9.4 17.6c.5 1.3 1.8 2.1 3.4 2.1 2 0 3.5-1.2 3.5-2.9 0-3.7-8.6-2.6-8.6-6.9 0-1.2.8-2.2 2-2.7"/>',
 tree:'<circle cx="12" cy="5" r="2"/><circle cx="6" cy="13" r="2"/><circle cx="18" cy="13" r="2"/><circle cx="14" cy="20" r="2"/><path d="M10.8 6.6 7.2 11.4M13.2 6.6l3.6 4.8M17.3 14.8l-2.6 3.4"/>',
 pen:'<path d="M4.5 19.5l1-4.3L16.2 4.5a2.1 2.1 0 0 1 3 3L8.5 18.2z"/><path d="m14.2 6.5 3 3"/>',
 up:'<path d="M7.5 11v8.5h-3V11zM7.5 11l3.8-6.5c1.4 0 2.4 1 2.1 2.4l-.6 3.1h5.2a2 2 0 0 1 2 2.3l-1 5.7a2 2 0 0 1-2 1.5H7.5"/>',
 down:'<path d="M7.5 13V4.5h-3V13zM7.5 13l3.8 6.5c1.4 0 2.4-1 2.1-2.4l-.6-3.1h5.2a2 2 0 0 0 2-2.3l-1-5.7a2 2 0 0 0-2-1.5H7.5"/>',
 cmp:'<rect x="3.5" y="4.5" width="7" height="15" rx="2"/><rect x="13.5" y="4.5" width="7" height="15" rx="2"/><path d="M6 9h2M6 12h2M16 9h2M16 12h2M16 15h2"/>',
 sign:'<path d="M3.5 16.5c2-3.8 3.4-5.8 4.4-5.8s.6 3.8 2 3.8 2.4-2.9 3.9-2.9 1 2 2.5 2 2-1 3.2-1.6"/><path d="M4 20h16"/>',
 spark:'<path d="M12 3.5l1.9 5.1 5.1 1.9-5.1 1.9-1.9 5.1-1.9-5.1-5.1-1.9 5.1-1.9z"/><path d="M18.5 16.5l.7 1.8 1.8.7-1.8.7-.7 1.8-.7-1.8-1.8-.7 1.8-.7z"/>',
 users:'<circle cx="9" cy="8" r="3"/><path d="M3.5 19c.7-3 3-5 5.5-5s4.8 2 5.5 5"/><circle cx="17" cy="9" r="2.4"/><path d="M15.6 14.2c2.3.2 4 1.9 4.6 4.8"/>',
 info:'<circle cx="12" cy="12" r="8.5"/><path d="M12 11v5M12 8h.01"/>',
 lock:'<rect x="5" y="10.5" width="14" height="9.5" rx="2"/><path d="M8 10.5V8a4 4 0 0 1 8 0v2.5"/>',
 print:'<path d="M7 9V4.5h10V9M7 17H5a1.5 1.5 0 0 1-1.5-1.5V10.5A1.5 1.5 0 0 1 5 9h14a1.5 1.5 0 0 1 1.5 1.5v5A1.5 1.5 0 0 1 19 17h-2"/><path d="M7 14h10v5.5H7z"/>'
});
const ico=n=>svg(n);
const aiTag=(txt='Bielik 11B')=>`<span class="sw-pill bielik">${ico('spark')}${txt}</span>`;

/* ---------- text diff: shallow tokenizer + LCS (same idea as SUWEREN core/latex_utils.py) ---------- */
const TOK=/[0-9A-Za-ząćęłńóśźżĄĆĘŁŃÓŚŹŻ]+|\s+|[^]/g;
const tok=s=>s.match(TOK)||[];
function diff(aS,bS){
 const a=tok(aS),b=tok(bS),n=a.length,m=b.length,W=m+1,dp=new Uint16Array((n+1)*W);
 for(let i=n-1;i>=0;i--)for(let j=m-1;j>=0;j--)dp[i*W+j]=a[i]===b[j]?dp[(i+1)*W+j+1]+1:Math.max(dp[(i+1)*W+j],dp[i*W+j+1]);
 const raw=[];let i=0,j=0;
 while(i<n&&j<m){if(a[i]===b[j]){raw.push(['=',a[i++]]);j++}else if(dp[(i+1)*W+j]>=dp[i*W+j+1])raw.push(['-',a[i++]]);else raw.push(['+',b[j++]])}
 while(i<n)raw.push(['-',a[i++]]);while(j<m)raw.push(['+',b[j++]]);
 // readability: a lone space between two changes belongs to the change; deletions before insertions
 for(let k=1;k<raw.length-1;k++)if(raw[k][0]==='='&&/^ $/.test(raw[k][1])&&raw[k-1][0]!=='='&&raw[k+1][0]!=='=')raw.splice(k,1,['-',' '],['+',' ']);
 const out=[];let del='',ins='';
 const flush=()=>{if(del)out.push(['-',del]);if(ins)out.push(['+',ins]);del=ins=''};
 for(const [t,s] of raw){if(t==='=') {flush();const l=out[out.length-1];if(l&&l[0]==='=')l[1]+=s;else out.push(['=',s])}else if(t==='-')del+=s;else ins+=s}
 flush();return out;
}
/* Unit-aware diff: align drafting units (lines) first, then diff words only inside matched units.
   Keeps an inserted "ust. 5" from being smeared across its renumbered neighbours. */
const words=s=>new Set(s.toLowerCase().match(/[0-9a-ząćęłńóśźż]+/g)||[]);
const sim=(a,b)=>{const A=words(a),B=words(b);let c=0;A.forEach(w=>B.has(w)&&c++);return 2*c/Math.max(1,A.size+B.size)};   // Dice coefficient
function diffUnits(aS,bS){
 const a=aS.split('\n'),b=bS.split('\n'),n=a.length,m=b.length,W=m+1,dp=new Uint16Array((n+1)*W);
 for(let i=n-1;i>=0;i--)for(let j=m-1;j>=0;j--)dp[i*W+j]=a[i]===b[j]?dp[(i+1)*W+j+1]+1:Math.max(dp[(i+1)*W+j],dp[i*W+j+1]);
 const lines=[];let i=0,j=0;
 const gap=(ia,ib,ja,jb)=>{let jj=ja;for(let x=ia;x<ib;x++){let hit=-1;for(let y=jj;y<jb;y++)if(sim(a[x],b[y])>=.45){hit=y;break}
   if(hit<0){lines.push([['-',a[x]]]);continue}for(;jj<hit;jj++)lines.push([['+',b[jj]]]);lines.push(diff(a[x],b[hit]));jj=hit+1}
  for(;jj<jb;jj++)lines.push([['+',b[jj]]])};
 // walk the line-level LCS; every run between two equal lines is a gap aligned by similarity
 let gi=0,gj=0;
 while(i<n&&j<m){
  if(a[i]===b[j]){gap(gi,i,gj,j);lines.push([['=',a[i]]]);i++;j++;gi=i;gj=j}
  else if(dp[(i+1)*W+j]>=dp[i*W+j+1])i++;else j++;
 }
 gap(gi,n,gj,m);
 const out=[];lines.forEach((l,k)=>{if(k)out.push(['=','\n']);out.push(...l)});return out;
}
const escH=t=>t.replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const pCls=t=>/^„?Art\./.test(t)?'art':/^\d+[a-z]?\)/.test(t)?'pkt':'';
function lawHTML(ops,{onlyChanged=false,cls=''}={}){
 const paras=[[]];
 ops.forEach(([t,s])=>{s.split('\n').forEach((piece,k)=>{if(k)paras.push([]);if(!piece)return;const e=escH(piece);paras[paras.length-1].push(t==='='?e:t==='-'?`<del>${e}</del>`:`<ins>${e}</ins>`)})});
 const html=paras.map(p=>{const h=p.join('');const txt=h.replace(/<[^>]+>/g,'');return {h,c:/<(ins|del)>/.test(h),cls:pCls(txt)}})
  .filter(p=>p.h&&(!onlyChanged||p.c)).map(p=>`<p class="${p.cls}">${p.h}</p>`).join('');
 return `<div class="sw-law ${cls}">${html||'<p class="old">Brak różnic w treści.</p>'}</div>`;
}
const plainLaw=units=>lawHTML([['=',units.join('\n')]]);
const txt=v=>v.jednostki.join('\n');

/* ---------- ranking: NRA (Nearest Rated Ancestor) + exposure-aware score, as in narzedzia/zbuduj_dane.py ---------- */
const KAT={na:['nowe poparcie','sw-k-na'],aa:['utrzymane poparcie','sw-k-aa'],ra:['przekonani przeciwnicy','sw-k-ra'],nr:['nowy sprzeciw','sw-k-nr'],rr:['utrzymany sprzeciw','sw-k-rr'],ar:['utraceni zwolennicy','sw-k-ar']};
function score(s){const pos=s.na+s.aa+2*s.ra,neg=s.nr+s.rr+2*s.ar,n=pos+neg;if(!n)return 0;const z=1.2816,p=pos/n,den=1+z*z/n,c=p+z*z/(2*n),mg=z*Math.sqrt(p*(1-p)/n+z*z/(4*n*n));return Math.max(0,(c-mg)/den)}
const SWV={};D.projekty.forEach(p=>{SWV[p.id]=Object.assign({},p.moje||{})});
function nearestRated(p,vid){let a=ver(p,vid).rodzic;while(a){if(SWV[p.id][a])return a;a=ver(p,a).rodzic}return null}
function vote(pid,vid,val){
 const p=proj(pid),v=ver(p,vid),mine=SWV[pid];
 if(v._k){v.stat[v._k]--;v[mine[vid]===1?'za':'przeciw']--}
 const anc=nearestRated(p,vid),prev=anc?mine[anc]:0;
 const k=!anc?(val===1?'na':'nr'):val===1?(prev===1?'aa':'ra'):(prev===1?'ar':'rr');
 v.stat[k]++;v[val===1?'za':'przeciw']++;v._k=k;mine[vid]=val;v.wynik=score(v.stat);
 return {k,anc:anc&&ver(p,anc)};
}
function voteMsg(p,r,val){
 const a=r.anc;
 if(!a)return `To Twój pierwszy głos w tej gałęzi, więc liczy się jako <b>${KAT[r.k][0]}</b>.`;
 const was=SWV[p.id][a.id]===1?rz('poparłaś','poparłeś')+' wersję':rz('byłaś przeciw','byłeś przeciw')+' wersji';
 return `Wcześniej ${was} ${a.nr} (to jej przodek), więc Twój głos liczy się jako <b>${KAT[r.k][0]}</b>.${r.k==='ra'?' Takie głosy ranking liczy podwójnie: pokazują, że zmiana przekonuje.':r.k==='ar'?' Takie głosy ranking też liczy podwójnie, bo pokazują, że zmiana zniechęca.':''}`;
}
function best(p){return p.wersje.slice().sort((a,b)=>b.wynik-a.wynik)[0]}

/* ---------- sheet and navigation ---------- */
const sheet=document.createElement('div');sheet.className='sheet sw';sheet.id='sw';sheet.setAttribute('role','dialog');sheet.setAttribute('aria-modal','true');sheet.setAttribute('aria-label','Inicjatywy obywatelskie');
app.append(sheet);
const toast=document.createElement('div');toast.className='sw-toast';toast.setAttribute('role','status');app.append(toast);
let toastT;function showToast(h){toast.innerHTML=h;toast.classList.add('on');clearTimeout(toastT);toastT=setTimeout(()=>toast.classList.remove('on'),3800)}
let stack=[];
function open(name='lista',args={}){if(!sheet.classList.contains('on')){stack=[];$('#detail').classList.remove('on')}stack.push({name,args});render();sheet.classList.add('on')}
function back(){stack.pop();if(!stack.length){sheet.classList.remove('on');return}render(true)}
function close(){sheet.classList.remove('on');stack=[]}
function toChat(text,fn){close();setTimeout(()=>startTopic(text,fn),260)}
function render(isBack){
 const {name,args}=stack[stack.length-1];const scr=SCREENS[name](args);
 const top=getComputedStyle($('.status')).display!=='none'?50:6;
 sheet.innerHTML=`<div style="height:${top}px;flex:none"></div><div class="nav"><button class="back" id="swBack">${ico('back')}${stack.length>1?'Wróć':'Zamknij'}</button><b>${scr.title}</b><span></span></div><div class="body"><div class="sw-screen${isBack?' back':''}">${scr.html}</div></div>`;
 $('#swBack').onclick=back;sheet.querySelector('.body').scrollTop=0;
 scr.bind&&scr.bind(sheet);
}
const on=(root,sel,fn)=>root.querySelectorAll(sel).forEach(b=>b.onclick=()=>fn(b.dataset,b));

/* ---------- screens ---------- */
const FAZA={tworzenie:'Tworzenie wersji',zbiorka:'Zbiórka podpisów',sejm:'W Sejmie'};
const phases=f=>{const all=['tworzenie','zbiorka','sejm'],i=all.indexOf(f);return `<div class="sw-phases">${all.map((x,k)=>`<span class="${k<i?'done':k===i?'on':''}">${FAZA[x]}</span>`).join('')}</div>`};
function projCard(p){
 let bar='',nums='';
 if(p.faza==='tworzenie'){const b=best(p);bar=`<div class="sw-bar a"><span style="width:${Math.min(100,b.za/p.prog*100)}%"></span></div>`;nums=`<div class="sw-nums"><span>Najlepsza wersja: <b>${fmt(b.za)}</b> deklaracji</span><span>próg ${fmt(p.prog)}</span></div>`}
 if(p.faza==='zbiorka'){bar=`<div class="sw-bar"><span style="width:${p.podpisy/p.prog*100}%"></span></div>`;nums=`<div class="sw-nums"><span><b>${fmt(p.podpisy)}</b> z ${fmt(p.prog)} podpisów na papierze</span><span>zostało ${dniDo(p.koniec)} dni</span></div>`}
 if(p.faza==='sejm'){bar=`<div class="sw-bar ok"><span style="width:100%"></span></div>`;nums=`<div class="sw-nums"><span><b>${fmt(p.podpisy)}</b> podpisów</span><span>skierowany do I czytania</span></div>`}
 return `<button class="sw-proj" data-p="${p.id}"><div class="sw-meta"><span class="sw-pill ${p.faza}">${FAZA[p.faza]}</span>${p.kategoria}${p.wersje.length>1?` · ${p.wersje.length} wersji`:''}</div><b class="t">${p.tytul}</b><small>${p.krotki}</small>${bar}${nums}</button>`;
}
const SCREENS={
 lista({filtr='all'}={}){
  const list=D.projekty.filter(p=>filtr==='all'||p.faza===filtr);
  return {title:'Inicjatywy obywatelskie',html:`
   <h2>Zmieniaj prawo razem z innymi</h2>
   <p class="lead">Projekty ustaw pisane wspólnie przez obywateli. Gdy najlepsza wersja zbierze 120 000 deklaracji poparcia, rusza ustawowa zbiórka 100 000 podpisów, a potem projekt trafia do Sejmu.</p>
   <div class="sw-trust"><i>${ico('shield')}</i><div><b>Jedna osoba, jeden głos</b><small>Głosujesz po potwierdzeniu tożsamości w mObywatelu, więc boty i farmy kont nie mają tu wstępu. Inni widzą tylko Twoje imię i inicjał.</small></div></div>
   <div class="sw-seg">${[['all','Wszystkie'],['tworzenie','Tworzone'],['zbiorka','Zbiórki podpisów'],['sejm','W Sejmie']].map(([k,l])=>`<button data-f="${k}" class="${k===filtr?'on':''}">${l}</button>`).join('')}</div>
   ${list.map(projCard).join('')}
   <button class="sw-big ghost" id="swIdea">Mam pomysł na zmianę prawa</button>
   <button class="sw-big ghost" id="swJak" style="margin-top:8px">Jak to działa?</button>
   <p class="sw-disc">Koncepcja na mObywatel Challenge. Projekty, osoby i liczby głosów są przykładowe (symulacja 118 tys. głosujących). To nie jest oficjalna aplikacja mObywatel.</p>`,
   bind(r){on(r,'.sw-seg button',d=>{stack[stack.length-1].args={filtr:d.f};render()});on(r,'.sw-proj',d=>open('projekt',{pid:d.p}));
    r.querySelector('#swIdea').onclick=()=>toChat('Mam pomysł na zmianę prawa',S.swPomysl);r.querySelector('#swJak').onclick=()=>open('jak')}};
 },
 projekt({pid}){
  const p=proj(pid);
  if(p.faza==='zbiorka')return projZbiorka(p);
  if(p.faza==='sejm')return projSejm(p);
  const b=best(p),ust1=b.jednostki[2].replace(/^„|”;?$/g,''),mv=SWV[pid][b.id];
  return {title:'Projekt ustawy',html:`
   <div class="sw-meta"><span class="sw-pill ${p.faza}">${FAZA[p.faza]}</span>${p.kategoria} · ${p.wersje.length} wersji · ${fmt(p.popierajacy)} osób popiera</div>
   <h2>${p.tytul}</h2><p class="lead">${p.akt}</p>${phases(p.faza)}
   <div class="sw-ai">${aiTag('Streszczenie: Bielik 11B')}<p>${p.streszczenie}</p><div class="sw-src">Na podstawie wersji ${b.nr}. Tekst wygenerował model językowy, może zawierać błędy.</div></div>
   <h3>Co zmienia się w ustawie</h3>
   ${lawHTML(diff(p.obecnie,ust1))}
   <div class="sw-legend"><span><i style="background:var(--ins-wash);box-shadow:inset 0 0 0 1.5px var(--ins)"></i>dodane</span><span><i style="background:var(--del-wash);box-shadow:inset 0 0 0 1.5px var(--del)"></i>usunięte</span><span>obecnie: ${p.zrodlo}</span></div>
   <h3>Prowadzi w rankingu</h3>
   <div class="ui"><div class="hd"><div class="ic">${ico('tree')}</div><div class="tt">Wersja ${b.nr}: ${b.tytul}<div class="sw-who">${b.autor} · ${dataPL(b.data)}</div></div></div>
    <div class="body">${b.zmiana}</div>
    <div class="sw-nra">${nraBar(b)}<div class="sw-nums"><span><b>${fmt(b.za)}</b> deklaracji · <b>${fmt(b.przeciw)}</b> przeciw</span><span>do progu: ${fmt(Math.max(0,p.prog-b.za))}</span></div><div class="sw-bar a" style="margin-top:8px"><span style="width:${Math.min(100,b.za/p.prog*100)}%"></span></div></div>
    ${voteBox(p,b)}</div>
   <h3>Co się stanie po 120 000 deklaracji</h3>
   <div class="ui pad">${steps([['Deklaracje w aplikacji','teraz: '+fmt(b.za)+' z '+fmt(p.prog),'on'],['Komitet co najmniej 15 osób','zakładają go autorzy wersji','' ],['Pierwsze 1000 podpisów na papierze','potem zawiadomienie Marszałka Sejmu',''],['Ogłoszenie i 3 miesiące zbiórki','100 000 podpisów, karty z aplikacji wysyłasz pocztą',''],['Projekt trafia do Sejmu','I czytanie w ciągu 3 miesięcy','']])}
    <div class="sw-note" style="margin:6px 0 0">Deklaracja w aplikacji nie jest podpisem w rozumieniu ustawy. Pokazuje, że warto zakładać komitet. Zapas 20 000 ponad ustawowe 100 000 pokrywa podpisy, które okażą się nieważne.</div></div>
   <div class="sw-acts"><button data-a="tekst"><i>${ico('doc')}</i>Czytaj projekt</button><button data-a="drzewo"><i>${ico('tree')}</i>Drzewo wersji</button><button data-a="pop"><i>${ico('pen')}</i>Zaproponuj zmianę</button></div>
   <button class="sw-big ghost" data-a="jak">Jak liczymy ranking?</button>
   <p class="sw-disc">Liczby deklaracji pochodzą z symulacji. Ranking liczy ten sam algorytm (NRA), co w działającym MVP SUWEREN.</p>`,
   bind(r){bindVote(r,p,b);on(r,'[data-a]',d=>{if(d.a==='tekst')open('tekst',{pid,vid:b.id});if(d.a==='drzewo')open('drzewo',{pid,sel:b.id});if(d.a==='pop')toChat('Chcę zaproponować zmianę w projekcie o e-głosowaniu',()=>S.swPoprawka());if(d.a==='jak')open('jak')})}};
 },
 tekst({pid,vid,tryb}){
  const p=proj(pid),v=ver(p,vid),par=v.rodzic&&ver(p,v.rodzic);tryb=tryb||(par?'zmiany':'calosc');
  const body=tryb==='zmiany'&&par?lawHTML(diffUnits(txt(par),txt(v))):plainLaw(v.jednostki);
  return {title:`Wersja ${v.nr}`,html:`
   <div class="sw-meta">${v.id===(best(p)||{}).id&&p.faza==='tworzenie'?`<span class="sw-pill best">najlepsza w rankingu</span>`:''}${v.autor} · ${dataPL(v.data)}</div>
   <h2 style="font-size:21px;line-height:26px">${v.tytul}</h2>
   ${v.zmiana?`<div class="sw-ai" style="margin:10px 0 14px">${aiTag()}<p>${v.zmiana}</p></div>`:''}
   ${par?`<div class="sw-tabs"><button data-t="zmiany" class="${tryb==='zmiany'?'on':''}">Zmiany wobec wersji ${par.nr}</button><button data-t="calosc" class="${tryb==='calosc'?'on':''}">Cały tekst</button></div>`:''}
   ${body}
   ${p.faza==='tworzenie'?`<div class="ui" style="margin-top:12px"><div class="hd"><div class="ic">${ico('up')}</div><div class="tt">Twój głos na wersję ${v.nr}</div></div>${voteBox(p,v)}</div>
   <div class="sw-acts" style="grid-template-columns:1fr 1fr"><button data-a="drzewo"><i>${ico('tree')}</i>Pokaż w drzewie</button><button data-a="cmp"><i>${ico('cmp')}</i>Porównaj z inną</button></div>`:''}`,
   bind(r){on(r,'.sw-tabs button',d=>{stack[stack.length-1].args.tryb=d.t;render()});if(p.faza==='tworzenie')bindVote(r,p,v);
    on(r,'[data-a]',d=>{if(d.a==='drzewo')open('drzewo',{pid,sel:vid});if(d.a==='cmp')open('porownaj',{pid,a:vid,b:best(p).id===vid?(v.rodzic||vid):best(p).id})})}};
 },
 drzewo({pid,sel}){
  const p=proj(pid);sel=sel||best(p).id;const v=ver(p,sel);
  return {title:'Drzewo wersji',html:`
   <p class="lead">Każde kółko to wersja projektu. Wielkość oznacza liczbę głosów, kolor ocenę w rankingu. Zielona ścieżka prowadzi do najlepszej wersji. Dotknij wersji, żeby ją zobaczyć.</p>
   <div class="sw-treebox">${treeSVG(p,sel)}</div>
   <div class="sw-scale"><span>niżej</span><span class="grad"></span><span>wyżej w rankingu</span></div>
   <div class="sw-legend"><span><i style="border:2px dashed var(--ok);border-radius:50%"></i>najlepsza</span><span><i style="border:2px dashed var(--warn);border-radius:50%"></i>nowa, obiecująca</span><span><i style="background:var(--ink);border-radius:50%;width:8px;height:8px"></i>Twój głos</span></div>
   <div class="ui sw-node"><div class="hd"><div class="ic">${ico('tree')}</div><div class="tt">Wersja ${v.nr}: ${v.tytul}<div class="sw-who">${v.autor} · ${dataPL(v.data)}</div></div></div>
    <div class="body">${pillsFor(p,v)}${v.zmiana?`<div style="margin-top:8px">${v.zmiana}</div>`:''}</div>
    <div class="sw-nra">${nraBar(v)}${nraList(v)}<div class="sw-nums" style="margin-top:10px"><span>ocena rankingu <b>${Math.round(v.wynik*100)}</b>/100</span><span>w tym tygodniu <b>${fmt(v.tydzien||0)}</b> głosów</span></div></div>
    ${voteBox(p,v)}
    <div class="sw-vote" style="padding-top:0"><button data-a="tekst">${ico('doc')}Czytaj</button><button data-a="cmp">${ico('cmp')}Porównaj</button></div></div>`,
   bind(r){r.querySelectorAll('.node').forEach(n=>{n.onclick=()=>{stack[stack.length-1].args.sel=n.dataset.v;const y=r.querySelector('.body').scrollTop;render();sheet.querySelector('.body').scrollTop=y;const f=sheet.querySelector(`.node[data-v="${n.dataset.v}"]`);f&&f.focus({preventScroll:true})};n.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();n.onclick()}}});
    bindVote(r,p,v);on(r,'[data-a]',d=>{if(d.a==='tekst')open('tekst',{pid,vid:sel});if(d.a==='cmp')open('porownaj',{pid,a:sel,b:sel===best(p).id?(v.rodzic||sel):best(p).id})})}};
 },
 porownaj({pid,a,b,tryb='ab'}){
  const p=proj(pid),A=ver(p,a),B=ver(p,b),L=lca(p,a,b);
  const path=x=>{const out=[];let c=ver(p,x);while(c&&c.id!==L.id){out.unshift(c.nr);c=ver(p,c.rodzic)}return [L.nr,...out].join(' → ')};
  const opts=sel=>p.wersje.map(v=>`<option value="${v.id}"${v.id===sel?' selected':''}>Wersja ${v.nr}: ${v.tytul}</option>`).join('');
  const body=tryb==='ab'?lawHTML(diffUnits(txt(A),txt(B)),{cls:'ab',onlyChanged:true}):lawHTML(diffUnits(txt(L),txt(tryb==='a'?A:B)),{onlyChanged:true,cls:tryb==='a'?'ab':''});
  return {title:'Porównanie wersji',html:`
   <div class="sw-pick"><label class="a"><small>Wersja A</small><select data-s="a">${opts(a)}</select></label><em>vs</em><label class="b"><small>Wersja B</small><select data-s="b">${opts(b)}</select></label></div>
   <p class="sw-path">Wspólny przodek: <b>wersja ${L.nr}</b>. Ścieżka A: ${path(a)}. Ścieżka B: ${path(b)}.</p>
   <div class="sw-tabs"><button data-t="ab" class="${tryb==='ab'?'on':''}">A ↔ B</button><button data-t="a" class="${tryb==='a'?'on':''}">Co zmieniło A</button><button data-t="b" class="${tryb==='b'?'on':''}">Co zmieniło B</button></div>
   ${body}
   <div class="sw-legend">${tryb==='ab'?`<span><i style="background:var(--swA-wash);box-shadow:inset 0 0 0 1.5px var(--swA)"></i>tylko w A</span><span><i style="background:var(--swB-wash);box-shadow:inset 0 0 0 1.5px var(--swB)"></i>tylko w B</span>`:`<span>Zmiany od wspólnego przodka (wersja ${L.nr}), pokazane są tylko zmienione jednostki.</span>`}</div>`,
   bind(r){r.querySelectorAll('select').forEach(s=>s.onchange=()=>{stack[stack.length-1].args[s.dataset.s]=s.value;render()});on(r,'.sw-tabs button',d=>{stack[stack.length-1].args.tryb=d.t;render()})}};
 },
 jak(){
  return {title:'Jak to działa',html:`
   <h2>Jak to działa</h2>
   <ol class="sw-steps">
    <li><b>Tożsamość z mObywatela</b>Głosujesz i piszesz po potwierdzeniu tożsamości. Jedna osoba to jeden głos, więc nie da się „nabić” poparcia kontami-widmami.</li>
    <li><b>Wersje jak gałęzie</b>Każdy może zaproponować zmianę. Powstaje wtedy nowa wersja w drzewie, a poprzednie zostają. Każdą wersję da się porównać z każdą inną przez ich wspólnego przodka.</li>
    <li><b>Ranking, który mierzy przekonywanie</b>Przy każdym głosie sprawdzamy, jak ta sama osoba głosowała na najbliższą wcześniejszą wersję w tej gałęzi (algorytm NRA). Przekonanie przeciwnika liczy się podwójnie, utrata zwolennika też. Wynik to dolna granica przedziału ufności, więc wersja, którą widziało niewiele osób, nie wygra przypadkiem.</li>
    <li><b>Bielik pomaga, człowiek decyduje</b>Polski model językowy Bielik streszcza projekty, wyjaśnia różnice między wersjami i przekłada propozycje pisane zwykłym językiem na język ustawy. Jego teksty są zawsze oznaczone i trzeba je sprawdzić przed publikacją.</li>
    <li><b>Deklaracje to nie podpisy</b>Głos „popieram” w aplikacji to deklaracja poparcia bez mocy prawnej. Gdy najlepsza wersja zbierze 120 000 deklaracji (100 000 wymaganych i zapas na podpisy nieważne), jej autorzy zakładają komitet.</li>
    <li><b>Zbiórka zgodna z ustawą</b>Komitet zbiera pierwsze 1000 podpisów i zawiadamia Marszałka Sejmu; od tej chwili tekstu nie wolno zmienić. Po ogłoszeniu w prasie ma 3 miesiące na 100 000 podpisów. Aplikacja przygotowuje kartę z Twoimi danymi i kodem QR: podpisujesz ją odręcznie i wysyłasz listem do komitetu (ustawa z 24 czerwca 1999 r., art. 6–10).</li>
    <li><b>Podpis w aplikacji (postulat)</b>Proponujemy, żeby poparcie można było złożyć podpisem w mObywatelu przez portal poparcia. W Sejmie jest już poselski projekt takiej zmiany. Aplikacja pokazuje, jak by to działało.</li>
    <li><b>Prywatność</b>Inni użytkownicy widzą liczby, nie nazwiska. Dane z kart poparcia dostaje tylko komitet, a przy sprawdzaniu Marszałek Sejmu i PKW.</li>
   </ol>
   <p class="sw-note">${D.bielik.model}. W wersji pokazowej odtwarzamy prawdziwe odpowiedzi modelu wygenerowane wcześniej; uruchomiona lokalnie z Bielikiem, aplikacja redaguje dowolne propozycje na żywo.</p>`};
 }
};
function projZbiorka(p){
 const v=p.wersje[0],signed=SWV[p.id].karta||SWV[p.id].podpis;
 return {title:'Projekt ustawy',html:`
  <div class="sw-meta"><span class="sw-pill zbiorka">${FAZA[p.faza]}</span>${p.kategoria}</div>
  <h2>${p.tytul}</h2><p class="lead">${p.akt}</p>${phases(p.faza)}
  <div class="ui pad"><div class="sw-bar" style="margin-top:0"><span style="width:${p.podpisy/p.prog*100}%"></span></div>
   <div class="sw-nums"><span><b>${fmt(p.podpisy)}</b> z ${fmt(p.prog)} podpisów dotarło</span><span>zostało <b>${dniDo(p.koniec)}</b> dni</span></div>
   <div class="sw-nums" style="margin-top:6px"><span>${fmt(p.karty)} kart wygenerowanych w aplikacji</span><span>dziś +${fmt(p.dzis)}</span></div>
   <div class="sw-nums" style="margin-top:6px"><span>${p.komitet}</span></div></div>
  <h3>Przebieg zgodnie z ustawą</h3><div class="ui pad">${steps(p.przebieg)}</div>
  <div class="sw-ai" style="margin-top:12px">${aiTag('Streszczenie: Bielik 11B')}<p>${p.streszczenie.replace(/\n+/g,' ')}</p></div>
  <h3>Tekst zamrożony do zbiórki</h3>${plainLaw(v.jednostki)}
  <p class="sw-note">Tę wersję wybrało w aplikacji ${fmt(v.za)} osób. Od przyjęcia zawiadomienia przez Marszałka Sejmu tekstu nie wolno zmienić (art. 7 ust. 2 ustawy), więc poprawki do niego nie są już przyjmowane.</p>
  <button class="sw-big" id="swSign"${signed?' disabled style="opacity:.55"':''}>${signed?rz('Karta poparcia przygotowana','Karta poparcia przygotowana'):'Poprzyj: karta do podpisu'}</button>
  <button class="sw-big ghost" id="swApp" style="margin-top:8px">Podpis w aplikacji (postulat)</button>`,
  bind(r){const s=r.querySelector('#swSign');if(!signed)s.onclick=()=>toChat('Chcę poprzeć projekt o bezpłatnym parkingu przy szpitalach',()=>S.swPodpis(true));r.querySelector('#swApp').onclick=()=>toChat('Jak wyglądałby podpis w aplikacji?',()=>signApp())}};
}
function projSejm(p){
 return {title:'Projekt ustawy',html:`
  <div class="sw-meta"><span class="sw-pill sejm">${FAZA[p.faza]}</span>${p.kategoria}</div>
  <h2>${p.tytul}</h2><p class="lead">${p.akt}</p>${phases(p.faza)}
  <div class="sw-ai">${aiTag('Streszczenie')}<p>${p.streszczenie}</p></div>
  <h3>Przebieg</h3>
  <div class="ui"><div class="rows" style="padding-top:4px">${p.etapy.map(([k,v])=>`<div class="row"><span>${k}</span><b>${v}</b></div>`).join('')}</div></div>
  <p class="sw-note">Obywatelski projekt nie przepada z końcem kadencji Sejmu. Powiadomimy Cię o kolejnych czytaniach i głosowaniu.</p>`};
}
function steps(list){return `<ol class="sw-flow">${list.map(([t,d,st])=>`<li class="${st||''}"><b>${t}</b><small>${d}</small></li>`).join('')}</ol>`}
function pillsFor(p,v){const b=best(p),out=[];if(v.id===b.id)out.push('<span class="sw-pill best">★ najlepsza w rankingu</span>');if(v.id===p.obiecujaca)out.push('<span class="sw-pill new">nowa, obiecująca</span>');if(v.mine)out.push('<span class="sw-pill new">Twoja wersja</span>');
 const m=SWV[p.id][v.id];if(m)out.push(`<span class="sw-pill ${m===1?'best':'zbiorka'}">${m===1?rz('poparłaś','poparłeś'):rz('byłaś przeciw','byłeś przeciw')}</span>`);return out.length?`<div class="sw-meta" style="margin:0">${out.join('')}</div>`:''}
function nraBar(v){const s=v.stat,t=Object.values(s).reduce((a,b)=>a+b,0)||1;return `<div class="stack" aria-hidden="true">${['ra','aa','na','nr','rr','ar'].map(k=>`<span class="${KAT[k][1]}" style="width:${s[k]/t*100}%"></span>`).join('')}</div>`}
function nraList(v){const s=v.stat;return `<dl>${['na','aa','ra','nr','rr','ar'].map(k=>`<dt class="${KAT[k][1]}"></dt><dd>${KAT[k][0]}</dd><dd class="n">${fmt(s[k])}</dd>`).join('')}</dl>
 <div class="hint">Przekonała ${fmt(s.ra)} osób, które były przeciw wcześniejszej wersji, i straciła ${fmt(s.ar)} dotychczasowych zwolenników.</div>`}
function voteBox(p,v){const m=SWV[p.id][v.id];
 return `<div class="sw-vote"><button class="za${m===1?' on':''}" data-vote="1" data-v="${v.id}">${ico('up')}Popieram</button><button class="pr${m===-1?' on':''}" data-vote="-1" data-v="${v.id}">${ico('down')}Jestem przeciw</button></div>`}
function bindVote(r,p,v){r.querySelectorAll('[data-vote]').forEach(b=>b.onclick=()=>{const val=+b.dataset.vote;if(SWV[p.id][v.id]===val)return;const res=vote(p.id,v.id,val);
 const y=sheet.querySelector('.body').scrollTop;render();sheet.querySelector('.body').scrollTop=y;showToast(`${ico('check')} Głos zapisany. `+voteMsg(p,res,val).replace(/<\/?b>/g,''))})}
function lca(p,a,b){const s=new Set();let c=ver(p,a);while(c){s.add(c.id);c=c.rodzic&&ver(p,c.rodzic)}c=ver(p,b);while(c&&!s.has(c.id))c=c.rodzic&&ver(p,c.rodzic);return c||p.wersje[0]}

/* ---------- version tree (tidy layout, radius = votes, colour = ranking score) ---------- */
function treeSVG(p,sel){
 const kids={},root=p.wersje.find(v=>!v.rodzic);p.wersje.forEach(v=>{if(v.rodzic)(kids[v.rodzic]=kids[v.rodzic]||[]).push(v.id)});
 const pos={};let leaf=0,maxD=0;
 (function walk(id,d){maxD=Math.max(maxD,d);const k=kids[id]||[];if(!k.length){pos[id]={x:leaf++,d};return}k.forEach(c=>walk(c,d+1));const xs=k.map(c=>pos[c].x);pos[id]={x:(Math.min(...xs)+Math.max(...xs))/2,d}})(root.id,0);
 const W=340,pad=30,DY=66,H=maxD*DY+64,X=x=>leaf>1?pad+x*(W-2*pad)/(leaf-1):W/2,Y=d=>34+d*DY;
 const maxV=Math.max(...p.wersje.map(v=>v.za+v.przeciw)),R=v=>11+13*Math.sqrt((v.za+v.przeciw)/maxV);
 const lo=Math.min(...p.wersje.map(v=>v.wynik)),hi=Math.max(...p.wersje.map(v=>v.wynik));
 const col=v=>{const t=hi>lo?(v.wynik-lo)/(hi-lo):1;const c=t<.5?mix([217,219,227],[168,201,176],t*2):mix([168,201,176],[46,125,50],(t-.5)*2);return `rgb(${c.join(',')})`};
 const b=best(p),hot=new Set();let c=b;while(c){hot.add(c.id);c=c.rodzic&&ver(p,c.rodzic)}
 const edges=p.wersje.filter(v=>v.rodzic).map(v=>{const a=pos[v.rodzic],z=pos[v.id];const x1=X(a.x),y1=Y(a.d),x2=X(z.x),y2=Y(z.d),my=(y1+y2)/2;return `<path class="edge${hot.has(v.id)?' hot':''}" d="M${x1} ${y1} C ${x1} ${my}, ${x2} ${my}, ${x2} ${y2}"/>`}).join('');
 const nodes=p.wersje.map(v=>{const x=X(pos[v.id].x),y=Y(pos[v.id].d),r=R(v),m=SWV[p.id][v.id];
  return `<g class="node${v.id===sel?' sel':''}" data-v="${v.id}" role="button" aria-label="Wersja ${v.nr}: ${escH(v.tytul)}" tabindex="0">
   ${v.id===b.id?`<circle class="ring" cx="${x}" cy="${y}" r="${r+5}"/>`:''}${v.id===p.obiecujaca?`<circle class="ring new" cx="${x}" cy="${y}" r="${r+5}"/>`:''}
   <circle class="c" cx="${x}" cy="${y}" r="${r}" fill="${col(v)}"/>
   <text x="${x}" y="${y+4}" text-anchor="middle">${v.nr}</text>
   ${m?`<circle class="mine" cx="${x+r*.75}" cy="${y-r*.75}" r="4"/>`:''}</g>`}).join('');
 return `<svg class="sw-tree" viewBox="0 0 ${W} ${H}" role="group" aria-label="Drzewo wersji projektu">${edges}${nodes}</svg>`;
}
const mix=(a,b,t)=>a.map((x,i)=>Math.round(x+(b[i]-x)*t));

/* ---------- chat scenarios ---------- */
const park=()=>proj('parking'),wsp=()=>proj('wspolnoty');
S.swStart=async()=>{
 await say('Tu możesz współtworzyć obywatelskie projekty ustaw: czytać je, proponować zmiany, głosować nad wersjami i podpisywać się pod tymi, które trafią do zbiórki. Każdy głos jest potwierdzony Twoją tożsamością, więc liczy się jedna osoba, jeden głos.');
 chips([{label:'Przeglądaj projekty',go:()=>open('lista')},{label:'Mam pomysł na zmianę prawa',go:S.swPomysl},{label:'Trwające zbiórki podpisów',go:()=>S.swPodpis()}]);
};
S.swPomysl=async()=>{
 await say('Opisz swój pomysł jednym zdaniem. Najpierw sprawdzę, czy ktoś nie pisze już podobnego projektu: razem łatwiej zebrać 100 000 podpisów.');
 pending=t=>S.swIdea(t);
 chips([{label:'Głosowanie wspólnoty w aplikacji',say:'Chcę, żeby wspólnota mieszkaniowa mogła głosować nad uchwałami w aplikacji, a nie tylko na zebraniach.',go:()=>S.swIdea()}]);
};
S.swIdea=async(t)=>{
 if(t&&!/wspoln|uchwal|zebrani|mieszkan/.test(norm(t))){await say('W wersji pokazowej sprawdzam podobne projekty dla jednego przykładu. Wybierz go poniżej, a pokażę, jak działa wyszukiwanie duplikatów.');return S.swPomysl()}
 const p=wsp(),b=best(p);
 await say(`<span class="sw-ai-inline">${ico('spark')}Bielik</span><br>${D.dedup.odpowiedz||'Podobny projekt już istnieje.'}`);
 await info({icon:'para',title:p.tytul,body:p.krotki,rows:[['Wersje',String(p.wersje.length)],['Popiera',fmt(p.popierajacy)+' osób'],['Prowadzi','wersja '+b.nr+': '+b.tytul]],source:'Inicjatywy obywatelskie'});
 chips([{label:'Pokaż projekt',go:()=>open('projekt',{pid:'wspolnoty'})},{label:'Zaproponuj w nim zmianę',go:()=>S.swPoprawka()},{label:'Mimo to załóż nowy',go:async()=>{await say('Nowy projekt zakładasz w trzech krokach: opisujesz problem, Bielik pomaga napisać pierwszą wersję przepisu, a Ty wybierasz, którą ustawę zmieniasz. Zanim go opublikujesz, pokażę Ci jeszcze raz podobne projekty, żeby głosy się nie rozproszyły.')}}]);
};
S.swPoprawka=async()=>{
 const p=wsp(),b=best(p);
 await say(`Zmianę dopiszemy do wersji, która prowadzi w rankingu: <b>wersja ${b.nr}, „${b.tytul}”</b>. Napisz zwykłymi słowami, co chcesz zmienić, a Bielik zapisze to językiem ustawy.`);
 pending=t=>SW.live?draftLive(t):(async()=>{await say('W wersji pokazowej Bielik pracuje na przygotowanych przykładach. Wybierz jeden z nich. Gdy aplikację uruchomisz lokalnie z Bielikiem, wpiszesz dowolną zmianę.');S.swPoprawka()})();
 chips(D.poprawki.map(x=>({label:x.chip,say:x.prosba,go:()=>draft(x)})));
 if(SW.live)await say(`<span class="sw-live"></span> Bielik działa na tym komputerze, więc możesz też wpisać własną propozycję.`);
};
async function draft(x,live){
 const p=wsp(),base=ver(p,x.baza||best(p).id);
 if(!live){const ty=el('<div class="typing"><i></i><i></i><i></i></div>');msgs.append(ty);end();await sleep(1500);ty.remove()}
 const ops=diffUnits(txt(base),x.tekst.join('\n'));
 await info({icon:'pen',title:'Twoja poprawka w języku ustawy',body:`${aiTag(live?'Bielik 11B, na żywo':'Bielik 11B')}<div style="margin:8px 0 10px">${x.streszczenie}</div>${lawHTML(ops,{onlyChanged:true})}`,
  note:'Pokazuję tylko zmienione jednostki. Tekst napisał model językowy: przeczytaj go, zanim opublikujesz.',source:'Na bazie wersji '+base.nr});
 await confirmCard({icon:'tree',title:'Opublikować jako nową wersję?',rows:[['Na bazie','wersja '+base.nr+': '+base.tytul],['Autor',autor()+' (tożsamość z mObywatela)'],['Widoczność','publiczna, z imieniem i inicjałem'],['Twój głos','za, automatycznie']],label:'Opublikuj',
  then:async()=>{
   const nr=p.wersje.length+1,id='s'+nr,st={na:1,aa:0,ra:0,nr:0,rr:0,ar:0};
   const anc=nearestRated(p,base.id)||(SWV[p.id][base.id]?base.id:null);
   if(anc){st.na=0;st[SWV[p.id][anc]===1?'aa':'ra']=1}
   p.wersje.push({id,nr,rodzic:base.id,tytul:x.chip||'Poprawka '+autor(),autor:autor(),data:new Date().toISOString().slice(0,10),jednostki:x.tekst,zmiana:x.streszczenie,stat:st,za:1,przeciw:0,wynik:score(st),tydzien:1,mine:true,_k:Object.keys(st).find(k=>st[k])});
   SWV[p.id][id]=1;
   await result({title:'Wersja '+nr+' opublikowana',rows:[['Gałąź','od wersji '+base.nr],['Głosy','1 za (Twój)'],['Ranking','ocena pojawi się, gdy zagłosuje więcej osób']],source:'Inicjatywy obywatelskie, godz. '+now()});
   await say('Powiadomię osoby, które głosowały na wersję '+base.nr+', że jest nowa propozycja. Ranking najpierw ocenia nowe wersje ostrożnie: musi je zobaczyć wystarczająco dużo osób.');
   chips([{label:'Pokaż w drzewie',go:()=>open('drzewo',{pid:'wspolnoty',sel:id})},{label:'Porównaj z wersją '+base.nr,go:()=>open('porownaj',{pid:'wspolnoty',a:base.id,b:id})}]);
  }});
}
S.swNowa=async()=>{
 const p=wsp(),v=ver(p,p.obiecujaca),par=ver(p,v.rodzic);
 await say(`W projekcie <b>${p.tytul}</b> pojawiła się wersja ${v.nr}: „${v.tytul}”. Autor: ${v.autor}.`);
 await info({icon:'tree',title:'Co zmienia wersja '+v.nr,body:`${aiTag()}<div style="margin:8px 0 10px">${v.zmiana}</div>${lawHTML(diffUnits(txt(par),txt(v)),{onlyChanged:true})}`,rows:[['Głosy',fmt(v.za)+' za, '+fmt(v.przeciw)+' przeciw'],['Ocena rankingu',Math.round(v.wynik*100)+'/100']],source:'Porównanie z wersją '+par.nr});
 const vt=val=>async()=>{const r=vote(p.id,v.id,val);await say(voteMsg(p,r,val));chips([{label:'Pokaż w drzewie',go:()=>open('drzewo',{pid:p.id,sel:v.id})},{label:'Pokaż cały projekt',go:()=>open('projekt',{pid:p.id})}])};
 chips([{label:'Popieram',go:vt(1)},{label:'Jestem przeciw',go:vt(-1)},{label:'Pokaż w drzewie',go:()=>open('drzewo',{pid:p.id,sel:v.id})}]);
};
S.swPodpis=async(direct)=>{
 const p=park();
 if(!direct){
  await say(`Projekt <b>${p.tytul}</b> zbiera podpisy: do komitetu dotarło ${fmt(p.podpisy)} z ${fmt(p.prog)}. Zostało ${dniDo(p.koniec)} dni.`);
  await info({icon:'para',title:p.tytul,body:`${aiTag()}<div style="margin-top:8px">${p.streszczenie.replace(/\n+/g,' ')}</div>`,rows:[['Komitet',p.komitet],['Podpisy',fmt(p.podpisy)+' / '+fmt(p.prog)],['Zbiórka do',new Date(p.koniec).toLocaleDateString('pl-PL')]],source:'Wersja zamrożona do zbiórki'});
  chips([{label:'Poprzyj projekt',go:sign},{label:'Przeczytaj projekt',go:()=>open('projekt',{pid:'parking'})},{label:'Podpis w aplikacji (postulat)',go:signApp}]);
  return;
 }
 sign();
};
async function sign(){
 const p=park();
 if(SWV[p.id].karta){await say(rz('Już przygotowałaś','Już przygotowałeś')+' kartę poparcia dla tego projektu. Jeśli jeszcze jej nie wysłałeś, znajdziesz ją w Plikach.');return}
 await say('Dziś ważny jest tylko własnoręczny podpis na wykazie poparcia (art. 9 ust. 2 ustawy). Przygotuję kartę z Twoimi danymi z rejestru PESEL: wystarczy ją wydrukować, podpisać i wysłać do komitetu.');
 await confirmCard({icon:'print',title:'Przygotować kartę poparcia?',
  rows:[['Projekt',p.tytul],['Komitet',p.komitet],['Imię i nazwisko',OS.moje.imie_nazwisko],['PESEL',maskP(OS.moje.pesel)],['Adres zamieszkania',OS.moje.adres],['Wysyłka','list albo paczkomat do komitetu, do '+new Date(p.koniec).toLocaleDateString('pl-PL')]],
  note:'Udzielonego poparcia nie można wycofać (art. 9 ust. 3). Dane z karty zobaczy komitet, a przy sprawdzaniu podpisów Marszałek Sejmu i PKW.',
  label:'Przygotuj kartę',source:'Rejestr PESEL · wzór wykazu poparcia',
  then:async()=>{
   p.karty++;SWV[p.id].karta=1;
   await card(`<div class="ui"><div class="hd"><div class="ic">${ico('print')}</div><div class="tt">Karta poparcia do druku</div></div>
    <div class="body"><div class="sw-card">
     <div class="h"><b>${p.komitet}</b><span>Wykaz obywateli popierających projekt: ${p.akt.replace(/^Projekt /,'projekt ')} („${p.tytul}”)</span></div>
     <div class="r"><span>Imię i nazwisko</span><b>${OS.moje.imie_nazwisko}</b></div><div class="r"><span>Adres zamieszkania</span><b>${OS.moje.adres}</b></div>
     <div class="r"><span>PESEL</span><b>${OS.moje.pesel.split('').join(' ')}</b></div><div class="r sig"><span>Własnoręczny podpis</span><b></b></div>
     <div class="q">${qrSVG(17)}<small>Kod na marginesie przyspiesza liczenie kart w komitecie. Zawiera numer karty, nie Twoje dane.</small></div></div></div>
    <div class="note">Karta trafiła do Plików i do skrzynki. Pokazuję ją w formie poglądowej; w pełnej wersji odpowiada urzędowemu wzorowi wykazu.</div></div>`);
   await result({title:'Karta gotowa, czekamy na list',rows:[['Co teraz','wydrukuj, podpisz odręcznie, wyślij'],['Termin','list musi dotrzeć przed '+new Date(p.koniec).toLocaleDateString('pl-PL')],['Status','powiadomię Cię, gdy komitet ją policzy']],source:'Inicjatywy obywatelskie, godz. '+now()});
   chips([{label:'Przypomnij za 3 dni',go:()=>result({title:'Przypomnienie ustawione',rows:[['Kiedy','za 3 dni, 18:00'],['Treść','Wyślij kartę poparcia: '+p.tytul]]})},{label:'A gdyby można było podpisać w aplikacji?',go:signApp}]);
  }});
}
async function signApp(){
 const p=park();
 await say('Tak wyglądałoby poparcie, gdyby Sejm przyjął nasz <b>postulat</b>: podpis osobisty w mObywatelu przez portal poparcia, bez drukowania i poczty. Taki poselski projekt już jest w Sejmie. <b>Dziś ten podpis nie byłby jeszcze ważny.</b>');
 await confirmCard({icon:'sign',title:'Poparcie projektu ustawy (postulat)',
  rows:[['Projekt',p.tytul],['Komitet',p.komitet],['Imię i nazwisko',OS.moje.imie_nazwisko],['PESEL',maskP(OS.moje.pesel)],['Adres zamieszkania',OS.moje.adres],['Podpis','podpis osobisty w mObywatelu']],
  note:'W tym modelu komitet widziałby tylko liczbę podpisów, a dane trafiałyby wprost do sprawdzenia przez Marszałka Sejmu i PKW. Jeden PESEL to jeden podpis.',
  label:'Podpisz (pokaz)',source:'Rejestr PESEL · portal poparcia (postulat)',
  then:async()=>{
   SWV[p.id].podpis=1;
   await result({title:'Tak wyglądałoby potwierdzenie',rows:[['Podpis','złożony w aplikacji (pokaz)'],['Godzina',now()],['Ważność dziś','brak: wymagana karta papierowa']],source:'Postulat zmiany ustawy o wykonywaniu inicjatywy ustawodawczej'});
   chips([{label:'Przygotuj kartę do podpisu',go:sign},{label:'Inne projekty',go:()=>open('lista')}]);
  }});
}

/* ---------- live drafting with a local Bielik (only when the app runs on this computer) ---------- */
const SW={live:false,open,close};window.SW=SW;
(async()=>{
 if(!/^(localhost|127\.0\.0\.1)$/.test(location.hostname)||/bielik=off/.test(location.search))return;
 try{const c=new AbortController();setTimeout(()=>c.abort(),900);const r=await fetch(OLLAMA+'/api/tags',{signal:c.signal});const j=await r.json();SW.live=(j.models||[]).some(m=>m.name===BIELIK_MODEL)}catch(e){}
})();
async function bielik(system,user,onText){
 const r=await fetch(OLLAMA+'/v1/chat/completions',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({model:BIELIK_MODEL,temperature:.2,stream:true,max_tokens:1200,messages:[{role:'system',content:system},{role:'user',content:user}]})});
 const rd=r.body.getReader(),dec=new TextDecoder();let buf='',out='';
 for(;;){const {done,value}=await rd.read();if(done)break;buf+=dec.decode(value,{stream:true});let i;
  while((i=buf.indexOf('\n'))>=0){const line=buf.slice(0,i).trim();buf=buf.slice(i+1);if(!line.startsWith('data:')||line.includes('[DONE]'))continue;
   try{const d=JSON.parse(line.slice(5)).choices[0].delta.content||'';out+=d;onText&&onText(out)}catch(e){}}}
 return out.trim();
}
const SYS_LEGIS='Jesteś doświadczonym legislatorem. Redagujesz przepisy zgodnie z Zasadami techniki prawodawczej: zachowujesz numerację jednostek redakcyjnych, polskie cudzysłowy „…” i styl ustawy. Nie dodajesz komentarzy.';
const SYS_PLAIN='Jesteś asystentem w aplikacji publicznej. Objaśniasz przepisy prostym, życzliwym językiem dla zwykłych ludzi. Piszesz po polsku, krótko, bez żargonu prawniczego, bez wstępów typu „Oto” i bez list punktowanych.';
async function draftLive(t){
 const p=wsp(),base=best(p);
 const bub=el(`<div class="msg bot"><span class="sw-ai-inline"><span class="sw-live"></span>Bielik redaguje na żywo…</span><div class="sw-stream"></div></div>`);msgs.append(bub);end();
 const box=bub.querySelector('.sw-stream');
 try{
  const text=await bielik(SYS_LEGIS,`Projekt ustawy (każda jednostka redakcyjna w osobnej linii):\n${txt(base)}\n\nPropozycja obywatela, napisana językiem potocznym:\n„${t}”\n\nWprowadź do projektu zmianę realizującą tę propozycję. Zmień tylko to, co konieczne; jeśli dodajesz ustęp, popraw numerację kolejnych ustępów i przenieś zamykający cudzysłów oraz znaki „”.” na koniec ostatniego ustępu artykułu 23a. Zwróć WYŁĄCZNIE pełny tekst projektu po zmianie, jednostka po jednostce, w osobnych liniach.`,s=>{box.textContent=s.slice(-260);end()});
  const units=text.split('\n').map(s=>s.trim()).filter(s=>s&&!s.startsWith('```'));
  box.textContent='Gotowe. Piszę jeszcze krótkie streszczenie zmiany…';
  const sum=await bielik(SYS_PLAIN,`Poprzednia wersja projektu:\n${txt(base)}\n\nNowa wersja:\n${units.join('\n')}\n\nJednym zdaniem (do 25 słów): co zmienia nowa wersja? Zacznij od czasownika.`);
  bub.remove();
  await draft({tekst:units,streszczenie:sum,baza:base.id,chip:t.length>48?t.slice(0,46)+'…':t},true);
 }catch(e){bub.remove();await say('Nie udało się połączyć z Bielikiem na tym komputerze. Wybierz jeden z przygotowanych przykładów.');S.swPoprawka()}
}

/* ---------- hooks into the app ---------- */
const swIntent=n=>/parking|zbiork|podpis\w* (pod|projekt)|poprzec|poprze/.test(n)?'podpis':/co nowego|nowa wersj/.test(n)&&/glosowa|wspolnot/.test(n)?'nowa':/poprawk|zaproponow|zmiane w projekcie/.test(n)?'poprawka':/wspolnot|uchwal/.test(n)?'idea':/zmienic prawo|zmiane prawa|ustaw|inicjatyw|projekt|suweren|petycj/.test(n)?'start':null;
const _send=send;
send=function(t){
 const k=t&&!pending&&swIntent(norm(t));
 if(!k)return _send(t);
 enterChat();act(()=>{addUser(t);({podpis:()=>S.swPodpis(),nowa:S.swNowa,poprawka:S.swPoprawka,idea:()=>S.swIdea(t),start:S.swStart})[k]()});
};
const _openDoc=openDoc;openDoc=function(id){if(id==='suweren')return open('lista');return _openDoc(id)};
// header shortcut next to the other icons
{const b=document.createElement('button');b.className='ico swbtn';b.setAttribute('aria-label','Inicjatywy obywatelskie');b.innerHTML=ico('para');b.onclick=()=>{closeHist();open('lista')};$('#qrBtn').before(b)}
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&sheet.classList.contains('on'))back()});
// desktop: concept panel next to the phone
{const a=document.createElement('aside');a.className='sw-aside';
 a.innerHTML=`<div class="mark"><img src="assets/znak.svg" alt=""><div><b>SUWEREN</b><small>koncepcja modułu do aplikacji mObywatel</small></div></div>
 <h1>Obywatelskie projekty ustaw pisane wspólnie, w telefonie</h1>
 <p>Każdy może zaproponować zmianę prawa albo poprawkę do cudzego projektu. Wersje tworzą drzewo, a ranking wskazuje tę, która najlepiej przekonuje ludzi. Gdy najlepsza wersja zbierze 120 000 deklaracji, rusza zbiórka 100 000 podpisów zgodna z ustawą: aplikacja przygotowuje kartę, którą podpisujesz i wysyłasz listem.</p>
 <p><b>Przejdź przez pokaz:</b></p>
 <ol><li>Dotknij karty <b>Inicjatywy obywatelskie</b> albo ikony <b>§</b> u góry.</li><li>Otwórz projekt o e-głosowaniu, zobacz drzewo wersji i porównaj dwie wersje.</li><li>W czacie wybierz <b>Chcę zmienić prawo</b>: Bielik sprawdzi duplikaty i zapisze Twoją poprawkę językiem ustawy.</li><li>Poprzyj zbiórkę o parkingu przy szpitalach: karta do podpisu dziś i podpis w aplikacji jako postulat.</li></ol>
 <p>Pokaż jako: ${Object.values(OSOBY).map(o=>`<button data-o="${o.id}">${o.imie}</button>`).join(' · ')}</p>
 <div class="disc">Koncepcja na mObywatel Challenge, zbudowana na otwartym prototypie mObywatel.ai (licencja MIT, © Janusz Cieszyński). Nie jest to oficjalna aplikacja mObywatel ani usługa administracji publicznej. Osoby, projekty i liczby głosów są przykładowe. Teksty oznaczone „Bielik” wygenerował polski model językowy Bielik 11B (SpeakLeash).</div>`;
 document.body.prepend(a);a.querySelectorAll('[data-o]').forEach(b=>b.onclick=()=>zmienOsobe(b.dataset.o));}
// short intro for anyone without the desktop side panel (phones, narrow laptops); shown once per browser
{let seen=false;try{seen=localStorage.getItem('swIntro')==='1'}catch(e){}
 if(!seen&&!/[?&]suweren=1/.test(location.search)&&!matchMedia('(min-width:1100px)').matches){
  const x=document.createElement('div');x.className='sw-intro';x.setAttribute('role','dialog');x.setAttribute('aria-modal','true');x.setAttribute('aria-labelledby','swIntroH');
  x.innerHTML=`<div class="box"><img src="assets/znak.svg" alt=""><h2 id="swIntroH">SUWEREN w mObywatelu</h2>
   <p>Koncepcja modułu, w którym obywatele wspólnie piszą projekty ustaw, głosują nad wersjami i zbierają podpisy pod inicjatywą ustawodawczą.</p>
   <p class="s">Prototyp na mObywatel Challenge. Dane są przykładowe, a teksty oznaczone „Bielik” napisał polski model językowy.</p>
   <button class="sw-big" id="swIntroGo">Zobacz inicjatywy</button><button class="sw-big ghost" id="swIntroNo" style="margin-top:8px">Rozejrzę się sam</button></div>`;
  app.append(x);requestAnimationFrame(()=>x.classList.add('on'));
  const done=()=>{try{localStorage.setItem('swIntro','1')}catch(e){}x.classList.remove('on');setTimeout(()=>x.remove(),300)};
  x.querySelector('#swIntroGo').onclick=()=>{done();open('lista')};x.querySelector('#swIntroNo').onclick=done;
 }}
// static hosting has no server: hide the reference prototype's features that need one (data transfer by "znak", QR scan)
setTimeout(()=>{if(!window.AGENT_INFO)app.classList.add('sw-static')},1500);
document.title='SUWEREN w mObywatelu (koncepcja)';
if(/[?&]suweren=1/.test(location.search))setTimeout(()=>open('lista'),300);
})();
