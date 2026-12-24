// Os 14 alergénios de declaração obrigatória na UE.
export const ALERGENIOS = {
  gluten: 'Glúten', leite: 'Leite', ovos: 'Ovos', peixe: 'Peixe', crustaceos: 'Crustáceos', moluscos: 'Moluscos',
  amendoim: 'Amendoim', frutosrija: 'Frutos de casca rija', soja: 'Soja', sesamo: 'Sésamo', mostarda: 'Mostarda', aipo: 'Aipo',
  tremoco: 'Tremoço', sulfitos: 'Sulfitos',
} as const;
export const OUTRAS = {
  lactose: 'Lactose',
  porco: 'Carne de porco', vaca: 'Carne de vaca', aves: 'Aves', carne: 'Toda a carne', alcool: 'Álcool', milho: 'Milho', tomate: 'Tomate',
  cebola: 'Cebola', alho: 'Alho', leguminosas: 'Leguminosas', cogumelos: 'Cogumelos', citrinos: 'Citrinos', picante: 'Picante',
} as const;
export const RESTRICOES: Record<string, string> = { ...ALERGENIOS, ...OUTRAS };
export type Restricao = keyof typeof ALERGENIOS | keyof typeof OUTRAS;

export type Ingrediente = {
  nome: string;
  unidade: 'kg' | 'L' | 'un';
  tags: Restricao[];
  /** Formas como as receitas o escrevem, já normalizadas por `chave`. */
  nomes: string[];
  /** kg (ou L) de uma unidade ou dente. */
  peso?: number;
  /** O que a versão sem glúten costuma levar a mais do que a normal. */
  extrasSemGluten?: Restricao[];
  /** Reconhece o produto na loja. Sem isto é um básico de despensa e não entra no custo. */
  produto?: RegExp;
};

const normalizar = (t: string) => t.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9%]+/g, ' ').trim();
export { normalizar };

// Palavras que descrevem o corte, estado ou marca e não mudam o ingrediente.
const DESCRITORES = new RegExp(
  '^(?:(?:fresc|picad|cortad|congelad|pequen|madur|ripad|ralad|laminad|limp|lavad|inteir|descascad|cozid|sec|torrad|escorrid|palitad|desfiad|moid|refrigerad|amolecid|derretid|batid|medi|trit?urad|quent|fri|morn)[oa]s?' +
    '|grandes?|finos?|finas?|cubos?|rodelas?|tiras?|pedacos?|metades?|lascas?|folhas?|talos?|ramos?|dentes?|em|de|da|do|dos|das|com|rama|po|grao inteiro|extra|virgem|natural|pele|casca|caroco|espinhas?|ossos?|sem|sal|miolo|pingo|doce|pura|vida|go|bio|unid|m|l|s|xl|classe|tipo|55|65|primor|mediterranico|saloio|avo|aos|juliana|angus|sobras?|magr[oa]|raiz|antigamente|como|0%|em meias luas|baby|baixo|teor|bufala|leite de bufala|embalad[oa]s?|moinho|loja|uht|fatiad[oa]s?|quartos?|fios?|ja|murch[oa]s?|passad[oa]s?|jasmine|thai|muito|descongelad[oa]s?|extrafin[oa]s?)$',
);

/** «Cebola-roxa picada Pingo Doce» → «cebola roxa». Palavras desconhecidas ficam, para a receita ser rejeitada. */
export function chave(texto: string): string {
  const palavras = normalizar(texto.replace(/\([^)]*\)/g, ' ')).split(' ');
  const uteis = palavras.filter((p) => !DESCRITORES.test(p)).map((p) => (p.length > 3 ? p.replace(/oes$/, 'ao').replace(/s$/, '') : p));
  return uteis.join(' ');
}

const lista = (tags: string) => (tags.includes('leite') ? `${tags} lactose` : tags).split(' ').filter(Boolean) as Restricao[];
const novo = (nome: string, unidade: Ingrediente['unidade'], tags: string, nomes: string, produto: RegExp, peso?: number): Ingrediente => ({
  nome, unidade, tags: lista(tags), nomes: nomes.split('|'), produto, peso,
});
const basico = (nome: string, tags: string, nomes: string): Ingrediente => ({ nome, unidade: 'kg', tags: lista(tags), nomes: nomes.split('|') });

