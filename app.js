/* ARQ.A · lógica del sitio: portada, menú, fichero, neuronal y visor de video.
   Para cambiar colores de los temas, edita solo el bloque PALETA. */
'use strict';
{
const $=s=>document.querySelector(s);
const $$=s=>[...document.querySelectorAll(s)];
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));

/* ===== PALETA · un color por subtema, separados para que no se confundan ===== */
const TEMA_UI={"T01":["#9b8714","#10151b","#c4a710","#10151b","#ffd60a","#10151b"],"T02":["#694e30","#f4f2ec","#825d34","#f4f2ec","#8e6536","#f4f2ec"],"T03":["#2a4ea2","#f4f2ec","#315dc8","#f4f2ec","#3465db","#f4f2ec"],"T04":["#36b0bc","#10151b","#3bc7d3","#10151b","#3fd6e3","#10151b"],"T05":["#73659b","#f4f2ec","#9681c8","#10151b","#c2a4ff","#10151b"],"T06":["#8b2d99","#f4f2ec","#af33bc","#f4f2ec","#e33cf0","#10151b"],"T07":["#975b71","#f4f2ec","#c4728c","#10151b","#ff8fb0","#10151b"],"T08":["#9b511d","#f4f2ec","#c8641c","#10151b","#ff7a1a","#10151b"],"T09":["#8b1f27","#f4f2ec","#af2128","#f4f2ec","#d4232a","#f4f2ec"],"T10":["#4b2182","#f4f2ec","#5c239f","#f4f2ec","#7426c9","#f4f2ec"],"T11":["#135d55","#f4f2ec","#137264","#f4f2ec","#137b6b","#f4f2ec"],"T12":["#5d8d30","#10151b","#6da534","#10151b","#8bd43a","#10151b"]};
const temaVars=t=>{const u=TEMA_UI[t];return u?`;--b0:${u[0]};--t0:${u[1]};--b1:${u[2]};--t1:${u[3]};--b2:${u[4]};--t2:${u[5]}`:''};
const PALETA={
  T01:'#ffd60a', // Pioneras
  T02:'#a8743a', // Archivo, historia y memoria
  T03:'#3b74ff', // Formarse como arquitecta
  T04:'#3fd6e3', // Ejercer
  T05:'#c2a4ff', // Autoría
  T06:'#e33cf0', // Visibilizar
  T07:'#ff8fb0', // Cuidados
  T08:'#ff7a1a', // Moverse
  T09:'#e3242b', // Violencias
  T10:'#7426c9', // Disidencias
  T11:'#138f7a', // Habitar
  T12:'#8bd43a'  // Urbanismo
};
/* mezcla de pigmentos: media geométrica (amarillo + azul da un verde) */
const hex2rgb=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)/255);
function mix(ts){ts=[...new Set(ts)].filter(t=>PALETA[t]);if(!ts.length)return '#8e959c';if(ts.length==1)return PALETA[ts[0]];
  const c=[0,1,2].map(i=>Math.exp(ts.reduce((a,t)=>a+Math.log(Math.max(.03,hex2rgb(PALETA[t])[i])),0)/ts.length));
  const k=1/Math.max(.55,...c)*.92;return '#'+c.map(v=>Math.round(Math.min(1,v*Math.min(k,1.35))*255).toString(16).padStart(2,'0')).join('')}

/* ===== utilidades ===== */
const TEL=matchMedia('(max-width:760px)');
const QUIETO=matchMedia('(prefers-reduced-motion: reduce)').matches;
const PREVIEW=/claude|anthropic|usercontent/i.test(location.hostname)||location.protocol=='file:';
const AVISO='En esta vista previa no se cargan los videos de Vimeo; en arqa.dereojo.cl se reproducen aquí.';
const mmss=s=>{s=Math.round(s||0);return Math.floor(s/60)+':'+String(s%60).padStart(2,'0')};
const temasDe=f=>[f.t,...(f.ts||[])];
const load=k=>{try{return JSON.parse(localStorage.getItem(k)||'[]')}catch(e){return []}};
const save=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}};
function setHash(h){try{history.replaceState(null,'',h||location.pathname+location.search)}catch(e){}}

let DB=null,FR=[],sel=new Set(),selId=null,modo='fichero',vista='inicio';
let seq=[],cur=0,origen='fichero';const omit=new Set(load('arqa-omitidos'));

/* rectángulo: mitad superior el tema principal, el resto repartido entre los temas asociados */
function fondo(f){const ts=f.ts||[];if(!ts.length)return PALETA[f.t];
  const st=[`${PALETA[f.t]} 0 50%`],h=50/ts.length;ts.forEach((t,i)=>st.push(`${PALETA[t]} ${50+h*i}% ${50+h*(i+1)}%`));
  return `linear-gradient(to bottom,${st.join(',')})`}
const persona=f=>DB.personas[f.p]||{nombre:f.p,cargo:''};

/* ===== Vimeo: dirección, miniatura y reproductor ===== */
function vimeo(f){const m=/vimeo\.com\/(\d+)(?:\/([0-9a-f]+))?/i.exec(f.v||'');return m?{id:m[1],h:m[2]||''}:null}
function embed(f,auto){const v=vimeo(f);if(!v)return '';
  return `https://player.vimeo.com/video/${v.id}?${v.h?'h='+v.h+'&':''}autoplay=${auto?1:0}&title=0&byline=0&portrait=0&dnt=1`}
const MINI={};
function miniatura(f){if(PREVIEW||!f.v)return Promise.resolve(null);
  return MINI[f.id]??=fetch('https://vimeo.com/api/oembed.json?width=640&url='+encodeURIComponent(f.v)).then(r=>r.ok?r.json():null).then(j=>j&&j.thumbnail_url||null).catch(()=>null)}
function placa(f,play){const p=persona(f);
  return `<div class="placa"><span class="mk">ARQ.A</span><span class="th"><i style="background:${PALETA[f.t]}"></i>${esc(DB.temas[f.t].nombre)}</span><b>${esc(f.ti)}</b><span class="who">${esc(p.nombre)} <span>· ${esc(p.cargo)}</span></span>${play?'<span class="play"><span>▶</span></span>':''}</div>`}
function poster(el,f,play){el.innerHTML=placa(f,play)+(PREVIEW&&play?`<div class="aviso">${AVISO}</div>`:'');
  miniatura(f).then(u=>{if(!u||el.dataset.f!=f.id||el.querySelector('iframe'))return;
    el.innerHTML=`<img class="thumb" alt="" src="${esc(u)}">`+(play?'<div class="placa" style="background:transparent"><span class="play"><span>▶</span></span></div>':'')})}
let SDK=null;
function sdk(){return SDK??=new Promise((ok,no)=>{if(PREVIEW)return no();const s=document.createElement('script');
  s.src='https://cdn.jsdelivr.net/npm/@vimeo/player@2/dist/player.min.js';s.onload=()=>ok(window.Vimeo);s.onerror=no;document.head.appendChild(s)})}

/* ===== carga ===== */
fetch('datos.json?v=20261212d').then(r=>r.json()).then(d=>{DB=d;preparar();route()}).catch(()=>{route();const g=$('#grid');if(g)g.textContent='No se pudieron cargar los datos.'});
addEventListener('hashchange',route);

function preparar(){
  FR=DB.fragmentos.slice().sort((a,b)=>a.id<b.id?-1:1);
  DB.byId={};FR.forEach(f=>DB.byId[f.id]=f);
  DB.rel={};DB.relaciones.forEach(([t,a,b,m])=>{(DB.rel[a]??=[]).push([t,b,m]);(DB.rel[b]??=[]).push([t,a,m])});
  seq=load('arqa-secuencia').filter(id=>DB.byId[id]);
  creditos();filtros();ficheroGrid();rostros();cuentaSeq();
}

/* ===== portada: el punto del logo pasa por los colores ===== */
{const cs=Object.values(PALETA);let i=11;const paso=()=>{document.documentElement.style.setProperty('--dot',cs[i=(i+1)%cs.length])};
  paso();if(!QUIETO)setInterval(paso,2400)}

