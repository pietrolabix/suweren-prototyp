/* SUWEREN: collaborative drafting of citizens' bills, plugged into the mObywatel.ai prototype (MIT).
   Lives in its own "Prawo" tab next to "Dokumenty": browsing in a stack of screens, every action on a bill
   (vote, amendment, support card) in a bottom sheet over it. Data: suweren/dane.js. */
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
Object.assign(I,{
 x:'<path d="M6.5 6.5l11 11M17.5 6.5l-11 11"/>',
 chev:'<path d="m9.5 6 6 6-6 6"/>',
 plus:'<path d="M12 5v14M5 12h14"/>',
 play:'<path d="M8 5.5v13l10.5-6.5z"/>',
 swbell:'<path d="M6.5 16.5V11a5.5 5.5 0 0 1 11 0v5.5l1.5 1.5H5zM10 20.5a2 2 0 0 0 4 0"/>'
});
const datS=d=>new Date(d).toLocaleDateString('pl-PL');
const mix=(a,b,t)=>a.map((x,i)=>Math.round(x+(b[i]-x)*t));
// colour of a version = its ranking score, relative to the other versions of the same bill
function colScale(p){const ws=p.wersje.map(v=>v.wynik),lo=Math.min(...ws),hi=Math.max(...ws);
 return v=>{const t=hi>lo?(v.wynik-lo)/(hi-lo):1,c=t<.5?mix([217,219,227],[168,201,176],t*2):mix([168,201,176],[46,125,50],(t-.5)*2);return {bg:`rgb(${c.join(',')})`,ink:t<.55?'#1b1c20':'#fff'}}}

/* ---------- shell: the "Prawo" tab is a full-screen layer with a stack of screens ---------- */
const sheet=document.createElement('div');sheet.className='sheet sw';sheet.id='sw';sheet.setAttribute('role','dialog');sheet.setAttribute('aria-label','Prawo: inicjatywy obywatelskie');
app.append(sheet);
const toast=document.createElement('div');toast.className='sw-toast';toast.setAttribute('role','status');app.append(toast);
let toastT;function showToast(h){toast.innerHTML=h;toast.classList.add('on');clearTimeout(toastT);toastT=setTimeout(()=>toast.classList.remove('on'),4200)}
let stack=[];
function show(){$('#detail').classList.remove('on');closeHist();sheet.classList.add('on')}
// open a screen on top of the current one (or on top of the list when the tab was closed)
function open(name='lista',args={}){if(!sheet.classList.contains('on')||name==='lista')stack=[{name:'lista',args:{}}];if(name!=='lista')stack.push({name,args});render();show()}
// jump to a screen with only the list under it (guide steps, shortcuts from the home screen and chat)
function openAt(name='lista',args={}){stack=[{name:'lista',args:{}}];if(name!=='lista')stack.push({name,args});render();show()}
function back(){if(stack.length>1){stack.pop();render(true)}else close()}
function close(){closeBs();sheet.classList.remove('on');stack=[]}
const cur=()=>stack[stack.length-1];
function render(isBack){
 const {name,args}=cur(),scr=SCREENS[name](args),root=stack.length===1;
 const top=getComputedStyle($('.status')).display!=='none'?50:6;
 const nav=root?`<div class="nav sw-tnav"><button id="swDocs">Dokumenty</button><b aria-current="page">Prawo</b></div>`
  :`<div class="nav"><button class="back" id="swBack">${ico('back')}Wróć</button><b>${scr.title}</b><span></span></div>`;
 sheet.innerHTML=`<div style="height:${top}px;flex:none"></div>${nav}<div class="body">${guideHTML()}<div class="sw-screen${isBack?' sw-back':''}">${scr.html}</div></div>${scr.foot?`<div class="sw-foot">${scr.foot}</div>`:''}`;
 sheet.classList.toggle('has-foot',!!scr.foot);
 if(root)$('#swDocs').onclick=close;else $('#swBack').onclick=back;
 sheet.querySelector('.body').scrollTop=0;
 on(sheet,'[data-g]',d=>guide(+d.g));
 scr.bind&&scr.bind(sheet);
}
// re-render the current screen without jumping to the top (after a vote)
function refresh(){const b=sheet.querySelector('.body'),y=b?b.scrollTop:0;render();const n=sheet.querySelector('.body');n.scrollTop=y;n.querySelector('.sw-screen').style.animation='none'}
const on=(root,sel,fn)=>root.querySelectorAll(sel).forEach(b=>b.onclick=e=>fn(b.dataset,b,e));

/* ---------- bottom sheet for every action on a bill: vote details, amendment, support card ---------- */
const bsEl=document.createElement('div');bsEl.className='sw-bs';
bsEl.innerHTML=`<div class="scrim"></div><div class="panel" role="dialog" aria-modal="true" aria-labelledby="swBsH"><div class="grab"></div><div class="bh"><b id="swBsH"></b><button class="x" aria-label="Zamknij">${ico('x')}</button></div><div class="bb"></div></div>`;
app.append(bsEl);
bsEl.querySelector('.scrim').onclick=()=>closeBs();bsEl.querySelector('.x').onclick=()=>closeBs();
function bs(title,html,bind){bsEl.querySelector('#swBsH').textContent=title;const bb=bsEl.querySelector('.bb');bb.innerHTML=html;bb.scrollTop=0;bsEl.classList.add('on');bind&&bind(bb)}
function closeBs(){bsEl.classList.remove('on')}
const thinking=async(bb,label)=>{bb.innerHTML=`<div class="sw-think">${aiTag()}<span>${label}</span><div class="typing"><i></i><i></i><i></i></div></div>`;await sleep(1300)};

/* ---------- interactive tour: highlights what to tap and waits until the user taps it ---------- */
const CH=['Poprawka z Bielikiem','Zbiórka zgodna z ustawą','Projekt w Sejmie','Nowy pomysł bez duplikatów'];
const TOUR=[
 {ch:0,sel:'.sw-tabp',t:'Zakładka Prawo',h:'Obywatelskie projekty ustaw mają własną zakładkę obok dokumentów. Dotknij jej.'},
 {ch:0,sel:'#sw .sw-proj[data-p="wspolnoty"]',t:'Projekt pisany wspólnie',h:'Ten projekt ma 14 wersji od obywateli. Otwórz go.'},
 {ch:0,sel:'#sw .sw-kpi',info:true,t:'Stan projektu w jednym rzędzie',h:'Deklaracje prowadzącej wersji, jej ocena w rankingu i liczba wszystkich wersji.'},
 {ch:0,sel:'#sw .sw-foot .am',t:'Zaproponuj poprawkę',h:'Dotknij <b>Poprawka</b>. Piszesz zwykłymi słowami, a Bielik zapisuje to językiem ustawy.'},
 {ch:0,sel:'.sw-bs.on .sw-opt',t:'Wybierz propozycję',h:'W tej wersji pokazu Bielik nie jest podłączony na żywo, więc wybierasz gotowy przykład z odpowiedzią nagraną wcześniej. W pełnej wersji wpiszesz tu własną propozycję.'},
 {ch:0,sel:'.sw-bs.on [data-k="pub"]',t:'Sprawdź i opublikuj',h:'Bielik pokazał zmienione przepisy. Opublikuj nową wersję; potwierdzisz ją Face ID.'},
 {ch:0,sel:'#sw .sw-vrow.hl',info:true,t:'Twoja wersja w drzewie',h:'Nowa gałąź wyrasta z prowadzącej wersji. Ranking oceni ją, gdy zagłosuje więcej osób.'},
 {ch:1,go:()=>openAt('projekt',{pid:'parking'}),sel:'#sw .sw-kpi',info:true,t:'Zbiórka podpisów',h:'Ten projekt wygrał już ranking. Komitet zbiera 100 000 podpisów na papierze, jak wymaga ustawa.'},
 {ch:1,sel:'#sw .sw-foot .sw-primary',t:'Poprzyj projekt',h:'Dotknij <b>Poprzyj</b>. Aplikacja przygotuje kartę z Twoimi danymi.'},
 {ch:1,sel:'.sw-bs.on [data-k="make"]',t:'Przygotuj kartę',h:'Dane bierzemy z rejestru PESEL. Potwierdzisz je Face ID.'},
 {ch:1,sel:'.sw-bs.on .sw-print',info:true,t:'Karta do druku',h:'Drukujesz, podpisujesz odręcznie i wysyłasz do komitetu. Kod QR przyspiesza liczenie kart.'},
 {ch:1,sel:'.sw-bs.on [data-k="post"]',t:'A gdyby bez papieru?',h:'Zobacz nasz postulat: podpis w mObywatelu.'},
 {ch:1,sel:'.sw-bs.on [data-k="sign"]',t:'Podpis w aplikacji',h:'Tak działałoby to po zmianie ustawy. Dziś taki podpis nie byłby ważny.'},
 {ch:2,go:()=>openAt('projekt',{pid:'aed'}),sel:'#sw .sw-foot .sw-primary',t:'Projekt w Sejmie',h:'Komitet zebrał 142 906 podpisów, projekt czeka na I czytanie. Dotknij, by dostać powiadomienie o głosowaniu.'},
 {ch:3,go:()=>openAt('lista'),sel:'#sw #swNew',t:'Twój pomysł',h:'Masz własny pomysł na zmianę prawa? Dotknij <b>Zgłoś projekt ustawy</b>.'},
 {ch:3,sel:'.sw-bs.on .sw-opt',t:'Opisz pomysł',h:'Wybierz pierwszy przykład: Bielik sprawdzi, czy ktoś nie pisze już podobnego projektu. Bez Bielika na żywo wybierasz gotowe pomysły; w pełnej wersji wpiszesz własny.'},
 {ch:3,sel:'.sw-bs.on .sw-bielik',info:true,t:'Bez duplikatów',h:'Bielik znalazł podobny projekt: lepiej dołączyć do niego, niż rozpraszać głosy. Drugi pomysł z listy przejdzie aż do publikacji nowego projektu. To koniec pokazu, dalej rozglądaj się sam.'}];
