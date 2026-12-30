{
const { INIMIGOS, UPGRADES, GERAIS, PESQ, ECON, TORRE, LOJA, F } = DADOS;
const $ = id => document.getElementById(id);
const CHAVE = 'irontower.v1';
const RAMOS = [['ataque', 'Ataque'], ['defesa', 'Defesa'], ['economia', 'Economia']];
const GRUPOS = [...RAMOS, ['geral', 'Geral']];

/* ---------- save ---------- */
const novoSave = () => ({ v: 7, t: 0, cred: 0, dia: 0, frag: 0, perm: {}, lib: {}, pesq: {}, ativas: [], slots: PESQ.slotsGratis,
  grau: 1, grauMax: 1, rec: {}, partidas: 0, vel: 1, som: true, teste: false, pend: null,
  login: { dia: 0, data: '' }, anun: { data: '', n: 0 }, marcos: {}, passe: false });
let S = novoSave();
try { const g = localStorage.getItem(CHAVE); if (g) S = Object.assign(S, { v: 1 }, JSON.parse(g)); } catch (e) {}
// Converte progresso de versões antigas. v2: a economia inicial ficou aberta e os saltos de nível foram para depois.
function migrar(s) {
  if (s.v < 2) {
    for (const [id, c] of Object.entries({ bDin: 25000, dOnda: 18000, mElim: 35000, mOnda: 30000, gAta: 45000, gDef: 45000, gEco: 45000 })) if (s.lib[id]) { s.cred += c; delete s.lib[id]; }
    for (const id of ['sAta', 'sVid']) if (s.perm[id]) s.lib[id] = true;
  }
  // v3: cada item passou a ter a própria pesquisa. Os níveis das antigas vão para os itens que elas abriam.
  if (s.v < 3) {
    const de = { mira: ['multiC', 'multiA'], sensores: ['ricC', 'ricA', 'ricR'], cripto: ['supC', 'supD', 'roubo'], cadencia: ['rajC', 'rajD'], penetracao: ['metro'], municao: ['qEsc', 'qArm'],
      couraca: ['dFis', 'empC', 'empF'], chassi: ['dEne', 'muro', 'muroV', 'muroT'], nano: ['dAbs'], retaliacao: ['esp'], coleta: ['bDin'], deposito: ['dOnda'], rotas: ['recC'], logistica: ['sAta', 'sVid'],
      reator: ['orbQ', 'orbV', 'chq', 'chqF'], mineracao: ['mElim', 'mOnda'], reciclagem: ['recV', 'recM'] };
    for (const a of s.ativas) if (de[a.id]) s.cred += 40 * Math.pow(1.18, (s.pesq[a.id] || 0) + 1);   // devolve o nível em andamento
    s.ativas = s.ativas.filter(a => !de[a.id]);
    for (const k in de) { if (s.pesq[k]) for (const id of de[k]) s.pesq[id] = Math.max(s.pesq[id] || 0, s.pesq[k]); delete s.pesq[k]; }
  }
  // v4: nos itens contados, cada nível de pesquisa vale 1 unidade. Os níveis antigos que não somavam unidade voltam em créditos.
  if (s.v < 4) for (const u of UPGRADES) if (u.tipo === 'conta') {
    const n = s.pesq[u.id] || 0, custoAntigo = k => u.custo * .4 * Math.pow(1.1, k + 1), a = s.ativas.findIndex(x => x.id === u.id);
    if (a >= 0) { s.cred += custoAntigo(n); s.ativas.splice(a, 1); }
    const un = Math.max(0, Math.min(Math.floor(n / 50), F.nivelMax(u) - (s.perm[u.id] || 0)));
    for (let k = Math.floor(n / 50) * 50; k < n; k++) s.cred += custoAntigo(k);
    if (n) s.pesq[u.id] = un;
  }
  // v5: itens com menos níveis. O que foi gasto nos níveis antigos volta em créditos, no hub e na pesquisa.
  if (s.v < 5) for (const [id, base] of Object.entries({ rajD: 120, ricR: 130, chqF: 150, muroT: 130 })) {
    const pesq = k => base * .4 * Math.pow(1.1, k + 1), a = s.ativas.findIndex(x => x.id === id); let v = 0;
    if (a >= 0) { v += pesq(s.pesq[id] || 0); s.ativas.splice(a, 1); }
    for (let k = 0; k < (s.pesq[id] || 0); k++) v += pesq(k);
    for (let k = 0; k < (s.perm[id] || 0); k++) v += base * Math.pow(1.18, k + 1);
    s.cred += v; delete s.pesq[id]; delete s.perm[id];
  }
  // v6: a velocidade ficou com 18 níveis e outro preço. O que foi gasto nela volta em créditos.
  if (s.v < 6) {
    const a = s.ativas.findIndex(x => x.id === 'propulsao'), n = (s.pesq.propulsao || 0) + (a >= 0 ? 1 : 0);
    for (let k = 0; k < n; k++) s.cred += 40 * Math.pow(1.18, k + 1);
    if (a >= 0) s.ativas.splice(a, 1); delete s.pesq.propulsao;
  }
  // v7: Dano do Orbe saiu (o orbe elimina na hora), são no máximo 6 orbes e a velocidade tem 25 níveis. O que foi gasto a mais volta em créditos.
  if (s.v < 7) {
    const a = s.ativas.findIndex(x => x.id === 'orbD'), Q = MOTOR.PORID.orbQ, V = MOTOR.PORID.orbV, n = (s.pesq.orbD || 0) + (a >= 0 ? 1 : 0);
    for (let k = 0; k < n; k++) s.cred += 56 * Math.pow(1.1, k + 1);
    for (let k = 0; k < (s.perm.orbD || 0); k++) s.cred += 140 * Math.pow(1.18, k + 1);
    if (a >= 0) s.ativas.splice(a, 1); delete s.pesq.orbD; delete s.perm.orbD;
    const q = s.ativas.findIndex(x => x.id === 'orbQ'), soma = () => (s.perm.orbQ || 0) + (s.pesq.orbQ || 0);
    if (q >= 0 && soma() >= F.nivelMax(Q)) { s.cred += 13500 * 2 ** (s.pesq.orbQ || 0); s.ativas.splice(q, 1); }
    while (soma() > F.nivelMax(Q)) { if (s.pesq.orbQ) s.cred += 13500 * 2 ** --s.pesq.orbQ; else s.cred += 22500 * 2 ** --s.perm.orbQ; }
    while ((s.perm.orbV || 0) > V.niveis) s.cred += 120 * 1.18 ** s.perm.orbV--;
  }
  s.v = 7; return s;
}
migrar(S);
const tBoot = S.t;
let docNuvem = null, escrevendo = false, sujo = false, ultimaNuvem = 0;
function salvar(ja) {
  S.t = Date.now(); sujo = true;
  try { localStorage.setItem(CHAVE, JSON.stringify(S)); } catch (e) {}
  if (ja) ultimaNuvem = 0;
  nuvem();
}
async function nuvem() {
  if (!docNuvem || !sujo || escrevendo || Date.now() - ultimaNuvem < 15000) return;
  escrevendo = true; sujo = false; ultimaNuvem = Date.now();
  try { await docNuvem.set({ save: JSON.stringify(S), t: S.t }); $('salvo').textContent = 'Progresso salvo na sua conta.'; }
  catch (e) { sujo = true; $('salvo').textContent = 'Sem conexão com a conta: progresso salvo só neste aparelho.'; }
  escrevendo = false;
}
async function ligarNuvem() {
  $('salvo').textContent = 'Progresso salvo neste aparelho.';
  if (!window.claude?.use) return;
  try {
    const [db, user] = await Promise.all([claude.use('db'), claude.use('user')]);
    if (!db || !user) return;
    const doc = db.doc('data/users/' + await user.id() + '/save');
    for (let i = 0; i < 5; i++) {
      const s = await doc.get();
      if (s.metadata?.fromCache) { await new Promise(r => setTimeout(r, 3000)); continue; }   // só confia na resposta do servidor
      const d = s.exists ? s.data() : null;
      if (d && d.t > tBoot) { const n = JSON.parse(d.save); for (const k in S) delete S[k]; Object.assign(S, novoSave(), { v: 1 }, n); migrar(S); resgatar(); marcosAntigos(); tudo(); }
      docNuvem = doc; $('salvo').textContent = 'Progresso salvo na sua conta.'; salvar(true); return;
    }
  } catch (e) {}
}

/* ---------- formatos ---------- */
const nf = new Intl.NumberFormat('pt-BR'), nf1 = new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 1 }), nf2 = new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 2 });
// pedido do Diego (30/12/2026): valores grandes abreviados. Mi, Bi, Tri, Qua(trilhões), Qui(ntilhões), Sex, Set, Oct, Non, Dec
const ABREV = ['Mi', 'Bi', 'Tri', 'Qua', 'Qui', 'Sex', 'Set', 'Oct', 'Non', 'Dec'];
const num = x => {
  if (!(x >= 1e6)) return nf.format(Math.floor(x));
  let i = Math.min(ABREV.length - 1, Math.floor(Math.log10(x) / 3) - 2), v = x / 10 ** (6 + 3 * i); if (v < 1) v = x / 10 ** (6 + 3 * --i);
  return v >= 1e6 ? x.toExponential(2).replace('.', ',').replace('e+', 'e') : nf2.format(Math.floor(v * 100 + 1e-6) / 100) + ' ' + ABREV[i];
};
const creds = x => num(x) + (x >= 1e6 ? ' de créditos' : ' créditos');
const curto = x => x >= 1e6 ? num(x) : x >= 1e4 ? nf1.format(x / 1e3) + 'k' : nf.format(Math.ceil(x));
const val = (u, v) => ({ n: () => v < 100 ? nf1.format(v) : num(v), '%': () => nf1.format(v * 100) + '%', '%o': () => nf1.format(v * 100) + '% por onda', '%s': () => nf2.format(v * 100) + '% HP/s', x: () => nf2.format(v) + 'x',
  '/s': () => nf2.format(v) + '/s', s: () => nf1.format(v) + ' s', u: () => nf.format(Math.round(v)), r: () => nf2.format(v), '#': () => nf.format(v) })[u.f]();
