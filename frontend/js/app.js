const $ = s => document.querySelector(s);
const $$ = s => [...document.querySelectorAll(s)];
let vehicles=[],floorStates=[];
let currentFloor=0, charts={};
let revealObserver, countObserver, activeViewObserver;
const reducedMotion=window.matchMedia('(prefers-reduced-motion: reduce)').matches;
function animateCounter(el){
 if(el.dataset.countAnimated==='true')return;
 el.dataset.countAnimated='true';
 const target=Number(el.dataset.count||0),decimals=Number(el.dataset.decimals||0),prefix=el.dataset.prefix||'',suffix=el.dataset.suffix||'';
 if(reducedMotion){el.textContent=prefix+target.toFixed(decimals)+suffix;return}
 const duration=1050,start=performance.now();
 const tick=now=>{const t=Math.min((now-start)/duration,1),ease=1-Math.pow(1-t,3),value=target*ease;el.textContent=prefix+value.toFixed(decimals)+suffix;if(t<1)requestAnimationFrame(tick)};
 el.textContent=prefix+(0).toFixed(decimals)+suffix;requestAnimationFrame(tick);
}
function observeReveal(elements){
 const list=(Array.isArray(elements)?elements:[elements]).filter(Boolean);
 if(!revealObserver){list.forEach(el=>el.classList.add('is-visible'));return}
 list.forEach(el=>revealObserver.observe(el));
}
function setupObservers(){
 if('IntersectionObserver' in window){
  revealObserver=new IntersectionObserver(entries=>entries.forEach(entry=>{if(entry.isIntersecting){entry.target.classList.add('is-visible');revealObserver.unobserve(entry.target)}}),{threshold:.12,rootMargin:'0px 0px -35px 0px'});
  countObserver=new IntersectionObserver(entries=>entries.forEach(entry=>{if(entry.isIntersecting){animateCounter(entry.target);countObserver.unobserve(entry.target)}}),{threshold:.45});
  const targets=$$('.kpi-card,.stat-card,.dashboard-grid > .panel,.analytics-grid > .panel,.methodology,.forecast-hero,.parking-toolbar,.parking-map-panel,.spot-detail,#view-vehicles > .panel');
  targets.forEach((el,i)=>{el.classList.add('reveal');el.style.setProperty('--reveal-delay',`${(i%4)*75}ms`);revealObserver.observe(el)});
  $$('.count-up').forEach(el=>countObserver.observe(el));
  activeViewObserver=new IntersectionObserver(entries=>entries.forEach(entry=>{if(entry.isIntersecting&&entry.target.classList.contains('active')){const view=entry.target.id.replace('view-','');$$('.nav-item').forEach(b=>b.classList.toggle('active',b.dataset.view===view))}}),{threshold:.08});
  const active=$('.view.active');if(active)activeViewObserver.observe(active);
 }else{
  $$('.reveal').forEach(el=>el.classList.add('is-visible'));
  $$('.count-up').forEach(animateCounter);
 }
}
function observeActiveView(){if(!activeViewObserver)return;activeViewObserver.disconnect();const active=$('.view.active');if(active)activeViewObserver.observe(active)}
function iconRefresh(){if(window.lucide)lucide.createIcons()}
function showToast(message){$('#toastText').textContent=message;$('#toast').classList.add('show');setTimeout(()=>$('#toast').classList.remove('show'),2600)}
function go(view){$$('.view').forEach(v=>v.classList.toggle('active',v.id===`view-${view}`));$$('.nav-item').forEach(b=>b.classList.toggle('active',b.dataset.view===view));const names={overview:'Resumen',parking:'Estacionamiento',vehicles:'Vehículos',analytics:'Estadísticas',forecast:'Predicción'};$('#crumb').textContent=names[view];$('#sidebar').classList.remove('open');observeActiveView();if(view==='analytics'||view==='forecast')setTimeout(()=>Object.values(charts).forEach(c=>c.resize()),60);iconRefresh()}
$$('.nav-item').forEach(b=>b.addEventListener('click',()=>go(b.dataset.view)));$$('[data-go]').forEach(b=>b.addEventListener('click',()=>go(b.dataset.go)));
$('#menuToggle').addEventListener('click',()=>$('#sidebar').classList.toggle('open'));
$('#dismissBanner').addEventListener('click',()=>$('.demo-banner').style.display='none');
function vehicleRow(v){const active=v.status==='active';return `<tr><td><div class="vehicle-cell"><span class="car-avatar"><i data-lucide="car-front"></i></span><span><b class="plate">${v.plate}</b><small class="sub-cell">${active?'Registro activo':'Registro histórico'}</small></span></div></td><td>Piso ${String(v.floor).padStart(2,'0')} · P${String(v.space).padStart(2,'0')}</td><td>${v.entry}</td><td>${active?'En curso':v.duration+' min'}</td><td>${active?'—':'Bs '+v.fee}</td><td><span class="state ${active?'active':'exited'}">${active?'En estacionamiento':'Salida'}</span></td></tr>`}
function renderTables(){const recent=vehicles.slice().reverse().slice(0,5);$('#recentRows').innerHTML=recent.map(v=>`<tr><td><div class="vehicle-cell"><span class="car-avatar"><i data-lucide="car-front"></i></span><b class="plate">${v.plate}</b></div></td><td><span class="event-dot ${v.status==='active'?'event-in':'event-out'}"></span>${v.status==='active'?'Ingreso':'Salida'}</td><td>${v.entry}</td><td><span class="state ${v.status==='active'?'active':'exited'}">${v.status==='active'?'Activo':'Completado'}</span></td></tr>`).join('');filterVehicles();iconRefresh()}
function filterVehicles(){const q=($('#vehicleSearch')?.value||'').toLowerCase(),f=$('#vehicleFilter')?.value||'all';const list=vehicles.filter(v=>(v.plate.toLowerCase().includes(q)||`piso ${v.floor} plaza ${v.space}`.includes(q))&&(f==='all'||(f==='active'?v.status==='active':v.status==='exit')));$('#vehicleRows').innerHTML=list.map(vehicleRow).join('')||'<tr><td colspan="6" style="text-align:center;color:#8393ad;padding:25px">No hay registros que coincidan.</td></tr>';iconRefresh()}
$('#vehicleSearch').addEventListener('input',filterVehicles);$('#vehicleFilter').addEventListener('change',filterVehicles);
function renderParking(){const states=floorStates[currentFloor];$('#floorTitle').textContent=`Piso 0${currentFloor+1}`;$('#parkingGrid').innerHTML=states.map((s,i)=>{let cls=s==='exit'?'free':s==='occupied'?'occupied':s;return `<button class="spot ${cls} reveal" style="--reveal-delay:${i*55}ms" data-space="${i+1}"><i data-lucide="${cls==='occupied'?'car-front':cls==='maintenance'?'wrench':'parking-square'}"></i><b>P${String(i+1).padStart(2,'0')}</b><small>${cls==='occupied'?'OCUPADA':cls==='maintenance'?'MANTENIMIENTO':'DISPONIBLE'}</small></button>`}).join('');$$('.spot').forEach(b=>b.addEventListener('click',()=>selectSpot(+b.dataset.space,b)));observeReveal($$('.spot'));iconRefresh()}
/* ===== Conexión con la API (api/server.js) → CampusPark.cpp. La página no calcula nada: muestra lo que responde el C++. ===== */
const API=location.origin.endsWith(':3000')?'':'http://localhost:3000';
const pad=n=>String(n).padStart(2,'0'),T=(s,t)=>{const e=$(s);if(e)e.textContent=t},esc=s=>String(s).replace(/[&<>]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;'}[c])),cssEst={L:'free',O:'occupied',M:'maintenance'};
let ST=null;
async function api(p,body){const r=await fetch(API+p,body?{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)}:undefined);return r.json()}
function banner(ok){$$('.demo-banner').forEach(b=>b.classList.toggle('is-ok',ok));$$('.demo-banner span').forEach(s=>s.innerHTML=ok?'<b>Conectado al programa C++.</b> Cada operación se ejecuta en CampusPark.cpp a través de la API y queda guardada en api/data/journal.json.':'<b>Sin conexión con la API.</b> Ejecuta <code>node api/server.js</code> y abre http://localhost:3000.');const l=$('.live-pill');if(l)l.innerHTML=`<span class="pulse"></span> ${ok?'C++ CONECTADO':'SIN CONEXIÓN'}`}
async function refresh(){let d;try{d=await api('/api/estado')}catch(e){banner(false);return}banner(true);if(!d.configurado){ST=null;FORMS.config();return}ST=d;if(currentFloor>=d.pisos)currentFloor=0;renderAll()}
function renderAll(){
 vehicles=ST.historial.map(h=>({plate:h.placa,floor:h.piso,space:h.plaza,entry:h.entrada,duration:h.duracion,fee:h.cobro,status:'exit'})).concat(ST.activos.map(a=>({plate:a.placa,floor:a.piso,space:a.plaza,entry:a.entrada,duration:0,fee:0,status:'active'})));
 floorStates=ST.mapa.map(f=>f.estados.map(l=>cssEst[l]));
 T('#todayLabel',new Intl.DateTimeFormat('es-BO',{day:'2-digit',month:'short',year:'numeric',timeZone:'UTC'}).format(new Date(ST.fecha+'T00:00:00Z')));
 renderKpis();renderFloorBars();renderTables();renderTabs();renderParking();renderStats();renderForecast();renderConsola();updateCharts();iconRefresh()}
