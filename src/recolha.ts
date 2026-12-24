// Recolhe preços e receitas diretamente dos sites, no telemóvel de cada pessoa (nada é republicado).
// Só usa páginas permitidas pelo robots.txt de cada loja.
import { TABELA } from './nutricao.ts';
import { ALERGENIOS, INGREDIENTES, normalizar, reconhecer, type Restricao } from './ingredientes.ts';
import type { Oferta, Precos } from './logica.ts';
import type { Equipamento, Receita, Refeicao } from './receitas.ts';

const AF = 'https://www.auchan.pt/pt/produtos-frescos/';
const AA = 'https://www.auchan.pt/pt/alimentacao/';
const AC = 'https://www.auchan.pt/pt/congelados/';
const P = 'https://www.pingodoce.pt/home/produtos/';
const Z = '%E2%80%8B'; // espaço invisível que faz parte de alguns endereços do Pingo Doce
const juntar = (base: string, partes: string) => partes.split(' ').map((p) => base + p);

export const PAGINAS: Record<string, string[]> = {
  auchan: [
    ...juntar(AF + 'legumes/', 'batatas-alho-e-cebola/ abobora-cenoura-e-alho-frances/ alface-e-agriao/ cogumelos/ couves-brocolos-e-espinafres/ curgete-nabicas-nabo-e-grelos/ ervas-aromaticas/ mais-legumes/ saladas-embaladas-e-preparados-para-sopas/ tomate-pepino-e-pimentos/'),
    ...juntar(AF + 'fruta/', 'banana-e-frutos-tropicais/ laranjas-clementinas-e-limoes/ macas-peras-e-uvas/ morangos-e-frutos-silvestres/ melao-meloa-e-melancia/ frutos-secos-e-sementes/'),
    ...juntar(AF + 'talho/', 'frango-e-galinha/ peru/ porco/ vitela-e-novilho/ hamburgueres-e-carne-picada/ coelho/'),
    ...juntar(AF + 'peixaria/', 'peixe-fresco/ bacalhau/ marisco/ salmao-fumado-ovas-e-preparados/'),
    AF + 'gastronomia/massas-culinarias/',
    ...juntar(AF + 'charcutaria/', 'chourico-bacon-e-outros/ fiambre-de-porco/ presunto/'),
    ...juntar(AF + 'queijaria/', 'queijo-fresco-requeijao-e-mozzarella/ queijo-ralado-e-para-culinaria/ queijo-para-barrar/ queijos-internacionais/'),
    ...juntar(AA + 'mercearia/', 'arroz-e-massa/arroz/ arroz-e-massa/esparguete-aletria-e-meadas/ arroz-e-massa/massas-especialidades/ conservas/atum/ conservas/azeitona-pickles-e-tremoco/ conservas/cogumelo-milho-ervilha-feijao-e-outros/ conservas/vegetais-secos/ polpas-caldos-e-temperos/polpa-tomate/ farinha/farinha-trigo/ farinha/farinha-especialidades/ cereais-e-barras/flocos-cereais/ cremes-compotas-e-mel/mel-marmelada-e-goiabada/ tostas-e-pao-embalado/pao-embalado/ tostas-e-pao-embalado/tostas-mini-tostas-e-gressinos/ maionese-ketchup-mostarda-e-especialidades/'),
    ...juntar('https://www.auchan.pt/pt/biologicos-e-alternativas/sem-gluten/', 'mercearia-sem-gluten/massas-e-farinhas-sem-gluten/ mercearia-sem-gluten/cereais-sem-gluten/ mercearia-sem-gluten/pao-sem-gluten/ gastronomia-sem-gluten/massas-frescas-culinaria-sem-gluten/'),
    AF + 'queijaria/queijo-sem-lactose/',
    ...juntar(AA + 'produtos-lacteos/', 'sem-lactose/leite-sem-lactose/ sem-lactose/iogurte-sem-lactose/ sem-lactose/manteiga-e-cremes-sem-lactose/ leites/leite-uht/ natas-bechamel-e-chantilly/natas/ manteiga-cremes-e-margarina/manteiga/ iogurtes/magros-e-naturais/ iogurtes/cremosos-gregos/ ovos/'),
    AA + 'sabores-do-mundo/cozinha-asiatica/molhos-e-temperos/',
    ...juntar(AC, 'legumes-e-fruta/legumes/ peixe/lombos-de-peixe/ peixe/medalhoes-e-tranches-de-peixe/ marisco-e-moluscos/camarao-e-miolo-de-camarao/ marisco-e-moluscos/polvo-lulas-e-choco/'),
  ],
  pingodoce: [
    ...juntar(P + 'alternativas-alimentares/', 'sem-gluten sem-lactose'),
    P + `iogurtes-e-sobremesas/iogurtes/iogurtes-sem-lactose${Z}`,
    ...juntar(P + 'frutas-e-vegetais/vegetais/', 'batatas-cebolas-e-alhos cenouras-couves-e-brocolos cogumelos outros-vegetais saladas-e-legumes-preparados tomates-pepinos-e-pimentos'),
    ...juntar(P + 'frutas-e-vegetais/', 'ervas-aromaticas-frescas frutas/fruta-da-epoca frutas/uvas-kiwi-e-frutos-tropicais frutas/morangos-e-frutos-vermelhos'),
    ...juntar(P + 'mercearia/', 'arroz-massa-e-leguminosas/arroz arroz-massa-e-leguminosas/massa arroz-massa-e-leguminosas/leguminosas arroz-massa-e-leguminosas/alternativas conservas/atum conservas/feijao-grao-e-outros conservas/cogumelos-e-outros-vegetais conservas/azeitonas-pickles-e-tremocos temperos-e-molhos/polpas-e-concentrados temperos-e-molhos/maionese-mostarda-e-ketchup farinha-fermento-e-acucar/farinha-fermento-e-pao-ralado compotas-mel-e-cremes-de-barrar/mel sobremesas/leite-condensado-e-de-coco batatas-fritas-snacks-e-frutos-secos/frutos-secos-e-desidratados'),
    ...juntar(P, `talho/aves/frango talho/aves/peru talho/porco talho/vitela-vitelao-e-bovino/novilho-e-bovino talho/vitela-vitelao-e-bovino/vitela-e-vitelao${Z} talho/especialidades-picados-e-salsichas ovos`),
    ...juntar(P + 'peixaria/', `peixe/pescada peixe/atum-e-salmao${Z} peixe/peixe-selvagem bacalhau marisco/marisco-congelado marisco/marisco-vivo-e-cozido`),
    ...juntar(P + 'leite-e-bebidas-vegetais/leite/', `leite-meio-gordo-e-gordo${Z}`),
    ...juntar(P + 'manteiga-margarina-e-natas/', 'natas-bechamel-e-chantilly manteiga-e-margarina'),
    ...juntar(P + 'iogurtes-e-sobremesas/iogurtes/', `iogurtes-naturais${Z} iogurtes-gregos${Z}`),
    ...juntar(P + 'charcutaria-e-queijos/', `queijos/queijo-ralado${Z} queijos/queijo-estrangeiro queijos/queijo-fresco-e-requeijao${Z} charcutaria/presunto-e-bacon${Z} charcutaria/fiambre-mortadela-e-chouricao${Z} charcutaria/chourico-alheira-e-farinheira${Z}`),
    ...juntar(P + 'bolachas-cereais-e-guloseimas/cereais-barras-e-bolsas-de-fruta/', 'cereais-linha-e-fibra'),
    ...juntar(P + 'padaria-e-pastelaria/', 'pao-embalado/pao-de-forma-e-embalado'),
    ...juntar(P + 'congelados/', 'frutas-e-vegetais/vegetais-congelados'),
  ],
};
const ALDI = 'https://www.aldi.pt/sitemaps/.aldi-nord-sitemap-products.xml';
const RECEITAS_PD = ['https://www.pingodoce.pt/recipe-sitemap.xml', 'https://www.pingodoce.pt/recipe-sitemap2.xml'];

