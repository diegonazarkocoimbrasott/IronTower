# IronTower

Game Tower long life build

Protótipo jogável do Iron Tower (GDD v5.1, Fase 1). Roda no navegador, sem instalar nada além do Node para os testes.

## Rodar

    python3 -m http.server 8000

Abra http://localhost:8000. Testes: `node --test testes/*.test.js`

## Onde mexer

| Quero mudar | Arquivo |
| --- | --- |
| Figuras (12 inimigos, torre, canhão, arena, tiros e golpes) | `arte/*.svg`: troque o arquivo e mantenha o nome |
| Números: vida, dano, custos, ganhos, pesquisas | `dados.js` |
| Regras da batalha | `motor.js` |
| Telas, som, save | `jogo.js`, `index.html`, `estilo.css` |

O save fica no navegador. Na versão publicada no Claude, também fica na conta de quem joga.

## O que já tem

Ondas infinitas, 12 inimigos, chefes, 52 parâmetros com nível permanente e de partida, 50 graus, pesquisa própria para cada item (avança com o jogo fechado), liberação de itens com créditos ou diamantes e três moedas no topo.

Ainda não tem: cartas, módulos, relíquias, armas definitivas, cosméticos, missões, anúncios, compras e login próprio.

## Escolhas onde o GDD não fecha

- **Ganho por nível.** A tabela 8.1 dá +1,5% de Dano por nível; a fórmula da seção 8 dá +15%. O jogo usa a fórmula, e os outros ganhos percentuais sobem na mesma proporção (`ESCALA_GANHO`), com algumas reduções.
- **10.000 níveis.** Com custo de 1,18^nível, o nível 100 de Dano custa cerca de 1,5 bilhão e o 10.000 passa de 10^719. Na prática ninguém passa de pouco mais de cem níveis.
- **Créditos por partida.** Com `basePartida` fixa, encerrar partidas na onda 1 renderia mais por minuto. Aqui ela é 20 × onda.
- **Sem valor no GDD:** atributos iniciais da torre, suprimentos por abate e por onda, e custo das pesquisas. Estão em `dados.js`, marcados como AJUSTE quando aplicável.
- **Inimigo na torre.** Paga suprimentos no primeiro golpe e continua batendo até morrer, para os espinhos terem função.

## Mudanças pedidas depois do GDD

