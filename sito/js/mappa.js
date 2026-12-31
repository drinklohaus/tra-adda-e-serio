{
const $=i=>document.getElementById(i),esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const KIND={f:"Fontanili",r:"Rogge maggiori, con nome",m:"Rogge minori, senza nome",b:"Boschi",c:"Cascine",l:"Luoghi antichi",s:"Percorsi a piedi",w:"Percorsi in bici"},UNO={f:"Fontanile",r:"Roggia",b:"Bosco",c:"Cascina",l:"Luogo",s:"Percorso a piedi",w:"Percorso in bici"};
const STATI={f:["Attivo","Acqua ferma","Asciutto","Interrato o scomparso","Non trovato","Non accessibile"],c:["Abitata e in attività","Abitata","In parte abbandonata","Abbandonata","Crollata o scomparsa","Non trovata"],b:["Come sulla carta","Più esteso","Ridotto","Tagliato","Non trovato"],r:["Porta acqua","Asciutta","Cementata o rettificata","Interrata o coperta","Non trovata"],l:["In buono stato","Da curare","In rovina","Scomparso","Non trovato"]};STATI.s=STATI.w=["Si percorre bene","A tratti difficile","Interrotto","Segnaletica da rifare","Non trovato"];
const DOM=[["q1","Che cos'è?"],["q2","Che cosa c'era prima?"],["q3","Perché esiste ancora?"],["q4","Chi se lo ricorda?"],["q5","Che cosa lo minaccia?"]];
const PISTE=[
 ["storie","Luoghi con una storia","Raccontati a partire da documenti, cataloghi e tradizioni",x=>!!(PG[x.id]?.t||SCH[x.id]?.testo)],
 ["foto","Luoghi con immagini d'epoca","Incisioni, cartoline e foto, con il collegamento alla fonte",x=>!!PG[x.id]?.st||!!PG[x.id]?.im?.some(i=>i.h)||(FOT[x.id]||[]).some(f=>vecchia(f))],
 ["solo","Fontanili che il censimento non ha","Erano sulla mappa di partenza, ma non tra quelli rilevati dalla Regione",x=>x.k=="f"&&x.solo],
 ["secchi","Fontanili già in difficoltà","Inattivi, inaccessibili o con periodi di secca nel 2009-2011",x=>x.k=="f"&&!x.solo&&(x.st!="Attivo"||/asciutt/i.test(x.acq||""))],
 ["lungo","Percorsi che toccano i fontanili","Ne incontrano almeno due a meno di 200 metri",x=>(x.k=="s"||x.k=="w")&&(x.vf||[]).length>1],
 ["mute","Rogge senza nome","Nessuna fonte le nomina: il nome forse lo sa ancora chi ci abita accanto",x=>x.k=="r"&&x.an],
 ["boschi","Boschi da guardare per primi","Farnia e ontano nero, alberi tipici della pianura prima dei campi",x=>x.k=="b"&&x.pr],
 ["storiche","Cascine con scheda storica","Già descritte nel catalogo regionale dei beni culturali",x=>x.k=="c"&&x.cat]];
let PG={},FOT={},PRO={},io={own:false,id:null,scrive:false},user=null,pagA=null;const vecchia=f=>+String(f.anno||"").match(/\d{4}/)?.[0]<1990;
let PT=[],BY={},SCH={},AGG={},db=null,assets=null,downloads=null,aperto=null,lim=40,fondo="carta",bozze={};
const S={on:{f:1,r:1,m:1,b:1,c:1,l:1,s:1,w:1},per:"",q:"",com:"",vis:"",pista:""};
const scura=()=>{const t=document.documentElement.dataset.theme;return t?t=="dark":matchMedia("(prefers-color-scheme:dark)").matches};
const PAL=()=>scura()?{terra:"#152827",bordo:"#7fa19c",com:"#36524f",str:"#46605c",str2:"#2b4341",fer:"#5b7571",acq:"#3f97d1",rog:"#2f6f9b",par:"#4f9d68",f:"#62b7ee",r:"#4fb0f0",m:"#3f7f8f",s:"#f4f1e2",w:"#ff9f43",c:"#f08a63",b:"#3f8a57",bp:"#7fe09a",l:"#b6a6f3",segno:"#ff7dbd",orlo:"#0b1716"}:{terra:"#fbfcf5",bordo:"#3c5558",com:"#b9c8c4",str:"#c9b58d",str2:"#e0d5bb",fer:"#8d9a9b",acq:"#2f8fce",rog:"#7dbbe2",par:"#2b7440",f:"#0a67a8",r:"#1f7fc4",m:"#8cc4cf",s:"#23282b",w:"#e07b00",c:"#b0401c",b:"#8fc39a",bp:"#1f6a35",l:"#4a3a86",segno:"#c40f72",orlo:"#ffffff"};
// --- mappa
const map=L.map("mappa",{preferCanvas:true,zoomControl:false,minZoom:10,maxZoom:18,maxBoundsViscosity:.6,zoomSnap:.5});
L.control.zoom({position:"bottomright",zoomInTitle:"Ingrandisci",zoomOutTitle:"Riduci"}).addTo(map);map.attributionControl.setPrefix("");L.control.scale({imperial:false}).addTo(map);
for(const [n,z] of[["p21",210],["p54",220],["pbase",300],["ppunti",420]]){map.createPane(n);map.getPane(n).style.zIndex=z}
const cvB=L.canvas({pane:"pbase"}),cvP=L.canvas({pane:"ppunti",tolerance:matchMedia("(pointer:coarse)").matches?12:4});
L.Canvas.include({_mk(l){if(!this._drawing||l._empty())return;const c=this._ctx,p=l._point,r=Math.max(l._radius,1);c.beginPath();
 if(l.options.k=="c")c.rect(p.x-r*.85,p.y-r*.85,r*1.7,r*1.7);else if(l.options.k=="l"){c.moveTo(p.x,p.y-r*1.2);c.lineTo(p.x+r*1.2,p.y);c.lineTo(p.x,p.y+r*1.2);c.lineTo(p.x-r*1.2,p.y);c.closePath()}else c.arc(p.x,p.y,r,0,7);
 this._fillStroke(c,l)}});
const Mk=L.CircleMarker.extend({_updatePath(){this._renderer._mk(this)}}),ll=p=>[p[1],p[0]];
// Foto aeree: lette ogni volta dal servizio regionale, mai copiate qui (vedi LICENZE.md).
const AEREE={54:"https://www.cartografia.servizirl.it/arcgis2/rest/services/BaseMap/Lombardia_GAI_UTM32N/MapServer/export",21:"https://www.cartografia.servizirl.it/arcgis2/rest/services/BaseMap/Ortofoto2021/ImageServer/exportImage"},LATO=512,MEZZO=20037508.342789244;
function urlAerea(k,z,x,y,px=LATO){const p=2*MEZZO/(256*2**z)*LATO,x0=-MEZZO+x*p,y1=MEZZO-y*p;return`${AEREE[k]}?bbox=${[x0,y1-p,x0+p,y1].map(v=>v.toFixed(2)).join(",")}&bboxSR=3857&imageSR=3857&size=${px},${px}&format=jpg&f=image`}
const Foto=L.TileLayer.extend({getTileUrl(c){return urlAerea(this.options.k,Math.round(this._tileZoom),c.x,c.y)}});
const F54=new Foto("",{k:"54",pane:"p54",tileSize:LATO,attribution:"Volo GAI 1954-55, IGM, servizio di Regione Lombardia"}),F21=new Foto("",{k:"21",pane:"p21",tileSize:LATO,attribution:"Ortofoto AGEA 2021, servizio di Regione Lombardia"});
let base,gBase=L.layerGroup().addTo(map),gNomi=L.layerGroup().addTo(map),gB=L.layerGroup().addTo(map),gP=L.layerGroup().addTo(map),gEt=L.layerGroup().addTo(map),alone=null;
function disegnaBase(){gBase.clearLayers();if(!base)return;const C=PAL(),ph=fondo!="carta",o=x=>({renderer:cvB,interactive:false,...x}),li=(l,x)=>L.polyline(l.map(s=>s.map(ll)),o(x)).addTo(gBase);
 if(!ph){L.polygon(base.per.map(ll),o({stroke:false,fillColor:C.terra,fillOpacity:1})).addTo(gBase);li(base.comuni,{color:C.com,weight:1,dashArray:"4 4"})
  li(base.strade.filter(s=>s[0]==2).flatMap(s=>s[1]),{color:C.str2,weight:1.5});li(base.strade.filter(s=>s[0]==1).flatMap(s=>s[1]),{color:C.str,weight:2.6});li(base.ferrovie,{color:C.fer,weight:1.5,dashArray:"7 4"})}
 for(const p of base.parchi)L.polygon(p.g.map(r=>r.map(ll)),o({color:ph?"#9ff0b4":C.par,weight:/Riserv|Monum/.test(p.l)?2.5:1.2,fillColor:C.par,fillOpacity:ph?0:.06})).addTo(gBase);
 for(const r of base.fiumi)li(r.l,{color:ph?"#8fd3ff":C.acq,weight:/^(Adda|Serio)$/.test(r.n)?(ph?2:5):2.2,opacity:ph?.7:1});
 L.polygon(base.per.map(ll),o({color:ph?"#fff":C.bordo,weight:2,dashArray:"2 6",fill:false})).addTo(gBase)}
function nomi(){gNomi.clearLayers();if(!base)return;const z=map.getZoom(),n=(p,t,c="")=>L.marker(ll(p),{interactive:false,keyboard:false,icon:L.divIcon({className:"nl "+c,html:esc(t)})}).addTo(gNomi);
 if(z>=11.5)base.centri.forEach(c=>n(c[1],c[0]));else for(const t of["Crema","Rivolta d'Adda","Caravaggio","Mozzanica","Pandino","Montodine"]){const c=base.centri.find(c=>c[0]==t);if(c)n(c[1],t)}
 n([9.462,45.375],"Adda","fi");n([9.722,45.425],"Serio","fi")}
const incontra=x=>new Set(["vf","vl","vc","vb"].flatMap(k=>x?.[k]||[])),via=x=>(x.k=="s"||x.k=="w")&&x.l;
const strato=x=>x.k=="r"&&x.an?"m":x.k;
const visto=x=>!!SCH[x.id]?.stato,nome=x=>x.an&&SCH[x.id]?.nomev||x.n;
function passa(x){if(S.per)return x.id==S.per||incontra(BY[S.per]).has(x.id);if(!S.on[strato(x)])return 0;if(S.com&&x.c!=S.com&&!(x.cc||"").split(", ").includes(S.com))return 0;if(S.vis&&(S.vis=="si")!=visto(x))return 0;if(S.pista&&!PISTE.find(p=>p[0]==S.pista)[3](x))return 0;
 if(S.q){const t=pul([nome(x),x.n,x.n2,x.c,x.cc,x.lo,x.t].join(" "));if(!pul(S.q).split(" ").every(w=>t.includes(w)))return 0}return 1}
const pul=s=>s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g,"").trim();
const lar=x=>{const z=map.getZoom(),b=via(x)?(z<11.5?2.2:z<13?3:z<15?3.8:5):x.an?(z<11.5?.6:z<13?.9:z<15?1.5:2.4):(z<11.5?1.5:z<13?2.4:z<15?3.6:5);return visto(x)?b+2:b};
const rag=k=>{const z=map.getZoom(),b=z<11.5?2.4:z<13?3.6:z<15?5.5:8;return b*({f:1.35,c:.82,l:1.05}[k]||1)};
let filtr=[];
function stile(x){const C=PAL(),v=visto(x),ph=fondo!="carta";
 if(x.k=="b")return{color:v?"#f2a900":x.pr?C.bp:ph?"#7fe09a":C.b,weight:v?3:ph?1.6:1,fillColor:x.pr?C.bp:C.b,fillOpacity:ph?.12:x.pr?.75:.6};
 if(via(x))return{color:v?"#f2a900":x.k=="s"&&ph?"#fff":C[x.k],weight:lar(x),opacity:1,dashArray:x.k=="s"?"7 6":null,lineCap:"butt"};
 if(x.k=="r"&&x.l)return{color:v?"#f2a900":ph?(x.an?"#b9e6e0":"#4db8ff"):C[strato(x)],weight:lar(x),opacity:ph&&x.an?.75:1};
 const spento=x.k=="f"&&!x.solo&&x.st!="Attivo"&&!x.agg,col=x.k=="f"&&x.solo?C.segno:C[x.k];
 return{radius:rag(x.k),color:v?"#f2a900":spento?col:C.orlo,weight:v?3:spento?2:1,fillColor:spento?C.orlo:col,fillOpacity:1}}