export const INGREDIENTES: Record<string, Ingrediente> = {
  // Legumes
  cebola: novo('Cebola', 'kg', 'cebola', 'cebola|cebola roxa|cebola nova|cebola branca|chalota', /^cebola( nova| amarela| branca)?( (kg|a granel|embalada|auchan|\d.*))*$/, 0.12),
  alho: novo('Alho', 'kg', 'alho', 'alho|cabeca alho', /^alho seco/, 0.005),
  alhofrances: novo('Alho-francês', 'kg', 'alho', 'alho france', /^alho frances/, 0.2),
  cenoura: novo('Cenoura', 'kg', '', 'cenoura|cenoura palito', /^cenoura( (kg|embalada|a granel|auchan|saco|\d.*|cultivamos.*|produto.*))*$/, 0.1),
  batata: novo('Batata', 'kg', '', 'batata|batata para cozer|batata para assar|batata nova|batata branca|batata vermelha|batata nova e', /^batata (branca|vermelha|para cozer|para assar|nova|auchan)/, 0.15),
  batatadoce: novo('Batata-doce', 'kg', '', 'batata laranja', /^batata doce/, 0.25),
  curgete: novo('Curgete', 'kg', '', 'curgete|courgette', /^curgete/, 0.25),
  beringela: novo('Beringela', 'kg', '', 'beringela', /^beringela/, 0.3),
  brocolos: novo('Brócolos', 'kg', '', 'brocolo|florete brocolo', /^brocolos/, 0.4),
  couveflor: novo('Couve-flor', 'kg', '', 'couve flor', /^couve flor/, 0.8),
  couve: novo('Couve', 'kg', '', 'couve|couve lombarda|couve coracao|couve portuguesa|repolho', /^(couve (lombarda|coracao|portuguesa)|repolho)/, 0.8),
  espinafres: novo('Espinafres', 'kg', '', 'espinafre|espinafre baby', /^espinafres/),
  pimento: novo('Pimento', 'kg', '', 'pimento|pimento vermelho|pimento verde|pimento amarelo|pimento encarnado|pimento laranja|pimento verde alongado|pimento encarnado alongado|pimento amarelo ou laranja', /^pimento (vermelho|verde|amarelo)(?!.*assad)/, 0.18),
  tomatefresco: novo('Tomate fresco', 'kg', 'tomate', 'tomate|tomate cherry|tomate cereja|tomate mini alongado|tomate chucha|tomate redondo|tomate esverdeado', /^tomate(?! (seco|frito|tritu|pelad))( (rama|chucha|redondo|cherry|cacho|salada|kg)|$)/, 0.12),
  pepino: novo('Pepino', 'kg', '', 'pepino', /^pepino(?!.*(conserva|pequenos))/, 0.25),
  abobora: novo('Abóbora', 'kg', '', 'abobora|abobora manteiga|abobora menina|polpa abobora', /^abobora/, 1),
  cogumelos: novo('Cogumelos', 'kg', 'cogumelos', 'cogumelo|cogumelo portobello|cogumelo marron|cogumelo branco|cogumelo pari', /^cogumelos?(?!.*(seco|shi|pleur|ostra|gigante|enoki))/, 0.02),
  alface: novo('Alface', 'kg', '', 'alface|alface frisada|alface iceberg|coracao alface', /^alface(?!.*(mistura|salada))/, 0.25),
  rucula: novo('Rúcula', 'kg', '', 'rucula', /^rucula/),
  agriao: novo('Agrião', 'kg', '', 'agriao', /^agri(ao|oes)/),
  nabo: novo('Nabo', 'kg', '', 'nabo', /^nabo/, 0.15),
  beterraba: novo('Beterraba', 'kg', '', 'beterraba', /^beterraba/, 0.15),
  feijaoverde: novo('Feijão-verde', 'kg', 'leguminosas', 'feijao verde', /^feijao verde/),
  ervilhas: novo('Ervilhas', 'kg', 'leguminosas', 'ervilha', /^ervilhas?(?!.*(tort|secas))/),
  milhodoce: novo('Milho doce', 'kg', 'milho', 'milho|milho lata', /^milho doce/),
  espargos: novo('Espargos', 'kg', '', 'espargo|espargo verde', /^espargos? verdes?/, 0.02),
  gengibre: novo('Gengibre', 'kg', '', 'gengibre', /^gengibre( kg|$)/, 0.03),
  salsa: novo('Salsa', 'kg', '', 'salsa', /^salsa( |$)(?!.*(seca|frasco|mexic|dip))/, 0.03),
  coentros: novo('Coentros', 'kg', '', 'coentro|coentro ou cebolinho', /^coentros( |$)(?!.*(seco|frasco|grao|moido))/, 0.03),
  hortela: novo('Hortelã', 'kg', '', 'hortela', /^hortela( |$)(?!.*(seca|frasco|infusao|cha))/, 0.03),
  manjericao: novo('Manjericão', 'kg', '', 'manjericao|manjericao ou oregao', /^manjericao( |$)(?!.*(seco|frasco))/, 0.03),
  cebolinho: novo('Cebolinho', 'kg', 'cebola', 'cebolinho', /^cebolinho( |$)(?!.*(seco|frasco))/, 0.03),
  couveroxa: novo('Couve-roxa', 'kg', '', 'couve roxa', /^couve roxa/, 1),
  rabanete: novo('Rabanetes', 'kg', '', 'rabanete', /^rabanetes?/, 0.02),
  tomateseco: novo('Tomate seco', 'kg', 'tomate sulfitos', 'tomate seco', /^tomates? secos?/, 0.01),
  grelos: novo('Grelos', 'kg', '', 'grelo|grelo nabo', /^grelos/),
  // Fruta
  ananas: novo('Ananás ou abacaxi', 'kg', '', 'ananas|abacaxi', /^(ananas|abacaxi)(?!.*(calda|desidrat|cortad|fatia))/, 1.3),
  framboesa: novo('Framboesas', 'kg', '', 'framboesa', /^framboesas?(?!.*desidrat)/),
  mirtilo: novo('Mirtilos', 'kg', '', 'mirtilo', /^mirtilos?(?!.*desidrat)/),
  kiwi: novo('Kiwi', 'kg', '', 'kiwi', /^kiwi( |$)/, 0.09),
  melancia: novo('Melancia', 'kg', '', 'melancia', /^melancia( |$)/, 4),
  castanha: novo('Castanhas', 'kg', '', 'castanha', /^castanhas?(?!.*(caju|brasil|para|ovos))/, 0.01),
  limao: novo('Limão', 'kg', 'citrinos', 'limao', /^limao( |$)(?!.*(caviar|sumo|cristaliz))/, 0.12),
  lima: novo('Lima', 'kg', 'citrinos', 'lima', /^lima( |$)(?!.*sumo)/, 0.07),
  laranja: novo('Laranja', 'kg', 'citrinos', 'laranja', /^laranja( |$)(?!.*(sumo|desidrat))/, 0.2),
  banana: novo('Banana', 'kg', '', 'banana|banana madeira', /^banana(?!.*(assar|fritar|chip|vermelha|desidrat|coberta))/, 0.15),
  maca: novo('Maçã', 'kg', '', 'maca|maca golden|maca fuji|maca royal gala|maca reineta|maca verde', /^maca (golden|fuji|royal|gala|starking|red|granny)/, 0.16),
  pera: novo('Pera', 'kg', '', 'pera|pera rocha', /^pera rocha/, 0.15),
  morango: novo('Morangos', 'kg', '', 'morango', /^morangos?( |$)(?!.*desidrat)/, 0.02),
  manga: novo('Manga', 'kg', '', 'manga', /^manga( |$)(?!.*(desidrat|cubos|fatia))/, 0.4),
  abacate: novo('Abacate', 'kg', '', 'abacate', /^abacate( |$)/, 0.2),
  // Mercearia
  arroz: novo('Arroz', 'kg', '', 'arroz|arroz agulha|arroz carolino|arroz basmati|arroz vaporizado|arroz thai|arroz para sushi', /^arroz (agulha|carolino)/),
  esparguete: novo('Esparguete ou outra massa', 'kg', 'gluten', 'esparguete|massa esparguete|macarrao|massa penne|penne|massa fusilli|fusilli|massa macarrao|massa espiral|massa letra|massa curva riscada|massa integral|massa fusilli integral|esparguete integral|massa cotovelo|linguine|massa linguine|tagliatelle|massa', /^(massa )?(esparguete|penne|fusilli|macarrao|cotovelos|espirais)(?!.*(sem gluten|fresc|integral))/),
  cuscuz: novo('Cuscuz', 'kg', 'gluten', 'cuscuz|couscou|cuscu|massa cuscuz', /^(cuscuz|couscous|cous cous)/),
  grao: novo('Grão-de-bico cozido', 'kg', 'leguminosas', 'grao bico|grao', /^grao(?!.*seco)(?=.*(lata|cozid|frasco|compal))/),
  feijao: novo('Feijão cozido', 'kg', 'leguminosas', 'feijao|feijao preto|feijao encarnado|feijao vermelho|feijao manteiga|feijao branco|feijao frade|feijao catarino', /^feijao (preto|encarnado|vermelho|manteiga|branco|frade)(?!.*(seco|brasileira))(?=.*(lata|cozid|frasco|tetra|\(|compal|ferbar))/),
  lentilhas: novo('Lentilhas', 'kg', 'leguminosas', 'lentilha|lentilha vermelha|lentilha verde', /^lentilhas(?!.*(lata|cozid|tetra|compal|frasco))/),
  tomate: novo('Tomate em conserva', 'kg', 'tomate', 'polpa tomate|tomate pelado|tomate lata|passata|tomate oregao e manjericao|polpa tomate manjericao|polpa tomate manjericao e oregao', /^(tomate (triturado|pelado|auchan triturado)|polpa (de )?tomate)(?!.*(cebola|manjeric|alho|oregao|\d ?x))/),
  atum: novo('Atum em conserva', 'kg', 'peixe', 'atum lata|atum agua|atum conserva|lata atum|atum azeite|atum oleo', /^atum(?!.*(pate|fresco|salada|molho|tomate|picante|caldeirada|lombo|bife)).*(natural|oleo|azeite)/, 0.08),
  leitecoco: novo('Leite de coco', 'L', '', 'leite coco|bebida coco', /^leite de coco(?!.*(light|condensado))/),
  farinha: novo('Farinha de trigo', 'kg', 'gluten', 'farinha|farinha integral|farinha trigo integral|farinha trigo|farinha fermento|farinha trigo fermento|farinha t55', /^farinha (de )?trigo(?!.*(integral|bolos|sem gluten))/),
  aveia: novo('Flocos de aveia', 'kg', 'gluten', 'floco aveia|aveia|floco aveia integral|floco aveia fino', /^flocos( de)?( \w+)? aveia/),
  amidomilho: novo('Amido de milho', 'kg', 'milho', 'amido milho|farinha milho fina|maizena', /^(amido de milho|maizena|farinha.*maizena)/),
  pao: novo('Pão', 'kg', 'gluten', 'pao|carcaca|pao integral|pao forma|pao alentejano|pao mistura|fatia pao|pao mafra|pao caseiro rijo|fatia pao mafra|carcaca ou pao mistura', /^pao( de)? (forma|alentejano|mistura)(?!.*(sem gluten|brioche))/, 0.03),
  paoralado: novo('Pão ralado', 'kg', 'gluten', '', /^pao ralado(?!.*(sem gluten|panko|alho))/),
  quinoa: novo('Quinoa', 'kg', '', 'quinoa', /^quinoa(?!.*(cozid|salada|snack|preparad))/),
  massafolhada: novo('Massa folhada', 'kg', 'gluten leite', 'massa folhada', /^massa folhada/),
  massafilo: novo('Massa filo', 'kg', 'gluten', 'massa filo', /^massa filo/, 0.02),
  chuchu: novo('Chuchu', 'kg', '', 'chuchu', /^chuchu/, 0.25),
  meloa: novo('Meloa', 'kg', '', 'meloa|meloa cantaloupe', /^meloa/, 0.9),
  uva: novo('Uvas', 'kg', '', 'uva|uva branca|uva preta', /^uvas? (branca|preta|vermelha|rosada|sem)/, 0.2),
  tamaras: novo('Tâmaras', 'kg', '', 'tamara|tamara descarocada', /^tamaras?/, 0.01),
  girassol: novo('Sementes de girassol', 'kg', '', 'semente girassol', /^sementes? (de )?girassol/),
  mel: novo('Mel', 'kg', '', 'mel', /^mel( |$)(?!.*(caramelo|torrone))/),
  azeitonas: novo('Azeitonas', 'kg', 'sulfitos', 'azeitona|azeitona preta|azeitona verde', /^azeitonas?(?!.*(pate|recheada|pasta))/, 0.004),
  maionese: novo('Maionese', 'kg', 'ovos mostarda', 'maionese', /^maionese(?!.*(vegan|alho|sem ovo))/),
  noz: novo('Miolo de noz', 'kg', 'frutosrija', 'noz', /^(miolo de noz|noz miolo|nozes? (miolo|sem casca))/),
  amendoa: novo('Amêndoa', 'kg', 'frutosrija', 'amendoa|amendoa laminada', /^(miolo de amendoa|amendoa (miolo|laminada|sem pele|com pele|palitada))/),
  caju: novo('Caju', 'kg', 'frutosrija', 'caju|castanha caju', /^(miolo de )?caju(?!.*(picante|mel))/),
  avela: novo('Avelã', 'kg', 'frutosrija', 'avela', /^(miolo de )?avela(?!.*(creme|bebida))/),
  sultanas: novo('Sultanas', 'kg', 'sulfitos', 'sultana|passa|uva passa', /^(sultanas?|passas?|uvas? passas?)( |$)/),
  // Laticínios e ovos
  leite: novo('Leite', 'L', 'leite', 'leite|leite meio gordo|leite gordo', /^leite( uht)?( \w+)?( uht)? meio gordo(?!.*(lactose|achoc|6x|calcio|cabra|\dx))/),
  natas: novo('Natas', 'L', 'leite', 'nata|nata culinaria|nata para culinaria|nata para bater|nata cozinhar', /^natas(?!.*(soja|vegeta|lactose|spray))/),
  manteiga: novo('Manteiga', 'kg', 'leite', 'manteiga', /^manteiga( com sal| sem sal| auchan| mimosa| \w+ com sal)(?!.*(amendoim|vegeta))/),
  queijomozzarella: novo('Queijo mozzarella', 'kg', 'leite', 'queijo mozzarella|mozzarella|queijo mozarela|mozarela|mini mozzarella|queijo mozzarella mini', /mozz?arell?a(?!.*(panad|crocante|palito|pizza|stick))/, 0.125),
  queijoralado: novo('Queijo ralado', 'kg', 'leite', 'queijo|queijo flamengo|queijo parmesao|parmesao|queijo emmental|queijo pizza', /^queijo(?!.*mozz).*ralado/),
  feta: novo('Queijo feta', 'kg', 'leite', 'queijo feta|feta', /^(queijo )?feta/),
  requeijao: novo('Requeijão', 'kg', 'leite', 'requeijao|requeijao vaca|requeijao ovelha|requeijao ovelha e cabra', /^requeijao/),
  iogurte: novo('Iogurte natural', 'kg', 'leite', 'iogurte|iogurte grego', /^iogurte.*\bnatural\b(?!.*(lactose|soja|liquid|acucar))/, 0.125),
  queijocreme: novo('Queijo creme', 'kg', 'leite', 'queijo creme|queijo para barrar|queijo fresco para barrar', /^queijo (creme|para barrar|fresco para barrar|fresco de barrar)(?!.*(lactose|ervas|alho|salmao))/),
  ovos: novo('Ovos', 'un', 'ovos', 'ovo|gema ovo|gema|clara ovo|clara', /^ovos?(?!.*(codorniz|cozid|liquid|chocolate|moles|bio)).*(classe|solo|ar livre|\bm\b|\bl\b)/, 1),
  // Carne
  frango: novo('Peito de frango', 'kg', 'aves carne', 'peito frango|bife frango|frango|bife peito frango|peito frango fatia', /^(peito|bifes?( do peito)?) de frango(?!.*(campo|halal|fumad|fatiad|temper))/, 0.15),
  pernafrango: novo('Pernas de frango', 'kg', 'aves carne', 'perna frango|coxa frango|coxa', /^(pernas?|coxas?) (de )?frango(?!.*(campo|assad|temper|halal))/, 0.2),
  peru: novo('Peito de peru', 'kg', 'aves carne', 'peito peru|bife peru|peru', /^(peito|bifes?) de peru(?!.*(fumad|fatias|temper|panad))/, 0.15),
  carnepicada: novo('Carne picada de vaca', 'kg', 'vaca carne', 'carne picada|carne picada vaca|carne picada novilho|carne picada bovino|carne vaca picada|carne vaca', /^(preparado de )?carne picada (de )?(bovino|novilho|vaca|vitel)/),
  bifevaca: novo('Bifes de vaca', 'kg', 'vaca carne', 'bife vaca|bife novilho|bife vitela|bife', /^bifes?.*(novilho|vaca|vitel|bovino)(?!.*(temper|panad))/, 0.15),
  lomboporco: novo('Lombo ou bifanas de porco', 'kg', 'porco carne', 'lombo porco|carne porco|bifana|bifana porco|bife porco|lombinho porco|febra porco|febra', /^(lombo|bifanas?|lombinhos?|febras?)( de| do)?( lombo de)? porco(?!.*(temper|assad|fumad|preto|recheado))/, 0.12),
  costeletaporco: novo('Costeletas de porco', 'kg', 'porco carne', 'costeleta porco|costeleta', /^costeletas?.*porco(?!.*(temper|preto))/, 0.15),
  // Os enchidos levam muitas vezes leite, soja e sulfitos: assume-se que sim.
  bacon: novo('Bacon', 'kg', 'porco carne leite soja sulfitos', 'bacon|bacon fatia|toucinho fumado', /^bacon(?!.*(peru|vegeta))/),
  chourico: novo('Chouriço', 'kg', 'porco carne leite soja sulfitos alcool', 'chourico|chourico carne|linguica|chourico beira alta', /^(chourico|linguica)(?!.*(peru|vegeta|aves|frango|sangue))/, 0.2),
  presunto: novo('Presunto', 'kg', 'porco carne leite soja sulfitos', 'presunto', /^presunto(?!.*(osso|peru))/),
  fiambre: novo('Fiambre', 'kg', 'porco carne leite soja sulfitos', 'fiambre|fiambre perna', /^fiambre( da)? perna/),
  frangointeiro: novo('Frango inteiro', 'kg', 'aves carne', 'frango quinta|frango campo', /^frango (inteiro|fresco|limpo|do campo|da quinta)(?!.*recheado)/, 1.4),
  coelho: novo('Coelho', 'kg', 'carne', 'coelho', /^coelho/, 1.2),
  // Peixe e marisco
  salmaofumado: novo('Salmão fumado', 'kg', 'peixe', 'salmao fumado', /^salmao fumado/),
  bifeatum: novo('Bifes de atum', 'kg', 'peixe', 'bife atum|posta atum', /^(bifes?|postas?|lombos?) de atum(?!.*(oleo|azeite|natural))|^atum (lombo|bife|posta)(?!.*(oleo|azeite|natural))/, 0.15),
  dourada: novo('Dourada', 'kg', 'peixe', 'dourada|robalo', /^(dourada|robalo)(?!.*(file|temper))/, 0.35),
  polvo: novo('Polvo', 'kg', 'moluscos', 'polvo', /^polvo(?!.*(cozid|salada|lata|azeite))/, 1.5),
  ameijoa: novo('Amêijoas', 'kg', 'moluscos', 'ameijoa|ameijoa depurada', /^(miolo de )?ameijoas?/),
  salmao: novo('Lombos de salmão', 'kg', 'peixe', 'lombo salmao|salmao|posta salmao|filete salmao|tranche salmao', /^(lombos? (de )?salmao|salmao.*(lombo|posta))/, 0.13),
  bacalhau: novo('Bacalhau', 'kg', 'peixe', 'bacalhau|lombo bacalhau|posta bacalhau|bacalhau demolhado|posta bacalhau demolhado|lombo bacalhau demolhado|porcao bacalhau', /^((lombos?|postas?) de bacalhau|bacalhau (crescido|graudo|corrente))/, 0.2),
  pescada: novo('Pescada', 'kg', 'peixe', 'pescada|medalhao pescada|lombo pescada|filete pescada|posta pescada', /^((medalhoes|filetes|lombos|postas)( de)? pescada|pescada (lombos|posta|n))/, 0.12),
  camarao: novo('Miolo de camarão', 'kg', 'crustaceos sulfitos', 'camarao|miolo camarao', /^(miolo (de )?camarao|camarao (miolo|descascado))/, 0.01),
  lulas: novo('Lulas', 'kg', 'moluscos', 'lula|anel lula|argola lula', /^(lulas?|argolas de lula|aneis de lula)(?!.*(panad|recheada))/, 0.15),
  // Despensa: não entra no custo, mas conta para as intolerâncias.
  sal: basico('Sal', '', 'flor|sal|fino|grosso|'),
  agua: basico('Água', '', 'agua|gelo|cubo gelo|agua cozedura|agua quente'),
  azeite: basico('Azeite', '', 'azeite'),
  oleo: basico('Óleo', '', 'oleo|oleo girassol|oleo vegetal|oleo alimentar|oleo para fritar'),
  vinagre: basico('Vinagre', 'sulfitos', 'vinagre|vinagre vinho|vinagre vinho branco|vinagre vinho tinto|vinagre sidra|vinagre balsamico|vinagre maca'),
  pimenta: basico('Pimenta', '', 'pimenta|pimenta preta|pimenta branca|mistura pimenta|mix pimenta|pimenta grao|pimenta preta grao|pimenta rosa grao|mistura 5 pimenta'),
  ervas: basico('Ervas secas', '', 'louro|loureiro|oregao|tomilho|alecrim|erva provence|segurelha|estragao|salva|erva aromatica|aneto|funcho'),
  especiarias: basico('Especiarias', '', 'paprika|colorau|pimentao|cominho|canela|pau canela|noz moscada|acafrao|acafrao india|cravinho india|curcuma|cravinho|cardamomo|erva grao|anis estrelado'),
  alhoempo: basico('Alho em pó', 'alho', 'alho granulado'),
  picante: basico('Piripíri ou malagueta', 'picante', 'piripiri|piri piri|malagueta|malagueta vermelha|malagueta verde|pimenta caiena|tabasco|molho piripiri|pimentao picante'),
  // As misturas de caril levam muitas vezes mostarda e aipo: exclui-se por precaução.
  caril: basico('Caril em pó', 'mostarda aipo picante', 'caril'),
  acucar: basico('Açúcar', '', 'acucar|acucar mascavado|acucar amarelo|acucar branco'),
  fermento: basico('Fermento em pó', '', 'fermento|fermento quimico|bicarbonato|bicarbonato sodio'),
  mostarda: basico('Mostarda', 'mostarda', 'mostarda|mostarda dijon'),
  vinhobranco: basico('Vinho branco', 'alcool sulfitos', 'vinho branco|vinho|vinho tinto'),
  molhosoja: basico('Molho de soja', 'soja gluten', 'molho soja'),
  sesamo: basico('Sementes de sésamo', 'sesamo', 'semente sesamo|sesamo'),
  aipo: basico('Aipo', 'aipo', 'aipo'),
  caldo: basico('Caldo', 'aipo gluten leite soja ovos', 'caldo legume|caldo galinha|caldo carne|cubo caldo legume|cubo caldo galinha|caldo'),
};

for (const [ids, extras] of [['esparguete', 'milho soja ovos tremoco'], ['farinha pao paoralado massafolhada massafilo cuscuz', 'milho soja ovos tremoco leite sesamo frutosrija']])
  for (const id of ids.split(' ')) INGREDIENTES[id].extrasSemGluten = lista(extras);

/** O que o ingrediente tem de não levar para estas pessoas: «sem glúten». Só para os que se compram. */
export const cuidadosCom = (id: string, restricoes: string[]) => (INGREDIENTES[id].produto ? INGREDIENTES[id].tags.filter((t) => restricoes.includes(t)) : []);
/** «Pão sem glúten» */
export const nomePara = (id: string, restricoes: string[]) => {
  const sem = cuidadosCom(id, restricoes).map((t) => RESTRICOES[t].toLowerCase());
  return INGREDIENTES[id].nome + (sem.length ? ` sem ${sem.join(' e ')}` : '');
};

/** O que muda na receita para estas pessoas: «pão sem glúten». */
export const trocasDe = (r: { ingredientes: Record<string, number> }, restricoes: string[]) =>
  Object.keys(r.ingredientes).filter((id) => cuidadosCom(id, restricoes).length).map((id) => nomePara(id, restricoes).toLowerCase());

const POR_NOME = new Map(Object.entries(INGREDIENTES).flatMap(([id, i]) => i.nomes.filter(Boolean).map((n) => [n, id] as const)));

export function reconhecer(texto: string): string | null {
  const n = normalizar(texto);
  // Casos em que os descritores apagariam informação importante.
  if (/^(pao ralado)/.test(n)) return 'paoralado';
  if (/^(alho|cebola) (em po|granulad)/.test(n)) return n.startsWith('alho') ? 'alhoempo' : null;
  if (/^batata doce/.test(n)) return 'batatadoce';
  if (/^(erva doce|canela|gengibre em po)/.test(n)) return 'especiarias';
  if (/^milho doce/.test(n)) return 'milhodoce';
  if (/^tomate (triturado|pelado|em lata)/.test(n)) return 'tomate';
  if (/^tomate seco/.test(n)) return 'tomateseco';
  if (/^(feijao|grao).* sec[oa]s?( |$)/.test(n)) return null; // a dose seria outra, só há preço do cozido
  if (/gluten|lactose|vegan|vegetal|soja(?<!molho de soja)$|^carne de porco picada/.test(n) && !/^(leite de coco|oleo vegetal)/.test(n)) return null;
  if (/^((flor de )?sal|sal (fino|grosso|marinho))( |$)/.test(n)) return 'sal';
  if (/^sementes de coentros/.test(n)) return 'especiarias';
  return POR_NOME.get(chave(texto)) ?? null;
}

/** Arrumação dos ingredientes à venda, para os escolher numa lista. */
export const GRUPOS: Record<string, string[]> = Object.fromEntries(
  Object.entries({
    'Legumes e ervas': 'cebola alho alhofrances cenoura batata batatadoce curgete beringela brocolos couveflor couve couveroxa espinafres pimento tomatefresco pepino abobora cogumelos alface rucula agriao grelos nabo rabanete beterraba feijaoverde ervilhas milhodoce espargos chuchu gengibre salsa coentros hortela manjericao cebolinho',
    'Fruta': 'limao lima laranja banana maca pera morango framboesa mirtilo kiwi manga abacate ananas melancia meloa uva castanha',
    'Mercearia': 'arroz esparguete cuscuz quinoa grao feijao lentilhas tomate tomateseco atum leitecoco farinha aveia amidomilho pao paoralado massafolhada massafilo mel azeitonas maionese noz amendoa caju avela girassol sultanas tamaras',
    'Laticínios e ovos': 'ovos leite natas manteiga queijomozzarella queijoralado feta requeijao iogurte queijocreme',
    'Carne': 'frango pernafrango frangointeiro peru carnepicada bifevaca lomboporco costeletaporco coelho bacon chourico presunto fiambre',
    'Peixe e marisco': 'salmao salmaofumado bacalhau pescada dourada bifeatum camarao lulas polvo ameijoa',
  }).map(([g, ids]) => [g, ids.split(' ')]),
);