/* ===== navegación por direcciones (#menu, #acerca, #fichero, #F012, #neuronal...) ===== */
function route(){const h=decodeURIComponent(location.hash.slice(1));
  let v='inicio';
  if(h=='menu')v='menu';else if(h=='acerca')v='acerca';else if(h=='creditos')v='creditos';
  else if(h=='secuencia'||h.startsWith('s-'))v='secuencia';
  else if(h=='fichero'||/^F\d{3}$/.test(h)){v='explorar';modo='fichero'}
  else if(h=='neuronal'){v='explorar';modo='neuronal'}
  if((v=='explorar'||v=='secuencia')&&!DB)v='inicio';
  if(v=='secuencia'){if(vista=='explorar')origen=modo;
    if(h.startsWith('s-')){const ids=h.slice(2).split('-').filter(id=>DB.byId[id]);if(ids.length){seq=ids;omit.clear();save('arqa-secuencia',seq);save('arqa-omitidos',[]);seqChanged()}setHash('#secuencia')}}
  vista=v;$$('.view').forEach(s=>s.classList.toggle('on',s.id=='v-'+v));
  cerrarPrev();
  if(v=='secuencia')paginaSeq();
  if(v!='explorar'){if(G)G.pauseAnimation();return}
  ponerModo();cuentaSeq();
  if(modo=='fichero'){if(/^F\d{3}$/.test(h)&&DB.byId[h])abrir(h,true);else if(selId)cerrarDet(true)}
  else neuronal()
}
function ponerModo(){$$('.seg button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.modo==modo));
  $('#fichero').style.display=modo=='fichero'?'flex':'none';$('#neuronal').style.display=modo=='neuronal'?'block':'none';
  if(modo=='fichero'){if(G)G.pauseAnimation();layout()}}
$$('.seg button').forEach(b=>b.onclick=()=>{location.hash=b.dataset.modo=='fichero'?(selId?selId:'fichero'):'neuronal'});

/* ===== créditos ===== */
function creditos(){$('#voces').innerHTML=Object.values(DB.personas).map(p=>`<li class="voz"><b>${esc(p.nombre)}</b><small>${esc(p.cargo)}</small>${p.resena?`<p>${esc(p.resena)}</p>`:''}${(p.links||[]).filter(l=>/^https:\/\//.test(l.u)).map(l=>`<a href="${esc(l.u)}" target="_blank" rel="noopener">${esc(l.t)} ↗</a>`).join('')}</li>`).join('')}



function rostros(){if(QUIETO)return;const wrap=$('#logoWrap'),caps=$$('#logoWrap .rost');if(!wrap||!caps.length)return;
  /* Orden aleatorio por visita. Para cada voz se busca, en este orden:
     rostros/<id>.mp4 (clip con movimiento), rostros/<id>.jpg, y la miniatura de Vimeo de su primer fragmento. */
  /* FOTOS: voces con captura propia en rostros/<id>.jpg; si la lista queda vacía rotan todas las voces */
  const FOTOS=['ana_sugranyes','cazu_zegers','lake_sagaris','nicolas_mendez','olga_segovia','paula_velasco','pia_montealegre','pola_mora','soledad_larrain','soledad_zarate','veronica_arcos'];
  const ids=(FOTOS.length?FOTOS:Object.keys(DB.personas)).map(k=>[Math.random(),k]).sort((a,b)=>a[0]-b[0]).map(x=>x[1]);let i=0,lado=0;
  const base=wrap.querySelector('.logo:not(.rost)');
  const cv=document.createElement('canvas');cv.className='rostv';cv.setAttribute('aria-hidden','true');wrap.appendChild(cv);const cx=cv.getContext('2d');
  let vid=null,raf=0,mask=null;
  /* máscara: las letras del logo dibujadas en blanco, en la misma posición que en la página */
  const hacerMascara=()=>{const r=wrap.getBoundingClientRect();if(!r.width)return;const dpr=Math.min(2,devicePixelRatio||1);
    cv.width=Math.max(1,Math.round(r.width*dpr));cv.height=Math.max(1,Math.round(r.height*dpr));
    const m=document.createElement('canvas');m.width=cv.width;m.height=cv.height;const g=m.getContext('2d');g.scale(dpr,dpr);g.fillStyle='#fff';g.textBaseline='alphabetic';
    base.querySelectorAll('b,span').forEach(el=>{const t=el.firstChild;if(!t||t.nodeType!=3)return;const cs=getComputedStyle(el);
      g.font=`${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`;const rg=document.createRange();
      /* línea base real, medida en la página con una sonda de alto cero */
      const sd=document.createElement('em');sd.style.cssText='display:inline-block;width:0;height:0;vertical-align:baseline';el.appendChild(sd);const yb=sd.getBoundingClientRect().bottom-r.top;sd.remove();
      for(let k=0;k<t.length;k++){rg.setStart(t,k);rg.setEnd(t,k+1);const q=rg.getBoundingClientRect(),ch=t.data[k];
        g.fillText(ch,q.left-r.left,yb)}});
    mask=m};
  addEventListener('resize',()=>{if(mask)hacerMascara()});
  const cuadro=()=>{if(!vid||!mask){raf=0;return}const W=cv.width,H=cv.height;
    cx.globalCompositeOperation='source-over';cx.clearRect(0,0,W,H);cx.drawImage(mask,0,0);cx.globalCompositeOperation='source-in';
    const vw=vid.videoWidth,vh=vid.videoHeight;if(vw&&vh){const k=Math.max(W/vw,H/vh),dw=vw*k,dh=vh*k;cx.drawImage(vid,(W-dw)/2,(H-dh)*.28,dw,dh)}
    raf=requestAnimationFrame(cuadro)};
  const clip=id=>new Promise(ok=>{const v=document.createElement('video');v.muted=true;v.defaultMuted=true;v.loop=true;v.playsInline=true;v.preload='auto';
    v.setAttribute('muted','');v.setAttribute('playsinline','');v.className='rostclip';let hecho=false;
    const fin=x=>{if(hecho)return;hecho=true;if(!x)v.remove();ok(x)};
    v.addEventListener('canplay',()=>fin(v),{once:true});v.addEventListener('error',()=>fin(null),{once:true});setTimeout(()=>fin(null),8000);
    wrap.appendChild(v);v.src='rostros/'+id+'.mp4'});
  const soltar=v=>{if(!v)return;v.pause();v.removeAttribute('src');v.load();v.remove()};
  const fuente=id=>new Promise(ok=>{const im=new Image();im.onload=()=>ok(im.src);
    im.onerror=()=>{const f=FR.find(x=>x.p==id);miniatura(f||{}).then(u=>{if(!u)return ok(null);const j=new Image();j.onload=()=>ok(u);j.onerror=()=>ok(null);j.src=u})};
    im.src='rostros/'+id+'.jpg'});
  const verImagen=u=>{lado=lado^1;const c=caps[lado];c.style.backgroundImage=`url("${u.replace(/"/g,'%22')}")`;c.classList.add('ver');caps[lado^1].classList.toggle('ver',false)};
  const paso=()=>{if(vista!='inicio'){if(vid)vid.pause();return setTimeout(paso,2000)}const id=ids[i++%ids.length];
    clip(id).then(v=>{
      if(v){const poner=()=>{const ant=vid;vid=v;v.play().catch(()=>{});hacerMascara();if(!raf)raf=requestAnimationFrame(cuadro);
          cv.classList.add('ver');caps.forEach(c=>c.classList.toggle('ver',false));soltar(ant);setTimeout(paso,4800)};
        if(vid&&cv.classList.contains('ver')){cv.classList.toggle('ver',false);setTimeout(poner,700)}else poner();return}
      fuente(id).then(u=>{if(u){cv.classList.toggle('ver',false);const ant=vid;vid=null;setTimeout(()=>soltar(ant),800);verImagen(u);setTimeout(paso,3800)}
        else if(i<ids.length*2)setTimeout(paso,50)})})};
  (document.fonts&&document.fonts.ready?document.fonts.ready:Promise.resolve()).then(paso)}

/* ===== menú de temas (compartido por fichero y neuronal) ===== */
function filtros(){
  $('#listaTemas').innerHTML=Object.entries(DB.regiones).map(([r,nom])=>{const ts=Object.keys(DB.temas).filter(t=>DB.temas[t].region==r);
    return `<button class="reg" data-r="${r}" data-tip="Encender o apagar todos los temas de ${esc(nom)}">${esc(nom)}<small>todo</small></button>`+
      ts.map(t=>`<button class="tema" data-t="${t}" aria-pressed="false" style="--c:${PALETA[t]}${temaVars(t)}">${esc(DB.temas[t].nombre)}</button>`).join('')}).join('');
  $('#listaTemas').onclick=e=>{const r=e.target.closest('[data-r]'),t=e.target.closest('[data-t]');
    if(r){const ts=Object.keys(DB.temas).filter(x=>DB.temas[x].region==r.dataset.r),all=ts.every(x=>sel.has(x));ts.forEach(x=>all?sel.delete(x):sel.add(x));aplicar()}
    else if(t)tema(t.dataset.t)};
  $('#limpiar').onclick=()=>{sel.clear();selVoz=null;aplicar()};
  $('#abreFiltros').onclick=()=>$('#filtros').classList.add('abre');
  $('#mostrar').onclick=()=>$('#filtros').classList.remove('abre');
}
function tema(t){sel.has(t)?sel.delete(t):sel.add(t);aplicar()}
function aplicar(){
  $$('#listaTemas .tema').forEach(b=>b.setAttribute('aria-pressed',sel.has(b.dataset.t)));
  $('#listaTemas').classList.toggle('algun',sel.size>0);
  const p=$('#abreFiltros');sel.size?p.setAttribute('data-n',sel.size):p.removeAttribute('data-n');
  if(selId&&!pasa(DB.byId[selId]))cerrarDet();else{marcar();if(selId)detalle()}
  if(G)refreshG();else if(modo=='neuronal')panelN();
  if(modo=='neuronal')checkGame();
}
const pasa=f=>!sel.size||temasDe(f).some(t=>sel.has(t));
const lista=()=>FR.filter(pasa);

/* ===== FICHERO ===== */
const COLS=14;
let RECTS=[];
function ficheroGrid(){const g=$('#grid');
  g.innerHTML=FR.map(f=>`<button class="r" tabindex="-1" data-id="${f.id}" style="background:${fondo(f)}" aria-label="${esc(f.id)} · ${esc(f.ti)} · ${esc(persona(f).nombre)}"></button>`).join('');
  RECTS=[...g.children];g.style.touchAction='none';rovingGrid();
  g.addEventListener('keydown',navGrid);
  /* la miniatura sale solo con el mouse; no sobre el fragmento ya abierto (ese se ve abajo) */
  g.addEventListener('pointerover',e=>{if(e.pointerType=='touch')return;const r=e.target.closest('.r');if(r&&!r.classList.contains('sel'))verPrev(r);else cerrarPrev()});
  g.addEventListener('pointerleave',()=>cerrarPrev());
  /* con las flechas no se muestra miniatura: el borde blanco indica dónde estás y la ficha de abajo lo muestra */
  g.addEventListener('click',e=>{const r=e.target.closest('.r');if(r&&!toque.usado&&!r.classList.contains('off')){abrir(r.dataset.id);if(e.detail===0)requestAnimationFrame(()=>$('#cvid')?.focus())}});
  /* teléfono: deslizar el dedo muestra las miniaturas; un toque abre el fragmento */
  let toque={id:null,x:0,y:0,mov:false,usado:false};
  g.addEventListener('pointerdown',e=>{if(e.pointerType!='touch')return;const r=e.target.closest('.r');if(!r)return;
    toque={id:r.dataset.id,x:e.clientX,y:e.clientY,mov:false,usado:false};verPrev(r)});
  g.addEventListener('pointermove',e=>{if(e.pointerType!='touch'||!toque.id)return;
    if(Math.hypot(e.clientX-toque.x,e.clientY-toque.y)>8)toque.mov=true;
    const r=document.elementFromPoint(e.clientX,e.clientY)?.closest?.('.r');if(r&&r.dataset.id!=toque.cur){toque.cur=r.dataset.id;verPrev(r)}});
  const fin=e=>{if(e.pointerType!='touch'||!toque.id)return;cerrarPrev();
    const r=document.elementFromPoint(e.clientX,e.clientY)?.closest?.('.r');
    toque.usado=true;setTimeout(()=>toque.usado=false,400);
    if(e.type=='pointerup'&&r&&!r.classList.contains('off')&&(!toque.mov||r.dataset.id==toque.cur))abrir(r.dataset.id);toque.id=null};
  g.addEventListener('pointerup',fin);g.addEventListener('pointercancel',fin);
  addEventListener('resize',()=>{layout();if(selId)detalle()});
  TEL.addEventListener?.('change',()=>{if(selId)detalle()});
  marcar();
}
function layout(){const z=$('#fichero');if(!z||z.style.display=='none'||!RECTS.length)return;
  const tel=TEL.matches,ab=z.classList.contains('abierto'),rows=Math.ceil(RECTS.length/COLS);
  const W=z.clientWidth-(tel?20:48);
  const H=z.clientHeight*(ab?(tel?.30:.44):1)-(ab?(tel?24:76):(tel?110:130));
  let w=Math.min(W/(COLS+(COLS-1)*.18),H/(rows*1.3+(rows-1)*.18));
  w=Math.max(9,Math.min(tel?40:58,Math.floor(w)));
  const g=$('#grid');g.style.setProperty('--cols',COLS);g.style.setProperty('--w',w+'px');g.style.setProperty('--g',Math.max(2,Math.round(w*.18))+'px')}
function relacionados(s){const ts=temasDe(s),rel=new Set((DB.rel[s.id]||[]).map(x=>x[1]));
  return f=>({voz:f.p==s.p&&f.id!=s.id,rel:rel.has(f.id),tema:temasDe(f).some(t=>ts.includes(t))})}
function marcar(){if(!RECTS.length)return;const s=selId&&DB.byId[selId],R=s&&relacionados(s);let n=0;
  RECTS.forEach((el,i)=>{const f=FR[i];let off,voz=false,rel=false;
    off=!pasa(f);let lejos=false;
    if(s&&!off){const q=R(f);voz=q.voz;rel=q.rel;lejos=!(f.id==s.id||q.voz||q.rel||q.tema)}
    if(!off&&!lejos&&f.id!=selId)n++;
    el.classList.toggle('off',off);el.classList.toggle('lejos',lejos);el.classList.toggle('voz',!!voz);el.classList.toggle('rel',!!rel&&!voz);el.classList.toggle('sel',f.id==selId)});
  $('#nSel').textContent=n;$('#nSel').nextElementSibling.textContent=s?'relacionados con este fragmento':'fragmentos seleccionados';
  const sel=selId&&RECTS.find(r=>r.dataset.id==selId);if(sel&&!sel.classList.contains('off')){RECTS.forEach(r=>r.tabIndex=-1);sel.tabIndex=0}else rovingGrid()}

/* miniatura con efecto Aladino: sale del rectángulo y se despliega */
let prevId=null;
function verPrev(r){const f=DB.byId[r.dataset.id];if(!f||r.classList.contains('off'))return cerrarPrev();const p=$('#prev');
  if(prevId==f.id&&p.classList.contains('on'))return;prevId=f.id;
  const b=r.getBoundingClientRect(),W=Math.min(300,innerWidth*.72),Hh=W*9/16;
  let x=b.left+b.width/2-W/2,y=b.top-Hh-14;if(y<70)y=b.bottom+14;
  x=Math.max(8,Math.min(innerWidth-W-8,x));y=Math.max(8,Math.min(innerHeight-Hh-8,y));
  p.style.width=W+'px';p.style.left=x+'px';p.style.top=y+'px';
  p.style.setProperty('--dx',(b.left+b.width/2-(x+W/2))+'px');p.style.setProperty('--dy',(b.top+b.height/2-(y+Hh/2))+'px');
  p.dataset.f=f.id;poster(p,f,false);
  p.classList.remove('on');void p.offsetWidth;p.classList.add('on')}
function cerrarPrev(){prevId=null;const p=$('#prev');if(p)p.classList.remove('on')}
addEventListener('scroll',cerrarPrev,true);

/* abrir un fragmento: el detalle ocupa la mitad de abajo, a todo el ancho */
function abrir(id,desdeRuta){if(!DB.byId[id])return;if(!pasa(DB.byId[id])){if(!desdeRuta)return;sel.clear();aplicar()}cerrarPrev();selId=id;
  vistos.add(id);save('arqa-vistos',[...vistos]);
  $('#fichero').classList.add('abierto');marcar();detalle();layout();setTimeout(layout,480);
  if(!desdeRuta)setHash('#'+id)}
function cerrarDet(desdeRuta){selId=null;$('#fichero').classList.remove('abierto');$('#fdet').innerHTML='';marcar();layout();setTimeout(layout,480);
  if(!desdeRuta&&vista=='explorar')setHash('#fichero')}
function itemF(f,extra,ahora){return `<button class="it${ahora?' ahora':''}" data-f="${f.id}"><i class="mr" style="background:${fondo(f)}"></i><span><b>${esc(f.ti)}</b><small>${extra}</small></span></button>`}
function detalle(){const f=DB.byId[selId];if(!f)return;const p=persona(f),L=lista(),i=L.findIndex(x=>x.id==f.id),tel=TEL.matches;
  const rel=(DB.rel[f.id]||[]).filter(([k,o])=>pasa(DB.byId[o])),mismo=FR.filter(g=>g.t==f.t&&g.id!=f.id&&g.p!=f.p&&pasa(g)),voz=FR.filter(g=>g.p==f.p&&pasa(g));
  const temasH=`<h4>Temas</h4>${temasDe(f).map(t=>`<button class="chip" data-t="${t}" aria-pressed="${sel.has(t)}" style="--c:${PALETA[t]}"><i></i>${esc(DB.temas[t].nombre)}${t==f.t?'':' <small class="tc">· asociado</small>'}</button>`).join('')}`+
    (rel.length?`<h4 style="margin-top:18px">Dialoga o contrasta</h4>${rel.map(([k,o,m])=>{const g=DB.byId[o];return itemF(g,`${k=='d'?'dialoga':'contrasta'} · ${esc(persona(g).nombre)} — ${esc(m)}`)}).join('')}`:'')+
    (mismo.length?`<h4 style="margin-top:18px">Mismo tema, otras voces</h4>${mismo.map(g=>itemF(g,esc(persona(g).nombre))).join('')}`:'');
  const vozH=`<h4>Misma voz · ${esc(p.nombre)}</h4>${voz.map(g=>itemF(g,`${esc(DB.temas[g.t].nombre)} · ${mmss(g.d)}`,g.id==f.id)).join('')}`;
  const enSeq=seq.includes(f.id);
  const centro=`<div class="centro">
    <div class="nav"><button class="circ" data-nav="-1" aria-label="Anterior" ${i<=0?'disabled':''}>‹</button><span>${i+1} / ${L.length}</span><button class="circ" data-nav="1" aria-label="Siguiente" ${i>=L.length-1?'disabled':''}>›</button><button class="cerrar" data-cerrar>× CERRAR</button></div>
    <div class="vid" id="cvid" data-f="${f.id}" data-play="${f.id}" role="button" tabindex="0" aria-label="Ver el video: ${esc(f.ti)}, ${esc(p.nombre)}"></div>
    <div class="botones"><button class="bt" data-full="${f.id}" data-tip="Ver en pantalla completa (Esc para salir)">[ FULL ]</button><button class="bt" data-seq="${f.id}" data-tip="${enSeq?'Quitar de tu secuencia':'Sumar este fragmento a tu secuencia para verlo en cadena con otros'}">[ ${enSeq?'✓ EN TU SECUENCIA':'+ SECUENCIA'} ]</button>${seq.length?`<button class="bt" data-cadena data-tip="Ir a tu secuencia: elige qué ver y reprodúcelo">[ TU SECUENCIA · ${seq.length} ]</button>`:''}</div>
    <div class="ficha-mini"><b>${esc(f.ti)}</b><span>${esc(p.nombre)} · ${mmss(f.d)}</span></div>
    ${f.x?`<details class="pl" style="width:100%"><summary>Lo que dice</summary><p class="quote">${esc(f.x)}</p>${f.a?`<p class="warn">${esc(f.a)}</p>`:''}</details>`:''}
    ${citaHTML(f,'width:100%')}
  </div>`;
  $('#fdet').innerHTML=tel
    ?`<div class="det">${centro}<div class="col"><details class="pl"><summary>Temas y relaciones</summary>${temasH}</details><details class="pl"><summary>Misma voz · ${voz.length}</summary>${vozH}</details></div></div>`
    :`<div class="det"><div class="col">${temasH}</div>${centro}<div class="col">${vozH}</div></div>`;
  poster($('#cvid'),f,true);
  $('#fdet').scrollTop=0;
  const a=$('#fdet .it.ahora');if(a&&!tel)a.scrollIntoView({block:'nearest'});
}
$('#fdet').addEventListener('click',e=>{const t=e.target.closest('[data-nav],[data-cerrar],[data-play],[data-full],[data-seq],[data-cadena],[data-copiar],[data-f],[data-t]');if(!t)return;
  if(t.dataset.copiar)return copiarCita(t);
  if(t.dataset.nav){const L=lista(),i=L.findIndex(x=>x.id==selId),j=i+ +t.dataset.nav;if(L[j])abrir(L[j].id);return}
  if('cerrar' in t.dataset)return cerrarDet();
  if(t.dataset.play){const f=DB.byId[t.dataset.play];if(PREVIEW||!f.v)return abrirVisor(f.id);if(!t.querySelector('iframe'))t.innerHTML=`<iframe src="${esc(embed(f,true))}" allow="autoplay; fullscreen; picture-in-picture" allowfullscreen title="${esc(f.ti)}"></iframe>`;revelar(t.querySelector('iframe'));return}
  if(t.dataset.full){abrirVisor(t.dataset.full);pantallaCompleta();return}
  if(t.dataset.seq){toggleSeq(t.dataset.seq);detalle();return}
  if('cadena' in t.dataset){location.hash='#secuencia';return}
  if(t.dataset.f)return abrir(t.dataset.f);
  if(t.dataset.t){tema(t.dataset.t);detalle()}});
$('#fdet').addEventListener('keydown',e=>{if((e.key=='Enter'||e.key==' ')&&e.target.dataset.play){e.preventDefault();e.target.click()}});
addEventListener('keydown',e=>{if(e.target.closest('input,textarea'))return;
  if(e.key=='Escape'){if($('#visor').classList.contains('on'))return cerrarVisor();if($('#filtros').classList.contains('abre'))return $('#filtros').classList.remove('abre');if(vista=='explorar'&&modo=='fichero'&&selId)return cerrarDet()}
  if(vista=='explorar'&&modo=='fichero'&&selId&&!$('#visor').classList.contains('on')&&(e.key=='ArrowLeft'||e.key=='ArrowRight')){
    const L=lista(),i=L.findIndex(x=>x.id==selId),j=i+(e.key=='ArrowLeft'?-1:1);if(L[j]){e.preventDefault();abrir(L[j].id)}}
  /* arriba y abajo: igual que izquierda y derecha, mueven el fragmento abierto por la malla */
  const ae=document.activeElement;
  if(vista=='explorar'&&modo=='fichero'&&selId&&!$('#visor').classList.contains('on')&&(e.key=='ArrowUp'||e.key=='ArrowDown')&&(ae===document.body||ae.closest('.centro,.nav'))){
    const i=RECTS.findIndex(r=>r.dataset.id==selId),j=i<0?null:vecinoVertical(i,e.key=='ArrowUp'?-1:1);if(j!==null){e.preventDefault();abrir(RECTS[j].dataset.id)}}});

/* ===== visor (fondo negro, sin bordes; encadena la secuencia y se cierra al terminar) ===== */
const V={cadena:null,i:0,timer:null,player:null,id:null,fin:null,next:null,saliendo:false};
function abrirVisor(id,cadena,fin){const v=$('#visor');V.fin=fin||null;V.cadena=cadena&&cadena.length>1?cadena:null;V.i=V.cadena?Math.max(0,V.cadena.indexOf(id)):0;
  velo();v.classList.add('on');requestAnimationFrame(()=>v.classList.add('vis'));enVisor(id);$('#vcerrar').focus()}
function enVisor(id){const f=DB.byId[id];if(!f)return;V.id=id;pararVisor();const p=persona(f),box=$('#vvid');
  $('#vpos').textContent=(V.cadena?`${V.i+1} / ${V.cadena.length} · `:'')+f.ti+' · '+p.nombre;$('#vprog').style.width='0';
  $('#vbot').innerHTML=`<button class="bt" data-vfull>[ FULL ]</button>`+(V.cadena?`<button class="bt" data-vmov="-1" ${V.i==0?'disabled':''}>[ ANTERIOR ]</button><button class="bt" data-vmov="1" ${V.i>=V.cadena.length-1?'disabled':''}>[ SIGUIENTE ]</button>`:'');
  if(V.cadena&&V.cadena===seq){cur=V.i;if(modo=='neuronal')panelN()}
  if(PREVIEW||!f.v){limpiarPre();box.innerHTML=placa(f,false)+`<div class="aviso">${AVISO} Duración ${mmss(f.d)}.</div>`;entrada();
    const T=Math.max(4,f.d||10);let t=0;V.timer=setInterval(()=>{t+=.25;$('#vprog').style.width=Math.min(100,t/T*100)+'%';if(T-t<=1&&!V.saliendo)salida();if(t>=T)terminado()},250);return}
  /* si el siguiente ya estaba precargado, se usa ese reproductor: no hay espera ni pantallazo */
  let fr=null,pl=null;if(V.next&&V.next.id==id){fr=V.next.fr;pl=V.next.pl;V.next=null}
  [...box.children].forEach(x=>{if(x!==fr)x.remove()});
  if(!fr){fr=crearFrame(f,true);box.appendChild(fr)}
  fr.classList.remove('pre');clearTimeout(tEntrada);tEntrada=setTimeout(entrada,4000);
  sdk().then(Vm=>{if(V.id!=id||!Vm){entrada();return}pl=pl||new Vm.Player(fr);V.player=pl;pl.ready().then(()=>fr.classList.add('listo')).catch(()=>fr.classList.add('listo'));
    try{pl.off('playing');pl.off('timeupdate');pl.off('ended')}catch(e){}
    pl.setVolume(1).catch(()=>{});pl.setCurrentTime(0).catch(()=>{});pl.play().catch(()=>{});
    pl.on('playing',entrada);
    pl.on('timeupdate',d=>{$('#vprog').style.width=(d.percent*100)+'%';
      if(!V.saliendo&&d.duration&&d.duration-d.seconds<FUNDE/1000+.3)salida(pl)});
    pl.on('ended',terminado);
    precargar()}).catch(()=>entrada())}
function crearFrame(f,auto){const fr=document.createElement('iframe');fr.src=embed(f,auto);fr.setAttribute('allow','autoplay; fullscreen; picture-in-picture');fr.allowFullscreen=true;fr.title=f.ti;return fr}
/* precarga el siguiente de la secuencia, en silencio y oculto, para que parta sin pausa */
function precargar(){if(!V.cadena||V.i>=V.cadena.length-1)return;const nf=DB.byId[V.cadena[V.i+1]];if(!nf||!nf.v||PREVIEW)return;
  if(V.next&&V.next.id==nf.id)return;limpiarPre();const fr=crearFrame(nf,false);fr.classList.add('pre');$('#vvid').appendChild(fr);
  const n={id:nf.id,fr,pl:null};V.next=n;
  sdk().then(Vm=>{if(V.next!==n||!Vm)return;n.pl=new Vm.Player(fr);
    n.pl.ready().then(()=>{fr.classList.add('listo');return n.pl.setVolume(0)}).then(()=>n.pl.play()).then(()=>setTimeout(()=>{if(V.next===n)n.pl.pause().then(()=>n.pl.setCurrentTime(0)).catch(()=>{})},1200)).catch(()=>{})}).catch(()=>{})}
function revelar(fr){if(!fr)return;const ok=()=>fr.classList.add('listo');setTimeout(ok,5000);sdk().then(Vm=>new Vm.Player(fr).ready()).then(ok,ok)}
function limpiarPre(){if(V.next){try{V.next.fr.remove()}catch(e){}V.next=null}}
/* fundidos: salida a negro (imagen y sonido) y entrada desde negro cuando el siguiente ya está reproduciendo */
let tEntrada=0;
const FUNDE=900;
function velo(){const fu=$('#fundido');fu.style.transition='none';fu.classList.add('on');void fu.offsetWidth;fu.style.transition=''}
function salida(pl){V.saliendo=true;$('#fundido').classList.add('on');if(!pl||QUIETO)return;let v=1;const paso=1/(FUNDE/60);const t=setInterval(()=>{v=Math.max(0,v-paso);pl.setVolume(v).catch(()=>{});if(v<=0)clearInterval(t)},60)}
function entrada(){clearTimeout(tEntrada);V.saliendo=false;$('#fundido').classList.remove('on')}
function pararVisor(){clearInterval(V.timer);V.timer=null;if(V.player){try{V.player.off('ended');V.player.off('timeupdate');V.player.off('playing')}catch(e){}V.player=null}}
function terminado(){pararVisor();if(V.cadena&&V.i<V.cadena.length-1)return mover(1,true);const fin=V.fin;cerrarVisor();if(fin)fin()}
function mover(d,yaNegro){const j=V.i+d;if(!V.cadena||j<0||j>=V.cadena.length)return;const fu=$('#fundido');
  if(!yaNegro&&V.player)salida(V.player);fu.classList.add('on');
  setTimeout(()=>{V.i=j;enVisor(V.cadena[j])},QUIETO||yaNegro?0:FUNDE)}
function cerrarVisor(){pararVisor();limpiarPre();V.id=null;V.fin=null;V.saliendo=false;$('#fundido').classList.add('on');const v=$('#visor');v.classList.remove('vis');if(document.fullscreenElement)document.exitFullscreen?.().catch(()=>{});
  setTimeout(()=>{if(!v.classList.contains('vis')){v.classList.remove('on');$('#vvid').innerHTML='';velo()}},QUIETO?0:500)}
function pantallaCompleta(){const v=$('#visor');(v.requestFullscreen||v.webkitRequestFullscreen)?.call(v)?.catch?.(()=>{})}
$('#vcerrar').onclick=cerrarVisor;
$('#vbot').onclick=e=>{const b=e.target.closest('button');if(!b)return;if('vfull' in b.dataset)pantallaCompleta();if(b.dataset.vmov)mover(+b.dataset.vmov)};
$('#visor').addEventListener('click',e=>{if(e.target.id=='visor')cerrarVisor()});

/* ===== tu secuencia (compartida por las dos vistas) ===== */
function toggleSeq(id){const i=seq.indexOf(id);if(i<0){seq.push(id);toast(fondoPlano(DB.byId[id]),`Agregado a tu secuencia · ${seq.length}`)}else{seq.splice(i,1);if(cur>=seq.length)cur=Math.max(0,seq.length-1)}seqChanged()}
function seqChanged(){save('arqa-secuencia',seq);if(cur>=seq.length)cur=Math.max(0,seq.length-1);
  [...omit].forEach(id=>{if(!seq.includes(id))omit.delete(id)});save('arqa-omitidos',[...omit]);cuentaSeq();if(vista=='secuencia')paginaSeq();
  if(G){gdata.links=BASE.concat(seqLinks());G.graphData(gdata);etiquetasSeq();refreshG()}else if(modo=='neuronal')panelN()}
const fondoPlano=f=>mix(temasDe(f).filter(t=>sel.has(t)).length?temasDe(f).filter(t=>sel.has(t)):[f.t]);
let tt;function toast(c,msg){const t=$('#toast');t.querySelector('i').style.background=c;t.querySelector('span').textContent=msg;t.classList.add('show');clearTimeout(tt);tt=setTimeout(()=>t.classList.remove('show'),3200)}



/* ===== grilla: un solo punto de tabulación, se recorre con flechas ===== */
function rovingGrid(){const on=RECTS.filter(r=>!r.classList.contains('off'));const cur=RECTS.find(r=>r.tabIndex==0&&!r.classList.contains('off'))||RECTS.find(r=>r.dataset.id==selId)||on[0]||RECTS[0];
  RECTS.forEach(r=>r.tabIndex=r===cur?0:-1)}
function colsGrid(){const t=RECTS[0]?.offsetTop;let n=0;for(const r of RECTS){if(r.offsetTop!==t)break;n++}return Math.max(1,n)}
/* fila siguiente (arriba o abajo) que tenga alguno encendido, al más cercano en columna */
function vecinoVertical(i,vert){const c=colsGrid(),col=i%c,filas=Math.ceil(RECTS.length/c),act=x=>x&&!x.classList.contains('off');
  for(let f=Math.floor(i/c)+vert;f>=0&&f<filas;f+=vert){let mejor=null,dist=1e9;
    for(let k=f*c;k<Math.min(f*c+c,RECTS.length);k++){if(!act(RECTS[k]))continue;const d=Math.abs(k%c-col);if(d<dist){dist=d;mejor=k}}
    if(mejor!==null)return mejor}
  return null}
function navGrid(e){const r=e.target.closest('.r');if(!r)return;const i=RECTS.indexOf(r),c=colsGrid();
  const paso={ArrowRight:1,ArrowLeft:-1}[e.key],vert={ArrowDown:1,ArrowUp:-1}[e.key],act=x=>x&&!x.classList.contains('off');let j=null;
  if(paso){j=i;do{j+=paso}while(RECTS[j]&&!act(RECTS[j]))}
  else if(vert){j=vecinoVertical(i,vert);if(j===null){e.preventDefault();e.stopPropagation();return}}
  else if(e.key=='Home')j=RECTS.findIndex(x=>!x.classList.contains('off'));
  else if(e.key=='End'){j=RECTS.length-1;while(j>0&&RECTS[j].classList.contains('off'))j--}
  else return;
  e.preventDefault();e.stopPropagation();const n=RECTS[j];if(!n)return;
  /* con un fragmento abierto, las flechas lo mueven (no solo el foco): así no queda uno 'enganchado' */
  if(selId&&!$('#visor').classList.contains('on')){abrir(n.dataset.id);cerrarPrev()}
  RECTS.forEach(x=>x.tabIndex=-1);n.tabIndex=0;n.focus({preventScroll:!!selId})}

/* ===== tooltips: qué hace cada botón, al pasar el mouse o al llegar con el teclado ===== */
const TIP=document.createElement('div');TIP.id='tipb';TIP.setAttribute('role','tooltip');TIP.hidden=true;document.body.appendChild(TIP);
let tipEl=null,tipT=0;
function verTip(el){const t=el.dataset.tip;if(!t)return;tipEl=el;TIP.textContent=t;TIP.hidden=false;TIP.style.left='0';TIP.style.top='0';
  const r=el.getBoundingClientRect(),w=TIP.offsetWidth,h=TIP.offsetHeight;let x=r.left+r.width/2-w/2,y=r.top-h-8;
  if(y<6)y=r.bottom+8;x=Math.max(6,Math.min(innerWidth-w-6,x));TIP.style.left=x+'px';TIP.style.top=y+'px';
  TIP.id='tipb';el.setAttribute('aria-describedby','tipb')}
function ocultarTip(){clearTimeout(tipT);TIP.hidden=true;if(tipEl)tipEl.removeAttribute('aria-describedby');tipEl=null}
document.addEventListener('pointerover',e=>{if(e.pointerType=='touch')return;const el=e.target.closest('[data-tip]');if(el===tipEl)return;ocultarTip();if(el)tipT=setTimeout(()=>verTip(el),350)});
document.addEventListener('pointerout',e=>{const el=e.target.closest('[data-tip]');if(el&&!el.contains(e.relatedTarget))ocultarTip()});
document.addEventListener('focusin',e=>{const el=e.target.closest('[data-tip]');ocultarTip();if(el&&el.matches(':focus-visible'))verTip(el)});
document.addEventListener('focusout',ocultarTip);
addEventListener('keydown',e=>{if(e.key=='Escape'&&!TIP.hidden)ocultarTip()},true);
addEventListener('scroll',ocultarTip,true);

/* ===== cita APA 7 de cada fragmento (año y sitio: cambiar aquí) ===== */
const CITA={anio:2027,obra:'ARQ.A: Arquitectas y archivo',editorial:'Dereojo Comunicaciones',url:'https://arqa.dereojo.cl/#'};
function autorAPA(p){const t=String(p.nombre||'').trim().split(/\s+/);if(t.length<2)return t[0]||'';return `${t.slice(1).join(' ')}, ${t[0][0]}.`}
function cita(f){const p=persona(f);
  return {html:`${esc(autorAPA(p))} (${CITA.anio}). <i>${esc(f.ti)}</i> [Fragmento de entrevista en video]. En <i>${esc(CITA.obra)}</i>. ${esc(CITA.editorial)}. ${esc(CITA.url+f.id)}`,
    txt:`${autorAPA(p)} (${CITA.anio}). ${f.ti} [Fragmento de entrevista en video]. En ${CITA.obra}. ${CITA.editorial}. ${CITA.url+f.id}`}}
function citaHTML(f,st){return `<details class="pl"${st?` style="${st}"`:''}><summary>Cómo citar · APA</summary><p class="cita">${cita(f).html}</p><button class="copiar" data-copiar="${f.id}">[ COPIAR CITA ]</button></details>`}
function copiarCita(b){const c=cita(DB.byId[b.dataset.copiar]);let pr;
  try{pr=window.ClipboardItem?navigator.clipboard.write([new ClipboardItem({'text/html':new Blob([c.html],{type:'text/html'}),'text/plain':new Blob([c.txt],{type:'text/plain'})})]):navigator.clipboard.writeText(c.txt)}catch(e){pr=Promise.reject()}
  pr.then(()=>{b.textContent='[ ✓ CITA COPIADA ]'}).catch(()=>{const sel=getSelection(),r=document.createRange();r.selectNodeContents(b.previousElementSibling);sel.removeAllRanges();sel.addRange(r);b.textContent='[ SELECCIONADA: COPIA CON CTRL+C ]'})
  .finally(()=>setTimeout(()=>{b.textContent='[ COPIAR CITA ]'},2600))}

/* ===== página Tu secuencia: elegir qué ver, reproducir y volver ===== */
function cuentaSeq(){const n=$('#nSeq');if(n)n.textContent=seq.length?' · '+seq.length:'';const g=$('#seqGrid');if(g){g.classList.toggle('si',seq.length>0);g.querySelector('span').textContent=seq.length}}
function confirmarLimpiar(b){if(b.dataset.ok)return true;b.dataset.ok='1';const t=b.textContent;b.textContent='¿Seguro? Toca de nuevo';
  setTimeout(()=>{if(b.isConnected){delete b.dataset.ok;b.textContent=t}},4000);return false}
function limpiarSeq(){seq=[];cur=0;omit.clear();seqChanged();if(G&&modo=='neuronal')panelN()}
const elegidos=()=>seq.filter(id=>!omit.has(id));
function volverOrigen(){location.hash=origen=='neuronal'?'#neuronal':'#fichero'}
function paginaSeq(){const box=$('#msq');if(!box||!DB)return;
  if(!seq.length){box.innerHTML=`<h1>Tu secuencia</h1><div class="vacia"><p>Todavía no has elegido fragmentos. En el archivo o en la sinapsis, toca <b>+ SECUENCIA</b> en cualquier fragmento y vuelve aquí para verlos en cadena.</p>
    <div class="acc"><a href="#fichero">Explorar archivo</a><a href="#neuronal">Explorar sinapsis</a></div></div>`;return}
  const el=elegidos(),tot=el.reduce((a,id)=>a+(DB.byId[id].d||0),0);
  box.innerHTML=`<h1>Tu secuencia</h1>
  <p class="res">${el.length} de ${seq.length} marcado${seq.length>1?'s':''} para ver · ${mmss(tot)}</p>
  <div class="acc"><button class="main" data-sq="play" ${el.length?'':'disabled'}>▶ Ver ${el.length==seq.length?'todos':'los marcados'}</button>
    <button data-sq="todos">${omit.size?'Marcar todos':'Desmarcar todos'}</button><button data-sq="share">Compartir</button><button class="peligro" data-sq="clear">Limpiar secuencia</button></div>
  <p class="tc" id="seqMsg"></p>
  <ol>${seq.map((id,i)=>{const g=DB.byId[id],no=omit.has(id);return `<li class="${no?'no':''}"><label><input type="checkbox" data-chk="${id}" ${no?'':'checked'}><span class="n">${i+1}</span><i class="mr" style="background:${fondo(g)}"></i><span class="t"><b>${esc(g.ti)}</b><small>${esc(persona(g).nombre)} · ${mmss(g.d)}</small></span></label>
    <span class="ord"><button class="mini" data-sup="${i}" aria-label="Subir" data-tip="Subir" ${i?'':'disabled'}>↑</button><button class="mini" data-sdown="${i}" aria-label="Bajar" data-tip="Bajar" ${i<seq.length-1?'':'disabled'}>↓</button><button class="mini" data-sdel="${i}" aria-label="Quitar de la secuencia" data-tip="Quitar de la secuencia">×</button></span></li>`}).join('')}</ol>`}
$('#msq').addEventListener('change',e=>{const id=e.target.dataset.chk;if(!id)return;e.target.checked?omit.delete(id):omit.add(id);save('arqa-omitidos',[...omit]);paginaSeq()});
$('#msq').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;const d=b.dataset;
  if(d.sq=='play'){const el=elegidos();if(el.length)abrirVisor(el[0],el,volverOrigen);return}
  if(d.sq=='todos'){if(omit.size)omit.clear();else seq.forEach(id=>omit.add(id));save('arqa-omitidos',[...omit]);return paginaSeq()}
  if(d.sq=='clear'){if(confirmarLimpiar(b))limpiarSeq();return}
  if(d.sq=='share'){const m=$('#seqMsg'),url='https://arqa.dereojo.cl/#s-'+seq.join('-');
    (navigator.clipboard?navigator.clipboard.writeText(url):Promise.reject()).then(()=>{m.textContent='Enlace copiado: quien lo abra verá tu misma secuencia.'}).catch(()=>{m.textContent=url});return}
  if(d.sup)return mover2(+d.sup,-1);if(d.sdown)return mover2(+d.sdown,1);
  if(d.sdel){const i=+d.sdel;seq.splice(i,1);if(cur>i)cur--;return seqChanged()}});
