import { fiavel, kcalDe, nutricao } from './nutricao.ts';
import type { PratoFoto } from './pratos.ts';
import { RECEITAS, type Receita, type Refeicao } from './receitas.ts';

export type Valores = { kcal: number; proteina: number; hidratos: number; gordura: number };
/** O que se comeu ou bebeu; `ml` e `agua` (a que conta para a hidratação) só nas bebidas. */
export type Registo = Valores & { dia: string; nome: string; ml?: number; agua?: number; receita?: string; refeicao?: Refeicao };
export type Metas = Valores & { agua: number };

/** Valores de referência da UE para um adulto médio (Regulamento 1169/2011); água em ml, só a das bebidas. */
export const METAS: Metas = { kcal: 2000, proteina: 50, hidratos: 260, gordura: 70, agua: 2000 };

export const SEXOS = { mulher: 'Mulher', homem: 'Homem' } as const;
export const ATIVIDADES = { parado: 'Quase sempre sentado', leve: 'Exercício 1 a 3 dias por semana', moderado: 'Exercício 3 a 5 dias por semana', intenso: 'Exercício 6 a 7 dias por semana' } as const;
const FATOR: Record<keyof typeof ATIVIDADES, number> = { parado: 1.2, leve: 1.375, moderado: 1.55, intenso: 1.725 };
/** Peso em kg, altura em cm. */
export type Corpo = { peso: number; altura: number; idade: number; sexo: keyof typeof SEXOS; atividade: keyof typeof ATIVIDADES };

/** A fórmula só vale para adultos. */
export const corpoValido = (c: Corpo) => c.peso >= 30 && c.peso <= 300 && c.altura >= 120 && c.altura <= 230 && c.idade >= 18 && c.idade <= 110;

/** Objetivos do dia: gasto em repouso pela fórmula de Mifflin-St Jeor, vezes a atividade; `dietas` são as das Definições. */
export function calcularMetas({ peso, altura, idade, sexo, atividade }: Corpo, dietas: string[]): Metas {
  const repouso = 10 * peso + 6.25 * altura - 5 * idade + (sexo === 'homem' ? 5 : -161);
  const gasto = repouso * FATOR[atividade];
  const imc = peso / (altura / 100) ** 2;
  const tem = (d: string) => dietas.includes(d);
  // Nunca abaixo do gasto em repouso nem de 1200 kcal, e sem cortes para quem já tem peso a menos.
  const kcal = Math.max(1200, repouso, gasto * (tem('peso') && imc >= 18.5 ? 0.85 : tem('musculo') ? 1.1 : 1));
  // Com excesso de peso, a proteína conta-se pelo peso de quem teria um IMC de 25.
  const proteina = Math.min(peso, 25 * (altura / 100) ** 2) * (tem('musculo') ? 1.6 : tem('proteina') || tem('peso') ? 1.2 : 0.83);
  const gordura = (kcal * (tem('poucoshidratos') ? 0.45 : tem('poucagordura') || tem('hidratos') ? 0.22 : 0.3)) / 9;
  const arredondar = (n: number, passo: number) => Math.round(n / passo) * passo;
  return {
    kcal: arredondar(kcal, 10), proteina: Math.round(proteina), gordura: Math.round(gordura),
    hidratos: Math.round((kcal - proteina * 4 - gordura * 9) / 4),
    agua: arredondar(Math.min(3500, Math.max(1500, peso * 30)), 50),
  };
}

const COPOS = { Copo: 250, Garrafa: 500 };
type Bebida = { nome: string; /** Parte que conta como água. */ hidrata: number; /** Por 100 ml: kcal, proteína, hidratos, gordura. */ valores: [number, number, number, number]; medidas: Record<string, number> };
/** A hidratação é a parte de água de cada bebida, em valores médios. O álcool faz perder líquidos: aqui não conta. */
export const BEBIDAS: Record<string, Bebida> = {
  agua: { nome: 'Água', hidrata: 1, valores: [0, 0, 0, 0], medidas: COPOS },
  cha: { nome: 'Chá', hidrata: 0.99, valores: [1, 0, 0.2, 0], medidas: { Chávena: 200, Caneca: 300 } },
  cafe: { nome: 'Café', hidrata: 0.98, valores: [2, 0.1, 0.3, 0], medidas: { Expresso: 40, Caneca: 250 } },
  leite: { nome: 'Leite', hidrata: 0.9, valores: [47, 3.3, 4.9, 1.6], medidas: COPOS },
  sumo: { nome: 'Sumo de fruta', hidrata: 0.88, valores: [45, 0.6, 10, 0.1], medidas: COPOS },
  refrigerante: { nome: 'Refrigerante', hidrata: 0.89, valores: [42, 0, 10.5, 0], medidas: { Lata: 330, Garrafa: 500 } },
  zero: { nome: 'Refrigerante sem açúcar', hidrata: 0.99, valores: [1, 0, 0, 0], medidas: { Lata: 330, Garrafa: 500 } },
  cerveja: { nome: 'Cerveja', hidrata: 0, valores: [43, 0.4, 3.5, 0], medidas: { Imperial: 200, Garrafa: 330 } },
  vinho: { nome: 'Vinho', hidrata: 0, valores: [83, 0.1, 2.6, 0], medidas: { Copo: 150 } },
};

export const beber = (dia: string, id: string, ml: number): Registo => {
  const { nome, hidrata, valores } = BEBIDAS[id];
  const [kcal, proteina, hidratos, gordura] = valores.map((v) => (v * ml) / 100);
  return { dia, nome, ml, agua: ml * hidrata, kcal, proteina, hidratos, gordura };
};

/** Uma dose de adulto; null quando a receita não tem valores fiáveis. */
export const comer = (dia: string, r: Receita, refeicao?: Refeicao): Registo | null => {
  if (!fiavel(r)) return null;
  const { proteina, hidratos, gordura } = nutricao(r);
  return { dia, nome: r.nome, receita: r.id, refeicao, kcal: kcalDe(r), proteina, hidratos, gordura };
};

/** Um prato da lista, em `vezes` doses habituais. */
export const comerPrato = (dia: string, p: PratoFoto, vezes: number): Registo => {
  const vezesDose = 'receita' in p ? vezes : (vezes * p.dose) / 100;
  const base = 'receita' in p ? comer(dia, RECEITAS.find((r) => r.id === p.receita)!)! : { dia, ...Object.fromEntries(['kcal', 'proteina', 'hidratos', 'gordura'].map((k, i) => [k, p.valores[i]])) } as Registo;
  return { ...base, nome: p.nome, kcal: base.kcal * vezesDose, proteina: base.proteina * vezesDose, hidratos: base.hidratos * vezesDose, gordura: base.gordura * vezesDose };
};

export const somarDia = (registos: Registo[], dia: string): Metas => {
  const t: Metas = { kcal: 0, proteina: 0, hidratos: 0, gordura: 0, agua: 0 };
  for (const r of registos) if (r.dia === dia) for (const k of Object.keys(t) as (keyof Metas)[]) t[k] += r[k] ?? 0;
  return t;
};

/** «1.500» são mil e quinhentos e «1,5» um e meio. Vazio é 0; NaN: texto inválido. */
export const lerValor = (texto: string) => {
  const n = Number(texto.trim().replace(/^(\d{1,3})\.(\d{3})$/, '$1$2').replace(',', '.'));
  return n >= 0 && n <= 20000 ? n : NaN;
};
