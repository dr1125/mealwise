import type { Receita, Refeicao } from './receitas.ts';

export type Nutricao = { kcal: number; proteina: number; gordura: number; hidratos: number; fibra: number; saturada: number; sal: number };

// Valores médios aproximados por 100 g (ou 100 ml; ovos: por unidade), já descontando cascas e ossos do que se compra.
// Ordem: kcal, proteína, gordura, hidratos, fibra.
export const TABELA: Record<string, [number, number, number, number, number]> = {
  cebola: [36, 1, 0.1, 7.5, 1.6], alho: [130, 5.5, 0.4, 28, 2], alhofrances: [35, 1.2, 0.2, 7, 1.6], cenoura: [36, 0.8, 0.2, 7, 2.5], batata: [68, 1.8, 0.1, 15, 1.7],
  batatadoce: [77, 1.4, 0.1, 18, 2.6], curgete: [17, 1.2, 0.3, 2.5, 1], beringela: [22, 0.9, 0.2, 3.5, 2.8], brocolos: [30, 2.5, 0.4, 3.5, 2.3], couveflor: [20, 1.6, 0.2, 2.5, 1.6],
  couve: [26, 2, 0.4, 3.5, 2.8], espinafres: [23, 2.8, 0.4, 1.5, 2.2], pimento: [24, 0.8, 0.2, 4.5, 1.6], tomatefresco: [18, 0.9, 0.2, 3, 1.2], pepino: [13, 0.6, 0.1, 2.2, 0.6],
  abobora: [18, 0.8, 0.1, 4, 1], cogumelos: [22, 3, 0.3, 1.5, 1.2], alface: [13, 1.1, 0.2, 1.5, 1.2], rucula: [25, 2.6, 0.7, 2, 1.6], agriao: [18, 2.3, 0.3, 1, 1.5],
  nabo: [22, 0.8, 0.1, 4.2, 1.6], beterraba: [38, 1.4, 0.2, 7, 2.4], feijaoverde: [28, 1.8, 0.2, 4, 3], ervilhas: [77, 5.4, 0.4, 11, 5], milhodoce: [86, 2.9, 1.3, 15, 2.3],
  espargos: [18, 1.9, 0.1, 1.8, 1.7], gengibre: [70, 1.6, 0.7, 14, 1.8], salsa: [36, 3, 0.8, 3, 3.3], coentros: [23, 2.1, 0.5, 1, 2.8], hortela: [44, 3.3, 0.7, 5, 6],
  manjericao: [23, 3.2, 0.6, 1, 1.6], cebolinho: [30, 3.3, 0.7, 2, 2.5], couveroxa: [28, 1.3, 0.2, 5, 2], rabanete: [15, 0.7, 0.1, 2, 1.4], tomateseco: [250, 12, 3, 38, 11],
  grelos: [25, 2.8, 0.4, 2, 2.6], ananas: [28, 0.3, 0.1, 6.5, 0.8], framboesa: [48, 1.2, 0.6, 5.5, 6.5], mirtilo: [57, 0.7, 0.3, 12, 2.4], kiwi: [52, 1, 0.4, 10, 2.6],
  melancia: [16, 0.3, 0.1, 3.8, 0.2], castanha: [190, 2.4, 2, 38, 6], limao: [14, 0.4, 0.1, 3, 0.8], lima: [14, 0.4, 0.1, 3, 0.8], laranja: [34, 0.7, 0.1, 7, 1.6],
  banana: [60, 0.8, 0.2, 14, 1.6], maca: [48, 0.2, 0.2, 11, 2], pera: [50, 0.3, 0.1, 11, 2.6], morango: [31, 0.6, 0.3, 6, 1.9], manga: [42, 0.5, 0.2, 9.5, 1.1],
  abacate: [115, 1.4, 11, 1.3, 4.8], arroz: [350, 7, 0.7, 78, 1.3], esparguete: [355, 12.5, 1.5, 71, 3.2], cuscuz: [355, 12.5, 1, 72, 5], grao: [125, 7, 2.2, 16, 6.5],
  feijao: [105, 7, 0.6, 15, 7], lentilhas: [340, 24, 1.5, 50, 12], tomate: [28, 1.3, 0.2, 4.5, 1.4], atum: [130, 26, 3, 0, 0], leitecoco: [180, 1.7, 18, 3, 0.5],
  farinha: [350, 10, 1.2, 73, 3], aveia: [372, 13, 7, 59, 10], amidomilho: [355, 0.3, 0.1, 88, 0.5], pao: [260, 8.5, 2, 50, 3.5], paoralado: [365, 12, 3, 71, 4.5],
  quinoa: [368, 14, 6, 60, 7], massafolhada: [390, 6, 25, 35, 1.8], massafilo: [290, 8, 3, 56, 2], chuchu: [18, 0.7, 0.1, 3, 1.5], meloa: [18, 0.4, 0.1, 4, 0.5],
  uva: [66, 0.6, 0.2, 15.5, 0.9], tamaras: [285, 2.5, 0.4, 66, 7.5], girassol: [590, 21, 50, 12, 9], mel: [310, 0.4, 0, 77, 0], azeitonas: [150, 1, 15, 1, 3],
  maionese: [690, 1, 75, 2, 0], noz: [670, 15, 65, 7, 6.5], amendoa: [605, 21, 52, 8, 12], caju: [570, 18, 45, 27, 3.5], avela: [645, 15, 61, 7, 9.5],
  sultanas: [300, 3, 0.5, 70, 4], leite: [47, 3.3, 1.6, 4.9, 0], natas: [335, 2.2, 35, 3, 0], manteiga: [740, 0.6, 82, 0.6, 0], queijomozzarella: [250, 18, 19, 2, 0],
  queijoralado: [365, 27, 28, 1, 0], feta: [270, 15, 22, 2, 0], requeijao: [165, 10, 12, 4, 0], iogurte: [60, 4, 3, 5, 0], queijocreme: [240, 6, 22, 4, 0],
  ovos: [78, 6.8, 5.6, 0.3, 0], frango: [112, 23.5, 2, 0, 0], pernafrango: [125, 13, 8, 0, 0], peru: [108, 24, 1.2, 0, 0], carnepicada: [215, 18.5, 15.5, 0, 0],
  bifevaca: [130, 22, 4.5, 0, 0], lomboporco: [140, 22, 5.5, 0, 0], costeletaporco: [150, 15, 10, 0, 0], bacon: [330, 15, 30, 1, 0], chourico: [380, 22, 32, 1, 0],
  presunto: [240, 28, 14, 0.5, 0], fiambre: [110, 18, 3.5, 1.5, 0], frangointeiro: [130, 12.5, 9, 0, 0], coelho: [100, 16, 4, 0, 0], salmaofumado: [180, 22, 10, 0.5, 0],
  bifeatum: [130, 24, 4, 0, 0], dourada: [65, 10, 2.8, 0, 0], polvo: [70, 13.5, 1, 1.5, 0], ameijoa: [15, 2.5, 0.2, 0.6, 0], salmao: [205, 20, 13.5, 0, 0],
  bacalhau: [95, 21.5, 0.5, 0, 0], pescada: [80, 17.5, 1, 0, 0], camarao: [80, 18, 0.8, 0.3, 0], lulas: [80, 15.5, 1.3, 1.5, 0],
  azeite: [900, 0, 100, 0, 0], oleo: [900, 0, 100, 0, 0], acucar: [400, 0, 0, 100, 0], sesamo: [600, 18, 52, 9, 12],
};