$('#seqVolver').onclick=volverOrigen;

/* ===== NEURONAL (universo 3D) ===== */
let G=null,gdata,BASE,IDX,labels=[],seqLabels=[],focusId=null,selVoz=null,vistaN='archivo',cargando=false;
const GHOST='rgba(233,231,225,0.10)';
const vistos=new Set(load('arqa-vistos'));
function neuronal(){panelN();
  if(G){G.resumeAnimation();resize3D();if(seq.length&&vistaN=='secuencia')setTimeout(()=>G.zoomToFit(900,80,n=>seq.includes(n.id)),200);return}
  if(cargando)return;cargando=true;const s=document.createElement('script');
  s.src='https://cdn.jsdelivr.net/npm/3d-force-graph@1.80.2/dist/3d-force-graph.min.js';
  s.onload=build3D;s.onerror=()=>{$('#hint').textContent='No se pudo cargar el universo 3D. Revisa la conexión y vuelve a intentar.'};document.head.appendChild(s)}
function build3D(){const N=[],L=[];
  Object.entries(DB.regiones).forEach(([k,v])=>N.push({id:'R'+k,k:'r',reg:k,name:v}));
  Object.entries(DB.temas).forEach(([c,t])=>{N.push({id:c,k:'t',reg:t.region,name:t.nombre});L.push({source:'R'+t.region,target:c,k:'rt'})});
  Object.entries(DB.personas).forEach(([p,v])=>N.push({id:p,k:'p',name:v.nombre}));
  FR.forEach(f=>{N.push({id:f.id,k:'f',reg:DB.temas[f.t].region,name:f.ti,f});
    L.push({source:f.t,target:f.id,k:'tf'});(f.ts||[]).forEach(t=>L.push({source:t,target:f.id,k:'ts'}));L.push({source:f.p,target:f.id,k:'pf'})});
  DB.relaciones.forEach(([t,a,b])=>L.push({source:a,target:b,k:t=='d'?'dia':'con'}));
  gdata={nodes:N,links:L.concat(seqLinks())};BASE=L.slice();IDX=Object.fromEntries(N.map(n=>[n.id,n]));
  G=window.ForceGraph3D({controlType:'orbit'})($('#graph'))
    .backgroundColor('#121921').showNavInfo(false).graphData(gdata)
    .nodeId('id').nodeLabel(n=>n.k=='f'?`<b>${esc(n.name)}</b><br><small>${esc(persona(n.f).nombre)}</small>`:'')
    .nodeVal(nodeVal).nodeColor(nodeColor).nodeOpacity(0.95).nodeResolution(12)
    .linkVisibility(l=>activo(l)).linkColor(linkColor).linkWidth(l=>l.k=='seq'?1.1:l.k=='dia'||l.k=='con'?1.2:0.3).linkOpacity(0.5)
    .linkDirectionalParticles(l=>l.k=='seq'?4:activo(l)&&(l.k=='dia'||l.k=='con')?2:0).linkDirectionalParticleWidth(1.6)
    .linkDirectionalParticleColor(l=>l.k=='con'?'#ff4d4d':'#ffffff')
    .d3VelocityDecay(0.3)
    .onNodeClick(clickN).onBackgroundClick(()=>{focusId=null;G.nodeColor(G.nodeColor());panelN()})
    .onEngineStop(()=>{if(!G.__fit){G.__fit=1;G.zoomToFit(900,60)}});
  G.d3Force('charge').strength(n=>n.k=='r'?-400:n.k=='t'?-160:n.k=='p'?-60:-14);
  G.d3Force('link').distance(l=>l.k=='rt'?70:l.k=='tf'?40:l.k=='ts'?90:l.k=='pf'?70:60).strength(l=>l.k=='ts'||l.k=='pf'?0.04:l.k=='dia'||l.k=='con'?0.03:0.6);
  const c=G.controls();c.autoRotate=!QUIETO;c.autoRotateSpeed=0.5;
  addEventListener('resize',resize3D);resize3D();
  labels=N.filter(n=>n.k!='f').map(n=>{const el=document.createElement('div');el.className='lbl '+n.k;el.textContent=n.name;if(n.k=='t')el.style.color=PALETA[n.id];$('#labels').appendChild(el);return{n,el}});
  etiquetasSeq();requestAnimationFrame(loop);initGame();panelN();
  if(vista!='explorar'||modo!='neuronal')G.pauseAnimation()}