- **Liberação e pesquisa (substitui as seções 6.8, 9 e parte da 13).** O item é liberado só com pagamento, em créditos ou diamantes. A liberação abre o item nos permanentes, na partida e na pesquisa. Cada item tem a própria pesquisa: ela rende uma % do valor já melhorado do item (hub e partida), e cada nível soma mais que o anterior: +0,5% no 1, +7,3% no 10, +86% no 50 e +297% no 100. Nos itens contados em unidades (alvos, orbes, reviver), cada nível de pesquisa dá +1, e permanente + partida + pesquisa somam no máximo o total do GDD 8.4. O preço dobra a cada unidade que o jogador já tem no permanente e na pesquisa (`UNID` em `dados.js`). Cada pedido faz um nível só, com os tempos do GDD 13.1. Cronocompressão, Propulsão Temporal e Otimização de Recursos ficam em "Geral".
- **Itens por grau.** Alguns itens só podem ser liberados depois de abrir um grau, e ainda custam créditos ou diamantes: Valor de Recuperação (10), Recuperação Máxima (12), Pacote de Recuperação (15), Quebra de Armadura (18), Chance de Supercrítico (20), Quebra de Escudo (22), Multiplicador de Supercrítico (25), Muro de Escudo (30), Vida do Muro (35), Salto de Nível de Ataque do Inimigo (40) e Salto de Nível de Vida do Inimigo (45). Item já liberado continua aberto. Os graus ficam em `GRAU_MIN`, em `dados.js`.
- **Itens com poucos níveis.** Duração de Rajada (10, até 2 s, e 3 s com pesquisa), Alcance do Ricochete (14), Frequência da Onda de Choque (20) e Tempo de Reconstrução do Muro (15) têm menos níveis e custam mais, e cada nível muda o valor na tela. A pesquisa deles tem 10 níveis. Os números ficam em `POUCOS`, em `dados.js`. Item que já chegou ao valor máximo não aceita mais pesquisa. Alcance do Ricochete, Frequência da Onda de Choque e Alvos de Ricochete têm ainda preço de hub (`hub`) e preço e tempo de pesquisa (`pesq`) próprios, mais altos. Duração de Rajada, Reconstrução do Muro e Alvos de Multidisparo seguem a mesma regra.
- **Velocidade do jogo.** A Propulsão Temporal do GDD virou a pesquisa Velocidade do Jogo, a mais cara de todas: 18 níveis de +0,5x até 10x, pagos em créditos (1 milhão no nível 1, ×1,6 por nível) e diamantes (100 por nível) ao mesmo tempo, a partir do grau 10. O modo de teste vai até 100x. Cada nível demora de 3 a 382 dias. A Cronocompressão custa de 5 mil a 690 milhões de créditos e demora de 6 horas a 387 dias por nível, e a Otimização de Recursos, de 50 mil a 626 milhões e de 12 horas a 405 dias (`cred` e `seg` em `GERAIS`).
- **Loja e diamantes.** A aba Loja tem login diário de 7 dias, anúncio de 1 a 3 diamantes (5 por dia), marcos de onda por grau, seis pacotes e o Passe Sem Anúncios, com os preços do GDD 19. O fim da partida oferece um anúncio que dobra os créditos. Os números ficam em `LOJA`, em `dados.js`. **Anúncio e pagamento são demonstração**: a função `anuncio` e a compra em `naLoja` são os pontos onde entram a rede de anúncios e a loja do celular, e compra simulada só existe no modo de teste. No app final, data, limites e saldo precisam ser validados no servidor.
- **Mistura de inimigos.** No lugar da tabela do GDD 5.1, a partida começa só com Comum e Rápido, e a cada onda a chance passa um pouco para os mais raros (`MISTURA`). O Colosso surge na onda 2.000 com cerca de 0,6% e o Comum some na 5.000. Do Tanque ao Colosso, vida, dano e prêmio são maiores que no GDD. A cada 10 ondas vem um chefe.
- **Chefe.** O Senhor da Guerra (`arte/chefe.svg`) é um personagem próprio. Vida, ataque e prêmio são múltiplos da média dos inimigos da onda: 3x na onda 10, subindo até 20x da onda 200 em diante (`CHEFE`).
- **Ondas e campo.** A onda dura 10 segundos no início e chega a 16 (`ondaSeg` e `ondaSegMax`) quando a quantidade chega a 50 inimigos por onda (`maxOnda`). O campo aceita 120 (`maxCampo`), fora os chefes. O que passaria disso vira força e prêmio de cada inimigo.
- **Mira.** O canhão conta o dano dos tiros no ar e só dispara o necessário em cada inimigo. Se o alvo morre antes, o tiro vira para outro ou some. O empurrão vale uma vez a cada 3 segundos por inimigo e é menor nos raros.
- **Suprimentos.** Cada inimigo paga conforme a raridade (`ganho`), e o valor acompanha a vida dos inimigos (`supGrau` e `supOnda`), para haver compras nas ondas e graus altos. Na partida o preço sobe 12% por compra (`curvaPart`), e os níveis ganhos de graça encarecem menos que uma compra (`pesoGratis`); no hub continua em 18%.
- **Limites de nível.** `LIMITE`, em `dados.js`: 100 níveis em Dano Crítico, Espinhos, Dano da Mina e nos quatro bônus de economia, e 50 em Velocidade do Tiro, Área da Mina e Força do Empurrão, e 25 em Velocidade do Orbe. Defesa Física e Energética vão até 99%.
- **Melhorias gratuitas.** Comprando chegam a 50%. A pesquisa soma 0,5 ponto por nível, até 100%, e custa 25% a mais por nível depois do 50.
- **Minas.** As normais ficam além do campo de tiro. As internas só existem pela pesquisa (quantidade, destruição, alcance e velocidade), giram devagar em volta da torre e são refeitas 8 segundos depois de explodir (`minaInt`).
- **Nomes das moedas.** Suprimentos são ganhos e gastos só na partida. Créditos são ganhos na partida e gastos no hub. Os itens que o GDD chama de Dinheiro e Moedas passaram a usar esses dois nomes.
- **Economia no início.** Os itens de suprimentos, de créditos e de melhorias gratuitas começam abertos. Os saltos de nível do inimigo são os itens mais caros de liberar (250.000 e 300.000 créditos) e só abrem nos graus 40 e 45.
- **Ganhos da economia.** Com os números da seção 8.3 essas compras quase nunca se pagavam, então os ganhos subiram (`dados.js`).
- **Nível único por item (substitui a fórmula de vínculo do GDD 8).** A partida começa no nível comprado no hub. Um nível vale o mesmo nos dois lugares (`FORCA_NIVEL`). Na partida o preço sempre começa no do nível 1, seja qual for o nível do hub, e sobe 12% por compra. No hub o preço acompanha o nível.
- **Dificuldade.** Cada grau soma 0,8x à vida e ao ataque dos inimigos e aos créditos, e 1,2x do grau 10 em diante (`porGrau` e `porGrauAlto`, no lugar dos fatores do GDD 6.1 e 6.2): 1x no grau 1, 7,4x no 9, 8,6x no 10, 14,6x no 15 e 56,6x no 50. Além disso, `DIFICULDADE` em `dados.js` traz o crescimento linear por onda (`vidaLinha` .17 e `danoLinha` .12, contra .08 e .06 do GDD 3.1, para compensar o começo só com Comum e Rápido) e soma um crescimento por onda, fraco no grau 1 e completo a partir do 25. Os ganhos de Bônus de Suprimentos e Suprimentos por Onda também baixaram. Do grau 20 em diante os prêmios (créditos e suprimentos) sobem mais que os inimigos: 2x por grau, e 3x do 30 em diante (`bonusGrau`), chegando a 42,4x no 30 e 102,4x no 50. Depois do grau 20 os inimigos ganham ainda 12% de vida e ataque por grau, acumulados (`grauDuro` e `durezaGrau`), para a onda 100 pedir compras na partida e pesquisa.
- **Melhoria gratuita.** A chance é sorteada no início de cada onda, uma vez por ramo, e dá +1 nível de partida a um item aberto daquele ramo. A compra nunca sai de graça. Itens contados em unidades ficam de fora.
- **Orbes.** No máximo 6, com giro de 1x a 2x. O toque elimina o inimigo na hora, e o chefe não é atingido. Por isso não existe Dano do Orbe, e o que foi gasto nele volta em créditos. Distância do Orbe é um item novo, vai no máximo até o alcance do ataque, e na partida o jogador escolhe onde os orbes giram. Cada orbe custa 1 milhão de créditos ×5 por unidade no hub e na pesquisa (3 dias ×2,5), e 100 mil suprimentos ×10 na partida. O último só abre no grau 20 (`grauFim`).
- **Velocidade do Tiro.** Item novo de ataque, aberto desde o início, de 1x até 5x com pesquisa (`tiroVel`).
- **Telas.** O hub mostra uma tela por vez: Início (grau, recorde e Iniciar partida), Permanentes, Pesquisa, Liberar e Loja. No celular as telas trocam pela barra de baixo, e no computador pela de cima. A torre e os inimigos só aparecem dentro da partida. O portão do início é `arte/portao.svg`.
- **Ataques.** `tiro*.svg` é o projétil e `golpe*.svg` é o impacto, cada um em versão normal, `-critico` e `-super`.

## App Android de teste

`android/` tem uma casca simples em Java que abre o jogo dentro do aparelho, sem internet e sem permissões. `android/montar.sh <versão> <chave.jks> <senha> <saida.apk>` gera o APK. A chave de assinatura não fica no repositório: é preciso usar sempre a mesma, com uma versão maior, para atualizar o app sem perder o progresso. O progresso passa do navegador para o app em Ajustes, Levar o progresso para outro aparelho.
