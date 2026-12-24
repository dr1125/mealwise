import { useLocalSearchParams, useRouter } from 'expo-router';
import { useState, type ReactNode } from 'react';
import { ScrollView, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Despensa } from '../../despensa';
import { Encher, Surgir } from '../../animacoes';
import { Logotipo } from '../../desenhos';
import { Cozinha } from '../../cozinha';
import { useEstado } from '../../estado';
import { lerOrcamento, type Pedido } from '../../logica';
import { erroDosObjetivos, Objetivos, Pessoas, Restricoes } from '../../mesa';
import { REFEICOES } from '../../receitas';
import { useTema } from '../../tema';
import { Botao, Caixas, DIAS, euros } from '../../ui';

type Etapa = { pergunta: string; ajuda?: string; Corpo: (props: { p: Pedido; mudar: (m: Partial<Pedido>) => void }) => ReactNode; erro?: (p: Pedido) => string | false };

const ordenar = (escolhidas: string[], todas: object) => Object.keys(todas).filter((k) => escolhidas.includes(k));

const ETAPAS: Etapa[] = [
  {
    pergunta: 'Quem costuma comer?',
    ajuda: 'Pode mudar sempre que planear uma refeição.',
    Corpo: Pessoas,
  },
  {
    pergunta: 'Há alguma coisa que não possam comer?',
    ajuda: 'Se não houver, avance.',
    Corpo: Restricoes,
  },
  {
    pergunta: 'Tem algum objetivo ou cuidado de saúde?',
    ajuda: 'Opcional. As ideias mostram só o que cumpre tudo o que marcar.',
    Corpo: Objetivos,
    erro: erroDosObjetivos,
  },
  {
    pergunta: 'O que tem na cozinha?',
    ajuda: 'Toque em cada utensílio que tem.',
    Corpo: ({ p, mudar }) => <Cozinha escolhidos={p.equipamento} mudar={(equipamento) => mudar({ equipamento })} />,
    erro: (p) => p.equipamento.length === 0 && 'Escolha pelo menos um utensílio.',
  },
  {
    pergunta: 'O que tem em casa?',
    ajuda: 'Opcional. O que marcar sai da lista de compras, e pode ver só receitas que se fazem com isso.',
    Corpo: ({ p, mudar }) => <Despensa p={p} mudar={mudar} />,
    erro: (p) => p.casa !== 'todas' && !p.despensa.length && 'Marque o que tem em casa, ou escolha «Todas».',
  },
  {
    pergunta: 'Que dias costuma planear?',
    Corpo: ({ p, mudar }) => <Caixas opcoes={DIAS} escolhidas={p.dias} mudar={(dias) => mudar({ dias: ordenar(dias, DIAS) })} />,
    erro: (p) => p.dias.length === 0 && 'Escolha pelo menos um dia.',
  },
  {
    pergunta: 'Que refeições costuma planear?',
    Corpo: ({ p, mudar }) => <Caixas opcoes={REFEICOES} escolhidas={p.refeicoes} mudar={(refeicoes) => mudar({ refeicoes: ordenar(refeicoes, REFEICOES) })} />,
    erro: (p) => p.refeicoes.length === 0 && 'Escolha pelo menos uma refeição.',
  },
  {
    pergunta: 'Qual é o orçamento mensal?',
    ajuda: 'Opcional, só para as refeições que escolheu.',
    Corpo: function Corpo({ p, mudar }) {
      const { cor, s } = useTema();
      const mensal = lerOrcamento(p.orcamento);
      return (
        <View style={{ gap: 10 }}>
          <TextInput aria-label="Orçamento mensal em euros" style={s.campo} value={p.orcamento} onChangeText={(orcamento) => mudar({ orcamento })} keyboardType="decimal-pad" placeholder="Por exemplo, 250" placeholderTextColor={cor.suave} />
          {mensal !== null && !Number.isNaN(mensal) && <Text style={s.suave}>São cerca de {euros((mensal * 12) / 52)} por semana.</Text>}
        </View>
      );
    },
    erro: (p) => Number.isNaN(lerOrcamento(p.orcamento)) && 'Escreva um valor em euros, por exemplo 250.',
  },
];

export default function PaginaEtapa() {
  const { cor, s } = useTema();
  // Com `editar`, a pessoa veio das definições mudar só esta resposta.
  const { n, editar } = useLocalSearchParams<{ n: string; editar?: string }>();
  const router = useRouter();
  const { bottom } = useSafeAreaInsets();
  const { pedido, mudarPedido, acabarPerguntas } = useEstado();
  const [erro, setErro] = useState('');
  const i = Math.min(ETAPAS.length, Math.max(1, Math.trunc(Number(n)) || 1));
  const etapa = ETAPAS[i - 1];

  function avancar() {
    const problema = etapa.erro?.(pedido);
    setErro(problema || '');
    if (problema) return;
    if (editar) return router.canGoBack() ? router.back() : router.replace('/definicoes');
    if (i < ETAPAS.length) return router.push({ pathname: '/etapa/[n]', params: { n: String(i + 1) } });
    acabarPerguntas();
    if (router.canDismiss()) router.dismissAll();
    router.replace('/');
  }

  return (
    <View style={{ flex: 1 }}>
      {!editar && <View style={s.progresso} role="progressbar" aria-label={`Pergunta ${i} de ${ETAPAS.length}`} aria-valuenow={i} aria-valuemin={1} aria-valuemax={ETAPAS.length}>
        {ETAPAS.map((_, k) => <View key={k} style={[s.troco, { overflow: 'hidden' }]}>{k < i - 1 ? <View style={{ flex: 1, backgroundColor: cor.acento }} /> : k === i - 1 && <Encher style={{ flex: 1, backgroundColor: cor.acento }} />}</View>)}
      </View>}
      <ScrollView automaticallyAdjustKeyboardInsets keyboardShouldPersistTaps="handled" contentContainerStyle={[s.pagina, { gap: 20 }]}>
        {i === 1 && !editar && <Surgir><Logotipo /></Surgir>}
        <Surgir style={{ gap: 6 }}>
          <Text role="heading" style={s.pergunta}>{etapa.pergunta}</Text>
          {etapa.ajuda && <Text style={s.suave}>{etapa.ajuda}</Text>}
        </Surgir>
        <Surgir ordem={2}><etapa.Corpo p={pedido} mudar={mudarPedido} /></Surgir>
      </ScrollView>
      <View style={[s.rodape, { paddingBottom: bottom + 16 }]}>
        {erro !== '' && <Text role="alert" style={s.erro}>{erro}</Text>}
        <Botao aoTocar={avancar}>{editar ? 'Guardar' : i < ETAPAS.length ? 'Seguinte' : 'Concluir'}</Botao>
      </View>
    </View>
  );
}