function resize3D(){if(!G)return;const r=$('#graph').getBoundingClientRect();if(r.width)G.width(r.width).height(r.height)}
const on=()=>sel.size>0||!!selVoz;
const fragActivo=f=>!on()||((!sel.size||temasDe(f).some(t=>sel.has(t)))&&(!selVoz||f.p==selVoz));
const hits=f=>temasDe(f).filter(t=>sel.has(t)).length;
function nodeActivo(n){if(n.k=='f'&&seq.includes(n.id))return true;if(!on())return true;
  if(n.k=='f')return fragActivo(n.f);
  if(n.k=='t')return sel.has(n.id)||(!!selVoz&&FR.some(f=>f.p==selVoz&&fragActivo(f)&&f.t==n.id));
  if(n.k=='r')return [...sel].some(t=>DB.temas[t].region==n.reg);
  if(n.k=='p')return n.id==selVoz||FR.some(f=>f.p==n.id&&fragActivo(f))}
const nid=x=>typeof x=='object'?x.id:x;
function activo(l){if(l.k=='seq')return true;const s=IDX[nid(l.source)],t=IDX[nid(l.target)];if(!on())return l.k=='rt'||l.k=='tf'||l.k=='dia'||l.k=='con';
  if(l.k=='tf'||l.k=='ts')return sel.has(s.id)&&nodeActivo(t);return nodeActivo(s)&&nodeActivo(t)}
