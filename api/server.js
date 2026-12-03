'use strict';
/* API de CampusPark: puente HTTP/JSON entre la página web y CampusPark.cpp.
   El programa C++ NO se modifica: se ejecuta como proceso y esta API le escribe en su entrada
   las mismas líneas que escribiría un operador (opción del menú, placa, piso...) y lee lo que imprime.
   Los datos se guardan en data/journal.json (bitácora de operaciones aceptadas por el C++)
   y se reproducen en el C++ al reiniciar el servidor. Sin dependencias: solo Node.js. */
const http = require('http'), fs = require('fs'), path = require('path');
const { spawn, execFileSync } = require('child_process');
const ROOT = path.join(__dirname, '..'), CPP = path.join(ROOT, 'P1_CampusPark_Grupo67', 'CampusPark.cpp'), FRONT = path.join(ROOT, 'frontend');
const BIN = path.join(__dirname, 'bin'), EXE = path.join(BIN, process.platform === 'win32' ? 'CampusPark.exe' : 'CampusPark');
const DATA = path.join(__dirname, 'data'), JOURNAL = path.join(DATA, 'journal.json'), PORT = process.env.PORT || 3000;

let proc = null, buf = '', waiter = null, timer = null, cola = Promise.resolve();
let J = { config: null, ops: [] }, activos = {}, consola = [], fecha = '';

/* ---------- Proceso C++ ---------- */
function compilar() {
  if (fs.existsSync(EXE) && fs.statSync(EXE).mtimeMs > fs.statSync(CPP).mtimeMs) return;
  fs.mkdirSync(BIN, { recursive: true }); console.log('Compilando CampusPark.cpp (g++ -std=c++20)...');
  execFileSync('g++', ['-std=c++20', '-O2', CPP, '-o', EXE], { stdio: 'inherit' });
}
const armar = () => { clearTimeout(timer); if (/[^\n]*: $/.test(buf)) timer = setTimeout(() => { const w = waiter; waiter = null; if (w) w(); }, 30); };
function arrancar() {
  if (proc) proc.kill(); buf = '';
  const p = proc = spawn(EXE, [], { stdio: ['pipe', 'pipe', 'inherit'] });
  p.stdout.setEncoding('utf8'); p.stdout.on('data', d => { buf += d; armar(); }); p.on('exit', () => { if (proc === p) proc = null; });
}
// Espera a que el C++ quede esperando una entrada (su salida termina en un prompt "...: ").
const leer = () => new Promise((ok, mal) => {
  const t = setTimeout(() => { waiter = null; mal(new Error('El programa C++ no respondió')); }, 8000);
  waiter = () => { clearTimeout(t); const s = buf; buf = ''; ok(s); }; armar();
});
const enviar = l => { proc.stdin.write(l + '\n'); return leer(); };
const quitaPrompt = s => s.slice(0, s.lastIndexOf('\n') + 1);
const MENU = /\n?={10} CAMPUSPARK \| (\d{4}-\d{2}-\d{2}) ={10}\n[\s\S]*?={32}\n/;
const msg = t => t.split('\n').map(l => l.trim()).filter(l => l && !l.startsWith('===')).join(' · ');

