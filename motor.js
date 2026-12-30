// Simulação da batalha. Não desenha nada: recebe o save e avança em passos fixos.
const MOTOR = (() => {
  const D = typeof DADOS !== 'undefined' ? DADOS : require('./dados.js');
  const { TORRE, ECON, INIMIGOS, TIPOS, UPGRADES, F } = D;
  const PORID = Object.fromEntries(UPGRADES.map(u => [u.id, u]));
  const liberado = (save, u) => u.pai ? !!save.lib[u.pai] : !u.lib || !!save.lib[u.id];

  const ORB_MIN = 60;
  function nova(save, grau) {
    const b = {
      grau, t: 0, onda: 0, tOnda: 0, fila: [], ini: [], proj: [], minas: [], internas: [], angInt: 0, fx: [], sons: [], gratis: [],
      part: {}, pagos: {}, sup: 0, supTotal: 0, abates: 0, credExtra: 0, nvAta: 0, nvVid: 0, recarga: 0, rajada: 0, orbAng: 0, tChq: 0, tMina: 0,
      reviv: 0, muro: 0, muroMorto: 0, mira: -Math.PI / 2, fim: false, id: 1, save, s: {},
    };
    recalc(b); b.hp = b.s.hp; b.muro = b.s.muroHp;
    proximaOnda(b);
    return b;
  }
  function recalc(b) {
    const antes = b.s.hp || 0, s = {};
    for (const u of UPGRADES) s[u.id] = F.total(u, b.save.perm[u.id] || 0, b.part[u.id] || 0, (b.save.pesq || {})[u.id] || 0);
    s.orbR = Math.min(s.orbR, s.alc);        // o orbe nunca passa do alcance do ataque
    s.orbPos = ORB_MIN + (s.orbR - ORB_MIN) * (b.save.orbPos ?? 1);   // distância escolhida pelo jogador
    s.tem = id => liberado(b.save, PORID[id]);
    const q = b.save.pesq || {}, I = F.minaInt; s.miQ = q.miQ || 0; s.miD = I.dano(q.miD || 0); s.miR = I.raio(q.miR || 0); s.miV = I.vel(q.miV || 0);
    s.muroHp = s.tem('muro') ? s.hp * s.muro * s.muroV : 0;
    b.s = s;
    if (antes && s.hp > antes) b.hp += s.hp - antes;
  }
  // níveis (ou unidades) que o item já traz do hub para a partida
  const doHub = (save, u) => (save.perm[u.id] || 0) + (u.tipo === 'conta' ? (save.pesq || {})[u.id] || 0 : 0);
  // só as compras pagas encarecem o item: nível ganho de graça não conta no preço
  function custo(b, u) { return F.custo(u, b.pagos[u.id] || 0); }
  // item que já chegou ao teto de valor não pode mais ser comprado
  const noTeto = (b, u) => u.id === 'orbR' ? b.s.orbR >= b.s.alc - 1e-9 : F.cheio(u, b.save.perm[u.id] || 0, b.part[u.id] || 0, (b.save.pesq || {})[u.id] || 0);
  function comprar(b, u) {
    const n = b.part[u.id] || 0, c = custo(b, u);
    if (!liberado(b.save, u) || n + doHub(b.save, u) >= F.nivelMax(u) || b.sup < c || noTeto(b, u)) return false;
    b.sup -= c; b.part[u.id] = n + 1; b.pagos[u.id] = (b.pagos[u.id] || 0) + 1; recalc(b);
    return true;
  }
  // No início de cada onda, cada ramo tem a sua chance de dar +1 nível a um item aberto dele, sem custo.
  // Itens contados (orbes, alvos, reviver) ficam de fora, porque cada unidade é cara de propósito.
  function melhoriasGratis(b) {
    for (const [ramo, g] of [['ataque', 'gAta'], ['defesa', 'gDef'], ['economia', 'gEco']]) {
      if (Math.random() >= b.s[g]) continue;
      const us = UPGRADES.filter(u => u.ramo === ramo && u.tipo !== 'conta' && liberado(b.save, u) && !noTeto(b, u) && (b.part[u.id] || 0) + doHub(b.save, u) < F.nivelMax(u));
      if (!us.length) continue;
      const u = us[Math.floor(Math.random() * us.length)];
      b.part[u.id] = (b.part[u.id] || 0) + 1; b.gratis.push(u.id); recalc(b);
    }
  }
  function sorteia(onda) {
    const p = F.pesos(onda); let r = Math.random() * p.reduce((a, c) => a + c, 0);
    for (let i = 0; i < p.length; i++) if ((r -= p[i]) < 0) return TIPOS[i];
    return 'comum';
  }
  function chefe(onda) { return onda < 50 ? 'eliteTerra' : onda < 100 ? 'eliteVoador' : ['eliteTerra', 'eliteVoador', 'colosso'][(onda / 10) % (onda < 2000 ? 2 : 3)];  }
  function proximaOnda(b) {
    if (b.onda > 0) {                       // onda superada
      ganhar(b, ECON.porOnda * F.supInimigo(b.onda, b.grau) * (1 + b.s.dOnda));
      b.credExtra += ECON.creditoOnda * b.s.mOnda;
      if (b.s.tem('recC') && Math.random() < b.s.recC) curar(b, b.s.hp * Math.min(b.s.recV, b.s.recM));
    }
    b.onda++; b.tOnda = 0;
    melhoriasGratis(b);
    if (!b.s.tem('sAta') || Math.random() >= b.s.sAta) b.nvAta++;
    if (!b.s.tem('sVid') || Math.random() >= b.s.sVid) b.nvVid++;
    const n = F.qtd(b.onda), dt = TORRE.spawnSeg / n;
    for (let i = 0; i < n; i++) {
      const boss = b.onda % 10 === 0 && i === n - 1;
      b.fila.push({ em: b.t + i * dt, tipo: boss ? chefe(b.onda) : sorteia(b.onda), boss, onda: b.onda, ata: b.nvAta, vid: b.nvVid });
    }
  }
  function nasce(b, q) {
    const d = INIMIGOS[q.tipo], a = Math.random() * Math.PI * 2, r = b.s.alc + TORRE.folgaSpawn;
    const vida = d.vida * F.vidaInimigo(q.vid, b.grau);
    b.ini.push({ id: b.id++, tipo: q.tipo, d, boss: q.boss, x: Math.cos(a) * r, y: Math.sin(a) * r, r, vida, max: vida,
      escudo: d.escudo ? vida * d.escudo : 0, escMax: d.escudo ? vida * d.escudo : 0, sup: F.supInimigo(q.onda, b.grau),
      dano: d.dano * F.danoInimigo(q.ata, b.grau), t: Math.random() * 3, golpe: 0, pago: false, previsto: 0, orb: 0, hit: 0, idade: 0 });
  }
  function ganhar(b, v) { b.sup += v; b.supTotal += v; }
  function pagar(b, e) {
    if (e.pago) return; e.pago = true; b.abates++;
    const v = ECON.porAbate * e.d.ganho * e.sup * (1 + b.s.bDin);
    ganhar(b, v);
    b.credExtra += ECON.creditoAbate * b.s.mElim;
  }
  function curar(b, v) { b.hp = Math.min(b.s.hp, b.hp + v); }
  function fx(b, o) { if (b.fx.length < 160) b.fx.push(Object.assign({ t: 0, d: .5 }, o)); }

  function ferir(b, e, dano, crit = -1) {   // crit -1: dano que não vem do canhão, sem número
    if (e.vida <= 0) return;
    if (e.escudo > 0 && !(b.s.tem('qEsc') && Math.random() < b.s.qEsc)) {
      const a = Math.min(e.escudo, dano); e.escudo -= a; dano -= a;
    }
    if (e.d.armadura && !(b.s.tem('qArm') && Math.random() < b.s.qArm)) dano *= 1 - e.d.armadura;
    e.vida -= dano; e.hit = .12;
    if (crit >= 0) fx(b, { k: 'num', x: e.x + (Math.random() - .5) * 18, y: e.y, d: crit ? .8 : .5, v: dano, crit });
    if (b.s.tem('roubo')) curar(b, dano * b.s.roubo * .2);
    if (e.vida <= 0) { pagar(b, e); fx(b, { k: 'morte', x: e.x, y: e.y, d: .45, r: e.d.tam / 2, voa: e.d.voa }); b.sons.push('morte'); }
  }
  // crit: 0 normal, 1 crítico, 2 supercrítico. Sorteado no disparo, para o tiro já sair com a imagem certa.
  const sorteiaCrit = b => Math.random() >= b.s.critC ? 0 : b.s.tem('supC') && Math.random() < b.s.supC ? 2 : 1;
  function golpear(b, e, forca, crit, a) {
    const dist = Math.hypot(e.x, e.y); let d = b.s.dano * forca;
    if (b.s.tem('metro')) d *= 1 + (b.s.metro - 1) * Math.min(1, dist / 400);
    if (crit) d *= b.s.critD;
    if (crit === 2) d *= b.s.supD;
    fx(b, { k: 'golpe', x: e.x, y: e.y, d: crit ? .32 : .2, crit, a, voa: e.d.voa });
    if (crit) b.sons.push('crit');
    ferir(b, e, d, crit);
    if (b.s.tem('empC') && !e.boss && Math.random() < b.s.empC) { const k = 1 + b.s.empF / Math.max(dist, 1); e.x *= k; e.y *= k; }
  }
  function atirar(b, e, x = 0, y = -44, salto = 0, evita) {
    b.proj.push({ x, y, alvo: e, salto, evita, crit: sorteiaCrit(b) }); e.previsto += b.s.dano;
  }
  function danoTorre(b, e) {
    if (!e.pago) pagar(b, e);                // GDD 3.6: quem chega à torre também paga
    let d = e.dano;
    const tipo = e.d.voa || e.d.elite ? 'dEne' : 'dFis';
    if (b.s.tem(tipo)) d *= 1 - b.s[tipo];
    d = Math.max(d * .2, d - (b.s.tem('dAbs') ? b.s.dAbs : 0) - b.s.dAbs2);
    if (b.muro > 0 && !e.d.voa) { b.muro -= d; if (b.muro <= 0) b.muroMorto = b.s.muroT; }
    else { b.hp -= d; b.sons.push('dano'); }
    fx(b, { k: 'impacto', x: e.x, y: e.y, d: .25, r: 18 });
    if (b.s.tem('esp')) ferir(b, e, b.s.dano * b.s.esp);
    if (b.hp <= 0) {
      if (b.reviv < b.s.rev) { b.reviv++; b.hp = b.s.hp * .5; choque(b, 2, true); }
      else { b.hp = 0; b.fim = true; }
    }
  }
  function choque(b, forca, empurra) {
    fx(b, { k: 'choque', x: 0, y: 0, d: .5, r: b.s.alc });
    for (const e of b.ini) if (Math.hypot(e.x, e.y) < b.s.alc) {
      ferir(b, e, b.s.dano * forca);
      if (empurra) { e.x *= 1.8; e.y *= 1.8; }
    }
  }

  function passo(b, dt) {
    if (b.fim) return;
    const s = b.s; b.t += dt; b.tOnda += dt;
    if (b.tOnda >= TORRE.ondaSeg) proximaOnda(b);
    while (b.fila.length && b.fila[0].em <= b.t) nasce(b, b.fila.shift());
    if (s.regen) curar(b, s.hp * s.regen * dt);
    if (s.muroHp) {
      if (b.muroMorto > 0) { b.muroMorto -= dt; if (b.muroMorto <= 0) b.muro = s.muroHp; }
      else if (b.muro <= 0) b.muro = s.muroHp;
    }
    // inimigos
    for (const e of b.ini) {
      e.t += dt; e.idade += dt; if (e.hit > 0) e.hit -= dt;
      const r = Math.hypot(e.x, e.y) || 1; e.r = r;
      const lim = (b.muro > 0 && !e.d.voa ? 66 : TORRE.raioTorre) + e.d.tam * .28;
      if (e.d.regen && e.vida > 0) e.vida = Math.min(e.max, e.vida + e.max * e.d.regen * dt);
      if (r > lim) {
        let v = e.d.vel; if (e.d.sprint && e.t % 3 < 1) v *= 2;
        const k = Math.max(lim, r - v * dt) / r; e.x *= k; e.y *= k;
      } else { e.golpe -= dt; if (e.golpe <= 0) { e.golpe = 1.2; danoTorre(b, e); if (b.fim) return; } }
    }
    // canhão: mira o mais próximo que ainda não vai morrer com os tiros no ar
    b.recarga -= dt; if (b.rajada > 0) b.rajada -= dt;
    if (b.recarga <= 0) {
      const noAlc = b.ini.filter(e => e.vida > 0 && e.r <= s.alc + e.d.tam * .3).sort((p, q) => p.r - q.r);
      const alvo = noAlc.find(e => e.previsto < e.vida + e.escudo) || noAlc[0];
      if (alvo) {
        b.recarga = Math.max(b.recarga, -dt) + 1 / (s.cad * (b.rajada > 0 ? 3 : 1));
        b.mira = Math.atan2(alvo.y + 44, alvo.x); b.tiro = b.t; b.sons.push('tiro');
        atirar(b, alvo);
        if (s.tem('multiC') && Math.random() < s.multiC) noAlc.filter(e => e !== alvo).slice(0, (s.tem('multiA') ? s.multiA : 2) - 1).forEach(e => atirar(b, e));
        if (s.tem('rajC') && b.rajada <= 0 && Math.random() < s.rajC) b.rajada = s.tem('rajD') ? s.rajD : 1;
      } else b.recarga = 0;
    }
    for (const p of b.proj) {
      const e = p.alvo, dx = e.x - p.x, dy = e.y - p.y, r = Math.hypot(dx, dy), v = 620 * dt;
      p.a = Math.atan2(dy, dx);
      if (r > v + 8) { p.x += dx / r * v; p.y += dy / r * v; continue; }
      p.fim = true; e.previsto = Math.max(0, e.previsto - s.dano);
      if (e.vida <= 0) continue;
      if (e.d.esquiva && Math.random() < e.d.esquiva) { fx(b, { k: 'txt', x: e.x, y: e.y, d: .6, v: 'esquiva' }); continue; }
      golpear(b, e, p.salto ? .6 : 1, p.crit, p.a);
      if (s.tem('ricC') && p.salto < (s.tem('ricA') ? s.ricA : 1) && Math.random() < s.ricC) {
        const o = b.ini.find(q => q !== e && q.vida > 0 && q !== p.evita && Math.hypot(q.x - e.x, q.y - e.y) < s.ricR);
        if (o) atirar(b, o, e.x, e.y, p.salto + 1, e);
      }
    }
    // orbes
    if (s.tem('orbQ')) {
      b.orbAng += s.orbV * dt;
      for (let i = 0; i < s.orbQ; i++) {
        const a = b.orbAng + i * Math.PI * 2 / s.orbQ, x = Math.cos(a) * s.orbPos, y = Math.sin(a) * s.orbPos;
        for (const e of b.ini) if (e.vida > 0 && b.t > e.orb && Math.hypot(e.x - x, e.y - y) < e.d.tam * .4 + 9) { e.orb = b.t + .5; ferir(b, e, s.dano * s.orbD); }
      }
    }
    if (s.tem('chq') && (b.tChq += dt) >= s.chqF) { b.tChq = 0; choque(b, s.chq); }
    // minas normais: ficam além do campo de tiro (pedido do Diego). Um sorteio por segundo; voadores passam por cima (GDD 3.3)
    if (s.minC > 0 && (b.tMina += dt) >= 1) {
      b.tMina = 0;
      if (Math.random() < s.minC && b.minas.length < 40) { const a = Math.random() * 6.283, r = s.alc + 15 + Math.random() * 65; b.minas.push({ x: Math.cos(a) * r, y: Math.sin(a) * r }); }
    }
    for (const m of b.minas) if (b.ini.some(e => !e.d.voa && e.vida > 0 && Math.hypot(e.x - m.x, e.y - m.y) < 24)) {
      m.fim = true; fx(b, { k: 'boom', x: m.x, y: m.y, d: .4, r: s.minR });
      for (const e of b.ini) if (!e.d.voa && Math.hypot(e.x - m.x, e.y - m.y) < s.minR + e.d.tam * .3) ferir(b, e, s.dano * s.minD);
    }
    // minas internas: giram devagar dentro do campo de tiro, explodem ao toque e voltam depois de um tempo
    if (s.miQ) {
      b.angInt += s.miV * dt; const r = s.alc * F.minaInt.distancia;
      while (b.internas.length < s.miQ) b.internas.push({ volta: 0 });
      b.internas.forEach((m, i) => {
        const a = b.angInt + i * Math.PI * 2 / s.miQ; m.x = Math.cos(a) * r; m.y = Math.sin(a) * r;
        if (m.volta > 0) { m.volta -= dt; return; }
        if (!b.ini.some(e => !e.d.voa && e.vida > 0 && Math.hypot(e.x - m.x, e.y - m.y) < 34)) return;
        m.volta = F.minaInt.refaz; fx(b, { k: 'boom', x: m.x, y: m.y, d: .6, r: s.miR });
        for (const e of b.ini) if (!e.d.voa && Math.hypot(e.x - m.x, e.y - m.y) < s.miR + e.d.tam * .3) ferir(b, e, s.dano * s.miD);
      });
    }
    b.ini = b.ini.filter(e => e.vida > 0); b.proj = b.proj.filter(p => !p.fim); b.minas = b.minas.filter(m => !m.fim);
    for (const f of b.fx) f.t += dt; b.fx = b.fx.filter(f => f.t < f.d);
    if (b.sons.length > 20) b.sons.length = 20;
  }
  // créditos da partida, com as parcelas antes do multiplicador do grau (GDD 6.1)
  function extrato(b) {
    const fator = F.creditoGrau(b.grau), ondas = F.creditos(Math.max(0, b.onda - 1), 1), bonus = b.credExtra;
    return { ondas, bonus, fator, total: Math.floor((ondas + bonus) * fator) };
  }
  const creditos = b => extrato(b).total;
  return { nova, passo, recalc, comprar, custo, liberado, creditos, extrato, PORID, ORB_MIN, doHub };
})();
if (typeof module !== 'undefined') module.exports = MOTOR;