function renderKpis(){
 const o=ST.ocupacion,c=ST.cierre,k=$$('.kpi-card'),pct=o.ocupacionPct;
 T('#occupiedKpi',o.ocupadas);$('#occupiedKpi').nextElementSibling.textContent=`/ ${o.totales} plazas`;
 T('#occupancyPct',pct===null?'N/A':pct.toFixed(1)+'%');$('#occupancyBar').style.width=(pct||0)+'%';
 k[0].querySelector('.muted').textContent=`${o.libres} libres · ${o.mantenimiento} en mantenimiento`;
 T('#revenueKpi','Bs '+c.total);k[1].querySelector('.trend').innerHTML=`<i data-lucide="calendar-days"></i> ${ST.fecha} <span>fecha de operación</span>`;k[1].querySelector('.muted').textContent='Total recaudado en el cierre del día';
 T('#exitsKpi',c.cantidad);k[2].querySelector('.trend').innerHTML=`<i data-lucide="activity"></i> ${ST.historial.length} <span>salidas en total</span>`;k[2].querySelector('.muted').textContent='Salidas de la fecha de operación';
 T('#avgKpi',c.promedio===null?'N/A':c.promedio);k[3].querySelector('.trend').innerHTML='<i data-lucide="minus"></i> Cierre del día';k[3].querySelector('.muted').textContent='Duración promedio de la fecha';
}
function renderFloorBars(){const q=ST.plazas;$('#floorBars').innerHTML=ST.mapa.map(f=>`<div class="floor-row reveal is-visible"><span class="floor-name">Piso ${pad(f.piso)}</span><div class="floor-track"><span class="used" style="width:${f.ocupadas/q*100}%"></span><span class="maintained" style="width:${f.mantenimiento/q*100}%"></span></div><span class="floor-count">${f.ocupadas}/${q}</span></div>`).join('')}
function renderTabs(){$('.floor-tabs').innerHTML=Array.from({length:ST.pisos},(_,i)=>`<button class="floor-tab${i===currentFloor?' active':''}" data-floor="${i}">Piso ${pad(i+1)}</button>`).join('');$('.parking-toolbar b').textContent='CampusPark';$('.parking-toolbar small').textContent=`${ST.pisos} niveles · ${ST.plazas} plazas por nivel`;$$('.floor-tab').forEach(b=>b.addEventListener('click',()=>{currentFloor=+b.dataset.floor;renderTabs();renderParking();resetDetail()}))}
function resetDetail(){$('#spotDetail').innerHTML='<div class="detail-empty"><span><i data-lucide="mouse-pointer-click"></i></span><h3>Selecciona una plaza</h3><p>La información del espacio aparecerá aquí.</p></div>';iconRefresh()}
function selectSpot(n,btn){$$('.spot').forEach(s=>s.classList.remove('selected'));btn.classList.add('selected');const st=floorStates[currentFloor][n-1],v=vehicles.find(x=>x.floor===currentFloor+1&&x.space===n&&x.status==='active'),lab={occupied:'Ocupada',free:'Libre',maintenance:'En mantenimiento'}[st];$('#spotDetail').innerHTML=`<div class="detail-content"><span class="eyebrow">DETALLE DE PLAZA</span><h3>Piso ${pad(currentFloor+1)} · Plaza ${pad(n)}</h3><div class="detail-status"><span class="state ${st==='occupied'?'active':'exited'}">${lab}</span></div>${v?`<div class="detail-line"><span>Placa</span><b>${esc(v.plate)}</b></div><div class="detail-line"><span>Hora de ingreso</span><b>${v.entry}</b></div>`:'<div class="detail-line"><span>Vehículo</span><b>Sin vehículo</b></div>'}</div>`}
function renderStats(){
 const e=ST.estadistica,v=$$('#view-analytics .stat-card strong .count-up'),pb=$$('.prob-item'),vac=!!e.vacio;
 [e.media,e.mediana,e.moda,e.desviacion].forEach((x,i)=>v[i].textContent=vac||x===null||x===undefined?'—':x);
 [e.p60,e.p120].forEach((x,i)=>{pb[i].querySelector('b').textContent=vac?'—':x+'%';pb[i].querySelector('.progress span').style.width=(vac?0:x)+'%'});
 $('.data-note').innerHTML=`<i data-lucide="database"></i> ${vac?0:e.n} registros del programa C++`}
