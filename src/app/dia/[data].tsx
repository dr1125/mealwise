import { Link, Redirect, Stack, useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { eData, porExtenso, somarDias } from '../../datas';
import { useEstado } from '../../estado';
import { Prato } from '../../desenhos';
import { chaveVaga, doses } from '../../logica';
import { resumoDaMesa } from '../../mesa';
import { REFEICOES, type Refeicao } from '../../receitas';
import { useTema } from '../../tema';
import { Botao } from '../../ui';

type NoDia = ReturnType<ReturnType<typeof useEstado>['entre']>[number];

/** Cozinhar o dobro e comer o resto no dia seguinte. */
function Dobrar({ v }: { v: NoDia }) {
  const { s } = useTema();
  const { entre, marcar } = useEstado();
  const [aberto, setAberto] = useState(false);
  const amanha = somarDias(v.dia, 1);
  const la = entre(amanha, amanha);
  const sobra = la.find((x) => x.sobraDe === chaveVaga(v));
  if (sobra) return <Text style={s.suave}>A dobrar: sobra para {REFEICOES[sobra.refeicao].toLowerCase()} do dia seguinte.</Text>;
  if (!aberto) return <Pressable role="button" onPress={() => setAberto(true)} style={s.toque}><Text style={s.ligacao}>Fazer a dobrar</Text></Pressable>;
  return (
    <View style={{ gap: 8 }}>
      <Text style={s.suave}>Comer as sobras no dia seguinte, ao:</Text>
      <View style={s.caixas}>
        {v.r!.refeicoes.map((m) => {
          const ocupada = la.find((x) => x.refeicao === m);
          return (
            <Pressable key={m} role="button" onPress={() => marcar({ dia: amanha, refeicao: m, receita: v.receita, sobraDe: chaveVaga(v), mesa: v.mesa })} style={s.caixa}>
              <Text style={s.texto}>{REFEICOES[m]}{ocupada && ` (troca ${ocupada.r?.nome ?? 'a que lá está'})`}</Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

export default function Dia() {
  const { s } = useTema();
  const router = useRouter();
  const { bottom } = useSafeAreaInsets();
  const { data } = useLocalSearchParams<{ data: string }>();
  const { entre, retirar, pedido } = useEstado();
  if (!eData(data)) return <Redirect href="/" />;
  const refeicoes = entre(data, data);
  const amanha = entre(somarDias(data, 1), somarDias(data, 1));

  return (
    <ScrollView contentContainerStyle={[s.pagina, { gap: 14, paddingBottom: bottom + 24 }]}>
      <Stack.Screen options={{ title: porExtenso(data) }} />
      {!refeicoes.length && <Text style={s.texto}>Ainda não há refeições neste dia.</Text>}
      {(Object.keys(REFEICOES) as Refeicao[]).map((m) => {
        const v = refeicoes.find((x) => x.refeicao === m);
        const nome = REFEICOES[m].toLowerCase();
        const escolher = () => router.push({ pathname: '/mesa', params: { data, refeicao: m } });
        return (
          <View key={m} style={s.cartao}>
            <Text style={s.suave}>{REFEICOES[m]}{v?.sobraDe && ' · sobras de ontem, só aquecer'}{v?.r && !v.sobraDe && v.r.minutos > 0 && ` · ${v.r.minutos} min`}</Text>
            {v?.r && (
              <Link href={{ pathname: '/receita/[id]', params: { id: v.r.id, mesa: v.mesa ? JSON.stringify(v.mesa) : '', porcoes: String([v, ...amanha.filter((x) => x.sobraDe === chaveVaga(v))].reduce((t, x) => t + doses(x.mesa ?? pedido), 0)) } }} asChild>
                <Pressable style={{ ...s.linha, ...s.toque, justifyContent: 'flex-start' }}><Prato receita={v.r} /><Text style={[s.forte, { fontSize: 18 }]}>{v.r.nome}</Text></Pressable>
              </Link>
            )}
            {v && !v.r && <Text style={s.erro}>A receita que estava aqui já não serve para quem vai comer.</Text>}
            {v && (
              <View style={s.linha}>
                <Text style={[s.suave, { flex: 1 }]}>{resumoDaMesa({ ...pedido, ...v.mesa })}</Text>
                <Pressable role="button" aria-label={`Mudar para quem é ${nome}`} onPress={() => router.push({ pathname: '/mesa', params: { data, refeicao: m, mudar: '1' } })} style={s.toque}><Text style={s.ligacao}>Mudar</Text></Pressable>
              </View>
            )}
            {v?.r && !v.sobraDe && <Dobrar v={v} />}
            <View style={{ flexDirection: 'row', gap: 20 }}>
              <Pressable role="button" aria-label={v ? `Trocar ${nome}` : `Adicionar ${nome}`} onPress={escolher} style={s.toque}>
                <Text style={s.ligacao}>{v ? 'Trocar' : 'Adicionar'}</Text>
              </Pressable>
              {v && (
                <Pressable role="button" aria-label={`Retirar ${nome}`} onPress={() => retirar(v)} style={s.toque}>
                  <Text style={s.ligacao}>Retirar</Text>
                </Pressable>
              )}
            </View>
          </View>
        );
      })}
      {refeicoes.some((v) => v.r) && <Botao secundario aoTocar={() => router.push({ pathname: '/compras', params: { de: data, ate: data } })}>Lista de compras deste dia</Botao>}
    </ScrollView>
  );
}
