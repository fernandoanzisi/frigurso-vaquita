(function () {
'use strict';
const $ = s => document.querySelector(s);
const KEY = 'vq_datos';
const CATS = { carne: '🥩 Carne y asado', comida: '🍕 Comida', bebida: '🥤 Bebida', fuego: '🔥 Hielo, leña y carbón', super: '🛒 Supermercado', salida: '🍻 Salidas', entradas: '🎫 Entradas', deporte: '⚽ Cancha y deporte', transporte: '🚕 Transporte', nafta: '⛽ Nafta', peaje: '🛣️ Peajes', alojamiento: '🏨 Alojamiento', viaje: '🧳 Viaje', regalo: '🎁 Regalos', alquiler: '🏠 Alquiler', servicios: '💡 Servicios', internet: '📱 Teléfono e internet', hogar: '🧹 Hogar', salud: '🩺 Salud y farmacia', educacion: '📚 Educación', ropa: '👕 Ropa', auto: '🚗 Auto', mascotas: '🐶 Mascotas', impuestos: '🧾 Impuestos', suscripcion: '📺 Suscripciones', tecno: '💻 Tecnología', otro: '📦 Otro' };
const INGRESOS = { sueldo: '💼 Sueldo', extra: '🛠️ Trabajo extra', venta: '🏷️ Venta', otroing: '💰 Otro ingreso' };
const MEDIOS = { efectivo: 'Efectivo', transferencia: 'Transferencia', mp: 'Mercado Pago', billetera: 'Otra billetera', qr: 'QR', debito: 'Débito', credito: 'Crédito', cheque: 'Cheque', otro: 'Otro' };
const TIPOS = { asado: '🔥 Asado', juntada: '🍻 Juntada', viaje: '🧳 Viaje', casa: '🏠 Casa compartida', cumple: '🎂 Cumpleaños', regalo: '🎁 Regalo', partido: '⚽ Partido', otro: '📌 Otro' };
const MONEDAS = ['ARS', 'USD', 'EUR', 'BRL', 'CLP', 'UYU'];
const MODOS = { igual: 'Partes iguales', porciones: 'Porciones', porcentaje: 'Porcentaje', monto: 'Montos' };
const COLORES = ['#2a78d6', '#1baf7a', '#eda100', '#008300', '#4a3aa7', '#e34948'];

// ── datos ──────────────────────────────────────────────
const vacia = () => ({ yo: '', juntadas: [], personales: [], topes: {}, pin: '' });
let DB = vacia();
try { DB = Object.assign(vacia(), JSON.parse(localStorage.getItem(KEY) || '{}')); }
catch (e) { localStorage.setItem(KEY + '_roto_' + Date.now(), localStorage.getItem(KEY)); }
function guardar() {
  try { localStorage.setItem(KEY, JSON.stringify(DB)); }
  catch (e) { toast('⚠️ No hay lugar para guardar. Hacé un backup desde Más.'); }
}
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
const sello = o => { o.u = Date.now(); if (!o.n) o.n = o.u; return o; };
const hoy = () => { const d = new Date(); d.setMinutes(d.getMinutes() - d.getTimezoneOffset()); return d.toISOString().slice(0, 10); };
const J = id => DB.juntadas.find(j => j.id === id && !j.del);
const gente = j => V.live(j.personas);
const nom = (j, id) => (j.personas.find(p => p.id === id) || { nombre: '?' }).nombre;
const esYo = p => DB.yo && p.nombre.trim().toLowerCase() === DB.yo.trim().toLowerCase();

// ── formato ────────────────────────────────────────────
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const plata = c => (c < 0 ? '-' : '') + '$' + (Math.abs(c) / 100).toLocaleString('es-AR', { minimumFractionDigits: c % 100 ? 2 : 0, maximumFractionDigits: 2 });
const fecha = f => f ? f.split('-').reverse().join('/') : '';
const pct = (v, t) => t ? (v * 100 / t).toLocaleString('es-AR', { maximumFractionDigits: 1 }) + '%' : '0%';
const mesNombre = ym => new Date(ym + '-15').toLocaleDateString('es-AR', { month: 'long', year: 'numeric' });
const catN = k => CATS[k] || INGRESOS[k] || CATS.otro;
const opciones = (obj, sel) => Object.keys(obj).map(k => `<option value="${k}"${k === sel ? ' selected' : ''}>${esc(obj[k])}</option>`).join('');
const chips = (a, lista, esta) => `<div class="chips">${lista.map(([id, t]) => `<button type="button" class="chip${esta(id) ? ' on' : ''}" data-a="${a}" data-id="${id}">${esc(t)}</button>`).join('')}</div>`;
const descCompra = c => c.desc || (c.items || []).map(i => i.n).filter(Boolean).join(', ') || catN(c.cat);

let tt;
function toast(msg, boton, fn) {
  const t = $('#toast'); t.textContent = msg; t.classList.add('on'); clearTimeout(tt);
  if (boton) { const b = document.createElement('button'); b.textContent = boton; b.onclick = fn; t.appendChild(b); }
  else tt = setTimeout(() => t.classList.remove('on'), 3200);
}

// ── navegación (el botón atrás del celular funciona) ───
let ver = { tab: 'juntadas', jid: null, sub: 'compras' };
let mes = hoy().slice(0, 7);
let hoja = null; // { tipo, d }
function ir(cambio, reemplazar) {
  ver = Object.assign({}, ver, cambio);
  history[reemplazar ? 'replaceState' : 'pushState']({ ver }, '');
  render(); window.scrollTo(0, 0);
}
function abrir(tipo, d) {
  const ya = !!hoja;
  hoja = { tipo, d: d || {} };
  if (!ya) history.pushState({ ver, hoja: true }, '');
  pintarHoja(); $('#hoja').scrollTop = 0;
}
function cerrar() { if (hoja) history.back(); }
window.addEventListener('popstate', e => {
  hoja = null; $('#velo').classList.remove('on');
  if (e.state && e.state.ver) ver = e.state.ver;
  render();
});

// ── gráficos ───────────────────────────────────────────
function barras(filas, total, conPct) {
  const max = Math.max(1, ...filas.map(f => f[1]));
  return filas.map(([t, v]) => `<div class="barra"><div class="t"><span>${esc(t)}</span><b>${plata(v)}${conPct ? ' · ' + pct(v, total) : ''}</b></div><div class="v" style="width:${v * 100 / max}%"></div></div>`).join('');
}
function dona(filas) {
  filas = filas.filter(f => f[1] > 0).sort((a, b) => b[1] - a[1]);
  const total = filas.reduce((s, f) => s + f[1], 0);
  if (!total) return '<p class="vacio">Todavía no hay datos.</p>';
  if (filas.length > 6) filas = filas.slice(0, 5).concat([['Resto', filas.slice(5).reduce((s, f) => s + f[1], 0)]]);
  let acc = 0;
  const arcos = filas.map(([t, v], i) => {
    const largo = v * 100 / total, hueco = filas.length > 1 ? .6 : 0;
    const a = `<circle r="15.915" cx="21" cy="21" fill="none" stroke="${COLORES[i]}" stroke-width="7" stroke-dasharray="${Math.max(.1, largo - hueco)} ${100 - Math.max(.1, largo - hueco)}" stroke-dashoffset="${25 - acc}"><title>${esc(t)}: ${plata(v)} (${pct(v, total)})</title></circle>`;
    acc += largo; return a;
  }).join('');
  return `<div class="dona"><svg viewBox="0 0 42 42" role="img" aria-label="Reparto en porcentajes">${arcos}</svg><ul>${filas.map(([t, v], i) => `<li><i class="punto" style="background:${COLORES[i]}"></i><span>${esc(t)}</span><b>${pct(v, total)}</b><b>${plata(v)}</b></li>`).join('')}</ul></div>`;
}
const agrupar = (lista, clave, valor) => { const m = {}; lista.forEach(x => { const k = clave(x); m[k] = (m[k] || 0) + valor(x); }); return Object.entries(m).sort((a, b) => b[1] - a[1]); };

// ── pantallas ──────────────────────────────────────────
function render() {
  const j = ver.jid && J(ver.jid);
  if (ver.jid && !j) ver.jid = null;
  $('#nav').innerHTML = [['juntadas', '👥', 'Juntadas'], ['mios', '👛', 'Mis gastos'], ['graficos', '📊', 'Gráficos'], ['mas', '⚙️', 'Más']]
    .map(([id, i, t]) => `<button data-a="tab" data-id="${id}" class="${ver.tab === id ? 'on' : ''}"><i>${i}</i>${t}</button>`).join('');
  $('#app').innerHTML = j ? vJuntada(j) : { juntadas: vLista, mios: vMios, graficos: vGraficos, mas: vMas }[ver.tab]();
}
const cabeza = (t, sub, grande) => `<header><small>${esc(sub)}</small><h1>${esc(t)}</h1>${grande ? `<div class="big">${grande}</div>` : ''}</header>`;
const totalJ = j => V.live(j.compras).reduce((s, c) => s + V.totalCompra(c), 0);

function vLista() {
  const js = V.live(DB.juntadas).sort((a, b) => String(b.fecha).localeCompare(a.fecha) || b.u - a.u);
  const ac = V.acumulado(js);
  return cabeza('Juntadas', 'Frigurso Vaquita') + `<main>${js.map(j => {
    const debe = V.saldar(Object.fromEntries(Object.values(V.cuentas(j)).map(p => [p.id, p.saldo]))).length;
    return `<button class="row" data-a="ver-j" data-id="${j.id}"><div><b>${esc((TIPOS[j.tipo] || '📌').split(' ')[0])} ${esc(j.nombre)}</b><small>${fecha(j.fecha)} · ${gente(j).length} personas · ${debe ? debe + (debe > 1 ? ' pagos pendientes' : ' pago pendiente') : totalJ(j) ? 'saldada' : 'sin gastos'}</small></div><span>${plata(totalJ(j))}</span></button>`;
  }).join('') || '<p class="vacio">Creá tu primera juntada: un asado, un viaje, la cancha o los gastos de la casa.</p>'}
  ${js.length > 1 && ac.pagos.length ? `<h3>Sumando todas las juntadas</h3>${ac.pagos.map(p => `<div class="row"><div><b>${esc(ac.nombres[p.de])} → ${esc(ac.nombres[p.a])}</b></div><span>${plata(p.monto)}</span></div>`).join('')}<p class="aviso">Lo que uno debe de una juntada se descuenta de lo que le deben en otra. Junta a las personas por nombre.</p>` : ''}
  </main><div class="flot"><button class="btn rojo" data-a="nueva-j">+ Nueva juntada</button></div>`;
}

function vJuntada(j) {
  const sub = ver.sub;
  const tabs = [['compras', 'Gastos'], ['cuentas', 'Cuentas'], ['charts', 'Gráficos'], ['gente', 'Gente y más']];
  const cuerpo = { compras: jCompras, cuentas: jCuentas, charts: jCharts, gente: jGente }[sub](j);
  const flot = sub === 'compras' ? `<button class="btn sec" data-a="anticipo">💵 Anticipo</button><button class="btn rojo" data-a="compra">+ Gasto</button>`
    : sub === 'cuentas' ? `<button class="btn sec" data-a="pago">Registrar pago</button><button class="btn rojo" data-a="enviar">Mandar por WhatsApp</button>` : '';
  return `<header><button class="volver" data-a="volver">‹ Juntadas</button><br><small>${esc(TIPOS[j.tipo] || '')} · ${fecha(j.fecha)}</small><h1>${esc(j.nombre)}</h1><div class="big">${plata(totalJ(j))}</div></header>
  <main><div class="tabs">${tabs.map(([id, t]) => `<button data-a="sub" data-id="${id}" class="${sub === id ? 'on' : ''}">${t}</button>`).join('')}</div>${cuerpo}</main>${flot ? `<div class="flot">${flot}</div>` : ''}`;
}

function jCompras(j) {
  if (!gente(j).length) return '<p class="vacio">Primero sumá a la gente.</p><button class="btn" data-a="persona">+ Agregar personas</button>';
  const cs = V.live(j.compras), ms = V.live(j.movs);
  return (cs.map(c => `<button class="row" data-a="compra" data-id="${c.id}"><div><b>${(CATS[c.cat] || CATS.otro).split(' ')[0]} ${esc(descCompra(c))}</b>
    <small>Pagó ${esc(nom(j, c.pagador))} · ${MEDIOS[c.medio] || ''}${c.cuotas > 1 ? ' en ' + c.cuotas + ' cuotas' : ''} · ${c.modo === 'igual' ? 'entre ' + Object.keys(V.partesCompra(c, j.personas)).length : 'por ' + MODOS[c.modo].toLowerCase()}</small>
    ${(c.items || []).length > 1 ? `<small>${c.items.map(i => esc(i.n || 'ítem') + ' ' + plata(Math.round(V.cents(i.m) * (c.moneda === 'ARS' ? 1 : V.num(c.cot))))).join(' · ')}</small>` : ''}</div><span>${plata(V.totalCompra(c))}</span></button>`).join('') || '<p class="vacio">Sin gastos todavía.</p>')
  + (ms.length ? '<h3>Anticipos y pagos entre ustedes</h3>' + ms.map(m => `<button class="row" data-a="mov" data-id="${m.id}"><div><b>${esc(nom(j, m.de))} → ${esc(nom(j, m.a))}</b><small>${m.tipo === 'anticipo' ? 'Anticipo' : 'Pago'} · ${MEDIOS[m.medio] || ''} · ${fecha(m.fecha)}${m.nota ? ' · ' + esc(m.nota) : ''}${m.tipo === 'pago' ? (m.confirmado ? ' · recibido ✔' : ' · falta confirmar') : ''}</small></div><span>${plata(V.cents(m.monto))}</span></button>`).join('') : '');
}

const resultado = s => s > 0 ? ['Le tienen que devolver', plata(s), 'ok'] : s < 0 ? ['Tiene que poner', plata(-s), 'mal'] : ['Está a mano', '✔', 'ok'];

function extracto(j, p) {
  const [txt, val, cls] = resultado(p.saldo);
  const l = (t, v) => `<div class="l"><span>${t}</span><span>${v}</span></div>`;
  const d = (t, v) => `<div class="d"><span>${esc(t)}</span><span>${v}</span></div>`;
  const antR = p.recibio.filter(x => x.m.tipo === 'anticipo').reduce((s, x) => s + x.monto, 0);
  let h = `<div class="extracto"><h4><span>${esc(p.nombre)}</span><span class="${cls}">${p.saldo ? (p.saldo > 0 ? 'cobra ' : 'debe ') + val : 'a mano'}</span></h4>`;
  h += l('Compró', plata(p.compro));
  p.compras.forEach(({ c }) => (c.items || []).forEach(i => { h += d(i.n || descCompra(c), plata(Math.round(V.cents(i.m) * (c.moneda === 'ARS' ? 1 : V.num(c.cot))))); }));
  if (p.recibioTotal) { h += l('Le dieron', '− ' + plata(p.recibioTotal)); p.recibio.forEach(x => { h += d((x.m.tipo === 'anticipo' ? 'Anticipo de ' : 'Pago de ') + nom(j, x.m.de) + ' (' + (MEDIOS[x.m.medio] || '') + ')', plata(x.monto)); }); }
  if (p.dioTotal) { h += l('Entregó', '+ ' + plata(p.dioTotal)); p.dio.forEach(x => { h += d((x.m.tipo === 'anticipo' ? 'Anticipo a ' : 'Pago a ') + nom(j, x.m.a) + ' (' + (MEDIOS[x.m.medio] || '') + ')', plata(x.monto)); }); }
  if (antR) {
    const dif = p.compro - antR;
    h += `<div class="aviso">Recibió ${plata(antR)} de anticipo y gastó ${plata(p.compro)}. <b>${dif > 0 ? 'Puso ' + plata(dif) + ' de su bolsillo.' : dif < 0 ? 'Le sobraron ' + plata(-dif) + ' del anticipo.' : 'Usó justo el anticipo.'}</b></div>`;
  }
  h += l('Le toca pagar de la juntada', '− ' + plata(p.leToca));
  p.consumo.forEach(x => { h += d(descCompra(x.c), plata(x.monto)); });
  return h + `<div class="l res ${cls}"><span>${txt}</span><span>${val}</span></div></div>`;
}

function pagosDe(j) { return V.saldar(Object.fromEntries(Object.values(V.cuentas(j)).map(p => [p.id, p.saldo]))); }

function jCuentas(j) {
  const r = Object.values(V.cuentas(j));
  const pagos = pagosDe(j);
  return `<h3>Para quedar a mano</h3>${pagos.map((p, i) => {
    const alias = (j.personas.find(x => x.id === p.a) || {}).alias;
    return `<div class="row"><div><b>${esc(nom(j, p.de))} → ${esc(nom(j, p.a))}</b><small>${alias ? 'Alias: ' + esc(alias) + ` <button class="link noimp" data-a="copiar" data-id="${p.a}">copiar</button>` : ''}<button class="link noimp" data-a="pagado" data-id="${i}">· Ya pagó</button></small></div><span>${plata(p.monto)}</span></div>`;
  }).join('') || '<p class="aviso">No hay nada pendiente.</p>'}
  <h3>El detalle de cada uno</h3>${r.map(p => extracto(j, p)).join('')}
  <div class="par noimp"><button class="btn sec" data-a="csv">Bajar Excel</button><button class="btn sec" data-a="pdf">Imprimir o PDF</button></div>`;
}

function jCharts(j) {
  const cs = V.live(j.compras), total = totalJ(j);
  if (!total) return '<p class="vacio">Cargá gastos para ver los gráficos.</p>';
  const r = Object.values(V.cuentas(j));
  const max = Math.max(1, ...r.map(p => Math.max(p.leToca, p.compro + p.dioTotal - p.recibioTotal)));
  const items = [];
  cs.forEach(c => (c.items || []).forEach(i => items.push([i.n || descCompra(c), Math.round(V.cents(i.m) * (c.moneda === 'ARS' ? 1 : V.num(c.cot)))])));
  return `<h3>En qué se gastó</h3>${dona(agrupar(cs, c => catN(c.cat), V.totalCompra))}
  <h3>Quién puso y cuánto le toca</h3><div class="leyenda"><span><i class="punto" style="background:#2a78d6"></i>Puso</span><span><i class="punto" style="background:#eb6834"></i>Le toca</span></div>
  ${r.map(p => { const puso = p.compro + p.dioTotal - p.recibioTotal; return `<div class="barra"><div class="t"><b>${esc(p.nombre)}</b><span>puso ${plata(puso)} · le toca ${plata(p.leToca)} (${pct(p.leToca, total)})</span></div><div class="v" style="width:${Math.max(0, puso) * 100 / max}%"></div><div class="v dos" style="width:${p.leToca * 100 / max}%"></div></div>`; }).join('')}
  <h3>Cómo se pagó</h3>${barras(agrupar(cs, c => MEDIOS[c.medio] || 'Otro', V.totalCompra), total, true)}
  <h3>Lo más caro</h3>${barras(items.sort((a, b) => b[1] - a[1]).slice(0, 6), total, true)}`;
}

function jGente(j) {
  const l = V.live(j.lista);
  return `<h3>Quiénes están</h3>${gente(j).map(p => `<button class="row" data-a="persona" data-id="${p.id}"><div><b>${esc(p.nombre)}</b><small>${[p.alias && 'Alias ' + esc(p.alias), V.num(p.peso) > 0 && V.num(p.peso) !== 1 && 'cuenta por ' + esc(p.peso), p.invitado && 'invitado, no paga'].filter(Boolean).join(' · ') || 'Tocá para poner alias o porciones'}</small></div><span>✏️</span></button>`).join('')}
  <button class="btn sec" data-a="persona">+ Agregar personas</button>
  <h3>Quién trae qué</h3>${l.map(x => `<div class="row"><label class="check"><input type="checkbox" data-c="lista" data-id="${x.id}"${x.listo ? ' checked' : ''}>${esc(x.que)}${x.quien ? ' · ' + esc(x.quien) : ''}</label><button class="link" data-a="quitar-lista" data-id="${x.id}">quitar</button></div>`).join('')}
  <div class="item" style="margin-top:8px"><input id="l-que" placeholder="Hielo" maxlength="60"><input id="l-quien" placeholder="Quién" maxlength="40" style="text-align:left"><button data-a="a-lista" aria-label="Agregar">＋</button></div>
  <h3>La juntada</h3><button class="btn" data-a="compartir">Compartir con el grupo</button>
  <button class="btn sec" data-a="ruleta">🎲 Sortear quién va a comprar</button>
  <button class="btn sec" data-a="editar-j">Editar nombre, tipo o fecha</button>
  <button class="btn sec" data-a="repetir">Repetir con la misma gente</button>
  <button class="link" data-a="borrar-j">Borrar juntada</button>`;
}

// Gastos propios del mes: los personales más mi parte de cada juntada
function mios(ym) {
  const out = V.delMes(DB.personales, ym).map(x => ({ id: x.g.id, desc: x.g.desc || catN(x.g.cat), cat: x.g.cat, medio: x.g.medio, fecha: x.g.fecha, monto: x.monto, nota: x.nota, ingreso: x.g.tipo === 'ingreso' }));
  V.live(DB.juntadas).forEach(j => {
    const yo = gente(j).find(esYo); if (!yo) return;
    V.live(j.compras).forEach(c => {
      const f = c.fecha || j.fecha, m = V.partesCompra(c, j.personas)[yo.id];
      if (m && String(f).slice(0, 7) === ym) out.push({ jid: j.id, desc: descCompra(c), cat: c.cat, medio: c.pagador === yo.id ? c.medio : '', fecha: f, monto: m, nota: 'mi parte de ' + j.nombre });
    });
  });
  return out.sort((a, b) => String(b.fecha).localeCompare(a.fecha));
}
const selMes = () => `<div class="mes"><button data-a="mes" data-id="-1" aria-label="Mes anterior">‹</button><b>${mesNombre(mes)}</b><button data-a="mes" data-id="1" aria-label="Mes siguiente">›</button></div>`;
const suma = l => l.reduce((s, x) => s + x.monto, 0);

function vMios() {
  const l = mios(mes), g = l.filter(x => !x.ingreso), i = l.filter(x => x.ingreso);
  const porCat = Object.fromEntries(agrupar(g, x => x.cat, x => x.monto));
  const topes = Object.keys(DB.topes).filter(k => V.num(DB.topes[k]) > 0);
  return cabeza('Mis gastos', DB.yo || 'Personales', plata(suma(g))) + `<main>${selMes()}
  <div class="row"><div><b>Ingresos</b></div><span class="ok">${plata(suma(i))}</span></div><div class="row"><div><b>Te queda</b></div><span class="${suma(i) - suma(g) < 0 ? 'mal' : 'ok'}">${plata(suma(i) - suma(g))}</span></div>
  <label for="rapido">Carga rápida</label><div class="item"><input id="rapido" placeholder="nafta 25000" maxlength="80"><button data-a="rapido" aria-label="Guardar">＋</button></div>
  ${!DB.yo ? '<p class="aviso">Poné tu nombre en Más para que tu parte de cada juntada aparezca acá sola.</p>' : ''}
  <h3>Topes del mes</h3>${topes.map(k => { const t = V.cents(DB.topes[k]), v = porCat[k] || 0; return `<div class="barra"><div class="t"><span>${esc(catN(k))}</span><b class="${v > t ? 'mal' : ''}">${v > t ? '⚠️ ' : ''}${plata(v)} de ${plata(t)} · ${pct(v, t)}</b></div><div class="v${v > t ? ' pasado' : ''}" style="width:${Math.min(100, v * 100 / t)}%"></div></div>`; }).join('')}<button class="link" data-a="topes">Definir topes por rubro</button>
  <h3>Movimientos</h3>${l.map(x => `<button class="row" data-a="${x.jid ? 'ver-j' : 'personal'}" data-id="${x.jid || x.id}"><div><b>${catN(x.cat).split(' ')[0]} ${esc(x.desc)}</b><small>${fecha(x.fecha)}${x.medio ? ' · ' + MEDIOS[x.medio] : ''}${x.nota ? ' · ' + esc(x.nota) : ''}</small></div><span class="${x.ingreso ? 'ok' : ''}">${x.ingreso ? '+' : ''}${plata(x.monto)}</span></button>`).join('') || '<p class="vacio">Nada en este mes.</p>'}
  </main><div class="flot"><button class="btn sec" data-a="ingreso">+ Ingreso</button><button class="btn rojo" data-a="personal">+ Gasto</button></div>`;
}

function vGraficos() {
  const g = mios(mes).filter(x => !x.ingreso), total = suma(g);
  const meses = [-5, -4, -3, -2, -1, 0].map(n => V.sumaMes(mes, n));
  const vals = meses.map(m => suma(mios(m).filter(x => !x.ingreso)));
  const max = Math.max(1, ...vals);
  const js = V.live(DB.juntadas), puso = {}, nombres = {};
  js.forEach(j => Object.values(V.cuentas(j)).forEach(p => { const k = p.nombre.trim().toLowerCase(); nombres[k] = p.nombre; puso[k] = (puso[k] || 0) + p.compro; }));
  const rank = Object.entries(puso).filter(x => x[1]).sort((a, b) => b[1] - a[1]).slice(0, 8).map(([k, v]) => [nombres[k], v]);
  const totalJs = js.reduce((s, j) => s + totalJ(j), 0);
  return cabeza('Gráficos', 'Tus gastos y los del grupo') + `<main>${selMes()}
  <h3>Tus gastos por rubro</h3>${dona(agrupar(g, x => catN(x.cat), x => x.monto))}
  <h3>Últimos 6 meses</h3><div class="columnas">${vals.map(v => `<div title="${plata(v)}"><span>${v ? Math.round(v / 100).toLocaleString('es-AR', { notation: 'compact' }) : ''}</span><i style="height:${v * 85 / max}%"></i></div>`).join('')}</div><div class="ejes">${meses.map(m => `<span>${new Date(m + '-15').toLocaleDateString('es-AR', { month: 'short' })}</span>`).join('')}</div>
  <h3>Con qué pagaste</h3>${barras(agrupar(g.filter(x => x.medio), x => MEDIOS[x.medio], x => x.monto), suma(g.filter(x => x.medio)), true) || '<p class="vacio">Sin datos.</p>'}
  <h3>Quién puso más en las juntadas</h3>${rank.length ? barras(rank, totalJs, true) : '<p class="vacio">Sin datos.</p>'}</main>`;
}

function vMas() {
  return cabeza('Más', 'Ajustes y respaldo') + `<main>
  <label for="yo">Tu nombre, tal como figura en las juntadas</label><input id="yo" data-c="yo" value="${esc(DB.yo)}" maxlength="40">
  <h3>Respaldo</h3><p>Los datos quedan en este celular. Bajá un respaldo de vez en cuando. Las fotos de tickets no van en el respaldo.</p>
  <button class="btn" data-a="exportar">Bajar respaldo</button><label for="archivo">Restaurar un respaldo (se suma a lo que ya hay)</label><input type="file" id="archivo" data-c="importar" accept=".json,application/json">
  <h3>Clave para abrir la app</h3><p>Evita que otro la mire desde tu celular. No cifra los datos.</p>
  <button class="btn sec" data-a="clave">${DB.pin ? 'Quitar la clave' : 'Poner una clave'}</button></main>`;
}

// ── formularios ────────────────────────────────────────
function pintarHoja() {
  const { tipo, d } = hoja, j = ver.jid && J(ver.jid);
  const [titulo, cuerpo] = FORMS[tipo](d, j);
  const y = $('#hoja').scrollTop;
  $('#hoja').innerHTML = `<h2>${titulo}<button data-a="cerrar" aria-label="Cerrar">×</button></h2>${cuerpo}`;
  $('#velo').classList.add('on'); $('#hoja').scrollTop = y;
  if (tipo === 'compra') { previa(); mostrarFoto(d.id); }
}
const campo = (f, t, v, extra) => `<label>${t}<input data-f="${f}" value="${esc(v)}" ${extra || ''}></label>`;
const lista = (f, t, obj, v) => `<label>${t}<select data-f="${f}">${opciones(obj, v)}</select></label>`;
const pie = (borrar) => `<p class="err" id="err"></p><button class="btn rojo" data-a="ok">Guardar</button>${borrar ? '<button class="link" data-a="borrar">Borrar</button>' : ''}`;
const personasObj = j => Object.fromEntries(gente(j).map(p => [p.id, p.nombre]));

const FORMS = {
  juntada: d => [d.id ? 'Editar juntada' : 'Nueva juntada', campo('nombre', 'Nombre', d.nombre, 'placeholder="Asado del viernes" maxlength="60"') + lista('tipo', 'Tipo', TIPOS, d.tipo) + campo('fecha', 'Fecha', d.fecha, 'type="date"')
    + (d.id ? '' : campo('gente', 'Quiénes van (separados por coma)', d.gente, 'placeholder="Fer, Juan, Pedro"')) + pie()],
  persona: d => [d.id ? 'Editar persona' : 'Agregar personas', campo('nombre', d.id ? 'Nombre' : 'Nombres (separados por coma)', d.nombre, 'maxlength="400"')
    + (d.id ? campo('alias', 'Alias o CVU para transferirle', d.alias, 'maxlength="60"') + campo('peso', 'Porciones (pareja = 2, nene = 0,5)', d.peso, 'inputmode="decimal"')
      + `<label class="check"><input type="checkbox" data-f="invitado"${d.invitado ? ' checked' : ''}>Invitado: no paga, su parte la cubren los demás</label>` : '') + pie(d.id)],
  compra: (d, j) => [d.id && !d.nuevo ? 'Editar gasto' : 'Nuevo gasto',
    lista('pagador', 'Quién pagó', Object.assign({ '': 'Elegí…' }, personasObj(j)), d.pagador)
    + `<label>Qué compró y cuánto</label>${d.items.map((it, i) => `<div class="item"><input data-f="items.${i}.n" value="${esc(it.n)}" placeholder="${i ? 'Leña' : 'Hielo'}" maxlength="60" aria-label="Qué"><input data-f="items.${i}.m" value="${esc(it.m)}" placeholder="$" inputmode="decimal" aria-label="Monto"><button data-a="menos" data-id="${i}" aria-label="Quitar ítem">×</button></div>`).join('')}<button class="link" data-a="mas-item">+ Otro ítem</button>`
    + '<div class="par">' + lista('cat', 'Rubro', CATS, d.cat) + lista('medio', 'Medio de pago', MEDIOS, d.medio) + '</div>'
    + (d.medio === 'credito' ? campo('cuotas', 'Cuotas', d.cuotas, 'inputmode="numeric"') : '')
    + '<div class="par">' + lista('moneda', 'Moneda', Object.fromEntries(MONEDAS.map(m => [m, m])), d.moneda) + campo('fecha', 'Fecha', d.fecha, 'type="date"') + '</div>'
    + (d.moneda !== 'ARS' ? campo('cot', 'Cuántos pesos tomás por cada ' + d.moneda, d.cot, 'inputmode="decimal"') : '')
    + `<label>Cómo se divide</label>${chips('modo', Object.entries(MODOS), m => m === d.modo)}<div style="margin-top:10px">`
    + (d.modo === 'igual' ? chips('entre', gente(j).map(p => [p.id, p.nombre]), id => d.entre.includes(id))
      : gente(j).map(p => `<div class="parte"><span>${esc(p.nombre)}</span><input data-f="partes.${p.id}" value="${esc(d.partes[p.id] || '')}" inputmode="decimal" placeholder="${d.modo === 'porcentaje' ? '%' : d.modo === 'monto' ? '$' : 'porciones'}" aria-label="Parte de ${esc(p.nombre)}"></div>`).join(''))
    + '</div><div class="aviso" id="previa"></div>'
    + `<label>Foto del ticket (queda solo en este celular)<input type="file" accept="image/*" data-c="foto"></label><div id="foto"></div>` + pie(!d.nuevo)],
  mov: (d, j) => [d.tipo === 'anticipo' ? 'Anticipo de plata' : 'Pago entre ustedes',
    (d.tipo === 'anticipo' ? '<p>Plata que alguien entrega antes de las compras. Después cargás lo que se compró como un gasto y la app muestra la diferencia.</p>' : '')
    + (d.nuevo && d.tipo === 'anticipo' ? `<label>Quién entrega (podés marcar varios, el monto es por cada uno)</label>${chips('de', gente(j).map(p => [p.id, p.nombre]), id => d.des.includes(id))}` : lista('de', 'Quién entrega', personasObj(j), d.de))
    + lista('a', 'Quién recibe', Object.assign({ '': 'Elegí…' }, personasObj(j)), d.a) + campo('monto', 'Monto', d.monto, 'inputmode="decimal" placeholder="15.000"')
    + '<div class="par">' + lista('medio', 'Medio de pago', MEDIOS, d.medio) + campo('fecha', 'Fecha', d.fecha, 'type="date"') + '</div>' + campo('nota', 'Nota', d.nota, 'maxlength="80"')
    + (d.tipo === 'pago' ? `<label class="check"><input type="checkbox" data-f="confirmado"${d.confirmado ? ' checked' : ''}>Quien recibe confirmó que le llegó</label>` : '') + pie(!d.nuevo)],
  personal: d => [d.tipo === 'ingreso' ? 'Ingreso' : 'Gasto personal', campo('monto', 'Monto', d.monto, 'inputmode="decimal"') + campo('desc', 'Detalle', d.desc, 'maxlength="80"')
    + '<div class="par">' + lista('cat', 'Rubro', d.tipo === 'ingreso' ? INGRESOS : CATS, d.cat) + lista('medio', 'Medio', MEDIOS, d.medio) + '</div>'
    + campo('fecha', 'Fecha', d.fecha, 'type="date"') + (d.medio === 'credito' && !d.fijo ? campo('cuotas', 'Cuotas (se reparten mes a mes)', d.cuotas, 'inputmode="numeric"') : '')
    + `<label class="check"><input type="checkbox" data-f="fijo"${d.fijo ? ' checked' : ''}>Se repite todos los meses</label>` + (d.fijo && !d.nuevo ? campo('hasta', 'Último mes (si ya lo diste de baja)', d.hasta, 'type="month"') : '') + pie(!d.nuevo)],
  topes: d => ['Topes por rubro', '<p>Dejá vacío lo que no querés controlar.</p>' + Object.entries(CATS).map(([k, t]) => `<div class="parte"><span>${t}</span><input data-f="${k}" value="${esc(d[k] || '')}" inputmode="decimal" aria-label="Tope ${t}"></div>`).join('') + pie()],
  compartir: d => ['Compartir', `<p>${nube() ? 'Quien abra el link carga sus gastos y todos ven los cambios.' : 'Mandá el link al grupo. Cada uno lo abre, carga lo suyo y te devuelve el link con el mismo botón. Al abrirlo se suma a tu juntada sin duplicar. No se actualiza solo.'}</p>
    <button class="btn rojo" data-a="link-wa">Mandar link por WhatsApp</button><button class="btn sec" data-a="link-copiar">Copiar link</button>`]
};

function previa() {
  const d = hoja.d, j = J(ver.jid), total = V.totalCompra(d);
  const partes = V.partesCompra(d, j.personas);
  const e = V.errorCompra(d, j.personas);
  $('#previa').innerHTML = `<b>Total ${plata(total)}</b>${Object.keys(partes).length ? '<br>' + Object.entries(partes).map(([id, v]) => `${esc(nom(j, id))}: ${plata(v)} (${pct(v, total)})`).join('<br>') : ''}${total && e ? `<br><span class="mal">${esc(e)}</span>` : ''}`;
}

function nuevaCompra(j) {
  return { id: uid(), nuevo: true, pagador: '', items: [{ n: '', m: '' }], cat: 'comida', medio: 'efectivo', cuotas: 1, moneda: 'ARS', cot: '', modo: 'igual', entre: gente(j).map(p => p.id), partes: {}, fecha: j.fecha > hoy() ? j.fecha : hoy() };
}
const copia = o => JSON.parse(JSON.stringify(o));
function poner(arr, obj) { sello(obj); const i = arr.findIndex(x => x.id === obj.id); if (i < 0) arr.push(obj); else arr[i] = obj; }
function hecho(j, msg) { if (j) sello(j); guardar(); cerrar(); render(); toast(msg || 'Guardado'); if (j) sincronizar(j.id); }
const error = t => { $('#err').textContent = t; };

function personasNuevas(j, texto) {
  const hay = new Set(gente(j).map(p => p.nombre.toLowerCase()));
  String(texto || '').split(',').map(s => s.trim().slice(0, 40)).filter(Boolean).forEach((nombre, i) => {
    if (hay.has(nombre.toLowerCase())) return;
    hay.add(nombre.toLowerCase());
    const previa = V.live(DB.juntadas).flatMap(gente).find(p => p.nombre.toLowerCase() === nombre.toLowerCase() && p.alias);
    j.personas.push(sello({ id: uid(), nombre, alias: previa ? previa.alias : '', peso: 1, n: Date.now() + i }));
  });
}

const OK = {
  juntada(d) {
    if (!d.nombre.trim()) return error('Ponele un nombre');
    let j = d.id && J(d.id);
    if (!j) { j = { id: uid(), personas: [], compras: [], movs: [], lista: [] }; DB.juntadas.push(j); personasNuevas(j, d.gente); }
    Object.assign(j, { nombre: d.nombre.trim(), tipo: d.tipo, fecha: d.fecha || hoy() });
    sello(j); guardar(); hoja = null; $('#velo').classList.remove('on');
    ir({ jid: j.id, sub: 'compras' }, true); sincronizar(j.id);
  },
  persona(d, j) {
    if (!d.nombre.trim()) return error('Falta el nombre');
    if (!d.id) personasNuevas(j, d.nombre);
    else {
      if (gente(j).some(p => p.id !== d.id && p.nombre.toLowerCase() === d.nombre.trim().toLowerCase())) return error('Ya hay alguien con ese nombre');
      poner(j.personas, Object.assign({}, d, { nombre: d.nombre.trim() }));
    }
    hecho(j);
  },
  compra(d, j) {
    const c = copia(d); delete c.nuevo;
    c.items = c.items.filter(i => i.n.trim() || V.cents(i.m));
    if (c.items.some(i => V.cents(i.m) <= 0)) return error('Cada ítem necesita un monto mayor a cero');
    const e = V.errorCompra(c, j.personas); if (e) return error(e);
    c.cuotas = c.medio === 'credito' ? Math.max(1, Math.round(V.num(c.cuotas))) : 1;
    poner(j.compras, c); hecho(j, 'Gasto guardado');
  },
  mov(d, j) {
    const des = d.nuevo && d.tipo === 'anticipo' ? d.des : [d.de];
    if (V.cents(d.monto) <= 0) return error('Poné el monto');
    if (!d.a) return error('Elegí quién recibe');
    const validos = des.filter(x => x && x !== d.a);
    if (!validos.length) return error('Quien entrega y quien recibe tienen que ser distintos');
    validos.forEach((de, i) => { const m = copia(d); delete m.nuevo; delete m.des; m.de = de; if (i) m.id = uid(); poner(j.movs, m); });
    hecho(j, d.tipo === 'anticipo' ? 'Anticipo anotado' : 'Pago anotado');
  },
  personal(d) {
    if (V.cents(d.monto) <= 0) return error('Poné el monto');
    const g = copia(d); delete g.nuevo; g.cuotas = g.medio === 'credito' && !g.fijo ? Math.max(1, Math.round(V.num(g.cuotas))) : 1;
    poner(DB.personales, g); mes = g.fecha.slice(0, 7); hecho();
  },
  topes(d) { DB.topes = {}; Object.keys(d).forEach(k => { if (V.num(d[k]) > 0) DB.topes[k] = d[k]; }); hecho(); }
};

const COLECCION = { persona: 'personas', compra: 'compras', mov: 'movs' };
function borrar() {
  const { tipo, d } = hoja, j = ver.jid && J(ver.jid);
  if (tipo === 'persona' && (V.live(j.compras).some(c => c.pagador === d.id || V.partesCompra(c, j.personas)[d.id]) || V.live(j.movs).some(m => m.de === d.id || m.a === d.id)))
    return error('Tiene gastos o pagos cargados. Cambiá esos primero.');
  if (!confirm('¿Borrar?')) return;
  const arr = tipo === 'personal' ? DB.personales : j[COLECCION[tipo]];
  const x = arr.find(v => v.id === d.id); if (x) { x.del = true; sello(x); }
  hecho(tipo === 'personal' ? null : j, 'Borrado');
}

// ── compartir, exportar ────────────────────────────────
function reporte(j) {
  let t = `*${j.nombre}* (${fecha(j.fecha)})\nTotal: ${plata(totalJ(j))}\n\n*Gastos*\n`;
  V.live(j.compras).forEach(c => { t += `• ${(c.items || []).map(i => (i.n || descCompra(c)) + ' ' + plata(Math.round(V.cents(i.m) * (c.moneda === 'ARS' ? 1 : V.num(c.cot))))).join(' + ')} (pagó ${nom(j, c.pagador)}, ${MEDIOS[c.medio]})\n`; });
  t += '\n*Cuenta de cada uno*\n';
  Object.values(V.cuentas(j)).forEach(p => {
    const [txt, val] = resultado(p.saldo);
    t += `${p.nombre}: compró ${plata(p.compro)}${p.recibioTotal ? ', le dieron ' + plata(p.recibioTotal) : ''}${p.dioTotal ? ', entregó ' + plata(p.dioTotal) : ''}, le toca ${plata(p.leToca)}. ${txt}${p.saldo ? ' ' + val : ''}\n`;
  });
  const pagos = pagosDe(j);
  if (pagos.length) {
    t += '\n*Para quedar a mano*\n';
    pagos.forEach(p => { const a = (j.personas.find(x => x.id === p.a) || {}).alias; t += `${nom(j, p.de)} → ${nom(j, p.a)}: ${plata(p.monto)}${a ? ' (alias ' + a + ')' : ''}\n`; });
  }
  return t;
}
const whatsapp = t => window.open('https://wa.me/?text=' + encodeURIComponent(t), '_blank', 'noopener');
function copiar(t) { (navigator.clipboard ? navigator.clipboard.writeText(t) : Promise.reject()).then(() => toast('Copiado'), () => prompt('Copialo:', t)); }
function bajar(nombre, texto, tipo) {
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([texto], { type: tipo })); a.download = nombre;
  document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}
function csv(j) {
  const celda = v => { let s = String(v); if (/^[=+\-@]/.test(s) && !/^-?[\d,]+$/.test(s)) s = "'" + s; return '"' + s.replace(/"/g, '""') + '"'; };
  const n = c => (c / 100).toFixed(2).replace('.', ',');
  const f = [['GASTOS'], ['Fecha', 'Ítem', 'Rubro', 'Pagó', 'Medio', 'Pesos']];
  V.live(j.compras).forEach(c => (c.items || []).forEach(i => f.push([fecha(c.fecha), i.n || descCompra(c), catN(c.cat).replace(/^\S+ /, ''), nom(j, c.pagador), MEDIOS[c.medio], n(Math.round(V.cents(i.m) * (c.moneda === 'ARS' ? 1 : V.num(c.cot))))])));
  f.push([], ['ANTICIPOS Y PAGOS'], ['Fecha', 'Tipo', 'Entrega', 'Recibe', 'Medio', 'Pesos']);
  V.live(j.movs).forEach(m => f.push([fecha(m.fecha), m.tipo, nom(j, m.de), nom(j, m.a), MEDIOS[m.medio], n(V.cents(m.monto))]));
  f.push([], ['CUENTAS'], ['Persona', 'Compró', 'Entregó', 'Le dieron', 'Le toca', 'Saldo (+ cobra, - debe)']);
  Object.values(V.cuentas(j)).forEach(p => f.push([p.nombre, n(p.compro), n(p.dioTotal), n(p.recibioTotal), n(p.leToca), n(p.saldo)]));
  bajar('vaquita-' + j.nombre.replace(/[^\p{L}\p{N}]+/gu, '-') + '.csv', '﻿' + f.map(r => r.map(celda).join(';')).join('\r\n'), 'text/csv');
}

// Todo lo que llega de afuera (link, respaldo, nube) se limpia antes de usarlo
function limpiar(o) {
  const id = v => /^[a-z0-9]{1,40}$/i.test(v) ? String(v) : '';
  const txt = (v, n) => String(v == null ? '' : v).slice(0, n || 80);
  const f = v => /^\d{4}-\d{2}-\d{2}$/.test(v) ? v : hoy();
  const de = (v, obj, def) => Object.prototype.hasOwnProperty.call(obj, v) ? v : def;
  const base = x => ({ id: id(x.id), u: +x.u || 0, n: +x.n || 0, del: !!x.del });
  const arr = (a, fn) => (Array.isArray(a) ? a : []).slice(0, 2000).filter(x => x && id(x.id)).map(x => Object.assign(base(x), fn(x)));
  if (!o || !id(o.id)) return null;
  const j = Object.assign(base(o), {
    nombre: txt(o.nombre, 60), tipo: de(o.tipo, TIPOS, 'otro'), fecha: f(o.fecha),
    personas: arr(o.personas, p => ({ nombre: txt(p.nombre, 40), alias: txt(p.alias, 60), peso: V.num(p.peso) || 1, invitado: !!p.invitado })),
    compras: arr(o.compras, c => ({
      desc: txt(c.desc), cat: de(c.cat, CATS, 'otro'), medio: de(c.medio, MEDIOS, 'otro'), cuotas: Math.round(V.num(c.cuotas)) || 1,
      moneda: MONEDAS.includes(c.moneda) ? c.moneda : 'ARS', cot: V.num(c.cot) || '', modo: de(c.modo, MODOS, 'igual'), pagador: id(c.pagador), fecha: f(c.fecha),
      items: (Array.isArray(c.items) ? c.items : []).slice(0, 100).map(i => ({ n: txt(i && i.n, 60), m: txt(i && i.m, 20) })),
      entre: (Array.isArray(c.entre) ? c.entre : []).map(id).filter(Boolean),
      partes: Object.fromEntries(Object.entries(c.partes || {}).filter(([k]) => id(k)).map(([k, v]) => [k, txt(v, 20)]))
    })),
    movs: arr(o.movs, m => ({ tipo: m.tipo === 'anticipo' ? 'anticipo' : 'pago', de: id(m.de), a: id(m.a), monto: txt(m.monto, 20), medio: de(m.medio, MEDIOS, 'otro'), fecha: f(m.fecha), nota: txt(m.nota), confirmado: !!m.confirmado })),
    lista: arr(o.lista, x => ({ que: txt(x.que, 60), quien: txt(x.quien, 40), listo: !!x.listo }))
  });
  if (o.nube && id(o.nube.clave)) j.nube = { clave: id(o.nube.clave) };
  return j;
}
function sumar(j) {
  const i = DB.juntadas.findIndex(x => x.id === j.id);
  if (i < 0) DB.juntadas.push(j); else DB.juntadas[i] = V.unir(DB.juntadas[i], j);
}

const b64 = bytes => { let s = ''; bytes.forEach(b => s += String.fromCharCode(b)); return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); };
const deb64 = s => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));
const pasar = (bytes, S) => new Response(new Blob([bytes]).stream().pipeThrough(new S('deflate-raw'))).arrayBuffer().then(b => new Uint8Array(b));
async function enlace(j) {
  if (nube() && !j.nube) { j.nube = { clave: uid() + uid() }; sello(j); guardar(); }
  if (nube()) await sincronizar(j.id);
  const bytes = new TextEncoder().encode(JSON.stringify(J(j.id)));
  const dato = window.CompressionStream ? 'z.' + b64(await pasar(bytes, CompressionStream)) : 'p.' + b64(bytes);
  return location.origin + location.pathname + '#j=' + dato;
}
async function recibir() {
  const m = location.hash.match(/^#j=([zp])\.([\w-]+)$/);
  if (!m) return;
  history.replaceState({ ver }, '', location.pathname + location.search);
  try {
    let bytes = deb64(m[2]);
    if (m[1] === 'z') bytes = await pasar(bytes, DecompressionStream);
    const j = limpiar(JSON.parse(new TextDecoder().decode(bytes)));
    if (!j) throw new Error('vacía');
    sumar(j); guardar(); ir({ tab: 'juntadas', jid: j.id, sub: 'compras' }, true);
    toast('Juntada recibida'); sincronizar(j.id);
  } catch (e) { toast('⚠️ El link está incompleto o dañado'); }
}

// ── nube (opcional, ver config.js y nube.sql) ──────────
const nube = () => window.VQ_NUBE && window.VQ_NUBE.url && window.VQ_NUBE.key ? window.VQ_NUBE : null;
async function rpc(fn, args) {
  const n = nube();
  const r = await fetch(n.url + '/rest/v1/rpc/' + fn, { method: 'POST', headers: { apikey: n.key, Authorization: 'Bearer ' + n.key, 'Content-Type': 'application/json' }, body: JSON.stringify(args) });
  if (!r.ok) throw new Error(r.status);
  return r.json();
}
let sincronizando = false;
async function sincronizar(jid) {
  let j = J(jid) || DB.juntadas.find(x => x.id === jid);
  if (!nube() || !j || !j.nube || sincronizando) return;
  sincronizando = true;
  try {
    for (let intento = 0; intento < 4; intento++) {
      const remoto = await rpc('vq_leer', { p_id: j.id, p_clave: j.nube.clave });
      j = DB.juntadas.find(x => x.id === jid);
      const antes = JSON.stringify(j);
      const otro = remoto && limpiar(remoto.data);
      if (otro) { sumar(otro); j = DB.juntadas.find(x => x.id === jid); }
      if (JSON.stringify(j) !== antes) { guardar(); if (!hoja) render(); }
      if (otro && JSON.stringify(V.unir(otro, limpiar(j))) === JSON.stringify(V.unir(otro, otro))) break;
      if (await rpc('vq_guardar', { p_id: j.id, p_clave: j.nube.clave, p_data: limpiar(j), p_version: remoto ? remoto.version : 0 })) break;
    }
  } catch (e) { /* sin señal: queda en el celular y se reintenta */ }
  sincronizando = false;
}
setInterval(() => { if (ver.jid && !document.hidden) sincronizar(ver.jid); }, 8000);

// ── fotos de tickets (IndexedDB) ───────────────────────
function fotos(modo, fn) {
  return new Promise((ok, mal) => {
    const r = indexedDB.open('vq-fotos', 1);
    r.onupgradeneeded = () => r.result.createObjectStore('f');
    r.onerror = () => mal(r.error);
    r.onsuccess = () => { const t = r.result.transaction('f', modo), q = fn(t.objectStore('f')); t.oncomplete = () => ok(q.result); t.onerror = () => mal(t.error); };
  });
}
function mostrarFoto(id) {
  fotos('readonly', s => s.get(id)).then(blob => {
    const caja = $('#foto'); if (!blob || !caja) return;
    const img = new Image(); img.src = URL.createObjectURL(blob); img.alt = 'Ticket'; img.style.width = '100%'; img.style.marginTop = '8px';
    caja.replaceChildren(img);
  }).catch(() => {});
}
async function guardarFoto(id, file) {
  try {
    const bm = await createImageBitmap(file), k = Math.min(1, 1400 / Math.max(bm.width, bm.height));
    const c = document.createElement('canvas'); c.width = bm.width * k; c.height = bm.height * k;
    c.getContext('2d').drawImage(bm, 0, 0, c.width, c.height);
    const blob = await new Promise(ok => c.toBlob(ok, 'image/jpeg', .75));
    await fotos('readwrite', s => s.put(blob, id)); mostrarFoto(id);
  } catch (e) { toast('⚠️ No se pudo guardar la foto'); }
}

// ── eventos ────────────────────────────────────────────
const hash = async t => b64(new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(t))));
const ACC = {
  tab: id => ir({ tab: id, jid: null }),
  'ver-j': id => ir({ jid: id, sub: 'compras' }),
  volver: () => ir({ jid: null }),
  sub: id => ir({ sub: id }, true),
  'nueva-j': () => abrir('juntada', { nombre: '', tipo: 'asado', fecha: hoy(), gente: DB.yo }),
  'editar-j': () => abrir('juntada', copia(J(ver.jid))),
  persona: id => abrir('persona', id ? copia(J(ver.jid).personas.find(p => p.id === id)) : { nombre: '' }),
  compra: id => { const j = J(ver.jid); if (!gente(j).length) return abrir('persona', { nombre: '' }); abrir('compra', id ? Object.assign(nuevaCompra(j), { nuevo: false }, copia(j.compras.find(c => c.id === id))) : nuevaCompra(j)); },
  anticipo: () => abrir('mov', { id: uid(), nuevo: true, tipo: 'anticipo', des: [], de: '', a: '', monto: '', medio: 'efectivo', fecha: hoy(), nota: '' }),
  pago: () => abrir('mov', { id: uid(), nuevo: true, tipo: 'pago', de: gente(J(ver.jid))[0] && gente(J(ver.jid))[0].id, a: '', monto: '', medio: 'transferencia', fecha: hoy(), nota: '' }),
  mov: id => abrir('mov', copia(J(ver.jid).movs.find(m => m.id === id))),
  pagado: i => { const p = pagosDe(J(ver.jid))[+i]; abrir('mov', { id: uid(), nuevo: true, tipo: 'pago', de: p.de, a: p.a, monto: String(p.monto / 100).replace('.', ','), medio: 'transferencia', fecha: hoy(), nota: '' }); },
  copiar: id => copiar(J(ver.jid).personas.find(p => p.id === id).alias),
  enviar: () => whatsapp(reporte(J(ver.jid))),
  csv: () => csv(J(ver.jid)),
  pdf: () => window.print(),
  compartir: () => abrir('compartir'),
  'link-wa': async () => whatsapp(`Cargá lo tuyo en "${J(ver.jid).nombre}": ${await enlace(J(ver.jid))}`),
  'link-copiar': async () => copiar(await enlace(J(ver.jid))),
  ruleta: () => { const g = gente(J(ver.jid)); if (g.length) alert('🎲 Va a comprar: ' + g[crypto.getRandomValues(new Uint32Array(1))[0] % g.length].nombre); },
  'a-lista': () => { const j = J(ver.jid), que = $('#l-que').value.trim(); if (!que) return; j.lista.push(sello({ id: uid(), que, quien: $('#l-quien').value.trim() })); sello(j); guardar(); render(); sincronizar(j.id); },
  'quitar-lista': id => { const j = J(ver.jid), x = j.lista.find(v => v.id === id); x.del = true; sello(x); guardar(); render(); sincronizar(j.id); },
  repetir: () => { const o = J(ver.jid), j = { id: uid(), nombre: o.nombre, tipo: o.tipo, fecha: hoy(), personas: [], compras: [], movs: [], lista: [] }; gente(o).forEach((p, i) => j.personas.push(sello(Object.assign({}, p, { id: uid(), invitado: false, n: Date.now() + i })))); DB.juntadas.push(sello(j)); guardar(); ir({ jid: j.id, sub: 'compras' }); toast('Nueva juntada con la misma gente'); },
  'borrar-j': () => { const j = J(ver.jid); if (!confirm('¿Borrar "' + j.nombre + '" con todos sus gastos?')) return; j.del = true; sello(j); guardar(); ir({ jid: null }, true); sincronizar(j.id); },
  mes: n => { mes = V.sumaMes(mes, +n); render(); },
  personal: id => abrir('personal', id ? copia(DB.personales.find(x => x.id === id)) : { id: uid(), nuevo: true, tipo: 'gasto', monto: '', desc: '', cat: 'otro', medio: 'efectivo', fecha: hoy(), cuotas: 1 }),
  ingreso: () => abrir('personal', { id: uid(), nuevo: true, tipo: 'ingreso', monto: '', desc: '', cat: 'sueldo', medio: 'transferencia', fecha: hoy(), cuotas: 1 }),
  rapido: () => {
    const m = $('#rapido').value.trim().match(/^(.*?)\s*\$?\s*([\d.,]+)$/);
    if (!m || V.cents(m[2]) <= 0) return toast('Escribí el detalle y el monto, por ejemplo: nafta 25000');
    const desc = m[1].trim(), plano = s => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
    const cat = desc && Object.keys(CATS).find(k => plano(CATS[k]).includes(plano(desc.split(' ')[0]))) || 'otro';
    DB.personales.push(sello({ id: uid(), tipo: 'gasto', monto: m[2], desc, cat, medio: 'efectivo', fecha: hoy(), cuotas: 1 }));
    mes = hoy().slice(0, 7); guardar(); render(); toast('Anotado en ' + catN(cat));
  },
  topes: () => abrir('topes', copia(DB.topes)),
  exportar: () => bajar('vaquita-respaldo-' + hoy() + '.json', JSON.stringify(Object.assign({}, DB, { pin: '' })), 'application/json'),
  clave: async () => {
    if (DB.pin) { if (confirm('¿Quitar la clave?')) DB.pin = ''; }
    else { const p = prompt('Elegí una clave de 4 o más caracteres'); if (!p) return; if (p.length < 4) return toast('Muy corta'); DB.pin = await hash(p); }
    guardar(); render();
  },
  destrabar: async () => { if (await hash($('#traba-pin').value) === DB.pin) { $('#traba').classList.remove('on'); sessionStorage.setItem('vq_abierta', '1'); } else toast('Clave incorrecta'); },
  olvide: () => { if (confirm('Se quita la clave de este celular. Tus datos no se borran. ¿Seguir?')) { DB.pin = ''; guardar(); $('#traba').classList.remove('on'); } },
  cerrar,
  ok: () => OK[hoja.tipo](hoja.d, ver.jid && J(ver.jid)),
  borrar,
  'mas-item': () => { hoja.d.items.push({ n: '', m: '' }); pintarHoja(); },
  menos: i => { if (hoja.d.items.length > 1) hoja.d.items.splice(+i, 1); else hoja.d.items[0] = { n: '', m: '' }; pintarHoja(); },
  modo: m => { const d = hoja.d; if (d.modo === m) return; d.modo = m; d.partes = {}; if (m === 'porciones') d.entre.forEach(id => { d.partes[id] = '1'; }); pintarHoja(); },
  entre: id => { const e = hoja.d.entre, i = e.indexOf(id); if (i < 0) e.push(id); else e.splice(i, 1); pintarHoja(); },
  de: id => { const e = hoja.d.des, i = e.indexOf(id); if (i < 0) e.push(id); else e.splice(i, 1); pintarHoja(); }
};
document.addEventListener('click', e => {
  const b = e.target.closest('[data-a]');
  if (b) ACC[b.dataset.a](b.dataset.id);
  else if (e.target.id === 'velo') cerrar();
});
document.addEventListener('input', e => {
  const f = e.target.dataset.f;
  if (!f || !hoja) return;
  const ruta = f.split('.'), ultimo = ruta.pop();
  const obj = ruta.reduce((o, k) => o[k], hoja.d);
  obj[ultimo] = e.target.type === 'checkbox' ? e.target.checked : e.target.value;
  if (hoja.tipo === 'compra') previa();
});
document.addEventListener('change', e => {
  const t = e.target, c = t.dataset.c;
  if (hoja && ['medio', 'moneda', 'fijo'].includes(t.dataset.f)) pintarHoja();
  if (c === 'yo') { DB.yo = t.value.trim(); guardar(); }
  if (c === 'foto' && t.files[0]) guardarFoto(hoja.d.id, t.files[0]);
  if (c === 'lista') { const j = J(ver.jid), x = j.lista.find(v => v.id === t.dataset.id); x.listo = t.checked; sello(x); guardar(); sincronizar(j.id); }
  if (c === 'importar' && t.files[0]) t.files[0].text().then(txt => {
    const o = JSON.parse(txt);
    (o.juntadas || []).map(limpiar).filter(Boolean).forEach(sumar);
    const ids = new Set(DB.personales.map(x => x.id));
    (o.personales || []).filter(x => x && /^[a-z0-9]+$/i.test(x.id) && !ids.has(x.id)).forEach(x => DB.personales.push(Object.assign({}, x, { medio: MEDIOS[x.medio] ? x.medio : 'otro', cat: CATS[x.cat] || INGRESOS[x.cat] ? x.cat : 'otro', fecha: /^\d{4}-\d{2}-\d{2}$/.test(x.fecha) ? x.fecha : hoy() })));
    DB.yo = DB.yo || String(o.yo || '').slice(0, 40);
    Object.keys(CATS).forEach(k => { if (o.topes && o.topes[k] && !DB.topes[k]) DB.topes[k] = String(o.topes[k]); });
    guardar(); render(); toast('Respaldo restaurado');
  }).catch(() => toast('⚠️ Ese archivo no es un respaldo de Vaquita'));
});
window.addEventListener('hashchange', recibir);

history.replaceState({ ver }, '');
render();
if (DB.pin && !sessionStorage.getItem('vq_abierta')) $('#traba').classList.add('on');
recibir();

if ('serviceWorker' in navigator) {
  const habia = !!navigator.serviceWorker.controller;
  navigator.serviceWorker.register('sw.js').then(reg => {
    const avisar = w => toast('Hay una versión nueva', 'Actualizar', () => w.postMessage({ type: 'SKIP_WAITING' }));
    if (reg.waiting && habia) avisar(reg.waiting);
    reg.addEventListener('updatefound', () => { const w = reg.installing; w.addEventListener('statechange', () => { if (w.state === 'installed' && navigator.serviceWorker.controller) avisar(w); }); });
  }).catch(() => {});
  navigator.serviceWorker.addEventListener('controllerchange', () => { if (habia) location.reload(); });
}
})();
