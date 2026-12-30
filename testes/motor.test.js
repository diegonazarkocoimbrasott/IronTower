const test = require('node:test'), ok = require('node:assert/strict');
const D = require('../dados.js'), M = require('../motor.js'), { F } = D;
const save = (o = {}) => Object.assign({ perm: {}, lib: {} }, o);

// a 1ª onda também sorteia melhorias grátis: aqui ela começa sempre sem nenhuma, para os testes não dependerem da sorte
const semSorte = (f, r = Math.random) => { Math.random = () => .99; try { return f(); } finally { Math.random = r; } };
const novaReal = M.nova; M.nova = (...a) => semSorte(() => novaReal(...a));

test('GDD 8: 17 + 21 + 12 parâmetros, mais Velocidade do Tiro e Distância do Orbe', () => {
  const n = r => D.UPGRADES.filter(u => u.ramo === r).length;
  ok.deepEqual([n('ataque'), n('defesa'), n('economia')], [18, 22, 12]);
});
test('mistura: começa só com Comum e Rápido, muda pouco a cada onda e o Colosso surge na 2.000', () => {
  const T = D.TIPOS, em = (w, t) => F.pesos(w)[T.indexOf(t)];
  ok.deepEqual(T.filter(t => em(1, t) > 0), ['comum', 'rapido']);
  ok.equal(em(1999, 'colosso'), 0); ok.ok(em(2000, 'colosso') > .4 && em(2000, 'colosso') < .7);
  ok.ok(em(4999, 'comum') > 0); ok.equal(em(5000, 'comum'), 0); ok.equal(em(9000, 'comum'), 0);
  for (let w = 1; w < 10000; w++) { const a = F.pesos(w), b = F.pesos(w + 1); ok.ok(Math.abs(b.reduce((x, y) => x + y, 0) - 100) < 1e-6); ok.ok(b[0] <= a[0] + .01, 'Comum só diminui'); b.forEach((v, k) => ok.ok(Math.abs(v - a[k]) < .7)); }
  ok.ok(em(10000, 'colosso') > em(2500, 'colosso'));
});
test('suprimentos: quanto mais raro, mais paga, e acompanham a vida dos inimigos', () => {
  const g = Object.keys(D.MISTURA).filter(k => D.INIMIGOS[k]).map(k => D.INIMIGOS[k].ganho); for (let i = 1; i < g.length; i++) ok.ok(g[i] > g[i - 1]);
  ok.ok(Math.abs(F.supInimigo(1, 1) - 1) < .01); ok.ok(F.supInimigo(100, 26) > F.supInimigo(100, 1)); ok.ok(F.supInimigo(5000, 1) > 1000);
});
test('fator do grau: +0,8x por grau até o 9 e +1,2x do 10 em diante', () => {
  ok.equal(F.fatorGrau(50).toFixed(2), '56.60'); ok.equal(F.vidaGrau(20), F.fatorGrau(20)); ok.equal(F.ataqueGrau(50), F.vidaGrau(50));
  for (let g = 20; g < 50; g++) ok.ok(F.vidaGrau(g + 1) > 1.12 * F.vidaGrau(g), 'cada grau acima do 20 é bem mais duro'); ok.equal(F.creditoGrau(30).toFixed(2), '42.40'); ok.equal(F.creditoGrau(50).toFixed(2), '102.40');
  for (let g = 1; g < 50; g++) { if (g < 20) ok.equal(F.creditoGrau(g), F.fatorGrau(g)); ok.equal((F.creditoGrau(g + 1) - F.creditoGrau(g)).toFixed(2), g < 9 ? '0.80' : g < 19 ? '1.20' : g < 29 ? '2.00' : '3.00'); }
});
test('GDD 8.5 e 13.1: custo e tempo', () => { ok.equal(Math.round(F.custo(M.PORID.dano, 0)), 118); const h = n => F.segPesq(n - 1, 0) / 3600;
  ok.equal(h(1) * 60, 5); ok.equal((h(10) * 60).toFixed(1), '10.0'); ok.equal(h(49).toFixed(1), '3.4'); ok.equal(h(60).toFixed(1), '18.2'); ok.equal((h(80) / 24).toFixed(1), '16.5'); ok.equal(Math.round(h(100) / 24), 360);
  for (let n = 2; n <= 100; n++) ok.ok(h(n) > h(n - 1)); });