// where each step lives: rebuild that screen (and bottom sheet) and return the step to resume at
const atP=pid=>openAt('projekt',{pid});
const RE=[()=>(openAt('lista'),1),()=>(openAt('lista'),1),()=>(atP('wspolnoty'),2),()=>(atP('wspolnoty'),3),
 ()=>(atP('wspolnoty'),bsAmend(),4),()=>(atP('wspolnoty'),bsAmend(),4),
 ()=>{const p=wsp(),m=p.wersje.find(v=>v.mine);if(!m){atP('wspolnoty');return 3}openAt('wersje',{pid:p.id,widok:'drzewo',hl:m.id});return 6},
 ()=>7,()=>(atP('parking'),8),()=>(atP('parking'),bsKarta('dane'),9),
 ()=>{atP('parking');if(!SWV.parking.karta){bsKarta('dane');return 9}bsKarta('karta');return 10},
 ()=>{atP('parking');if(!SWV.parking.karta){bsKarta('dane');return 9}bsKarta('karta');return 11},
 ()=>(atP('parking'),bsKarta('postulat'),12),()=>13,()=>(openAt('lista'),14),()=>(openAt('lista'),bsIdea(),15),()=>(openAt('lista'),bsIdea(),15)];
let gStep=0,tStep=-1,tEl=null,tSeen=null,tRAF=0,tWait=0;
const tour=document.createElement('div');tour.className='sw-tour';tour.innerHTML='<div class="ring"></div><div class="tip" role="dialog" aria-live="polite"></div>';app.append(tour);
const ring=tour.querySelector('.ring'),tip=tour.querySelector('.tip');
function guide(n){if(n)startTour();else stopTour()}
function startTour(){closeBs();const home=!sheet.classList.contains('on')&&!app.classList.contains('chatting')&&!app.classList.contains('menu');
 gStep=1;tour.classList.add('on');if(!home)openAt('lista');tGo(home?0:1)}
function stopTour(){gStep=tStep=-1;gStep=0;tEl=null;tour.classList.remove('on','wait','lost');cancelAnimationFrame(tRAF);if(sheet.classList.contains('on'))refresh()}
function tGo(i){if(i>=TOUR.length)return stopTour();tStep=i;tEl=tSeen=null;tWait=performance.now();const s=TOUR[i];if(s.go){closeBs();s.go()}
 tip.innerHTML=`<div class="hd"><span class="n">${s.ch+1}/${CH.length}</span><small>${CH[s.ch]}</small><button class="x" aria-label="Zakończ samouczek">${ico('x')}</button></div><b>${s.t}</b><p>${s.h}</p>${s.info?`<button class="go">${i===TOUR.length-1?'Zakończ':'Dalej'}</button>`:`<span class="tap">Dotknij podświetlonego miejsca</span>`}<p class="lostm">Ten krok jest na innym ekranie.</p><button class="resume">Wróć do samouczka</button>`;
 tip.querySelector('.x').onclick=stopTour;const g=tip.querySelector('.go');if(g)g.onclick=()=>tGo(i+1);
 tip.querySelector('.resume').onclick=()=>{closeBs();tGo(RE[i]())};
 tour.classList.add('wait');tour.classList.remove('lost');cancelAnimationFrame(tRAF);tRAF=requestAnimationFrame(tLoop)}
const shown=e=>{const r=e.getBoundingClientRect(),cs=getComputedStyle(e);if(!(r.width>0&&r.height>0)||cs.visibility==='hidden'||+cs.opacity<.5)return false;
 if(e.closest('.sheet.sw:not(.on),.sw-bs:not(.on)'))return false;
 if(bsEl.classList.contains('on')&&!bsEl.contains(e))return false;
 if(sheet.classList.contains('on')&&!sheet.contains(e)&&!bsEl.contains(e))return false;
 if(app.classList.contains('chatting')&&!sheet.contains(e)&&!bsEl.contains(e))return false;
 return !document.querySelector('.sw-intro')&&!$('#faceid').classList.contains('on')};
function tLoop(){if(tStep<0)return;const s=TOUR[tStep],e=[...document.querySelectorAll(s.sel)].find(shown);
 if(e){if(e!==tSeen){tSeen=e;const sc=e.closest('.body,.bb');if(sc){const r=e.getBoundingClientRect(),q=sc.getBoundingClientRect();if(r.top<q.top+8||r.bottom>q.bottom-8)e.scrollIntoView({block:'center',behavior:'smooth'})}}
  tEl=e;tour.classList.remove('wait','lost');place(e)}
 else{tEl=null;tour.classList.add('wait');if(performance.now()-tWait>2000)tour.classList.add('lost')}
 tRAF=requestAnimationFrame(tLoop)}
function place(e){const A=app.getBoundingClientRect(),k=A.width/app.offsetWidth||1,r=e.getBoundingClientRect();
 const x=(r.left-A.left)/k,y=(r.top-A.top)/k,w=r.width/k,h=r.height/k,pad=6,H=app.offsetHeight,th=tip.offsetHeight;
 const W=app.offsetWidth,l=Math.max(3,x-pad),rr=Math.min(W-3,x+w+pad);Object.assign(ring.style,{left:l+'px',top:y-pad+'px',width:rr-l+'px',height:h+2*pad+'px'});
 let ty=y+h/2<H*.5?y+h+pad+12:y-pad-12-th;tip.style.top=Math.max(54,Math.min(H-th-16,ty))+'px';tip.style.bottom='auto'}
document.addEventListener('click',e=>{if(tStep<0)return;const s=TOUR[tStep];if(!s.info&&tEl&&tEl.contains(e.target)){const i=tStep;setTimeout(()=>{if(tStep===i)tGo(i+1)},30)}},true);
function guideHTML(){return ''}

/* ---------- building blocks ---------- */
const FAZA={tworzenie:'Tworzenie wersji',zbiorka:'Zbiórka podpisów',sejm:'W Sejmie'};
const PH=['tworzenie','zbiorka','sejm'];
const stepper=f=>{const i=PH.indexOf(f);return `<ol class="sw-stepper" aria-label="Etap projektu: ${FAZA[f]}">${['Tworzenie wersji','Zbiórka 100 000','Sejm'].map((x,k)=>`<li class="${k<i?'done':k===i?'on':''}"><i></i><span>${x}</span></li>`).join('')}</ol>`};
const kpi=cells=>`<div class="sw-kpi" style="grid-template-columns:repeat(${cells.length},1fr)">${cells.map(c=>{const tag=c.go?'button':'div';return `<${tag} class="c"${c.go?` data-r="${c.go}"`:''}><b>${c.v}</b>${c.bar!=null?`<span class="mb ${c.cls||''}"><span style="width:${Math.min(100,c.bar)}%"></span></span>`:''}<small>${c.l}${c.go?' ›':''}</small></${tag}>`}).join('')}</div>`;
const rowsH=list=>`<div class="sw-rows">${list.map(([id,label,sub])=>`<button data-r="${id}"><span>${label}${sub?`<small>${sub}</small>`:''}</span>${ico('chev')}</button>`).join('')}</div>`;
const more=(label,html)=>`<details class="sw-more"><summary>${label}${ico('chev')}</summary><div class="in">${html}</div></details>`;
const bielikMore=p=>!p.streszczenie?'':more(`${ico('spark')}Pełne streszczenie od Bielika`,`<p>${p.streszczenie.replace(/\n+/g,' ')}</p><small>Tekst wygenerował polski model językowy Bielik 11B. Może zawierać błędy.</small>`);
const head=p=>`${stepper(p.faza)}<div class="sw-meta">${p.kategoria} · ${p.akt.replace(/^(Obywatelski )?[Pp]rojekt ustawy /,'ustawa ')}</div><h2>${p.tytul}</h2><p class="sw-you">${p.dla_ciebie}</p>`;
const dl=list=>`<dl class="sw-dl">${list.map(([k,v])=>`<dt>${k}</dt><dd>${v}</dd>`).join('')}</dl>`;
const nrSpan=(c,v)=>`<span class="nr" style="background:${c.bg};color:${c.ink}">${v.nr}</span>`;
function pillsFor(p,v){const b=best(p),out=[];if(v.id===b.id)out.push('<span class="sw-pill best">★ prowadzi w rankingu</span>');if(v.id===p.obiecujaca)out.push('<span class="sw-pill new">nowa, obiecująca</span>');if(v.mine)out.push('<span class="sw-pill new">Twoja wersja</span>');
 const m=SWV[p.id][v.id];if(m)out.push(`<span class="sw-pill ${m===1?'best':'zbiorka'}">${m===1?'✓ '+rz('poparłaś','poparłeś'):rz('byłaś przeciw','byłeś przeciw')}</span>`);return out.length?`<div class="sw-meta">${out.join('')}</div>`:''}