function punti(){filtr=PT.filter(passa);gB.clearLayers();gP.clearLayers();const ord={c:0,l:1,r:1,f:2};
 for(const x of filtr)if(x.k=="b"&&x.g)L.polygon(x.g.map(r=>r.map(ll)),{renderer:cvP,...stile(x)}).on("click",()=>apri(x.id)).addTo(gB);
 if(base&&S.on.w&&!S.per&&!S.pista&&!S.q)L.polyline(piste.map(s=>s.map(ll)),{renderer:cvP,interactive:false,color:PAL().w,weight:1.4,opacity:.8}).addTo(gB);
 const pr=x=>via(x)?(x.k=="w"?2:3):x.an?0:1;for(const x of filtr.filter(x=>x.l).sort((a,b)=>pr(a)-pr(b))){const l=L.polyline(x.l.map(s=>s.map(ll)),{renderer:cvP,...stile(x)}).on("click",()=>apri(x.id)).addTo(gB);l.x=x}
 for(const x of filtr.filter(x=>!(x.k=="b"&&x.g)&&!x.l).sort((a,b)=>ord[a.k]-ord[b.k]))new Mk(ll(x.p),{renderer:cvP,k:x.k,...stile(x)}).on("click",()=>apri(x.id)).addTo(gP);
 evid();etich();lista()}
function evid(){alone?.remove();alone=null;const x=BY[aperto];if(x?.l)alone=L.polyline(x.l.map(s=>s.map(ll)),{renderer:cvB,interactive:false,color:PAL().segno,weight:11,opacity:.55}).addTo(map);else if(x)alone=L.circleMarker(ll(x.p),{renderer:cvB,interactive:false,radius:20,color:PAL().segno,weight:4,fill:false}).addTo(map)}
function etich(){gEt.clearLayers();if(map.getZoom()<14)return;const b=map.getBounds();for(const x of filtr.filter(x=>x.k!="b"&&!x.l&&b.contains(ll(x.p))).slice(0,90))L.tooltip({permanent:true,direction:"right",offset:[9,0],className:"et2",interactive:false}).setLatLng(ll(x.p)).setContent(esc(x.n)).addTo(gEt);
 let n=0;const c=map.getCenter();for(const x of filtr){if(!x.l||x.an&&!SCH[x.id]?.nomev||n>=30)continue;let m=null,dm=1e9;for(const s of x.l)for(const q of s)if(b.contains(ll(q))){const d=(q[0]-c.lng)**2+(q[1]-c.lat)**2;if(d<dm){dm=d;m=q}}if(m){n++;L.tooltip({permanent:true,direction:"center",className:"et2 "+(via(x)?"vi":"ac"),interactive:false}).setLatLng(ll(m)).setContent(esc(via(x)&&x.rf||nome(x))).addTo(gEt)}}}
map.on("zoomend",()=>{gP.eachLayer(l=>l.setRadius(rag(l.options.k)));gB.eachLayer(l=>l.x&&l.setStyle({weight:lar(l.x)}));nomi()});map.on("moveend",etich);
// --- sfondo e sipario
let taglio=.5;
function sipa(){if(fondo!="sip"){if(F54._container)F54._container.style.clip="";return}const s=map.getSize(),x=s.x*taglio,a=map.containerPointToLayerPoint([0,0]),b=map.containerPointToLayerPoint([x,s.y]);if(F54._container)F54._container.style.clip=`rect(${a.y}px,${b.x}px,${b.y}px,${a.x}px)`;$("sip").style.left=taglio*100+"%";$("sip").querySelector("i").setAttribute("aria-valuenow",Math.round(taglio*100))}
map.on("move zoom viewreset zoomend",sipa);
function metti(f){fondo=f;document.querySelectorAll("#fondo button").forEach(b=>b.setAttribute("aria-pressed",b.dataset.f==f));$("mappa").classList.toggle("foto",f!="carta");
 for(const [l,ok] of[[F54,f=="54"||f=="sip"],[F21,f=="21"||f=="sip"]])ok?l.addTo(map):l.remove();$("sip").hidden=f!="sip";disegnaBase();punti();sipa()}
