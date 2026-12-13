(function(){
"use strict";
const $=s=>document.querySelector(s), $$=s=>[...document.querySelectorAll(s)];
const byId={}; PEOPLE.forEach(p=>{byId[p.id]=p; p.par=p.par||[]; p.sp=p.sp||[]; p.facts=p.facts||[]; p.src=p.src||[];});
const kids={}; PEOPLE.forEach(p=>p.par.concat(p.parAlt||[]).forEach(q=>{(kids[q]=kids[q]||[]).push(p.id)}));
const spouses=id=>{const s=new Set(byId[id].sp); PEOPLE.forEach(p=>{if(p.sp.includes(id))s.add(p.id)}); return [...s].filter(x=>byId[x]);};
const siblings=id=>{const p=byId[id]; if(!p.par.length) return []; return PEOPLE.filter(o=>o.id!==id && o.par.some(x=>p.par.includes(x))).map(o=>o.id);};
const docById={}; DOCS.forEach(d=>docById[d.id]=d);
const esc=s=>String(s==null?"":s).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
const norm=s=>String(s||"").normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase();
const GEN_NAMES={1:"Léa, Elo y primos",2:"Padres",3:"Abuelos",4:"Bisabuelos",5:"Tatarabuelos",6:"Trastatarabuelos"};
const genName=g=>GEN_NAMES[g]||((g-2)+".º abuelos");
const years=p=>{const b=p.born?p.born:"", d=p.died?p.died:""; if(b&&d) return "✶ "+b+" · ✝ "+d; if(b) return "✶ "+b; if(d) return "✝ "+d; return "";};
const chip=id=>{const p=byId[id]; if(!p) return ""; return '<button class="chip" data-person="'+id+'"><span class="dot" style="background:'+BRANCHES[p.b].c+'"></span>'+esc(p.n)+'</button>';};

/* ---------- Tabs ---------- */
function showTab(t){$$("nav.tabs button").forEach(b=>b.classList.toggle("on",b.dataset.tab===t)); $$("section.tab").forEach(s=>s.classList.toggle("on",s.id===t)); if(t==="mapa") setTimeout(applyScale,30);}
$$("nav.tabs button").forEach(b=>b.addEventListener("click",()=>{showTab(b.dataset.tab); window.scrollTo({top:$("nav.tabs").offsetTop,behavior:"smooth"});}));

/* ---------- Hero ---------- */
const nDocs=DOCS.filter(d=>d.u).length;
$("#stats").innerHTML=[[PEOPLE.length,"personas"],[13,"generaciones"],[1650,"año más antiguo"],[6,"países"],[Object.keys(BRANCHES).length-1,"ramas"],[nDocs,"documentos"]].map(s=>'<div class="stat"><b>'+s[0]+'</b><span>'+s[1]+'</span></div>').join("");
const trivia=[]; PEOPLE.forEach(p=>p.facts.forEach(f=>{if(f.length<170) trivia.push([p.id,p.n,f]);}));
for(let i=trivia.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1)); [trivia[i],trivia[j]]=[trivia[j],trivia[i]];}
let ti=0; const dy=$("#didyou");
function nextTrivia(){if(!trivia.length) return; const t=trivia[ti++%trivia.length]; dy.style.opacity=0; setTimeout(()=>{dy.innerHTML='<b>¿SABÍAS QUE…?</b>'+esc(t[1])+': '+esc(t[2]); dy.style.opacity=1;},400);}
nextTrivia(); setInterval(nextTrivia,8000);

