import { diaDaSemana, intervalo, segundaDe } from './datas.ts';
import type { Ingrediente } from './ingredientes.ts';
import type { Equipamento, Receita, Refeicao } from './receitas.ts';

export type Oferta = { preco: number; tamanho: number | null; url: string; /** O que a embalagem diz não ter, como «gluten». */ sem?: string[] };
export type Precos = Record<string, Record<string, Oferta[]>>;
export type Compra = { id: string; quantidade: number; custo: number; embalagens: number | null; oferta: Oferta };
export type Cesto = { cadeia: string; total: number; compras: Compra[]; faltam: string[] };
export type Pedido = {
  adultos: number;
  criancas: number;
  restricoes: string[];
  /** Objetivos alimentares, como «proteina» ou «peso». */
  objetivos: string[];
  equipamento: string[];
  /** Ingredientes que há em casa, e quantos podem faltar para uma receita aparecer nas ideias. */
  despensa: string[];
  casa: Casa;
  dias: string[];
  refeicoes: string[];
  /** Texto escrito pela pessoa, em euros por mês. */
  orcamento: string;
};
/** Quem come uma refeição, e com que cuidados. */
export type Mesa = Pick<Pedido, 'adultos' | 'criancas' | 'restricoes' | 'objetivos'>;
/** Um lugar no calendário. `dia` é uma data «2026-12-24». */
export type Vaga = { dia: string; refeicao: Refeicao };
/** `sobraDe`: chave da refeição em que se cozinhou a dobrar. `mesa` falta quando a refeição segue as definições. */
export type Planeada = Vaga & { receita: string; sobraDe?: string; mesa?: Mesa };
export const CASA = { todas: 'Todas', quase: 'Faltam até 2 ingredientes', so: 'Só com o que tenho' } as const;
export type Casa = keyof typeof CASA;
type Ingredientes = Record<string, Ingrediente>;

const SEMANAS_POR_MES = 52 / 12;

// shortcut: uma criança conta como meia dose, passar a idades se as quantidades falharem
export const doses = (p: Pick<Pedido, 'adultos' | 'criancas'>) => p.adultos + p.criancas * 0.5;

const mesmos = (a: string[], b: string[]) => a.length === b.length && a.every((x) => b.includes(x));
/** undefined quando é igual às definições: assim a refeição acompanha o que lá se mudar depois, como uma alergia nova. */
export const mesaPropria = (m: Mesa, p: Mesa): Mesa | undefined =>
  m.adultos === p.adultos && m.criancas === p.criancas && mesmos(m.restricoes, p.restricoes) && mesmos(m.objetivos, p.objetivos) ? undefined : m;
/** Lê a mesa que passa de página em página; o que não fizer sentido é ignorado. */
export function lerMesa(texto?: string): Mesa | undefined {
  try {
    const { adultos, criancas, restricoes, objetivos } = JSON.parse(texto || 'null') ?? {};
    const pessoas = (n: unknown) => Number.isInteger(n) && Number(n) >= 0 && Number(n) <= 20;
    const nomes = (l: unknown) => Array.isArray(l) && l.every((x) => typeof x === 'string');
    return pessoas(adultos) && pessoas(criancas) && adultos + criancas > 0 && nomes(restricoes) && nomes(objetivos) ? { adultos, criancas, restricoes, objetivos } : undefined;
  } catch {
    return undefined;
  }
}

/** null: sem orçamento. NaN: texto inválido. */
export const lerOrcamento = (texto: string): number | null => {
  const t = texto.trim().replace(',', '.');
  if (!t) return null;
  const n = Number(t);
  return n > 0 && Number.isFinite(n) ? n : NaN;
};
/** Parte do orçamento mensal que cabe a este número de refeições, pelo ritmo semanal que a pessoa indicou. */
export const orcamentoPara = (p: Pedido, refeicoes: number) => {
  const mensal = lerOrcamento(p.orcamento);
  return mensal ? ((mensal / SEMANAS_POR_MES) * refeicoes) / Math.max(1, p.dias.length * p.refeicoes.length) : null;
};

export const vagasDoPeriodo = (de: string, ate: string, dias: string[], refeicoes: string[]): Vaga[] =>
  intervalo(de, ate).filter((d) => dias.includes(diaDaSemana(d))).flatMap((dia) => refeicoes.map((m) => ({ dia, refeicao: m as Refeicao })));