/** `avulso`: o tamanho está em unidades e não em kg ou L. */
type Produto = Oferta & { nome: string; avulso?: boolean };
const num = (s: string) => Number(s.replace(',', '.'));
const redondo = (n: number) => Math.round(n * 1000) / 1000;
const texto = (h: string) =>
  h.replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>/g, '').replace(/<[^>]+>/g, ' ')
    .replace(/&euro;/g, '€').replace(/&(?:amp;)?([a-z])(?:acute|grave|circ|tilde|cedil|uml);/gi, '$1').replace(/&#(\d+);/g, (_, n) => String.fromCharCode(Number(n))).replace(/&quot;/g, '"').replace(/&amp;/g, '&').replace(/&nbsp;/g, ' ').replace(/\s+/g, ' ').trim();

export function lerAuchan(html: string): Produto[] {
  return html.split('<div class="product" data-pid="').slice(1).flatMap((t): Produto[] => {
    const dados = t.match(/data-gtm="([^"]*)"/)?.[1].replace(/&quot;/g, '"');
    const nome = dados?.match(/"name":"(.*?)","id"/)?.[1];
    const preco = Number(dados?.match(/"price":"([\d.]+)"/)?.[1]);
    const caminho = t.match(/href="(\/pt\/[^"]+\.html)"/)?.[1];
    if (!nome || !preco || !caminho) return [];
    const url = 'https://www.auchan.pt' + caminho;
    const u = t.match(/price-per-unit">\s*([\d.,]+)\s*(?:&euro;|€)\/(Kg|Lt|Un|Dz)/i);
    if (/-kg(-[a-z-]+)?\/\d+\.html$/.test(url) && !/^(kg|lt)$/i.test(u?.[2] ?? '')) return [{ nome: texto(nome), preco, tamanho: null, url }];
    if (!u || !num(u[1])) return [];
    return [{ nome: texto(nome), preco, tamanho: redondo((preco / num(u[1])) * (/dz/i.test(u[2]) ? 12 : 1)), url, avulso: /un|dz/i.test(u[2]) }];
  });
}

