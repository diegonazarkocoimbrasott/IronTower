// Simulação da batalha. Não desenha nada: recebe o save e avança em passos fixos.
const MOTOR = (() => {
  const D = typeof DADOS !== 'undefined' ? DADOS : require('./dados.js');
  const { TORRE, CHEFE, ECON, INIMIGOS, TIPOS, UPGRADES, F } = D;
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
  // o preço sobe a cada compra e também, bem menos, a cada nível ganho de graça (raiz quadrada, para as compras seguirem possíveis nas ondas altas)
  const degrau = (b, u) => { const p = b.pagos[u.id] || 0; return u.tipo === 'conta' ? p : p + ECON.pesoGratis * (Math.sqrt(1 + Math.max(0, (b.part[u.id] || 0) - p)) - 1); };
  function custo(b, u) { return F.custo(u, degrau(b, u)); }
  // item que já chegou ao teto de valor não pode mais ser comprado
  const noTeto = (b, u) => u.id === 'orbR' ? b.s.orbR >= b.s.alc - 1e-9 : F.cheio(u, b.save.perm[u.id] || 0, b.part[u.id] || 0, (b.save.pesq || {})[u.id] || 0);
  function comprar(b, u) {
    const n = b.part[u.id] || 0, c = custo(b, u);
    if (!liberado(b.save, u) || n + doHub(b.save, u) >= F.nivelMax(u, b.save.grauMax) || b.sup < c || noTeto(b, u)) return false;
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
    const n = F.qtd(b.onda), dt = F.ondaSeg(b.onda) * TORRE.spawn / n; b.durOnda = F.ondaSeg(b.onda);
    for (let i = 0; i < n; i++) {
      const boss = b.onda % CHEFE.cada === 0 && i === 0;
      b.fila.push({ em: b.t + i * dt, tipo: boss ? 'chefe' : sorteia(b.onda), boss, onda: b.onda, ata: b.nvAta, vid: b.nvVid });
    }
  }
  function nasce(b, q) {
    const d = q.boss ? F.chefe(q.onda) : INIMIGOS[q.tipo], a = Math.random() * Math.PI * 2, r = b.s.alc + TORRE.folgaSpawn;
    const k = F.forca(q.onda), vida = d.vida * k * F.vidaInimigo(q.vid, b.grau);
    if (b.ini.length >= TORRE.maxCampo && !q.boss) {   // campo cheio: o recém-chegado se junta a um igual (ou a qualquer um), que fica mais forte e paga pelos dois
      const vivos = b.ini.filter(e => e.vida > 0 && !e.boss), livres = vivos.filter(e => !e.pago), o = livres.find(e => e.tipo === q.tipo) || livres[0] || vivos[0];
      if (o) { o.vida += vida; o.max += vida; o.dano += d.dano * k * F.danoInimigo(q.ata, b.grau); o.sup += k * F.supInimigo(q.onda, b.grau) * d.ganho / o.d.ganho; o.k += k; b.abates++;
        if (o.pago) premiar(b, d, k * F.supInimigo(q.onda, b.grau), k);   // o outro já pagou ao chegar à torre: este paga agora
        return; }
    }
    b.ini.push({ id: b.id++, tipo: q.tipo, d, boss: q.boss, x: Math.cos(a) * r, y: Math.sin(a) * r, r, vida, max: vida,
      escudo: d.escudo ? vida * d.escudo : 0, escMax: d.escudo ? vida * d.escudo : 0, sup: k * F.supInimigo(q.onda, b.grau), k,
      dano: d.dano * k * F.danoInimigo(q.ata, b.grau), t: Math.random() * 3, golpe: 0, emp: 0, pago: false, previsto: 0, hit: 0, idade: 0 });
  }
  function ganhar(b, v) { b.sup += v; b.supTotal += v; }
  function pagar(b, e) {
    if (e.pago) return; e.pago = true; b.abates++;
    premiar(b, e.d, e.sup, e.k);
  }
  function premiar(b, d, sup, k) {
    ganhar(b, ECON.porAbate * d.ganho * sup * (1 + b.s.bDin));
    b.credExtra += ECON.creditoAbate * k * F.raridade(d) * b.s.mElim;
  }
  function curar(b, v) { b.hp = Math.min(b.s.hp, b.hp + v); }
  function fx(b, o) { if (b.fx.length < (o.k === 'num' || o.k === 'golpe' ? 40 : 70)) b.fx.push(Object.assign({ t: 0, d: .5 }, o)); }

  function ferir(b, e, dano, crit = -1) {   // crit -1: dano que não vem do canhão, sem número; 3: onda de choque
    if (e.vida <= 0) return;
    if (e.escudo > 0 && !(b.s.tem('qEsc') && Math.random() < b.s.qEsc)) {
      const a = Math.min(e.escudo, dano); e.escudo -= a; dano -= a;
    }
    if (e.d.armadura && !(b.s.tem('qArm') && Math.random() < b.s.qArm)) dano *= 1 - e.d.armadura;
    e.vida -= dano; e.hit = .12;
    if (crit >= 0) fx(b, { k: 'num', x: e.x + (Math.random() - .5) * 18, y: e.y, d: crit ? .8 : .5, v: dano, crit });
    if (b.s.tem('roubo')) curar(b, dano * b.s.roubo * .2);
    if (e.vida <= 0) morrer(b, e);
  }
  function morrer(b, e) { e.vida = 0; pagar(b, e); fx(b, { k: 'morte', x: e.x, y: e.y, d: .45, r: e.d.tam / 2, voa: e.d.voa }); b.sons.push('morte'); }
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
    // quanto mais raro, menos é empurrado, e só uma vez a cada 3 segundos: sem isso o campo inteiro ficava parado
    if (b.s.tem('empC') && !e.boss && b.t >= e.emp && Math.random() < b.s.empC) { e.emp = b.t + 3; const k = 1 + b.s.empF / F.raridade(e.d) / Math.max(dist, 1); e.x *= k; e.y *= k; }
  }
  function atirar(b, e, x = 0, y = -44, salto = 0, evita) {
    const p = { x, y, alvo: e, salto, evita, crit: sorteiaCrit(b) }; p.prev = previsao(b, p, e); e.previsto += p.prev; b.proj.push(p);
  }
  // Pedido do Diego (30/12/2026): só o necessário em cada inimigo. O alvo conta o dano dos tiros que já estão no ar.
  function previsao(b, p, e) {
    let d = b.s.dano * (p.salto ? .6 : 1);
    if (b.s.tem('metro')) d *= 1 + (b.s.metro - 1) * Math.min(1, Math.hypot(e.x, e.y) * .85 / 400);
    if (p.crit) d *= b.s.critD; if (p.crit === 2) d *= b.s.supD;
    return d * (1 - (e.d.armadura || 0));
  }
  const falta = e => e.vida > 0 && e.previsto < e.vida + e.escudo;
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
      ferir(b, e, b.s.dano * forca, 3);
      if (empurra) { e.x *= 1.8; e.y *= 1.8; }
    }
  }

  function passo(b, dt) {
    if (b.fim) return;
    const s = b.s; b.t += dt; b.tOnda += dt;
    if (b.tOnda >= b.durOnda) proximaOnda(b);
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
      const alvo = noAlc.find(falta);
      if (alvo) {
        b.recarga = Math.max(b.recarga, -dt) + 1 / (s.cad * (b.rajada > 0 ? 3 : 1));
        b.mira = Math.atan2(alvo.y + 44, alvo.x); b.tiro = b.t; b.sons.push('tiro');
        atirar(b, alvo);
        if (s.tem('multiC') && Math.random() < s.multiC) noAlc.filter(e => e !== alvo && falta(e)).slice(0, (s.tem('multiA') ? s.multiA : 2) - 1).forEach(e => atirar(b, e));
        if (s.tem('rajC') && b.rajada <= 0 && Math.random() < s.rajC) b.rajada = s.tem('rajD') ? s.rajD : 1;
      } else b.recarga = 0;
    }
    for (const p of b.proj) {
      if (p.alvo.vida <= 0) {                // o alvo morreu antes: o tiro vira para o mais próximo que ainda precisa, ou some
        let o, m = 160; for (const q of b.ini) if (q !== p.evita && falta(q)) { const r = Math.hypot(q.x - p.x, q.y - p.y); if (r < m && q.r <= s.alc + q.d.tam * .3) { m = r; o = q; } }
        if (!o) { p.fim = true; continue; }
        p.alvo = o; p.prev = previsao(b, p, o); o.previsto += p.prev;
      }
      const e = p.alvo, dx = e.x - p.x, dy = e.y - p.y, r = Math.hypot(dx, dy), v = TORRE.tiroVel * s.velT * dt;
      p.a = Math.atan2(dy, dx);
      if (r > v + 8) { p.x += dx / r * v; p.y += dy / r * v; continue; }
      p.fim = true; e.previsto = Math.max(0, e.previsto - p.prev);
      if (e.d.esquiva && Math.random() < e.d.esquiva) { fx(b, { k: 'txt', x: e.x, y: e.y, d: .6, v: 'esquiva' }); continue; }
      golpear(b, e, p.salto ? .6 : 1, p.crit, p.a);
      if (s.tem('ricC') && p.salto < (s.tem('ricA') ? s.ricA : 1) && Math.random() < s.ricC) {
        const o = b.ini.find(q => q !== e && falta(q) && q !== p.evita && Math.hypot(q.x - e.x, q.y - e.y) < s.ricR);
        if (o) atirar(b, o, e.x, e.y, p.salto + 1, e);
      }
    }
    // orbes: o toque elimina na hora, com escudo e armadura. O chefe passa por eles
    if (s.tem('orbQ')) {
      b.orbAng += s.orbV * TORRE.orbeGiro * dt;
      for (let i = 0; i < s.orbQ; i++) {
        const a = b.orbAng + i * Math.PI * 2 / s.orbQ, x = Math.cos(a) * s.orbPos, y = Math.sin(a) * s.orbPos;
        for (const e of b.ini) if (e.vida > 0 && !e.boss && Math.hypot(e.x - x, e.y - y) < e.d.tam * .4 + 9) morrer(b, e);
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
  return { nova, passo, recalc, comprar, custo, liberado, creditos, extrato, degrau, PORID, ORB_MIN, doHub };
})();
if (typeof module !== 'undefined') module.exports = MOTOR;