// Ejecuta una opción del menú. resp = respuestas a los prompts; escape = valor que cierra un bucle de reintento del C++.
async function ejecutar(op, resp = [], escape = '', log = true) {
  let tx = await enviar(String(op)), txt = '', i = 0, g = 0;
  while (!/Opcion: $/.test(tx)) {
    txt += quitaPrompt(tx);
    if (++g > resp.length + 3) throw new Error('El C++ siguió pidiendo datos');
    tx = await enviar(i < resp.length ? resp[i++] : escape);
  }
  txt += quitaPrompt(tx);
  const m = MENU.exec(txt); if (m) { fecha = m[1]; txt = txt.replace(MENU, '\n'); }
  const out = txt.replace(/\r/g, '').trim();
  if (log) { consola.push({ hora: new Date().toISOString(), op, entrada: resp, salida: out }); if (consola.length > 12) consola.shift(); }
  return out;
}
async function configurar(p, q, f) {
  arrancar(); let tx = await leer(), txt = quitaPrompt(tx);
  for (const a of [p, q, f]) {
    tx = await enviar(a);
    if (/invalid/.test(tx)) { proc.kill(); proc = null; return { ok: false, mensaje: msg(quitaPrompt(tx)) }; }
    txt += quitaPrompt(tx);
  }
  const m = MENU.exec(txt); if (m) fecha = m[1];
  J = { config: { p, q, f }, ops: [] }; activos = {}; consola = [{ hora: new Date().toISOString(), op: 'config', entrada: [p, q, f], salida: msg(txt) }]; guardar();
  return { ok: true, mensaje: `Estacionamiento configurado: ${p} pisos, ${q} plazas por piso, fecha ${f}.` };
}
async function restaurar() {
  if (!J.config) return; const { p, q, f } = J.config, ops = J.ops; J.ops = [];
  await configurar(p, q, f); J.ops = ops; activos = {};
  for (const o of ops) rastrear(o.op, await ejecutar(o.op, o.resp, o.escape || '', false));
  guardar();
}

/* ---------- Persistencia (bitácora de operaciones aceptadas) ---------- */
const guardar = () => { fs.mkdirSync(DATA, { recursive: true }); fs.writeFileSync(JOURNAL, JSON.stringify(J, null, 1)); };
const OK = { 2: /Ingreso aceptado/, 3: /Salida registrada/, 5: /ahora esta/, 10: /actualizado a/ };
function rastrear(op, out) { // vehículos activos, deducidos solo de las respuestas aceptadas por el C++
  let m;
  if (op == 2 && (m = /Ingreso aceptado: (\S+) en piso (\d+), plaza (\d+) a las (\d\d:\d\d)/.exec(out))) activos[m[1]] = { placa: m[1], piso: +m[2], plaza: +m[3], entrada: m[4] };
  if (op == 3 && (m = /Salida registrada: (\S+)/.exec(out))) delete activos[m[1]];
}
async function mutar(op, resp, escape = '') {
  const out = await ejecutar(op, resp, escape), ok = OK[op].test(out);
  if (ok) { J.ops.push({ op, resp, escape }); guardar(); rastrear(op, out); }
  return { ok, mensaje: msg(/invalida/.test(out) ? out.split('\n').find(l => /invalida/.test(l)) : out), salida: out };
}