export function lerPingoDoce(html: string): Produto[] {
  return html.split('<div class="product-tile-pd"').slice(1).flatMap((t): Produto[] => {
    const nome = t.match(/&quot;item_name&quot;:&quot;(.*?)&quot;,/)?.[1];
    const preco = Number(t.match(/&quot;value&quot;:([\d.]+)/)?.[1]);
    const caminho = t.match(/href="(\/home\/produtos\/[^"]+\.html)"/)?.[1];
    const medida = t.match(/class="product-unit">\s*([\d.,]+) (Kg|L|Un)\s*(\|)?/i);
    if (!nome || !preco || !caminho || !medida || !num(medida[1])) return [];
    return [{ nome: texto(nome), preco, tamanho: medida[3] ? num(medida[1]) : null, url: 'https://www.pingodoce.pt' + caminho, avulso: /un/i.test(medida[2]) }];
  });
}

export function lerAldi(html: string, url: string): Produto[] {
  const info = texto(html).match(/Página inicial Produto (.{0,200}?) ALDI Newsletter/)?.[1];
  const preco = Number(html.match(/"price":\s*([\d.]+)/)?.[1]);
  if (!info || !preco || /Promoção de \d/.test(info)) return []; // promoção que ainda não começou
  if (/ Kg - 1000 g/.test(info)) return [{ nome: '', preco, tamanho: null, url }];
  const pack = info.match(/- (\d+) (g|l|Stck)\b/);
  const ovo = info.match(/Stck\. = ([\d.]+)/);
  const tamanho = pack ? num(pack[1]) / (pack[2] === 'g' ? 1000 : 1) : ovo ? Math.round(preco / num(ovo[1])) : 0;
  return tamanho ? [{ nome: '', preco, tamanho, url, avulso: pack ? pack[2] === 'Stck' : true }] : [];
}