function dias(){const r=[];for(let d=new Date(ST.fechaInicio+'T00:00:00Z'),z=new Date(ST.fecha+'T00:00:00Z');d<=z&&r.length<500;d=new Date(d.getTime()+864e5))r.push(d.toISOString().slice(0,10));return r}
function renderForecast(){
 const p=ST.prediccion,ok=p.estimadas!==undefined,r=$$('.model-row b');
 T('.forecast-number .count-up',ok?p.estimadas.toFixed(2):'—');
 T('.forecast-hero p',ok?`Calculada por CampusPark.cpp con ${p.dias} días (incluye días con cero salidas). Es una tendencia, no una garantía.`:p.mensaje);
 r[0].textContent=ok?(p.pendiente>0?'+':'')+p.pendiente.toFixed(2):'—';r[1].textContent=ok?(p.pendiente>0?'Tendencia creciente':p.pendiente<0?'Tendencia decreciente':'Sin tendencia'):'—';r[1].className=ok&&p.pendiente>0?'positive-text':''}
function renderConsola(){const a=$('.insight-panel');if(!a.dataset.cpp){a.dataset.cpp=1;a.innerHTML='<div class="panel-head"><div><h2>Consola del programa C++</h2><p>Lo que recibió y respondió CampusPark.cpp</p></div><span class="insight-icon"><i data-lucide="terminal"></i></span></div><div class="console-log" id="consoleLog"></div>'}
 $('#consoleLog').innerHTML=ST.consola.slice().reverse().map(c=>`<div><b>▶ ${c.op==='config'?'configuración':'opción '+pad(c.op)}</b> ${esc(JSON.stringify(c.entrada))}\n${esc(c.salida)}</div>`).join('')||'Aún no hay operaciones.'}