/** Os produtos deste ingrediente que estas pessoas podem comer. */
export function ofertasPara(id: string, ofertas: Oferta[] = [], restricoes: string[], ingredientes: Ingredientes): Oferta[] {
  const { tags, extrasSemGluten = [] } = ingredientes[id];
  return ofertas.filter(({ sem = [] }) => {
    // Sem leite também é sem lactose; sem lactose continua a ter leite.
    const tem = [...tags, ...(sem.includes('gluten') ? extrasSemGluten : [])].filter((t) => !sem.includes(t) && !(t === 'lactose' && sem.includes('leite')));
    return !tem.some((t) => restricoes.includes(t));
  });
}

/** Os cuidados de cada ingrediente, juntando os de todas as refeições que o usam. */
export function cuidadosDe(refeicoes: { r?: Receita; mesa?: Mesa }[], pedido: Pick<Pedido, 'restricoes'>): Record<string, string[]> {
  const cuidados: Record<string, string[]> = {};
  for (const { r, mesa } of refeicoes) for (const id of Object.keys(r?.ingredientes ?? {})) cuidados[id] = [...new Set([...(cuidados[id] ?? []), ...(mesa ?? pedido).restricoes])];
  return cuidados;
}

/** Só os preços dos produtos que servem a quem vai comer estas refeições. */
export function precosPara(refeicoes: { r?: Receita; mesa?: Mesa }[], pedido: Pick<Pedido, 'restricoes'>, ingredientes: Ingredientes, precos: Precos): Precos {
  const cuidados = Object.entries(cuidadosDe(refeicoes, pedido));
  return Object.fromEntries(Object.entries(precos).map(([c, itens]) => [c, Object.fromEntries(cuidados.map(([id, x]) => [id, ofertasPara(id, itens[id], x, ingredientes)] as const).filter(([, o]) => o.length))]));
}

export function comprar(id: string, quantidade: number, ofertas: Oferta[] = []): Compra | null {
  const opcoes = ofertas.map((oferta) => {
    // 3% de folga: não comprar outra embalagem por uns gramas
    const embalagens = oferta.tamanho === null ? null : Math.max(1, Math.ceil(quantidade / oferta.tamanho - 0.03));
    return { id, quantidade, oferta, embalagens, custo: Math.round(oferta.preco * (embalagens ?? quantidade) * 100) / 100 };
  });
  return opcoes.sort((a, b) => a.custo - b.custo)[0] ?? null;
}

/** Junta os ingredientes de várias refeições, para a mesma embalagem servir a mais do que uma. */
export function somar(receitas: Receita[], nDoses: number, ingredientes: Ingredientes): Record<string, number> {
  const total: Record<string, number> = {};
  for (const r of receitas)
    for (const [id, porDose] of Object.entries(r.ingredientes)) if (ingredientes[id].produto) total[id] = (total[id] ?? 0) + porDose * nDoses;
  return total;
}

/** Como `somar`, com as pessoas de cada refeição. */
export function somarRefeicoes(refeicoes: { r?: Receita; mesa?: Mesa }[], pedido: Pedido, ingredientes: Ingredientes): Record<string, number> {
  const total: Record<string, number> = {};
  for (const { r, mesa } of refeicoes) if (r) for (const [id, q] of Object.entries(somar([r], doses(mesa ?? pedido), ingredientes))) total[id] = (total[id] ?? 0) + q;
  return total;
}

/** O que falta em casa para fazer a receita. Sal, azeite e outros básicos contam como existentes. */
export const emFalta = (r: Receita, despensa: string[], ingredientes: Ingredientes): string[] => [
  ...Object.keys(r.ingredientes).filter((id) => ingredientes[id].produto && !despensa.includes(id)).map((id) => ingredientes[id].nome.toLowerCase()),
  ...(r.outros ?? []),
];
export const cumpreCasa = (r: Receita, p: Pick<Pedido, 'despensa' | 'casa'>, ingredientes: Ingredientes) =>
  p.casa === 'todas' || emFalta(r, p.despensa, ingredientes).length <= (p.casa === 'so' ? 0 : 2);

// shortcut: a despensa não tem quantidades, juntar se as pessoas ficarem sem ingredientes a meio
export const semDespensa = (quantidades: Record<string, number>, despensa: string[]) => Object.fromEntries(Object.entries(quantidades).filter(([id]) => !despensa.includes(id)));