// votes split into "for whom it is a first vote / same vote as on the nearest rated ancestor / changed mind"
function nraMatrix(v){const s=v.stat;
 return `<table class="sw-nra"><thead><tr><th></th><th>pierwszy głos</th><th>jak wcześniej</th><th>zmiana zdania</th></tr></thead><tbody>
  <tr class="za"><th>za</th><td>${fmt(s.na)}</td><td>${fmt(s.aa)}</td><td><b>+${fmt(s.ra)}</b></td></tr>
  <tr class="pr"><th>przeciw</th><td>${fmt(s.nr)}</td><td>${fmt(s.rr)}</td><td><b>−${fmt(s.ar)}</b></td></tr></tbody></table>
  <p class="sw-hint">„Wcześniej” to głos tej samej osoby na najbliższą wcześniejszą wersję w tej gałęzi. Zmiana zdania liczy się podwójnie: wersja ${v.nr} przekonała ${fmt(s.ra)} przeciwników i straciła ${fmt(s.ar)} zwolenników.</p>`}
function voteFoot(p,v,amend){const m=SWV[p.id][v.id];
 return `<button class="za${m===1?' on':''}" data-vote="1" data-v="${v.id}">${ico('up')}<span>${m===1?rz('Poparłaś','Poparłeś'):'Popieram'}</span><em>${fmt(v.za)}</em></button><button class="pr${m===-1?' on':''}" data-vote="-1" data-v="${v.id}" aria-label="Jestem przeciw">${ico('down')}<em>${fmt(v.przeciw)}</em></button>${amend?`<button class="am" data-a="pop">${ico('pen')}<span>Poprawka</span></button>`:''}`}
function bindVote(r,p,after){r.querySelectorAll('[data-vote]').forEach(b=>b.onclick=()=>{const v=ver(p,b.dataset.v),val=+b.dataset.vote;if(SWV[p.id][v.id]===val)return;const res=vote(p.id,v.id,val);
 refresh();after&&after();showToast(`${ico('check')}<span>Głos na wersję ${v.nr} zapisany. ${voteMsg(p,res,val).replace(/<\/?b>/g,'')}</span>`)})}
function lca(p,a,b){const s=new Set();let c=ver(p,a);while(c){s.add(c.id);c=c.rodzic&&ver(p,c.rodzic)}c=ver(p,b);while(c&&!s.has(c.id))c=c.rodzic&&ver(p,c.rodzic);return c||p.wersje[0]}
const legalSteps=p=>p.przebieg||[['Deklaracje w aplikacji',`teraz ${fmt(best(p).za)} z ${fmt(p.prog)} dla najlepszej wersji`,'on'],['Komitet co najmniej 15 osób','zakładają go autorzy wersji · art. 5',''],['Pierwsze 1000 podpisów na papierze','potem zawiadomienie Marszałka Sejmu · art. 6',''],['Ogłoszenie i 3 miesiące zbiórki','100 000 podpisów; kartę z aplikacji podpisujesz i wysyłasz · art. 8–10',''],['Projekt trafia do Sejmu','I czytanie w ciągu 3 miesięcy · art. 13','']];
const steps=list=>`<ol class="sw-flow">${list.map(([t,d,st])=>`<li class="${st||''}"><b>${t}</b><small>${d}</small></li>`).join('')}</ol>`;
function bsDroga(p){bs('Droga do Sejmu',`${steps(legalSteps(p))}<p class="sw-hint">${p.faza==='tworzenie'?'Deklaracja w aplikacji nie jest podpisem w rozumieniu ustawy. Pokazuje, że warto zakładać komitet. 20 000 ponad ustawowe 100 000 to zapas na podpisy nieważne.':'Ustawa z 24 czerwca 1999 r. o wykonywaniu inicjatywy ustawodawczej przez obywateli.'}</p>`)}

/* ---------- screens ---------- */
function projCard(p){let bar,l,r;
 if(p.faza==='tworzenie'){const b=best(p);bar=b.za/p.prog;l=`<b>${fmt(b.za)}</b> z ${fmt(p.prog)} deklaracji`;r=`${p.wersje.length} wersji`}
 if(p.faza==='zbiorka'){bar=p.podpisy/p.prog;l=`<b>${fmt(p.podpisy)}</b> z ${fmt(p.prog)} podpisów`;r=`zostało ${dniDo(p.koniec)} dni`}
 if(p.faza==='sejm'){bar=1;l=`<b>${fmt(p.podpisy)}</b> podpisów`;r='w Sejmie, I czytanie'}
 return `<button class="sw-proj" data-p="${p.id}"><div class="sw-meta"><span class="sw-pill ${p.faza}">${FAZA[p.faza]}</span>${p.kategoria}</div><b class="t">${p.tytul}</b><small>${p.dla_ciebie}</small><span class="mb ${p.faza}"><span style="width:${Math.min(100,bar*100)}%"></span></span><div class="sw-nums"><span>${l}</span><span>${r}</span></div></button>`}