function nodeVal(n){if(n.k=='f'&&seq.includes(n.id))return 7;const a=nodeActivo(n);if(n.k=='r')return a?60:30;if(n.k=='t')return a?(sel.has(n.id)?26:14):8;if(n.k=='p')return a?6:2;
  return !a?0.6:on()?(hits(n.f)>1?5:2.4):1.2}
function nodeColor(n){if(n.id==focusId)return '#ffffff';if(!nodeActivo(n))return GHOST;if(n.k=='p'||n.k=='r')return '#e9e7e1';if(n.k=='t')return PALETA[n.id];return fondoPlano(n.f)}
function linkColor(l){const s=IDX[nid(l.source)],t=IDX[nid(l.target)];
  if(l.k=='seq')return '#ffffff';if(l.k=='tf'||l.k=='ts')return PALETA[s.id];if(l.k=='con')return '#ff4d4d';
  if(l.k=='dia')return mix([s.f.t,t.f.t]);return 'rgba(233,231,225,0.45)'}
function refreshG(){G.nodeVal(G.nodeVal()).nodeColor(G.nodeColor()).linkVisibility(G.linkVisibility()).linkColor(G.linkColor()).linkDirectionalParticles(G.linkDirectionalParticles());
  $('#hint').textContent=on()?'':'Enciende dos temas y mira qué color sale donde se cruzan · arrastra para girar';
  if(modo=='neuronal'&&vista=='explorar'&&vistaN!='secuencia'&&!focusId){if(on())setTimeout(()=>G.zoomToFit(900,40,n=>nodeActivo(n)&&n.k!='r'),60);else G.zoomToFit(900,60)}
  panelN()}