export const chaveVaga = (v: Vaga) => `${v.dia}|${v.refeicao}`;
/** Põe refeições na agenda, no lugar das que lá estavam, e retira as sobras de refeições que já não existem. */
export function juntarNaAgenda(agenda: Planeada[], novas: Planeada[]): Planeada[] {
  const chaves = new Set(novas.map(chaveVaga));
  const tudo = [...agenda.filter((v) => !chaves.has(chaveVaga(v))), ...novas];
  return tudo.filter((v) => !v.sobraDe || tudo.some((o) => !o.sobraDe && chaveVaga(o) === v.sobraDe && o.receita === v.receita));
}

/** Cestos completos primeiro, do mais barato para o mais caro. */
export function compararCadeias(quantidades: Record<string, number>, precos: Precos): Cesto[] {
  return Object.entries(precos)
    .map(([cadeia, itens]) => {
      const compras: Compra[] = [];
      const faltam: string[] = [];
      for (const [id, q] of Object.entries(quantidades)) {
        const compra = comprar(id, q, itens[id]);
        if (compra) compras.push(compra);
        else faltam.push(id);
      }
      return { cadeia, compras, faltam, total: compras.reduce((s, c) => s + c.custo, 0) };
    })
    .sort((a, b) => a.faltam.length - b.faltam.length || a.total - b.total);
}

const tagsDaReceita = (r: Receita): string[] => [...(r.tags ?? []), ...(r.tags?.includes('leite') ? ['lactose'] : [])];
export const restricoesDe = (r: Receita, ingredientes: Ingredientes): string[] => [
  ...new Set([...Object.keys(r.ingredientes).flatMap((id) => ingredientes[id].tags), ...tagsDaReceita(r)]),
];

/** Há uma loja com tudo o que é preciso em versões que estas pessoas podem comer. */
export function podeComer(r: Receita, restricoes: string[], ingredientes: Ingredientes, precos: Precos): boolean {
  const proibido = (id: string) => ingredientes[id].tags.some((t) => restricoes.includes(t));
  const ids = Object.keys(r.ingredientes);
  if (tagsDaReceita(r).some((t) => restricoes.includes(t)) || ids.some((id) => !ingredientes[id].produto && proibido(id))) return false;
  // As receitas da própria pessoa não precisam de preço, só de haver com que trocar o que não pode comer.
  const comprados = ids.filter((id) => ingredientes[id].produto && (!r.minha || proibido(id)));
  return !comprados.length || Object.values(precos).some((itens) => comprados.every((id) => ofertasPara(id, itens[id], restricoes, ingredientes).length));
}

export const temEquipamento = (precisa: Equipamento[], equipamento: string[]) => precisa.every((e) => equipamento.includes(e));

/** Receitas que respeitam intolerâncias e equipamento e têm preço completo em pelo menos uma cadeia. */
export function candidatas(pedido: Pedido, refeicao: Refeicao, receitas: Receita[], ingredientes: Ingredientes, precos: Precos): Receita[] {
  return receitas.filter(
    (r) =>
      r.refeicoes.includes(refeicao) &&
      r.modos.some((m) => temEquipamento(m.precisa, pedido.equipamento)) &&
      podeComer(r, pedido.restricoes, ingredientes, precos),
  );
}

function baralhar<T>(lista: T[], acaso: () => number): T[] {
  const l = [...lista];
  for (let i = l.length - 1; i > 0; i--) {
    const j = Math.floor(acaso() * (i + 1));
    [l[i], l[j]] = [l[j], l[i]];
  }
  return l;
}

/** Infinity: nenhuma cadeia tem todos os preços. Custo aproximado de uma dose, só da parte usada de cada embalagem, na cadeia mais barata que tem tudo. */
export function custoPorDose(r: Receita, ingredientes: Ingredientes, todos: Precos, restricoes: string[] = []): number {
  const precos = precosPara([{ r }], { restricoes }, ingredientes, todos);
  const usados = Object.entries(r.ingredientes).filter(([id]) => ingredientes[id].produto);
  return Math.min(
    ...Object.values(precos)
      .filter((itens) => usados.every(([id]) => itens[id]))
      .map((itens) => usados.reduce((soma, [id, q]) => soma + q * Math.min(...itens[id].map((o) => o.preco / (o.tamanho ?? 1))), 0)),
  );
}