const dur = s => s < 60 ? Math.ceil(s) + ' s' : s < 3600 ? Math.floor(s / 60) + ' min ' + Math.floor(s % 60) + ' s' : s < 86400 ? nf1.format(s / 3600) + ' h' : nf1.format(s / 86400) + ' dias';
function aviso(t, repete) { if (!repete && $('avisos').lastChild?.textContent === t) return; const p = document.createElement('p'); p.textContent = t; $('avisos').append(p); while ($('avisos').children.length > 3) $('avisos').firstChild.remove(); setTimeout(() => p.remove(), 3600); }

/* ---------- som ---------- */
let ac = null; const ultSom = {};
function som(k) {
  if (!S.som || !ac) return; const t = ac.currentTime, c = { tiro: [420, 180, .05, .025, 'square', .07], morte: [180, 60, .12, .05, 'triangle', .06], dano: [90, 45, .16, .1, 'sawtooth', .15], crit: [760, 240, .1, .06, 'square', .08], compra: [520, 880, .09, .06, 'triangle', .03], fim: [300, 70, .7, .12, 'sawtooth', 1] }[k];
  if (t - (ultSom[k] ?? -9) < c[5]) return; ultSom[k] = t;
  const o = ac.createOscillator(), g = ac.createGain(); o.type = c[4]; o.frequency.setValueAtTime(c[0], t); o.frequency.exponentialRampToValueAtTime(c[1], t + c[2]);
  g.gain.setValueAtTime(c[3], t); g.gain.exponentialRampToValueAtTime(.0001, t + c[2]); o.connect(g).connect(ac.destination); o.start(t); o.stop(t + c[2]);
}
addEventListener('pointerdown', () => { try { ac = ac || new AudioContext(); ac.resume().catch(() => {}); } catch (e) {} });

/* ---------- regras do hub ---------- */
const nivelP = id => S.pesq[id] || 0;
const geral = id => GERAIS.find(p => p.id === id), nomeDe = id => (MOTOR.PORID[id] || geral(id)).nome;
const alcance = () => B ? B.s.alc : F.total(MOTOR.PORID.alc, S.perm.alc || 0, 0, nivelP('alc'));
const total = (u, pe, pa, pq = nivelP(u.id)) => { const v = F.total(u, pe, pa, pq); return u.id === 'orbR' ? Math.min(v, alcance()) : v; };
const desconto = () => (1 - .004 * nivelP('otimizacao')) * (1 - F.descontoGrau(S.grauMax));
let ramo = { perm: 'ataque', bat: 'ataque' }, qtd = { perm: 1, bat: 1 }, aba = 'ini', cat = 'ataque', B = null;
// quantas atualizações o item aceita: 10.000, ou menos se o valor chega antes ao teto (GDD 8.4)
function nivelTeto(u, modo) {
  const pe = S.perm[u.id] || 0, pq = nivelP(u.id), cheio = n => { const [a, c] = modo === 'perm' ? [n, 0] : [pe, n]; return u.id === 'orbR' ? total(u, a, c) >= alcance() - 1e-9 : F.cheio(u, a, c, pq); };
  let a = 0, b = F.nivelMax(u) - (modo === 'perm' ? 0 : pe); if (!cheio(b)) return b;
  while (a < b) { const m = (a + b) >> 1; if (cheio(m)) b = m; else a = m + 1; }
  return a;
}
function plano(modo, u) {              // quanto a compra leva e quanto custa
  const n0 = (modo === 'perm' ? S.perm : B.part)[u.id] || 0, caixa = modo === 'perm' ? S.cred : B.sup;
  const outro = u.tipo !== 'conta' ? 0 : nivelP(u.id) + (modo === 'bat' ? S.perm[u.id] || 0 : S.ativas.some(a => a.id === u.id) ? 1 : 0);   // unidades já usadas do total
  const teto = u.tipo === 'conta' ? F.nivelMax(u, S.grauMax) - outro : nivelTeto(u, modo), k = modo === 'perm' ? desconto() : 1, quer = qtd[modo];
  let n = n0, tot = 0;
  while (n < teto && n - n0 < (quer || 500)) { const c = (modo === 'perm' ? F.custo(u, n + (u.tipo === 'conta' ? outro : 0), 'perm') : F.custo(u, MOTOR.degrau(B, u) + n - n0)) * k; if (!quer && tot + c > caixa && n > n0) break; tot += c; n++; }
  return { n0, qtd: n - n0, tot, teto: Math.max(teto, n0), max: n0 >= teto, pode: n > n0 && tot <= caixa };
}
function compra(modo, u) {
  const p = plano(modo, u); if (!p.pode) return false;
  if (modo === 'perm') { S.cred -= p.tot; S.perm[u.id] = p.n0 + p.qtd; salvar(); }
  else for (let i = 0; i < p.qtd && MOTOR.comprar(B, u); i++);
  som('compra'); return true;
}
function libera(u, moeda) {              // abre o item no permanente e na pesquisa
  const c = moeda === 'dia' ? F.libDia(u) : u.lib;
  if (S.grauMax < u.grau) { aviso(`${u.nome} abre no grau ${u.grau}`); return false; }
  if (S[moeda] < c) { aviso(`Faltam ${num(c - S[moeda])} ${moeda === 'dia' ? 'diamantes' : 'créditos'}`); return false; }
  S[moeda] -= c; S.lib[u.id] = true; salvar(true); som('compra'); aviso(u.nome + ' liberado'); return true;
}
// nos itens contados, preço e tempo seguem as unidades que o jogador já tem, somando permanente e pesquisa
const degrau = id => nivelP(id) + (conta(id) ? S.perm[id] || 0 : 0);
const custoP = id => geral(id)?.cred ? geral(id).cred(nivelP(id)) : F.custoPesq(MOTOR.PORID[id], degrau(id));
const diaP = id => geral(id)?.dia ? geral(id).dia(nivelP(id)) : 0;                     // só a velocidade também cobra diamantes
// com menos de 100 níveis, a pesquisa geral percorre a mesma curva de tempo em passos maiores
const tempoP = id => geral(id)?.seg ? F.segPesq(nivelP(id), nivelP('crono'), geral(id)) : F.segPesq(geral(id)?.niveis ? Math.round((nivelP(id) + 1) * PESQ.niveis / geral(id).niveis) - 1 : degrau(id), nivelP('crono'), MOTOR.PORID[id]);
const conta = id => MOTOR.PORID[id]?.tipo === 'conta';
// nível máximo da pesquisa: 100, ou o que falta para o total do jogo nos itens contados
// falta só a última unidade, que abre em um grau mais alto
const espera = (u, tem) => u.grauFim > S.grauMax && tem === u.cap - 1;
const maxP = id => conta(id) ? Math.max(nivelP(id), F.nivelMax(MOTOR.PORID[id], S.grauMax) - (S.perm[id] || 0)) : geral(id)?.niveis || F.pesqMax(MOTOR.PORID[id]);
// item que já está no valor máximo do jogo: pesquisar mais não mudaria nada
const cheioP = id => { const u = MOTOR.PORID[id]; return !!u && !conta(id) && u.tipo !== 'tempo' && total(u, S.perm[id] || 0, 0) >= (id === 'orbR' ? alcance() : u.pesqSoma ? 1 : u.cap) - 1e-9; };
function pesquisar(id) {                // um nível por vez: o próximo só começa quando o jogador pedir
  const desde = Date.now();
  if (nivelP(id) >= maxP(id) || cheioP(id) || S.cred < custoP(id) || S.dia < diaP(id)) return false;
  S.cred -= custoP(id); S.dia -= diaP(id); S.ativas.push({ id, ini: desde, fim: desde + tempoP(id) * 1000 }); return true;
}
function tickPesquisa() {               // também cobre o tempo com o jogo fechado (GDD 16)
  const ganhos = {}; let i = 0, mudou = false;
  while (i < S.ativas.length) {
    const a = S.ativas[i];
    if (a.fim > Date.now()) { i++; continue; }
    S.ativas.splice(i, 1); S.pesq[a.id] = nivelP(a.id) + 1; ganhos[a.id] = (ganhos[a.id] || 0) + 1; mudou = true;
  }
  if (mudou) { for (const id in ganhos) aviso(`Pesquisa concluída: ${nomeDe(id)} nível ${nivelP(id)}` + (ganhos[id] > 1 ? ` (+${ganhos[id]})` : '')); if (B) MOTOR.recalc(B); salvar(); }
  return mudou;
}
function resgatar() {
  if (!S.pend) return; const p = S.pend; S.pend = null; S.cred += p.cred; S.rec[p.grau] = Math.max(S.rec[p.grau] || 0, p.onda);
  if (p.cred) aviso(`Partida anterior encerrada na onda ${p.onda}: +${creds(p.cred)}`); salvar();
}