const SCREENS={
 lista({filtr='all'}={}){
  const list=D.projekty.filter(p=>filtr==='all'||p.faza===filtr),n=f=>D.projekty.filter(p=>f==='all'||p.faza===f).length;
  return {html:`
   ${gStep?'':`<button class="sw-demo" data-g="1"><i>${ico('play')}</i><span><b>Pokaz w 2 minuty</b><small>od poprawki z Bielikiem przez zbiórkę podpisów do Sejmu</small></span>${ico('chev')}</button>`}
   <div class="sw-pills" role="group" aria-label="Filtr">${[['all','Wszystkie'],['tworzenie','Tworzone'],['zbiorka','Zbiórki'],['sejm','W Sejmie']].map(([k,l])=>`<button data-f="${k}" class="${k===filtr?'on':''}" aria-pressed="${k===filtr}">${l}<span>${n(k)}</span></button>`).join('')}</div>
   ${list.map(projCard).join('')}
   <button class="sw-primary" id="swNew">${ico('plus')}Zgłoś projekt ustawy</button>
   <p class="sw-trustline">${ico('shield')}<span><b>Jedna osoba, jeden głos.</b> Głosujesz po potwierdzeniu tożsamości w mObywatelu, inni widzą tylko imię i inicjał.</span></p>
   ${rowsH([['jak','Jak to działa','od pomysłu przez ranking wersji do podpisów i Sejmu']])}
   <p class="sw-disc">Koncepcja na mObywatel Challenge, nie oficjalna aplikacja. Projekty, osoby i głosy są przykładowe (symulacja 118 tys. głosujących).</p>`,
   bind(r){on(r,'.sw-pills button',d=>{cur().args={filtr:d.f};refresh()});on(r,'.sw-proj',d=>open('projekt',{pid:d.p}));r.querySelector('#swNew').onclick=()=>bsIdea();on(r,'[data-r="jak"]',()=>open('jak'))}};
 },
 projekt({pid,tryb}){
  const p=proj(pid);if(p.faza==='zbiorka')return projZbiorka(p);if(p.faza==='sejm')return projSejm(p);tryb=tryb||(p.obecnie?'zmiana':'calosc');
  const b=best(p),hasDiff=!!p.obecnie,ust1=hasDiff?b.jednostki[2].replace(/^„|”;?$/g,''):'',mine=Object.keys(SWV[pid]).filter(k=>ver(p,k)).length;
  return {title:'Projekt ustawy',html:`
   ${head(p)}${bielikMore(p)}
   ${kpi([{v:fmt(b.za),l:`z ${fmt(p.prog)} deklaracji`,bar:b.za/p.prog*100,cls:'tworzenie'},{v:`${Math.round(b.wynik*100)}<em>/100</em>`,l:`ocena wersji ${b.nr}`},{v:p.wersje.length,l:'wersji',go:'wersje'}])}
   <section class="sw-leadv"><div class="hd"><span class="sw-pill best">★ prowadzi</span><b>Wersja ${b.nr}: ${b.tytul}</b><small>${b.autor} · ${dataPL(b.data)}</small></div>
    ${hasDiff?`<div class="sw-tabs" role="tablist"><button data-t="zmiana" class="${tryb==='zmiana'?'on':''}" role="tab" aria-selected="${tryb==='zmiana'}">Zmiana w art. 23</button><button data-t="calosc" class="${tryb==='calosc'?'on':''}" role="tab" aria-selected="${tryb==='calosc'}">Cały projekt</button></div>`:''}
    ${tryb==='zmiana'?lawHTML(diff(p.obecnie,ust1))+`<div class="sw-legend"><span><i class="ins"></i>dodane</span><span><i class="del"></i>usunięte</span><span>wobec obowiązującego art. 23 ust. 1</span></div>`:plainLaw(b.jednostki)}
   </section>
   ${rowsH([['wersje','Wersje i ranking',`${p.wersje.length} wersji · głosowałaś na ${mine}`.replace('głosowałaś',rz('głosowałaś','głosowałeś'))],...(p.wersje.length>1?[['cmp','Porównaj dwie wersje','przez ich wspólnego przodka']]:[]),['droga','Droga do Sejmu','120 000 deklaracji, komitet, 100 000 podpisów'],['jak','Jak liczymy ranking','algorytm NRA, jak w MVP SUWEREN']])}
   ${p.nowy?'':'<p class="sw-disc">Liczby głosów pochodzą z symulacji, ranking liczy ten sam algorytm co działające MVP.</p>'}`,
   foot:voteFoot(p,b,p.id==='wspolnoty'),
   bind(r){bindVote(r,p);on(r,'.sw-tabs button',d=>{cur().args.tryb=d.t;refresh()});on(r,'[data-a="pop"]',()=>bsAmend());
    on(r,'[data-r]',d=>({wersje:()=>open('wersje',{pid}),cmp:()=>open('porownaj',{pid,a:b.id,b:p.obiecujaca&&p.obiecujaca!==b.id?p.obiecujaca:(b.rodzic||b.id)}),droga:()=>bsDroga(p),jak:()=>open('jak')})[d.r]())}};
 },
 wersje({pid,widok='ranking',hl}){
  const p=proj(pid),b=best(p),col=colScale(p);
  const tail=v=>{const m=SWV[pid][v.id],pr=v.za+v.przeciw||1;return `<span class="tx"><b>${v.tytul}</b><small>${v.id===b.id?'<em class="best">★ prowadzi</em> · ':v.id===p.obiecujaca?'<em class="new">nowa</em> · ':v.mine?'<em class="new">Twoja</em> · ':''}${v.autor.split(',')[0]}${m?` · <em class="${m===1?'best':'neg'}">${m===1?'✓ za':'✗ przeciw'}</em>`:''}</small></span><span class="sc"><b>${Math.round(v.wynik*100)}</b><span class="pn"><span style="width:${v.za/pr*100}%"></span></span></span>`};
  let rows;
  if(widok==='ranking')rows=p.wersje.slice().sort((x,y)=>y.wynik-x.wynik).map((v,i)=>`<button class="sw-vrow${v.id===hl?' hl':''}" data-v="${v.id}"><span class="rk">${i+1}</span>${nrSpan(col(v),v)}${tail(v)}</button>`).join('');
  else rows=treeRows(p).map(({v,d,cont,last,kids,hotIn,hotDown})=>`<button class="sw-vrow tree${v.id===hl?' hl':''}" data-v="${v.id}">${rail(d,cont,last,kids,hotIn,hotDown,col(v),v.nr)}${tail(v)}</button>`).join('');
  return {title:'Wersje i ranking',html:`
   <div class="sw-tabs" role="tablist"><button data-t="ranking" class="${widok==='ranking'?'on':''}">Ranking</button><button data-t="drzewo" class="${widok==='drzewo'?'on':''}">Drzewo wersji</button></div>
   <p class="sw-hint first">${widok==='ranking'?'Ocena 0–100 mierzy, czy zmiana przekonuje ludzi, a nie tylko ile ma głosów. Dotknij wersji, by zobaczyć szczegóły i zagłosować.':'Każda wersja wyrasta z wcześniejszej. Zielona linia prowadzi do wersji, która prowadzi w rankingu; kolor kółka to ocena.'}</p>
   <div class="sw-vlist">${rows}</div>`,
   bind(r){on(r,'.sw-tabs button',d=>{cur().args.widok=d.t;refresh()});on(r,'.sw-vrow',d=>bsVersion(p,ver(p,d.v)));
    if(hl)setTimeout(()=>{const e=r.querySelector('.sw-vrow.hl');e&&e.scrollIntoView({block:'center',behavior:'smooth'})},350)}};
 },
 tekst({pid,vid,tryb}){
  const p=proj(pid),v=ver(p,vid),par=v.rodzic&&ver(p,v.rodzic);tryb=tryb||(par?'zmiany':'calosc');
  const body=tryb==='zmiany'&&par?lawHTML(diffUnits(txt(par),txt(v))):plainLaw(v.jednostki);
  return {title:p.faza==='tworzenie'?`Wersja ${v.nr}`:'Tekst projektu',html:`
   ${p.faza==='tworzenie'?pillsFor(p,v):`<div class="sw-meta"><span class="sw-pill zbiorka">zamrożony do zbiórki</span>art. 7 ust. 2 ustawy</div>`}
   <h2 class="s">${p.faza==='tworzenie'?v.tytul:p.tytul}</h2><div class="sw-who">${v.autor} · ${dataPL(v.data)}</div>
   ${v.zmiana?`<p class="sw-chg">${aiTag()}${v.zmiana}</p>`:''}
   ${par?`<div class="sw-tabs"><button data-t="zmiany" class="${tryb==='zmiany'?'on':''}">Zmiany wobec wersji ${par.nr}</button><button data-t="calosc" class="${tryb==='calosc'?'on':''}">Cały tekst</button></div>`:''}
   ${body}`,
   foot:p.faza==='tworzenie'?voteFoot(p,v,false):'',
   bind(r){on(r,'.sw-tabs button',d=>{cur().args.tryb=d.t;refresh()});bindVote(r,p)}};
 },
 porownaj({pid,a,b,tryb='ab'}){
  const p=proj(pid),A=ver(p,a),B=ver(p,b),L=lca(p,a,b);
  const path=x=>{const out=[];let c=ver(p,x);while(c&&c.id!==L.id){out.unshift(c.nr);c=ver(p,c.rodzic)}return [L.nr,...out].join(' → ')};
  const body=tryb==='ab'?lawHTML(diffUnits(txt(A),txt(B)),{cls:'ab',onlyChanged:true}):lawHTML(diffUnits(txt(L),txt(tryb==='a'?A:B)),{onlyChanged:true,cls:tryb==='a'?'ab':''});
  const pick=(k,v)=>`<button class="${k}" data-k="${k}"><small>Wersja ${k.toUpperCase()}</small><b>${v.nr}: ${v.tytul}</b><span>${v.autor.split(',')[0]} · ${Math.round(v.wynik*100)}/100</span></button>`;
  return {title:'Porównanie wersji',html:`
   <div class="sw-pick">${pick('a',A)}${pick('b',B)}</div>
   <p class="sw-hint first">Wspólny przodek: <b>wersja ${L.nr}</b> · A: ${path(a)} · B: ${path(b)}</p>
   <div class="sw-tabs"><button data-t="ab" class="${tryb==='ab'?'on':''}">A ↔ B</button><button data-t="a" class="${tryb==='a'?'on':''}">Co zmieniło A</button><button data-t="b" class="${tryb==='b'?'on':''}">Co zmieniło B</button></div>
   ${body}
   <div class="sw-legend">${tryb==='ab'?`<span><i class="a"></i>tylko w A</span><span><i class="b"></i>tylko w B</span>`:`<span>Zmiany od wersji ${L.nr}, tylko zmienione jednostki.</span>`}</div>`,
   bind(r){on(r,'.sw-tabs button',d=>{cur().args.tryb=d.t;refresh()});
    on(r,'.sw-pick button',d=>{const col=colScale(p);bs(`Wybierz wersję ${d.k.toUpperCase()}`,`<div class="sw-vlist">${p.wersje.slice().sort((x,y)=>y.wynik-x.wynik).map(v=>`<button class="sw-vrow${v.id===(d.k==='a'?a:b)?' hl':''}" data-v="${v.id}">${nrSpan(col(v),v)}<span class="tx"><b>${v.tytul}</b><small>${v.autor.split(',')[0]}</small></span><span class="sc"><b>${Math.round(v.wynik*100)}</b></span></button>`).join('')}</div>`,
     bb=>on(bb,'.sw-vrow',x=>{cur().args[d.k]=x.v;closeBs();refresh()}))})}};
 },
 jak(){
  const it=[['shield','Jedna osoba, jeden głos','Głosujesz po potwierdzeniu tożsamości w mObywatelu.','Boty i farmy kont nie mają wstępu, a poparcia nie da się „nabić” kontami-widmami. Inni widzą liczby, nie nazwiska: przy wersji tylko imię i inicjał autora.'],
   ['tree','Wersje jak gałęzie','Każdy może zaproponować zmianę; poprzednie wersje zostają.','Poprawka tworzy nową wersję w drzewie. Każde dwie wersje można porównać przez ich wspólnego przodka, więc widać, co dokładnie zmieniła każda gałąź.'],
   ['up','Ranking mierzy przekonywanie','Liczy się, czy zmiana zmienia zdanie ludzi.','Przy każdym głosie sprawdzamy, jak ta sama osoba głosowała na najbliższą wcześniejszą wersję (algorytm NRA). Przekonany przeciwnik liczy się podwójnie, utracony zwolennik też. Wynik to dolna granica przedziału ufności, więc wersja, którą widziało niewiele osób, nie wygra przypadkiem.'],
   ['spark','Bielik pomaga, człowiek decyduje','Polski model streszcza i zapisuje poprawki językiem ustawy.','Bielik 11B (SpeakLeash) streszcza projekty, wykrywa podobne pomysły i przekłada propozycje pisane zwykłym językiem na przepisy. Jego teksty są zawsze oznaczone i trzeba je przeczytać przed publikacją. W pokazie odtwarzamy odpowiedzi wygenerowane wcześniej.'],
   ['para','Od deklaracji do Sejmu','120 000 deklaracji, komitet, 100 000 podpisów na papierze.','Głos „popieram” w aplikacji to deklaracja bez mocy prawnej. Gdy najlepsza wersja zbierze 120 000 deklaracji, autorzy zakładają komitet (min. 15 osób), zbierają 1000 podpisów i zawiadamiają Marszałka Sejmu; od tej chwili tekst jest zamrożony. Po ogłoszeniu mają 3 miesiące na 100 000 podpisów. Aplikacja przygotowuje kartę z danymi i kodem QR: podpisujesz ją odręcznie i wysyłasz listem (ustawa z 24 czerwca 1999 r., art. 5–13).'],
   ['sign','Podpis w aplikacji: postulat','Proponujemy podpis w mObywatelu przez portal poparcia.','W Sejmie jest poselski projekt takiej zmiany. Aplikacja pokazuje, jak by to działało, i wyraźnie oznacza, że dziś taki podpis nie byłby ważny.']];
  return {title:'Jak to działa',html:`<div class="sw-how">${it.map(([i,t,s,l])=>`<details><summary><i>${ico(i)}</i><span><b>${t}</b><small>${s}</small></span>${ico('chev')}</summary><p>${l}</p></details>`).join('')}</div>`};
 }
};
function projZbiorka(p){
 const v=p.wersje[0],signed=SWV[p.id].karta,cur6=p.przebieg.findIndex(s=>s[2]==='on');
 return {title:'Projekt ustawy',html:`
  ${head(p)}${bielikMore(p)}
  ${kpi([{v:fmt(p.podpisy),l:`z ${fmt(p.prog)} podpisów`,bar:p.podpisy/p.prog*100,cls:'zbiorka'},{v:dniDo(p.koniec),l:`dni, do ${datS(p.koniec)}`},{v:'+'+fmt(p.dzis),l:'podpisów dziś'}])}
  ${rowsH([['droga','Droga ustawowa',`krok ${cur6+1} z ${p.przebieg.length}: ${p.przebieg[cur6][0].toLowerCase()}`],['tekst','Tekst projektu','zamrożony do końca zbiórki, art. 7 ust. 2']])}
  <p class="sw-hint">${fmt(p.karty)} osób przygotowało już kartę w aplikacji. Zbiera ${p.komitet}.</p>`,
  foot:`<button class="sw-primary${signed?' done':''}" data-a="karta">${signed?ico('check')+'Karta przygotowana, pokaż':ico('sign')+'Poprzyj: karta do podpisu'}</button>`,
  bind(r){on(r,'[data-a="karta"]',()=>bsKarta(signed?'karta':'dane'));on(r,'[data-r]',d=>d.r==='droga'?bsDroga(p):open('tekst',{pid:p.id,vid:v.id}))}};
}
function projSejm(p){const w=SWV[p.id].obs;
 return {title:'Projekt ustawy',html:`
  ${head(p)}${more('Więcej o projekcie',`<p>${p.streszczenie}</p>`)}
  ${kpi([{v:fmt(p.podpisy),l:'podpisów zebrał komitet',bar:100,cls:'sejm'},{v:'25.11.2026',l:'termin I czytania'}])}
  <h3>Przebieg</h3><div class="sw-card2">${steps(p.etapy.map(([k,v],i)=>[k,v,i<p.etapy.length-1?'done':'on']))}</div>
  <p class="sw-hint">Obywatelski projekt nie przepada z końcem kadencji Sejmu (art. 4 ust. 3 ustawy).</p>`,
  foot:`<button class="sw-primary${w?' done':''}" data-a="obs">${ico(w?'check':'swbell')}${w?'Obserwujesz projekt':'Obserwuj: powiadom o głosowaniu'}</button>`,
  bind(r){on(r,'[data-a="obs"]',()=>{SWV[p.id].obs=!w;refresh();if(!w)showToast(`${ico('check')}<span>Powiadomimy Cię o kolejnych czytaniach i głosowaniu w Sejmie.</span>`)})}};
}