$("fondo").onclick=e=>{const f=e.target.dataset.f;if(!f)return;metti(f);if(f!="carta"&&map.getZoom()<13)map.setZoom(14)};
{const i=$("sip").querySelector("i");let giu=0;i.onpointerdown=e=>{giu=1;i.setPointerCapture(e.pointerId);e.preventDefault()};i.onpointermove=e=>{if(!giu)return;const r=$("campo").getBoundingClientRect();taglio=Math.min(.97,Math.max(.03,(e.clientX-r.left)/r.width));sipa()};i.onpointerup=i.onpointercancel=()=>giu=0;i.onkeydown=e=>{const d={ArrowLeft:-.04,ArrowRight:.04}[e.key];if(d){taglio=Math.min(.97,Math.max(.03,taglio+d));sipa();e.preventDefault()}}}
// --- indice
const conta=k=>PT.filter(x=>strato(x)==k).length;
function indice(){$("strati").innerHTML=Object.keys(KIND).map(k=>`<label><input type="checkbox" id="on-${k}" data-k="${k}" ${S.on[k]?"checked":""}><i class="sg ${k}"></i><span>${KIND[k]}</span><b>${conta(k)}</b></label>`).join("");
 $("piste").innerHTML=PISTE.map(p=>`<button data-p="${p[0]}" aria-pressed="${S.pista==p[0]}"><b>${PT.filter(p[3]).length}</b><span>${p[1]}<small>${p[2]}</small></span></button>`).join("");avanz()}
function avanz(){const f=PT.filter(x=>x.k=="f"),v=f.filter(visto).length,t=PT.filter(visto).length;$("avB").style.width=(f.length?100*v/f.length:0)+"%";$("avN").textContent=`${v} su ${f.length}. Schede scritte in tutto: ${t}.`}
function lista(){const att=S.q||S.pista||S.com||S.vis||S.per;$("conta").innerHTML=att?`${filtr.length} trovati${S.per?` lungo ${esc(nome(BY[S.per]))}. <button id="tutto">Mostra di nuovo tutto</button>`:""}`:"";if($("tutto"))$("tutto").onclick=()=>{S.per="";punti()};const m=att?filtr.slice(0,lim):[];$("esiti").innerHTML=m.map(x=>`<li><button data-id="${esc(x.id)}"><i class="sg ${strato(x)}"></i><span>${esc(nome(x))}${visto(x)?" (visto)":""}<br><small>${esc([x.t&&x.t!=x.n?x.t:UNO[x.k],x.c,x.ha?x.ha.toLocaleString("it")+" ettari":"",x.km?x.km.toLocaleString("it")+" km":""].filter(Boolean).join(", "))}</small></span></button></li>`).join("");$("altri").hidden=!att||filtr.length<=lim}
$("strati").onchange=e=>{S.on[e.target.dataset.k]=e.target.checked;punti()};
$("piste").onclick=e=>{const b=e.target.closest("button");if(!b)return;S.pista=S.pista==b.dataset.p?"":b.dataset.p;if(S.pista){for(const k in S.on)S.on[k]=S.on[k]||PT.some(x=>strato(x)==k&&PISTE.find(p=>p[0]==S.pista)[3](x))}lim=40;S.per="";indice();punti();if(S.pista&&filtr.length)map.fitBounds(L.latLngBounds(filtr.map(x=>ll(x.p))),{padding:[30,30]})};
$("cerca").oninput=e=>{S.q=e.target.value;S.per="";lim=40;punti()};$("comune").onchange=e=>{S.com=e.target.value;S.per="";lim=40;punti();if(filtr.length&&S.com)map.fitBounds(L.latLngBounds(filtr.map(x=>ll(x.p))),{padding:[30,30],maxZoom:14})};$("visti").onchange=e=>{S.vis=e.target.value;lim=40;punti()};
$("esiti").onclick=e=>{const b=e.target.closest("button");if(b){apri(b.dataset.id);vai(BY[b.dataset.id])}};$("altri").onclick=()=>{lim+=80;lista()};
const vai=x=>x&&(x.l?map.fitBounds(L.latLngBounds(x.l.flat().map(ll)),{padding:[40,40],maxZoom:16}):map.setView(ll(x.p),Math.max(map.getZoom(),15)));
// --- scheda
const leggi=id=>{if(bozze[id])return bozze[id];try{return JSON.parse(localStorage.getItem("tas-bozza-"+id))}catch{return null}};
const tieni=(id,v)=>{bozze[id]=v;try{localStorage.setItem("tas-bozza-"+id,JSON.stringify(v))}catch{}};
const scorda=id=>{delete bozze[id];try{localStorage.removeItem("tas-bozza-"+id)}catch{}};
const oggi=()=>{const d=new Date;return[d.getFullYear(),String(d.getMonth()+1).padStart(2,"0"),String(d.getDate()).padStart(2,"0")].join("-")};
const https=u=>/^https:\/\//.test(u||"")?u:"";
// --- misure
const R2=Math.PI/180,km1=(a,b)=>{const x=(b[0]-a[0])*R2*Math.cos((a[1]+b[1])/2*R2),y=(b[1]-a[1])*R2;return Math.hypot(x,y)*6371000};
function dLinea(p,l){let m=1e9;const kx=Math.cos(p[1]*R2)*6371000*R2,ky=6371000*R2;for(const s of l)for(let i=0;i<s.length;i++){const ax=(s[i][0]-p[0])*kx,ay=(s[i][1]-p[1])*ky,q=s[i+1]||s[i],bx=(q[0]-p[0])*kx,by=(q[1]-p[1])*ky,dx=bx-ax,dy=by-ay,n=dx*dx+dy*dy,t=n?Math.max(0,Math.min(1,-(ax*dx+ay*dy)/n)):0;m=Math.min(m,Math.hypot(ax+t*dx,ay+t*dy))}return m}
const verso=(a,b)=>["nord","nord-est","est","sud-est","sud","sud-ovest","ovest","nord-ovest"][Math.round(Math.atan2((b[0]-a[0])*Math.cos(a[1]*R2),b[1]-a[1])/R2/45+8)%8];
const metri=d=>d<950?Math.round(d/50)*50+" m":(d/1000).toLocaleString("it",{maximumFractionDigits:1})+" km";
const tipo=x=>x.k=="b"?"Bosco":x.k=="l"||x.k=="r"||x.agg&&x.t?x.t||UNO[x.k]:UNO[x.k],pulB=s=>(s||"").split(";")[0].replace(/\(.*?\)/g,"").replace(/^.*?intero bene:\s*/,"").replace(/\bsec\. /g,"secolo ").trim();
// --- racconto composto dai dati, quando nessuno ha ancora scritto
const BOS={"Robinieto":"È un bosco di robinie. La robinia viene dall'America e cresce in fretta dove il suolo è stato smosso: di solito indica un terreno tornato libero, non un bosco antico.","Saliceto":"È un bosco di salici, fra i primi alberi ad arrivare sulle ghiaie e lungo l'acqua.","Formazione ripariale":"Sono gli alberi della riva, quelli che il fiume o la roggia portano con sé.","Formazioni antropogene":"La carta lo classifica come bosco nato dalla mano dell'uomo, o molto cambiato da lui.","Querceto di farnia":"È un querceto di farnia, la quercia che copriva la pianura prima dei campi. Può essere un resto oppure un impianto più recente: il tipo da solo non lo dice, la foto del 1954 aiuta.","Alneto di ontano nero":"È un bosco di ontano nero, un albero che vive con le radici nell'acqua. Segna quasi sempre un posto rimasto umido.","Rimboschimento recente":"È un bosco piantato da poco.","Latifoglie":"La carta dice soltanto che sono latifoglie: quali, va guardato sul posto.","Bosco non classificato":"La carta non dice di che bosco si tratta: va guardato sul posto."};
function auto(x){const o=[],y=(x.dr||"").slice(-4),rg=x.rg||roggiaVicina(x)?.n;
 if(x.k=="f"){if(y){o.push(`I tecnici della Regione ci passarono nel ${y}`+(x.st=="Non accessibile"?" e non riuscirono a raggiungerlo.":x.st!="Attivo"?" e lo trovarono spento.":/Perman/.test(x.acq)?" e lo trovarono asciutto.":/period/.test(x.acq)?": dava acqua, ma non tutto l'anno.":": l'acqua c'era."));
   const a=[/Tini/i.test(x.al)&&"tini di cemento",/tubi/i.test(x.al)&&"tubi di ferro"].filter(Boolean);if(a.length)o[0]+=` Nel fondo ci sono ${a.join(" e ")}, piantati per aiutare la falda a salire.`;else if(/Polle/.test(x.al))o[0]+=" Sul fondo si vedono le polle, i punti da cui l'acqua sale.";else if(/Infil/.test(x.al))o[0]+=" L'acqua filtra dalle sponde e dal fondo.";
   if(x.ve)o[0]+=x.ve=="Erba"?" Attorno c'era solo erba.":/Alberi/.test(x.ve)?" Attorno crescevano alberi.":" Attorno crescevano arbusti."}
  else if(x.solo)o.push(PG[x.id]?.f?.some(f=>/Amici/.test(f.t))?"Il censimento regionale non lo riporta, quello degli Amici dei Fontanili di Dovera sì.":"Il censimento regionale non lo riporta. Era sulla mappa disegnata a mano da cui è partito questo lavoro, e per ora è tutto quello che se ne sa.");
  if(rg)o.push(`La roggia più vicina con un nome è: ${rg}.`)}
 else if(x.k=="c"){if(x.cat)o.push(`È nel catalogo regionale dei beni culturali${pulB(x.da)?", che la data così: "+pulB(x.da):""}.`);else if(!x.agg)o.push("Le fonti consultate dicono soltanto come si chiama e dove si trova. Chi ci ha vissuto, quando si è svuotata, che cosa si coltivava: è tutto da scrivere.")}
 else if(x.k=="b"){o.push((BOS[x.t]||"")+(x.ha?` Misura ${x.ha.toLocaleString("it")} ettari.`:""))}
 else if(x.k=="r"){if(x.an)o.push(`Nessuna fonte le dà un nome. Forse lo sa ancora chi coltiva lì accanto: basta chiederglielo, e scriverlo qui.`);else o.push(`Percorre circa ${x.km.toLocaleString("it")} chilometri, contando anche i rami${x.cc&&x.cc.includes(",")?", e tocca "+x.cc.replace(/, ([^,]*)$/," e $1"):""}.`);const f=PT.filter(z=>z.k=="f"&&z.rg==x.n);if(f.length)o.push(f.length==1?"Un fontanile nasce vicino al suo corso.":`${f.length} fontanili nascono vicino al suo corso.`)}
 else if(via(x))o.push(`${x.k=="s"?"Si percorre a piedi":"Si percorre in bicicletta"}. Dentro il territorio della mappa è lungo ${x.km.toLocaleString("it")} chilometri.${x.cu?" Se ne occupa: "+x.cu+".":""}`);
 else if(/Santella|Croce/.test(x.t))o.push("Le mappe la segnano con un punto e nient'altro. Chi l'ha voluta, e per quale grazia o quale disgrazia, lo sa soltanto chi abita qui.");
 else if(/Mulino|idraulica/i.test(x.t))o.push(`Dove c'è un mulino c'è un salto d'acqua.${rg?` La roggia più vicina con un nome è: ${rg}.`:""}`);
 else if(x.cat)o.push(`È nel catalogo regionale dei beni culturali${pulB(x.da)?", che lo data così: "+pulB(x.da):""}.`);
 return o.filter(Boolean)}