test('GDD 3.5: partida começa com vida cheia', () => { const b = M.nova(save({ perm: { hp: 20 } }), 1); ok.equal(b.hp, b.s.hp); ok.ok(b.hp > 1000); });
test('GDD 3.6: inimigo que chega à torre paga suprimentos uma vez', () => {
  const b = M.nova(save(), 1); b.s.alc = 0; b.s.cad = 1e-9;
  while (!b.abates && !b.fim) M.passo(b, 1 / 60);
  ok.ok([1, D.INIMIGOS.rapido.ganho].some(g => Math.abs(b.sup - D.ECON.porAbate * g) < .2)); ok.ok(b.hp < b.s.hp);
});
test('sem melhorias a torre cai', () => { const b = M.nova(save(), 1); while (!b.fim && b.onda < 60) M.passo(b, 1 / 30); ok.ok(b.fim); });
test('melhoria bloqueada não pode ser comprada', () => { const b = M.nova(save(), 1); b.sup = 1e9; ok.equal(M.comprar(b, M.PORID.multiC), false); ok.ok(M.comprar(b, M.PORID.dano)); });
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
  for (let i = 0; i < 3600; i++) { b.hp = 1e9; M.passo(b, 1 / 60); for (const f of b.fx) if (f.k === 'golpe' || f.k === 'num') vistos.add(f.k + f.crit); }
  for (const v of ['golpe0', 'golpe1', 'num0', 'num1']) ok.ok(vistos.has(v), v);
});
test('pesquisa rende uma % crescente sobre o valor melhorado, com hub e partida', () => {
  const u = M.PORID.dano, p = F.valor(u, 10, 5);
  ok.equal(F.total(u, 10, 5, 0), p); ok.equal(F.total(u, 10, 5, 20).toFixed(6), (p * 1.195).toFixed(6));
  ok.deepEqual([1, 10, 50, 100].map(n => (Math.round(F.bonusPesq(n) * 1000 + 1e-6) / 10).toFixed(1)), ['0.5', '7.3', '86.3', '297.5']);
  for (let n = 1; n < 100; n++) ok.ok(F.bonusPesq(n + 1) - F.bonusPesq(n) > F.bonusPesq(n) - F.bonusPesq(n - 1));
  ok.equal(F.total(M.PORID.critC, 9999, 0, 100), .75, 'respeita o teto');
  ok.equal(M.nova(save({ perm: { dano: 10 }, pesq: { dano: 20 } }), 1).s.dano.toFixed(6), (F.valor(u, 10, 0) * 1.195).toFixed(6));
});
test('nível único: vale o mesmo no hub e na partida; preço da partida começa no nível 1', () => {
  const u = M.PORID.dano; ok.equal(F.valor(u, 12, 0), F.valor(u, 7, 5));
  const c = n => M.custo(M.nova(save({ perm: { dano: n } }), 1), u);
  for (const n of [0, 41, 500]) ok.equal(Math.round(c(n)), 118, 'na partida começa no preço do nível 1');
  ok.ok(F.custo(u, 41, 'perm') > 1e5, 'no hub continua caro');
});
test('liberação depende só do pagamento, e abre os itens ligados', () => {
  for (const u of D.UPGRADES) if (u.lib) { ok.ok(!M.liberado(save(), u), u.id); ok.ok(M.liberado(save({ lib: { [u.id]: true } }), u), u.id); ok.ok(F.libDia(u) > 0); }
  ok.ok(M.liberado(save({ lib: { orbQ: true } }), M.PORID.orbV));
});
test('itens contados: total do jogo é o limite e cada unidade custa caro', () => {
  const u = M.PORID.orbQ;
  ok.equal(F.total(u, 2, 1, 1), 5); ok.equal(F.total(u, 7, 7, 7), 6);
  ok.deepEqual([0, 1, 4].map(n => F.custo(u, n, 'perm')), [1e6, 5e6, 6.25e8]); ok.deepEqual([0, 1, 4].map(n => F.custo(u, n)), [1e5, 1e6, 1e9]);
  ok.deepEqual([0, 1].map(n => F.custoPesq(u, n)), [1e6, 5e6]); ok.equal(F.segPesq(0, 0, u), 3 * 86400); ok.equal(F.custo(M.PORID.rev, 1, 'perm'), 200000);
  const b = M.nova(save({ lib: { orbQ: true }, perm: { orbQ: 2 }, pesq: { orbQ: 2 } }), 1); b.sup = 1e9;
  ok.ok(M.comprar(b, u)); ok.equal(b.s.orbQ, 6); ok.equal(M.comprar(b, u), false);
});
test('orbes: distância até o alcance do ataque, posição escolhida, giro até 2x', () => {
  const lib = { orbQ: true }, s = p => M.nova(save({ lib, ...p }), 1);
  ok.equal(s({}).s.orbPos, 105);
  const b = s({ perm: { orbR: 5000 } }); ok.equal(b.s.orbR, b.s.alc); b.sup = 1e9;
  ok.equal(M.comprar(b, M.PORID.orbR), false, 'no limite, não cobra'); ok.ok(M.comprar(b, M.PORID.alc)); ok.equal(b.s.orbR, b.s.alc);
  ok.equal(s({ orbPos: 0 }).s.orbPos, M.ORB_MIN);
  ok.equal(M.PORID.orbD, undefined); ok.equal(s({}).s.orbV, 1); ok.equal(s({ perm: { orbV: 25 }, pesq: { orbV: 100 } }).s.orbV, 2);
});
test('orbes: o toque elimina qualquer inimigo e paga por ele, mas o chefe passa', () => {
  const b = M.nova(save({ lib: { orbQ: true }, perm: { orbQ: 5, orbV: 25 } }), 20); b.onda = b.nvAta = b.nvVid = 3009;   // a torre não atira
  let mortos = 0, tocou = false; const cheios = new Map();
  for (let i = 0; i < 60 * 40; i++) {
    b.hp = 1e30; b.recarga = 1e9; const antes = b.abates; M.passo(b, 1 / 60);
    for (const e of b.ini) if (e.boss) { if (!cheios.has(e)) cheios.set(e, e.vida); ok.equal(e.vida, cheios.get(e), 'chefe intacto'); if (e.r < b.s.orbPos - 40) tocou = true; }
    mortos += b.abates - antes;
  }
  ok.ok(mortos > 30 && cheios.size > 0 && tocou); ok.ok(b.supTotal > 0);
});
test('chefe: personagem próprio, a cada 10 ondas, até 20x o inimigo médio', () => {
  ok.ok(!D.TIPOS.includes('chefe')); ok.equal(F.vezesChefe(10), 3); ok.equal(F.vezesChefe(200), 20); ok.equal(F.vezesChefe(9000), 20);
  for (const w of [200, 1000, 7000]) { const p = F.pesos(w), c = F.chefe(w); for (const k of ['vida', 'dano', 'ganho']) ok.ok(Math.abs(c[k] / p.reduce((a, v, i) => a + v / 100 * D.INIMIGOS[D.TIPOS[i]][k], 0) - 20) < 1e-9); }
  for (const w of [8, 9]) { const b = M.nova(save(), 1); b.onda = w; b.fila.length = 0; b.tOnda = 1e9; M.passo(b, 1 / 60); ok.equal([...b.fila, ...b.ini].filter(q => q.boss && q.tipo === 'chefe').length, w === 9 ? 1 : 0); }
});
test('Velocidade do Tiro: o tiro chega antes ao inimigo', () => {
  const tempo = perm => { const b = M.nova(save({ perm }), 1); while (!b.proj.length) M.passo(b, 1 / 240); const p = b.proj[0], t = b.t; while (!p.fim) M.passo(b, 1 / 240); return b.t - t; };
  semSorte(() => ok.ok(tempo({ velT: 50 }) < tempo({}) * .35)); ok.equal(M.PORID.velT.ramo, 'ataque');
});
test('ondas: duram mais quando têm mais inimigos', () => {
  ok.equal(F.ondaSeg(1), 10); ok.equal(F.ondaSeg(9000), 16); ok.ok(F.ondaSeg(2000) > F.ondaSeg(500)); ok.equal(D.TORRE.maxCampo, 120);
});
test('item no teto de valor não cobra mais', () => {
  const b = M.nova(save({ perm: { critC: 280 } }), 1); b.sup = 1e9;
  ok.equal(b.s.critC, .75); ok.equal(M.comprar(b, M.PORID.critC), false); ok.equal(b.sup, 1e9);
});
test('melhoria grátis: sorteada a cada onda, nunca na compra', () => {
  const s = save({ perm: { gAta: 5000, gDef: 5000, gEco: 5000 } }), b = M.nova(s, 1); b.s.hp = b.hp = 1e12;
  ok.equal(b.s.gAta, .5); b.sup = 1e12;
  for (let i = 0; i < 40; i++) { const x = b.sup, c = M.custo(b, M.PORID.hp); ok.ok(M.comprar(b, M.PORID.hp)); ok.equal(b.sup, x - c, 'toda compra cobra'); }
  ok.equal(b.gratis.length, 0);
  let ondas = 0, ganhos = 0, tres = 0, o = b.onda;
  while (ondas < 60) { b.ini.length = 0; b.fila.length = 0; M.passo(b, 1 / 10); if (b.onda !== o) { o = b.onda; ondas++; ok.equal(new Set(b.gratis.map(id => M.PORID[id].ramo)).size, b.gratis.length, 'no máximo uma por ramo'); tres += b.gratis.length === 3; ganhos += b.gratis.length; for (const id of b.gratis) { ok.notEqual(M.PORID[id].tipo, 'conta'); ok.ok(M.liberado(s, M.PORID[id])); } b.gratis.length = 0; } else ok.equal(b.gratis.length, 0); }
  ok.ok(tres > 0, 'as três podem sair na mesma onda');
  ok.ok(ganhos > 50 && ganhos < 130, 'cerca de 90 em 60 ondas com 50%, veio ' + ganhos);
});
test('dificuldade: parte do GDD e cresce mais rápido nas ondas e graus altos', () => {
  const extra = (w, g) => F.vidaInimigo(w, g) / ((1 + D.DIFICULDADE.vidaLinha * w) * F.vidaGrau(g));
  ok.ok(extra(1, 1) < 1.01); ok.ok(extra(100, 1) < 1.25, 'suave no grau 1');
  for (let g = 1; g < 25; g++) ok.ok(extra(100, g + 1) > extra(100, g), 'cada grau aperta mais');
  ok.equal(extra(100, 25).toFixed(2), '2.70'); ok.equal(extra(300, 25).toFixed(2), '19.79'); ok.equal(extra(100, 50).toFixed(2), '2.70');
  for (let w = 1; w < 1000; w++) ok.ok(F.vidaInimigo(w + 1, 11) > F.vidaInimigo(w, 11) && F.danoInimigo(w + 1, 11) > F.danoInimigo(w, 11));
});
test('inimigos: quanto mais raro, mais forte e mais paga; ondas altas têm poucos e fortes', () => {
  const I = D.INIMIGOS; for (const k of ['eliteTerra', 'eliteVoador', 'colosso']) for (const c of ['comum', 'rapido', 'tanque', 'voador']) ok.ok(I[k].vida > 2 * I[c].vida && I[k].dano > I[c].dano);
  ok.ok(I.colosso.vida === Math.max(...D.TIPOS.map(t => I[t].vida)));
  ok.equal(F.qtd(1), 10); ok.equal(F.qtd(7000), D.TORRE.maxOnda);
  for (const w of [1, 500, 3999, 4000, 9000]) ok.ok(Math.abs(F.qtd(w) * F.forca(w) - (10 + Math.floor(w / 100))) < 1e-9, 'a força total da onda não muda');
});
test('mira: só dispara o necessário, e tiro sem alvo procura outro ou some', () => {
  const b = M.nova(save({ perm: { cad: 60, multiC: 100 }, lib: { multiC: true, multiA: true } }), 1); let disparos = 0;
  for (let i = 0; i < 6000 && !b.fim; i++) {
    const antes = new Set(b.proj); M.passo(b, 1 / 60);
    for (const p of b.proj) if (!antes.has(p)) { disparos++; const e = p.alvo; ok.ok(e.previsto - p.prev < e.vida + e.escudo + 1e-6, 'atirou em quem já ia morrer'); }
    for (const p of b.proj) ok.ok(p.alvo.vida > 0 || b.t > 0);
  }
  ok.ok(disparos > 50);
});
test('campo cheio: não passa do limite, e quem chega se junta aos outros', () => {
  const b = M.nova(save(), 1); b.s.hp = b.hp = 1e15; b.onda = b.nvAta = b.nvVid = 6000; b.recarga = 1e9;
  for (let i = 0; i < 60 * 150; i++) { b.hp = 1e15; b.recarga = 1e9; M.passo(b, 1 / 60); ok.ok(b.ini.filter(e => !e.boss).length <= D.TORRE.maxCampo); }
  ok.ok(b.ini.some(e => !e.boss && e.k > 2 * F.forca(6000)));
});
test('créditos de cada grau são os do grau 1 vezes o multiplicador', () => {
  const s = save({ perm: { mElim: 10, mOnda: 10 } }), feito = g => { const b = M.nova(s, g); b.onda = 121; b.credExtra = 777; return M.extrato(b); }, um = feito(1);
  ok.ok(um.total > 0);
  for (let g = 1; g <= 50; g++) { const x = feito(g); ok.equal(x.total, Math.floor((um.ondas + um.bonus) * F.creditoGrau(g))); }
  ok.deepEqual([2, 11, 25, 30, 50].map(g => F.creditoGrau(g).toFixed(2)), ['1.80', '9.80', '31.40', '42.40', '102.40']);
});