/* ---------- Lectura de lo que imprime el C++ ---------- */
const g1 = (t, r) => (r.exec(t) || [])[1];
const nm = (t, r) => { const v = g1(t, r); return v === undefined ? null : parseFloat(v); };
const pMapa = t => [...t.matchAll(/Piso (\d+)\s+Plaza:[^\n]*\n\s+Estado:([^\n]*)\n\s+Totales -> Libres: (\d+) \| Ocupadas: (\d+) \| Mantenimiento: (\d+)/g)].map(m => ({ piso: +m[1], estados: m[2].trim().split(/\s+/), libres: +m[3], ocupadas: +m[4], mantenimiento: +m[5] }));
const pOcup = t => { const m = /Piso mas ocupado: (\d+) \((\d+) ocupadas\)/.exec(t); return { totales: nm(t, /totales:\s+(\d+)/), libres: nm(t, /Libres:\s+(\d+)/), ocupadas: nm(t, /Ocupadas:\s+(\d+)/), mantenimiento: nm(t, /Mantenimiento:\s+(\d+)/), operativas: nm(t, /Operativas:\s+(\d+)/), ocupacionPct: nm(t, /Ocupacion:\s+([\d.]+)%/), pisoMasOcupado: m ? { piso: +m[1], ocupadas: +m[2] } : null }; };
const pHist = t => [...t.matchAll(/^(\d+)\s+(\d{4}-\d{2}-\d{2})\s+(\S+)\s+(\d+)\s+(\d+)\s+(\d\d:\d\d)\s+(\d\d:\d\d)\s+(\d+)\s+Bs (\d+)\s*$/gm)].map(m => ({ n: +m[1], fecha: m[2], placa: m[3], piso: +m[4], plaza: +m[5], entrada: m[6], salida: m[7], duracion: +m[8], cobro: +m[9] }));
const pRank = t => [...t.matchAll(/^\s*(\d+)\. (\S+) - Bs (\d+) \(piso (\d+), plaza (\d+), (\d+) min\)/gm)].map(m => ({ puesto: +m[1], placa: m[2], cobro: +m[3], piso: +m[4], plaza: +m[5], duracion: +m[6] }));
const pCierre = t => { const pm = /Piso con mas salidas: (\d+) \((\d+) salidas\)/.exec(t); return { fecha: g1(t, /CIERRE DEL DIA: (\S+)/), total: nm(t, /recaudado:\s+Bs (\d+)/), cantidad: nm(t, /Cantidad de salidas:\s+(\d+)/), promedio: nm(t, /Duracion promedio:\s+([\d.]+) min/), pisoMasSalidas: pm ? { piso: +pm[1], salidas: +pm[2] } : null }; };
const pEst = t => {
  if (/No hay salidas registradas/.test(t)) return { vacio: true, mensaje: msg(t) };
  const b = /P\(X = (\d+)\) con n=(\d+) y p=P\(duracion>60\): ([\d.]+)%/.exec(t), mo = g1(t, /Moda: (.*)/);
  return { n: nm(t, /analizados:\s+(\d+)/), media: nm(t, /Media: ([\d.]+)/), mediana: nm(t, /Mediana: ([\d.]+)/), moda: mo.startsWith('no existe') ? null : mo.replace(/ min.*/, ''),
    minimo: nm(t, /Minimo: (\d+)/), maximo: nm(t, /Maximo: (\d+)/), varianza: nm(t, /Varianza poblacional: ([\d.]+)/), desviacion: nm(t, /Desviacion estandar poblacional: ([\d.]+)/),
    frecuencias: [...t.matchAll(/^\s*(?:1-30|31-60|61-120|121-180|Mas de 180)\s+(\d+) vehiculo/gm)].map(m => +m[1]),
    p60: nm(t, /P\(duracion > 60 min\): ([\d.]+)%/), p120: nm(t, /P\(duracion > 120 min\): ([\d.]+)%/),
    binomial: b ? { k: +b[1], n: +b[2], prob: +b[3] } : null, normal: /P\(X > 60\) aproximada/.test(t) ? { p60: nm(t, /P\(X > 60\) aproximada: ([\d.]+)%/), p120: nm(t, /P\(X > 120\) aproximada: ([\d.]+)%/) } : null };
};
const pPred = t => { const m = /Dias considerados: (\d+)[\s\S]*?Pendiente: (-?[\d.]+) \| Intercepto: (-?[\d.]+)[\s\S]*?siguiente dia: ([\d.]+)/.exec(t); return m ? { dias: +m[1], pendiente: +m[2], intercepto: +m[3], estimadas: +m[4] } : { mensaje: msg(t) }; };

