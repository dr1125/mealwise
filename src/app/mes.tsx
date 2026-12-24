import { Link, useRouter } from 'expo-router';
import { useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Encher, Surgir } from '../animacoes';
import { MESES, mudarMes, periodo } from '../datas';
import { useEstado } from '../estado';
import { useTema } from '../tema';
import { euros, NOME_CADEIA } from '../ui';

const soma = (ns: number[]) => ns.reduce((a, b) => a + b, 0);

export default function Mes() {
  const { cor, s } = useTema();
  const router = useRouter();
  const { bottom } = useSafeAreaInsets();
  const { hoje, mesDe, orcamento } = useEstado();
  const [mes, setMes] = useState(hoje.slice(0, 7));
  const semanas = mesDe(mes);
  const total = soma(semanas.map((x) => x.total));
  const comparar = soma(semanas.map((x) => x.diferenca));
  const casa = soma(semanas.map((x) => x.casa));
  const incompleto = semanas.some((x) => x.faltam);

  return (
    <ScrollView contentContainerStyle={[s.pagina, { paddingBottom: bottom + 24 }]}>
      <View style={s.linha}>
        <Pressable role="button" aria-label="Mês anterior" onPress={() => setMes(mudarMes(mes, -1))} style={s.botaoPequeno}><Text style={s.sinal}>‹</Text></Pressable>
        <Text role="heading" style={s.titulo}>{MESES[Number(mes.slice(5)) - 1]} de {mes.slice(0, 4)}</Text>
        <Pressable role="button" aria-label="Mês seguinte" onPress={() => setMes(mudarMes(mes, 1))} style={s.botaoPequeno}><Text style={s.sinal}>›</Text></Pressable>
      </View>
      {semanas.length ? (
        <>
          <Surgir key={mes} style={[s.cartao, { gap: 12, padding: 20 }]}>
            <Text style={s.suave}>Compras previstas para {soma(semanas.map((x) => x.refeicoes))} refeições</Text>
            <Text style={[s.pergunta, { color: cor.acento }]}>{euros(total)}</Text>
            {orcamento ? (
              <>
                <View style={{ height: 12, borderRadius: 6, backgroundColor: cor.linha, overflow: 'hidden' }}>
                  <Encher style={{ height: 12, borderRadius: 6, width: `${Math.min(100, (total / orcamento) * 100)}%`, backgroundColor: total > orcamento ? cor.erro : cor.acento }} />
                </View>
                <Text style={total > orcamento ? s.erro : s.texto}>{total > orcamento ? `Passa ${euros(total - orcamento)} do orçamento de ${euros(orcamento)}.` : `Sobram ${euros(orcamento - total)} do orçamento de ${euros(orcamento)}.`}</Text>
              </>
            ) : (
              <Link href={{ pathname: '/etapa/[n]', params: { n: '8', editar: '1' } }} style={s.ligacao}>Definir um orçamento mensal</Link>
            )}
          </Surgir>
          {comparar + casa > 0 && (
            <View style={s.seccao}>
              <Text role="heading" style={s.titulo}>Quanto poupa</Text>
              {comparar > 0 && <View style={[s.cartao, s.linha]}><Text style={[s.texto, { flex: 1 }]}>Escolher o supermercado mais barato, em vez do mais caro</Text><Text style={s.preco}>{euros(comparar)}</Text></View>}
              {casa > 0 && <View style={[s.cartao, s.linha]}><Text style={[s.texto, { flex: 1 }]}>Usar o que já tem em casa</Text><Text style={s.preco}>{euros(casa)}</Text></View>}
            </View>
          )}
          <View style={s.seccao}>
            <Text role="heading" style={s.titulo}>Semana a semana</Text>
            {semanas.map((x) => (
              <Pressable key={x.de} role="button" onPress={() => router.push({ pathname: '/plano', params: { de: x.de, ate: x.ate } })} style={[s.cartao, s.linha]}>
                  <View style={{ flex: 1 }}>
                    <Text style={s.forte}>{periodo(x.de, x.ate)}</Text>
                    <Text style={s.suave}>{x.refeicoes} {x.refeicoes === 1 ? 'refeição' : 'refeições'}{x.total > 0 && `, ${NOME_CADEIA[x.cadeia]}`}{x.faltam > 0 && ', com preços em falta'}</Text>
                  </View>
                  <Text style={s.preco}>{euros(x.total)}</Text>
                </Pressable>
            ))}
          </View>
        </>
      ) : <Text style={s.texto}>Não há refeições planeadas neste mês.</Text>}
      <Text style={s.suave}>É uma previsão com os preços de hoje, comprando uma vez por semana. Não é o que gastou na loja.{incompleto && ' Alguns ingredientes não têm preço, por isso o valor real será maior.'}</Text>
    </ScrollView>
  );
}