function makeCharts(){if(!window.Chart)return;Chart.defaults.color='#8393ad';Chart.defaults.font.family="'DM Sans', sans-serif";Chart.defaults.font.size=10;Chart.defaults.plugins.legend.display=false;
 const o=()=>({responsive:true,maintainAspectRatio:false,scales:{x:{grid:{display:false},ticks:{color:'#8091ad'}},y:{grid:{color:'#ffffff0b'},ticks:{color:'#8091ad',precision:0},beginAtZero:true}}});
 charts.activity=new Chart($('#activityChart'),{type:'bar',data:{labels:[],datasets:[{data:[],backgroundColor:'#9a86ff',borderRadius:6,maxBarThickness:35}]},options:o()});
 charts.duration=new Chart($('#durationChart'),{type:'bar',data:{labels:['1–30','31–60','61–120','121–180','>180'],datasets:[{data:[0,0,0,0,0],backgroundColor:['#42d6e8','#42d6e8','#42d6e8','#9a86ff','#9a86ff'],borderRadius:6,maxBarThickness:35}]},options:o()});
 charts.forecast=new Chart($('#forecastChart'),{type:'line',data:{labels:[],datasets:[{data:[],borderColor:'#42d6e8',backgroundColor:'#42d6e81a',fill:true,tension:.3,pointRadius:3,borderWidth:2},{data:[],borderColor:'#9a86ff',borderDash:[5,5],pointRadius:0,borderWidth:2}]},options:o()})}
