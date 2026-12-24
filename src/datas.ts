// Datas como texto «2026-12-24», na hora local: comparam-se e guardam-se diretamente.
const CHAVES = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sab'];
const NOMES = ['Domingo', 'Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado'];
export const MESES = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];

const dois = (n: number) => String(n).padStart(2, '0');
export const paraIso = (d: Date) => `${d.getFullYear()}-${dois(d.getMonth() + 1)}-${dois(d.getDate())}`;
// Meio-dia: a mudança da hora nunca salta um dia.
const deIso = (iso: string) => new Date(Number(iso.slice(0, 4)), Number(iso.slice(5, 7)) - 1, Number(iso.slice(8, 10)), 12);
export const eData = (texto?: string): texto is string => /^\d{4}-\d\d-\d\d$/.test(texto ?? '') && paraIso(deIso(texto!)) === texto;

export const somarDias = (iso: string, n: number) => {
  const d = deIso(iso);
  d.setDate(d.getDate() + n);
  return paraIso(d);
};
export const intervalo = (de: string, ate: string) => {
  const dias: string[] = [];
  for (let d = de; d <= ate; d = somarDias(d, 1)) dias.push(d);
  return dias;
};
export const diaDaSemana = (iso: string) => CHAVES[deIso(iso).getDay()];
export const segundaDe = (iso: string) => somarDias(iso, -((deIso(iso).getDay() + 6) % 7));

/** «Quinta, 24 de dezembro» */
export const porExtenso = (iso: string) => `${NOMES[deIso(iso).getDay()]}, ${diaEMes(iso)}`;
export const diaEMes = (iso: string) => `${Number(iso.slice(8))} de ${MESES[Number(iso.slice(5, 7)) - 1]}`;
/** «Qui 24» */
export const curta = (iso: string) => `${NOMES[deIso(iso).getDay()].slice(0, 3)} ${Number(iso.slice(8))}`;
export const periodo = (de: string, ate: string) => (de === ate ? diaEMes(de) : `${de.slice(0, 7) === ate.slice(0, 7) ? Number(de.slice(8)) : diaEMes(de)} a ${diaEMes(ate)}`);

/** Semanas de um mês «2026-12», de segunda a domingo; null fora do mês. */
export function semanasDoMes(mes: string): (string | null)[][] {
  const semanas: (string | null)[][] = [];
  for (let s = segundaDe(`${mes}-01`); s.slice(0, 7) <= mes; s = somarDias(s, 7)) semanas.push(intervalo(s, somarDias(s, 6)).map((d) => (d.startsWith(mes) ? d : null)));
  return semanas;
}
export const mudarMes = (mes: string, n: number) => {
  const d = new Date(Number(mes.slice(0, 4)), Number(mes.slice(5)) - 1 + n, 1, 12);
  return paraIso(d).slice(0, 7);
};