let nomate=null;function roggiaVicina(x){nomate??=PT.filter(r=>r.k=="r"&&!r.an);if(x.l)return null;let m=400,b=null;for(const r of nomate){const d=dLinea(x.p,r.l);if(d<m){m=d;b=r}}return b&&{...b,d:m}}
const testo=x=>{const s=SCH[x.id]?.testo;return s?s.split(/\n\s*\n/):PG[x.id]?.t};
const foto=x=>[...(FOT[x.id]||[]).map(f=>({s:f.asset,t:f.dida,a:[f.di&&"Foto di "+f.di,f.anno].filter(Boolean).join(", "),h:vecchia(f),k:f.k,uid:f.uid})),...(PG[x.id]?.im||[])];
const cap=i=>`<figcaption>${esc(i.t||"")}${i.t&&(i.a||i.u)?"<br>":""}${esc(i.a||"")}${https(i.u)?`${i.a?". ":""}<a href="${esc(i.u)}">Fonte</a>`:""}</figcaption>`;
// --- riquadro breve accanto alla mappa
function apri(id){const x=BY[id];if(!x)return;const nuovo=aperto!=id;aperto=id;const f=foto(x).find(i=>!i.h)||foto(x)[0],t=testo(x)||auto(x),s=SCH[id];
 $("scheda").innerHTML=`<button id="torna">Torna all'elenco</button><p class="dt" style="margin-top:18px">${esc([tipo(x),x.c].filter(Boolean).join(", "))}</p><h1>${esc(nome(x))}</h1>${f?`<img class="ant" src="${esc(f.s)}" alt="">`:""}
 <div class="lettura" style="margin-top:12px">${t.slice(0,1).map(p=>`<p>${esc(p)}</p>`).join("")}</div>${s?.stato?`<p>Oggi: <b>${esc(s.stato)}</b>${s.data?`, visto il ${esc(new Date(s.data+"T12:00").toLocaleDateString("it"))}`:""}</p>`:""}
 <div class="riga"><button class="primo" id="leggi">Apri la pagina</button><button id="vedi54">Confronta 1954 e 2021</button></div>
 ${via(x)?`<div class="riga" style="margin-top:8px"><button id="solo">Mostra solo questo percorso</button></div>`:""}`;
 $("indice").hidden=true;$("scheda").hidden=false;if(nuovo){$("lato").scrollTop=0;if(matchMedia("(max-width:800px)").matches)scrollTo(0,0)}
 $("torna").onclick=chiudi;$("leggi").onclick=()=>vaiPagina(id);$("vedi54").onclick=()=>{metti("sip");vai(x);if(matchMedia("(max-width:800px)").matches)scrollTo(0,0)};if($("solo"))$("solo").onclick=()=>soloVia(x);evid()}
function soloVia(x){esciPagina();S.per=x.id;S.pista=S.q=S.com=S.vis="";$("cerca").value=$("comune").value=$("visti").value="";chiudi();indice();punti();vai(x)}
// --- confronto aereo dentro la pagina
function aerea(x){const Q=(p,l)=>{const n=256*2**l,s=Math.sin(p[1]*R2);return[(p[0]+180)/360*n,(.5-Math.log((1+s)/(1-s))/(4*Math.PI))*n]};
 const g=x.l||x.g,P=g?g.flat():[x.p],W=Math.min(1072,innerWidth-32),H=Math.min(560,innerHeight*(innerWidth<860?.52:.64)),bb=P.reduce((b,p)=>[Math.min(b[0],p[0]),Math.min(b[1],p[1]),Math.max(b[2],p[0]),Math.max(b[3],p[1])],[1e9,1e9,-1e9,-1e9]),c=g?[(bb[0]+bb[2])/2,(bb[1]+bb[3])/2]:x.p;
 let lv=16,s=innerWidth<860?1:1.4;if(g)for(;;){const a=Q([bb[0],bb[3]],lv),b=Q([bb[2],bb[1]],lv),k=Math.min(W*.86/Math.max(1,b[0]-a[0]),H*.86/Math.max(1,b[1]-a[1]));if(k>=.5||lv==12){s=Math.min(1.4,k);break}lv-=2}
 const o=Q(c,lv),T=[];for(let i=Math.floor((o[0]-W/2/s)/LATO);i<=Math.floor((o[0]+W/2/s)/LATO);i++)for(let j=Math.floor((o[1]-H/2/s)/LATO);j<=Math.floor((o[1]+H/2/s)/LATO);j++)T.push([i,j]);
 const st=k=>`<div class="str v${k}"><div class="o">${T.map(([i,j])=>`<img src="${esc(urlAerea(k,lv,i,j,Math.round(LATO*Math.min(1.5,Math.max(1,s)))))}" alt="" draggable="false" style="left:${((i*LATO-o[0])*s).toFixed(1)}px;top:${((j*LATO-o[1])*s).toFixed(1)}px;width:${(LATO*s+.6).toFixed(1)}px;height:${(LATO*s+.6).toFixed(1)}px">`).join("")}</div></div>`;
 const d=g?g.map(r=>"M"+r.map(p=>{const q=Q(p,lv);return((q[0]-o[0])*s).toFixed(1)+" "+((q[1]-o[1])*s).toFixed(1)}).join("L")+(x.g?"Z":"")).join(""):"";
 return `<figure class="conf"><div class="q" style="--t:36%">${st(21)}${st(54)}<svg aria-hidden="true">${g?`<path d="${d}" fill="none" stroke="#000" stroke-opacity=".45" stroke-width="6"/><path d="${d}" fill="none" stroke="#ffe14d" stroke-width="3"/>`:`<circle r="34" fill="none" stroke="#000" stroke-opacity=".45" stroke-width="6"/><circle r="34" fill="none" stroke="#ffe14d" stroke-width="3"/>`}</svg><b>1954</b><b>2021</b><input type="range" min="2" max="98" value="36" aria-label="Sposta il confine tra 1954 e 2021"><i class="filo"></i></div><figcaption>Trascina per passare dal volo GAI del 1954-55 (IGM) all'ortofoto AGEA del 2021. Immagini dal servizio di consultazione di Regione Lombardia.</figcaption></figure>`}