/* ---------- Rutas ---------- */
const s = v => String(v == null ? '' : v).replace(/[\r\n]+/g, ' ').trim().slice(0, 40); // nunca dejar pasar saltos de línea al C++
const kEntero = (v, n) => /^\d{1,9}$/.test(s(v)) && +s(v) <= n ? s(v) : '0';
async function estado() {
  const mapa = pMapa(await ejecutar(1, [], '', false)), est = await ejecutar(11, ['0'], '0', false);
  return { ok: true, configurado: true, pisos: J.config.p * 1, plazas: J.config.q * 1, fecha, fechaInicio: J.config.f, mapa,
    ocupacion: pOcup(await ejecutar(6, [], '', false)), historial: pHist(await ejecutar(7, [], '', false)), activos: Object.values(activos),
    cierre: pCierre(await ejecutar(9, [], '', false)), estadistica: pEst(est), prediccion: pPred(await ejecutar(12, [], '', false)), consola };
}
const consulta = (op, f, a = []) => async () => ({ ok: true, ...{ datos: f(await ejecutar(op, a, '0')) } });
async function ruta(m, url, b) {
  const u = new URL(url, 'http://x'), p = u.pathname;
  if (m === 'POST' && p === '/api/configurar') return configurar(s(b.pisos), s(b.plazas), s(b.fecha));
  if (m === 'POST' && p === '/api/reiniciar') { if (proc) proc.kill(); proc = null; J = { config: null, ops: [] }; activos = {}; consola = []; guardar(); return { ok: true, mensaje: 'Datos borrados. Configura de nuevo el estacionamiento.' }; }
  if (!J.config) return { ok: false, configurado: false, mensaje: 'Primero configura el estacionamiento.' };
  if (m === 'POST' && p === '/api/ingreso') return mutar(2, [s(b.placa), s(b.piso), s(b.plaza), s(b.hora)]);
  if (m === 'POST' && p === '/api/salida') return mutar(3, [s(b.placa), s(b.hora)]);
  if (m === 'POST' && p === '/api/mantenimiento') return mutar(5, [s(b.piso), s(b.plaza)]);
  if (m === 'POST' && p === '/api/dia') return mutar(10, [s(b.fecha)], fecha);
  if (m !== 'GET') return { ok: false, mensaje: 'Ruta no encontrada' };
  const t = { '/api/estado': estado, '/api/mapa': consulta(1, pMapa), '/api/ocupacion': consulta(6, pOcup), '/api/historial': consulta(7, pHist), '/api/ranking': consulta(8, pRank),
    '/api/cierre': consulta(9, pCierre), '/api/prediccion': consulta(12, pPred), '/api/consola': async () => ({ ok: true, datos: consola }) }[p];
  if (t) return t();
  if (p === '/api/estadistica') { const n = pHist(await ejecutar(7, [], '', false)).length; return { ok: true, datos: pEst(await ejecutar(11, [kEntero(u.searchParams.get('k'), n)], '0')) }; }
  const v = /^\/api\/vehiculo\/(.+)$/.exec(p);
  if (v) { const out = await ejecutar(4, [s(decodeURIComponent(v[1]))]), x = /(\S+) esta en piso (\d+), plaza (\d+), ingreso a las (\d\d:\d\d)/.exec(out); return { ok: !!x, mensaje: msg(out), vehiculo: x && { placa: x[1], piso: +x[2], plaza: +x[3], entrada: x[4] } }; }
  return { ok: false, mensaje: 'Ruta no encontrada' };
}

/* ---------- Servidor HTTP (API + archivos de la página) ---------- */
const MIME = { '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript', '.png': 'image/png', '.svg': 'image/svg+xml', '.json': 'application/json' };
http.createServer((req, res) => {
  res.setHeader('Access-Control-Allow-Origin', '*'); res.setHeader('Access-Control-Allow-Headers', 'Content-Type'); res.setHeader('Access-Control-Allow-Methods', 'GET,POST,OPTIONS');
  if (req.method === 'OPTIONS') { res.writeHead(204); return res.end(); }
  if (req.url.startsWith('/api/')) {
    let raw = ''; req.on('data', d => { raw += d; if (raw.length > 1e4) req.destroy(); });
    return req.on('end', () => {
      let b = {}; try { b = raw ? JSON.parse(raw) : {}; } catch (e) { }
      cola = cola.then(() => ruta(req.method, req.url, b)).catch(async e => { try { await restaurar(); } catch (_) { } return { ok: false, mensaje: 'Error con el programa C++: ' + e.message }; })
        .then(r => { res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8' }); res.end(JSON.stringify(r)); });
    });
  }
  const f = path.normalize(path.join(FRONT, req.url.split('?')[0] === '/' ? 'index.html' : decodeURIComponent(req.url.split('?')[0])));
  if (!f.startsWith(FRONT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); return res.end('No encontrado'); }
  res.writeHead(200, { 'Content-Type': MIME[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(res);
}).listen(PORT, async () => {
  compilar();
  try { if (fs.existsSync(JOURNAL)) { J = JSON.parse(fs.readFileSync(JOURNAL, 'utf8')); await restaurar(); if (J.config) console.log(`Datos restaurados en el C++: ${J.ops.length} operaciones.`); } } catch (e) { console.log('No se pudo restaurar:', e.message); }
  console.log(`CampusPark API lista → http://localhost:${PORT}`);
});