test('só existem Suprimentos e Créditos: nenhum item fala em dinheiro ou moeda', () => {
  for (const u of Object.values(M.PORID)) ok.doesNotMatch(u.nome, /dinheiro|moeda/i);
  for (const [id, nome] of [['bDin', /Suprimentos/], ['dOnda', /Suprimentos/], ['mElim', /Créditos/], ['mOnda', /Créditos/]]) ok.match(M.PORID[id].nome, nome);
});

test('supercrítico, quebras, muro, recuperação e saltos de nível exigem um grau; o resto não', () => {
  const g = Object.fromEntries(Object.values(M.PORID).filter(u => u.grau > 1).map(u => [u.id, u.grau]));
  ok.deepEqual(g, { recV: 10, recM: 12, recC: 15, qArm: 18, supC: 20, qEsc: 22, supD: 25, muro: 30, muroV: 35, sAta: 40, sVid: 45 });
  for (const id in g) ok.ok(M.PORID[id].lib > 0 && !M.PORID[id].pai, id);
});

test('nenhum nível é descartável: cada um muda o valor que aparece na tela', () => {
  // menor diferença visível por unidade do item (ver val em jogo.js)
  const min = { n: .1, '%': .001, '%o': .001, '%s': .0001, x: .01, '/s': .01, s: .1, u: 1, r: .01 };
  for (const u of Object.values(M.PORID)) if (u.tipo !== 'conta') for (let n = 1; n <= Math.min(100, F.nivelMax(u)); n++) {
    const a = F.valor(u, n - 1, 0), b = F.valor(u, n, 0); if (b >= u.cap && u.cap) break;
    ok.ok(Math.abs(b - a) >= min[u.f] * .999, `${u.nome}, nível ${n}: ${a} e ${b}`);
  }
  for (const [id, niveis, fim] of [['rajD', 10, 2], ['ricR', 14, 150], ['chqF', 20, 2], ['muroT', 15, 10]]) {
    const u = M.PORID[id]; ok.equal(F.nivelMax(u), niveis); ok.ok(Math.abs(F.valor(u, niveis, 0) - fim) < 1e-9); ok.ok(F.custo(u, 0) > 1000); ok.equal(F.pesqMax(u), 10);
    ok.ok(Math.abs(F.bonusItem(u, 10) - F.bonusPesq(100)) < 1e-9);
  }
});