/* ---------- Map ---------- */
const NS="http://www.w3.org/2000/svg";
const X=lon=>2759+13.3*lon, Y=lat=>1848-14.34*lat;
const svg=$("#mapsvg"), inner=$("#mapinner"), box=$("#mapbox");
const el=(t,a)=>{const e=document.createElementNS(NS,t); for(const k in a) e.setAttribute(k,a[k]); return e;};
const gRoutes=el("g",{}), gPins=el("g",{}); svg.append(gRoutes,gPins);
const routeEls={};
ROUTES.forEach((r,i)=>{const A=PLACES[r.from],B=PLACES[r.to]; const x1=X(A.lon),y1=Y(A.lat),x2=X(B.lon),y2=Y(B.lat);
  const dx=x2-x1,dy2=y2-y1,L=Math.hypot(dx,dy2)||1; let px=-dy2/L,py=dx/L; if(py>0){px=-px;py=-py;}
  const k=L<300?0.35:(0.16+(i%3)*0.07); const cx=(x1+x2)/2+px*L*k, cy=(y1+y2)/2+py*L*k;
  const d="M"+x1+" "+y1+" Q"+cx+" "+cy+" "+x2+" "+y2;
  const path=el("path",{d,class:"route",stroke:r.c}); const hit=el("path",{d,class:"route hit"});
  const t=el("title",{}); t.textContent=r.t+" ("+r.yl+")"; hit.append(t);
  hit.addEventListener("click",e=>{e.stopPropagation(); selectRoute(r.id);});
  gRoutes.append(path,hit); routeEls[r.id]={path,hit,r};});
const pinEls={};
Object.entries(PLACES).forEach(([id,pl])=>{const g=el("g",{class:"pin","data-place":id}); g.dataset.x=X(pl.lon); g.dataset.y=Y(pl.lat);
  const halo=el("circle",{r:26,class:"halo"}), core=el("circle",{r:24,class:"core"}); const tx=el("text",{x:36,y:14}); tx.textContent=pl.n;
  const ti=el("title",{}); ti.textContent=pl.n+" · "+pl.p; g.append(halo,core,tx,ti);
  g.addEventListener("click",e=>{e.stopPropagation(); selectPlace(id);}); gPins.append(g); pinEls[id]=g;});
let zoom=1;
function applyScale(){const w=inner.getBoundingClientRect().width||1; const u=5504/w;
  svg.style.setProperty("--sw",(3.4*u)+"px"); svg.style.setProperty("--swon",(6.5*u)+"px"); svg.style.setProperty("--d1",(13*u)+"px"); svg.style.setProperty("--d2",(8*u)+"px"); svg.style.setProperty("--dl",(-21*u)+"px"); svg.style.setProperty("--hit",(22*u)+"px");
  const k=u*0.27*(zoom>1?1.35:1); Object.values(pinEls).forEach(g=>g.setAttribute("transform","translate("+g.dataset.x+" "+g.dataset.y+") scale("+k+")"));}
window.addEventListener("resize",applyScale);
const VIEWS={"1":{z:1},eu:{z:4,x:2760,y:1250},sa:{z:4.2,x:1950,y:2330},world:{z:1}};
function setView(v,cb){const V=VIEWS[v]||VIEWS["1"]; zoom=V.z; inner.style.width=(V.z*100)+"%"; $$("[data-zoom]").forEach(b=>b.classList.toggle("on",b.dataset.zoom===v));
  setTimeout(()=>{applyScale(); if(V.x){const w=inner.getBoundingClientRect().width,h=inner.getBoundingClientRect().height; box.scrollTo({left:V.x/5504*w-box.clientWidth/2,top:V.y/3072*h-box.clientHeight/2,behavior:"smooth"});} else box.scrollTo({left:0,top:0,behavior:"smooth"}); cb&&cb();},380);}
