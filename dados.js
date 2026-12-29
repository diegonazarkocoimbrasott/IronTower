// IRON TOWER: todos os números do jogo ficam aqui. Mude um valor, salve e recarregue.
// "GDD x.y" indica a seção do documento. "AJUSTE" indica um valor que o documento não define.
const DADOS = (() => {
  const VERSAO = 'Protótipo v5.1';

  // AJUSTE: a tabela 8.1 dá +1,5% por nível em Dano; a fórmula de vínculo (GDD 8) dá +15%.
  // Usamos a fórmula. Os outros ganhos percentuais da tabela sobem na mesma proporção.
  const ESCALA_GANHO = 10;

  const TORRE = { ondaSeg: 8, spawnSeg: 5, raioTorre: 34, folgaSpawn: 110, vidaBase: 1000 };
  const ECON = {
    porAbate: 14, porOnda: 40,        // SUPRIMENTOS (AJUSTE)
    creditoPorOnda: 20,               // basePartida = 20 × onda (AJUSTE, ver GDD 7.1)
    curva: 1.18,                      // GDD 8.5
    creditoAbate: 2, creditoOnda: 40, // CRÉDITOS extras de Moedas por Eliminação e por Onda, com 100% (AJUSTE)
    diamantesPorGrau: 100,            // GDD 6.3
    ondaDesbloqueio: 100,             // GDD 6.3
  };

  // GDD 3.3 e 5.2. vel em unidades por segundo. arte = arquivo em arte/
  const INIMIGOS = {
    comum:       { nome: 'Comum',             vida: 100, dano: 10, vel: 36, ganho: 1.0, tam: 46 },
    rapido:      { nome: 'Rápido',            vida: 60,  dano: 6,  vel: 62, ganho: 0.9, tam: 42 },
    tanque:      { nome: 'Tanque',            vida: 300, dano: 15, vel: 23, ganho: 1.4, tam: 58, armadura: .15 },
    voador:      { nome: 'Voador',            vida: 120, dano: 12, vel: 56, ganho: 1.1, tam: 46, voa: 1 },
    voadorPesado:{ nome: 'Voador Pesado',     vida: 260, dano: 18, vel: 44, ganho: 1.3, tam: 60, voa: 1 },
    escudeiro:   { nome: 'Escudeiro',         vida: 160, dano: 12, vel: 36, ganho: 1.2, tam: 50, escudo: .5 },
    blindado:    { nome: 'Blindado',          vida: 200, dano: 14, vel: 36, ganho: 1.4, tam: 52, armadura: .3 },
    eliteTerra:  { nome: 'Elite Terrestre',   vida: 400, dano: 25, vel: 34, ganho: 2.0, tam: 62, armadura: .15, elite: 1 },
    eliteVoador: { nome: 'Elite Voador',      vida: 450, dano: 28, vel: 54, ganho: 2.1, tam: 64, voa: 1, esquiva: .2, elite: 1 },
    regenerador: { nome: 'Regenerador',       vida: 220, dano: 12, vel: 36, ganho: 1.5, tam: 50, regen: .03 },
    corredor:    { nome: 'Corredor de Prova', vida: 150, dano: 20, vel: 50, ganho: 1.6, tam: 46, sprint: 1 },
    colosso:     { nome: 'Colosso',           vida: 600, dano: 30, vel: 22, ganho: 3.0, tam: 76, armadura: .15, elite: 1 },
  };
  // GDD 5.1: [última onda da faixa, pesos na ordem de INIMIGOS]
  const PESOS = [
    [10,   [100,0,0,0,0,0,0,0,0,0,0,0]],
    [25,   [55,20,15,10,0,0,0,0,0,0,0,0]],
    [50,   [35,20,18,12,8,7,0,0,0,0,0,0]],
    [100,  [20,15,16,14,10,8,9,0,0,0,0,0]],
    [200,  [12,12,14,14,10,8,9,8,5,8,0,0]],
    [400,  [8,10,12,13,10,8,9,8,6,8,8,0]],
    [700,  [5,8,10,12,10,8,9,8,7,8,8,7]],
    [1000, [4,7,9,11,10,8,9,8,8,8,8,8]],
    [1/0,  [3,6,8,10,10,8,9,8,8,8,8,8]],
  ];

  // tipo: mult = b×(1+g×N) | soma = b+g×N | conta = b+níveis | tempo = b÷(1+g×N)
  // N = nível permanente × 0,5 + nível da partida (GDD 8). g já inclui ESCALA_GANHO quando E().
  const E = x => x * ESCALA_GANHO / 100;
  const U = (ramo, id, nome, custo, tipo, b, g, cap, f, req, nivel, lib, pai) =>
    ({ ramo, id, nome, custo, tipo, b, g, cap, f, req, nivel, lib, pai });
  const A = 'ataque', D = 'defesa', M = 'economia', INF = 1/0;
  const UPGRADES = [
    U(A,'dano','Dano',100,'mult',68,E(1.5),INF,'n'),
    U(A,'cad','Velocidade de Ataque',125,'mult',2.2,E(.8),11,'/s'),
    U(A,'critD','Dano Crítico',75,'mult',1.5,E(2)/2,INF,'x'),
    U(A,'critC','Chance de Dano Crítico',150,'soma',.05,E(.05),.75,'%'),
    U(A,'alc','Alcance do Ataque',110,'mult',200,E(.03)*2,400,'u'),
    U(A,'metro','Dano por Metro',90,'soma',1,E(.5),3,'x','penetracao',20,12000),
    U(A,'multiC','Chance de Multidisparo',175,'soma',.05,E(.05),.6,'%','mira',25,18000),
    U(A,'multiA','Alvos de Multidisparo',250,'conta',2,1,8,'#','mira',50,40000),
    U(A,'rajC','Chance de Rajada',160,'soma',.03,E(.04),.5,'%','cadencia',30,22000),
    U(A,'rajD','Duração de Rajada',120,'mult',1,E(.3),INF,'s','cadencia',60,55000),
    U(A,'ricC','Chance de Ricochete',140,'soma',.05,E(.05),.6,'%','sensores',35,30000),
    U(A,'ricA','Alvos de Ricochete',225,'conta',1,1,6,'#','sensores',70,75000),
    U(A,'ricR','Alcance do Ricochete',130,'mult',80,E(.1),150,'u',null,0,0,'ricC'),
    U(A,'supC','Chance de Supercrítico',200,'soma',.03,E(.03),.4,'%','cripto',40,42000),
    U(A,'supD','Multiplicador de Supercrítico',150,'mult',2,E(.5),INF,'x','cripto',80,90000),
    U(A,'qEsc','Quebra de Escudo',190,'soma',.05,E(.05),.8,'%','municao',45,48000),
    U(A,'qArm','Chance de Quebra de Armadura',210,'soma',.05,E(.04),.7,'%','municao',90,110000),

    U(D,'hp','HP da Torre',100,'mult',TORRE.vidaBase,E(2),INF,'n'),
    U(D,'regen','Regeneração de Vida',90,'soma',0,.0005,.05,'%s'),
    U(D,'dFis','Defesa Física',150,'soma',0,E(.03),.9,'%','couraca',25,20000),
    U(D,'dEne','Defesa Energética',150,'soma',0,E(.03),.9,'%','chassi',30,24000),
    U(D,'dAbs','Defesa Absoluta',125,'soma',0,1,500,'n','nano',35,28000),
    U(D,'esp','Dano de Espinhos',110,'soma',0,E(1),INF,'%','retaliacao',30,20000),
    U(D,'roubo','Roubo de Vida',170,'soma',0,E(.02),.25,'%','cripto',50,40000),
    U(D,'empC','Chance de Empurrar',150,'soma',.03,E(.04),.6,'%','couraca',40,32000),
    U(D,'empF','Força do Empurrão',130,'mult',30,E(.5),INF,'u','couraca',60,50000),
    U(D,'orbV','Velocidade do Orbe',120,'mult',1.2,E(.3),INF,'r',null,0,0,'orbQ'),
    U(D,'orbQ','Quantidade de Orbes',225,'conta',1,1,8,'#','reator',45,45000),
    U(D,'chq','Onda de Choque',140,'soma',.5,E(.5),INF,'%','reator',60,50000),
    U(D,'chqF','Frequência da Onda de Choque',150,'tempo',10,E(.5),0,'s',null,0,0,'chq'),
    U(D,'minC','Chance de Mina Terrestre',175,'soma',0,E(.04),.5,'%'),
    U(D,'minD','Dano da Mina Terrestre',140,'mult',2,E(1),INF,'%'),
    U(D,'minR','Área da Mina Terrestre',130,'mult',50,E(.3),INF,'u'),
    U(D,'rev','Chance de Reviver',1000,'conta',0,1,3,'#'),
    U(D,'muro','Muro de Escudo',150,'soma',.2,E(.5)/2,INF,'%','chassi',70,70000),
    U(D,'muroV','Vida do Muro',140,'mult',1,E(1.5),INF,'x','chassi',80,85000),
    U(D,'muroT','Tempo de Reconstrução do Muro',130,'tempo',25,E(.2),0,'s',null,0,0,'muro'),
    U(D,'dAbs2','Defesa Absoluta adicional',625,'soma',0,1,500,'n'),

    // Economia: pedido do Diego (29/12/2026). Dinheiro, moedas e melhorias abrem o jogo;
    // os saltos de nível do inimigo ficam para bem mais à frente.
    // AJUSTE: com os ganhos do GDD 8.3, estas compras quase nunca se pagavam. O último fator de g corrige isso.
    U(M,'bDin','Bônus de Dinheiro',320,'soma',0,E(.5)*3,INF,'%'),
    U(M,'dOnda','Dinheiro por Onda',360,'soma',0,E(1)*4,INF,'%'),
    U(M,'mElim','Moedas por Bônus de Eliminação',360,'soma',0,E(1),INF,'%'),
    U(M,'mOnda','Moedas por Onda',320,'soma',0,E(.5),INF,'%'),
    U(M,'gAta','Melhoria de Ataque Gratuita',400,'soma',.05,E(.02)*5,.5,'%'),
    U(M,'gDef','Melhoria de Defesa Gratuita',400,'soma',.05,E(.02)*5,.5,'%'),
    U(M,'gEco','Melhoria de Economia Gratuita',400,'soma',.05,E(.02)*5,.5,'%'),
    U(M,'recV','Valor de Recuperação',240,'mult',.1,E(.5),.6,'%','reciclagem',45,38000),
    U(M,'recM','Recuperação Máxima',240,'soma',.2,E(.03),.6,'%','reciclagem',70,65000),
    U(M,'recC','Chance de Pacote de Recup. por Onda',256,'soma',0,E(.03),.4,'%','rotas',80,80000),
    U(M,'sAta','Salto de Nível de Ataque do Inimigo',280,'soma',0,E(.2)/2,.5,'%','logistica',60,90000),
    U(M,'sVid','Salto de Nível de Vida do Inimigo',280,'soma',0,E(.2)/2,.5,'%','logistica',80,110000),
  ];
  const NIVEL_MAX = 10000;

  // GDD 13.3 e 6.8. grau = grau que precisa estar desbloqueado.
  const PESQUISAS = [
    ['mira','Mira Preditiva','Inteligência'], ['sensores','Rede de Sensores','Inteligência'],
    ['cripto','Criptoanálise','Inteligência',20], ['crono','Cronocompressão','Inteligência'],
    ['cadencia','Cadência','Balística',2], ['penetracao','Penetração','Balística',3], ['municao','Munição Pesada','Balística'],
    ['couraca','Couraça','Blindagem',2], ['chassi','Chassi Reforçado','Blindagem'], ['nano','Nanorreparo','Blindagem'], ['retaliacao','Retaliação','Blindagem'],
    ['coleta','Coleta','Logística'], ['deposito','Depósito','Logística'], ['rotas','Rotas','Logística'], ['logistica','Logística','Logística',5],
    ['reator','Reator','Energia',5], ['propulsao','Propulsão Temporal','Energia',10],
    ['mineracao','Mineração','Economia'], ['reciclagem','Reciclagem','Economia'], ['otimizacao','Otimização de Recursos','Economia',30],
  ].map(([id, nome, cat, grau = 1]) => ({ id, nome, cat, grau }));
  // Ordem das categorias na aba Pesquisa
  const CATEGORIAS = ['Economia', 'Logística', 'Balística', 'Blindagem', 'Energia', 'Inteligência'];
  // AJUSTE: estas três pesquisas liberavam melhorias que agora já começam abertas. Passam a dar bônus direto.
  const BONUS_PESQUISA = { mineracao: .005, coleta: .005, deposito: .005 };
  const pct = n => (n * .5).toFixed(1).replace('.', ',') + '% (0,5% por nível)';
  const EFEITO_PESQUISA = {
    mineracao: n => `Créditos da partida +${pct(n)}`, coleta: n => `Suprimentos por abate +${pct(n)}`, deposito: n => `Suprimentos por onda +${pct(n)}`,
    crono: n => `Tempo das pesquisas −${n * .5}%`, otimizacao: n => `Custo dos permanentes −${(n * .4).toFixed(1).replace('.', ',')}%`,
    propulsao: n => `Velocidade máxima ${(1 + .09 * n).toFixed(1).replace('.', ',')}x`,
  };
  const PESQ = { niveis: 100, custoBase: 40, segBase: 30, segCurva: 1.12, slotsGratis: 2, slots: [400, 800, 1500, 2500] };

  const F = {
    custo: (u, nivel) => u.custo * Math.pow(ECON.curva, nivel + 1),
    ataqueGrau: g => 1 + .35 * (g - 1),
    vidaGrau: g => 1 + .30 * (g - 1),
    creditoGrau: g => 1 + .8 * (g - 1) + .15 * Math.max(0, g - 29),
    descontoGrau: g => g < 30 ? 0 : Math.min(.2, (g - 29) * .01),
    creditos: (onda, g) => ECON.creditoPorOnda * onda * (1 + .02 * onda) * F.creditoGrau(g),
    qtd: onda => 10 + Math.floor(onda / 100),
    pesos: onda => PESOS.find(p => onda <= p[0])[1],
    velMax: n => 1 + .09 * n,
    custoPesq: n => PESQ.custoBase * Math.pow(ECON.curva, n + 1),
    segPesq: (n, crono) => PESQ.segBase * Math.pow(PESQ.segCurva, n) * (1 - .005 * crono),
    acelerar: seg => Math.max(1, Math.ceil(10 * Math.pow(seg / 3600, .85))),
    nivelMax: u => u.tipo === 'conta' ? u.cap - u.b : NIVEL_MAX,
    valor(u, perm, part) {
      const N = perm * .5 + part;
      if (u.tipo === 'conta') return Math.min(u.cap, u.b + perm + part);
      if (u.tipo === 'soma') return Math.min(u.cap, u.b + u.g * N);
      if (u.tipo === 'tempo') return u.b / (1 + u.g * N);
      return Math.min(u.cap, u.b * (1 + u.g * N));
    },
  };
  return { VERSAO, TORRE, ECON, INIMIGOS, TIPOS: Object.keys(INIMIGOS), UPGRADES, PESQUISAS, CATEGORIAS, BONUS_PESQUISA, EFEITO_PESQUISA, PESQ, F };
})();
if (typeof module !== 'undefined') module.exports = DADOS;
