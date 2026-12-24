import { Redirect, Stack, useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { diaEMes, eData, periodo } from '../datas';
import { useEstado } from '../estado';
import { mesaPropria, type Mesa } from '../logica';
import { erroDosObjetivos, Objetivos, Pessoas, RestricoesCurtas } from '../mesa';
import { REFEICOES, type Refeicao } from '../receitas';
import { useTema } from '../tema';
import { Botao } from '../ui';

/** Pergunta quem come antes de escolher receitas. Com `mudar`, altera só uma refeição já planeada. */
export default function PaginaMesa() {
  const { s } = useTema();
  const router = useRouter();
  const { bottom } = useSafeAreaInsets();
  const params = useLocalSearchParams<{ data?: string; refeicao?: Refeicao; de?: string; ate?: string; mudar?: string }>();
  const { data, refeicao, de, ate, mudar: soMudar } = params;
  const { pedido, agenda, marcar } = useEstado();
  const definicoes: Mesa = { adultos: pedido.adultos, criancas: pedido.criancas, restricoes: pedido.restricoes, objetivos: pedido.objetivos };
  const atual = agenda.find((v) => v.dia === data && v.refeicao === refeicao);
  const [mesa, setMesa] = useState<Mesa>(atual?.mesa ?? definicoes);
  // Muda ao repor, para a lista curta de restrições voltar ao início.
  const [versao, setVersao] = useState(0);
  const [erro, setErro] = useState('');
  const mudar = (m: Partial<Mesa>) => {
    setErro('');
    setMesa({ ...mesa, ...m });
  };
  const propria = mesaPropria(mesa, pedido);
  if (soMudar ? !atual : !(eData(data) && refeicao) && !(eData(de) && eData(ate))) return <Redirect href="/" />;

  function avancar() {
    const problema = erroDosObjetivos(mesa);
    if (problema) return setErro(problema);
    if (soMudar) {
      marcar({ ...atual!, mesa: propria });
      return router.back();
    }
    router.push({ pathname: '/escolher', params: { ...params, mesa: propria ? JSON.stringify(propria) : '' } });
  }

  return (
    <View style={{ flex: 1 }}>
      <Stack.Screen options={{ title: eData(data) && refeicao ? `${REFEICOES[refeicao]}, ${diaEMes(data)}` : periodo(de!, ate!) }} />
      <ScrollView contentContainerStyle={s.pagina}>
        <View style={{ gap: 6 }}>
          <Text role="heading" style={s.pergunta}>Para quem é?</Text>
          <Text style={s.suave}>{propria ? 'O que mudou aqui vale só para o que está a planear. As Definições ficam iguais.' : 'Está como nas suas Definições. Mude o que for diferente desta vez.'}</Text>
          {propria && <View style={{ marginTop: 6 }}><Botao secundario aoTocar={() => { setErro(''); setMesa(definicoes); setVersao(versao + 1); }}>Usar as minhas Definições</Botao></View>}
        </View>
        <View style={s.seccao}>
          <Text role="heading" style={s.titulo}>Quem vai comer?</Text>
          <Pessoas p={mesa} mudar={mudar} />
        </View>
        <View style={s.seccao}>
          <Text role="heading" style={s.titulo}>O que não podem comer?</Text>
          <RestricoesCurtas key={versao} p={mesa} mudar={mudar} />
        </View>
        <View style={s.seccao}>
          <Text role="heading" style={s.titulo}>Dieta ou objetivo</Text>
          <Objetivos p={mesa} mudar={mudar} />
        </View>
      </ScrollView>
      <View style={[s.rodape, { paddingBottom: bottom + 16 }]}>
        {erro !== '' && <Text role="alert" style={s.erro}>{erro}</Text>}
        <Botao aoTocar={avancar}>{soMudar ? 'Guardar' : 'Ver receitas'}</Botao>
      </View>
    </View>
  );
}