test('velocidade do jogo: a pesquisa mais cara, em créditos e diamantes, até 10x', () => {
  const v = D.GERAIS.find(g => g.id === 'propulsao'), soma = f => Array.from({ length: 200 }, (_, n) => n).reduce((a, n) => a + f(n), 0);
  ok.equal(F.velMax(0), 1); ok.equal(F.velMax(v.niveis), 10);
  let tot = 0; for (let n = 0; n < v.niveis; n++) { tot += v.cred(n); ok.ok(v.dia(n) > 0); }
  for (const u of Object.values(M.PORID)) { const m = u.tipo === 'conta' ? F.nivelMax(u) : F.pesqMax(u); ok.ok(soma(n => n < m ? F.custoPesq(u, n) : 0) < tot, u.nome); }
  ok.ok(soma(n => n < 100 ? F.custoPesq(null, n) : 0) < tot, 'pesquisas gerais');
});

test('GDD 17 a 19: login de 7 dias, marcos e pacotes', () => {
  const L = D.LOJA, d = (u, h, o) => F.diaLogin(u, h, o);
  ok.equal(d({ dia: 0, data: '' }, 'b', 'a'), 1); ok.equal(d({ dia: 3, data: 'b' }, 'b', 'a'), 0, 'uma vez por dia');
  ok.equal(d({ dia: 3, data: 'a' }, 'b', 'a'), 4); ok.equal(d({ dia: 7, data: 'a' }, 'b', 'a'), 1); ok.equal(d({ dia: 5, data: 'x' }, 'b', 'a'), 1, 'quebrou a sequência');
  ok.equal(L.login.length, 7); ok.equal(F.marcoDia(0, 30), 2 * F.marcoDia(0, 29));
  ok.deepEqual(L.pacotes.map(p => p[1]), [100, 280, 600, 1300, 3220, 7500]);
  // sem pagar nada, graus e marcos bastam para a velocidade máxima (GDD 19.4: nada bloqueado por pagamento)
  let gratis = 49 * D.ECON.diamantesPorGrau, vel = 0; for (let g = 1; g <= 50; g++) L.marcos.forEach((_, i) => gratis += F.marcoDia(i, g));
  const v = D.GERAIS.find(x => x.id === 'propulsao'); for (let n = 0; n < v.niveis; n++) vel += v.dia(n);
  ok.ok(gratis > vel, `${gratis} de graça, ${vel} para a velocidade`);
});