$$("[data-zoom]").forEach(b=>b.addEventListener("click",()=>setView(b.dataset.zoom)));
$("#lbl").addEventListener("click",e=>{inner.classList.toggle("lbl"); e.currentTarget.classList.toggle("on");});
// drag to pan
let drag=null; box.addEventListener("pointerdown",e=>{if(e.pointerType!=="mouse")return; drag={x:e.clientX,y:e.clientY,l:box.scrollLeft,t:box.scrollTop,m:false};});
window.addEventListener("pointermove",e=>{if(!drag)return; const dx=e.clientX-drag.x,dy=e.clientY-drag.y; if(Math.abs(dx)+Math.abs(dy)>4){drag.m=true; box.classList.add("drag");} box.scrollLeft=drag.l-dx; box.scrollTop=drag.t-dy;});
window.addEventListener("pointerup",()=>{drag=null; box.classList.remove("drag");});
function clearSel(){Object.values(pinEls).forEach(g=>g.classList.remove("on")); Object.values(routeEls).forEach(o=>o.path.classList.remove("on"));}
const panel=$("#mappanel");
function panelHome(){panel.innerHTML='<div class="pais">Guía del mapa</div><h3>Lugares de la familia</h3><p class="serif" style="font-size:1.1rem">Trece lugares en seis países. Elegí uno:</p><div class="placelist">'+
  Object.entries(PLACES).map(([id,p])=>'<button data-place="'+id+'"><span class="dot" style="background:var(--gold);border:2px solid var(--navy)"></span><span><b>'+esc(p.n)+'</b><br><small>'+esc(p.p)+'</small></span></button>').join("")+
  '</div><h3 style="margin-top:16px">Rutas</h3><div class="placelist">'+ROUTES.map(r=>'<button data-route="'+r.id+'"><span class="dot" style="background:'+r.c+'"></span><span><b>'+esc(r.t)+'</b><br><small>'+esc(r.yl)+'</small></span></button>').join("")+'</div>';}
function selectPlace(id){clearSel(); const p=PLACES[id]; pinEls[id].classList.add("on");
  const rs=ROUTES.filter(r=>r.from===id||r.to===id);
  panel.innerHTML='<button class="btn ghost" data-home>← Todos los lugares</button><div class="pais" style="margin-top:12px">'+esc(p.p)+'</div><h3>'+esc(p.n)+'</h3><p class="serif" style="font-size:1.15rem">'+esc(p.d)+'</p><h4 class="cinzel" style="font-size:.85rem;color:var(--navy)">Quiénes</h4><div class="chips">'+p.people.map(chip).join("")+'</div>'+
  (rs.length?'<h4 class="cinzel" style="font-size:.85rem;color:var(--navy)">Rutas</h4><div class="placelist">'+rs.map(r=>'<button data-route="'+r.id+'"><span class="dot" style="background:'+r.c+'"></span><span><b>'+esc(r.t)+'</b><br><small>'+esc(r.yl)+'</small></span></button>').join("")+'</div>':"");}
function selectRoute(id){clearSel(); const o=routeEls[id], r=o.r; o.path.classList.add("on"); pinEls[r.from].classList.add("on"); pinEls[r.to].classList.add("on");
  panel.innerHTML='<button class="btn ghost" data-home>← Todos los lugares</button><div class="pais" style="margin-top:12px">'+esc(r.yl)+'</div><h3>'+esc(r.t)+'</h3><p><b>'+esc(PLACES[r.from].n)+'</b> → <b>'+esc(PLACES[r.to].n)+'</b></p><p class="serif" style="font-size:1.15rem">'+esc(r.d)+'</p><h4 class="cinzel" style="font-size:.85rem;color:var(--navy)">Viajeros</h4><div class="chips">'+r.people.map(chip).join("")+'</div>';}
panel.addEventListener("click",e=>{const b=e.target.closest("button"); if(!b) return; if(b.dataset.home!==undefined){clearSel(); panelHome();} else if(b.dataset.place) selectPlace(b.dataset.place); else if(b.dataset.route) selectRoute(b.dataset.route);});
box.addEventListener("click",e=>{if(drag&&drag.m) return; if(e.target===svg||e.target.tagName==="IMG"){clearSel(); panelHome();}});
panelHome();