/* ---------- listas ---------- */
const CAD = '<svg width="13" height="14" viewBox="0 0 13 14" fill="currentColor" aria-hidden="true"><path d="M1 6h1.500V4.500a4 4 0 0 1 8 0V6H12v8H1ZM4.500 6h4V4.500a2 2 0 0 0-4 0Z"/></svg> ';
function linhas(modo) {
  const el = $(modo === 'perm' ? 'l-perm' : 'l-bat'), us = UPGRADES.filter(u => u.ramo === ramo[modo]);
  const ok = us.filter(u => MOTOR.liberado(S, u)), nao = us.filter(u => !MOTOR.liberado(S, u));
  const inicio = u => u.ramo === 'economia' && !u.lib, item = u => `<button class="up" data-up="${u.id}"><strong>${u.nome}</strong><small></small><em></em></button>`;
  const pri = ok.filter(inicio), resto = ok.filter(u => !inicio(u));
  el.innerHTML = (pri.length ? '<p class="tit">Prioridades do início</p>' + pri.map(item).join('') + (resto.length ? '<p class="tit">Mais à frente</p>' : '') : '') + resto.map(item).join('')
    + (modo === 'perm' && nao.length ? `<p class="tit">Bloqueados</p>` + nao.map(trava).join('') : '');
  el.scrollTop = 0; if (modo === 'bat') $('orbe').hidden = ramo.bat !== 'defesa' || !S.lib.orbQ; valores(modo);
}
function valores(modo) {
  const el = $(modo === 'perm' ? 'l-perm' : 'l-bat');
  for (const b of el.querySelectorAll('[data-up]')) {
    const u = MOTOR.PORID[b.dataset.up], p = plano(modo, u), pe = S.perm[u.id] || 0, pa = modo === 'bat' ? p.n0 : 0;
    const v = val(u, total(u, pe, pa)), d = val(u, modo === 'bat' ? total(u, pe, pa + p.qtd) : total(u, pe + p.qtd, 0));
    const dano = u.id === 'chq' ? ` do Dano (${num(total(u, pe, pa) * (modo === 'bat' ? B.s.dano : total(MOTOR.PORID.dano, S.perm.dano || 0, 0)))} por inimigo)` : '';
    const t = (u.tipo === 'conta' ? `${v} de ${u.cap}` : `Nível ${nf.format(p.n0 + (modo === 'bat' ? pe : 0))} de ${nf.format(p.teto + (modo === 'bat' ? pe : 0))} · ${v}${dano}`) + (p.max || v === d ? '' : ` → ${d}`), c = p.max ? espera(u, total(u, pe, pa)) ? `Grau ${u.grauFim}` : 'MÁX' : num(Math.ceil(p.tot)) + (p.qtd > 1 ? ` (+${p.qtd})` : '');
    if (b.children[1].textContent !== t) b.children[1].textContent = t;
    if (b.children[2].textContent !== c) b.children[2].textContent = c;
    b.classList.toggle('sem', !p.pode && !p.max); b.classList.toggle('max', p.max);
  }
  precos();
}
const precos = () => { for (const b of document.querySelectorAll('[data-lib]')) { const u = MOTOR.PORID[b.dataset.lib]; b.classList.toggle('ok', b.dataset.moeda === 'dia' ? S.dia >= F.libDia(u) : S.cred >= u.lib); } };
function trava(u) {
  if (u.pai) return `<div class="up trava"><strong>${CAD}${u.nome}</strong><small>Libera junto com ${MOTOR.PORID[u.pai].nome}</small></div>`;
  const filhos = UPGRADES.filter(x => x.pai === u.id).map(x => x.nome);
  const abre = filhos.length ? `<small>Abre também ${filhos.join(', ')}</small>` : '';
  if (S.grauMax < u.grau) return `<div class="up trava"><strong>${CAD}${u.nome}</strong><small>Chegue ao grau ${u.grau} para liberar (você está no ${S.grauMax}). Depois custa ${num(u.lib)} créditos ou ${num(F.libDia(u))} diamantes.</small>${abre}</div>`;
  return `<div class="up trava compra"><strong>${CAD}${u.nome}</strong><div><button data-lib="${u.id}" data-moeda="cred">${num(u.lib)} créditos</button><button data-lib="${u.id}" data-moeda="dia">${num(F.libDia(u))} diamantes</button></div>${abre}</div>`;
}
function avisoGrau() {                  // diz o que o novo grau permite liberar
  const n = UPGRADES.filter(u => u.grau === S.grauMax && u.lib && !S.lib[u.id]).map(u => u.nome);
  aviso(`Grau ${S.grauMax} aberto: +${ECON.diamantesPorGrau} diamantes` + (n.length ? `. Já pode liberar no hub: ${n.join(', ')}` : ''), n.length > 0);
}
function desenhaDesb() {
  const us = UPGRADES.filter(u => u.lib && !S.lib[u.id]).sort((a, b) => Math.max(a.grau - S.grauMax, 0) - Math.max(b.grau - S.grauMax, 0) || a.lib - b.lib);
  $('desb-info').textContent = us.length ? `${us.length === 1 ? '1 item' : us.length + ' itens'} para liberar, em créditos ou diamantes. Alguns esperam o grau indicado. O item abre nos permanentes, na partida e na pesquisa.` : 'Todos os itens estão liberados.';
  $('l-desb').innerHTML = us.map(trava).join(''); precos();
}
function efeitoP(u) {                   // o que a pesquisa do item já dá e o que o próximo nível dá
  const n = nivelP(u.id), pe = S.perm[u.id] || 0, max = n >= maxP(u.id);
  if (u.tipo === 'conta') { const t = total(u, pe, 0); return `${t} de ${u.cap} no total do jogo · ` + (t >= u.cap ? 'completo' : espera(u, t) ? `o último abre no grau ${u.grauFim}` : `cada nível dá +1`); }
  if (cheioP(u.id)) return `Já está no valor máximo: ${val(u, total(u, pe, 0))}`;
  if (u.pesqSoma) return `Chance ${val(u, total(u, pe, 0, n))}` + (max ? '' : ` → ${val(u, total(u, pe, 0, n + 1))}`) + (n < 50 ? ' · muito cara a partir do 50' : '');
  if (!F.valor(u, pe, 0)) return 'Só rende depois do 1º nível do item';
  const p = x => nf1.format(F.bonusItem(u, x) * 100) + '%', fino = v => v >= 1e4 ? num(v) : u.f[0] === '%' ? nf2.format(v * 100) + '%' : 'nus'.includes(u.f) ? nf2.format(v) + (u.f === 's' ? ' s' : '') : val(u, v), a = fino(total(u, pe, 0, n)), b = fino(total(u, pe, 0, n + 1));
  return `+${p(n)}` + (max ? '' : ` → +${p(n + 1)}`) + ` do valor · ${a}` + (max || a === b ? '' : ` → ${b}`);
}
function desenhaPesq() {
  const prox = PESQ.slots[S.slots - PESQ.slotsGratis];
  $('pesq-info').innerHTML = `${S.ativas.length} de ${S.slots} em andamento. Pague em Créditos: cada pesquisa faz um nível e para. Ela avança com o jogo fechado, e quanto maior o nível, mais tempo leva.` + (prox ? `<button class="sec" id="b-slot" ${S.dia < prox ? 'disabled' : ''}>Mais uma vaga: ${num(prox)} diamantes</button>` : '');
  const grupo = id => MOTOR.PORID[id]?.ramo || geral(id)?.ramo || 'geral';
  $('cat-pesq').innerHTML = GRUPOS.map(([g, t]) => { const k = S.ativas.filter(a => grupo(a.id) === g).length; return `<button data-cat="${g}" aria-pressed="${g === cat}">${t}${k ? ` (${k})` : ''}</button>`; }).join('');
  const item = (id, nome, ef) => {
    const n = nivelP(id);
    if (S.ativas.some(x => x.id === id)) return `<button class="up" data-acel="${id}"><strong>${nome} · nível ${n} de ${maxP(id)}</strong><small>${ef}</small><em></em><u><i></i></u></button>`;
    if (n >= maxP(id) || cheioP(id)) return `<div class="up max"><strong>${nome} · nível ${n} de ${maxP(id)}</strong><small>${ef}</small><em>${conta(id) && espera(MOTOR.PORID[id], total(MOTOR.PORID[id], S.perm[id] || 0, 0)) ? `Grau ${MOTOR.PORID[id].grauFim}` : 'MÁX'}</em></div>`;
    return `<button class="up ${S.cred < custoP(id) || S.dia < diaP(id) || S.ativas.length >= S.slots ? 'sem' : ''}" data-pesq="${id}"><strong>${nome} · nível ${n} de ${maxP(id)}</strong><small>${ef}</small><em>${diaP(id) ? `${creds(custoP(id))}<b>${num(diaP(id))} diamantes</b>` : num(Math.ceil(custoP(id)))}<span>${dur(tempoP(id))}</span></em></button>`;
  };
  const linhaG = p => S.grauMax < p.grau || p.pede && !nivelP(p.pede) ? `<div class="up trava"><strong>${CAD}${p.nome}</strong><small>${S.grauMax < p.grau ? `Abre no grau ${p.grau}` : `Abre com o 1º nível de ${nomeDe(p.pede)}`}. ${p.efeito(0)}</small></div>` : item(p.id, p.nome, p.efeito(nivelP(p.id)));
  const gerais = GERAIS.filter(p => (p.ramo || 'geral') === cat).map(linhaG).join('');
  if (cat === 'geral') $('l-pesq').innerHTML = gerais;
  else {
    const us = UPGRADES.filter(u => u.ramo === cat), nao = us.filter(u => !MOTOR.liberado(S, u));
    $('l-pesq').innerHTML = us.filter(u => MOTOR.liberado(S, u)).map(u => item(u.id, u.nome, efeitoP(u))).join('') + (gerais ? '<p class="tit">Minas internas</p>' + gerais : '') + (nao.length ? '<p class="tit">Bloqueados até liberar o item</p>' + nao.map(trava).join('') : '');
  }
  precos(); relogio();
}
function relogio() {
  for (const b of $('l-pesq').querySelectorAll('[data-acel]')) {
    const a = S.ativas.find(x => x.id === b.dataset.acel); if (!a) continue; const r = Math.max(0, (a.fim - Date.now()) / 1000);
    b.querySelector('i').style.width = Math.min(100, 100 * (Date.now() - a.ini) / (a.fim - a.ini)) + '%';
    b.querySelector('em').innerHTML = `${dur(r)}<span>concluir: ${num(F.acelerar(r))} ${F.acelerar(r) === 1 ? "diamante" : "diamantes"}</span>`;
  }
}
function moedas() { $('m-cred').textContent = num(S.cred); $('m-dia').textContent = num(S.dia); $('m-frag').textContent = num(S.frag); }
function desenhaGrau() {
  const g = S.grau, livre = g <= S.grauMax;
  $('g-nome').textContent = 'Grau ' + g; $('g-cred').textContent = nf2.format(F.creditoGrau(g)) + 'x'; $('g-ini').textContent = num(F.vidaGrau(g)) + 'x'; $('g-rec').textContent = S.rec[g] ? 'Onda ' + nf.format(S.rec[g]) : 'Nenhum';
  $('g-req').textContent = livre ? (g === S.grauMax && g < 50 ? `Chegue à onda ${ECON.ondaDesbloqueio} para abrir o grau ${g + 1} e ganhar ${ECON.diamantesPorGrau} diamantes` : '') : `Bloqueado: alcance a onda ${ECON.ondaDesbloqueio} no grau ${g - 1}`;
  $('b-iniciar').disabled = !livre; $('portao').classList.toggle('fechado', !livre); $('g-menos').disabled = g <= 1; $('g-mais').disabled = g >= Math.min(50, S.grauMax + 1);
}
function seg(id, ops, atual, fn) {
  $(id).innerHTML = ops.map(([v, t]) => `<button data-v="${v}" aria-pressed="${v == atual()}">${t}</button>`).join('');
  $(id).onclick = e => { const b = e.target.closest('button'); if (!b) return; fn(b.dataset.v); for (const x of $(id).children) x.setAttribute('aria-pressed', x === b); };
}
function resumo() {                     // o que está acontecendo no hub, na tela inicial
  const n = S.ativas.length, f = Math.min(...S.ativas.map(a => a.fim));
  $('s-pesq').textContent = n ? `${n} de ${S.slots} vagas em uso. Próxima termina em ${dur(Math.max(0, (f - Date.now()) / 1000)).replaceAll(' ', '\u00a0')}` : `Nenhuma em andamento, ${S.slots} vagas livres`;
  $('s-login').textContent = diaLogin() ? 'Pronto para receber na Loja' : 'Já recebido hoje';
  $('s-login').parentNode.classList.toggle('novo', diaLogin() > 0);
}
function desenhaAba() {
  for (const b of $('abas').children) b.setAttribute('aria-selected', b.dataset.aba === aba);
  $('hub').dataset.tela = aba;
  $('abas').lastElementChild.classList.toggle('novo', diaLogin() > 0);
  for (const k of ['ini', 'perm', 'pesq', 'desb', 'loja']) $('a-' + k).hidden = k !== aba;
  ({ ini: resumo, perm: () => linhas('perm'), pesq: desenhaPesq, desb: desenhaDesb, loja: desenhaLoja })[aba]();
}
function tudo() { moedas(); desenhaGrau(); desenhaAba(); }
for (const m of ['perm', 'bat']) {
  const s = m === 'perm' ? 'hub' : 'bat';
  seg('ramo-' + s, RAMOS, () => ramo[m], v => { ramo[m] = v; linhas(m); });
  seg('qtd-' + s, [[1, '1x'], [10, '10x'], [0, 'Máx']], () => qtd[m], v => { qtd[m] = +v; valores(m); });
}
document.addEventListener('click', e => {
  const b = e.target.closest('[data-aba],[data-cat],[data-up],[data-lib],[data-pesq],[data-acel],[data-loja],#b-slot'); if (!b) return; const d = b.dataset;
  if (d.loja) return naLoja(d.loja);
  if (d.aba) { aba = d.aba; desenhaAba(); }
  else if (d.cat) { cat = d.cat; desenhaPesq(); $('cat-pesq').querySelector('[aria-pressed=true]').focus(); }
  else if (d.up) { const m = B ? 'bat' : 'perm'; if (compra(m, MOTOR.PORID[d.up])) { b.classList.remove('pulo'); void b.offsetWidth; b.classList.add('pulo'); valores(m); moedas(); } }
  else if (d.lib) { if (libera(MOTOR.PORID[d.lib], d.moeda)) tudo();
  } else if (d.pesq) {
    if (S.ativas.length >= S.slots) aviso('Todas as vagas de pesquisa estão ocupadas'); else if (pesquisar(d.pesq)) { som('compra'); salvar(true); moedas(); desenhaPesq(); } else aviso(S.dia < diaP(d.pesq) ? 'Diamantes insuficientes' : 'Créditos insuficientes');
  } else if (d.acel) {
    const a = S.ativas.find(x => x.id === d.acel); if (!a) return; const c = F.acelerar(Math.max(0, a.fim - Date.now()) / 1000);
    if (S.dia < c) aviso('Diamantes insuficientes'); else { S.dia -= c; a.fim = Date.now(); tickPesquisa(); moedas(); desenhaPesq(); }
  } else if (b.id === 'b-slot') { const c = PESQ.slots[S.slots - PESQ.slotsGratis]; if (S.dia >= c) { S.dia -= c; S.slots++; salvar(true); moedas(); desenhaPesq(); } }
});
$('g-menos').onclick = () => { S.grau--; salvar(); desenhaGrau(); if (aba === 'loja') desenhaLoja(); };
$('g-mais').onclick = () => { S.grau++; salvar(); desenhaGrau(); if (aba === 'loja') desenhaLoja(); };