test('limites: menos níveis, defesa até 99% e melhorias gratuitas até 100% com pesquisa', () => {
  const P = M.PORID;
  for (const [id, n] of [['critD', 100], ['esp', 100], ['orbV', 25], ['velT', 50], ['minD', 100], ['minR', 50], ['empF', 50], ['bDin', 100], ['dOnda', 100], ['mElim', 100], ['mOnda', 100]]) { ok.equal(F.nivelMax(P[id]), n, id); ok.equal(F.valor(P[id], n, 50), F.valor(P[id], n, 0)); }
  for (const id of ['dFis', 'dEne']) ok.equal(F.total(P[id], 9999, 0, 100), .99);
  for (const id of ['gAta', 'gDef', 'gEco']) {
    const u = P[id]; ok.equal(F.total(u, 9999, 0, 0), .5); ok.equal(F.total(u, 9999, 0, 100), 1); ok.ok(F.cheio(u, 9999, 0, 100)); ok.ok(!F.cheio(u, 5, 0, 100), 'comprar ainda ajuda');
    ok.ok(F.custoPesq(u, 99) > 1e9 && F.custoPesq(u, 49) < 2e4);
  }
});
test('minas: normais além do campo de tiro, internas móveis e só com pesquisa', () => {
  const b = M.nova(save({ perm: { minC: 157 }, pesq: { miQ: 3, miD: 10 } }), 1); b.s.hp = b.hp = 1e12; b.recarga = 1e9;
  let normal = 0, explodiu = 0; const x0 = [];
  for (let i = 0; i < 3000; i++) { M.passo(b, 1 / 60); if (i === 0) x0.push(...b.internas.map(m => m.x)); for (const m of b.minas) { normal++; ok.ok(Math.hypot(m.x, m.y) > b.s.alc); } explodiu += b.internas.some(m => m.volta > 0); }
  ok.ok(normal > 0 && explodiu > 0); ok.equal(b.internas.length, 3);
  for (const m of b.internas) ok.ok(Math.hypot(m.x, m.y) < b.s.alc); ok.ok(b.internas.some((m, i) => m.x !== x0[i]), 'se movem');
  ok.ok(F.minaInt.vel(36) < M.PORID.orbV.b, 'mais lentas que os orbes'); ok.ok(F.minaInt.dano(0) > F.valor(M.PORID.minD, 100, 0)); ok.ok(F.minaInt.raio(0) > M.PORID.minR.b);
  const c = M.nova(save(), 1); for (let i = 0; i < 60; i++) M.passo(c, 1 / 60); ok.equal(c.internas.length, 0);
});

