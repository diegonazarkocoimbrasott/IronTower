// IRON TOWER: todos os números do jogo ficam aqui. Mude um valor, salve e recarregue.
// "GDD x.y" indica a seção do documento. "AJUSTE" indica um valor que o documento não define.
const DADOS = (() => {
  const VERSAO = 'Protótipo v5.1';

  // AJUSTE: a tabela 8.1 dá +1,5% por nível em Dano; a fórmula de vínculo (GDD 8) dá +15%.
  // Usamos a fórmula. Os outros ganhos percentuais da tabela sobem na mesma proporção.
  const ESCALA_GANHO = 10;

  // Pedido do Diego (30/12/2026): um nível só por item. A partida começa no nível comprado no hub, e um nível
  // vale o mesmo nos dois lugares (o GDD 8 dava 0,5 ao permanente e 1 à partida; 0,8 mantém o ritmo anterior).
  const FORCA_NIVEL = .8;

  // Pedido do Diego (30/12/2026): ondas mais longas e no máximo cerca de 120 inimigos em campo. A onda começa com ondaSeg
  // segundos e chega a ondaSegMax quando a quantidade de inimigos chega a maxOnda. spawn = parte da onda em que eles entram.
  // tiroVel = unidades por segundo com Velocidade do Tiro em 1x. orbeGiro = radianos por segundo com Velocidade do Orbe em 1x.
  const TORRE = { ondaSeg: 10, ondaSegMax: 16, spawn: .7, raioTorre: 34, folgaSpawn: 110, maxOnda: 50, maxCampo: 120, vidaBase: 1000, tiroVel: 450, orbeGiro: .5 };
  // Pedido do Diego (30/12/2026): o chefe é um personagem próprio, com cerca de 20x a vida e o ataque do inimigo médio da onda.
  // Paga na mesma proporção. Os orbes não o atingem, e ele não é empurrado.
  // Na onda 10 ele começa com 3x e chega aos 20x na onda 200: com 20x direto, quem começa nunca passava da onda 10.
  const CHEFE = { cada: 10, vezes: 20, inicio: 3, cheio: 200 };
  const ECON = {
    porAbate: 16, porOnda: 40,        // SUPRIMENTOS (AJUSTE)
    // Pedido do Diego (30/12/2026): os suprimentos acompanham a vida dos inimigos, para dar para comprar nas ondas e graus altos.
    // São expoentes: supGrau sobre o fator de prêmios do grau, supOnda sobre o crescimento da vida por onda. 0 = sem efeito.
    supGrau: .6, supOnda: 3,
    creditoPorOnda: 20,               // basePartida = 20 × onda (AJUSTE, ver GDD 7.1)
    porGrau: .8, porGrauAlto: 1.2, grauAlto: 10, // fator do grau (créditos, vida e ataque dos inimigos): +0,8x por grau, e +1,2x do grau 10 em diante
    bonusGrau: [[20, 2], [30, 3]],    // pedido do Diego (30/12/2026): do grau 20 em diante os prêmios sobem 2x por grau, e do 30 em diante 3x. Os inimigos seguem em 1,2x
    pesoGratis: 1,                    // na partida os níveis grátis também encarecem: 10 valem 2 compras, 100 valem 9, 1.000 valem 31 (AJUSTE). 0 = não contam
    curvaPart: 1.12,                  // na partida o preço começa no do nível 1 e sobe 12% por compra (AJUSTE, era 18%)
    curva: 1.18,                      // GDD 8.5
    creditoAbate: 2, creditoOnda: 40, // CRÉDITOS extras de Créditos por Eliminação e por Onda, com 100% (AJUSTE)
    diamantesPorGrau: 100,            // GDD 6.3
    ondaDesbloqueio: 100,             // GDD 6.3
  };

  // DIFICULDADE extra, além das fórmulas do GDD 3.1 e 6.1. O documento pede escalonamento exponencial (1.4), mas as
  // fórmulas são lineares: no grau 11 a partida quase não acabava. 1 = sem efeito.
  // vidaOnda e danoOnda multiplicam a cada onda (1,01 = 2,7x na onda 100, 19,8x na 300).
  // O efeito começa fraco no grau 1 (partidas de milhares de ondas) e cresce até 100% no grau 25 (inicio e grauCheio).
  // Assim o grau pesa de dois jeitos: fator do grau em vida, ataque e créditos (porGrau e porGrauAlto) e ondas que apertam mais rápido.
  // Pedido do Diego (30/12/2026): abrir os graus altos é mais difícil. Depois do grauDuro, vida e ataque ganham mais 12% por grau, acumulados.
  const DIFICULDADE = { grauDuro: 20, durezaGrau: 1.12, vidaLinha: .17, danoLinha: .12, vidaOnda: 1.01, danoOnda: 1.0075, inicio: .08, grauCheio: 25 };

  // Pedido do Diego (30/12/2026): do Tanque ao Colosso, vida e dano são maiores que no GDD, e ganho (SUPRIMENTOS e bônus) segue a raridade.
  // GDD 3.3 e 5.2. vel em unidades por segundo. arte = arquivo em arte/
  const INIMIGOS = {
    comum:       { nome: 'Comum',             vida: 100, dano: 10, vel: 36, ganho: 1, tam: 46 },
    rapido:      { nome: 'Rápido',            vida: 60,  dano: 6,  vel: 62, ganho: 1.2, tam: 42 },
    tanque:      { nome: 'Tanque',            vida: 450, dano: 20, vel: 23, ganho: 3, tam: 58, armadura: .15 },
    voador:      { nome: 'Voador',            vida: 200, dano: 16, vel: 56, ganho: 4, tam: 46, voa: 1 },
    voadorPesado:{ nome: 'Voador Pesado',     vida: 650, dano: 28, vel: 44, ganho: 11, tam: 60, voa: 1 },
    escudeiro:   { nome: 'Escudeiro',         vida: 320, dano: 18, vel: 36, ganho: 6, tam: 50, escudo: .5 },
    blindado:    { nome: 'Blindado',          vida: 450, dano: 22, vel: 36, ganho: 8, tam: 52, armadura: .3 },
    eliteTerra:  { nome: 'Elite Terrestre',   vida: 1200, dano: 45, vel: 34, ganho: 28, tam: 62, armadura: .15, elite: 1 },
    eliteVoador: { nome: 'Elite Voador',      vida: 1400, dano: 50, vel: 54, ganho: 36, tam: 64, voa: 1, esquiva: .2, elite: 1 },
    regenerador: { nome: 'Regenerador',       vida: 600, dano: 24, vel: 36, ganho: 14, tam: 50, regen: .03 },
    corredor:    { nome: 'Corredor de Prova', vida: 500, dano: 32, vel: 50, ganho: 18, tam: 46, sprint: 1 },
    colosso:     { nome: 'Colosso',           vida: 3000, dano: 70, vel: 22, ganho: 80, tam: 76, armadura: .15, elite: 1 },
    chefe:       { nome: 'Senhor da Guerra',  vel: 22, tam: 108, elite: 1, chefe: 1 },   // vida, dano e ganho vêm de CHEFE
  };
  // Pedido do Diego (30/12/2026): a partida começa só com Comum e Rápido, e a cada onda a chance passa um pouquinho dos
  // comuns para os raros. Do mais comum ao mais raro: [onda em que aparece, % ao aparecer, % a que tende]. AJUSTE nos valores.
  // O Comum fica com o que sobra. ritmo = ondas até o tipo chegar à metade do caminho.
  const MISTURA = {
    rapido: [1, 15, 6], tanque: [25, .5, 9], voador: [50, .5, 8], escudeiro: [100, .5, 9], blindado: [200, .5, 10], voadorPesado: [300, .5, 9],
    regenerador: [450, .5, 9], corredor: [650, .5, 9], eliteTerra: [900, .5, 9], eliteVoador: [1300, .5, 9], colosso: [2000, .5, 9], ritmo: 600, fimComum: 5000,
  };

  // tipo: mult = b×(1+g×N) | soma = b+g×N | conta = b+níveis | tempo = b÷(1+g×N)
  // N = (nível do hub + níveis comprados na partida) × FORCA_NIVEL. g já inclui ESCALA_GANHO quando E().
  // lib = preço em CRÉDITOS para liberar o item (0 = já começa aberto). Também dá para pagar em DIAMANTES.
  // pai = item que libera este junto. Cada item tem a própria pesquisa, que abre com a liberação.
  // GRAU_MIN = grau que precisa estar aberto antes de pagar pela liberação (pedido do Diego, 30/12/2026).
  const E = x => x * ESCALA_GANHO / 100;
  const U = (ramo, id, nome, custo, tipo, b, g, cap, f, lib = 0, pai) =>
    ({ ramo, id, nome, custo, tipo, b, g, cap, f, lib, pai });
  const A = 'ataque', D = 'defesa', M = 'economia', INF = 1/0;
  const UPGRADES = [
    U(A,'dano','Dano',100,'mult',68,E(1.5),INF,'n'),
    U(A,'cad','Velocidade de Ataque',125,'mult',2.2,E(.8),11,'/s'),
    // Pedido do Diego (30/12/2026), fora do GDD: velocidade com que o tiro sai da torre e chega ao inimigo
    U(A,'velT','Velocidade do Tiro',120,'mult',1,.075,5,'x'),
    U(A,'critD','Dano Crítico',75,'mult',1.5,E(2)/2,INF,'x'),
    U(A,'critC','Chance de Dano Crítico',150,'soma',.05,E(.05),.75,'%'),
    U(A,'alc','Alcance do Ataque',110,'soma',200,1/FORCA_NIVEL,400,'u'),
    U(A,'metro','Dano por Metro',90,'soma',1,E(.5),3,'x',12000),
    U(A,'multiC','Chance de Multidisparo',175,'soma',.05,E(.05),.6,'%',18000),
    U(A,'multiA','Alvos de Multidisparo',250,'conta',2,1,8,'#',40000),
    U(A,'rajC','Chance de Rajada',160,'soma',.03,E(.04),.5,'%',22000),
    U(A,'rajD','Duração de Rajada',120,'mult',1,E(.3),3,'s',55000),
    U(A,'ricC','Chance de Ricochete',140,'soma',.05,E(.05),.6,'%',30000),
    U(A,'ricA','Alvos de Ricochete',225,'conta',1,1,6,'#',75000),
    U(A,'ricR','Alcance do Ricochete',130,'mult',80,E(.1),150,'u',0,'ricC'),
    U(A,'supC','Chance de Supercrítico',200,'soma',.03,E(.03),.4,'%',42000),
    U(A,'supD','Multiplicador de Supercrítico',150,'mult',2,E(.5),INF,'x',90000),
    U(A,'qEsc','Quebra de Escudo',190,'soma',.05,E(.05),.8,'%',48000),
    U(A,'qArm','Chance de Quebra de Armadura',210,'soma',.05,E(.04),.7,'%',110000),

    U(D,'hp','HP da Torre',100,'mult',TORRE.vidaBase,E(2),INF,'n'),
    U(D,'regen','Regeneração de Vida',90,'soma',0,.0005,.05,'%s'),
    U(D,'dFis','Defesa Física',150,'soma',0,E(.03),.9,'%',20000),
    U(D,'dEne','Defesa Energética',150,'soma',0,E(.03),.9,'%',24000),
    U(D,'dAbs','Defesa Absoluta',125,'soma',0,1,500,'n',28000),
    U(D,'esp','Dano de Espinhos',110,'soma',0,E(1),INF,'%',20000),
    U(D,'roubo','Roubo de Vida',170,'soma',0,E(.02),.25,'%',40000),
    U(D,'empC','Chance de Empurrar',150,'soma',.03,E(.04),.6,'%',32000),
    U(D,'empF','Força do Empurrão',130,'mult',30,E(.5),INF,'u',50000),
    U(D,'orbV','Velocidade do Orbe',120,'mult',1,.05,2,'x',0,'orbQ'),
    U(D,'orbQ','Quantidade de Orbes',225,'conta',1,1,6,'#',45000),
    // Pedido do Diego (30/12/2026): no máximo 6 orbes, giro até 2x, e o toque elimina o inimigo (menos o chefe). Por isso não há mais Dano do Orbe.
    // Distância do Orbe também é pedido dele, fora do GDD. Ela vai até o alcance do ataque (ver recalc em motor.js).
    U(D,'orbR','Distância do Orbe',130,'mult',105,E(.3),400,'u',0,'orbQ'),
    U(D,'chq','Dano da Onda de Choque',140,'soma',.5,E(.5),INF,'%',50000),
    U(D,'chqF','Frequência da Onda de Choque',150,'tempo',10,E(.5),0,'s',0,'chq'),
    U(D,'minC','Chance de Mina Terrestre',175,'soma',0,E(.04),.5,'%'),
    U(D,'minD','Dano da Mina Terrestre',140,'mult',2,E(1),INF,'%'),
    U(D,'minR','Área da Mina Terrestre',130,'mult',50,E(.3),INF,'u'),
    U(D,'rev','Chance de Reviver',1000,'conta',0,1,3,'#'),
    U(D,'muro','Muro de Escudo',150,'soma',.2,E(.5)/2,INF,'%',70000),
    U(D,'muroV','Vida do Muro',140,'mult',1,E(1.5),INF,'x',85000),
    U(D,'muroT','Tempo de Reconstrução do Muro',130,'tempo',25,E(.2),0,'s',0,'muro'),
    U(D,'dAbs2','Defesa Absoluta adicional',625,'soma',0,1,500,'n'),

    // Economia: pedido do Diego (29/12/2026). Suprimentos, créditos e melhorias abrem o jogo;
    // na partida só existem SUPRIMENTOS e no hub só CRÉDITOS (o GDD chamava de dinheiro e moedas);
    // os saltos de nível do inimigo ficam para bem mais à frente.
    // AJUSTE: com os ganhos do GDD 8.3, estas compras quase nunca se pagavam. O último fator de g corrige isso.
    U(M,'bDin','Bônus de Suprimentos',320,'soma',0,E(.5)*2,INF,'%'),
    U(M,'dOnda','Suprimentos por Onda',360,'soma',0,E(1)*2.5,INF,'%'),
    U(M,'mElim','Créditos por Eliminação',360,'soma',0,E(1),INF,'%'),
    U(M,'mOnda','Créditos por Onda',320,'soma',0,E(.5),INF,'%'),
    U(M,'gAta','Melhoria de Ataque Gratuita',400,'soma',.05,E(.02)*5,.5,'%o'),
    U(M,'gDef','Melhoria de Defesa Gratuita',400,'soma',.05,E(.02)*5,.5,'%o'),
    U(M,'gEco','Melhoria de Economia Gratuita',400,'soma',.05,E(.02)*5,.5,'%o'),
    U(M,'recV','Valor de Recuperação',240,'mult',.1,E(.5),.6,'%',38000),
    U(M,'recM','Recuperação Máxima',240,'soma',.2,E(.03),.6,'%',65000),
    U(M,'recC','Chance de Pacote de Recup. por Onda',256,'soma',0,E(.03),.4,'%',80000),
    U(M,'sAta','Salto de Nível de Ataque do Inimigo',280,'soma',0,E(.2)/2,.5,'%',250000),
    U(M,'sVid','Salto de Nível de Vida do Inimigo',280,'soma',0,E(.2)/2,.5,'%',300000),
  ];
  // Itens que só podem ser liberados depois de abrir o grau. Os valores são AJUSTE.
  const GRAU_MIN = { recV: 10, recM: 12, recC: 15, qArm: 18, supC: 20, qEsc: 22, supD: 25, muro: 30, muroV: 35, sAta: 40, sVid: 45 };
  for (const u of UPGRADES) u.grau = GRAU_MIN[u.id] || 1;
  // Pedido do Diego (30/12/2026): itens em que muitos níveis não mudavam nada têm poucos níveis, mais caros, e cada um
  // soma um passo que se nota (passo, na unidade do item). niveis = hub + partida. AJUSTE nos valores.
  // A pesquisa deles também tem menos níveis: cada um vale PESQ.degrau níveis normais em ganho, preço e tempo.
  const POUCOS = {
    rajD:  { passo: .1, niveis: 10, custo: 1000, curva: 1.45, hub: [12000, 2.1], pesq: [25000, 2.2, 12 * 3600, 2.08] },   // 1 s a 2 s, e com pesquisa até 3 s (limite pedido pelo Diego, 30/12/2026)
    ricR:  { passo: 5,  niveis: 14, custo: 900,  curva: 1.5, hub: [10000, 1.5], pesq: [20000, 2.2, 12 * 3600, 2.08] },    // 80 a 150
    chqF:  { passo: -.4, niveis: 20, custo: 1000, curva: 1.45, hub: [12000, 1.45], pesq: [25000, 2.2, 12 * 3600, 2.08] },  // 10 s a 2 s
    muroT: { passo: -1, niveis: 15, custo: 1200, curva: 1.5, hub: [14000, 1.5], pesq: [30000, 2.2, 12 * 3600, 2.08] },    // 25 s a 10 s
  };
  // Pedido do Diego (30/12/2026): estes têm poucos níveis, então custam e demoram mais.
  // hub = [CRÉDITOS do 1º nível, × por nível] no permanente. pesq = [CRÉDITOS, ×, segundos, ×] na pesquisa. O preço na partida não muda.
  POUCOS.ricA = POUCOS.multiA = { hub: [50000, 3], pesq: [100000, 3, 86400, 2.5] };
  // Pedido do Diego (30/12/2026): como o orbe elimina na hora, cada um custa um absurdo e só dá para completar os 6 no grau 20.
  // grauFim = grau que abre a última unidade. part = [SUPRIMENTOS do 1º, × por unidade] na partida.
  POUCOS.orbQ = { grauFim: 20, hub: [1e6, 5], pesq: [1e6, 5, 3 * 86400, 2.5], part: [1e5, 10] };
  POUCOS.orbV = { hub: [20000, 1.35], pesq: [10000, 1.1, 2 * 3600, 1.0885] };
  for (const u of UPGRADES) if (POUCOS[u.id]) Object.assign(u, POUCOS[u.id]);
  // Pedido do Diego (30/12/2026): itens que não precisam de 10.000 níveis (hub + partida).
  const LIMITE = { critD: 100, esp: 100, velT: 50, orbV: 25, minD: 100, minR: 50, empF: 50, bDin: 100, dOnda: 100, mElim: 100, mOnda: 100 };
  // Defesa em % nunca passa de 99%. As melhorias gratuitas vão até 50% comprando, e a pesquisa soma 0,5 ponto por nível, até 100%.
  for (const u of UPGRADES) {
    if (LIMITE[u.id]) u.niveis = LIMITE[u.id];
    if (u.id === 'dFis' || u.id === 'dEne') u.cap = .99;
    if (u.f === '%o') u.pesqSoma = .005;
  }
  const NIVEL_MAX = 10000;

  // Pesquisas gerais, sem item permanente. grau = grau que precisa estar aberto (GDD 6.8).
  const GERAIS = [
    // Pedido do Diego (30/12/2026): Cronocompressão e Velocidade do Jogo demoram muito, e a primeira também é cara.
    // seg = tempo de cada nível, em segundos, no lugar da curva do GDD 13.1. Preços e tempos são AJUSTE.
    { id: 'crono', nome: 'Cronocompressão', grau: 1, cred: n => 5000 * Math.pow(1.127, n), seg: n => 6 * 3600 * Math.pow(1.077, n), efeito: n => `Tempo das pesquisas −${dec(n * .5)}%` },
    // Pedido do Diego (30/12/2026): a velocidade é o item de luxo da pesquisa, pago em CRÉDITOS e DIAMANTES juntos.
    // 18 níveis de +0,5x até o 10x do GDD (lá se chama Propulsão Temporal). Preços são AJUSTE.
    { id: 'propulsao', nome: 'Velocidade do Jogo', grau: 10, niveis: 18, cred: n => 1e6 * Math.pow(1.6, n), dia: n => 100 * (n + 1), seg: n => 3 * 86400 * Math.pow(1.33, n),
      efeito: n => `Velocidade máxima ${dec(F.velMax(n))}x` + (n < 18 ? ` → ${dec(F.velMax(n + 1))}x` : '') },
    { id: 'otimizacao', nome: 'Otimização de Recursos', grau: 30, cred: n => 50000 * Math.pow(1.1, n), seg: n => 12 * 3600 * Math.pow(1.07, n),   // vale para todos os permanentes, por isso é cara (pedido do Diego, 30/12/2026)
      efeito: n => `Custo dos permanentes −${dec(n * .4)}%` },
    // Minas internas (pedido do Diego, 30/12/2026): só existem pela pesquisa. A quantidade abre as outras três. AJUSTE nos valores.
    { id: 'miQ', nome: 'Quantidade de Minas Internas', ramo: 'defesa', grau: 10, niveis: 6, cred: n => 250000 * Math.pow(3, n),
      efeito: n => n ? `${n} de 6 minas` + (n < 6 ? ` → ${n + 1}` : '') : 'O 1º nível constrói a primeira mina interna' },
    { id: 'miD', nome: 'Destruição das Minas Internas', ramo: 'defesa', grau: 10, pede: 'miQ', niveis: 50, cred: n => 3000 * Math.pow(1.15, n),
      efeito: n => `${milhar(F.minaInt.dano(n) * 100)}% do Dano` + (n < 50 ? ` → ${milhar(F.minaInt.dano(n + 1) * 100)}%` : '') },
    { id: 'miR', nome: 'Alcance das Minas Internas', ramo: 'defesa', grau: 10, pede: 'miQ', niveis: 45, cred: n => 3000 * Math.pow(1.15, n),
      efeito: n => `Área ${F.minaInt.raio(n)}` + (n < 45 ? ` → ${F.minaInt.raio(n + 1)}` : '') },
    { id: 'miV', nome: 'Velocidade das Minas Internas', ramo: 'defesa', grau: 10, pede: 'miQ', niveis: 36, cred: n => 3000 * Math.pow(1.15, n),
      efeito: n => `Velocidade ${F.minaInt.vel(n).toFixed(2).replace('.', ',')}` + (n < 36 ? ` → ${F.minaInt.vel(n + 1).toFixed(2).replace('.', ',')}` : '') },
  ];
  const dec = x => x.toFixed(1).replace('.', ',');
  const milhar = x => x.toLocaleString("pt-BR");
  const PESQ = {
    niveis: 100, degrau: 10,
// Pedido do Diego (30/12/2026): a pesquisa é o diferencial de longo prazo e rende mais a cada nível.
    // O 1º nível soma 0,5% do valor melhorado do item, e cada nível seguinte soma 0,05 ponto a mais que o anterior:
    // nível 10 = +7,3%, 50 = +86%, 100 = +297%.
    ganho: .005, ganhoPasso: .0005,
    custoItem: .4, curvaItem: 1.10, // custo = 40% da base do item × 1,10^nível (AJUSTE)
    custoBase: 40,        // pesquisas gerais, com a curva 1,18
    creditosPorDiamante: 200, // preço de liberação em diamantes = créditos ÷ 200 (AJUSTE)
    
    // GDD 13.1: 5 min no nível 1, +8% por nível até o 49, depois sobe mais rápido até 360 dias no nível 100
    segBase: 300, segCurva: 1.08, segVirada: 49, segFinal: 360 * 86400, slotsGratis: 2, slots: [400, 800, 1500, 2500] };

  // Itens contados em unidades (tipo conta: alvos, orbes, reviver). Pedido do Diego (29/12/2026):
  // permanente + partida + pesquisa somam no máximo o total do jogo (cap), e cada unidade custa caro. AJUSTE nos valores.
  // custo da unidade nº n+1 = base do item × mult × curva^n. seg = tempo da 1ª unidade na pesquisa.
  const UNID = {
    perm: { mult: 100, curva: 2 },              // CRÉDITOS
    part: { mult: 10, curva: 1.6 },             // SUPRIMENTOS
    pesq: { mult: 60, curva: 2, seg: 7200, segCurva: 2 }, // CRÉDITOS e tempo
  };

  // DIAMANTES e rentabilização (GDD 7.3, 17.1, 18 e 19).
  const LOJA = {
    // GDD 17.1: 7 dias, e quebrar a sequência volta ao dia 1. Os créditos são multiplicados pelo fator do maior grau aberto (AJUSTE).
    // No dia 7 o GDD dá também uma carta rara: enquanto as cartas não existem, ela vira mais 10 diamantes.
    login: [{ cred: 50 }, { cred: 100 }, { cred: 200 }, { cred: 400 }, { cred: 800 }, { cred: 1500 }, { cred: 3000, dia: 20 }],
    // Marcos [onda, diamantes], uma vez por grau. O GDD cita os marcos sem dar valores (AJUSTE). Em dobro do grau 30 em diante (GDD 6.6).
    marcos: [[250, 10], [500, 20], [1000, 40], [2000, 60], [3000, 80], [5000, 120]], grauDobro: 30,
    // GDD 18. seg é a duração da demonstração; o anúncio real virá da rede de anúncios, com até 30 segundos.
    anuncio: { min: 1, max: 3, porDia: 5, seg: 5 },
    // GDD 19 e 19.2: preço em R$ e total de diamantes, já com o bônus dos pacotes maiores
    pacotes: [[9.90, 100], [24.90, 280], [49.90, 600], [99.90, 1300], [149.99, 3220, 15], [199.99, 7500, 25]],
    passe: 29.90,
  };

  const TIPOS = Object.keys(INIMIGOS).filter(t => !INIMIGOS[t].chefe);   // os que entram na mistura das ondas
  const F = {
    marcoDia: (i, g) => LOJA.marcos[i][1] * (g >= LOJA.grauDobro ? 2 : 1),
    // próximo dia do login: ultimo = { dia, data }, com datas AAAA-MM-DD. 0 = já recebeu hoje
    diaLogin: (ultimo, hoje, ontem) => ultimo.data === hoje ? 0 : ultimo.data === ontem ? ultimo.dia % 7 + 1 : 1,
    // nivel = níveis já comprados neste lugar. Na partida o preço sempre começa no do nível 1, seja qual for
    // o nível do hub (pedido do Diego, 30/12/2026): é para isso que servem as compras caras do hub.
    custo(u, nivel, modo = 'part') {
      const x = u[modo === 'perm' ? 'hub' : modo]; if (x) return x[0] * Math.pow(x[1], nivel);
      return u.tipo === 'conta' ? u.custo * UNID[modo].mult * Math.pow(UNID[modo].curva, nivel) : u.custo * (u.curva || ECON.curva) * Math.pow(modo === 'part' ? Math.min(u.curva || 9, ECON.curvaPart) : u.curva || ECON.curva, nivel);
    },
    // Pedido do Diego (30/12/2026): o mesmo fator para ataque e vida dos inimigos e para os créditos.
    // +0,8x por grau até o 9 (7,4x) e +1,2x por grau do 10 (8,6x) em diante.
    fatorGrau: g => 1 + ECON.porGrau * (Math.min(g, ECON.grauAlto - 1) - 1) + ECON.porGrauAlto * Math.max(0, g - ECON.grauAlto + 1),
    vidaGrau: g => F.fatorGrau(g) * Math.pow(DIFICULDADE.durezaGrau, Math.max(0, g - DIFICULDADE.grauDuro)),
    ataqueGrau: g => F.vidaGrau(g),
    pesoGrau: g => Math.min(1, DIFICULDADE.inicio + (1 - DIFICULDADE.inicio) * (g - 1) / (DIFICULDADE.grauCheio - 1)),
    vidaInimigo: (onda, g) => (1 + DIFICULDADE.vidaLinha * onda) * Math.pow(DIFICULDADE.vidaOnda, onda * F.pesoGrau(g)) * F.vidaGrau(g),
    danoInimigo: (onda, g) => (1 + DIFICULDADE.danoLinha * onda) * Math.pow(DIFICULDADE.danoOnda, onda * F.pesoGrau(g)) * F.ataqueGrau(g),
    // multiplicador dos prêmios (CRÉDITOS e, com o expoente supGrau, SUPRIMENTOS): igual ao dos inimigos até o grau 19, maior depois
    creditoGrau: g => ECON.bonusGrau.reduce((v, [de, x], i, l) => v + (x - ECON.porGrauAlto) * Math.max(0, Math.min(g, i + 1 < l.length ? l[i + 1][0] - 1 : g) - de + 1), F.fatorGrau(g)),
    descontoGrau: g => g < 30 ? 0 : Math.min(.2, (g - 29) * .01),
    creditos: (onda, g) => ECON.creditoPorOnda * onda * (1 + .02 * onda) * F.creditoGrau(g),
    // inimigos por onda: param em TORRE.maxOnda, e o que faltaria vira força (vida, dano e prêmio) de cada um, para o jogo não pesar
    qtd: onda => Math.min(TORRE.maxOnda, 10 + Math.floor(onda / 100)),
    forca: onda => (10 + Math.floor(onda / 100)) / F.qtd(onda),
    ondaSeg: onda => TORRE.ondaSeg + (TORRE.ondaSegMax - TORRE.ondaSeg) * (F.qtd(onda) - 10) / (TORRE.maxOnda - 10),
    vezesChefe: onda => Math.min(CHEFE.vezes, CHEFE.inicio + (CHEFE.vezes - CHEFE.inicio) * (onda - CHEFE.cada) / (CHEFE.cheio - CHEFE.cada)),
    // o chefe da onda: vezesChefe vezes a média dos inimigos comuns a raros daquela onda
    chefe(onda) {
      const p = F.pesos(onda), vezes = F.vezesChefe(onda), media = k => vezes * p.reduce((a, v, i) => a + v * INIMIGOS[TIPOS[i]][k], 0) / 100;
      return { ...INIMIGOS.chefe, vida: media('vida'), dano: media('dano'), ganho: media('ganho') };
    },
    raridade: d => Math.sqrt(d.ganho),   // peso do inimigo nos CRÉDITOS por Eliminação
    // minas internas: giram devagar em volta da torre (a do orbe começa em 0,5) e, depois de explodir, são refeitas
    minaInt: { dano: n => 20 + 2 * n, raio: n => 90 + 2 * n, vel: n => .12 + .01 * n, refaz: 8, distancia: .55 },
    // % de cada tipo na onda, na ordem de INIMIGOS
    pesos: onda => {
      const p = TIPOS.map(t => {
        const m = MISTURA[t]; if (!m || onda < m[0]) return 0;
        const x = onda - m[0]; return m[1] + (m[2] - m[1]) * x / (x + MISTURA.ritmo);
      });
      // o Comum fica com o resto e some na onda 5.000; o que ele perde vai para os outros, na proporção de cada um
      const resto = 100 - p.reduce((a, c) => a + c, 0), comum = resto * Math.max(0, 1 - (onda - 1) / (MISTURA.fimComum - 1));
      return p.map((v, i) => i ? v * (100 - comum) / (100 - resto) : comum);
    },
    // suprimentos por inimigo: sobem com o fator do grau e com o crescimento da vida por onda (sem contar a parte linear)
    supInimigo: (onda, g) => Math.pow(F.creditoGrau(g), ECON.supGrau) * Math.pow(DIFICULDADE.vidaOnda, onda * F.pesoGrau(g) * ECON.supOnda),
    velMax: n => 1 + .5 * n,
    custoPesq: (u, n) => u && (u.pesq || u.tipo === 'conta') ? F.custo(u, n, 'pesq') : u ? u.custo * PESQ.custoItem * Math.pow(PESQ.curvaItem, u.passo ? (n + 1) * PESQ.degrau : u.pesqSoma ? Math.min(n + 1, 50) : n + 1)
      * (u.pesqSoma ? Math.pow(1.25, Math.max(0, n - 49)) : 1) /* melhorias gratuitas: muito caras depois do nível 50 */ : PESQ.custoBase * Math.pow(ECON.curva, n + 1),
    bonusPesq: n => PESQ.ganho * n + PESQ.ganhoPasso * n * (n - 1) / 2,
    pesqMax: u => u && u.passo ? PESQ.niveis / PESQ.degrau : PESQ.niveis,
    bonusItem: (u, n) => F.bonusPesq(u.passo ? n * PESQ.degrau : n),
    libDia: u => Math.ceil(u.lib / PESQ.creditosPorDiamante),
    segNivel(nivel) {
      const v = PESQ.segVirada, base = PESQ.segBase * Math.pow(PESQ.segCurva, Math.min(nivel, v) - 1);
      return nivel <= v ? base : base * Math.pow(PESQ.segFinal / base, (nivel - v) / (PESQ.niveis - v));
    },
    segPesq: (n, crono, u) => (u && u.seg ? u.seg(n) : u && u.pesq ? u.pesq[2] * Math.pow(u.pesq[3], n) : u && u.tipo === 'conta' ? UNID.pesq.seg * Math.pow(UNID.pesq.segCurva, n) : F.segNivel(u && u.passo ? (n + 1) * PESQ.degrau : n + 1)) * (1 - .005 * crono),
    acelerar: seg => Math.max(1, Math.ceil(10 * Math.pow(seg / 3600, .85))),
    // grau = maior grau aberto pelo jogador: antes de grauFim, a última unidade fica fechada
    nivelMax: (u, grau = 99) => u.tipo === 'conta' ? u.cap - u.b - (grau < u.grauFim ? 1 : 0) : u.niveis || NIVEL_MAX,
    // o item já chegou ao teto e comprar não muda nada
    cheio: (u, perm, part, pesq = 0) => u.tipo !== 'conta' && u.tipo !== 'tempo' && (u.pesqSoma ? F.valor(u, perm, part) : F.total(u, perm, part, pesq)) >= u.cap - 1e-9,
    // valor final do item: a pesquisa rende uma % sobre o valor já melhorado (hub + partida)
    total(u, perm, part, pesq = 0) {
      const v = F.valor(u, perm, part);
      if (u.pesqSoma) return Math.min(1, v + u.pesqSoma * pesq);
      if (u.tipo === 'conta') return Math.min(u.cap, v + pesq);
      if (u.tipo === 'tempo') return v / (1 + F.bonusItem(u, pesq));
      return Math.min(u.cap, v * (1 + F.bonusItem(u, pesq)));
    },
    valor(u, perm, part) {
      const N = Math.min(perm + part, F.nivelMax(u)) * FORCA_NIVEL;
      if (u.passo) return Math.min(u.cap || INF, u.b + u.passo * Math.min(perm + part, u.niveis));
      if (u.tipo === 'conta') return Math.min(u.cap, u.b + perm + part);
      if (u.tipo === 'soma') return Math.min(u.cap, u.b + u.g * N);
      if (u.tipo === 'tempo') return u.b / (1 + u.g * N);
      return Math.min(u.cap, u.b * (1 + u.g * N));
    },
  };
  return { VERSAO, TORRE, CHEFE, ECON, DIFICULDADE, INIMIGOS, TIPOS, MISTURA, UPGRADES, GERAIS, PESQ, UNID, LOJA, F };
})();
if (typeof module !== 'undefined') module.exports = DADOS;
