import type { Restricao } from './ingredientes.ts';
import { MAIS_RECEITAS } from './maisreceitas.ts';

export const EQUIPAMENTO = {
  fogao: 'Fogão', forno: 'Forno', airfryer: 'Airfryer', microondas: 'Micro-ondas', liquidificadora: 'Liquidificadora',
  varinha: 'Varinha mágica', robo: 'Robô de cozinha', pressao: 'Panela de pressão', grelhador: 'Grelhador',
} as const;
export type Equipamento = keyof typeof EQUIPAMENTO;

export const REFEICOES = { pequenoalmoco: 'Pequeno-almoço', almoco: 'Almoço', lanche: 'Lanche', jantar: 'Jantar' } as const;
export type Refeicao = keyof typeof REFEICOES;

/** Uma forma de fazer a receita. `precisa` vazio: não é preciso cozinhar. */
export type Modo = { precisa: Equipamento[]; passos: string[] };
export type Receita = {
  id: string;
  nome: string;
  minutos: number;
  refeicoes: Refeicao[];
  /** Quantidades por dose de adulto, na unidade do ingrediente. Conservas em peso escorrido. Básicos de despensa: 0. */
  ingredientes: Record<string, number>;
  modos: Modo[];
  /** Restrições detetadas nos passos, além das dos ingredientes. */
  tags?: Restricao[];
  /** Calorias por dose publicadas na página original. */
  kcal?: number;
  /** Endereço da fotografia na página original. */
  foto?: string;
  /** Escrita pela pessoa. */
  minha?: true;
  /** Ingredientes que a app não conhece: ficam fora dos preços e da nutrição. */
  outros?: string[];
  /** Para quantas pessoas são as quantidades escritas em `outros`. */
  pessoas?: number;
  /** Página original das receitas recolhidas: a preparação lê-se lá. */
  url?: string;
};

const PRINCIPAL: Refeicao[] = ['almoco', 'jantar'];
const LEVE: Refeicao[] = ['pequenoalmoco', 'lanche'];

const sopa = (legumes: string): Modo[] => [
  ...(['varinha', 'liquidificadora'] as const).map((t): Modo => ({
    precisa: ['fogao', t],
    passos: ['Refogue a cebola em azeite durante 5 minutos.', `Junte ${legumes}, cubra com água, tempere e coza 25 minutos.`, t === 'varinha' ? 'Triture com a varinha mágica e retifique o sal.' : 'Deixe amornar, triture na liquidificadora sem encher o copo e retifique o sal.'],
  })),
  { precisa: ['robo'], passos: ['Corte os legumes em pedaços e ponha-os no robô com água até cobrir e sal.', 'Coza 25 minutos a 100 °C.', 'Triture até ficar cremoso e junte um fio de azeite.'] },
  { precisa: ['pressao', 'varinha'], passos: ['Ponha todos os legumes na panela com água até cobrir e sal, sem passar de dois terços da altura.', 'Coza 10 minutos sob pressão. Liberte a pressão antes de abrir.', 'Triture com a varinha mágica e junte um fio de azeite.'] },
];