/* ---------- version tree as rows: rails on the left, like a commit graph ---------- */
function treeRows(p){
 const kids={},root=p.wersje.find(v=>!v.rodzic),b=best(p),hot=new Set();let c=b;while(c){hot.add(c.id);c=c.rodzic&&ver(p,c.rodzic)}
 p.wersje.forEach(v=>{if(v.rodzic)(kids[v.rodzic]=kids[v.rodzic]||[]).push(v)});
 Object.values(kids).forEach(k=>k.sort((x,y)=>(hot.has(y.id)-hot.has(x.id))||x.nr-y.nr));
 const out=[];
 (function walk(v,d,cont,last){const k=kids[v.id]||[];out.push({v,d,cont,last,kids:k.length>0,hotIn:hot.has(v.id)&&d>0,hotDown:hot.has(v.id)&&v.id!==b.id});
  k.forEach((ch,i)=>walk(ch,d+1,d>0?[...cont,!last]:cont,i===k.length-1))})(root,0,[],true);
 return out;
}
function rail(d,cont,last,kids,hotIn,hotDown,c,nr){
 const S=18,H=60,m=H/2,R=11,x=i=>i*S+S/2+2,W=x(d)+R+4;let s='';
 cont.forEach((on,j)=>{if(on)s+=`<path d="M${x(j)} 0V${H}"/>`});
 if(d>0){if(!last)s+=`<path d="M${x(d-1)} ${m}V${H}"/>`;s+=`<path class="${hotIn?'hot':''}" d="M${x(d-1)} 0V${m-6}Q${x(d-1)} ${m} ${x(d-1)+6} ${m}H${x(d)-R}"/>`}
 if(kids)s+=`<path class="${hotDown?'hot':''}" d="M${x(d)} ${m+R}V${H}"/>`;
 s+=`<circle cx="${x(d)}" cy="${m}" r="${R}" fill="${c.bg}"/><text x="${x(d)}" y="${m+4}" fill="${c.ink}">${nr}</text>`;
 return `<svg class="rail" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" aria-hidden="true">${s}</svg>`;
}