/* ---------- arte: cada figura é um arquivo em arte/. Troque o arquivo para trocar o desenho ---------- */
const ARTE = {}, TIROS = ['tiro', 'tiro-critico', 'tiro-super'], GOLPES = ['golpe', 'golpe-critico', 'golpe-super'];
for (const n of [...DADOS.TIPOS, 'chefe', 'mina', 'mina-interna', 'torre', 'canhao', 'arena', ...TIROS, ...GOLPES]) {
  const i = new Image(); i.onload = () => { const T = n === 'arena' ? 1600 : INIMIGOS[n] && n !== 'chefe' ? 144 : 256, k = T / Math.max(i.naturalWidth, i.naturalHeight), c = document.createElement('canvas');
    c.width = i.naturalWidth * k; c.height = i.naturalHeight * k; c.getContext('2d').drawImage(i, 0, 0, c.width, c.height); ARTE[n] = c; }; i.src = `arte/${n}.svg`;
}

/* ---------- batalha ---------- */
const tela = $('tela'), cx = tela.getContext('2d'); let W = 0, H = 0, dpr = 1, pausa = false, quadro = 0, raio = 300;
const medir = () => { const r = tela.getBoundingClientRect(); dpr = Math.min(2, devicePixelRatio || 1); W = r.width; H = r.height; tela.width = W * dpr; tela.height = H * dpr; };
const roTela = new ResizeObserver(medir); roTela.observe(tela);
const VEL_TESTE = 100, velMax = () => S.teste ? VEL_TESTE : F.velMax(nivelP('propulsao'));
function iniciar() {
  if (S.grau > S.grauMax) return;
  B = MOTOR.nova(S, S.grau); pausa = false; raio = B.s.alc + 85; S.vel = Math.min(S.vel, velMax());
  $('hub').hidden = true; $('batalha').hidden = false; document.body.classList.add('lutando'); $('campo').append($('avisos')); $('d-res').close(); scrollTo(0, 0);
  $('h-grau').textContent = 'Grau ' + B.grau; $('b-pausa').textContent = 'Pausar'; ondaVista = 0; medir(); linhas('bat'); mostraVel(); $('orb-pos').value = (S.orbPos ?? 1) * 100; mostraOrbe();
}
function mostraOrbe() { $('orb-val').textContent = `${Math.round(B.s.orbPos)} de ${Math.round(B.s.orbR)}`; }
$('orb-pos').oninput = e => { S.orbPos = e.target.value / 100; MOTOR.recalc(B); mostraOrbe(); };
$('orb-pos').onchange = () => salvar();
function mostraVel() { const m = velMax(); $('v-val').textContent = nf1.format(S.vel) + 'x'; $('v-menos').disabled = S.vel <= 1; $('v-mais').disabled = S.vel >= m; $('v-mais').title = m < 10 ? 'A pesquisa Velocidade do Jogo aumenta o limite' : ''; }
$('v-mais').onclick = () => { S.vel = Math.min(velMax(), S.vel < 10 ? Math.floor(S.vel) + 1 : [20, 50, 100].find(v => v > S.vel) || 100); mostraVel(); };
$('v-menos').onclick = () => { S.vel = S.vel > 10 ? [50, 20, 10].find(v => v < S.vel) : Math.max(1, Math.ceil(S.vel) - 1); mostraVel(); };
$('b-pausa').onclick = () => { pausa = !pausa; $('b-pausa').textContent = pausa ? 'Continuar' : 'Pausar'; };
$('b-fim').onclick = () => { if (B) acabar(true); };
$('b-iniciar').onclick = iniciar; $('r-denovo').onclick = iniciar;
$('r-hub').onclick = () => { $('d-res').close(); hub(); };
$('d-res').addEventListener('cancel', e => { e.preventDefault(); $('d-res').close(); hub(); });
function hub() { B = null; aba = 'ini'; $('batalha').hidden = true; $('hub').hidden = false; document.body.classList.remove('lutando'); document.body.append($('avisos')); tudo(); }
function acabar(quis) {
  const b = B; B = null; const x = MOTOR.extrato(b), dobro = S.passe ? 2 : 1, c = x.total * dobro, o = b.onda, novo = o > (S.rec[b.grau] || 0);
  S.pend = null; S.cred += c; S.partidas++; if (novo) S.rec[b.grau] = o; salvar(true); som('fim');
  $('r-tit').textContent = `Onda ${nf.format(o)}`; $('r-sub').textContent = (quis ? 'Partida encerrada.' : 'A torre caiu.') + (novo ? ' Novo recorde neste grau!' : ` Seu recorde neste grau é a onda ${S.rec[b.grau]}.`);
  $('r-dados').innerHTML = [['Créditos das ondas', num(x.ondas)], ['Bônus de créditos', num(x.bonus)], [`Multiplicador do grau ${b.grau}`, nf2.format(x.fator) + 'x'], ...(dobro > 1 ? [['Passe Sem Anúncios', '2x']] : []), ['Créditos ganhos', num(c)], ['Inimigos abatidos', num(b.abates)], ['Suprimentos obtidos', num(b.supTotal)], ['Créditos no total', num(S.cred)]].map(([a, v]) => `<div><dt>${a}</dt><dd>${v}</dd></div>`).join('');
  $('r-dobro').hidden = S.passe || !c; $('r-dobro').textContent = `Ver anúncio e dobrar: +${creds(c)}`;
  $('r-dobro').onclick = () => anuncio(() => {
    S.cred += c; salvar(true); som('compra'); $('r-dobro').hidden = true;
    for (const d of $('r-dados').children) { const t = d.firstChild.textContent; if (t === 'Créditos ganhos') d.lastChild.textContent = num(c * 2) + ' (2x)'; if (t === 'Créditos no total') d.lastChild.textContent = num(S.cred); }
  });
  $('d-res').showModal();
}

