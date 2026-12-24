import { useRouter } from 'expo-router';
import { useState } from 'react';
import { ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Calendario } from '../calendario';
import { porExtenso } from '../datas';
import { useEstado } from '../estado';
import { REFEICOES, type Refeicao } from '../receitas';
import { useTema } from '../tema';
import { Botao, Caixas } from '../ui';

export default function Nova() {
  const { s } = useTema();
  const router = useRouter();
  const { bottom } = useSafeAreaInsets();
  const { hoje, entre, pedido } = useEstado();
  const [data, setData] = useState(hoje);
  const [refeicao, setRefeicao] = useState((pedido.refeicoes.at(-1) ?? 'jantar') as Refeicao);
  const atual = entre(data, data).find((v) => v.refeicao === refeicao);

  return (
    <View style={{ flex: 1 }}>
      <ScrollView contentContainerStyle={s.pagina}>
        <View style={s.seccao}>
          <Text role="heading" style={s.titulo}>Em que dia?</Text>
          <Calendario minimo={hoje} selecionado={(d) => d === data} aoTocar={setData} />
        </View>
        <View style={s.seccao}>
          <Text role="heading" style={s.titulo}>Que refeição?</Text>
          <Caixas opcoes={REFEICOES} uma escolhidas={[refeicao]} mudar={([m]) => setRefeicao(m as Refeicao)} />
        </View>
      </ScrollView>
      <View style={[s.rodape, { paddingBottom: bottom + 16 }]}>
        <Text style={s.suave} aria-live="polite">{REFEICOES[refeicao]}, {porExtenso(data).toLowerCase()}.{atual && ` Vai substituir: ${atual.r?.nome ?? 'a refeição que lá está'}.`}</Text>
        <Botao aoTocar={() => router.push({ pathname: '/mesa', params: { data, refeicao } })}>Seguinte</Botao>
      </View>
    </View>
  );
}
