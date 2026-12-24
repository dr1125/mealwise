import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import { openBrowserAsync } from 'expo-web-browser';
import { useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Surgir } from '../../animacoes';
import { diaEMes, eData } from '../../datas';
import { Foto } from '../../desenhos';
import { useEstado } from '../../estado';
import { INGREDIENTES, RESTRICOES } from '../../ingredientes';
import { doses, lerMesa, restricoesDe, temEquipamento } from '../../logica';
import { quemCome } from '../../mesa';
import { fiavel, kcalDe, nutricao, OBJETIVOS, objetivosDe, SAUDE } from '../../nutricao';
import { EQUIPAMENTO, REFEICOES, type Modo, type Refeicao } from '../../receitas';
import { useTema } from '../../tema';
import { Botao, quantidade } from '../../ui';

const nomeModo = (m: Modo) => m.precisa.map((e) => EQUIPAMENTO[e]).join(' + ') || 'Sem cozinhar';

const quantia = (n: number) => n.toFixed(1).replace('.', ',');

export default function DetalheReceita() {
  const { cor, s } = useTema();
  const router = useRouter();
  // Com data e refeição, a pessoa veio escolher uma receita para esse lugar do calendário.
  // `mesa`: quem come, se não for o das definições. `porcoes`: doses a cozinhar, com as das sobras.
  const { id, data, refeicao, mesa: textoMesa, porcoes } = useLocalSearchParams<{ id: string; data?: string; refeicao?: Refeicao; mesa?: string; porcoes?: string }>();
  const { bottom } = useSafeAreaInsets();
  const { pedido, receita: procurar, ideiasPara, alternarEscolha, marcar } = useEstado();
  const mesa = lerMesa(textoMesa);
  const { permitidas, gostei } = ideiasPara(mesa);
  const [aberto, setAberto] = useState(0);
  const receita = procurar(id);
  if (!receita) return <Text style={[s.texto, { padding: 20 }]}>Esta receita não está disponível.</Text>;

  const tem = (m: Modo) => temEquipamento(m.precisa, pedido.equipamento);
  // As variantes que a pessoa consegue fazer aparecem primeiro.
  const modos = [...receita.modos].sort((a, b) => Number(tem(b)) - Number(tem(a)));
  const modo = modos[aberto] ?? modos[0];
  const contem = restricoesDe(receita, INGREDIENTES).map((r) => RESTRICOES[r].toLowerCase());
  const n = Number(porcoes) || doses(mesa ?? pedido);
  const comSobras = n > doses(mesa ?? pedido);
  const nutri = nutricao(receita);
  const valores = [['kcal', kcalDe(receita)], ['proteína', nutri.proteina], ['hidratos', nutri.hidratos], ['gordura', nutri.gordura], ['fibra', nutri.fibra]] as const;
  const escolhida = gostei.includes(receita);
  const cuidados = (mesa ?? pedido).objetivos.filter((o) => o in SAUDE);

  return (
    <View style={{ flex: 1 }}>
    <ScrollView contentContainerStyle={s.pagina}>
      <Stack.Screen options={{ title: 'Receita' }} />
      <Surgir style={{ alignItems: 'center', gap: 12 }}>
        <Foto key={receita.id} receita={receita} />
        <Text role="heading" style={[s.pergunta, { fontSize: 25, lineHeight: 32, textAlign: 'center' }]}>{receita.nome}</Text>
        {receita.minutos > 0 && <Text style={s.texto}>{receita.minutos} min</Text>}
        {fiavel(receita) && (
          <View style={[s.caixas, { justifyContent: 'center' }]}>
            {objetivosDe(receita).filter((o) => !(o in SAUDE) || cuidados.includes(o)).map((o) => <View key={o} style={s.selo}><Text style={{ color: cor.texto, fontSize: 13, fontWeight: '600' }}>{OBJETIVOS[o]}</Text></View>)}
          </View>
        )}
      </Surgir>

      <View style={s.seccao}>
        {fiavel(receita) ? (
          <>
            <Text role="heading" style={s.titulo}>Por dose de adulto</Text>
            <View style={[s.cartao, s.linha, { gap: 4, paddingHorizontal: 8 }]}>
              {valores.map(([nome, v]) => (
                <View key={nome} style={{ flex: 1, alignItems: 'center' }}>
                  <Text style={s.preco}>{Math.round(v)}{nome !== 'kcal' && ' g'}</Text>
                  <Text style={[s.suave, { fontSize: 12 }]}>{nome}</Text>
                </View>
              ))}
            </View>
            <Text style={s.suave}>Valores aproximados, calculados pelos ingredientes.</Text>
            {cuidados.length > 0 && <Text style={s.texto}>Gordura saturada: {quantia(nutri.saturada)} g. Sal que já vem nos ingredientes: {quantia(nutri.sal)} g.{cuidados.includes('tensao') && ' Para a tensão alta, cozinhe sem juntar sal, mesmo que os passos o refiram.'}</Text>}
          </>
        ) : (
          <Text style={s.suave}>Não há valores nutricionais fiáveis para esta receita.</Text>
        )}
        <Text style={s.suave}>{contem.length ? `Contém ou pode conter: ${contem.join(', ')}. ` : ''}Confirme sempre os rótulos: podem existir vestígios.</Text>
      </View>

      <View style={s.seccao}>
        <Text role="heading" style={s.titulo}>Ingredientes</Text>
        <Text style={s.suave}>Para {quemCome(mesa ?? pedido)}.</Text>
        {Object.entries(receita.ingredientes).map(([ing, q]) => (
          <View key={ing} style={s.linha}>
            <Text style={s.texto}>{INGREDIENTES[ing].nome}</Text>
            <Text style={s.suave}>{q ? quantidade(q * n, INGREDIENTES[ing].unidade) : 'a gosto'}</Text>
          </View>
        ))}
        {receita.outros?.map((o) => <Text key={o} style={s.texto}>{o}</Text>)}
        {receita.outros && receita.outros.length > 0 && <Text style={s.suave}>Os ingredientes sem quantidade ao lado estão como os escreveu, para {receita.pessoas} {receita.pessoas === 1 ? 'pessoa' : 'pessoas'}.</Text>}
        {comSobras && <Text style={s.suave}>As quantidades incluem as sobras.</Text>}
        {!receita.url && !receita.minha && <Text style={s.suave}>Tenha também sal, pimenta e azeite.</Text>}
      </View>

      <View style={s.seccao}>
        <Text role="heading" style={s.titulo}>Preparação</Text>
        {modos.length > 1 ? (
          <View role="tablist" style={s.separadores}>
            {modos.map((m, i) => (
              <Pressable key={nomeModo(m)} role="tab" aria-selected={m === modo} onPress={() => setAberto(i)} style={[s.separador, m === modo && s.separadorAtivo]}>
                <Text style={[s.suave, m === modo && s.separadorTextoAtivo]}>{nomeModo(m)}</Text>
              </Pressable>
            ))}
          </View>
        ) : (
          (!receita.minha || modo.precisa.length > 0) && <Text style={s.suave}>{nomeModo(modo)}</Text>
        )}
        {!tem(modo) && <Text style={s.suave}>Não indicou que tem: {modo.precisa.filter((e) => !pedido.equipamento.includes(e)).map((e) => EQUIPAMENTO[e].toLowerCase()).join(', ')}.</Text>}
        {receita.url ? (
          <Botao aoTocar={() => openBrowserAsync(receita.url!)}>Ver preparação no Pingo Doce</Botao>
        ) : (
          <>
            {modo.passos.map((p, i) => <Text key={i} style={s.texto}>{i + 1}. {p}</Text>)}
            <Botao secundario aoTocar={() => router.push({ pathname: '/cozinhar/[id]', params: { id: receita.id, modo: String(receita.modos.indexOf(modo)), mesa: textoMesa ?? '', porcoes: String(n) } })}>Cozinhar passo a passo</Botao>
          </>
        )}
      </View>
      {receita.minha && <Botao secundario aoTocar={() => router.push({ pathname: '/minha', params: { id: receita.id } })}>Editar receita</Botao>}
      {!permitidas.includes(receita) && <Text style={s.suave}>Não aparece nas ideias: não respeita as intolerâncias ou os utensílios indicados.</Text>}
    </ScrollView>
    {permitidas.includes(receita) && (
      <View style={[s.rodape, { paddingBottom: bottom + 16 }]}>
        {eData(data) && refeicao ? (
          <Botao
            aoTocar={() => {
              marcar({ dia: data, refeicao, receita: receita.id, mesa });
              if (router.canDismiss()) router.dismissAll();
              router.push({ pathname: '/dia/[data]', params: { data } });
            }}
          >
            {`Planear: ${REFEICOES[refeicao].toLowerCase()}, ${diaEMes(data)}`}
          </Botao>
        ) : (
          <Botao secundario={escolhida} aoTocar={() => alternarEscolha(receita.id)}>{escolhida ? 'Retirar das escolhidas' : 'Escolher esta refeição'}</Botao>
        )}
      </View>
    )}
    </View>
  );
}