function clickN(n){
  if(n.k=='t')return tema(n.id);
  if(n.k=='r'){const ts=Object.keys(DB.temas).filter(t=>DB.temas[t].region==n.reg),all=ts.every(t=>sel.has(t));ts.forEach(t=>all?sel.delete(t):sel.add(t));return aplicar()}
  if(n.k=='p'){selVoz=selVoz==n.id?null:n.id;focusId=null;return aplicar()}
  focusFrag(n.id)}
function focusFrag(id){focusId=id;vistaN='archivo';vistos.add(id);save('arqa-vistos',[...vistos]);
  if(G){const n=IDX[id];if(n&&n.x!=null){const r=1+170/Math.hypot(n.x,n.y,n.z||1);G.cameraPosition({x:n.x*r,y:n.y*r,z:n.z*r},n,1000)}G.nodeColor(G.nodeColor())}
  panelN();if(TEL.matches)$('#panel').classList.add('alto')}
function loop(){if(G&&vista=='explorar'&&modo=='neuronal'){const box=$('#graph').getBoundingClientRect();
    for(const {n,el} of labels){const a=nodeActivo(n),show=n.k=='r'?true:n.k=='t'?(a||!on()):n.k=='p'?(on()&&a):false;
      if(!show||n.x==null){el.style.opacity=0;continue}
      const p=G.graph2ScreenCoords(n.x,n.y,n.z);
      if(p.x<0||p.y<0||p.x>box.width||p.y>box.height){el.style.opacity=0;continue}
      el.style.left=box.left+p.x+'px';el.style.top=box.top+p.y+'px';
      el.style.opacity=(n.k=='t'&&on()&&!sel.has(n.id))?.55:n.k=='r'&&on()&&!a?.35:1}
    for(const {n,el} of seqLabels){if(!n||n.x==null)continue;const p=G.graph2ScreenCoords(n.x,n.y,n.z);el.style.left=box.left+p.x+14+'px';el.style.top=box.top+p.y-12+'px'}}
  else{labels.forEach(x=>x.el.style.opacity=0);seqLabels.forEach(x=>x.el.style.opacity=0)}
  requestAnimationFrame(loop)}