test('melhoria grátis encarece menos que uma compra', () => {
  const b = M.nova(save({ perm: { gAta: 5000 }, pesq: { gAta: 100 } }), 1); b.s.hp = b.hp = 1e12; const o = b.onda;
  while (b.onda < o + 80) { b.ini.length = 0; b.fila.length = 0; M.passo(b, 1 / 10); }
  const id = Object.keys(b.part).find(k => k !== 'cad' && M.PORID[k].ramo === 'ataque' && b.part[k] > 2), u = M.PORID[id], n = b.part[id];
  const c = M.custo(b, u); ok.ok(c > F.custo(u, 0) && c < F.custo(u, n)); b.sup = 1e12; ok.ok(M.comprar(b, u)); ok.equal(b.part[id], n + 1); ok.ok(Math.abs(M.custo(b, u) / c - D.ECON.curvaPart) < 1e-6);
});

test('pesquisas de luxo e de poucos níveis: caras e demoradas', () => {
  const G = id => D.GERAIS.find(g => g.id === id), dia = 86400, P = M.PORID, v = G('propulsao'), c = G('crono');
  ok.equal(F.segPesq(0, 0, v), 3 * dia); ok.ok(F.segPesq(17, 0, v) > 120 * dia); ok.equal(F.segPesq(0, 100, v), 1.5 * dia);
  ok.equal(c.cred(0), 5000); ok.equal(F.segPesq(0, 0, c), 6 * 3600); ok.ok(c.cred(99) > 3e8 && F.segPesq(99, 0, c) > 30 * dia);
  for (const id of ['ricA', 'multiA', 'ricR', 'chqF', 'rajD', 'muroT']) {
    const u = P[id], n = u.tipo === 'conta' ? F.nivelMax(u) : F.pesqMax(u);
    for (let i = 0; i < n; i++) { ok.ok(F.custoPesq(u, i) >= 20000 && F.segPesq(i, 0, u) >= 12 * 3600, id); if (i) ok.ok(F.custoPesq(u, i) > 2 * F.custoPesq(u, i - 1) && F.segPesq(i, 0, u) > 2 * F.segPesq(i - 1, 0, u)); }
    ok.ok(F.custo(u, 0, 'perm') >= 10000);
  }
  ok.equal(F.custo(P.ricR, 0), 1350, 'o preço na partida não mudou');
});
test('onda de choque: mostra o dano em cada inimigo atingido', () => {
  const b = M.nova(save({ lib: { chq: true } }), 1); let n = 0;
  for (let i = 0; i < 60 * 25; i++) { b.hp = 1e15; b.recarga = 1e9; M.passo(b, 1 / 60); n += b.fx.filter(f => f.k === 'num' && f.crit === 3 && f.v > 0).length; }
  ok.ok(n > 0);
});
test('orbes: o último só abre no grau 20, no hub, na pesquisa e na partida', () => {
  const u = M.PORID.orbQ, compra = grauMax => { const b = M.nova(save({ grauMax, lib: { orbQ: true }, perm: { orbQ: 4 } }), 1); b.sup = 1e12; M.comprar(b, u); return b.s.orbQ; };
  ok.equal(compra(19), 5); ok.equal(compra(20), 6); ok.equal(F.nivelMax(u, 19), 4); ok.equal(F.nivelMax(u, 20), 5); ok.equal(F.nivelMax(M.PORID.multiA, 1), 6);
  ok.equal(M.nova(save({ grauMax: 5, lib: { orbQ: true }, perm: { orbQ: 3 }, pesq: { orbQ: 2 } }), 1).s.orbQ, 6, 'quem já tem continua com os 6');
});
test('rajada dura no máximo 3 s', () => {
  const u = M.PORID.rajD; ok.equal(F.total(u, 0, 0, 0), 1); ok.equal(F.total(u, 10, 0, 0), 2); ok.equal(F.total(u, 99, 99, 10), 3); ok.equal(F.total(u, 9, 0, 4), 3);
});
test('pesquisas encarecidas nunca ficam mais baratas nem mais rápidas que a curva normal', () => {
  for (const g of D.GERAIS.filter(g => g.seg)) for (let n = 0; n < (g.niveis || 100); n++) {
    const k = g.niveis ? Math.round((n + 1) * 100 / g.niveis) - 1 : n;
    ok.ok(F.segPesq(n, 0, g) >= F.segPesq(k, 0), `${g.id} tempo ${n}`); if (!g.niveis) ok.ok(g.cred(n) >= F.custoPesq(null, n), `${g.id} preço ${n}`);
  }
  for (let n = 0; n < 100; n++) ok.ok(F.segPesq(n, 0, M.PORID.orbV) >= F.segPesq(n, 0), 'orbV ' + n);
  const o = D.GERAIS.find(g => g.id === 'otimizacao'); ok.equal(o.cred(0), 50000); ok.equal(F.segPesq(0, 0, o), 12 * 3600);
});