/* time travel */
let playing=false; const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const yb=$("#year"), cap=$("#caption");
const regionOf=id=>{const p=PLACES[id]; if(p.lon>-20&&p.lon<20&&p.lat>25) return "eu"; if(p.lat<-25) return "sa"; return "1";};
async function animateYear(a,b){const steps=12; for(let i=1;i<=steps&&playing;i++){yb.textContent=Math.round(a+(b-a)*i/steps); await sleep(28);}}
async function drawRoute(o){const p=o.path, L=p.getTotalLength(); p.classList.add("drawing"); p.style.display=""; p.style.strokeDasharray=L; p.style.strokeDashoffset=L;
  const ship=el("circle",{r:0,fill:"#fff",stroke:o.r.c}); const w=inner.getBoundingClientRect().width, u=5504/w; ship.setAttribute("r",7*u); ship.setAttribute("stroke-width",4*u); gPins.append(ship);
  const t0=performance.now(), dur=2000; await new Promise(res=>{function f(now){const k=Math.min(1,(now-t0)/dur); const e=k<.5?2*k*k:1-Math.pow(-2*k+2,2)/2; p.style.strokeDashoffset=L*(1-e); const pt=p.getPointAtLength(L*e); ship.setAttribute("cx",pt.x); ship.setAttribute("cy",pt.y); if(k<1&&playing) requestAnimationFrame(f); else res();} requestAnimationFrame(f);});
  ship.remove(); p.classList.remove("drawing"); p.style.strokeDasharray=""; p.style.strokeDashoffset="";}
async function play(){if(playing) return; playing=true; $("#play").hidden=true; $("#stop").hidden=false; clearSel();
  Object.values(routeEls).forEach(o=>o.path.style.display="none"); yb.style.display="block"; cap.style.display="block"; let prev=TIMELINE[0].y; let view="";
  box.scrollIntoView({behavior:"smooth",block:"center"});
  for(const ev of TIMELINE){ if(!playing) break;
    const want=ev.route?"1":regionOf(ev.place); if(want!==view){view=want; setView(want); await sleep(650);}
    await animateYear(prev,ev.y); prev=ev.y; yb.textContent=ev.y; cap.textContent=ev.t; clearSel();
    if(ev.route){const o=routeEls[ev.route]; pinEls[o.r.from].classList.add("on"); pinEls[o.r.to].classList.add("on"); selectRoute(ev.route); await drawRoute(o); await sleep(900);}
    else {selectPlace(ev.place); await sleep(2300);} }
  stop(true);}
function stop(done){playing=false; $("#play").hidden=false; $("#stop").hidden=true; Object.values(routeEls).forEach(o=>{o.path.style.display=""; o.path.classList.remove("drawing"); o.path.style.strokeDasharray=""; o.path.style.strokeDashoffset="";});
  setTimeout(()=>{yb.style.display="none"; cap.style.display="none";}, done===true?2500:0); if(done===true){cap.textContent="Fin del viaje: 13 generaciones, de 1650 a 2026. ¡Gracias por viajar con la familia!"; setView("1");}}
$("#play").addEventListener("click",play); $("#stop").addEventListener("click",()=>stop(false));