/* ---------- loja: login diário, marcos, anúncios e pacotes ---------- */
const data = (d = 0) => { const x = new Date(); x.setDate(x.getDate() + d); return x.toLocaleDateString('sv-SE'); };   // AAAA-MM-DD no fuso do jogador
const diaLogin = () => F.diaLogin(S.login, data(), data(-1));
const premio = p => [p.cred && creds(p.cred * F.creditoGrau(S.grauMax)), p.dia && `${p.dia} diamantes`].filter(Boolean).join(' + ');
const restaAnun = () => LOJA.anuncio.porDia - (S.anun.data === data() ? S.anun.n : 0);
const reais = v => v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
function pagarMarcos(g, onda) {         // cada marco paga uma vez por grau
  let i = S.marcos[g] || 0, d = 0; const de = i;
  while (i < LOJA.marcos.length && onda >= LOJA.marcos[i][0]) d += F.marcoDia(i++, g);
  if (i > de) { S.marcos[g] = i; S.dia += d; if (B) aviso(`Marco da onda ${nf.format(LOJA.marcos[i - 1][0])}: +${d} diamantes`); }
  return d;
}
function marcosAntigos() {              // paga os recordes feitos antes de os marcos existirem
  let d = 0; for (const g in S.rec) d += pagarMarcos(+g, S.rec[g]);
  if (d) { salvar(); aviso(`Marcos dos seus recordes: +${num(d)} diamantes`); }
}
let relAnun = 0;
function anuncio(ok) {                  // demonstração: a rede de anúncios entra aqui no app final. Fechar antes do fim não dá prêmio
  if (S.passe) return ok();
  let s = LOJA.anuncio.seg; const mostra = () => { $('an-tempo').textContent = s > 0 ? `Prêmio em ${s} s` : 'Prêmio liberado'; $('an-ok').disabled = s > 0; };
  clearInterval(relAnun); mostra(); $('d-anun').showModal(); relAnun = setInterval(() => { s--; mostra(); if (s <= 0) clearInterval(relAnun); }, 1000);
  $('an-ok').onclick = () => { $('d-anun').close(); ok(); };
}
$('d-anun').addEventListener('close', () => clearInterval(relAnun)); $('an-nao').onclick = () => $('d-anun').close();
function desenhaLoja() {
  const n = diaLogin(), feito = n ? n - 1 : S.login.dia, r = restaAnun(), g = S.grau, pagos = S.marcos[g] || 0, A = LOJA.anuncio;
  const linha = (attr, t, sub, em, off) => `<button class="up ${off ? 'sem' : ''}" ${attr} ${off ? 'disabled' : ''}><strong>${t}</strong><small>${sub}</small><em>${em}</em></button>`;
  $('l-loja').innerHTML = '<p class="tit">Grátis todo dia</p>'
    + `<div class="dias">${LOJA.login.map((p, i) => `<div class="${i < feito ? 'ok' : i === n - 1 ? 'hoje' : ''}"><b>Dia ${i + 1}</b>${p.cred ? `<span>${curto(p.cred * F.creditoGrau(S.grauMax))}<br>créd.</span>` : ''}${p.dia ? `<span class="d">${p.dia} diam.</span>` : ''}</div>`).join('')}</div>`
    + (n ? linha('data-loja="login"', `Receber o dia ${n}`, 'Perder um dia volta ao dia 1', premio(LOJA.login[n - 1])) : linha('', 'Login diário recebido', 'Volte amanhã para o próximo dia', 'OK', true))
    + linha('data-loja="anuncio"', S.passe ? 'Diamantes do dia' : 'Ver anúncio', `${r} de ${A.porDia} restantes hoje`, `${A.min} a ${A.max} diamantes`, r <= 0)
    + `<p class="tit">Marcos do grau ${g}${g >= LOJA.grauDobro ? ' (em dobro)' : ''}: uma vez por grau, pagos na hora</p><div class="dias seis">${LOJA.marcos.map(([o], i) => `<div class="${i < pagos ? 'ok' : ''}"><b>${nf.format(o)}</b><span class="d">${F.marcoDia(i, g)} diam.</span></div>`).join('')}</div>`
    + `<p class="tit">Pacotes de diamantes</p><p class="dica">${S.teste ? 'Modo de teste: tocar em um item simula a compra, sem cobrar nada.' : 'O pagamento ainda não está ligado neste protótipo. Nada é cobrado.'}</p>`
    + LOJA.pacotes.map(([p, d, b], i) => linha(`data-loja="${i}"`, `${num(d)} diamantes`, b ? `Já com ${b}% de bônus` : `${nf1.format(d / p)} diamantes por real`, reais(p), !S.teste)).join('')
    + linha('data-loja="passe"', 'Passe Sem Anúncios', S.passe ? (S.teste ? 'Ativo. Toque para desativar no teste' : 'Ativo') : 'Compra única. Remove os anúncios e dobra os créditos de toda partida', S.passe ? 'ATIVO' : reais(LOJA.passe), !S.teste);
}
function naLoja(k) {
  if (k === 'login') { const n = diaLogin(); if (!n) return; const p = LOJA.login[n - 1]; aviso(`Dia ${n}: +${premio(p)}`); S.cred += Math.floor((p.cred || 0) * F.creditoGrau(S.grauMax)); S.dia += p.dia || 0; S.login = { dia: n, data: data() }; }
  else if (k === 'anuncio') return restaAnun() > 0 && anuncio(() => {
    const A = LOJA.anuncio, d = A.min + Math.floor(Math.random() * (A.max - A.min + 1)); S.anun = { data: data(), n: LOJA.anuncio.porDia - restaAnun() + 1 }; S.dia += d;
    aviso(`+${d} ${d === 1 ? 'diamante' : 'diamantes'}`); som('compra'); salvar(true); tudo();
  });
  else if (!S.teste) return;            // sem pagamento de verdade, compra só existe no modo de teste
  else if (k === 'passe') S.passe = !S.passe;
  else { S.dia += LOJA.pacotes[k][1]; aviso(`Compra simulada: +${num(LOJA.pacotes[k][1])} diamantes`); }
  som('compra'); salvar(true); tudo();
}
let ondaVista = 0;
function mudouOnda() {
  // até três por onda, uma de cada ramo, juntas no mesmo aviso
  const calmo = S.vel <= 10;                // nas velocidades de teste os avisos de cada onda cobririam a tela
  if (calmo && B.gratis.length) aviso('Grátis nesta onda\n' + B.gratis.map(id => `${RAMOS.find(r => r[0] === MOTOR.PORID[id].ramo)[1]}: ${nomeDe(id)} +1`).join('\n'), true);
  if (B.gratis.length) { B.gratis.length = 0; valores('bat'); }
  ondaVista = B.onda; $('h-onda').textContent = 'Onda ' + nf.format(B.onda);
  const p = F.pesos(B.onda + 1), soma = p.reduce((a, c) => a + c, 0); $('prox').lastElementChild.innerHTML = DADOS.TIPOS.map((t, i) => [t, p[i]]).filter(x => x[1]).map(([t, v]) => `<span><img src="arte/${t}.svg" alt="">${INIMIGOS[t].nome}<b>${nf1.format(v / soma * 100)}%</b></span>`).join('') + ((B.onda + 1) % DADOS.CHEFE.cada ? '' : `<span><img src="arte/chefe.svg" alt="">${INIMIGOS.chefe.nome}<b>chefe</b></span>`);
  if (calmo && B.onda % DADOS.CHEFE.cada === 0) aviso(`Chefe nesta onda: ${INIMIGOS.chefe.nome}!`);
  if (B.onda >= ECON.ondaDesbloqueio && B.grau === S.grauMax && S.grauMax < 50) { S.grauMax++; S.dia += ECON.diamantesPorGrau; avisoGrau(); }
  pagarMarcos(B.grau, B.onda);
  S.pend = { onda: B.onda, grau: B.grau, cred: MOTOR.creditos(B) }; salvar();
}
function hudQuadro() {
  if (B.onda !== ondaVista) mudouOnda();
  $('h-sup').textContent = 'Suprimentos ' + num(B.sup); $('h-cred').textContent = `Créditos +${num(MOTOR.creditos(B))} (${nf2.format(F.creditoGrau(B.grau))}x)`;
  $('h-vida').firstElementChild.style.transform = `scaleX(${B.hp / B.s.hp})`; $('h-vida').lastElementChild.textContent = `${num(Math.ceil(B.hp))} / ${num(B.s.hp)}` + (B.muro > 0 ? ` · muro ${num(B.muro)}` : '');
  $('h-tempo').firstElementChild.style.transform = `scaleX(${B.tOnda / B.durOnda})`;
}
function desenha() {
  const R = Math.min(W, H) / 2; raio += (B.s.alc + 85 - raio) * .05; const k = R / raio;
  cx.setTransform(dpr, 0, 0, dpr, 0, 0); cx.fillStyle = '#5a382b'; cx.fillRect(0, 0, W, H);
  const oy = W < 560 ? H * .53 : H * .52; cx.translate(W / 2, oy); cx.scale(k, k);
  const A = Math.max(820, W / k * 1.02, H / k * 1.1); if (ARTE.arena) cx.drawImage(ARTE.arena, -A / 2, -A / 2, A, A);
  const circ = (x, y, r) => { cx.beginPath(); cx.arc(x, y, r, 0, 7); };
  cx.lineWidth = 2; cx.strokeStyle = '#ffe9a866'; cx.setLineDash([10, 8]); circ(0, 0, B.s.alc); cx.stroke(); cx.setLineDash([]);
  for (const m of B.minas) if (ARTE.mina) cx.drawImage(ARTE.mina, m.x - 13, m.y - 13, 26, 26);
  // mina interna: apagada enquanto está sendo refeita
  for (const m of B.internas) if (ARTE['mina-interna'] && m.x != null) { cx.globalAlpha = m.volta > 0 ? .25 : 1; cx.drawImage(ARTE['mina-interna'], m.x - 25, m.y - 25, 50, 50); cx.globalAlpha = 1; }
  if (B.muro > 0) { cx.lineWidth = 8; cx.strokeStyle = '#1d1311'; circ(0, 0, 66); cx.stroke(); cx.lineWidth = 4; cx.strokeStyle = '#c9d3d6'; circ(0, 0, 66); cx.stroke(); }
  const ini = [...B.ini].sort((a, b) => a.y - b.y), leve = ini.length > 24; let torre = false;   // com mais de 24 em campo, o número da vida só aparece nos feridos e nos chefes; com mais de 60, só nos chefes
  const dTorre = () => { torre = true; if (ARTE.torre) cx.drawImage(ARTE.torre, -40, -60, 80, 100);
    if (ARTE.canhao) { const rec = Math.max(0, 1 - (B.t - (B.tiro ?? -9)) / .1) * 5; cx.save(); cx.translate(0, -44); cx.rotate(B.mira); cx.drawImage(ARTE.canhao, -30 - rec, -32, 64, 64); cx.restore(); } };
  for (const e of ini) {
    if (!torre && e.y > 0) dTorre();
    const T = e.d.tam, pula = e.d.voa ? -14 + Math.sin(e.t * 6) * 4 : -Math.abs(Math.sin(e.t * 7)) * 4;
    cx.globalAlpha = Math.min(1, e.idade * 2.5);
    if (ini.length <= 60 || e.boss) { cx.fillStyle = '#1d131155'; cx.beginPath(); cx.ellipse(e.x, e.y + T * .4, T * .36, T * .12, 0, 0, 7); cx.fill(); }
    cx.save(); cx.translate(e.x, e.y + pula); if (e.x > 0 && e.tipo !== 'escudeiro' || e.x < 0 && e.tipo === 'escudeiro') cx.scale(-1, 1);
    if (e.hit > 0) cx.scale(1.12, .9);
    if (ARTE[e.tipo]) cx.drawImage(ARTE[e.tipo], -T / 2, -T / 2, T, T); else { cx.fillStyle = '#c8643c'; circ(0, 0, T / 2.4); cx.fill(); }
    cx.restore();
    const p = e.vida / e.max, L = T * .8, y = e.y - T * .62 + (e.d.voa ? -12 : 0);
    cx.fillStyle = '#1d1311'; cx.fillRect(e.x - L / 2 - 1.5, y - 1.5, L + 3, 7); cx.fillStyle = p > .6 ? '#7ccf5a' : p > .3 ? '#ffc23c' : '#ff5a3c'; cx.fillRect(e.x - L / 2, y, L * p, 4);
    if (e.escudo > 0) { cx.fillStyle = '#c9e6f2'; cx.fillRect(e.x - L / 2, y - 4, L * e.escudo / e.escMax, 3); }
    if (e.boss || !leve || p < 1 && ini.length <= 60) texto(curto(e.vida), e.x, y - 5, Math.max(11, 10 / k), '#fbeedd'); cx.globalAlpha = 1;
  }
  if (!torre) dTorre();
  if (B.s.tem('orbQ')) for (let i = 0; i < B.s.orbQ; i++) { const a = B.orbAng + i * Math.PI * 2 / B.s.orbQ; cx.fillStyle = '#1d1311'; circ(Math.cos(a) * B.s.orbPos, Math.sin(a) * B.s.orbPos, 11); cx.fill(); cx.fillStyle = '#6fd3da'; circ(Math.cos(a) * B.s.orbPos, Math.sin(a) * B.s.orbPos, 8); cx.fill(); }
  for (const p of B.proj) {
    const im = ARTE[TIROS[p.crit]], L = [34, 48, 60][p.crit] * (p.salto ? .8 : 1); if (!im) continue;
    cx.save(); cx.translate(p.x, p.y); cx.rotate(p.a || 0); cx.drawImage(im, -L * .7, -L / 2, L, L); cx.restore();
  }
  for (const f of B.fx) {
    const q = f.t / f.d; cx.globalAlpha = 1 - q;
    if (f.k === 'morte') { cx.fillStyle = '#ffe9a8'; for (let i = 0; i < 7; i++) { const a = i * .9 + f.x, r = f.r * (.4 + q * 1.3); circ(f.x + Math.cos(a) * r, f.y + Math.sin(a) * r, 5 * (1 - q) + 1); cx.fill(); } }
    else if (f.k === 'golpe') {
      const im = ARTE[GOLPES[f.crit]], T = [44, 74, 104][f.crit] * (.55 + .6 * Math.sqrt(q)); cx.globalAlpha = Math.min(1, 2 * (1 - q));
      if (im) { cx.save(); cx.translate(f.x, f.y + (f.voa ? -14 : 0)); cx.rotate(f.crit ? 0 : f.a || 0); cx.drawImage(im, -T / 2, -T / 2, T, T); cx.restore(); }
    }
    else if (f.k === 'num') { cx.globalAlpha = Math.min(1, 2 * (1 - q)); texto(curto(f.v) + '!'.repeat(f.crit % 3), f.x, f.y - 40 - q * 26, [17, 26, 34, 20][f.crit], ['#fbeedd', '#ffd23f', '#ff7a52', '#9fe6ea'][f.crit]); }
    else if (f.k === 'txt') texto(f.v, f.x, f.y - 26 - q * 22, 14, '#fbeedd');
    else { cx.strokeStyle = f.k === 'choque' ? '#9fe6ea' : '#ff9a35'; cx.lineWidth = 7 * (1 - q) + 1; circ(f.x, f.y, Math.max(1, f.r * q)); cx.stroke(); }
    cx.globalAlpha = 1;
  }
}
function texto(t, x, y, s, cor) { cx.font = `700 ${s}px "Barlow Condensed",sans-serif`; cx.textAlign = 'center'; cx.lineJoin = 'round'; cx.lineWidth = 3; cx.strokeStyle = '#1d1311'; cx.strokeText(t, x, y); cx.fillStyle = cor; cx.fillText(t, x, y); }