// Gordura saturada e sal, em gramas por 100 g (ovos: por unidade), só dos ingredientes que têm quantidades que contam.
const SATURADA_E_SAL: Record<string, [number, number]> = {
  leite: [1, 0.1], natas: [22, 0.1], manteiga: [52, 1.2], queijomozzarella: [12, 0.6], queijoralado: [18, 1.7], feta: [14, 2.5], requeijao: [8, 0.4], queijocreme: [14, 0.8], iogurte: [2, 0.13],
  ovos: [1.6, 0.2], frango: [0.5, 0.15], pernafrango: [2.2, 0.15], frangointeiro: [2.5, 0.15], peru: [0.4, 0.15], carnepicada: [6.5, 0.2], bifevaca: [1.8, 0.15], lomboporco: [1.9, 0.15], costeletaporco: [3.5, 0.15], coelho: [1.3, 0.1],
  bacon: [11, 2.8], chourico: [12, 3.5], presunto: [5, 5], fiambre: [1.2, 2.2], salmaofumado: [1.8, 3], bacalhau: [0.1, 2.5], atum: [0.6, 1], bifeatum: [1, 0.1], salmao: [2.5, 0.12], dourada: [0.7, 0.1], pescada: [0.2, 0.25],
  camarao: [0.2, 1.2], ameijoa: [0.1, 0.4], polvo: [0.2, 0.6], lulas: [0.4, 0.5], leitecoco: [16, 0.05], azeite: [14, 0], oleo: [11, 0], maionese: [8, 1.2], azeitonas: [2, 3], abacate: [2.2, 0],
  noz: [6, 0], amendoa: [4, 0], caju: [9, 0], avela: [4.5, 0], girassol: [5, 0], sesamo: [7, 0], aveia: [1.2, 0], quinoa: [0.7, 0], esparguete: [0.3, 0], pao: [0.4, 1.2], paoralado: [0.6, 1.3], massafolhada: [12, 1], massafilo: [0.5, 1],
  grao: [0.3, 0.5], feijao: [0.1, 0.5], milhodoce: [0.2, 0.4], tomate: [0, 0.2], tomateseco: [0.4, 3], beterraba: [0, 0.15], espinafres: [0, 0.15],
};