function updateCharts(){if(!charts.activity)return;const d=dias(),y=d.map(x=>ST.historial.filter(h=>h.fecha===x).length),p=ST.prediccion,lab=d.map(x=>x.slice(5)).concat(['siguiente']);
 charts.activity.data.labels=d.slice(-14).map(x=>x.slice(5));charts.activity.data.datasets[0].data=y.slice(-14);
 charts.duration.data.datasets[0].data=ST.estadistica.frecuencias||[0,0,0,0,0];
 charts.forecast.data.labels=lab;charts.forecast.data.datasets[0].data=y.concat([null]);charts.forecast.data.datasets[1].data=p.estimadas!==undefined?lab.map((_,i)=>p.intercepto+p.pendiente*(i+1)):[];
 Object.values(charts).forEach(c=>c.update())}
/* ----- Formularios: cada uno envía los datos a la API y muestra tal cual el mensaje del C++ ----- */
const modal=$('#entryModal'),closeModal=()=>modal.classList.remove('open');
function openForm(title,desc,fields,submit,run){
 modal.querySelector('.modal').innerHTML=`<div class="modal-head"><div><span class="eyebrow">CAMPUSPARK.CPP</span><h2>${title}</h2><p>${desc}</p></div><button class="icon-btn" type="button" id="closeModal" aria-label="Cerrar"><i data-lucide="x"></i></button></div><form id="opForm">${fields}<p class="form-msg" id="formMsg" hidden></p><div class="form-actions"><button type="button" class="btn btn-quiet" id="cancelModal">Cancelar</button><button class="btn btn-primary" type="submit">${submit}</button></div></form>`;
 modal.classList.add('open');iconRefresh();$('#closeModal').onclick=$('#cancelModal').onclick=closeModal;const f=$('#opForm');f.querySelector('input,select').focus();
 f.onsubmit=async e=>{e.preventDefault();let r;try{r=await run(Object.fromEntries(new FormData(f)))}catch(x){r={ok:false,mensaje:'No se pudo conectar con la API.'}}
  if(r.ok){closeModal();showToast(r.mensaje);await refresh()}else{const m=$('#formMsg');m.hidden=false;m.className='form-msg err';m.textContent=r.mensaje}}}
modal.addEventListener('click',e=>{if(e.target===modal)closeModal()});document.addEventListener('keydown',e=>{if(e.key==='Escape')closeModal()});
const sel=(n,m,l,k)=>`<label>${l}<select name="${k}">${Array.from({length:m-n+1},(_,i)=>`<option value="${n+i}">${n+i}</option>`).join('')}</select></label>`,
 inp=(k,l,ph,x='')=>`<label>${l}<input name="${k}" placeholder="${ph}" autocomplete="off" required ${x}></label>`,
 pos=()=>`<div class="form-row">${sel(1,ST.pisos,'Piso','piso')}${sel(1,ST.plazas,'Plaza','plaza')}</div>`,
 need=f=>(...a)=>ST?f(...a):FORMS.config();