const DECLARAVEL = `(${[...Object.keys(ALERGENIOS), 'lactose'].join('|').replace('ovos', 'ovos?')})`;
const DECLARA = new RegExp(`(?:\\b(?:sem|s)|0%) ?${DECLARAVEL}\\b(?: e (?:sem )?${DECLARAVEL}\\b)?`, 'g');
/** Lê «sem glúten e lactose» no nome do produto. Só conta o que lá está escrito. */
export const declaraSem = (nome: string) => ({
  sem: [...new Set([...nome.matchAll(DECLARA)].flatMap(([, a, b]) => [a, b]).filter(Boolean).map((x) => (x === 'ovo' ? 'ovos' : x)))].sort(),
  resto: nome.replace(DECLARA, ' ').replace(/\s+/g, ' ').trim(),
});
// As versões especiais têm nomes menos regulares do que as normais: «Pão Schar forma clássico sem glúten».
const ESPECIAIS: Record<string, RegExp> = {
  esparguete: /^(massa |esparguete)(?!.*(fresc|lasanha|lentilha|konjac)).*(?:esparguete|spaguetti|penne|fusilli|macarrao|cotovelos|espirais|milaneza)/, aveia: /^flocos (?!.*(nestum|mel|cacau)).*aveia/,
  pao: /^pao (?!.*(brioche|queijo|hamburg)).*(forma|rustico)/, farinha: /^farinha (nacional|schar)/, natas: /^natas? (?!.*(soja|vegeta|spray|coco))/, manteiga: /^manteiga( |$)(?!.*(amendoim|vegeta))/,
  leite: /^leite( |$)(?!.*(chocol|achoc|cacau|cafe|morango|protei|pack|\dx)).*meio gordo/, iogurte: /^iogurte (?!.*(liquid|acucar|soja)).*natural/, queijocreme: /^queijo (?!.*(ervas|alho|salmao)).*(para barrar|philadelphia)/,
};
const corresponde = (id: string, { sem, resto }: { sem: string[]; resto: string }) => INGREDIENTES[id].produto?.test(resto) || (sem.length > 0 && ESPECIAIS[id]?.test(resto)) || false;

/** Associa produtos a ingredientes. Guarda os mais baratos ao quilo e as embalagens mais baratas. */
export function associar(produtos: Produto[]): Record<string, Oferta[]> {
  const itens: Record<string, Oferta[]> = {};
  const vistos = [...new Map(produtos.map((p) => [p.url, p])).values()].map((p) => ({ ...p, n: normalizar(p.nome), ...declaraSem(normalizar(p.nome)) }));
  for (const [id, ing] of Object.entries(INGREDIENTES)) {
    if (!ing.produto) continue;
    const ofertas = vistos
      .filter((p) => corresponde(id, p) && Boolean(p.avulso) === (ing.unidade === 'un') && !/biologic|\bbio\b/.test(p.n))
      .map(({ preco, tamanho, url, sem }): Oferta => ({ preco, tamanho, url, ...(sem.length && { sem }) }));
    const melhores = (o: Oferta[]) => [
      ...[...o].sort((a, b) => a.preco / (a.tamanho ?? 1) - b.preco / (b.tamanho ?? 1)).slice(0, 2),
      ...o.filter((x) => x.tamanho !== null).sort((a, b) => a.preco - b.preco).slice(0, 2),
    ];
    // As versões especiais quase nunca são as mais baratas: guardam-se à parte.
    const tipos = new Set(ofertas.map((o) => o.sem?.join() ?? ''));
    const escolhidas = [...new Set([...tipos].flatMap((t) => melhores(ofertas.filter((o) => (o.sem?.join() ?? '') === t))))];
    if (escolhidas.length) itens[id] = escolhidas;
  }
  return itens;
}

const UNIDADES = 'kg|g|mg|dl|cl|ml|l|c\\. de sopa|c\\. de chá|c\\. de café|c\\. de sobremesa|q\\.b\\.|dentes?|folhas?|unid\\.?|emb\\.|latas?|frascos?|ramos?|pés?|pitadas?|fatias?|cháv\\.|hastes?|talos?|tiras?|rodelas?|cubos?|copos?|cabeças?';
const LINHA = new RegExp(`^\\s*(\\d+(?:[.,]\\d+)?)?\\s*(?:e\\s*)?(½|¼|¾|⅓|⅔|\\d[/⁄]\\d)?\\s*(${UNIDADES})?(?=\\s)\\s*(.*)$`, 'i');
const FRACOES: Record<string, number> = { '½': 0.5, '¼': 0.25, '¾': 0.75, '⅓': 1 / 3, '⅔': 2 / 3 };
const MEDIDAS: Record<string, number> = {
  kg: 1, g: 0.001, mg: 0.000001, dl: 0.1, cl: 0.01, ml: 0.001, l: 1, 'c. de sopa': 0.015, 'c. de chá': 0.005, 'c. de café': 0.003, 'c. de sobremesa': 0.01,
  'q.b.': 0.005, folha: 0.002, ramo: 0.01, pé: 0.005, pitada: 0.001, 'cháv.': 0.2, haste: 0.003, talo: 0.03, tira: 0.02, rodela: 0.02, cubo: 0.01, copo: 0.2, cabeça: 0.05,
};

