/* SUWEREN: hooks the module into the demo persona before core.js renders the home screen.
   Adds two reminders and a chat suggestion (the module itself is the "Prawo" tab, not a wallet card). Loaded right after osoby.js. */
(()=>{
 const D=window.SUWEREN_DANE;if(!D||typeof OS==='undefined')return;
 const park=D.projekty.find(p=>p.id==='parking'),dni=Math.max(0,Math.ceil((new Date(park.koniec)-new Date())/864e5));
 const fmt=n=>n.toLocaleString('pl-PL');
 const K=OS.plec==='K';
 OS.tiles.unshift(
  {i:'para',h:'Zbiórka: parking przy szpitalach',d:'Zostało '+dni+' dni',k:'swPodpis',
   s:fmt(park.podpisy)+' z '+fmt(park.prog)+' podpisów. Możesz poprzeć projekt w aplikacji.',q:'Chcę poprzeć projekt o bezpłatnym parkingu przy szpitalach'},
  {i:'tree',h:'Nowa wersja projektu, który '+(K?'poparłaś':'poparłeś'),d:'E-głosowanie we wspólnotach',k:'swNowa',
   s:'Wersja 14 dodaje zawiadomienie 7 dni przed głosowaniem.',q:'Co nowego w projekcie o e-głosowaniu we wspólnotach?'});
 OS.sugg.unshift(['Chcę zmienić prawo','projekty ustaw obywateli i podpisy']);
})();