// --- che cosa c'è intorno
function voce(y,sotto){return `<li><button data-id="${esc(y.id)}"><i class="sg ${strato(y)}"></i><span>${esc(nome(y))}<small>${esc(sotto)}</small></span></button></li>`}
function intorno(x){let h="";const base=PT.filter(y=>y.id!=x.id&&["f","l","c"].includes(y.k));
 if(via(x)){const g=(k,t)=>{const a=(x[k]||[]).map(i=>BY[i]).filter(Boolean);return a.length?`<h2>${t}: ${a.length}</h2><ul class="vicini">${a.slice(0,30).map(y=>voce(y,[tipo(y),y.c].filter(Boolean).join(", "))).join("")}</ul>${a.length>30?`<p class="nota">e altri ${a.length-30}.</p>`:""}`:""};
  return g("vf","Fontanili lungo la strada")+g("vl","Luoghi antichi")+g("vc","Cascine")+((x.vr||[]).length?`<h2>Acque che si incontrano</h2><p>${esc(x.vr.join(", "))}</p>`:"")+`<p class="nota">Calcolato per vicinanza: entro 200 metri per i fontanili, 100 per le cascine, 80 per i luoghi. Molti sono su terreno privato.</p>`}
 const v=base.map(y=>[y,x.l?dLinea(y.p,x.l):km1(x.p,y.p)]).filter(a=>a[1]<(x.l?150:2500)).sort((a,b)=>a[1]-b[1]).slice(0,x.l?18:9);
 const rv=x.l?null:roggiaVicina(x),w=PT.filter(via).map(y=>[y,x.l?Math.min(...x.l.flat().filter((_,i,a)=>!(i%Math.ceil(a.length/60))).map(p=>dLinea(p,y.l))):dLinea(x.p,y.l)]).filter(a=>a[1]<(x.l?40:350)).sort((a,b)=>a[1]-b[1]).slice(0,6);
 if(v.length||rv)h+=`<h2>${x.l?"Lungo il suo corso":"Qui intorno"}</h2><ul class="vicini">${rv?voce(rv,`${rv.t||"Roggia"}, a ${metri(rv.d)}`):""}${v.map(([y,d])=>voce(y,x.l?[tipo(y),y.c].filter(Boolean).join(", "):(tipo(y)==nome(y)?"":tipo(y)+", ")+(d<25?"qui accanto":`${metri(d)} a ${verso(x.p,y.p)}`))).join("")}</ul>`;
 if(w.length)h+=`<h2>Percorsi che ${x.l?"lo incontrano":"passano di qui"}</h2><ul class="vicini">${w.map(([y,d])=>voce(y,`${UNO[y.k]}, ${y.km.toLocaleString("it")} km`)).join("")}</ul>`;return h}