let antes = 0;
function laco(t) {
  requestAnimationFrame(laco); const dt = Math.min(.05, (t - antes) / 1000); antes = t; if (!B) return;
  if (!pausa && !document.querySelector('dialog[open]')) {
    // acima de 10x (teste) o passo é maior; se o aparelho não acompanhar, o quadro para em 30 ms e o jogo segue mais devagar
    const passo = S.vel > 10 ? 1 / 30 : 1 / 60, ate = performance.now() + 30;
    let r = dt * S.vel; while (r > 1e-6 && !B.fim && performance.now() < ate) { const p = Math.min(r, passo); MOTOR.passo(B, p); r -= p; }
    for (const s of new Set(B.sons)) som(s); B.sons.length = 0;
  }
  desenha(); hudQuadro(); if (++quadro % 12 === 0) { valores('bat'); mostraOrbe(); }
  if (B.fim) acabar(false);
}
setInterval(() => {
  const m = tickPesquisa(); if (m && B) valores('bat');
  if (!B && !$('hub').hidden) { if (m) { moedas(); desenhaAba(); } else if (aba === 'pesq') relogio(); else if (aba === 'ini') resumo(); }
  nuvem();
}, 1000);
addEventListener('keydown', e => { if (B && e.code === 'Space' && e.target === document.body) { e.preventDefault(); $('b-pausa').click(); } });

