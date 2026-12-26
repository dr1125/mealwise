import { somarDias } from './datas.ts';
import type { Planeada } from './logica.ts';
import type { Receita, Refeicao } from './receitas.ts';

export type Lembretes = { descongelar: boolean; cozinhar: boolean; almoco: string; jantar: string; agua: boolean; /** Minutos entre avisos para beber. */ aguaCada: number; aguaDe: string; aguaAte: string };
export type Aviso = { id: string; quando: Date; titulo: string; corpo: string };

const CONGELAVEIS = new Set('frango pernafrango peru carnepicada bifevaca lomboporco costeletaporco frangointeiro coelho bifeatum dourada polvo ameijoa salmao bacalhau pescada camarao lulas'.split(' '));
const VESPERA = '20:00';
const as = (dia: string, hora: string) => new Date(`${dia}T${hora}:00`);

/** Avisos dos próximos dias, do mais próximo ao mais distante. O iOS só guarda 64. */
export function avisosDe(plano: (Planeada & { r?: Receita })[], l: Lembretes, agora: Date): Aviso[] {
  const avisos: Aviso[] = [];
  const horas: Partial<Record<Refeicao, string>> = { almoco: l.almoco, jantar: l.jantar };
  for (const v of plano) {
    const { r } = v;
    if (!r) continue;
    const chave = `${v.dia}-${v.refeicao}`;
    if (l.descongelar && !v.sobraDe && Object.keys(r.ingredientes).some((i) => CONGELAVEIS.has(i)))
      avisos.push({ id: `plano-gelo-${chave}`, quando: as(somarDias(v.dia, -1), VESPERA), titulo: 'Para amanhã', corpo: `${r.nome}: se a carne ou o peixe estão congelados, passe-os para o frigorífico.` });
    const hora = horas[v.refeicao];
    if (l.cozinhar && hora) {
      const minutos = v.sobraDe ? 15 : r.minutos || 40;
      avisos.push({ id: `plano-lume-${chave}`, quando: new Date(as(v.dia, hora).getTime() - minutos * 60_000), titulo: v.sobraDe ? 'Hora de aquecer' : 'Hora de cozinhar', corpo: `${r.nome}, para estar na mesa às ${hora}.` });
    }
  }
  return avisos.filter((a) => a.quando > agora).sort((a, b) => a.quando.getTime() - b.quando.getTime()).slice(0, 40);
}

/** Minutos referidos num passo: «10 a 12 minutos» dá 10, para espreitar antes de queimar. */
export const temposDe = (passo: string) =>
  [...passo.matchAll(/(\d+)(?: a \d+)?\s*(min|h(?:ora)?s?\b)/gi)].map((m) => Number(m[1]) * (/^h/i.test(m[2]) ? 60 : 1)).filter((n) => n > 0 && n <= 600);

const emMinutos = (hora: string) => Number(hora.slice(0, 2)) * 60 + Number(hora.slice(3));
const emHora = (t: number) => `${String(Math.floor(t / 60)).padStart(2, '0')}:${String(t % 60).padStart(2, '0')}`;

/** Horas dos avisos para beber, iguais todos os dias. Quem trabalha de noite pode acabar já no dia seguinte. */
export function horasDeAgua(l: Lembretes): string[] {
  if (!l.agua) return [];
  const de = emMinutos(l.aguaDe);
  const ate = emMinutos(l.aguaAte);
  const fim = ate < de ? ate + 24 * 60 : ate;
  // shortcut: com 15 minutos são mais do que os 64 avisos que o iOS guarda, a tratar se houver app nativa para iPhone.
  const horas: string[] = [];
  for (let t = de; t <= fim; t += l.aguaCada) horas.push(emHora(t % (24 * 60)));
  return horas;
}

/** «20:00» mais ou menos meias horas, dentro do mesmo dia. */
export const mudarHora = (hora: string, minutos: number) => {
  return emHora(Math.min(23 * 60 + 30, Math.max(0, emMinutos(hora) + minutos)));
};