/* ---------- Tree ---------- */
let fBranch="all", fStatus="all", q="", focus=null;
$("#bfilters").innerHTML='<button class="fchip on" data-b="all" style="--c:#12233b">Todas</button>'+Object.entries(BRANCHES).filter(([k])=>k!=="nucleo").map(([k,b])=>'<button class="fchip" data-b="'+k+'" style="--c:'+b.c+'">'+esc(b.n)+'</button>').join("");
$("#sfilters").innerHTML='<button class="fchip on" data-s="all" style="--c:#6b5a45">Toda la evidencia</button>'+Object.entries(STATUS).map(([k,s])=>'<button class="fchip" data-s="'+k+'" style="--c:'+(k==="c"?"#2f6b3a":k==="p"?"#9c7424":"#6b5a45")+'">'+s.n+'</button>').join("");
$("#bfilters").addEventListener("click",e=>{const b=e.target.closest("[data-b]"); if(!b) return; fBranch=b.dataset.b; $$("[data-b]").forEach(x=>x.classList.toggle("on",x===b)); renderTree();});
$("#sfilters").addEventListener("click",e=>{const b=e.target.closest("[data-s]"); if(!b) return; fStatus=b.dataset.s; $$("[data-s]").forEach(x=>x.classList.toggle("on",x===b)); renderTree();});
$("#q").addEventListener("input",e=>{q=norm(e.target.value.trim()); renderTree();});
const hay=p=>norm([p.n,p.born,p.died,p.bp,p.dp,p.tag,p.bio,p.facts.join(" "),BRANCHES[p.b].n].join(" "));
function lineage(id){const s=new Set([id]); const up=x=>{const p=byId[x]; p.par.concat(p.parAlt||[]).forEach(y=>{if(byId[y]&&!s.has(y)){s.add(y);up(y);}})}; const down=x=>(kids[x]||[]).forEach(y=>{if(!s.has(y)){s.add(y);down(y);}}); up(id); down(id); return s;}
function renderTree(){const lin=focus?lineage(focus):null; let n=0, html="";
  for(let g=1;g<=13;g++){const ps=PEOPLE.filter(p=>p.g===g && (fBranch==="all"||p.b===fBranch||(p.b==="nucleo")) && (fStatus==="all"||p.st===fStatus) && (!q||hay(p).includes(q)));
    if(!ps.length) continue; n+=ps.length;
    html+='<div class="gen"><div class="genlab"><small>Generación</small><b>'+g+'</b><small>'+genName(g)+'</small></div><div class="cards">'+ps.map(p=>'<button class="card st-'+p.st+(lin?(lin.has(p.id)?" hl":" dim"):"")+'" data-person="'+p.id+'" style="--c:'+BRANCHES[p.b].c+'"><span class="badge '+p.st+'">'+STATUS[p.st].n+'</span><div class="nm">'+esc(p.n)+'</div><div class="yr">'+esc(years(p))+'</div><div class="tg">'+esc(p.tag||"")+'</div></button>').join("")+'</div></div>';}
  $("#tree").innerHTML=html||'<p class="empty">No encontramos a nadie con ese criterio. Probá con otro nombre, lugar o año.</p>';
  $("#focusbar").style.display=focus?"flex":"none"; if(focus) $("#focustxt").textContent="Línea directa de "+byId[focus].n+" ("+lin.size+" personas)";}
$("#unfocus").addEventListener("click",()=>{focus=null; renderTree();});
renderTree();