/** Distribui pelas vagas as refeições que a pessoa escolheu. O orçamento só mexe nas repetições: nenhuma escolhida sai para outra se repetir. */
export function planear(vagas: Vaga[], pedido: Pedido, escolhidas: Receita[], ingredientes: Ingredientes, precos: Precos, acaso: () => number = Math.random): Planeada[] {
  const tipos = [...new Set(vagas.map((v) => v.refeicao))];
  const opcoes = Object.fromEntries(tipos.map((m) => [m, baralhar(candidatas(pedido, m, escolhidas, ingredientes, precos), acaso)]));
  const plano: (Vaga & { r: Receita })[] = [];
  const conta = (r: Receita) => plano.filter((v) => v.r === r).length;
  for (const v of vagas) {
    if (!opcoes[v.refeicao].length) continue;
    // Empatadas, a menos usada nesta refeição: evita o mesmo almoço todos os dias.
    const peso = (r: Receita) => conta(r) + plano.filter((x) => x.r === r && x.refeicao === v.refeicao).length / (vagas.length + 1);
    plano.push({ ...v, r: opcoes[v.refeicao].reduce((melhor, x) => (peso(x) < peso(melhor) ? x : melhor)) });
  }

  const limite = orcamentoPara(pedido, plano.length);
  const servem = precosPara(escolhidas.map((r) => ({ r })), pedido, ingredientes, precos);
  const custo = (rs: Receita[]) => compararCadeias(semDespensa(somar(rs, doses(pedido), ingredientes), pedido.despensa), servem)[0].total;
  if (limite !== null) {
    let total = custo(plano.map((v) => v.r));
    for (const [i, vaga] of plano.entries()) {
      if (total <= limite) break;
      const maximo = Math.ceil(plano.filter((v) => v.refeicao === vaga.refeicao).length / opcoes[vaga.refeicao].length) + 1; // sem isto, a mais barata enchia o plano
      for (const r of opcoes[vaga.refeicao]) {
        if (r === vaga.r || conta(r) >= maximo || (conta(vaga.r) === 1 && conta(r) > 0)) continue;
        const t = custo(plano.map((v, k) => (k === i ? r : v.r)));
        if (t < total) {
          vaga.r = r;
          total = t;
        }
      }
    }
  }
  return plano.map(({ dia, refeicao, r }) => ({ dia, refeicao, receita: r.id }));
}

export type Semana = { de: string; ate: string; refeicoes: number; total: number; cadeia: string; faltam: number; diferenca: number; casa: number };
/**
 * Compras previstas de um mês, semana a semana, sempre na cadeia mais barata.
 * `diferenca`: quanto custava a mais na cadeia mais cara com todos os preços. `casa`: quanto se evita gastar com o que já há em casa.
 */
export function resumoDoMes(plano: (Planeada & { r?: Receita })[], mes: string, hoje: string, pedido: Pedido, ingredientes: Ingredientes, precos: Precos): Semana[] {
  const semanas = new Map<string, (Planeada & { r: Receita })[]>();
  for (const v of plano) if (v.r && v.dia.startsWith(mes)) semanas.set(segundaDe(v.dia), [...(semanas.get(segundaDe(v.dia)) ?? []), v as Planeada & { r: Receita }]);
  const soma = (vs: Planeada[]) => somarRefeicoes(vs, pedido, ingredientes);
  return [...semanas].sort(([a], [b]) => a.localeCompare(b)).map(([, vs]) => {
    const dias = vs.map((v) => v.dia).sort();
    // A despensa é a de hoje: não diz nada sobre as refeições que já passaram.
    const futuras = semDespensa(soma(vs.filter((v) => v.dia >= hoje)), pedido.despensa);
    const quantidades = soma(vs.filter((v) => v.dia < hoje));
    for (const [id, q] of Object.entries(futuras)) quantidades[id] = (quantidades[id] ?? 0) + q;
    const servem = precosPara(vs, pedido, ingredientes, precos);
    const cestos = compararCadeias(quantidades, servem);
    const completos = cestos.filter((c) => !c.faltam.length);
    const [semCasa] = compararCadeias(soma(vs), servem);
    return {
      de: dias[0], ate: dias.at(-1)!, refeicoes: vs.length, total: cestos[0].total, cadeia: cestos[0].cadeia, faltam: cestos[0].faltam.length,
      diferenca: completos.length > 1 ? completos.at(-1)!.total - completos[0].total : 0,
      casa: completos.length && !semCasa.faltam.length ? Math.max(0, semCasa.total - completos[0].total) : 0,
    };
  });
}