/* ---------- version details ---------- */
function bsVersion(p,v){
 const b=best(p),par=v.rodzic&&ver(p,v.rodzic);
 bs(`Wersja ${v.nr}`,`${pillsFor(p,v)}<h3 class="bt">${v.tytul}</h3><div class="sw-who">${v.autor} · ${dataPL(v.data)}${par?` · z wersji ${par.nr}`:''}</div>
  ${v.zmiana?`<p class="sw-chg">${aiTag()}${v.zmiana}</p>`:''}
  ${kpi([{v:`${Math.round(v.wynik*100)}<em>/100</em>`,l:'ocena rankingu'},{v:fmt(v.za),l:'za'},{v:fmt(v.przeciw),l:'przeciw'}])}
  ${more('Jak liczymy ten wynik?',nraMatrix(v))}
  <div class="sw-foot inl">${voteFoot(p,v,false)}</div>
  <div class="sw-two"><button class="sw-ghost" data-a="tekst">${ico('doc')}Czytaj tekst</button><button class="sw-ghost" data-a="cmp">${ico('cmp')}Porównaj z ${v.id===b.id?(par?'wersją '+par.nr:'wersją 1'):'prowadzącą'}</button></div>`,
  bb=>{bindVote(bb,p,()=>bsVersion(p,ver(p,v.id)));on(bb,'[data-a]',d=>{closeBs();if(d.a==='tekst')open('tekst',{pid:p.id,vid:v.id});else open('porownaj',{pid:p.id,a:v.id===b.id?(v.rodzic||v.id):b.id,b:v.id})})});
}

/* ---------- new idea: duplicate check by Bielik ---------- */
const IDEA='Chcę, żeby wspólnota mieszkaniowa mogła głosować nad uchwałami w aplikacji, a nie tylko na zebraniach.';
// a fresh idea with no similar bill; its draft is a hand-written example (labelled as such), not Bielik output
const NOWY={id:'woda',tytul:'Darmowa woda z kranu w restauracjach',opis:'Chcę, żeby w restauracji można było za darmo dostać wodę z kranu, tak jak w wielu krajach Europy.',
 kategoria:'Konsumenci',akt:'Projekt ustawy o nieodpłatnym udostępnianiu wody pitnej w lokalach gastronomicznych',dla_ciebie:'W restauracji poprosisz o wodę z kranu i nie zapłacisz za nią.',
 jednostki:['Art. 1. 1. Przedsiębiorca prowadzący lokal gastronomiczny, w którym podaje się posiłki lub napoje do spożycia na miejscu, udostępnia na żądanie klienta nieodpłatnie wodę z wewnętrznej instalacji wodociągowej.','2. Obowiązek, o którym mowa w ust. 1, nie dotyczy lokalu, w którym woda z instalacji nie spełnia wymagań dla wody przeznaczonej do spożycia przez ludzi.','3. Informację o możliwości otrzymania wody, o której mowa w ust. 1, umieszcza się w karcie menu.','Art. 2. Ustawa wchodzi w życie po upływie 6 miesięcy od dnia ogłoszenia.']};
function bsIdea(){
 const done=proj(NOWY.id);
 bs('Zgłoś projekt ustawy',`<p class="sw-hint">Opisz pomysł jednym zdaniem. Najpierw sprawdzimy, czy ktoś nie pisze już podobnego projektu: razem łatwiej zebrać 100 000 podpisów.</p>
  <button class="sw-opt" data-i="dup"><b>Głosowanie wspólnoty w aplikacji</b><small>„${IDEA}”</small><em>Sprawdź podobne projekty ›</em></button>
  <button class="sw-opt" data-i="new"><b>${NOWY.tytul}</b><small>„${NOWY.opis}”</small><em>${done?'Już opublikowany, otwórz ›':'Sprawdź podobne projekty ›'}</em></button>
  ${OFF_IDEA}`,bb=>on(bb,'.sw-opt',d=>d.i==='dup'?ideaCheck(bb):done?(closeBs(),open('projekt',{pid:NOWY.id})):ideaFresh(bb)));
}
const OFF_IDEA='<div class="sw-own off"><textarea rows="2" disabled placeholder="Tu wpiszesz własny pomysł"></textarea><p class="sw-hint s">W tej wersji pokazu Bielik nie jest podłączony na żywo, więc wybierasz jeden z gotowych pomysłów. W pełnej wersji piszesz tu cokolwiek, a Bielik szuka podobnych projektów i pisze szkic przepisu.</p></div>';
async function ideaFresh(bb){
 bb.innerHTML=`<div class="sw-think"><span>Szukamy podobnych projektów…</span><div class="typing"><i></i><i></i><i></i></div></div>`;await sleep(1100);
 bb.innerHTML=`<div class="sw-ok row">${ico('check')}<span><b>Nikt jeszcze nie pisze takiego projektu</b><small>Możesz założyć nowy. Krok 2 z 3: szkic przepisu.</small></span></div>
  ${dl([['Tytuł',NOWY.tytul],['Kategoria',NOWY.kategoria],['Rodzaj','nowa ustawa']])}
  <h3>Szkic przepisu</h3>${plainLaw(NOWY.jednostki)}
  <p class="sw-warn">${ico('info')}<span>To przykładowy szkic przygotowany wcześniej. W pełnej wersji Bielik pisze go z Twojego opisu, a Ty poprawiasz go przed publikacją.</span></p>
  ${dl([['Autor',autor()+' (tożsamość z mObywatela)'],['Widoczność','publiczna, imię i inicjał'],['Twój głos','za, automatycznie']])}
  <div class="sw-two"><button class="sw-ghost" data-k="back">Wróć</button><button class="sw-primary" data-k="pub">Opublikuj projekt</button></div>`;
 bb.scrollTop=0;
 on(bb,'[data-k="back"]',()=>bsIdea());
 on(bb,'[data-k="pub"]',async()=>{await faceid();publishNew()});
}
function publishNew(){
 const st={na:1,aa:0,ra:0,nr:0,rr:0,ar:0},v={id:'w1',nr:1,rodzic:null,tytul:'Wersja wyjściowa',autor:autor(),data:new Date().toISOString().slice(0,10),jednostki:NOWY.jednostki,zmiana:'',stat:st,za:1,przeciw:0,wynik:score(st),tydzien:1,mine:true,_k:'na'};
 D.projekty.unshift({id:NOWY.id,faza:'tworzenie',tytul:NOWY.tytul,krotki:NOWY.dla_ciebie,dla_ciebie:NOWY.dla_ciebie,akt:NOWY.akt,kategoria:NOWY.kategoria,streszczenie:'',prog:120000,popierajacy:1,najlepsza:'w1',obiecujaca:null,wersje:[v],nowy:true});
 SWV[NOWY.id]={w1:1};closeBs();openAt('projekt',{pid:NOWY.id});
 showToast(`${ico('check')}<span>Projekt opublikowany. Inni mogą teraz proponować do niego poprawki i głosować. Gdy najlepsza wersja zbierze 120 000 deklaracji, ruszy zbiórka podpisów.</span>`);
}
async function ideaCheck(bb){await thinking(bb,'Bielik szuka podobnych projektów…');ideaResult(bb)}
function ideaResult(bb){
 const p=wsp();
 bb.innerHTML=`<div class="sw-bielik">${aiTag()}<p>${D.dedup.odpowiedz.replace(/"([^"]+)"/g,'„$1”')}</p></div>${projCard(p)}
  <button class="sw-primary" data-k="amend">${ico('pen')}Zaproponuj w nim poprawkę</button>
  <button class="sw-ghost wide" data-k="new">Mam inny pomysł</button>`;
 bb.scrollTop=0;
 on(bb,'.sw-proj',()=>{closeBs();open('projekt',{pid:p.id})});
 on(bb,'[data-k="amend"]',()=>{openAt('projekt',{pid:p.id});bsAmend()});
 on(bb,'[data-k="new"]',()=>bsIdea());
}
/* ---------- amendment: plain words -> statute language (Bielik) -> new version ---------- */
const wsp=()=>proj('wspolnoty'),park=()=>proj('parking');
function bsAmend(){
 const p=wsp(),b=best(p);
 bs('Zaproponuj poprawkę',`<p class="sw-hint">Twoja zmiana trafi do wersji <b>${b.nr}: ${b.tytul}</b>, która prowadzi w rankingu. Wybierz propozycję, a Bielik zapisze ją językiem ustawy.</p>
  ${D.poprawki.map((x,i)=>`<button class="sw-opt" data-i="${i}"><b>${x.chip}</b><small>„${x.prosba}”</small></button>`).join('')}
  ${SW.live?`<div class="sw-own"><textarea id="swOwn" rows="3" placeholder="Albo napisz własną propozycję zwykłymi słowami"></textarea><button class="sw-primary" id="swOwnGo"><span class="sw-live"></span>Zredaguj z Bielikiem (na żywo)</button></div>`:`<div class="sw-own off"><textarea rows="2" disabled placeholder="Tu wpiszesz własną propozycję zwykłymi słowami"></textarea><p class="sw-hint s">W tej wersji pokazu Bielik nie jest podłączony na żywo, więc wybierasz gotowy przykład z odpowiedzią nagraną wcześniej. W pełnej wersji piszesz tu cokolwiek, a Bielik redaguje to na bieżąco.</p></div>`}`,
  bb=>{on(bb,'.sw-opt',async d=>{await thinking(bb,'Bielik zapisuje poprawkę językiem ustawy…');amendReview(bb,D.poprawki[+d.i],false)});
   const g=bb.querySelector('#swOwnGo');if(g)g.onclick=()=>{const t=bb.querySelector('#swOwn').value.trim();if(t)draftLive(bb,t)}});
}
function amendReview(bb,x,live){
 const p=wsp(),base=ver(p,x.baza||best(p).id);
 bb.innerHTML=`<div class="sw-bielik">${aiTag(live?'Bielik 11B, na żywo':'Bielik 11B')}<p>${x.streszczenie}</p></div>
  ${lawHTML(diffUnits(txt(base),x.tekst.join('\n')),{onlyChanged:true})}
  <p class="sw-warn">${ico('info')}<span>Tekst napisał model językowy. Przeczytaj go, zanim opublikujesz. Pokazujemy tylko zmienione jednostki.</span></p>
  ${dl([['Na bazie',`wersja ${base.nr}: ${base.tytul}`],['Autor',autor()+' (tożsamość z mObywatela)'],['Widoczność','publiczna, imię i inicjał'],['Twój głos','za, automatycznie']])}
  <div class="sw-two"><button class="sw-ghost" data-k="back">Inna propozycja</button><button class="sw-primary" data-k="pub">Opublikuj</button></div>`;
 bb.scrollTop=0;
 on(bb,'[data-k="back"]',()=>bsAmend());
 on(bb,'[data-k="pub"]',async()=>{await faceid();publish(p,base,x)});
}
function publish(p,base,x){
 const nr=p.wersje.length+1,id='s'+nr,st={na:1,aa:0,ra:0,nr:0,rr:0,ar:0};
 const anc=nearestRated(p,base.id)||(SWV[p.id][base.id]?base.id:null);
 if(anc){st.na=0;st[SWV[p.id][anc]===1?'aa':'ra']=1}
 p.wersje.push({id,nr,rodzic:base.id,tytul:x.chip||'Poprawka '+autor(),autor:autor(),data:new Date().toISOString().slice(0,10),jednostki:x.tekst,zmiana:x.streszczenie,stat:st,za:1,przeciw:0,wynik:score(st),tydzien:1,mine:true,_k:Object.keys(st).find(k=>st[k])});
 SWV[p.id][id]=1;closeBs();
 stack=[{name:'lista',args:{}},{name:'projekt',args:{pid:p.id}},{name:'wersje',args:{pid:p.id,widok:'drzewo',hl:id}}];render();show();
 showToast(`${ico('check')}<span>Wersja ${nr} opublikowana. Powiadomimy osoby, które głosowały na wersję ${base.nr}. Ranking ocenia nowe wersje ostrożnie, dopóki nie zobaczy ich więcej osób.</span>`);
}