/* ---------- Drawer ---------- */
const drawer=$("#drawer"), scrim=$("#scrim");
function openPerson(id){const p=byId[id]; if(!p) return; const br=BRANCHES[p.b];
  drawer.style.setProperty("--c",br.c);
  $("#dhead").innerHTML='<button class="close" id="dclose" aria-label="Cerrar">✕</button><div class="kicker" style="font-size:.7rem">Generación '+p.g+' · '+esc(genName(p.g))+'</div><h2>'+esc(p.n)+'</h2><div class="tg">'+esc(p.tag||"")+'</div><div style="margin-top:8px"><span class="badge '+p.st+'">'+STATUS[p.st].n+'</span> <span class="badge" style="background:'+br.c+';color:#fff">'+esc(br.n)+'</span></div>';
  const meta=[["Nació",p.born],["Lugar",p.bp],["Falleció",p.died],["Lugar",p.dp],["Evidencia",STATUS[p.st].n+" — "+STATUS[p.st].d]].filter(x=>x[1]);
  const rel=(lab,ids)=>ids.length?'<div class="rel"><span>'+lab+'</span><div class="chips">'+ids.map(chip).join("")+'</div></div>':"";
  const places=Object.entries(PLACES).filter(([k,v])=>v.people.includes(id));
  const docs=DOCS.filter(d=>d.people.includes(id));
  const srcs=p.src.map(k=>S[k]).filter(Boolean);
  let h='<dl class="meta">'+meta.map(m=>'<dt>'+m[0]+'</dt><dd>'+esc(m[1])+'</dd>').join("")+'</dl>';
  h+='<h4>Historia</h4><p class="bio">'+esc(p.bio)+'</p>';
  h+='<h4>Relaciones familiares</h4>'+rel("Padres",p.par.filter(x=>byId[x]))+rel("Padre (uno de estos dos hermanos — misterio abierto)",(p.parAlt||[]))+rel("Pareja",spouses(id))+rel("Hijos",(kids[id]||[]))+rel("Hermanos",siblings(id));
  if(!p.par.length&&!(p.parAlt||[]).length) h+='<p style="font-size:.9rem;color:var(--muted)"><i>Padres todavía desconocidos: ¡la próxima generación por descubrir!</i></p>';
  if(p.facts.length) h+='<h4>Datos curiosos</h4><ul class="facts">'+p.facts.map(f=>'<li>'+esc(f)+'</li>').join("")+'</ul>';
  if(places.length) h+='<h4>En el mapa</h4><div class="chips">'+places.map(([k,v])=>'<button class="chip" data-goplace="'+k+'">📍 '+esc(v.n)+'</button>').join("")+'</div>';
  if(docs.length) h+='<h4>Documentos</h4><div class="docthumbs">'+docs.map(d=>'<button data-doc="'+d.id+'" title="'+esc(d.t)+'"><img src="'+d.img+'" alt="'+esc(d.t)+'" loading="lazy"></button>').join("")+'</div>';
  if(srcs.length) h+='<h4>Fuentes oficiales</h4><div class="src">'+srcs.map(s=>'<a href="'+esc(s.u)+'" target="_blank" rel="noopener">↗ '+esc(s.t)+'</a>').join("")+'</div>';
  const mys=(p.mys||[]).slice(); if(p.st==="a") mys.push("Esta ficha es una pista: falta un registro original que la confirme.");
  if(mys.length) h+='<h4>Misterios abiertos — ¿qué falta descubrir?</h4><ul class="facts mys">'+mys.map(m=>'<li>'+esc(m)+'</li>').join("")+'</ul>';
  h+='<div style="margin-top:22px;display:flex;gap:8px;flex-wrap:wrap"><button class="btn gold" data-focus="'+id+'">🌳 Resaltar su línea en el árbol</button></div>';
  $("#dbody").innerHTML=h; $("#dbody").scrollTop=0;
  drawer.classList.add("on"); scrim.classList.add("on"); drawer.setAttribute("aria-hidden","false");
  history.replaceState(null,"","#p-"+id);}
function closeDrawer(){drawer.classList.remove("on"); scrim.classList.remove("on"); drawer.setAttribute("aria-hidden","true"); history.replaceState(null,"",location.pathname+location.search);}
scrim.addEventListener("click",closeDrawer);
document.addEventListener("click",e=>{
  const c=e.target.closest("#dclose"); if(c){closeDrawer(); return;}
  const pb=e.target.closest("[data-person]"); if(pb){openPerson(pb.dataset.person); return;}
  const gp=e.target.closest("[data-goplace]"); if(gp){closeDrawer(); showTab("mapa"); setView(regionOf(gp.dataset.goplace)==="1"?"1":regionOf(gp.dataset.goplace)); selectPlace(gp.dataset.goplace); box.scrollIntoView({behavior:"smooth",block:"center"}); return;}
  const fd=e.target.closest("[data-focus]"); if(fd){focus=fd.dataset.focus; closeDrawer(); showTab("arbol"); fBranch="all"; fStatus="all"; q=""; $("#q").value=""; $$("[data-b]").forEach(x=>x.classList.toggle("on",x.dataset.b==="all")); $$("[data-s]").forEach(x=>x.classList.toggle("on",x.dataset.s==="all")); renderTree(); $("#tree").scrollIntoView({behavior:"smooth"}); return;}
  const db=e.target.closest("[data-doc]"); if(db){openDoc(db.dataset.doc); return;}
});