function seqLinks(){const l=[];for(let i=1;i<seq.length;i++)l.push({source:seq[i-1],target:seq[i],k:'seq'});return l}
function etiquetasSeq(){seqLabels.forEach(x=>x.el.remove());seqLabels=seq.map((id,i)=>{const el=document.createElement('div');el.className='lbl s';el.textContent=i+1;$('#labels').appendChild(el);return{n:IDX&&IDX[id],el}})}

/* juego: mezclas descubiertas y fragmentos vistos */
let PAIRS=[],found=new Set(load('arqa-mezclas')),reto=null;
function initGame(){if(PAIRS.length)return;const m=new Map();FR.forEach(f=>{const ts=[...new Set(temasDe(f))].sort();
    for(let i=0;i<ts.length;i++)for(let j=i+1;j<ts.length;j++){const k=ts[i]+'+'+ts[j];m.set(k,(m.get(k)||0)+1)}});
  PAIRS=[...m.entries()].map(([k,n])=>({k,a:k.slice(0,3),b:k.slice(4),n})).sort((x,y)=>x.k<y.k?-1:1);nuevoReto()}
function nuevoReto(){const left=PAIRS.filter(p=>!found.has(p.k));reto=left.length?left[Math.floor(Math.random()*left.length)]:null}
function checkGame(){initGame();for(const p of PAIRS)if(sel.has(p.a)&&sel.has(p.b)&&!found.has(p.k)){found.add(p.k);save('arqa-mezclas',[...found]);
    const hit=reto&&reto.k==p.k;toast(mix([p.a,p.b]),`${hit?'¡Reto cumplido! ':'¡Nueva mezcla! '}${DB.temas[p.a].nombre} + ${DB.temas[p.b].nombre} · ${p.n} fragmento${p.n>1?'s':''}`);
    if(hit)nuevoReto()}}
function gameHTML(){initGame();const pct=Math.round(vistos.size/FR.length*100);
  return `<details class="pl"><summary>Juego: mezcla el archivo</summary><div class="game"><p class="tc">Cada tema es un color. Enciende dos y mira qué color sale donde se cruzan: amarillo con azul da verde. Hay ${PAIRS.length} mezclas escondidas en las entrevistas.</p>
  <div class="k">Paleta descubierta · ${found.size} de ${PAIRS.length}</div>
  <div class="pal">${PAIRS.map(p=>found.has(p.k)?`<button class="sw ok" data-pair="${p.k}" title="${esc(DB.temas[p.a].nombre)} + ${esc(DB.temas[p.b].nombre)}" aria-label="${esc(DB.temas[p.a].nombre)} más ${esc(DB.temas[p.b].nombre)}" style="background:${mix([p.a,p.b])}"></button>`:`<span class="sw" aria-label="Mezcla por descubrir"></span>`).join('')}</div>
  ${reto?`<div class="reto">Reto: ¿qué une <b style="color:${PALETA[reto.a]}">${esc(DB.temas[reto.a].nombre)}</b> con <b style="color:${PALETA[reto.b]}">${esc(DB.temas[reto.b].nombre)}</b>? <button class="mini" data-otro>Otro reto</button></div>`:'<p>Descubriste todas las mezclas.</p>'}
  <div class="k">Fragmentos vistos · ${vistos.size} de ${FR.length}</div><div class="barra"><i style="width:${pct}%"></i></div></div></details>`}

/* panel lateral del universo (en el teléfono, hoja inferior que se agranda) */
const P=$('#panel');
const asa=`<button class="solo-tel asa-b" data-asa aria-label="Agrandar o achicar el panel"><span class="asa"></span></button>`;
const tabsN=()=>`<div class="tabs"><button data-vn="archivo" aria-pressed="${vistaN=='archivo'}">Archivo</button><button data-vn="secuencia" aria-pressed="${vistaN=='secuencia'}">Tu secuencia${seq.length?' · '+seq.length:''}</button></div>`;
const addBtn=id=>`<button class="add" data-add="${id}" aria-pressed="${seq.includes(id)}" aria-label="${seq.includes(id)?'Quitar de':'Agregar a'} tu secuencia" data-tip="${seq.includes(id)?'Quitar de tu secuencia':'Sumar a tu secuencia'}">${seq.includes(id)?'✓':'+'}</button>`;
const itemN=(f,extra)=>`<div class="row">${itemF(f,extra??`${esc(persona(f).nombre)} · ${mmss(f.d)}`)}${addBtn(f.id)}</div>`;
function panelN(){if(!DB)return;let h=asa+tabsN();
  if(vistaN=='secuencia')h+=secuenciaHTML();
  else if(focusId)h+=fichaN(focusId);
  else if(!on())h+=`<h2>Sinapsis</h2><p class="tc">Catorce voces sobre mujeres arquitectas, género y ciudad, cortadas en fragmentos que se enlazan entre sí. Enciende temas en el menú y su telaraña sale al frente.</p>
    <div class="stats"><div><b>${Object.keys(DB.personas).length}</b><span>voces</span></div><div><b>${Object.keys(DB.temas).length}</b><span>temas</span></div><div><b>${FR.length}</b><span>fragmentos</span></div><div><b>${DB.relaciones.length}</b><span>diálogos</span></div></div>
    <details class="pl"><summary>Cómo se lee</summary><p class="tc">Esferas grandes: áreas y temas. Blancas: voces. Puntos: fragmentos de video. Cada tema tiñe sus hilos con su color. Los hilos con luz que viaja unen fragmentos que dialogan; los rojos, fragmentos que se contrastan.</p></details>
    ${gameHTML()}
    <details class="pl"><summary>Voces · ${Object.keys(DB.personas).length}</summary>${Object.entries(DB.personas).map(([p,v])=>`<button class="it" data-p="${p}"><span><b>${esc(v.nombre)}</b><small>${esc(v.cargo)}</small></span></button>`).join('')}</details>`;
  else{const fs=FR.filter(fragActivo),cr=sel.size>1?fs.filter(f=>hits(f)>1):[];
    h+=`<div class="k">${sel.size?`${sel.size} tema${sel.size>1?'s':''} encendido${sel.size>1?'s':''}`:'Voz'}${selVoz?' · '+esc(DB.personas[selVoz].nombre):''}</div>
    <h2>${[...sel].map(t=>esc(DB.temas[t].nombre)).join(' + ')||esc(DB.personas[selVoz].nombre)}</h2>
    <div class="stats"><div><b>${fs.length}</b><span>fragmentos</span></div><div><b>${new Set(fs.map(f=>f.p)).size}</b><span>voces</span></div>${sel.size>1?`<div><b>${cr.length}</b><span>cruces</span></div>`:''}</div>
    ${sel.size>1?`<div class="mixbig"><i style="background:${mix([...sel])}"></i><span>Así se ve su mezcla. Los fragmentos que comparten temas toman este color.</span></div>`:''}
    ${selVoz?`<button class="mini" data-voz0>Quitar la voz</button>`:''}
    ${cr.length?`<details class="pl" open><summary>Cruces · ${cr.length}</summary>${cr.map(f=>itemN(f)).join('')}</details>`:''}
    ${[...sel].map(t=>{const l=fs.filter(f=>f.t==t);return l.length?`<details class="pl"${sel.size==1?' open':''}><summary>${esc(DB.temas[t].nombre)} · ${l.length}</summary>${l.map(f=>itemN(f)).join('')}</details>`:''}).join('')}
    ${!sel.size?fs.map(f=>itemN(f)).join(''):''}${gameHTML()}`}
  P.innerHTML=h;
  if(focusId){const b=P.querySelector('.vpanel');if(b)poster(b,DB.byId[focusId],true)}}
