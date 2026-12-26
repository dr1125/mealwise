import AsyncStorage from '@react-native-async-storage/async-storage';
import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { AppState, Platform } from 'react-native';
import { avisosDe, horasDeAgua, type Lembretes } from './avisos';
import { paraIso, somarDias } from './datas';
import { calcularMetas, METAS, type Corpo, type Metas, type Registo } from './diario';
import { INGREDIENTES } from './ingredientes';
import { candidatas, juntarNaAgenda, lerOrcamento, planear, precosPara, resumoDoMes, semDespensa, somarRefeicoes, type Mesa, type Pedido, type Planeada, type Precos, type Vaga } from './logica';
import { agendar, agendarAgua, limparAvisosAgua } from './notificacoes';
import { iniciais } from './iniciais';
import { RECEITAS, REFEICOES, type Receita, type Refeicao } from './receitas';
import { juntarPrecos, recolherPrecos, recolherReceitas } from './recolha';

type Dados = { versao?: number; atualizado: string; precos: Precos; receitas: Receita[]; vistas: string[] };
type Recolha = 'parada' | 'a decorrer' | 'falhou';

/** 2: as receitas recolhidas trazem calorias e gorduras; as anteriores voltam a ser lidas. */
const VERSAO = 2;
const UM_DIA = 24 * 60 * 60 * 1000;
const PEDIDO: Pedido = { adultos: 2, criancas: 0, restricoes: [], objetivos: [], equipamento: ['fogao'], despensa: [], casa: 'todas', dias: ['seg', 'ter', 'qua', 'qui', 'sex'], refeicoes: ['almoco', 'jantar'], orcamento: '' };

const LEMBRETES: Lembretes = { descongelar: false, cozinhar: false, almoco: '13:00', jantar: '20:00', agua: false, aguaCada: 30, aguaDe: '08:00', aguaAte: '22:00' };

const ler = async <T,>(chave: string): Promise<T | null> => {
  try {
    return JSON.parse((await AsyncStorage.getItem(chave)) ?? 'null');
  } catch {
    return null; // dados guardados estragados: recomeça com os que vêm na app
  }
};
const guardar = (chave: string, valor: unknown) => AsyncStorage.setItem(chave, JSON.stringify(valor)).catch(() => {});

