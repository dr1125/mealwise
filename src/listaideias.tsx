import { Link, Stack, useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { Pressable, SectionList, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Pulo, Surgir } from './animacoes';
import { diaEMes, eData } from './datas';
import { CriterioCasa } from './despensa';
import { Prato } from './desenhos';
import { useEstado } from './estado';
import { INGREDIENTES, trocasDe } from './ingredientes';
import { cumpreCasa, custoPorDose, emFalta, lerMesa, vagasDoPeriodo } from './logica';
import { resumoDaMesa } from './mesa';
import { cumpreTodos, fiavel, kcalDe, nutricao, OBJETIVOS, type Objetivo } from './nutricao';
import { REFEICOES, type Receita, type Refeicao } from './receitas';
import { useTema } from './tema';
import { Botao, Caixas, euros } from './ui';

/**
 * Três usos da mesma lista: sem parâmetros, ver ideias e escolher as preferidas;
 * com `data` e `refeicao`, escolher uma receita para esse lugar; com `de` e `ate`, escolher as que enchem o período.
 */
export function ListaIdeias() {
  const { cor, s } = useTema();
  const router = useRouter();
  const { bottom } = useSafeAreaInsets();
  const p = useLocalSearchParams<{ data?: string; refeicao?: Refeicao; de?: string; ate?: string; dias?: string; refeicoes?: string; substituir?: string; mesa?: string }>();
  const { pedido: definicoes, precos, ideiasPara, agenda, recolha, mudarPedido, alternarEscolha, planearVagas, marcar } = useEstado();
  // Ao planear, contam as pessoas e os cuidados indicados para estas refeições.
  const mesa = lerMesa(p.mesa);
  const pedido = { ...definicoes, ...mesa };
  const { permitidas, gostei } = ideiasPara(mesa);
  const [erro, setErro] = useState(false);
  // Só as primeiras, ao abrir: a lista não deve piscar a cada deslize.
  const [abriu] = useState(Date.now);
  const [soObjetivo, setSoObjetivo] = useState(true);
  const objetivos = pedido.objetivos as Objetivo[];

  const lugar = eData(p.data) && p.refeicao ? { dia: p.data, refeicao: p.refeicao } : null;
  const tipos = (Object.keys(REFEICOES) as Refeicao[]).filter((m) => (lugar ? m === lugar.refeicao : (p.refeicoes?.split(',') ?? pedido.refeicoes).includes(m)));
  const vagas =
    eData(p.de) && eData(p.ate)
      ? vagasDoPeriodo(p.de, p.ate, p.dias?.split(',') ?? [], tipos).filter((v) => p.substituir || !agenda.some((a) => a.dia === v.dia && a.refeicao === v.refeicao))
      : null;

  const grupos = new Map<string, Receita[]>();
  const juntar = (titulo: string, r: Receita) => grupos.set(titulo, [...(grupos.get(titulo) ?? []), r]);
  const ideias = permitidas.filter((r) => r.refeicoes.some((m) => tipos.includes(m)) && (!soObjetivo || cumpreTodos(r, objetivos)) && cumpreCasa(r, pedido, INGREDIENTES));
  const preco = (r: Receita) => custoPorDose(r, INGREDIENTES, precos, pedido.restricoes);
  const trocas = (r: Receita) => trocasDe(r, pedido.restricoes);
  const temDespensa = pedido.despensa.length > 0;
  const falta = (r: Receita) => emFalta(r, pedido.despensa, INGREDIENTES);
  if (pedido.casa !== 'todas') ideias.sort((a, b) => falta(a).length - falta(b).length);
  if (lugar) {
    const temEscolhidas = ideias.some((r) => gostei.includes(r));
    for (const r of ideias.filter((x) => gostei.includes(x))) juntar('As suas escolhidas', r);
    for (const r of ideias.filter((x) => !gostei.includes(x))) juntar(temEscolhidas ? 'Outras ideias' : 'Ideias', r);
  } else {
    // Almoço e jantar partilham receitas: uma só secção evita mostrá-las duas vezes.
    for (const m of tipos)
      for (const r of ideias) {
        const servem = r.refeicoes.filter((x) => tipos.includes(x));
        if (servem[0] === m) juntar(servem.map((x, i) => (i ? REFEICOES[x].toLowerCase() : REFEICOES[x])).join(' e '), r);
      }
  }
  const uteis = gostei.filter((r) => ideias.includes(r));
  const semEscolha = tipos.filter((m) => !uteis.some((r) => r.refeicoes.includes(m))).map((m) => REFEICOES[m].toLowerCase());

  function planearLugar(r: Receita) {
    marcar({ ...lugar!, receita: r.id, mesa });
    if (router.canDismiss()) router.dismissAll();
    router.push({ pathname: '/dia/[data]', params: { data: lugar!.dia } });
  }
  function criar() {
    setErro(!uteis.length);
    if (!uteis.length) return;
    planearVagas(vagas!, uteis, mesa);
    if (router.canDismiss()) router.dismissAll();
    router.push({ pathname: '/plano', params: { de: p.de!, ate: p.ate!, novo: '1' } });
  }

  return (
    <View style={{ flex: 1 }}>
      {lugar && <Stack.Screen options={{ title: `${REFEICOES[lugar.refeicao]}, ${diaEMes(lugar.dia)}` }} />}
      <SectionList
        sections={[...grupos].map(([titulo, data]) => ({ titulo, data }))}
        keyExtractor={(r) => r.id}
        stickySectionHeadersEnabled
        contentContainerStyle={[s.pagina, { gap: 0, paddingTop: 4 }]}
        ListHeaderComponent={
          <View style={{ gap: 10 }}>
            {(lugar || vagas) && (
              <View style={[s.cartao, s.linha, { paddingVertical: 8 }]}>
                <Text style={[s.texto, { flex: 1 }]}>{resumoDaMesa(pedido)}</Text>
                <Pressable role="button" aria-label="Mudar para quem é" onPress={() => router.back()} style={s.toque}><Text style={s.ligacao}>Mudar</Text></Pressable>
              </View>
            )}
            <Text style={s.texto}>Abra uma ideia para ver os ingredientes e a preparação.{!lugar && ' Escolha as de que gosta.'} Preços e valores por adulto.</Text>
            {objetivos.length > 0 && <Caixas opcoes={{ sim: `Só ${objetivos.map((o) => OBJETIVOS[o].toLowerCase()).join(' + ')}` }} escolhidas={soObjetivo ? ['sim'] : []} mudar={(v) => setSoObjetivo(v.length > 0)} />}
            {temDespensa ? (
              <View style={{ gap: 8 }}>
                <Text style={s.forte}>Com o que tem em casa</Text>
                <CriterioCasa casa={pedido.casa} mudar={(casa) => mudarPedido({ casa })} />
              </View>
            ) : null}
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', columnGap: 20 }}>
              <Pressable role="button" onPress={() => router.push({ pathname: '/etapa/[n]', params: { n: '5', editar: '1' } })} style={s.toque}><Text style={s.ligacao}>{temDespensa ? 'Mudar o que tenho' : 'Marcar o que tenho em casa'}</Text></Pressable>
              {!lugar && !vagas && <Pressable role="button" onPress={() => router.push('/minha')} style={s.toque}><Text style={s.ligacao}>+ Receita minha</Text></Pressable>}
            </View>
            {recolha === 'a decorrer' && <Text style={s.suave}>A procurar mais receitas…</Text>}
          </View>
        }
        ListEmptyComponent={<Text style={s.texto}>{pedido.casa !== 'todas' ? 'Nenhuma receita se faz com o que marcou que tem em casa. Escolha outra opção acima para ver mais.' : soObjetivo && objetivos.length ? 'Nenhuma receita cumpre tudo o que pediu. Retire o visto acima para ver as outras, ou mude os objetivos.' : 'Nenhuma receita serve para as suas respostas. Experimente juntar utensílios ou retirar alguma restrição.'}</Text>}
        renderSectionHeader={({ section }) => (
          <Text role="heading" style={[s.titulo, { backgroundColor: cor.fundo, paddingVertical: 10 }]}>{section.titulo}</Text>
        )}
        renderItem={({ item: r, index }) => {
          const escolhida = !lugar && gostei.includes(r);
          const cartao = (
            <View style={[s.cartao, s.linha, { marginBottom: 10, padding: 12 }, escolhida && s.cartaoAtivo]}>
              <Link href={{ pathname: '/receita/[id]', params: { id: r.id, ...(lugar && { data: lugar.dia, refeicao: lugar.refeicao }), mesa: p.mesa ?? '' } }} asChild>
                <Pressable style={{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: 12 }}>
                  <Prato receita={r} />
                  <View style={{ flex: 1, gap: 2 }}>
                  <Text style={s.forte}>{r.nome}</Text>
                  <Text style={s.suave}>{[r.minha && 'Minha', r.minutos > 0 && `${r.minutos} min`, !r.outros?.length && Number.isFinite(preco(r)) && euros(preco(r))].filter(Boolean).join(' · ')}</Text>
                  {fiavel(r) && <Text style={s.suave}>{Math.round(kcalDe(r))} kcal · {Math.round(nutricao(r).proteina)} g prot.</Text>}
                  {trocas(r).length > 0 && <Text style={s.suave}>Com {trocas(r).join(', ')}</Text>}
                  {temDespensa && <Text numberOfLines={2} style={[s.suave, !falta(r).length && { color: cor.acento, fontWeight: '700' }]}>{falta(r).length ? `Falta: ${falta(r).join(', ')}` : 'Tem tudo em casa'}</Text>}
                  </View>
                </Pressable>
              </Link>
              {lugar ? (
                <Pressable role="button" aria-label={`Planear ${r.nome}`} onPress={() => planearLugar(r)} style={s.escolher}>
                  <Text style={{ color: cor.acento, fontWeight: '600' }}>Planear</Text>
                </Pressable>
              ) : (
                <Pulo valor={escolhida}><Pressable role="checkbox" aria-checked={escolhida} aria-label={`Escolher ${r.nome}`} onPress={() => alternarEscolha(r.id)} style={[s.escolher, escolhida && { backgroundColor: cor.acento }]}>
                  <Text style={{ color: escolhida ? cor.sobreAcento : cor.acento, fontWeight: '600' }}>{escolhida ? '✓ Escolhida' : 'Escolher'}</Text>
                </Pressable></Pulo>
              )}
            </View>
          );
          return Date.now() - abriu < 700 ? <Surgir ordem={Math.min(index, 7)}>{cartao}</Surgir> : cartao;
        }}
      />
      {!lugar && (
        <View style={[s.rodape, { paddingBottom: bottom + 16 }]}>
          {erro && !uteis.length ? (
            <Text role="alert" style={s.erro}>Escolha pelo menos uma refeição.</Text>
          ) : (
            <Text style={s.suave} aria-live="polite">
              {uteis.length === 1 ? '1 escolhida' : `${uteis.length} escolhidas`}
              {vagas && ` para ${vagas.length === 1 ? '1 refeição' : `${vagas.length} refeições`}`}
              {vagas && uteis.length > 0 && uteis.length < vagas.length && '. Algumas repetem-se'}.
              {vagas && uteis.length > 0 && semEscolha.length > 0 && ` Falta escolher para: ${semEscolha.join(', ')}.`}
            </Text>
          )}
          {vagas ? <Botao aoTocar={criar}>Criar plano</Botao> : <Botao aoTocar={() => router.push('/planear')}>Planear vários dias</Botao>}
        </View>
      )}
    </View>
  );
}