// Receitas próprias: funcionam sem internet e garantem opções para cada refeição.
export const RECEITAS: Receita[] = [
  ...MAIS_RECEITAS, // primeiro as mais variadas, para não ficarem no fundo da lista
  { id: 'sopa-legumes', nome: 'Sopa de legumes', minutos: 40, refeicoes: PRINCIPAL, ingredientes: { batata: 0.15, cenoura: 0.1, curgete: 0.1, cebola: 0.05, alho: 0.005 }, modos: sopa('os outros legumes em pedaços') },
  { id: 'creme-abobora', nome: 'Creme de abóbora', minutos: 40, refeicoes: PRINCIPAL, ingredientes: { abobora: 0.2, batata: 0.1, cebola: 0.05, alho: 0.005 }, modos: sopa('a abóbora, a batata e o alho em pedaços') },
  {
    id: 'frango-assado', nome: 'Pernas de frango assadas com batatas', minutos: 65, refeicoes: PRINCIPAL,
    ingredientes: { pernafrango: 0.3, batata: 0.25, limao: 0.04, alho: 0.008 },
    modos: [
      { precisa: ['airfryer'], passos: ['Tempere o frango com alho, sumo de limão, sal, pimenta e azeite.', 'Corte as batatas em cubos e envolva-as em azeite e sal.', 'Cozinhe tudo a 190 °C durante 30 a 35 minutos, virando a meio. Faça por vezes se o cesto ficar cheio.', 'O frango está pronto aos 74 °C no centro, sem partes rosadas.'] },
      { precisa: ['forno'], passos: ['Aqueça o forno a 200 °C.', 'Tempere o frango com alho, sumo de limão, sal, pimenta e azeite.', 'Disponha-o num tabuleiro com as batatas em cubos.', 'Asse 50 minutos, virando a meio. O frango está pronto aos 74 °C no centro.'] },
    ],
  },
  {
    id: 'frango-grelhado', nome: 'Frango grelhado com arroz e brócolos', minutos: 30, refeicoes: PRINCIPAL,
    ingredientes: { frango: 0.15, arroz: 0.08, brocolos: 0.15, limao: 0.03 },
    modos: [
      { precisa: ['fogao'], passos: ['Coza o arroz no dobro do volume de água com sal, 12 minutos.', 'Coza os brócolos 5 minutos em água a ferver.', 'Tempere o frango com sal, pimenta e limão e cozinhe-o numa frigideira quente, 5 a 6 minutos de cada lado, até aos 74 °C no centro.'] },
      { precisa: ['grelhador', 'microondas'], passos: ['Ponha o arroz numa taça funda com o dobro do volume de água e sal e cozinhe no micro-ondas 15 minutos.', 'Cozinhe os brócolos tapados, com um pouco de água, 4 minutos no micro-ondas.', 'Tempere o frango com sal, pimenta e limão e grelhe 5 a 6 minutos de cada lado, até aos 74 °C no centro.'] },
    ],
  },
  {
    id: 'bifanas-arroz', nome: 'Bifanas com arroz e couve', minutos: 30, refeicoes: PRINCIPAL,
    ingredientes: { lomboporco: 0.14, arroz: 0.08, couve: 0.12, alho: 0.006 },
    modos: [
      { precisa: ['fogao'], passos: ['Tempere as bifanas com alho, sal e pimenta.', 'Coza o arroz no dobro do volume de água com sal, 12 minutos.', 'Salteie a couve cortada fina em azeite, 6 minutos.', 'Frite as bifanas em lume forte, 2 a 3 minutos de cada lado, até ficarem bem passadas.'] },
      { precisa: ['fogao', 'grelhador'], passos: ['Tempere as bifanas com alho, sal e pimenta.', 'Coza o arroz no fogão, 12 minutos, e salteie a couve em azeite.', 'Grelhe as bifanas 3 minutos de cada lado, até ficarem bem passadas.'] },
    ],
  },
  {
    id: 'bolonhesa', nome: 'Esparguete à bolonhesa', minutos: 40, refeicoes: PRINCIPAL,
    ingredientes: { esparguete: 0.09, carnepicada: 0.1, tomate: 0.13, cenoura: 0.05, cebola: 0.05, alho: 0.005 },
    modos: [{ precisa: ['fogao'], passos: ['Refogue a cebola, o alho e a cenoura picados em azeite.', 'Junte a carne e cozinhe até perder toda a cor rosada.', 'Junte o tomate e apure 20 minutos.', 'Coza o esparguete e sirva com o molho.'] }],
  },
  {
    id: 'caril-grao', nome: 'Caril de grão com arroz', minutos: 35, refeicoes: PRINCIPAL,
    ingredientes: { grao: 0.13, leitecoco: 0.1, tomate: 0.1, cebola: 0.05, alho: 0.005, caril: 0, arroz: 0.08 },
    modos: [
      { precisa: ['fogao'], passos: ['Refogue a cebola e o alho em azeite e junte o caril.', 'Junte o tomate, o grão escorrido e o leite de coco e deixe apurar 15 minutos.', 'Coza o arroz à parte no dobro do volume de água, 12 minutos.'] },
      { precisa: ['robo', 'microondas'], passos: ['Pique a cebola e o alho no robô e refogue com azeite e caril, 5 minutos a 100 °C.', 'Junte o tomate, o grão e o leite de coco e cozinhe 15 minutos a 100 °C, em velocidade lenta.', 'Cozinhe o arroz no micro-ondas, numa taça funda com o dobro do volume de água, 15 minutos.'] },
    ],
  },
  {
    id: 'caril-frango', nome: 'Caril de frango e coco', minutos: 40, refeicoes: PRINCIPAL,
    ingredientes: { frango: 0.15, leitecoco: 0.1, cenoura: 0.06, cebola: 0.05, alho: 0.005, caril: 0, arroz: 0.08 },
    modos: [{ precisa: ['fogao'], passos: ['Refogue a cebola, o alho e a cenoura em azeite e junte o caril.', 'Junte o frango em cubos e aloure 5 minutos.', 'Junte o leite de coco e deixe apurar 15 minutos, até o frango estar bem cozinhado.', 'Coza o arroz à parte, 12 minutos.'] }],
  },
  {
    id: 'bolonhesa-lentilhas', nome: 'Esparguete com bolonhesa de lentilhas', minutos: 45, refeicoes: PRINCIPAL,
    ingredientes: { esparguete: 0.09, lentilhas: 0.06, tomate: 0.15, cenoura: 0.05, cebola: 0.05, alho: 0.005 },
    modos: [
      { precisa: ['fogao'], passos: ['Coza as lentilhas em água 25 minutos e escorra.', 'Refogue a cebola, o alho e a cenoura picados e junte o tomate.', 'Junte as lentilhas e apure 10 minutos.', 'Coza o esparguete e sirva com o molho.'] },
      { precisa: ['fogao', 'pressao'], passos: ['Coza as lentilhas 8 minutos sob pressão. Liberte a pressão antes de abrir e escorra.', 'Refogue a cebola, o alho e a cenoura picados e junte o tomate.', 'Junte as lentilhas e apure 10 minutos.', 'Coza o esparguete e sirva com o molho.'] },
    ],
  },
  {
    id: 'esparguete-atum', nome: 'Esparguete com atum e tomate', minutos: 20, refeicoes: PRINCIPAL,
    ingredientes: { esparguete: 0.09, atum: 0.06, tomate: 0.12, cebola: 0.04, alho: 0.005 },
    modos: [{ precisa: ['fogao'], passos: ['Refogue a cebola e o alho em azeite.', 'Junte o tomate e apure 10 minutos. Junte o atum escorrido no fim.', 'Coza o esparguete e envolva no molho.'] }],
  },
  {
    id: 'tortilha', nome: 'Tortilha de batata', minutos: 40, refeicoes: PRINCIPAL,
    ingredientes: { ovos: 2, batata: 0.2, cebola: 0.05 },
    modos: [
      { precisa: ['fogao'], passos: ['Corte a batata e a cebola em rodelas finas e cozinhe em azeite, em lume brando, 20 minutos.', 'Envolva nos ovos batidos com sal.', 'Volte à frigideira e cozinhe 5 minutos de cada lado, até os ovos estarem firmes.'] },
      ...([['airfryer', '170 °C'], ['forno', '180 °C']] as const).map(([e, graus]): Modo => ({ precisa: [e], passos: [`Corte a batata e a cebola em rodelas finas, envolva em azeite e sal e cozinhe a ${graus} durante 20 minutos numa forma.`, 'Cubra com os ovos batidos.', `Cozinhe mais 15 minutos a ${graus}, até os ovos estarem firmes.`] })),
    ],
  },
  {
    id: 'arroz-feijao', nome: 'Arroz com feijão e pimento', minutos: 25, refeicoes: PRINCIPAL,
    ingredientes: { arroz: 0.08, feijao: 0.13, pimento: 0.06, cebola: 0.05, alho: 0.005 },
    modos: [
      { precisa: ['fogao'], passos: ['Refogue a cebola, o alho e o pimento em azeite.', 'Junte o arroz e o dobro do volume de água e coza 12 minutos.', 'Envolva o feijão escorrido e deixe aquecer 3 minutos.'] },
      { precisa: ['microondas'], passos: ['Numa taça funda, cozinhe a cebola, o alho e o pimento com azeite 3 minutos.', 'Junte o arroz, o dobro do volume de água e sal e cozinhe 15 minutos.', 'Envolva o feijão escorrido e aqueça mais 2 minutos.'] },
    ],
  },
  {
    id: 'salmao-batata', nome: 'Salmão com batatas e brócolos', minutos: 40, refeicoes: PRINCIPAL,
    ingredientes: { salmao: 0.125, batata: 0.2, brocolos: 0.15, limao: 0.03 },
    modos: ([['airfryer', '190 °C', '10'], ['forno', '200 °C', '15']] as const).map(([e, graus, min]) => ({ precisa: [e], passos: [`Corte as batatas em cubos, tempere com azeite e sal e cozinhe a ${graus} durante 20 minutos.`, 'Junte os brócolos envolvidos em azeite e o salmão, descongelado e temperado com limão.', `Cozinhe mais ${min} minutos, até o salmão se separar em lascas.`] })),
  },
  {
    id: 'legumes-grao', nome: 'Legumes assados com grão', minutos: 35, refeicoes: PRINCIPAL,
    ingredientes: { grao: 0.13, curgete: 0.15, pimento: 0.1, cebola: 0.06, alho: 0.005 },
    modos: ([['airfryer', '190 °C', '18'], ['forno', '210 °C', '30']] as const).map(([e, graus, min]) => ({ precisa: [e], passos: ['Corte os legumes em pedaços grandes.', 'Envolva-os com o grão escorrido, o alho, azeite, sal e pimenta.', `Cozinhe a ${graus} durante ${min} minutos, mexendo a meio.`] })),
  },
  {
    id: 'batata-atum', nome: 'Batatas recheadas com atum', minutos: 20, refeicoes: PRINCIPAL,
    ingredientes: { batata: 0.3, atum: 0.06, pimento: 0.04, cebola: 0.02 },
    modos: ([['microondas', 'no micro-ondas 8 a 12 minutos, virando a meio'], ['airfryer', 'na airfryer a 200 °C durante 40 minutos'], ['forno', 'no forno a 200 °C durante 60 minutos']] as const).map(([e, como]) => ({ precisa: [e], passos: ['Lave as batatas e pique a pele com um garfo.', `Cozinhe ${como}, até ficarem macias.`, 'Misture o atum escorrido com o pimento e a cebola bem picados e um fio de azeite.', 'Abra as batatas e recheie.'] })),
  },
  {
    id: 'omelete', nome: 'Omelete de cogumelos e espinafres', minutos: 15, refeicoes: PRINCIPAL,
    ingredientes: { ovos: 2, cogumelos: 0.08, espinafres: 0.04 },
    modos: [
      { precisa: ['fogao'], passos: ['Salteie os cogumelos e os espinafres em azeite.', 'Junte os ovos batidos com sal.', 'Cozinhe em lume médio até os ovos estarem firmes.'] },
      { precisa: ['microondas'], passos: ['Numa taça, cozinhe os cogumelos e os espinafres 2 minutos e escorra a água.', 'Junte os ovos batidos com sal.', 'Cozinhe 2 a 3 minutos por dose, mexendo a cada minuto, até os ovos estarem firmes.'] },
    ],
  },
  {
    id: 'arroz-frango', nome: 'Arroz de frango', minutos: 45, refeicoes: PRINCIPAL,
    ingredientes: { pernafrango: 0.25, arroz: 0.08, tomate: 0.08, cenoura: 0.05, cebola: 0.05, alho: 0.005 },
    modos: [
      { precisa: ['fogao'], passos: ['Aloure o frango com a cebola, o alho e a cenoura em azeite.', 'Junte o tomate e água até cobrir e coza 25 minutos.', 'Junte o arroz, com o dobro do volume em caldo, e coza 12 minutos. O frango deve chegar aos 74 °C.'] },
      { precisa: ['pressao'], passos: ['Se a panela não for elétrica, precisa também de uma placa.', 'Aloure o frango com a cebola, o alho e a cenoura em azeite.', 'Junte o tomate, cubra com água e cozinhe 15 minutos sob pressão. Liberte a pressão antes de abrir.', 'Junte o arroz, com o dobro do volume em caldo, e coza 12 minutos com a panela destapada.'] },
    ],
  },
  {
    id: 'frango-brocolos', nome: 'Frango salteado com brócolos e cogumelos', minutos: 20, refeicoes: PRINCIPAL,
    ingredientes: { frango: 0.18, brocolos: 0.2, cogumelos: 0.1, alho: 0.005 },
    modos: [
      { precisa: ['fogao'], passos: ['Corte o frango em tiras e tempere com sal e pimenta.', 'Salteie-o em azeite, em lume forte, 6 minutos, até não ter partes rosadas.', 'Junte o alho, os cogumelos e os brócolos em raminhos pequenos e salteie mais 7 minutos.'] },
      { precisa: ['airfryer'], passos: ['Corte o frango em cubos e envolva tudo em azeite, alho, sal e pimenta.', 'Cozinhe a 190 °C durante 15 minutos, mexendo a meio.', 'O frango está pronto aos 74 °C no centro.'] },
    ],
  },
  {
    id: 'pescada-legumes', nome: 'Pescada com legumes assados', minutos: 35, refeicoes: PRINCIPAL,
    ingredientes: { pescada: 0.2, curgete: 0.15, pimento: 0.1, cebola: 0.05, limao: 0.03 },
    modos: ([['forno', '200 °C', '15', '15'], ['airfryer', '190 °C', '10', '10']] as const).map(([e, graus, a, b]) => ({ precisa: [e], passos: ['Corte os legumes em pedaços e envolva-os em azeite e sal.', `Asse-os a ${graus} durante ${a} minutos.`, `Junte a pescada, descongelada e temperada com limão, e cozinhe mais ${b} minutos, até se separar em lascas.`] })),
  },
  {
    id: 'peru-grao', nome: 'Bifes de peru com salada de grão', minutos: 20, refeicoes: PRINCIPAL,
    ingredientes: { peru: 0.15, grao: 0.13, alface: 0.06, tomatefresco: 0.1, cebola: 0.02 },
    modos: (['fogao', 'grelhador'] as const).map((e) => ({ precisa: [e], passos: ['Misture o grão escorrido com a alface, o tomate e a cebola picada e tempere com azeite.', 'Tempere os bifes com sal e pimenta.', e === 'fogao' ? 'Cozinhe-os numa frigideira quente 3 a 4 minutos de cada lado, até aos 74 °C no centro.' : 'Grelhe-os 3 a 4 minutos de cada lado, até aos 74 °C no centro.'] })),
  },
  {
    id: 'papas-aveia', nome: 'Papas de aveia com banana', minutos: 8, refeicoes: LEVE,
    ingredientes: { aveia: 0.05, leite: 0.2, banana: 0.08 },
    modos: [
      { precisa: ['fogao'], passos: ['Leve a aveia e o leite a lume brando, mexendo, durante 5 minutos.', 'Sirva com a banana às rodelas.'] },
      { precisa: ['microondas'], passos: ['Numa taça funda, aqueça a aveia e o leite 2 minutos, mexendo a meio.', 'Sirva com a banana às rodelas.'] },
    ],
  },
  { id: 'iogurte-aveia', nome: 'Iogurte com aveia e fruta', minutos: 5, refeicoes: LEVE, ingredientes: { iogurte: 0.125, aveia: 0.03, banana: 0.1 }, modos: [{ precisa: [], passos: ['Misture o iogurte com a aveia.', 'Junte a banana às rodelas.'] }] },
  {
    id: 'batido-banana', nome: 'Batido de banana e aveia', minutos: 5, refeicoes: LEVE,
    ingredientes: { leite: 0.25, banana: 0.12, aveia: 0.02 },
    modos: (['liquidificadora', 'varinha', 'robo'] as const).map((e) => ({ precisa: [e], passos: ['Descasque a banana e corte-a em pedaços.', e === 'varinha' ? 'Triture tudo num copo alto com a varinha mágica.' : 'Triture tudo durante 1 minuto, até ficar cremoso.'] })),
  },
  {
    id: 'ovos-mexidos', nome: 'Ovos mexidos com pão', minutos: 8, refeicoes: LEVE,
    ingredientes: { ovos: 2, pao: 0.06 },
    modos: [
      { precisa: ['fogao'], passos: ['Bata os ovos com sal.', 'Mexa em lume brando numa frigideira untada com azeite, até ficarem firmes.', 'Sirva com o pão.'] },
      { precisa: ['microondas'], passos: ['Bata os ovos com sal numa taça untada com azeite.', 'Cozinhe 2 minutos, mexendo a cada 30 segundos, até ficarem firmes.', 'Sirva com o pão.'] },
    ],
  },
  { id: 'pao-abacate', nome: 'Pão com abacate', minutos: 5, refeicoes: LEVE, ingredientes: { pao: 0.06, abacate: 0.08, limao: 0.01 }, modos: [{ precisa: [], passos: ['Esmague o abacate com gotas de limão e sal.', 'Barre o pão.'] }] },
  {
    id: 'tosta-queijo', nome: 'Tosta de queijo', minutos: 8, refeicoes: LEVE,
    ingredientes: { pao: 0.06, queijomozzarella: 0.04 },
    modos: [
      { precisa: ['airfryer'], passos: ['Recheie o pão com o queijo.', 'Cozinhe a 180 °C durante 5 minutos.'] },
      { precisa: ['fogao'], passos: ['Recheie o pão com o queijo.', 'Toste numa frigideira 2 a 3 minutos de cada lado.'] },
      { precisa: ['forno'], passos: ['Recheie o pão com o queijo.', 'Leve ao forno a 200 °C durante 8 minutos.'] },
    ],
  },
  { id: 'iogurte-amendoas', nome: 'Iogurte com amêndoas e morangos', minutos: 5, refeicoes: LEVE, ingredientes: { iogurte: 0.25, amendoa: 0.015, morango: 0.08 }, modos: [{ precisa: [], passos: ['Corte os morangos.', 'Junte o iogurte e as amêndoas.'] }] },
  { id: 'pao-atum', nome: 'Pão com atum e tomate', minutos: 5, refeicoes: LEVE, ingredientes: { pao: 0.06, atum: 0.05, tomatefresco: 0.06 }, modos: [{ precisa: [], passos: ['Escorra bem o atum e desfaça-o com um garfo.', 'Recheie o pão com o atum e o tomate às rodelas.'] }] },
  {
    id: 'ovos-cozidos', nome: 'Ovos cozidos com tomate', minutos: 12, refeicoes: LEVE,
    ingredientes: { ovos: 2, tomatefresco: 0.12 },
    modos: [{ precisa: ['fogao'], passos: ['Coza os ovos em água a ferver, 10 minutos.', 'Arrefeça-os em água fria e descasque.', 'Sirva com o tomate às rodelas e uma pitada de sal.'] }],
  },
  { id: 'fruta-nozes', nome: 'Maçã com nozes', minutos: 3, refeicoes: LEVE, ingredientes: { maca: 0.16, noz: 0.015 }, modos: [{ precisa: [], passos: ['Corte a maçã em gomos e junte as nozes.'] }] },
  { id: 'salada-fruta', nome: 'Salada de banana, pera e laranja', minutos: 8, refeicoes: LEVE, ingredientes: { banana: 0.08, pera: 0.1, laranja: 0.12 }, modos: [{ precisa: [], passos: ['Corte a banana e a pera em pedaços.', 'Regue com o sumo da laranja.'] }] },
  {
    id: 'maca-assada', nome: 'Maçã assada com canela', minutos: 30, refeicoes: LEVE,
    ingredientes: { maca: 0.18, especiarias: 0 },
    modos: ([['microondas', 'no micro-ondas 4 a 5 minutos'], ['airfryer', 'na airfryer a 170 °C durante 18 minutos'], ['forno', 'no forno a 180 °C durante 30 minutos']] as const).map(([e, como]) => ({ precisa: [e], passos: ['Retire o caroço à maçã e polvilhe com canela.', `Cozinhe ${como}, até ficar macia.`] })),
  },
];