/* ---------- support: printable card today, in-app signature as a postulate ---------- */
function bsKarta(step='dane'){
 const p=park(),o=OS.moje,until=datS(p.koniec);
 if(step==='dane')bs('Poprzyj projekt',`<p class="sw-hint">Dziś ważny jest tylko własnoręczny podpis na papierowym wykazie poparcia (art. 9 ust. 2 ustawy). Uzupełnimy kartę Twoimi danymi z rejestru PESEL.</p>
  ${dl([['Projekt',p.tytul],['Imię i nazwisko',o.imie_nazwisko],['PESEL',maskP(o.pesel)],['Adres',o.adres],['Komitet',p.komitet]])}
  <p class="sw-warn">${ico('info')}<span>Poparcia nie można wycofać (art. 9 ust. 3). Dane zobaczy komitet, a przy sprawdzaniu Marszałek Sejmu i PKW.</span></p>
  <button class="sw-primary" data-k="make">${ico('print')}Przygotuj kartę</button>
  <button class="sw-link" data-k="post">A gdyby można było podpisać w aplikacji? Postulat ›</button>`,bb=>{
   on(bb,'[data-k="make"]',async()=>{await faceid();p.karty++;SWV[p.id].karta=1;refresh();bsKarta('karta')});on(bb,'[data-k="post"]',()=>bsKarta('postulat'))});
 if(step==='karta')bs('Karta poparcia',`<div class="sw-print"><div class="sw-card">
   <div class="h"><b>${p.komitet}</b><span>Wykaz obywateli popierających projekt ustawy o zmianie ustawy o działalności leczniczej („${p.tytul}”)</span></div>
   <div class="r"><span>Imię i nazwisko</span><b>${o.imie_nazwisko}</b></div><div class="r"><span>Adres zamieszkania</span><b>${o.adres}</b></div>
   <div class="r"><span>PESEL</span><b>${o.pesel.split('').join(' ')}</b></div><div class="r sig"><span>Własnoręczny podpis</span><b></b></div>
   <div class="q">${qrSVG(17)}<small>Kod przyspiesza liczenie kart w komitecie. Zawiera numer karty, nie Twoje dane.</small></div></div></div>
  <ol class="sw-todo3"><li><b>Wydrukuj</b></li><li><b>Podpisz</b> odręcznie</li><li><b>Wyślij</b> do ${until}</li></ol>
  <p class="sw-hint">List albo paczkomat do komitetu; liczy się data dotarcia.</p>
  <div class="sw-two"><button class="sw-ghost" data-k="rem">${ico('swbell')}Przypomnij za 3 dni</button><button class="sw-primary" data-k="print">${ico('print')}Drukuj / PDF</button></div>
  <button class="sw-link" data-k="post">A gdyby można było podpisać w aplikacji? Postulat ›</button>`,bb=>{
   on(bb,'[data-k="print"]',()=>window.print());on(bb,'[data-k="post"]',()=>bsKarta('postulat'));
   on(bb,'[data-k="rem"]',(d,b)=>{const t=new Date(Date.now()+3*864e5);b.disabled=true;b.innerHTML=ico('check')+'Przypomnienie ustawione';showToast(`${ico('check')}<span>Przypomnę ${t.toLocaleDateString('pl-PL',{day:'numeric',month:'long'})} o 18:00: wyślij kartę poparcia.</span>`)})});
 if(step==='postulat')bs('Podpis w aplikacji',`<div class="sw-postulat"><span class="sw-pill new">postulat</span><p>Tak wyglądałoby poparcie, gdyby Sejm zmienił ustawę: podpis w mObywatelu przez portal poparcia, bez druku i poczty. Poselski projekt takiej zmiany jest już w Sejmie.</p></div>
  ${dl([['Projekt',p.tytul],['Imię i nazwisko',o.imie_nazwisko],['PESEL',maskP(o.pesel)],['Podpis','podpis osobisty w mObywatelu']])}
  <p class="sw-warn neg">${ico('info')}<span><b>Dziś taki podpis nie byłby ważny.</b> Komitet widziałby tylko liczbę podpisów, a dane trafiałyby wprost do sprawdzenia przez Marszałka Sejmu i PKW.</span></p>
  <button class="sw-primary" data-k="sign">${ico('sign')}Podpisz (pokaz)</button>`,bb=>on(bb,'[data-k="sign"]',async()=>{await faceid();SWV[p.id].podpis=1;
   bb.innerHTML=`<div class="sw-ok">${ico('check')}<b>Tak wyglądałoby potwierdzenie</b><small>Podpis złożony o ${now()} · ważność dziś: <b>brak</b>, wymagana karta papierowa</small></div>
    ${SWV[p.id].karta?'':`<button class="sw-primary" data-k="card">${ico('print')}Przygotuj kartę papierową</button>`}`;on(bb,'[data-k="card"]',()=>bsKarta('dane'))}));
}

/* ---------- live drafting with a local Bielik (only when the app runs on this computer) ---------- */
const SW={live:false,open,openAt,close,guide};window.SW=SW;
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
async function draftLive(bb,t){
 const p=wsp(),base=best(p);
 bb.innerHTML=`<div class="sw-think">${aiTag('Bielik 11B, na żywo')}<span>Bielik redaguje…</span></div><div class="sw-stream"></div>`;
 const box=bb.querySelector('.sw-stream');
 try{
  const text=await bielik(SYS_LEGIS,`Projekt ustawy (każda jednostka redakcyjna w osobnej linii):\n${txt(base)}\n\nPropozycja obywatela, napisana językiem potocznym:\n„${t}”\n\nWprowadź do projektu zmianę realizującą tę propozycję. Zmień tylko to, co konieczne; jeśli dodajesz ustęp, popraw numerację kolejnych ustępów i przenieś zamykający cudzysłów oraz znaki „”.” na koniec ostatniego ustępu artykułu 23a. Zwróć WYŁĄCZNIE pełny tekst projektu po zmianie, jednostka po jednostce, w osobnych liniach.`,s=>{box.textContent=s.slice(-320)});
  const units=text.split('\n').map(s=>s.trim()).filter(s=>s&&!s.startsWith('```'));
  box.textContent='Gotowe. Piszę jeszcze krótkie streszczenie zmiany…';
  const sum=await bielik(SYS_PLAIN,`Poprzednia wersja projektu:\n${txt(base)}\n\nNowa wersja:\n${units.join('\n')}\n\nJednym zdaniem (do 25 słów): co zmienia nowa wersja? Zacznij od czasownika.`);
  amendReview(bb,{tekst:units,streszczenie:sum,baza:base.id,chip:t.length>48?t.slice(0,46)+'…':t},true);
 }catch(e){bb.innerHTML=`<p class="sw-warn">${ico('info')}<span>Nie udało się połączyć z Bielikiem na tym komputerze. Wybierz jeden z przygotowanych przykładów.</span></p>`;setTimeout(bsAmend,1600)}
}

