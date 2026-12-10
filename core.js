// Cuentas de Vaquita. Todo en centavos enteros para que las sumas cierren exactas.
(function (root) {
  'use strict';

  // "28.000" = 28000 · "1.500,50" = 1500.5 · "12,5" = 12.5
  function num(v) {
    if (typeof v === 'number') return isFinite(v) ? v : 0;
    let s = String(v == null ? '' : v).replace(/[^\d.,-]/g, '');
    if (s.includes(',')) s = s.replace(/\./g, '').replace(',', '.');
    else if (/^-?\d{1,3}(\.\d{3})+$/.test(s)) s = s.replace(/\./g, '');
    const n = parseFloat(s);
    return isFinite(n) ? n : 0;
  }
  const cents = v => Math.round(num(v) * 100);
  const live = arr => (arr || []).filter(x => !x.del);

  // Reparte total según pesos; los centavos sueltos van a los restos más grandes.
  function alloc(total, pesos) {
    const ids = Object.keys(pesos).filter(k => pesos[k] > 0);
    const suma = ids.reduce((s, k) => s + pesos[k], 0);
    const out = {};
    if (!suma) return out;
    const restos = ids.map(k => {
      const exacto = total * pesos[k] / suma;
      out[k] = Math.floor(exacto);
      return [k, exacto - out[k]];
    }).sort((a, b) => b[1] - a[1]);
    let falta = total - ids.reduce((s, k) => s + out[k], 0);
    for (let i = 0; falta > 0; i++, falta--) out[restos[i % restos.length][0]]++;
    return out;
  }

  const cotiz = c => c.moneda && c.moneda !== 'ARS' ? num(c.cot) : 1;
  const subtotal = c => (c.items || []).reduce((s, i) => s + cents(i.m), 0);
  const totalCompra = c => Math.round(subtotal(c) * cotiz(c));

  // Cuánto le toca a cada uno de una compra
  function partesCompra(c, personas) {
    const gente = live(personas);
    const existe = new Set(gente.map(p => p.id));
    const modo = c.modo || 'igual';
    let pesos = {};
    if (modo === 'igual') {
      let entre = gente.filter(p => (c.entre || []).includes(p.id));
      const pagan = entre.filter(p => !p.invitado);
      if (pagan.length) entre = pagan; // la parte del invitado se divide entre el resto
      entre.forEach(p => { pesos[p.id] = num(p.peso) > 0 ? num(p.peso) : 1; });
    } else {
      Object.keys(c.partes || {}).forEach(id => { if (existe.has(id)) pesos[id] = num(c.partes[id]); });
    }
    return alloc(totalCompra(c), pesos);
  }

  // Devuelve un texto si la compra no se puede guardar así
  function errorCompra(c, personas) {
    if (subtotal(c) <= 0) return 'Cargá al menos un ítem con su monto';
    if (!c.pagador) return 'Elegí quién pagó';
    if (c.moneda !== 'ARS' && num(c.cot) <= 0) return 'Poné a cuánto tomás cada ' + c.moneda;
    const v = Object.values(c.partes || {}).map(num);
    if (v.some(x => x < 0)) return 'No puede haber partes negativas';
    const suma = v.reduce((a, b) => a + b, 0);
    if (c.modo === 'porcentaje' && Math.abs(suma - 100) > 0.01) return 'Los porcentajes suman ' + +suma.toFixed(2) + '%, tienen que sumar 100%';
    if (c.modo === 'monto' && Math.abs(Math.round(suma * 100) - subtotal(c)) > 0) {
      const dif = (subtotal(c) - Math.round(suma * 100)) / 100;
      return dif > 0 ? 'Falta repartir ' + dif.toLocaleString('es-AR') : 'Repartiste ' + (-dif).toLocaleString('es-AR') + ' de más';
    }
    if (!Object.keys(partesCompra(c, personas)).length) return 'Elegí entre quiénes se divide';
    return '';
  }

  // Extracto de cada persona: qué compró, qué plata dio o recibió, qué le toca.
  function cuentas(j) {
    const r = {};
    live(j.personas).forEach(p => {
      r[p.id] = { id: p.id, nombre: p.nombre, compras: [], compro: 0, dio: [], dioTotal: 0, recibio: [], recibioTotal: 0, consumo: [], leToca: 0, saldo: 0 };
    });
    live(j.compras).forEach(c => {
      const total = totalCompra(c);
      const partes = partesCompra(c, j.personas);
      if (!r[c.pagador] || !Object.keys(partes).length) return;
      r[c.pagador].compras.push({ c, monto: total });
      r[c.pagador].compro += total;
      Object.keys(partes).forEach(id => {
        r[id].consumo.push({ c, monto: partes[id] });
        r[id].leToca += partes[id];
      });
    });
    live(j.movs).forEach(m => {
      const v = cents(m.monto);
      if (!r[m.de] || !r[m.a]) return;
      r[m.de].dio.push({ m, monto: v }); r[m.de].dioTotal += v;
      r[m.a].recibio.push({ m, monto: v }); r[m.a].recibioTotal += v;
    });
    Object.values(r).forEach(p => { p.saldo = p.compro + p.dioTotal - p.recibioTotal - p.leToca; });
    return r;
  }

  // Quién le paga a quién, con la menor cantidad de pagos razonable
  function saldar(saldos) {
    const deben = [], cobran = [];
    Object.keys(saldos).forEach(id => {
      if (saldos[id] < 0) deben.push([id, -saldos[id]]);
      if (saldos[id] > 0) cobran.push([id, saldos[id]]);
    });
    const pagos = [];
    // primero los montos que calzan justo
    deben.forEach(d => {
      const c = cobran.find(x => x[1] === d[1] && x[1] > 0);
      if (c) { pagos.push({ de: d[0], a: c[0], monto: d[1] }); d[1] = 0; c[1] = 0; }
    });
    for (;;) {
      deben.sort((a, b) => b[1] - a[1]); cobran.sort((a, b) => b[1] - a[1]);
      if (!deben[0] || !cobran[0] || !deben[0][1] || !cobran[0][1]) break;
      const v = Math.min(deben[0][1], cobran[0][1]);
      pagos.push({ de: deben[0][0], a: cobran[0][0], monto: v });
      deben[0][1] -= v; cobran[0][1] -= v;
    }
    return pagos;
  }

  // Saldo sumado de todas las juntadas, juntando personas por nombre
  function acumulado(juntadas) {
    const saldos = {}, nombres = {};
    live(juntadas).forEach(j => Object.values(cuentas(j)).forEach(p => {
      const k = p.nombre.trim().toLowerCase();
      nombres[k] = nombres[k] || p.nombre.trim();
      saldos[k] = (saldos[k] || 0) + p.saldo;
    }));
    return { saldos, nombres, pagos: saldar(saldos) };
  }

  function sumaMes(ym, n) {
    const [y, m] = ym.split('-').map(Number);
    const t = y * 12 + (m - 1) + n;
    return Math.floor(t / 12) + '-' + String(t % 12 + 1).padStart(2, '0');
  }

  // Movimientos personales que caen en un mes (cuotas repartidas, fijos repetidos)
  function delMes(personales, ym) {
    const out = [];
    live(personales).forEach(g => {
      const ini = String(g.fecha).slice(0, 7);
      const total = cents(g.monto);
      if (g.fijo) {
        if (ym >= ini && (!g.hasta || ym <= g.hasta)) out.push({ g, monto: total, nota: 'fijo' });
        return;
      }
      const n = Math.max(1, Math.min(60, Math.round(num(g.cuotas)) || 1));
      for (let i = 0; i < n; i++) {
        if (sumaMes(ini, i) !== ym) continue;
        const base = Math.floor(total / n);
        out.push({ g, monto: i === n - 1 ? total - base * (n - 1) : base, nota: n > 1 ? 'cuota ' + (i + 1) + ' de ' + n : '' });
      }
    });
    return out;
  }

  // Une dos copias de una juntada: de cada dato gana el cambio más nuevo
  function unir(a, b) {
    const base = (b.u || 0) > (a.u || 0) ? Object.assign({}, a, b) : Object.assign({}, b, a);
    ['personas', 'compras', 'movs', 'lista'].forEach(k => {
      const m = new Map();
      (a[k] || []).concat(b[k] || []).forEach(x => {
        const y = m.get(x.id);
        if (!y || (x.u || 0) > (y.u || 0)) m.set(x.id, x);
      });
      base[k] = Array.from(m.values()).sort((x, y) => (x.n || 0) - (y.n || 0) || (x.id < y.id ? -1 : 1));
    });
    return base;
  }

  const api = { num, cents, live, alloc, subtotal, totalCompra, partesCompra, errorCompra, cuentas, saldar, acumulado, sumaMes, delMes, unir };
  if (typeof module !== 'undefined') module.exports = api; else root.V = api;
})(this);
