const V = require('./core.js'), assert = require('assert');
const P = n => ({ id: n, nombre: n });
const gente = ['fer', 'juan', 'pedro', 'carlos', 'polaco', 'antonio'].map(P);
const todos = gente.map(p => p.id);
const compra = (pagador, m, entre = todos, extra = {}) => Object.assign({ id: pagador + m, pagador, items: [{ n: 'x', m }], moneda: 'ARS', modo: 'igual', entre }, extra);

assert.strictEqual(V.num('28.000'), 28000);
assert.strictEqual(V.num('1.500,50'), 1500.5);
assert.strictEqual(V.num('$ 12,5'), 12.5);
assert.strictEqual(V.num('1250.75'), 1250.75);

// el asado de ejemplo
const j = { personas: gente, movs: [], compras: [compra('fer', '60.000'), compra('juan', '30.000', todos.filter(x => x !== 'carlos')), compra('pedro', '12.000')] };
let r = V.cuentas(j);
assert.deepStrictEqual(todos.map(i => r[i].saldo / 100), [42000, 12000, -6000, -12000, -18000, -18000]);
assert.strictEqual(V.saldar(Object.fromEntries(todos.map(i => [i, r[i].saldo]))).length, 4);

// anticipo: a Pedro le dan 15.000 y gasta 28.000 en hielo y leña
const a = { personas: [P('fer'), P('pedro')], movs: [{ id: 'm', de: 'fer', a: 'pedro', monto: '15.000', tipo: 'anticipo' }],
  compras: [{ id: 'c', pagador: 'pedro', moneda: 'ARS', modo: 'igual', entre: ['fer', 'pedro'], items: [{ n: 'Hielo', m: '10.000' }, { n: 'Leña', m: '18.000' }] }] };
r = V.cuentas(a);
assert.strictEqual(r.pedro.compro - r.pedro.recibioTotal, 1300000); // puso 13.000 suyos
assert.strictEqual(r.pedro.leToca, 1400000);
assert.strictEqual(r.pedro.saldo, -100000); // 28.000 - 15.000 - 14.000
assert.strictEqual(r.fer.saldo, 100000);    // 15.000 - 14.000

// centavos: 100 entre 3 suma exacto
assert.strictEqual(Object.values(V.alloc(10000, { a: 1, b: 1, c: 1 })).reduce((x, y) => x + y), 10000);
// porciones e invitado
const g = [{ id: 'j', nombre: 'j', peso: 2 }, P('p'), P('c')];
assert.deepStrictEqual(V.partesCompra(compra('p', '40.000', ['j', 'p', 'c']), g), { j: 2000000, p: 1000000, c: 1000000 });
const cumple = ['a', 'b', 'c', 'd', 'e'].map(P); cumple[4].invitado = true;
assert.deepStrictEqual(V.partesCompra(compra('a', '50.000', ['a', 'b', 'c', 'd', 'e']), cumple), { a: 1250000, b: 1250000, c: 1250000, d: 1250000 });
// porcentajes y montos
assert.match(V.errorCompra(compra('fer', '100', [], { modo: 'porcentaje', partes: { fer: 60, juan: 30 } }), gente), /90%/);
assert.strictEqual(V.errorCompra(compra('fer', '100', [], { modo: 'porcentaje', partes: { fer: 70, juan: 30 } }), gente), '');
assert.match(V.errorCompra(compra('fer', '100', [], { modo: 'monto', partes: { fer: 70 } }), gente), /Falta/);
// moneda extranjera
const usd = compra('fer', '10', ['fer', 'juan'], { moneda: 'USD', cot: '1.500' });
assert.deepStrictEqual(V.partesCompra(usd, gente), { fer: 750000, juan: 750000 });
// cuotas y fijos
const per = [{ id: '1', fecha: '2026-11-15', monto: '100', cuotas: 3 }, { id: '2', fecha: '2026-10-01', monto: '5000', fijo: true }];
assert.deepStrictEqual(V.delMes(per, '2027-01').map(x => x.monto), [3334, 500000]);
// unir: gana lo más nuevo y los borrados no reviven
const u = V.unir({ id: 'x', u: 1, compras: [{ id: 'c', u: 5, del: true }] }, { id: 'x', u: 2, nombre: 'n', compras: [{ id: 'c', u: 3 }, { id: 'd', u: 1 }] });
assert.strictEqual(u.nombre, 'n'); assert.strictEqual(V.live(u.compras).length, 1);
// al azar: los saldos suman cero y los pagos los dejan en cero
for (let t = 0; t < 2000; t++) {
  const jj = { personas: gente, movs: [], compras: [] };
  for (let i = 0; i < 6; i++) jj.compras.push(compra(todos[Math.random() * 6 | 0], (Math.random() * 90000).toFixed(2).replace('.', ','), todos.filter(() => Math.random() < .7).concat('fer'), { id: 'c' + i }));
  jj.movs.push({ id: 'm', de: 'juan', a: 'fer', monto: 1234.56 });
  const s = Object.fromEntries(Object.values(V.cuentas(jj)).map(p => [p.id, p.saldo]));
  assert.strictEqual(Object.values(s).reduce((x, y) => x + y, 0), 0);
  V.saldar(s).forEach(p => { s[p.de] += p.monto; s[p.a] -= p.monto; });
  assert(Object.values(s).every(x => x === 0));
}
console.log('cuentas OK');