/** Valores por dose de adulto. `sal`: só o que já vem nos ingredientes. */
export function nutricao(r: Receita): Nutricao {
  const quantidades = { ...r.ingredientes };
  // As receitas próprias só referem o azeite nos passos: conta-se uma colher de sopa rasa por dose.
  if (!r.url && !r.minha && r.modos[0]?.passos.some((p) => /azeite|refog/i.test(p))) quantidades.azeite = 0.01;
  const soma = [0, 0, 0, 0, 0, 0, 0];
  for (const [id, q] of Object.entries(quantidades)) {
    // Para fritar usa-se muito mais gordura do que a que se come.
    const usada = id === 'ovos' ? q : (id === 'oleo' || id === 'azeite' ? Math.min(q, 0.03) : q) * 10;
    [...(TABELA[id] ?? [0, 0, 0, 0, 0]), ...(SATURADA_E_SAL[id] ?? [])].forEach((v, i) => (soma[i] += v * usada));
  }
  const [kcal, proteina, gordura, hidratos, fibra, saturada, sal] = soma;
  return { kcal, proteina, gordura, hidratos, fibra, saturada, sal };
}

/** Os valores calculados afastam-se muito das calorias que a página publica: não servem para decidir uma dieta. */
export const fiavel = (r: Receita) => {
  if (!r.kcal) return !r.url && !r.outros?.length;
  const razao = nutricao(r).kcal / r.kcal;
  return razao > 0.7 && razao < 1.4;
};

/** Prefere as calorias publicadas às calculadas. */
export const kcalDe = (r: Receita) => r.kcal ?? nutricao(r).kcal;

/** Cuidados de saúde: ajudam a escolher, não substituem o médico. */
export const SAUDE = { colesterol: 'Para colesterol alto', tensao: 'Para tensão alta', diabetes: 'Para diabetes tipo 2', triglicerideos: 'Para triglicéridos altos' } as const;
export const DIETAS = {
  proteina: 'Alta em proteína', musculo: 'Ganhar músculo', peso: 'Perder peso', poucagordura: 'Baixa em gordura',
  poucoshidratos: 'Baixa em hidratos', hidratos: 'Rica em hidratos', fibra: 'Rica em fibra',
} as const;
export const OBJETIVOS = { ...DIETAS, ...SAUDE };
export type Objetivo = keyof typeof OBJETIVOS;

