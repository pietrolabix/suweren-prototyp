/* SUWEREN: hooks the module into the demo persona before core.js renders the home screen.
   Adds a wallet card, two reminders and a chat suggestion. Loaded right after osoby.js. */
(()=>{
 const D=window.SUWEREN_DANE;if(!D||typeof OS==='undefined')return;
 const park=D.projekty.find(p=>p.id==='parking'),dni=Math.max(0,Math.ceil((new Date(park.koniec)-new Date())/864e5));
 const fmt=n=>n.toLocaleString('pl-PL');
 const K=OS.plec==='K';
 OS.docs.push({id:'suweren',name:'Inicjatywy obywatelskie',img:'assets/karta-suweren.svg',strip:'assets/pasek-suweren.svg',
  sub:'Obserwujesz 3 projekty ustaw',alert:'Zbiórka podpisów, zostało '+dni+' dni',holder:'OBSERWUJESZ 3 PROJEKTY',who:'Projekty ustaw obywateli',
  line:'Nowa wersja w projekcie o e-głosowaniu',
  f:[['Zbiórka podpisów',fmt(park.podpisy)+' / '+fmt(park.prog)],['Nowe wersje','1']],
  rows:[['Obserwujesz','3 projekty'],['Zbiórka podpisów',park.tytul],['Nowa wersja','E-głosowanie we wspólnotach']]});
 OS.tiles.unshift(
  {i:'para',h:'Zbiórka: parking przy szpitalach',d:'Zostało '+dni+' dni',k:'swPodpis',
   s:fmt(park.podpisy)+' z '+fmt(park.prog)+' podpisów. Możesz poprzeć projekt w aplikacji.',q:'Chcę poprzeć projekt o bezpłatnym parkingu przy szpitalach'},
  {i:'tree',h:'Nowa wersja projektu, który '+(K?'poparłaś':'poparłeś'),d:'E-głosowanie we wspólnotach',k:'swNowa',
   s:'Wersja 14 dodaje zawiadomienie 7 dni przed głosowaniem.',q:'Co nowego w projekcie o e-głosowaniu we wspólnotach?'});
 OS.sugg.unshift(['Chcę zmienić prawo','projekty ustaw obywateli i podpisy']);
})();