// --- la pagina
let dire="";const CHI={};async function nomiDi(ids){const m=ids.filter(i=>i&&!(i in CHI));if(m.length&&user?.profiles)try{const p=await user.profiles(m);for(const i of m)CHI[i]=p[i]?.name||""}catch{}return ids.map(i=>CHI[i]).filter(Boolean)}
function vaiPagina(id){pagina(id);try{history.pushState(null,"","#"+id)}catch{}}
function sync(){let i="";try{i=decodeURIComponent(location.hash.slice(1))}catch{}if(BY[i]){if(pagA!=i){pagina(i);vai(BY[i])}}else if(pagA)esciPagina(1)}
function esciPagina(daHash){if(!pagA)return;const id=pagA;pagA=null;$("pagina").hidden=true;$("pagina").innerHTML="";$("app").inert=false;if(!daHash)try{history.pushState(null,"","#")}catch{}if(BY[id]){apri(id);$("leggi")?.focus({preventScroll:true})}}
function ridai(){if(pagA&&BY[pagA]&&!$("dlg")?.open)pagina(pagA,1)}
function pagina(id,resta){const x=BY[id];if(!x)return;const P=$("pagina"),su=resta?P.scrollTop:0,t0=resta&&P.querySelector(".conf .q")?.style.getPropertyValue("--t");if(pagA!=id)dire="";pagA=id;aperto=id;evid();
 const s=SCH[id]||{},pg=PG[id]||{},t=testo(x),F=foto(x),ora=F.filter(i=>!i.h),sto=F.filter(i=>i.h),er=ora[0]||null,altre=ora.slice(1),r=(a,b)=>b?`<dt>${a}</dt><dd>${esc(b)}</dd>`:"",ae=aerea(x),puo=db&&io.scrive;
 const fonti=[...(pg.f||[]),...(!pg.f&&x.u?[{t:"Lombardia Beni Culturali, scheda del bene",u:x.u}]:[]),...(x.k=="f"&&x.cod?[{t:"Censimento dei fontanili, Regione Lombardia, 2009-2011"}]:[]),...(x.w?[{t:"Pagina del percorso",u:x.w}]:[]),...(x.k=="b"?[{t:"Carta forestale, Regione Lombardia"}]:[]),...(x.k=="r"?[{t:"Reticolo idrico dei consorzi e dei Comuni, rete SIBITeR, OpenStreetMap"}]:[]),...(!x.cat&&"cl".includes(x.k)&&!x.agg||via(x)?[{t:"OpenStreetMap e database topografico regionale"}]:[])];
 const dove=`https://www.google.com/maps/dir/?api=1&destination=${x.p[1]},${x.p[0]}`,manca=!t&&!s.nota&&!DOM.some(d=>s[d[0]]);
 P.innerHTML=`<div class="barra"><div><button id="pTorna">Torna alla mappa</button>${puo?`<button id="pMod">${io.own?"Modifica la pagina":"Proponi una modifica"}</button>`:""}</div></div>
 <div class="corpo"><header class="testata"><h1>${esc(nome(x))}</h1><p><i class="sg ${strato(x)}"></i>${esc([tipo(x),x.c].filter(Boolean).join(", "))}${x.n2?`. Detto anche ${esc(x.n2)}`:""}${s.nomev&&!x.an?`. Qui lo chiamano ${esc(s.nomev)}`:""}</p></header>
 ${er?`<figure class="eroe"><img src="${esc(er.s)}" alt="${esc(er.t||nome(x))}">${cap(er)}${togli(er)}</figure>`:ae}
 <div class="due"><div><div class="racconto${t?"":" vuoto"}">${(t||auto(x)).map(p=>`<p>${esc(p)}</p>`).join("")}</div>${pg.cat?`<p class="nota">Nel catalogo regionale la scheda più vicina è intestata a ${esc(pg.cat)}: potrebbe essere la stessa cascina o una accanto.</p>`:""}
  <div class="riga" style="margin-top:22px">${via(x)?`<button class="primo" id="pSolo">Mostra solo questo percorso</button><button id="pGpx" ${downloads?"":"hidden"}>Scarica GPX</button>`:""}<a href="${dove}" style="align-self:center">Portami lì con Google Maps</a></div></div>
  <aside class="breve"><dl>${r("Oggi",s.stato&&s.stato+(s.data?", visto il "+new Date(s.data+"T12:00").toLocaleDateString("it"):""))}${r("Lunghezza",x.km?x.km.toLocaleString("it")+" km":"")}${r("Attraversa",x.cc)}${via(x)?r("Tra",x.dove)+r("Lo cura",x.cu):""}${r("Funzione",x.fu)}${r("Gestore",x.ge)}${r("Località",x.lo&&x.lo!="N.D"&&pul(x.lo)!=pul(x.n)?x.lo:"")}${r(x.dr?"Nel "+x.dr.slice(-4):"",x.dr&&x.st)}${r("Acqua",x.acq)}${r("Come sale l'acqua",x.al)}${r("Vegetazione",x.ve)}${r("Come ci si arriva",x.ac)}${r("Tipo di bosco",x.k=="b"?x.t:"")}${r("Superficie",x.ha?x.ha.toLocaleString("it")+" ettari":"")}${r("Datazione",pulB(x.da))}${r("Conservazione",pulB(x.sc).replace(/^[\d/]+\s*/,""))}${r("Uso",x.k!="f"?pulB(x.us):"")}${r("Note del censimento",x.k=="f"?x.nt:"")}${r("Coordinate",x.p[1].toFixed(5)+", "+x.p[0].toFixed(5))}</dl></aside></div>
 ${sto.length||pg.st?`<h2>Com'era</h2>`:""}${sto.length?`<div class="muro${sto.length==1?" uno":""}">${sto.map(i=>`<figure><img src="${esc(i.s)}" alt="${esc(i.t||"")}" loading="lazy">${cap(i)}${togli(i)}</figure>`).join("")}</div>`:""}
 ${pg.st?`<ul class="depoca">${pg.st.map(i=>`<li><a href="${esc(i.u)}">${esc(i.t)}</a><small>${esc(i.a)}</small></li>`).join("")}</ul>`:""}
 ${er&&ae?`<h2>Dall'alto, settant'anni fa e oggi</h2>${ae}`:""}
 ${altre.length?`<h2>Altre foto</h2><div class="muro${altre.length==1?" uno":""}">${altre.map(i=>`<figure><img src="${esc(i.s)}" alt="${esc(i.t||"")}" loading="lazy">${cap(i)}${togli(i)}</figure>`).join("")}</div>`:""}
 ${s.nota||DOM.some(d=>s[d[0]])?`<h2>Chi lo conosce racconta</h2><dl class="dom">${DOM.filter(d=>s[d[0]]).map(d=>`<div><dt>${d[1]}</dt><dd>${esc(s[d[0]])}</dd></div>`).join("")}${s.nota?`<div><dt>Note</dt><dd>${esc(s.nota)}</dd></div>`:""}</dl>`:""}
 ${intorno(x)}
 <section class="invito" ${puo?"":"hidden"}><h2 style="margin:0 0 8px">${manca?"Nessuno l'ha ancora raccontato":"Ne sai di più?"}</h2><p>${manca?"Se conosci questo posto, comincia tu: un nome in dialetto, un ricordo, come sta l'acqua oggi. Basta una riga.":"Un ricordo, una correzione, un nome in dialetto, una foto trovata in un cassetto: serve tutto."}${puo&&!io.own?" Quello che proponi compare dopo l'approvazione.":""}</p>
 ${puo?`<div class="riga"><button class="primo" id="pMod2">${io.own?"Scrivi":"Proponi una modifica"}</button><button id="pFoto" ${assets?"":"hidden"}>Aggiungi una foto</button>${x.agg&&io.own?`<button id="pVia">Elimina questo punto</button>`:""}</div>`:`<p class="nota">I contributi non sono ancora aperti.</p>`}<p id="pStato" role="status">${esc(dire)}</p></section>
 ${fonti.length?`<h2>Fonti</h2><ul class="fonti">${fonti.map(f=>`<li>${https(f.u)?`<a href="${esc(f.u)}">${esc(f.t)}</a>`:esc(f.t)}</li>`).join("")}</ul>`:""}<p class="nota" id="pChi"></p></div><dialog id="dlg"></dialog>`;
 P.hidden=false;$("app").inert=true;P.scrollTop=su;if(!resta)P.focus({preventScroll:true});
 const inp=P.querySelector(".conf input");if(inp){const q=inp.parentNode,m=v=>q.style.setProperty("--t",v+"%");if(t0){q.style.setProperty("--t",t0);inp.value=parseFloat(t0)}inp.oninput=()=>m(inp.value)}
 {const e=P.querySelector(".eroe img");if(e){const f=()=>e.classList.toggle("alta",e.naturalHeight>e.naturalWidth);e.complete?f():e.onload=f}}
 for(const i of P.querySelectorAll("img:not(.conf img)"))i.onerror=()=>i.closest("figure").hidden=true;
 $("pTorna").onclick=()=>esciPagina();P.onclick=e=>{const b=e.target.closest(".vicini button");if(b){vaiPagina(b.dataset.id);vai(BY[b.dataset.id])}const d=e.target.closest("[data-via]");if(d)viaFoto(d)};
 for(const i of["pMod","pMod2"])if($(i))$(i).onclick=()=>modulo(x);if($("pFoto"))$("pFoto").onclick=()=>moduloFoto(x);if($("pSolo")){$("pSolo").onclick=()=>soloVia(x);$("pGpx").onclick=()=>gpx(x)}
 if($("pVia"))$("pVia").onclick=async e=>{if(!e.target.dataset.ok){e.target.dataset.ok=1;e.target.textContent="Tocca ancora per eliminare";return}try{await db.doc("aggiunte/"+id).delete();delete AGG[id];pagA=null;P.hidden=true;$("app").inert=false;chiudi();unisci();try{history.replaceState(null,"","#")}catch{}}catch{$("pStato").textContent="Non eliminato: riprova."}};
 const chi=[...new Set([...(s.autori||[]),...(FOT[id]||[]).map(f=>f.uid)])].filter(Boolean);if(chi.length)nomiDi(chi).then(n=>{if(pagA==id&&n.length)$("pChi").textContent="Hanno contribuito: "+n.join(", ")+"."})}
const togli=i=>i.k&&db&&(io.own||i.uid&&i.uid==io.id)?`<button data-via="${esc(i.k)}">Togli la foto</button>`:"";
async function viaFoto(b){if(!b.dataset.ok){b.dataset.ok=1;b.textContent="Tocca ancora per togliere";return}const k=b.dataset.via,f=Object.values(FOT).flat().find(f=>f.k==k);try{await db.doc("foto/"+k).delete();if(f&&assets)assets.delete(f.asset).catch(()=>{})}catch{$("pStato").textContent="Non sono riuscito a togliere la foto."}}
function gpx(x){salvaF(pul(x.n).replace(/[^a-z0-9]+/g,"-")+".gpx",`<?xml version="1.0" encoding="UTF-8"?><gpx version="1.1" creator="Tra Adda e Serio" xmlns="http://www.topografix.com/GPX/1/1">${["vf","vl"].flatMap(k=>x[k]||[]).map(i=>BY[i]).filter(Boolean).map(y=>`<wpt lat="${y.p[1]}" lon="${y.p[0]}"><name>${esc(nome(y))}</name></wpt>`).join("")}<trk><name>${esc(x.n)}</name>${x.l.map(q=>`<trkseg>${q.map(c=>`<trkpt lat="${c[1]}" lon="${c[0]}"/>`).join("")}</trkseg>`).join("")}</trk></gpx>`)}
// --- scrivere: chi cura la mappa salva, gli altri propongono
const CAMPI=["nomev","testo","stato","data",...DOM.map(d=>d[0]),"nota"],ETI={nomev:"Nome sul posto",testo:"Il racconto",stato:"Come sta oggi",data:"Data della visita",nota:"Altre note",...Object.fromEntries(DOM)};
const adesso=(x,c)=>String(SCH[x.id]?.[c]||(c=="testo"?(PG[x.id]?.t||[]).join("\n\n"):"")),cod=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,7);
const proponi=d=>db.doc("proposte/"+cod()).set({...d,uid:io.id||null,creato:new Date().toISOString()});
const inviala=m=>`<h2>Manca un passo: invia la mail</h2><p>${m.lunga?"Il testo è lungo: l'ho copiato negli appunti. Incollalo nella mail che si è aperta, aggiungi le foto se ne hai e inviala.":"Si è aperta una mail già scritta. Aggiungi le foto se ne hai e inviala."}</p><p class="nota">Non si è aperto niente? Copia il testo e mandalo a <b>${esc(m.a)}</b>.</p><textarea id="mT" readonly aria-label="Testo della proposta" rows="8">${esc(m.testo)}</textarea><p id="mS" role="status"></p><div class="riga"><button type="button" class="primo" id="mSi">Fatto, l'ho inviata</button><button type="button" id="mC">Copia il testo</button><button type="button" id="mNo">Chiudi</button></div>`;
const copiabile=m=>{$("mC").onclick=async()=>{try{await navigator.clipboard.writeText(m.testo);$("mS").textContent="Copiato."}catch{$("mT").select();$("mS").textContent="Il testo è selezionato: copialo da qui."}}};
function modulo(x){const b=leggi(x.id)||{},v=c=>esc(b[c]??adesso(x,c)),D=$("dlg"),st=b.stato??adesso(x,"stato");
 D.innerHTML=`<form id="f"><h2>${esc(nome(x))}</h2><p class="nota">${io.own?"Quello che salvi compare subito nella pagina.":"Compila solo quello che sai. Con il tasto in fondo si apre una mail già scritta: puoi allegare le foto e poi la invii. Il tuo indirizzo lo vede solo chi cura la mappa."}</p>
 <label class="et" for="f_nomev">Come lo chiamano qui</label><input id="f_nomev" name="nomev" value="${v("nomev")}" placeholder="Anche in dialetto">
 <label class="et" for="f_testo">Il racconto</label><textarea id="f_testo" name="testo" placeholder="Lascia una riga vuota tra un paragrafo e l'altro">${v("testo")}</textarea>
 <div class="riga"><div><label class="et" for="f_stato">Come sta oggi</label><select id="f_stato" name="stato"><option value="">Non lo so</option>${STATI[x.k].map(o=>`<option${st==o?" selected":""}>${o}</option>`).join("")}</select></div><div><label class="et" for="f_data">Visto il</label><input id="f_data" name="data" type="date" value="${v("data")}"></div></div>
 ${DOM.map(d=>`<label class="et" for="f_${d[0]}">${d[1]}</label><textarea id="f_${d[0]}" name="${d[0]}">${v(d[0])}</textarea>${d[0]=="q4"?`<p class="nota">Nome e contatto solo se la persona è d'accordo.</p>`:""}`).join("")}
 <label class="et" for="f_nota">Altre note, o da dove viene quello che sai</label><textarea id="f_nota" name="nota">${v("nota")}</textarea>
 ${io.own?"":`<label class="et" for="f_firma">La tua firma, se vuoi comparire tra chi ha contribuito</label><input id="f_firma" maxlength="60" placeholder="Nome, soprannome o associazione. Puoi lasciarla vuota">`}
 <p id="fS" role="status"></p><div class="riga"><button class="primo" id="fOk">${io.own?"Salva":"Manda la proposta"}</button><button type="button" id="fNo">Chiudi</button></div></form>`;
 D.showModal();D.scrollTop=0;const f=$("f"),val=()=>Object.fromEntries(CAMPI.map(c=>[c,String(new FormData(f).get(c)??"").trim()]));
 f.oninput=e=>{if(e.target.name=="stato"&&e.target.value&&!f.data.value)f.data.value=oggi();tieni(x.id,val())};$("fNo").onclick=()=>D.close();D.onclose=()=>ridai();
 f.onsubmit=async e=>{e.preventDefault();const n=val(),c=Object.fromEntries(CAMPI.filter(k=>n[k]!==adesso(x,k).trim()).map(k=>[k,n[k]]));if(!Object.keys(c).length){$("fS").textContent="Non hai cambiato niente.";return}
  $("fOk").disabled=true;$("fS").textContent="Un momento…";try{if(!io.own){const m=await proponi({tipo:"modifica",id:x.id,luogo:[nome(x),x.c].filter(Boolean).join(", "),campi:c,firma:$("f_firma").value.trim()});f.innerHTML=inviala(m);D.scrollTop=0;copiabile(m);$("mSi").onclick=()=>{scorda(x.id);dire="Grazie. La proposta comparirà qui quando sarà approvata.";D.close()};$("mNo").onclick=()=>D.close();return}await registra(x.id,c,io.id);scorda(x.id);dire="Salvato.";D.close()}catch{$("fS").textContent=io.own?"Non salvato: controlla la rete e riprova.":"Non sono riuscito a preparare la mail. Il testo resta su questo dispositivo.";$("fOk").disabled=false}}}
async function registra(id,c,uid){const x=BY[id],k=SCH[id]||{},v={...k,...c,nome:c.nomev||k.nomev||x.n,tipo:x.k,comune:x.c||"",agg:new Date().toISOString(),autori:[...new Set([...(k.autori||[]),uid].filter(Boolean))]};await db.doc("schede/"+id).set(v);SCH[id]=v}
function moduloFoto(x){const D=$("dlg");D.innerHTML=`<form id="f"><h2>Aggiungi una foto</h2><p class="nota">Compare subito nella pagina di ${esc(nome(x))}. Vanno bene anche quelle vecchie: con l'anno finiscono tra le foto d'epoca.</p>
 <label class="et" for="g_f">Foto</label><input id="g_f" type="file" accept="image/*" multiple required><label class="et" for="g_d">Che cosa si vede</label><input id="g_d" maxlength="300">
 <div class="riga"><div><label class="et" for="g_a">Anno, anche circa</label><input id="g_a" maxlength="30" placeholder="1962"></div><div><label class="et" for="g_c">Di chi è la foto</label><input id="g_c" maxlength="120" placeholder="Autore, famiglia o archivio"></div></div>
 <p class="nota">Carica foto tue o che hai il permesso di usare. Se si riconosce qualcuno, chiedi prima.</p><p id="fS" role="status"></p><div class="riga"><button class="primo" id="fOk">Carica</button><button type="button" id="fNo">Chiudi</button></div></form>`;
 D.showModal();$("fNo").onclick=()=>D.close();D.onclose=()=>ridai();$("f").onsubmit=async e=>{e.preventDefault();const fs=[...$("g_f").files],m={dida:$("g_d").value.trim(),anno:$("g_a").value.trim(),di:$("g_c").value.trim()};$("fOk").disabled=true;let n=0;
  try{for(const q of fs){$("fS").textContent=`Carico ${n+1} di ${fs.length}…`;const a=await assets.upload(await riduci(q));await db.doc("foto/"+cod()).set({id:x.id,asset:a.id,...m,uid:io.id||null,creato:new Date().toISOString()});n++}dire=n==1?"Foto aggiunta.":n+" foto aggiunte.";D.close()}catch(er){$("fS").textContent=(n?n+" caricate, poi un problema. ":"")+(er?.message||"Foto non caricata.");$("fOk").disabled=false}}}
// --- coda di chi cura la mappa
async function codaPro(){const L=Object.entries(PRO).sort((a,b)=>String(a[1].creato).localeCompare(String(b[1].creato))),C=$("coda");C.hidden=!L.length;if(!L.length){C.innerHTML="";return}await nomiDi([...new Set(L.map(l=>l[1].uid).filter(Boolean))]);
 C.innerHTML=`<h2 style="margin-top:12px">Da approvare: ${L.length}</h2>`+L.map(([k,p])=>{const x=BY[p.id],chi=CHI[p.uid]||"Qualcuno",q=p.punto||{};
  return `<article data-k="${esc(k)}"><p><b>${esc(chi)}</b> ${p.tipo=="punto"?`propone un punto nuovo: <b>${esc(q.n)}</b> (${esc(q.t||UNO[q.k]||"")})`:`su <b>${esc(x?nome(x):"un punto che non c'è più")}</b>`}</p>${p.tipo=="punto"?"":`<dl>${CAMPI.filter(c=>p.campi&&c in p.campi).map(c=>`<dt>${ETI[c]}</dt><dd>${x&&adesso(x,c)?`<span class="prima">${esc(adesso(x,c))}</span>\n`:""}${esc(p.campi[c])||"<i>da cancellare</i>"}</dd>`).join("")}</dl>`}<div class="riga"><button class="primo" data-a="si" ${p.tipo!="punto"&&!x?"disabled":""}>Approva</button><button data-a="no">Rifiuta</button>${x||q.p?`<button data-a="ve">Vedi</button>`:""}</div><p role="status"></p></article>`}).join("");
 C.onclick=async e=>{const b=e.target.closest("[data-a]");if(!b)return;const a=b.closest("article"),k=a.dataset.k,p=PRO[k],m=a.querySelector("[role=status]");if(b.dataset.a=="ve"){p.tipo=="punto"?map.setView(ll(p.punto.p),16):vaiPagina(p.id);return}
  for(const y of a.querySelectorAll("button"))y.disabled=true;try{if(b.dataset.a=="si"){if(p.tipo=="punto"){const q=p.punto;if(!UNO[q?.k]||!Array.isArray(q.p)||!q.p.every(Number.isFinite))throw 0;await db.doc("aggiunte/p"+k).set({k:q.k,t:String(q.t||""),n:String(q.n||"Senza nome"),p:q.p,uid:p.uid||null,creato:p.creato||""})}else await registra(p.id,Object.fromEntries(CAMPI.filter(c=>typeof p.campi?.[c]=="string").map(c=>[c,p.campi[c]])),p.uid)}await db.doc("proposte/"+k).delete()}catch{m.textContent="Non riuscito: riprova.";for(const y of a.querySelectorAll("button"))y.disabled=false}}}
function chiudi(){aperto=null;$("scheda").hidden=true;$("indice").hidden=false;evid()}
async function riduci(f){const u=URL.createObjectURL(f);try{const i=new Image;i.src=u;await i.decode();const k=Math.min(1,1800/Math.max(i.naturalWidth,i.naturalHeight)),c=document.createElement("canvas");c.width=i.naturalWidth*k;c.height=i.naturalHeight*k;c.getContext("2d").drawImage(i,0,0,c.width,c.height);return await new Promise((r,n)=>c.toBlob(b=>b?r(b):n(),"image/jpeg",.85))}catch{throw Error("Non riesco a leggere questa immagine: prova con un JPEG.")}finally{URL.revokeObjectURL(u)}}
// --- punto nuovo: si centra la mappa sotto il mirino
$("nuovo").onclick=()=>{$("mira").hidden=false;aperto=null;evid();$("indice").hidden=true;$("scheda").hidden=false;$("scheda").innerHTML=`<h1>Punto nuovo</h1><p>Sposta la mappa finché il luogo è sotto la croce, poi dagli un nome.</p><label class="et" for="nk">Che cos'è</label><select id="nk">${["f","r","b","c","l"].map(k=>`<option value="${k}">${UNO[k]}</option>`).join("")}</select><label class="et" for="nt">Tipo, se vuoi essere preciso</label><input id="nt" placeholder="Santella, mulino, filare, chiusa…"><label class="et" for="nn">Nome</label><input id="nn" placeholder="Anche quello in dialetto"><p id="stato" role="status"></p><div class="riga"><button class="primo" id="ok">Aggiungi qui</button><button id="no">Annulla</button></div>`;
 scrollTo(0,0);const esci=()=>$("mira").hidden=true;$("no").onclick=()=>{esci();chiudi()};
 $("ok").onclick=async()=>{const c=map.getCenter(),n=$("nn").value.trim();if(!n){$("stato").textContent="Scrivi almeno un nome.";return}const id="p"+Date.now().toString(36),x={k:$("nk").value,t:$("nt").value.trim(),n,p:[+c.lng.toFixed(5),+c.lat.toFixed(5)],creato:new Date().toISOString()};
  $("ok").disabled=true;try{if(!io.own){const m=await proponi({tipo:"punto",punto:x});esci();$("scheda").innerHTML=inviala(m);copiabile(m);$("mSi").onclick=$("mNo").onclick=chiudi;return}await db.doc("aggiunte/"+id).set(x);AGG[id]=x;esci();unisci();apri(id)}catch{$("stato").textContent="Non salvato: controlla la rete e riprova.";$("ok").disabled=false}}};
let fissi=[],piste=[];
function unisci(){PT=[...fissi,...Object.entries(AGG).filter(([,x])=>UNO[x.k]&&Array.isArray(x.p)&&x.p.every(Number.isFinite)).map(([id,x])=>({...x,id,agg:1,g:null,l:null,an:0}))];BY=Object.fromEntries(PT.map(x=>[x.id,x]));indice();punti()}
// --- esporta
const righe=()=>PT.map(x=>({x,s:SCH[x.id]||{}}));
$("csv").onclick=()=>{const q=v=>`"${String(v??"").replace(/^([=+@-])/,"'$1").replace(/"/g,'""')}"`,T=["tipo","sottotipo","nome","altro nome","comune","lat","lon","km","dato di partenza","stato oggi","data visita",...DOM.map(d=>d[1]),"note","racconto"];salvaF("tra-adda-e-serio.csv","\ufeff"+[T.map(q).join(";"),...righe().map(({x,s})=>[UNO[x.k],x.t,nome(x),x.n2,x.cc||x.c,x.p[1],x.p[0],x.km,x.st||x.da,s.stato,s.data,...DOM.map(d=>s[d[0]]),s.nota,s.testo||(PG[x.id]?.t||[]).join(" ")].map(q).join(";"))].join("\r\n"))};
$("kml").onclick=()=>salvaF("tra-adda-e-serio.kml",`<?xml version="1.0" encoding="UTF-8"?><kml xmlns="http://www.opengis.net/kml/2.2"><Document><name>Tra Adda e Serio</name>${Object.keys(KIND).map(k=>`<Folder><name>${KIND[k]}</name>${righe().filter(r=>strato(r.x)==k).map(({x,s})=>`<Placemark><name>${esc(nome(x))}</name><description>${esc([x.t,x.c,x.st&&"Nel censimento: "+x.st,s.stato&&"Oggi: "+s.stato+" ("+(s.data||"")+")",...DOM.map(d=>s[d[0]]&&d[1]+" "+s[d[0]]),s.nota].filter(Boolean).join("\n"))}</description>${x.l?`<MultiGeometry>${x.l.map(s=>`<LineString><coordinates>${s.map(q=>q.join(",")).join(" ")}</coordinates></LineString>`).join("")}</MultiGeometry>`:`<Point><coordinates>${x.p[0]},${x.p[1]}</coordinates></Point>`}</Placemark>`).join("")}</Folder>`).join("")}</Document></kml>`);
async function salvaF(filename,data){try{await downloads.save({filename,data});$("scN").textContent="File pronto."}catch{$("scN").textContent="Scaricamento annullato."}}
// --- avvio
const attesa=(p,t)=>Promise.race([p,new Promise(r=>setTimeout(()=>r(null),t))]);
async function nuvola(){const c=window.claude;if(!c?.use){$("avN").textContent="Qui la mappa si può solo consultare.";return}
 c.use("downloads").then(d=>{downloads=d;if(d){$("kml").hidden=$("csv").hidden=false;if($("gpx"))$("gpx").hidden=false;$("scN").textContent="Il KML si importa in Google Maps e nelle app di navigazione."}}).catch(()=>{});
 user=await c.use("user").catch(()=>null);if(user){io.own=await user.isOwner().catch(()=>false)??false;io.id=await user.id?.().catch(()=>null)??null}
 c.use("assets").then(a=>{assets=a;ridai()}).catch(()=>{});
 db=await c.use("db").catch(()=>null);if(!db){$("avN").textContent="Le schede non sono disponibili: la mappa resta consultabile.";ridai();return}
 io.scrive=io.own||(await user?.can?.("data.write").catch(()=>null))!==false;$("nuovo").disabled=!io.scrive;$("nuovo").hidden=!io.scrive;ridai();
 const ko=()=>{$("avN").textContent="Schede non raggiungibili ora: ricarica la pagina quando hai rete."},leg=(n,f,e=ko)=>db.collection(n).onSnapshot(s=>{f(Object.fromEntries(s.docs.map(d=>[d.id,d.data()])))},e);
 leg("schede",o=>{SCH=o;indice();punti();if(aperto)apri(aperto);ridai()});leg("aggiunte",o=>{AGG=o;unisci();if(!pagA)sync()});
 leg("foto",o=>{FOT={};for(const [k,f] of Object.entries(o).sort((a,b)=>String(a[1].creato).localeCompare(String(b[1].creato))))if(f.asset&&f.id)(FOT[f.id]??=[]).push({...f,k});indice();ridai()},()=>{});
 if(io.own)leg("proposte",o=>{PRO=o;codaPro()},()=>{})}
async function start(d={}){d=d||{};if(d.bozze)bozze=d.bozze;if(d.S)Object.assign(S,d.S,{on:{...S.on,...d.S.on}});$("nuovo").disabled=true;
 $("caso").onclick=()=>{const a=PT.filter(x=>PG[x.id]?.t||SCH[x.id]?.testo);if(a.length)vaiPagina(a[Math.floor(Math.random()*a.length)].id)};
 map.setView([45.4,9.6],11);
 const J=u=>fetch("dati/"+u).then(r=>{if(!r.ok)throw Error(r.status);return r.json()});
 try{const [b,p,ro,pc,pg]=await Promise.all([J("base.json"),J("punti.json"),J("rogge.json"),J("percorsi.json").catch(()=>({piste:[],percorsi:[]})),J("pagine.json").catch(()=>({}))]);base=b;PG=pg;fissi=[...p,...ro,...pc.percorsi];piste=pc.piste}catch{$("avN").textContent="Non riesco a caricare i dati: ricarica la pagina.";return}
 const bd=L.latLngBounds(base.per.map(ll));map.setMaxBounds(bd.pad(.35));if(d.v)map.setView(d.v[0],d.v[1]);else map.fitBounds(bd,{padding:[8,8]});
 $("comune").innerHTML+=[...new Set(fissi.map(x=>x.c).filter(Boolean))].sort((a,b)=>a.localeCompare(b,"it")).map(c=>`<option>${esc(c)}</option>`).join("");$("comune").value=S.com;$("cerca").value=S.q;$("visti").value=S.vis;
 unisci();nomi();metti(d.fondo||"carta");if(BY[d.aperto])apri(d.aperto);sync();if(!pagA&&BY[d.pagA])pagina(d.pagA)
 addEventListener("hashchange",sync);addEventListener("popstate",sync);addEventListener("keydown",e=>{if(e.key=="Escape"&&pagA&&!$("dlg")?.open)esciPagina()});
 const tema=()=>{disegnaBase();punti()};matchMedia("(prefers-color-scheme:dark)").addEventListener("change",tema);new MutationObserver(tema).observe(document.documentElement,{attributes:true,attributeFilter:["data-theme"]});new ResizeObserver(()=>{map.invalidateSize();sipa()}).observe($("campo"));
 nuvola()}
window.claude?.hot?.snapshot?.(()=>({bozze,S,fondo,aperto,pagA,v:[[map.getCenter().lat,map.getCenter().lng],map.getZoom()]}));
window.claude?.hot?.ready?window.claude.hot.ready(start):start(window.claude?.hot?.data??{});
}
