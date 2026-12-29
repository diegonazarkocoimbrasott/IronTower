const test = require('node:test'), ok = require('node:assert/strict');
const D = require('../dados.js'), M = require('../motor.js'), { F } = D;
const save = (o = {}) => Object.assign({ perm: {}, lib: {} }, o);

test('GDD 8: 17 + 21 + 12 parâmetros', () => {
  const n = r => D.UPGRADES.filter(u => u.ramo === r).length;
  ok.deepEqual([n('ataque'), n('defesa'), n('economia')], [17, 21, 12]);
});
test('GDD 5.1: ondas 1 a 10 só têm Comum', () => { ok.deepEqual(F.pesos(10).slice(0, 2), [100, 0]); ok.equal(F.pesos(11).length, 12); });
test('GDD 6: multiplicadores dos graus', () => {
  ok.equal(F.ataqueGrau(50).toFixed(2), '18.15'); ok.equal(F.vidaGrau(50).toFixed(2), '15.70'); ok.equal(F.creditoGrau(30).toFixed(2), '24.35'); ok.equal(F.creditoGrau(50).toFixed(2), '43.35');
});
test('GDD 8.5 e 13.2: custo e tempo', () => { ok.equal(Math.round(F.custo(M.PORID.dano, 0)), 118); ok.equal(F.segPesq(0, 0), 30); });
test('GDD 3.5: partida começa com vida cheia', () => { const b = M.nova(save({ perm: { hp: 20 } }), 1); ok.equal(b.hp, b.s.hp); ok.ok(b.hp > 1000); });
test('GDD 3.6: inimigo que chega à torre paga suprimentos uma vez', () => {
  const b = M.nova(save(), 1); b.s.alc = 0; b.s.cad = 1e-9;
  while (!b.abates && !b.fim) M.passo(b, 1 / 60);
  ok.equal(b.sup, D.ECON.porAbate); ok.ok(b.hp < b.s.hp);
});
test('sem melhorias a torre cai', () => { const b = M.nova(save(), 1); while (!b.fim && b.onda < 60) M.passo(b, 1 / 30); ok.ok(b.fim); });
test('melhoria bloqueada não pode ser comprada', () => { const b = M.nova(save(), 1); b.sup = 1e9; ok.equal(M.comprar(b, M.PORID.multiC), false); ok.equal(M.comprar(b, M.PORID.dano), true); });
test('tudo liberado, 150 ondas sem valores inválidos', () => {
  const lib = {}, perm = {}; for (const u of D.UPGRADES) { lib[u.id] = true; perm[u.id] = u.tipo === 'conta' ? 2 : 40; }
  const b = M.nova(save({ lib, perm }), 3); while (!b.fim && b.onda < 150) M.passo(b, 1 / 30);
  for (const k of ['hp', 'sup', 'credExtra', 'muro']) ok.ok(Number.isFinite(b[k]), k); ok.ok(b.onda > 50);
});
test('economia inicial aberta e saltos de nível trancados', () => {
  const s = save(), aberto = id => M.liberado(s, M.PORID[id]);
  for (const id of ['bDin', 'dOnda', 'mElim', 'mOnda', 'gAta', 'gDef', 'gEco']) ok.ok(aberto(id), id);
  for (const id of ['sAta', 'sVid']) ok.ok(!aberto(id), id);
});
test('tiro sai com o crítico já sorteado e gera golpe e número ao atingir', () => {
  const b = M.nova(save({ perm: { critC: 1000 } }), 1), vistos = new Set();
  for (let i = 0; i < 900; i++) { M.passo(b, 1 / 60); for (const f of b.fx) if (f.k === 'golpe' || f.k === 'num') vistos.add(f.k + f.crit); }
  for (const v of ['golpe0', 'golpe1', 'num0', 'num1']) ok.ok(vistos.has(v), v);
});
