import { NAO_E_COMIDA, PRATOS, type PratoFoto } from './pratos';
import dados from './pratos.vetores.json';

/** O que há a descarregar da primeira vez. */
export const MB = 78;
const vetores = Int8Array.from(atob(dados.vetores), (c) => c.charCodeAt(0));
const TAMANHO = vetores.length / dados.textos.length;
function semelhanca(v: number[], i: number) {
  let soma = 0;
  let norma = 0;
  for (let k = 0; k < TAMANHO; k++) {
    const t = vetores[i * TAMANHO + k];
    soma += v[k] * t;
    norma += t * t;
  }
  return soma / Math.sqrt(norma);
}

/** Os pratos mais parecidos com a fotografia, do mais para o menos provável; vazio quando não parece comida. */
export function parecidos(v: number[]): PratoFoto[] {
  const ordem = Array.from({ length: PRATOS.length + NAO_E_COMIDA.length }, (_, i) => ({ i, x: semelhanca(v, i) })).sort((a, b) => b.x - a.x);
  return ordem[0].i >= PRATOS.length ? [] : ordem.filter(({ i }) => i < PRATOS.length).slice(0, 5).map(({ i }) => PRATOS[i]);
}