/* ---------- Archive ---------- */
$("#docs").innerHTML=DOCS.map(d=>'<button class="doc'+(d.star?" star":"")+'" data-doc="'+d.id+'"><div class="im" style="background-image:url('+d.img+')" role="img" aria-label="'+esc(d.t)+'"></div><div class="tx"><div class="dt">'+esc(d.date)+'</div><h3>'+esc(d.t)+'</h3><p style="font-size:.85rem;color:var(--muted);margin:.3em 0">'+esc(d.arch)+'</p>'+(d.star?'<p class="serif" style="font-size:1.15rem">'+esc(d.es)+'</p><span class="btn gold">🔍 Ampliar y leer la transcripción</span>':'')+'</div></button>').join("");
const lb=$("#lb"), lbimg=$("#lbimg");
function openDoc(id){const d=docById[id]; if(!d) return; lbimg.classList.remove("z"); lbimg.querySelector("img").src=d.img; lbimg.querySelector("img").alt=d.t;
  $("#lbtxt").innerHTML='<div class="pais" style="font-size:.75rem;letter-spacing:.2em;color:var(--gold2);font-weight:600">'+esc(d.date)+'</div><h3 class="cinzel">'+esc(d.t)+'</h3><p style="font-size:.88rem;color:var(--muted)">'+esc(d.arch)+'</p>'+(d.u?'<p><a href="'+esc(d.u)+'" target="_blank" rel="noopener">↗ Ver en el archivo original</a></p>':'')+
  (d.tr?'<h4 class="cinzel" style="font-size:.85rem">Transcripción (original)</h4><p class="quote it">'+esc(d.tr)+'</p>':'')+'<h4 class="cinzel" style="font-size:.85rem">'+(d.tr?'Traducción al español':'Qué dice')+'</h4><p class="quote">'+esc(d.es)+'</p>'+
  (d.proves&&d.proves.length?'<h4 class="cinzel" style="font-size:.85rem">Qué prueba</h4><ul class="facts">'+d.proves.map(x=>'<li>'+esc(x)+'</li>').join("")+'</ul>':'')+
  (d.people.length?'<h4 class="cinzel" style="font-size:.85rem">Personas</h4><div class="chips">'+d.people.map(chip).join("")+'</div>':'')+'<p style="font-size:.8rem;color:var(--muted)">Tocá la imagen para hacer zoom.</p>';
  lb.classList.add("on");}
function closeDoc(){lb.classList.remove("on");}
lbimg.addEventListener("click",()=>lbimg.classList.toggle("z"));
$("#lbclose").addEventListener("click",closeDoc);
$("#lbtxt").addEventListener("click",e=>{if(e.target.closest("[data-person]")) closeDoc();},true);
document.addEventListener("keydown",e=>{if(e.key==="Escape"){if(lb.classList.contains("on")) closeDoc(); else closeDrawer();}});

/* ---------- Mysteries ---------- */
$("#mgrid").innerHTML=MYSTERIES.map(m=>'<div class="myst"><div class="ico">'+m.ico+'</div><h3>'+esc(m.q)+'</h3><p>'+esc(m.d)+'</p><div class="chips">'+m.who.map(chip).join("")+'</div></div>').join("");

/* ---------- Deep link ---------- */
if(location.hash.startsWith("#p-")){const id=location.hash.slice(3); if(byId[id]){showTab("arbol"); setTimeout(()=>openPerson(id),200);}}
setView("1");
})();