const LEVES: Refeicao[] = ['pequenoalmoco', 'lanche'];
const CHARCUTARIA = 'bacon chourico presunto fiambre salmaofumado';
/** Limites por dose de adulto; `leve` é pequeno-almoço ou lanche. */
const REGRAS: Record<Objetivo, { regra: string; cumpre: (n: Nutricao, leve: boolean, kcal: number, tem: (ids: string) => boolean) => boolean }> = {
  proteina: { regra: 'pelo menos 20% das calorias vêm de proteína', cumpre: (n) => n.proteina * 4 >= n.kcal * 0.2 },
  musculo: { regra: 'pelo menos 30 g de proteína ao almoço e jantar, 12 g nas refeições leves', cumpre: (n, leve) => n.proteina >= (leve ? 12 : 30) },
  peso: { regra: 'até 500 kcal ao almoço e jantar, 300 kcal nas refeições leves', cumpre: (_, leve, kcal) => kcal <= (leve ? 300 : 500) },
  poucagordura: { regra: 'até 30% das calorias vêm de gordura', cumpre: (n) => n.gordura * 9 <= n.kcal * 0.3 },
  poucoshidratos: { regra: 'até 30% das calorias vêm de hidratos', cumpre: (n) => n.hidratos * 4 <= n.kcal * 0.3 },
  hidratos: { regra: 'pelo menos 55% das calorias vêm de hidratos', cumpre: (n) => n.hidratos * 4 >= n.kcal * 0.55 },
  fibra: { regra: 'pelo menos 8 g de fibra ao almoço e jantar, 4 g nas refeições leves', cumpre: (n, leve) => n.fibra >= (leve ? 4 : 8) },
  // A OMS aponta até 10% das calorias em gordura saturada e 5 g de sal por dia; aqui a gordura é mais apertada e o sal reparte-se pelas refeições.
  colesterol: { regra: 'até 7% das calorias vêm de gordura saturada, sem charcutaria', cumpre: (n, _, __, tem) => n.saturada * 9 <= n.kcal * 0.07 && !tem(CHARCUTARIA) },
  tensao: { regra: 'até 1,2 g de sal nos ingredientes ao almoço e jantar, 0,8 g nas refeições leves, sem charcutaria, caldos nem molho de soja. Cozinhe sem juntar sal: use ervas, limão ou alho', cumpre: (n, leve, _, tem) => n.sal <= (leve ? 0.8 : 1.2) && !tem(`${CHARCUTARIA} caldo molhosoja`) },
  diabetes: { regra: 'sem açúcar, mel nem fruta seca; até 60 g de hidratos e pelo menos 5 g de fibra ao almoço e jantar, 30 g e 3 g nas refeições leves', cumpre: (n, leve, _, tem) => !tem('acucar mel tamaras sultanas') && n.hidratos <= (leve ? 30 : 60) && n.fibra >= (leve ? 3 : 5) },
  triglicerideos: { regra: 'sem açúcar, mel nem álcool; até 10% das calorias vêm de gordura saturada', cumpre: (n, _, __, tem) => !tem('acucar mel vinhobranco') && n.saturada * 9 <= n.kcal * 0.1 },
};
export const regraDe = (o: Objetivo) => REGRAS[o].regra;

export const objetivosDe = (r: Receita): Objetivo[] => {
  if (!fiavel(r)) return [];
  const n = nutricao(r);
  const leve = r.refeicoes.every((m) => LEVES.includes(m));
  const tem = (ids: string) => ids.split(' ').some((i) => i in r.ingredientes) || (ids.includes('vinhobranco') && Boolean(r.tags?.includes('alcool')));
  return (Object.keys(REGRAS) as Objetivo[]).filter((o) => REGRAS[o].cumpre(n, leve, kcalDe(r), tem));
};
export const cumpreTodos = (r: Receita, objetivos: string[]) => {
  const dela: string[] = objetivos.length ? objetivosDe(r) : [];
  return objetivos.every((o) => dela.includes(o));
};