function fichaN(id){const f=DB.byId[id],p=persona(f),rel=DB.rel[id]||[];
  return `<button class="mini" data-volver>← Volver</button>
  <div class="k">${esc(DB.temas[f.t].nombre)}</div><h2>${esc(f.ti)}</h2>
  <div class="tc">${esc(p.nombre)} · ${esc(p.cargo)} · ${mmss(f.d)}</div>
  <div class="vpanel" data-f="${f.id}" data-vplay="${f.id}" role="button" tabindex="0" aria-label="Ver el video"></div>
  <div class="botones" style="justify-content:flex-start"><button class="bt" data-full="${f.id}" data-tip="Ver en pantalla completa (Esc para salir)">[ FULL ]</button><button class="bt" data-add="${f.id}" data-tip="${seq.includes(id)?'Quitar de tu secuencia':'Sumar este fragmento a tu secuencia para verlo en cadena con otros'}">[ ${seq.includes(id)?'✓ EN TU SECUENCIA':'+ SECUENCIA'} ]</button><button class="bt" data-fich="${f.id}" data-tip="Abrir este fragmento en Explorar archivo">[ EN EL FICHERO ]</button></div>
  ${f.x?`<p class="quote">${esc(f.x)}</p>`:''}${f.a?`<p class="warn">${esc(f.a)}</p>`:''}
  ${citaHTML(f)}
  ${rel.length?`<details class="pl" open><summary>Dialoga o contrasta · ${rel.length}</summary>${rel.map(([k,o,m])=>itemN(DB.byId[o],`${k=='d'?'dialoga':'contrasta'} · ${esc(persona(DB.byId[o]).nombre)} — ${esc(m)}`)).join('')}</details>`:''}
  <details class="pl"><summary>Temas · ${temasDe(f).length}</summary>${temasDe(f).map(t=>`<button class="chip" data-t="${t}" style="--c:${PALETA[t]}"><i></i>${esc(DB.temas[t].nombre)}${sel.has(t)?' · encendido':''}</button>`).join('')}</details>
  <details class="pl"><summary>Misma voz · ${FR.filter(g=>g.p==f.p).length}</summary>${FR.filter(g=>g.p==f.p&&g.id!=f.id).map(g=>itemN(g,`${esc(DB.temas[g.t].nombre)} · ${mmss(g.d)}`)).join('')}</details>
  ${f.c&&f.c.length?`<details class="pl"><summary>Conceptos</summary><p class="tc">${esc(f.c.map(c=>c.replace(/_/g,' ')).join(' · '))}</p></details>`:''}`}
function secuenciaHTML(){if(!seq.length)return `<h2>Tu secuencia</h2><p class="tc">Arma tu propio recorrido por el archivo. Toca <b>+</b> junto a cualquier fragmento, o [ + SECUENCIA ] en su ficha, y se irán encadenando en el orden que elijas. En el universo, un hilo blanco numerado los une.</p>`;
  const tot=seq.reduce((a,id)=>a+(DB.byId[id].d||0),0);
  return `<h2>Tu secuencia</h2><div class="tc">${seq.length} fragmento${seq.length>1?'s':''} · ${Math.round(tot/60)} min</div>
  <div class="ctrl"><button class="main" data-act="pagina">Elegir y reproducir</button><button data-act="share">Compartir</button><button data-act="clear">Limpiar secuencia</button></div><p class="tc" id="shareMsg"></p>
  ${seq.map((id,i)=>{const g=DB.byId[id];return `<div class="sq${i==cur?' cur':''}"><span class="n">${i+1}</span>${itemF(g,esc(persona(g).nombre))}<button class="mini" data-up="${i}" aria-label="Subir">↑</button><button class="mini" data-down="${i}" aria-label="Bajar">↓</button><button class="mini" data-del="${i}" aria-label="Quitar">×</button></div>`}).join('')}
  ${sugerencias().length?`<details class="pl" open><summary>Para seguir el hilo</summary>${sugerencias().map(([id,why])=>itemN(DB.byId[id],`${esc(persona(DB.byId[id]).nombre)} · ${why}`)).join('')}</details>`:''}`}
function sugerencias(){const last=seq[seq.length-1];if(!last)return[];const out=[];
  (DB.rel[last]||[]).forEach(([k,o])=>{if(!seq.includes(o))out.push([o,k=='d'?'dialoga con el último':'contrasta con el último'])});
  const f=DB.byId[last];FR.filter(g=>g.t==f.t&&!seq.includes(g.id)).slice(0,3).forEach(g=>out.push([g.id,'mismo tema']));return out.slice(0,5)}
function mover2(i,d){const j=i+d;if(j<0||j>=seq.length)return;[seq[i],seq[j]]=[seq[j],seq[i]];if(cur==i)cur=j;else if(cur==j)cur=i;seqChanged()}
P.addEventListener('click',e=>{const t=e.target.closest('button,[data-vplay]');if(!t)return;const d=t.dataset;
  if('asa' in d)return P.classList.toggle('alto');
  if(d.vn){vistaN=d.vn;focusId=null;if(vistaN=='secuencia'){setHash('#neuronal');if(G&&seq.length)G.zoomToFit(900,80,n=>seq.includes(n.id))}else setHash('#neuronal');if(G)G.nodeColor(G.nodeColor());return panelN()}
  if('otro' in d){nuevoReto();return panelN()}
  if('volver' in d){focusId=null;if(G){G.nodeColor(G.nodeColor());G.zoomToFit(900,40,n=>nodeActivo(n)&&n.k!='r')}return panelN()}
  if('voz0' in d){selVoz=null;return aplicar()}
  if(d.vplay){const f=DB.byId[d.vplay];if(PREVIEW||!f.v)return abrirVisor(f.id);if(!t.querySelector('iframe'))t.innerHTML=`<iframe src="${esc(embed(f,true))}" allow="autoplay; fullscreen; picture-in-picture" allowfullscreen title="${esc(f.ti)}"></iframe>`;revelar(t.querySelector('iframe'));return}
  if(d.full){abrirVisor(d.full);pantallaCompleta();return}
  if(d.copiar)return copiarCita(t);
  if(d.fich){location.hash='#'+d.fich;return}
  if(d.add){toggleSeq(d.add);return}
  if(d.up)return mover2(+d.up,-1);if(d.down)return mover2(+d.down,1);
  if(d.del){const i=+d.del;seq.splice(i,1);if(cur>i)cur--;return seqChanged()}
  if(d.act){if(d.act=='pagina'){location.hash='#secuencia';return}
    if(d.act=='clear'){if(confirmarLimpiar(t))limpiarSeq();return}
    if(d.act=='share'){const m=$('#shareMsg'),url='https://arqa.dereojo.cl/#s-'+seq.join('-');
      (navigator.clipboard?navigator.clipboard.writeText(url):Promise.reject()).then(()=>{m.textContent='Enlace copiado: quien lo abra verá tu misma secuencia.'}).catch(()=>{m.textContent='Copia la dirección de esta página: guarda tu secuencia.'})}
    return}
  if(d.pair){sel=new Set(d.pair.split('+'));selVoz=null;focusId=null;return aplicar()}
  if(d.f)return focusFrag(d.f);
  if(d.t)return tema(d.t);
  if(d.p){selVoz=d.p;focusId=null;return aplicar()}});
P.addEventListener('keydown',e=>{if((e.key=='Enter'||e.key==' ')&&e.target.dataset.vplay){e.preventDefault();e.target.click()}});
}