/* ---------- hooks into the app ---------- */
// chat and home-screen shortcuts lead straight to the right place in the "Prawo" tab
const swIntent=n=>/parking|zbiork|podpis\w* (pod|projekt)|poprzec|poprze/.test(n)?'podpis':/co nowego|nowa wersj/.test(n)&&/glosowa|wspolnot/.test(n)?'nowa':/poprawk|zaproponow|zmiane w projekcie/.test(n)?'poprawka':/wspolnot|uchwal/.test(n)?'idea':/zmienic prawo|zmiane prawa|ustaw|inicjatyw|projekt|suweren|petycj|prawo/.test(n)?'start':null;
const GO={start:()=>openAt('lista'),podpis:()=>openAt('projekt',{pid:'parking'}),
 nowa:()=>{const p=wsp();openAt('wersje',{pid:p.id,hl:p.obiecujaca});bsVersion(p,ver(p,p.obiecujaca))},
 poprawka:()=>{openAt('projekt',{pid:'wspolnoty'});bsAmend()},idea:()=>{openAt('lista');bsIdea()}};
const REPLY={start:'Projekty ustaw pisane wspólnie przez obywateli są w zakładce Prawo.',podpis:()=>{const p=park();return `Zbiórka „${p.tytul}”: ${fmt(p.podpisy)} z ${fmt(p.prog)} podpisów, zostało ${dniDo(p.koniec)} dni.`},
 nowa:()=>{const p=wsp(),v=ver(p,p.obiecujaca);return `W projekcie „${p.tytul}” jest nowa wersja ${v.nr}: „${v.tytul}”.`},poprawka:'Poprawkę zapiszemy w projekcie o e-głosowaniu we wspólnotach.',idea:'Najpierw sprawdzę, czy ktoś nie pisze już podobnego projektu.'};
const LABEL={start:'Otwórz Prawo',podpis:'Otwórz zbiórkę',nowa:'Zobacz nową wersję',poprawka:'Zaproponuj poprawkę',idea:'Sprawdź podobne projekty'};
// old chat scenario names (tiles, suggestions) lead to the same screens
Object.assign(S,{swStart:GO.start,swPodpis:GO.podpis,swNowa:GO.nowa,swPoprawka:GO.poprawka,swPomysl:GO.idea});
const _send=send;
send=function(t){
 const k=t&&!pending&&swIntent(norm(t));
 if(!k)return _send(t);
 enterChat();act(async()=>{addUser(t);const r=REPLY[k];await say(typeof r==='function'?r():r);chips([{label:LABEL[k],go:GO[k]},...(k==='start'?[{label:'Pokaz w 2 minuty',go:()=>guide(1)}]:[])])});
};
const _startTopic=startTopic;
startTopic=function(t,fn){const k=t&&swIntent(norm(t));if(k)return GO[k]();return _startTopic(t,fn)};
// the "Prawo" tab next to the "Dokumenty" title
{const t=$('#title'),b=document.createElement('button');b.className='sw-tabp';b.type='button';b.textContent='Prawo';b.onclick=()=>{app.classList.remove('menu');open('lista')};t.after(b);
 const place=()=>{const cs=getComputedStyle(t);b.style.top=cs.top;b.style.fontSize=cs.fontSize;b.style.lineHeight=cs.lineHeight;b.style.left=(t.offsetLeft+t.offsetWidth+16)+'px'};
 place();new MutationObserver(place).observe(t,{attributes:true,childList:true,subtree:true});addEventListener('resize',place);setTimeout(place,400);if(document.fonts)document.fonts.ready.then(place)}
document.addEventListener('keydown',e=>{if(e.key!=='Escape')return;if(bsEl.classList.contains('on'))closeBs();else if(sheet.classList.contains('on'))back()});
// desktop: concept panel next to the phone
{const a=document.createElement('aside');a.className='sw-aside';
 a.innerHTML=`<div class="mark"><img src="assets/znak.svg" alt=""><div><b>SUWEREN</b><small>koncepcja modułu do aplikacji mObywatel</small></div></div>
 <h1>Obywatelskie projekty ustaw pisane wspólnie, w telefonie</h1>
 <p>Każdy może zaproponować zmianę prawa albo poprawkę do cudzego projektu. Wersje tworzą drzewo, a ranking wskazuje tę, która najlepiej przekonuje ludzi. Polski model Bielik streszcza projekty, wyłapuje duplikaty i zapisuje poprawki językiem ustawy. Gdy najlepsza wersja zbierze 120 000 deklaracji, rusza zbiórka 100 000 podpisów zgodna z ustawą.</p>
 <button class="go" id="swAsideGo">${ico('play')}Pokaz w 2 minuty</button>
 <ol><li><b>Poprawka z Bielikiem:</b> nowa wersja projektu o e-głosowaniu we wspólnotach.</li><li><b>Zbiórka:</b> karta do podpisu dziś, podpis w aplikacji jako postulat.</li><li><b>Nowy pomysł:</b> Bielik wskazuje podobny projekt; projekt o AED jest już w Sejmie.</li></ol>
 <p>Albo wejdź sam w zakładkę <b>Prawo</b> obok „Dokumenty”. Pokaż jako: ${Object.values(OSOBY).map(o=>`<button data-o="${o.id}">${o.imie}</button>`).join(' · ')}</p>
 <div class="disc">Koncepcja na mObywatel Challenge, zbudowana na otwartym prototypie mObywatel.ai (licencja MIT, © Janusz Cieszyński). Nie jest to oficjalna aplikacja mObywatel ani usługa administracji publicznej. Osoby, projekty i liczby głosów są przykładowe. Teksty oznaczone „Bielik” wygenerował polski model językowy Bielik 11B (SpeakLeash).</div>`;
 document.body.prepend(a);a.querySelectorAll('[data-o]').forEach(b=>b.onclick=()=>zmienOsobe(b.dataset.o));a.querySelector('#swAsideGo').onclick=()=>guide(1)}
// on start: ask whether to walk through the tour (once per browser tab, on every screen size)
{if(!/[?&](suweren|pokaz)=1/.test(location.search)){
  const x=document.createElement('div');x.className='sw-intro';x.setAttribute('role','dialog');x.setAttribute('aria-modal','true');x.setAttribute('aria-labelledby','swIntroH');
  x.innerHTML=`<div class="box"><img src="assets/znak.svg" alt=""><h2 id="swIntroH">SUWEREN w mObywatelu</h2>
   <p>Obywatele wspólnie piszą projekty ustaw, głosują nad wersjami i zbierają podpisy pod inicjatywą ustawodawczą. Pomaga im polski model językowy Bielik.</p>
   <p><b>Przeprowadzić Cię przez pokaz?</b> Będę podświetlać, co kliknąć, a Ty klikasz sam. To około 2 minut.</p>
   <p class="s">Koncepcja na mObywatel Challenge. Dane są przykładowe.</p>
   <button class="sw-primary" id="swIntroGo">${ico('play')}Tak, przeprowadź mnie</button><button class="sw-ghost wide" id="swIntroNo">Nie, rozejrzę się sam</button></div>`;
  app.append(x);requestAnimationFrame(()=>x.classList.add('on'));
  const done=()=>{x.classList.remove('on');setTimeout(()=>x.remove(),300)};
  x.querySelector('#swIntroGo').onclick=()=>{done();setTimeout(()=>guide(1),320)};x.querySelector('#swIntroNo').onclick=done;
 }}
// static hosting has no server: hide the reference prototype's features that need one (data transfer by "znak", QR scan)
setTimeout(()=>{if(!window.AGENT_INFO)app.classList.add('sw-static')},1500);
document.title='SUWEREN w mObywatelu (koncepcja)';
if(/[?&]pokaz=1/.test(location.search))setTimeout(()=>guide(1),300);
else if(/[?&]suweren=1/.test(location.search))setTimeout(()=>open('lista'),300);
})();
