import { useKeepAwake } from 'expo-keep-awake';
import { Redirect, Stack, useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Festa, Pulo, Surgir } from '../../animacoes';
import { temposDe } from '../../avisos';
import { Icone } from '../../desenhos';
import { useEstado } from '../../estado';
import { INGREDIENTES, nomePara } from '../../ingredientes';
import { doses, lerMesa } from '../../logica';
import { avisarEm, cancelar } from '../../notificacoes';
import { useTema } from '../../tema';
import { Botao, Caixas, quantidade } from '../../ui';

type Temporizador = { nome: string; fim: number; aviso: Promise<string | null> };

const relogio = (ms: number) => {
  const t = Math.max(0, Math.ceil(ms / 1000));
  return `${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')}`;
};
const duracao = (m: number) => (m % 60 ? `${m} min` : `${m / 60} h`);

export default function Cozinhar() {
  useKeepAwake();
  const { cor, s } = useTema();
  const router = useRouter();
  const { bottom } = useSafeAreaInsets();
  const { id, modo, mesa, porcoes } = useLocalSearchParams<{ id: string; modo?: string; mesa?: string; porcoes?: string }>();
  const { receita: procurar, pedido, mudarPedido } = useEstado();
  const receita = procurar(id);
  const passos = receita?.modos[Number(modo) || 0]?.passos ?? [];
  // 0 são os ingredientes; depois do último passo vem o fim.
  const [i, setI] = useState(0);
  const [tempos, setTempos] = useState<Temporizador[]>([]);
  const [agora, setAgora] = useState(Date.now);
  // Os que havia ao começar: ao desmarcar um, ele continua à vista.
  const [tinha] = useState(() => Object.keys(receita?.ingredientes ?? {}).filter((x) => pedido.despensa.includes(x)));

  const aContar = tempos.some((t) => t.fim > agora);
  useEffect(() => {
    if (!aContar) return;
    const relogioVivo = setInterval(() => setAgora(Date.now()), 500);
    return () => clearInterval(relogioVivo);
  }, [aContar]);

  if (!receita || !passos.length) return <Redirect href="/" />;
  const habitual = doses(lerMesa(mesa) ?? pedido);
  const n = Number(porcoes) || habitual;
  const comSobras = n > habitual;
  const fim = i > passos.length;
  const passo = passos[i - 1];

  function comecar(minutos: number) {
    const nome = `${receita!.nome}, passo ${i}`;
    setAgora(Date.now());
    setTempos([...tempos, { nome: `Passo ${i}`, fim: Date.now() + minutos * 60_000, aviso: avisarEm(minutos * 60, nome) }]);
  }
  function parar(t: Temporizador) {
    t.aviso.then((a) => a && cancelar(a));
    setTempos(tempos.filter((x) => x !== t));
  }

  return (
    <View style={{ flex: 1 }}>
      <Stack.Screen options={{ title: receita.nome }} />
      <View style={s.progresso} role="progressbar" aria-label={`Passo ${Math.min(i, passos.length)} de ${passos.length}`} aria-valuenow={Math.min(i, passos.length)} aria-valuemin={0} aria-valuemax={passos.length}>
        {passos.map((_, k) => <View key={k} style={[s.troco, k < i && { backgroundColor: cor.acento }]} />)}
      </View>
      {tempos.length > 0 && (
        <View style={[s.progresso, { flexWrap: 'wrap', paddingTop: 12 }]}>
          {tempos.map((t) => {
            const pronto = t.fim <= agora;
            return (
              <Pulo key={t.fim} valor={pronto}>
                <Pressable role="button" aria-label={`${t.nome}: ${pronto ? 'pronto. Fechar' : `faltam ${relogio(t.fim - agora)}. Parar`}`} onPress={() => parar(t)} style={[s.caixa, { backgroundColor: pronto ? cor.laranja : cor.laranjaClaro, borderColor: cor.laranja }]}>
                  <Icone nome="relogio" cor={pronto ? '#2B2A20' : cor.texto} tamanho={20} />
                  <Text aria-live={pronto ? 'assertive' : 'off'} style={[s.forte, pronto && { color: '#2B2A20' }]}>{t.nome}: {pronto ? 'pronto!' : relogio(t.fim - agora)}  ✕</Text>
                </Pressable>
              </Pulo>
            );
          })}
        </View>
      )}
      <ScrollView contentContainerStyle={[s.pagina, { flexGrow: 1, justifyContent: 'center' }]}>
        <Surgir key={i} style={{ gap: 20 }}>
          {i === 0 && (
            <>
              <Text role="heading" style={s.pergunta}>Junte os ingredientes</Text>
              <View style={{ gap: 10 }}>
                {Object.entries(receita.ingredientes).map(([ing, q]) => (
                  <View key={ing} style={s.linha}>
                    <Text style={[s.texto, { fontSize: 20, lineHeight: 28 }]}>{nomePara(ing, (lerMesa(mesa) ?? pedido).restricoes)}</Text>
                    <Text style={[s.forte, { fontSize: 20, lineHeight: 28 }]}>{q ? quantidade(q * n, INGREDIENTES[ing].unidade) : 'a gosto'}</Text>
                  </View>
                ))}
                {receita.outros?.map((o) => <Text key={o} style={[s.texto, { fontSize: 20, lineHeight: 28 }]}>{o} (para {receita.pessoas})</Text>)}
              </View>
              {!receita.minha && <Text style={s.suave}>Tenha também sal, pimenta e azeite.</Text>}
              {comSobras && <Text style={s.suave}>As quantidades incluem as sobras.</Text>}
              <Text style={s.suave}>O ecrã fica ligado enquanto cozinha.</Text>
            </>
          )}
          {passo && (
            <>
              <Text style={s.ligacao}>Passo {i} de {passos.length}</Text>
              <Text role="heading" style={[s.texto, { fontSize: 28, lineHeight: 40, fontWeight: '600' }]}>{passo}</Text>
              {temposDe(passo).map((m, k) => <Botao key={k} secundario aoTocar={() => comecar(m)}>{`Contar ${duracao(m)}`}</Botao>)}
            </>
          )}
          {fim && (
            <>
              <Text role="heading" style={s.pergunta}>Bom apetite!</Text>
              {comSobras && <Text style={s.texto}>Deixe arrefecer as sobras e guarde-as tapadas no frigorífico dentro de 2 horas.</Text>}
              {tinha.length > 0 && (
                <View style={s.seccao}>
                  <Text style={s.texto}>Desmarque o que acabou em casa:</Text>
                  <Caixas opcoes={Object.fromEntries(tinha.map((x) => [x, INGREDIENTES[x].nome]))} escolhidas={pedido.despensa} mudar={(despensa) => mudarPedido({ despensa })} />
                </View>
              )}
            </>
          )}
        </Surgir>
      </ScrollView>
      <View style={[s.rodape, { flexDirection: 'row', paddingBottom: bottom + 16 }]}>
        {i > 0 && <View style={{ flex: 1 }}><Botao secundario aoTocar={() => setI(i - 1)}>Anterior</Botao></View>}
        <View style={{ flex: 2 }}><Botao aoTocar={() => (fim ? router.back() : setI(i + 1))}>{fim ? 'Terminar' : i === 0 ? 'Começar' : i === passos.length ? 'Está pronto' : 'Seguinte'}</Botao></View>
      </View>
      {fim && <Festa />}
    </View>
  );
}