const FORMS={
 config:()=>openForm('Configurar estacionamiento','Datos iniciales que pide CampusPark.cpp al arrancar.',`<div class="form-row">${sel(2,4,'Pisos','pisos')}${sel(3,10,'Plazas por piso','plazas')}</div>`+inp('fecha','Fecha inicial (AAAA-MM-DD)','2026-12-02'),'Iniciar operación',v=>api('/api/configurar',v)),
 ingreso:need(()=>openForm('Registrar ingreso','CampusPark.cpp valida la placa, la plaza y la hora.',inp('placa','Placa (5-8 alfanuméricos)','ABC123','maxlength="8"')+pos()+inp('hora','Hora de ingreso (HH:MM)','08:05'),'Registrar ingreso',v=>api('/api/ingreso',v))),
 salida:need(()=>openForm('Registrar salida','El C++ calcula la duración y el cobro, y libera la plaza.',inp('placa','Placa','ABC123','maxlength="8"')+inp('hora','Hora de salida (HH:MM)','09:30'),'Registrar salida',v=>api('/api/salida',v))),
 mant:need(()=>openForm('Administrar mantenimiento','Cambia una plaza libre a mantenimiento o una en mantenimiento a libre.',pos(),'Cambiar estado',v=>api('/api/mantenimiento',v))),
 dia:need(()=>openForm('Cambiar día de operación','Solo si no quedan vehículos activos; la fecha debe ser posterior.',inp('fecha','Nueva fecha (AAAA-MM-DD)','2026-12-03'),'Cambiar día',v=>api('/api/dia',v))),
 reset:()=>{if(confirm('Se borrarán los datos guardados y se reiniciará el programa C++. ¿Continuar?'))api('/api/reiniciar',{}).then(refresh)}};
$('#view-overview .heading-actions').insertAdjacentHTML('afterbegin','<button class="btn btn-quiet" data-op="salida">Registrar salida</button><button class="btn btn-quiet" data-op="mant">Mantenimiento</button><button class="btn btn-quiet" data-op="dia">Cambiar día</button><button class="btn btn-quiet" data-op="reset">Reiniciar datos</button>');
$('#view-parking .heading-actions').insertAdjacentHTML('afterbegin','<button class="btn btn-quiet" data-op="mant">Mantenimiento</button>');
document.addEventListener('click',e=>{const b=e.target.closest('[data-op],[data-open-modal]');if(b)FORMS[b.dataset.op||'ingreso']()});
$('#exportBtn').addEventListener('click',()=>{const rows=[['Placa','Piso','Plaza','Hora ingreso','Duracion minutos','Cobro Bs','Estado'],...vehicles.map(v=>[v.plate,v.floor,v.space,v.entry,v.duration,v.fee,v.status==='active'?'activo':'salida'])];const a=document.createElement('a');a.href=URL.createObjectURL(new Blob(['\ufeff'+rows.map(r=>r.join(';')).join('\n')],{type:'text/csv;charset=utf-8;'}));a.download='campuspark_datos_cpp.csv';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000);showToast('Datos exportados a CSV.')});
(function(){const a=$('#activityChart').closest('.panel');a.querySelector('h2').textContent='Salidas por día';a.querySelector('.panel-head p').textContent='Registradas por CampusPark.cpp · últimos 14 días';a.querySelector('.select-wrap')?.remove();a.querySelector('.chart-legend')?.remove();const m=$('.map-foot');if(m)m.innerHTML='<i data-lucide="info"></i> El estado de cada plaza lo calcula el programa C++.'})();
$$('.count-up').forEach(e=>e.dataset.countAnimated='true');
setupObservers();makeCharts();iconRefresh();refresh();