function useEstadoInterno() {
  const [pronto, setPronto] = useState(false);
  const [pedido, setPedido] = useState(PEDIDO);
  /** null: ainda não respondeu às perguntas. */
  const [escolhidas, setEscolhidas] = useState<string[] | null>(null);
  const [agenda, setAgenda] = useState<Planeada[]>([]);
  const [minhas, setMinhas] = useState<Receita[]>([]);
  /** O que já está no carrinho das compras. */
  const [carrinho, setCarrinho] = useState<string[]>([]);
  const [lembretes, setLembretes] = useState(LEMBRETES);
  const [diario, setDiario] = useState<Registo[]>([]);
  /** Dados de quem usa a app; null: ainda não os deu. */
  const [corpo, setCorpo] = useState<Corpo | null>(null);
  /** Objetivos que a pessoa escreveu por cima dos calculados. */
  const [ajustes, setAjustes] = useState<Partial<Metas>>({});
  const [hoje, setHoje] = useState(() => paraIso(new Date()));
  const [dados, setDados] = useState<Dados>({ atualizado: iniciais.atualizado, precos: iniciais.cadeias as Precos, receitas: [], vistas: [], versao: VERSAO });
  const [recolha, setRecolha] = useState<Recolha>('parada');

  async function atualizar(atuais: Dados) {
    setRecolha('a decorrer');
    const [novos, mais] = await Promise.all([recolherPrecos(), recolherReceitas(atuais.vistas, atuais.vistas.length ? 60 : 150)]);
    const precos = juntarPrecos(atuais.precos, novos);
    const chegouAlgo = Object.keys(precos).some((c) => precos[c] !== atuais.precos[c]);
    const seguinte = {
      atualizado: chegouAlgo ? new Date().toISOString() : atuais.atualizado,
      precos,
      receitas: [...atuais.receitas.filter((r) => !mais.receitas.some((m) => m.id === r.id)), ...mais.receitas],
      vistas: mais.vistas,
      versao: VERSAO,
    };
    setDados(seguinte);
    guardar('dados', seguinte);
    setRecolha(chegouAlgo ? 'parada' : 'falhou');
  }

  useEffect(() => {
    (async () => {
      const meses = (await AsyncStorage.getAllKeys().catch(() => [])).filter((k) => k.startsWith('diario:'));
      const [d, p, v, e, m, c, l, o, b, ...g] = await Promise.all([
        ler<Dados>('dados'), ler<Pedido>('pedido'), ler<Planeada[]>('agenda'), ler<string[]>('escolhidas'), ler<Receita[]>('minhas'), ler<string[]>('carrinho'), ler<Lembretes>('lembretes'), ler<Partial<Metas>>('metas'), ler<Corpo>('corpo'), ...meses.map((k) => ler<Registo[]>(k)),
      ]);
      // Uma versão nova da app pode trazer preços mais recentes do que os guardados.
      const atuais = d ? { ...d, ...(d.atualizado < iniciais.atualizado && { atualizado: iniciais.atualizado, precos: iniciais.cadeias as Precos }), ...(d.versao !== VERSAO && { vistas: [] }) } : dados;
      setDados(atuais);
      if (p) setPedido({ ...PEDIDO, ...p });
      setAgenda(v ?? []);
      setMinhas(m ?? []);
      setCarrinho(c ?? []);
      if (l) setLembretes({ ...LEMBRETES, ...l });
      setAjustes(o ?? {});
      setCorpo(b);
      setDiario(g.flatMap((x) => x ?? []));
      setEscolhidas(e);
      setPronto(true);
      // Os sites não aceitam pedidos de um browser: a versão web usa os preços que são publicados com ela todos os dias.
      if (Platform.OS === 'web') return;
      if (d?.versao !== VERSAO || Date.now() - Date.parse(atuais.atualizado) > UM_DIA) atualizar(atuais);
    })();
  }, []);

  // A app pode ficar aberta de um dia para o outro.
  useEffect(() => {
    const aberta = paraIso(new Date());
    limparAvisosAgua();
    const escuta = AppState.addEventListener('change', (e) => {
      if (e !== 'active') return;
      limparAvisosAgua();
      const agora = paraIso(new Date());
      // Na versão web, os preços de um novo dia só chegam ao carregar a página outra vez.
      if (Platform.OS === 'web' && agora !== aberta) location.reload();
      else setHoje(agora);
    });
    return () => escuta.remove();
  }, []);

  // Uma receita guardada por outra versão pode ter ingredientes que esta não conhece.
  const receitas = [...minhas, ...RECEITAS, ...dados.receitas.filter((r) => Object.keys(r.ingredientes).every((id) => INGREDIENTES[id]))];
  const serve = (r: Receita, mesa?: Mesa) => (Object.keys(REFEICOES) as Refeicao[]).some((m) => candidatas({ ...pedido, ...mesa }, m, [r], INGREDIENTES, dados.precos).length);
  /** As que respeitam os utensílios e as intolerâncias de quem come; sem `mesa`, as das definições. */
  const ideiasPara = (mesa?: Mesa) => {
    const permitidas = receitas.filter((r) => serve(r, mesa));
    return { permitidas, gostei: permitidas.filter((r) => escolhidas?.includes(r.id)) };
  };
  const mudarEscolhidas = (e: string[]) => {
    setEscolhidas(e);
    guardar('escolhidas', e);
  };
  const mudarAgenda = (a: Planeada[]) => {
    setAgenda(a);
    guardar('agenda', a);
  };
  const mudarMinhas = (m: Receita[]) => {
    setMinhas(m);
    guardar('minhas', m);
  };
  const mudarCarrinho = (c: string[]) => {
    setCarrinho(c);
    guardar('carrinho', c);
  };
  /** Um ficheiro por mês: o Android não lê valores guardados com mais de 2 MB. */
  const mudarDiario = (novo: Registo[], dia: string) => {
    const mes = dia.slice(0, 7);
    setDiario(novo);
    guardar(`diario:${mes}`, novo.filter((r) => r.dia.startsWith(mes)));
  };
  const mudarAjustes = (a: Partial<Metas>) => {
    setAjustes(a);
    guardar('metas', a);
  };
  const mudarPedido = (mudanca: Partial<Pedido>) => {
    const p = { ...pedido, ...mudanca };
    setPedido(p);
    guardar('pedido', p);
  };
  const mesma = (a: Vaga, b: Vaga) => a.dia === b.dia && a.refeicao === b.refeicao;
  const juntar = (novas: Planeada[]) => mudarAgenda(juntarNaAgenda(agenda, novas));
  /** Refeições entre duas datas, por ordem. `r` falta quando a receita deixou de servir para quem come. */
  const entre = (de: string, ate: string) =>
    agenda
      .filter((v) => v.dia >= de && v.dia <= ate)
      .sort((a, b) => a.dia.localeCompare(b.dia) || Object.keys(REFEICOES).indexOf(a.refeicao) - Object.keys(REFEICOES).indexOf(b.refeicao))
      .map((v) => ({ ...v, r: receitas.find((r) => r.id === v.receita && serve(r, v.mesa)) }));

  // Os lembretes seguem o plano. Só se refazem quando muda o que avisam.
  const avisos = pronto ? avisosDe(entre(hoje, somarDias(hoje, 14)), lembretes, new Date()) : null;
  const marcaAvisos = avisos && JSON.stringify(avisos);
  useEffect(() => {
    if (avisos) agendar(avisos);
  }, [marcaAvisos]);
  const horasAgua = pronto ? horasDeAgua(lembretes).join() : null;
  useEffect(() => {
    if (horasAgua !== null) agendarAgua(horasAgua ? horasAgua.split(',') : []);
  }, [horasAgua]);
  return {
    pronto, pedido, mudarPedido, entre, minhas, carrinho, lembretes, agenda, hoje, ideiasPara, recolha, diario, corpo,
    metas: { ...(corpo ? calcularMetas(corpo, pedido.objetivos) : METAS), ...ajustes }, ajustado: Object.keys(ajustes).length > 0,
    registar: (r: Registo) => mudarDiario([...diario, r], r.dia),
    apagarRegisto: (r: Registo) => mudarDiario(diario.filter((x) => x !== r), r.dia),
    mudarMetas: (mudanca: Partial<Metas>) => mudarAjustes({ ...ajustes, ...mudanca }),
    /** Volta aos objetivos calculados. */
    limparMetas: () => mudarAjustes({}),
    mudarCorpo: (c: Corpo) => {
      setCorpo(c);
      guardar('corpo', c);
      mudarAjustes({});
    },
    respondeu: escolhidas !== null,
    precos: dados.precos,
    dataPrecos: new Date(dados.atualizado).toLocaleDateString('pt-PT'),
    receita: (id: string | null) => receitas.find((r) => r.id === id),
    mudarLembretes: (mudanca: Partial<Lembretes>) => {
      const l = { ...lembretes, ...mudanca };
      setLembretes(l);
      guardar('lembretes', l);
    },
    orcamento: lerOrcamento(pedido.orcamento) || null,
    mesDe: (mes: string) => resumoDoMes(entre(`${mes}-01`, `${mes}-31`), mes, hoje, pedido, INGREDIENTES, dados.precos),
    /** Preços só dos produtos que servem a quem vai comer. */
    precosDe: (refeicoes: { r?: Receita; mesa?: Mesa }[]) => precosPara(refeicoes, pedido, INGREDIENTES, dados.precos),
    /** O que é preciso comprar para estas refeições, sem o que há em casa. */
    comprasDe: (refeicoes: { r?: Receita; mesa?: Mesa }[]) => semDespensa(somarRefeicoes(refeicoes, pedido, INGREDIENTES), pedido.despensa),
    alternarCarrinho: (id: string) => mudarCarrinho(carrinho.includes(id) ? carrinho.filter((x) => x !== id) : [...carrinho, id]),
    /** O que se comprou passa a estar em casa. */
    arrumarCompras: (ids: string[]) => {
      mudarPedido({ despensa: [...new Set([...pedido.despensa, ...ids.filter((id) => INGREDIENTES[id])])] });
      mudarCarrinho(carrinho.filter((x) => !ids.includes(x)));
    },
    guardarReceita: (r: Receita) => mudarMinhas([r, ...minhas.filter((m) => m.id !== r.id)]),
    apagarReceita: (id: string) => {
      mudarMinhas(minhas.filter((m) => m.id !== id));
      mudarAgenda(agenda.filter((v) => v.receita !== id));
    },
    acabarPerguntas: () => mudarEscolhidas(escolhidas ?? []),
    alternarEscolha: (id: string) => mudarEscolhidas(escolhidas?.includes(id) ? escolhidas.filter((x) => x !== id) : [...(escolhidas ?? []), id]),
    planearVagas: (vagas: Vaga[], escolhidas: Receita[], mesa?: Mesa) => juntar(planear(vagas, { ...pedido, ...mesa }, escolhidas, INGREDIENTES, dados.precos).map((v) => ({ ...v, mesa }))),
    marcar: (v: Planeada) => juntar([v]),
    retirar: (v: Vaga) => mudarAgenda(juntarNaAgenda(agenda.filter((x) => !mesma(x, v)), [])),
    atualizarAgora: () => recolha !== 'a decorrer' && atualizar(dados),
  };
}

const Contexto = createContext<ReturnType<typeof useEstadoInterno> | null>(null);

export function Estado({ children }: { children: ReactNode }) {
  const estado = useEstadoInterno();
  return <Contexto.Provider value={estado}>{estado.pronto ? children : null}</Contexto.Provider>;
}

export const useEstado = () => useContext(Contexto)!;