const EMBALAGEM: Record<string, number> = { grao: 0.26, feijao: 0.26, lentilhas: 0.26, requeijao: 0.17, natas: 0.2, tomate: 0.39, leitecoco: 0.4, atum: 0.08, queijoralado: 0.2, iogurte: 0.125, massafolhada: 0.23, massafilo: 0.25, espinafres: 0.2, rucula: 0.1, agriao: 0.15, milhodoce: 0.285, feta: 0.2, queijomozzarella: 0.125, framboesa: 0.125 };

/** Lê «2 unid. (300 g) cenoura picada». Devolve null se não souber o que é ou quanto é. */
export function lerIngrediente(linha: string): { id: string; quantidade: number } | null {
  const m = (' ' + linha).replace(/\s+/g, ' ').match(LINHA);
  if (!m) return null;
  const id = reconhecer(m[4]);
  if (!id) return null;
  const ing = INGREDIENTES[id];
  // Dos básicos de despensa só interessa a quantidade dos que contam para a nutrição.
  if (!ing.produto && !TABELA[id]) return { id, quantidade: 0 };
  const fracao = m[2] ? (FRACOES[m[2]] ?? Number(m[2][0]) / Number(m[2][2])) : 0;
  const n = (m[1] ? num(m[1]) : 0) + fracao;
  const unidade = (m[3] ?? 'unid').toLowerCase();
  const singular = unidade.replace(/s$/, '');
  const parentese = m[4].match(/\(±?\s*(\d+(?:[.,]\d+)?)\s*(kg|g|ml|dl)\b/i);
  const contada = /^(unid\.?|dente|fatia|emb\.|lata|frasco)$/.test(singular);
  let q: number;
  if (contada && parentese) q = num(parentese[1]) * MEDIDAS[parentese[2].toLowerCase()];
  else if (id === 'ovos' && contada) return n ? { id, quantidade: n } : null;
  else if (/^(emb\.|lata|frasco)$/.test(singular)) q = n * (EMBALAGEM[id] ?? 0);
  else if (singular === 'dente') q = (n || 1) * 0.005;
  else if (contada) q = n * (ing.peso ?? 0);
  else q = (unidade === 'q.b.' ? 1 : n) * (MEDIDAS[unidade] ?? MEDIDAS[singular] ?? 0);
  if (id === 'lentilhas' && /cozid/i.test(m[4])) q *= 0.4; // o preço é o das secas
  if (id === 'feijao' && /\bseco\b/i.test(m[4])) q *= 2.2; // o preço é o do cozido
  if (ing.unidade === 'un') q /= 0.055;
  return q > 0 || !ing.produto ? { id, quantidade: q || 0 } : null;
}

// Os passos às vezes usam ingredientes que a lista não refere («unte com manteiga»).
const PISTAS: [RegExp, Restricao[]][] = [
  [/manteiga|queijo|\bnatas?\b|\bleite\b(?! de coco)|iogurte|bechamel/, ['leite']], [/\bovos?\b|\bgemas?\b|\bclaras?\b|maionese/, ['ovos']],
  [/farinha|\bpao\b|\bmassa\b|esparguete|tostas?\b|cuscuz/, ['gluten']], [/bacon|presunto|chourico|fiambre|\bporco\b|toucinho|banha/, ['porco', 'carne']],
  [/amendoas?|\bnoz(es)?\b(?! moscada)|avela|pistac|caju/, ['frutosrija']], [/amendoim/, ['amendoim']], [/\bsoja\b/, ['soja']], [/sesamo/, ['sesamo']],
  [/mostarda/, ['mostarda']], [/\baipo\b/, ['aipo']], [/\bvinho\b|cerveja|\brum\b|brandy|aguardente/, ['alcool', 'sulfitos']], [/camarao|camaroes|gambas/, ['crustaceos']],
  [/bacalhau|\batum\b|salmao|pescada|\bpeixe\b/, ['peixe']], [/\blulas?\b|polvo|ameijoas?|mexilh/, ['moluscos']], [/piripiri|malagueta|picante/, ['picante']],
  [/\bfrango\b|\bperu\b|galinha/, ['aves', 'carne']], [/\bvaca\b|novilho|vitela/, ['vaca', 'carne']],
];

function equipamentoDe(passos: string): Equipamento[][] {
  const base: Equipamento[] = [];
  if (/\bforno\b/.test(passos)) base.push('forno');
  if (/frigideira|tacho|panela|\bwok\b|cacarola|refog|\blume\b|ferv|salte|\bcoz/.test(passos) && !(base.length && !/frigideira|tacho|panela|\bwok\b|cacarola|refog|\blume\b|ferv|salte/.test(passos))) base.push('fogao');
  if (/micro ?ondas/.test(passos)) base.push('microondas');
  if (/grelhador/.test(passos)) base.push('grelhador');
  if (/air ?fryer|fritadeira de ar/.test(passos)) base.push('airfryer');
  if (/panela de pressao/.test(passos)) base.push('pressao');
  if (!/tritur|liquidificador|varinha|robot|processador|picadora/.test(passos)) return [base];
  return (['varinha', 'liquidificadora', 'robo'] as const).map((t) => [...base, t]);
}

const SUBSTANCIA = /^(frango|perna|peru|carnepicada|bife|lombo|costeleta|chourico|bacalhau|salmao|pescada|atum|camarao|lulas|polvo|ameijoa|dourada|coelho|ovos|grao|feijao$|lentilhas|arroz|esparguete|cuscuz|quinoa|batata|queijo|feta|requeijao)/;

/** Converte os dados estruturados da página. Rejeita a receita se houver um único ingrediente desconhecido. */
export function lerReceita(html: string, url: string): Receita | null {
  const bloco = [...html.matchAll(/<script[^>]*ld\+json[^>]*>([\s\S]*?)<\/script>/g)].map((m) => m[1]).find((t) => /"@type":\s*"Recipe"/.test(t));
  if (!bloco) return null;
  let r;
  try {
    r = JSON.parse(bloco);
  } catch {
    return null;
  }
  const pessoas = Number(r.recipeYield);
  if (!Array.isArray(r.recipeIngredient) || !(pessoas >= 1 && pessoas <= 12) || typeof r.name !== 'string') return null;
  const nome = texto(r.name);
  if (/doces|bebida|molhos/i.test(r.recipeCategory) || /\b(bolo|gelado|mousse|pudim|molho|pesto|compota|sumo|cocktail|biscoitos?|bolachas?|tarte de (maca|limao)|merengue|caldo de|massa (de|para|fresca)|pao|vinagrete|conserva|pickles?)\b/.test(normalizar(nome))) return null;

  const ingredientes: Record<string, number> = {};
  for (const linha of r.recipeIngredient as string[]) {
    if (/^\s*para (o|a|os|as) [^\d]+$/i.test(linha)) continue; // título de secção
    const lido = lerIngrediente(texto(linha));
    if (!lido) return null;
    ingredientes[lido.id] = redondo((ingredientes[lido.id] ?? 0) + lido.quantidade / pessoas);
  }
  const ids = Object.keys(ingredientes);
  const passos = normalizar((r.recipeInstructions ?? []).map((p: { text?: string }) => p.text ?? '').join(' '));
  const lanche = /sandes|frutas/i.test(r.recipeCategory);
  const prato = /sopas|saladas|vegetais/i.test(r.recipeCategory);
  if (!passos || (!lanche && !prato && !ids.some((id) => SUBSTANCIA.test(id)))) return null;
  // Doses irrealistas costumam ser entradas para muita gente ou erros da página.
  const peso = ids.filter((id) => INGREDIENTES[id].produto).reduce((s, id) => s + (INGREDIENTES[id].unidade === 'un' ? ingredientes[id] * 0.055 : ingredientes[id]), 0);
  if (peso < (lanche ? 0.05 : 0.15) || peso > 1.2) return null;

  const tudo = normalizar(nome) + ' ' + passos;
  const min = (d?: string) => Number(d?.match(/(\d+)H/)?.[1] ?? 0) * 60 + Number(d?.match(/(\d+)M/)?.[1] ?? 0);
  const refeicoes: Refeicao[] = lanche ? ['pequenoalmoco', 'lanche'] : ['almoco', 'jantar'];
  return {
    id: url.split('/').filter(Boolean).at(-1)!, nome, url, refeicoes, ingredientes,
    minutos: Math.max(min(r.totalTime), min(r.prepTime) + min(r.cookTime)),
    foto: [r.image].flat().find((f) => typeof f === 'string' && /^https:\/\/www\.pingodoce\.pt\//.test(f)),
    kcal: Number.parseFloat(r.nutrition?.calories) || undefined,
    tags: [...new Set(PISTAS.filter(([re]) => re.test(tudo)).flatMap(([, t]) => t))],
    modos: equipamentoDe(passos).map((precisa) => ({ precisa, passos: [] })),
  };
}

async function obter(url: string): Promise<string> {
  const controlo = new AbortController();
  const relogio = setTimeout(() => controlo.abort(), 20000);
  try {
    const r = await fetch(url, { signal: controlo.signal });
    return r.ok ? await r.text() : '';
  } catch {
    return ''; // uma página em falha não estraga o resto da recolha
  } finally {
    clearTimeout(relogio);
  }
}

/** Percorre endereços com poucos pedidos ao mesmo tempo, para não sobrecarregar os sites. */
async function percorrer<T>(urls: string[], ler: (html: string, url: string) => T[], avanco?: () => void): Promise<T[]> {
  const fila = [...urls];
  const saida: T[] = [];
  await Promise.all(
    [0, 1, 2].map(async () => {
      for (let url = fila.shift(); url; url = fila.shift()) {
        const html = await obter(url);
        if (html) saida.push(...ler(html, url));
        avanco?.();
        await new Promise((ok) => setTimeout(ok, 100));
      }
    }),
  );
  return saida;
}

const enderecos = (xml: string) => [...xml.matchAll(/<loc>([^<]+)/g)].map((m) => m[1]);

/** Se um site mudar e quase nada for lido, mantém os preços anteriores dessa cadeia. */
export const juntarPrecos = (antes: Precos, novos: Precos): Precos =>
  Object.fromEntries(Object.entries(antes).map(([c, itens]) => [c, Object.keys(novos[c] ?? {}).length >= Object.keys(itens).length / 2 ? novos[c] : itens]));

export async function recolherPrecos(avanco?: () => void, quais = ['auchan', 'pingodoce', 'aldi']): Promise<Precos> {
  const aldi = async () => {
    const produtos = enderecos(await obter(ALDI)).map((url) => ({ url, nome: url.split('/').at(-1)!.replace(/-\d+\.html$/, '').replace(/-/g, ' ') }));
    const nomes = new Map(produtos.filter((p) => Object.keys(INGREDIENTES).some((id) => corresponde(id, declaraSem(p.nome)))).map((p) => [p.url, p.nome]));
    return (await percorrer([...nomes.keys()], lerAldi, avanco)).map((p) => ({ ...p, nome: nomes.get(p.url)! }));
  };
  const ler: Record<string, () => Promise<Produto[]>> = { auchan: () => percorrer(PAGINAS.auchan, lerAuchan, avanco), pingodoce: () => percorrer(PAGINAS.pingodoce, lerPingoDoce, avanco), aldi };
  return Object.fromEntries(await Promise.all(quais.map(async (c) => [c, associar(await ler[c]())])));
}

/** Lê mais `quantas` receitas que ainda não foram vistas. */
export async function recolherReceitas(vistas: string[], quantas: number, avanco?: () => void): Promise<{ receitas: Receita[]; vistas: string[] }> {
  const todas = (await Promise.all(RECEITAS_PD.map(obter))).flatMap(enderecos).filter((u) => /\/receitas\/[^/]+\/$/.test(u));
  const ja = new Set(vistas);
  const passo = 37; // salta pela lista para haver variedade logo na primeira recolha
  const novas = todas.map((_, i) => todas[(i * passo) % todas.length]).filter((u, i, a) => a.indexOf(u) === i && !ja.has(u.split('/').at(-2)!)).slice(0, quantas);
  const lidas: string[] = [];
  const receitas = await percorrer(novas, (html, url) => {
    lidas.push(url.split('/').at(-2)!);
    const r = lerReceita(html, url);
    return r ? [r] : [];
  }, avanco);
  return { receitas, vistas: [...vistas, ...lidas] };
}