/* ---------- ajustes ---------- */
$('b-ajustes').onclick = () => { $('levar').open = false; $('lv-cod').value = ''; $('lv-cod').oninput(); delete $('lv-usar').dataset.certo; $('c-som').checked = S.som; $('c-teste').checked = S.teste; $('teste').hidden = !S.teste; $('b-zerar').textContent = 'Apagar meu progresso'; $('d-aj').showModal(); };
$('aj-ok').onclick = () => $('d-aj').close();
$('c-som').onchange = e => { S.som = e.target.checked; salvar(); };
$('c-teste').onchange = e => { S.teste = e.target.checked; $('teste').hidden = !S.teste; salvar(); if (!B) desenhaAba(); };
$('t-cred').onclick = () => { S.cred += 1e5; salvar(); tudo(); };
$('t-dia').onclick = () => { S.dia += 1000; salvar(); tudo(); };
$('t-pesq').onclick = () => { if (!S.ativas.length) return aviso('Nenhuma pesquisa em andamento'); for (const a of S.ativas) S.pesq[a.id] = Math.min(maxP(a.id), nivelP(a.id) + (conta(a.id) ? 1 : 10)); S.ativas = S.ativas.filter(a => nivelP(a.id) < maxP(a.id)); salvar(); tudo(); aviso('Pesquisas adiantadas'); };
$('t-grau').onclick = () => { if (S.grauMax < 50) { S.grauMax++; S.dia += ECON.diamantesPorGrau; salvar(); tudo(); avisoGrau(); } };
// leva o progresso de um aparelho para outro (por exemplo, do navegador para o app Android), como texto
$('lv-gerar').onclick = async () => {
  const c = $('lv-cod'); c.value = 'IT1:' + btoa(JSON.stringify(S)); c.select(); let ok = false;
  try { await navigator.clipboard.writeText(c.value); ok = true; } catch (e) { try { ok = document.execCommand('copy'); } catch (e) {} }
  $('lv-gerar').textContent = ok ? 'Código copiado' : 'Copie o código do campo acima';
};
$('lv-usar').onclick = e => {
  const n = lerCodigo($('lv-cod').value); if (!n) { e.target.textContent = 'Código inválido, confira se copiou inteiro'; return; }
  if (e.target.dataset.certo !== $('lv-cod').value) { e.target.dataset.certo = $('lv-cod').value; e.target.textContent = `Grau ${n.grauMax}, ${num(n.cred)} créditos. Tocar de novo substitui o progresso deste aparelho`; return; }
  for (const k in S) delete S[k]; Object.assign(S, n); salvar(true); $('lv-cod').value = ''; $('d-aj').close(); tudo(); aviso('Progresso recebido');
};
$('lv-cod').oninput = () => { $('lv-usar').textContent = 'Usar este código'; $('lv-gerar').textContent = 'Gerar código e copiar'; };
function lerCodigo(t) {
  try {
    const m = /^IT1:([A-Za-z0-9+/=]+)$/.exec(t.replace(/\s/g, '')), s = JSON.parse(atob(m[1])), ob = x => x && typeof x === 'object' && !Array.isArray(x);
    if (![s.v, s.cred, s.dia, s.grau, s.grauMax, s.slots].every(Number.isFinite) || ![s.perm, s.pesq, s.lib].every(ob) || !Array.isArray(s.ativas) || s.grauMax < 1 || s.grauMax > 50) return null;
    for (const o of [s.perm, s.pesq]) for (const k in o) if (!Number.isFinite(o[k])) return null;
    return migrar(Object.assign(novoSave(), s, { pend: null }));
  } catch (e) { return null; }
}
$('b-zerar').onclick = e => { if (e.target.textContent !== 'Tocar de novo para apagar tudo') { e.target.textContent = 'Tocar de novo para apagar tudo'; return; } for (const k in S) delete S[k]; Object.assign(S, novoSave()); salvar(true); $('d-aj').close(); tudo(); aviso('Progresso apagado'); };

resgatar(); marcosAntigos(); tickPesquisa(); tudo(); requestAnimationFrame(laco); ligarNuvem();
}
