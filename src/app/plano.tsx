import { Redirect, Stack, useLocalSearchParams, useRouter } from 'expo-router';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Festa, Surgir } from '../animacoes';
import { eData, periodo, porExtenso } from '../datas';
import { useEstado } from '../estado';
import { nomePara } from '../ingredientes';
import { compararCadeias, cuidadosDe, orcamentoPara } from '../logica';
import { quemCome } from '../mesa';
import { REFEICOES } from '../receitas';
import { useTema } from '../tema';
import { Botao, euros, NOME_CADEIA } from '../ui';

export default function Plano() {
  const { s } = useTema();
  const router = useRouter();
  const { bottom } = useSafeAreaInsets();
  const { de, ate, novo } = useLocalSearchParams<{ de: string; ate: string; novo?: string }>();
  const { entre, pedido, precosDe, comprasDe } = useEstado();
  if (!eData(de) || !eData(ate)) return <Redirect href="/" />;

  const plano = entre(de, ate);
  const receitas = plano.map((v) => v.r).filter((r) => r !== undefined);
  const [melhor] = compararCadeias(comprasDe(plano), precosDe(plano));
  const limite = orcamentoPara(pedido, receitas.length);

  return (
    <View style={{ flex: 1 }}>
    <ScrollView contentContainerStyle={[s.pagina, { gap: 14, paddingBottom: bottom + 24 }]}>
      <Stack.Screen options={{ title: periodo(de, ate) }} />
      {receitas.length > 0 && (
        <View style={[s.cartao, { gap: 10 }]}>
          <View style={s.linha}>
            <Text style={s.texto}>{receitas.length === 1 ? '1 refeição' : `${receitas.length} refeições`}, {melhor.compras.length ? `compras no ${NOME_CADEIA[melhor.cadeia]}` : 'sem compras a fazer'}</Text>
            <Text style={s.preco}>{euros(melhor.total)}</Text>
          </View>
          {melhor.faltam.length > 0 && <Text style={s.suave}>Nenhuma cadeia tem todos os preços: faltam {melhor.faltam.map((id) => nomePara(id, cuidadosDe(plano, pedido)[id]).toLowerCase()).join(', ')}.</Text>}
          {limite !== null && (
            <Text style={melhor.total <= limite ? s.suave : s.erro}>
              {melhor.total <= limite ? `Dentro do orçamento para estas refeições: ${euros(limite)}.` : `Passa ${euros(melhor.total - limite)} do orçamento para estas refeições (${euros(limite)}). Experimente trocar por refeições mais baratas.`}
            </Text>
          )}
          <Botao aoTocar={() => router.push({ pathname: '/compras', params: { de, ate } })}>Comparar e ver lista de compras</Botao>
        </View>
      )}
      {!plano.length && <Text style={s.texto}>Não há refeições planeadas nestes dias.</Text>}
      {[...new Set(plano.map((v) => v.dia))].map((dia, i) => (
        <Surgir key={dia} ordem={Math.min(i, 8)}>
        <Pressable role="button" onPress={() => router.push({ pathname: '/dia/[data]', params: { data: dia } })} style={s.cartao}>
          <Text role="heading" style={[s.texto, { fontWeight: '700' }]}>{porExtenso(dia)}</Text>
          {plano.filter((v) => v.dia === dia).map((v) => (
            <Text key={v.refeicao} style={s.texto}><Text style={s.suave}>{REFEICOES[v.refeicao]}{v.sobraDe && ', sobras'}: </Text>{v.r?.nome ?? 'escolha outra, esta já não serve'}{v.mesa && <Text style={s.suave}> (para {quemCome(v.mesa)})</Text>}</Text>
          ))}
        </Pressable>
        </Surgir>
      ))}
      <Botao secundario aoTocar={() => router.dismissTo('/')}>Ir para o início</Botao>
    </ScrollView>
    {novo && <Festa />}
    </View>
  );
}
