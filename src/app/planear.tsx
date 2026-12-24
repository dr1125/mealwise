import { useRouter } from 'expo-router';
import { useState } from 'react';
import { ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Calendario } from '../calendario';
import { diaDaSemana, intervalo, periodo, somarDias } from '../datas';
import { useEstado } from '../estado';
import { vagasDoPeriodo } from '../logica';
import { REFEICOES } from '../receitas';
import { useTema } from '../tema';
import { Botao, Caixas, DIAS } from '../ui';

const MAXIMO = 31;

export default function Planear() {
  const { s } = useTema();
  const router = useRouter();
  const { bottom } = useSafeAreaInsets();
  const { hoje, agenda, pedido } = useEstado();
  const [de, setDe] = useState<string | null>(null);
  const [ate, setAte] = useState<string | null>(null);
  const [dias, setDias] = useState(Object.keys(DIAS));
  const [refeicoes, setRefeicoes] = useState(pedido.refeicoes);
  const [substituir, setSubstituir] = useState(false);
  const [erro, setErro] = useState('');

  const fim = ate ?? de;
  const todas = de && fim ? vagasDoPeriodo(de, fim, dias, Object.keys(REFEICOES).filter((m) => refeicoes.includes(m))) : [];
  const ocupadas = todas.filter((v) => agenda.some((a) => a.dia === v.dia && a.refeicao === v.refeicao)).length;
  const total = substituir ? todas.length : todas.length - ocupadas;

  function tocar(dia: string) {
    setErro('');
    if (!de || ate) {
      setDe(dia);
      setAte(null);
      return;
    }
    const [a, b] = dia < de ? [dia, de] : [de, dia];
    if (b > somarDias(a, MAXIMO - 1)) return setErro(`Planeie até ${MAXIMO} dias de cada vez.`);
    setDe(a);
    setAte(b);
  }
  function avancar() {
    if (!de || !fim) return setErro('Toque no primeiro e no último dia.');
    if (!total) return setErro(ocupadas ? 'Estes dias já estão todos planeados. Marque «Substituir» para os refazer.' : 'Escolha dias e refeições dentro destas datas.');
    setErro('');
    router.push({ pathname: '/mesa', params: { de, ate: fim, dias: dias.join(), refeicoes: refeicoes.join(), substituir: substituir ? '1' : '' } });
  }

  // Só interessam os dias da semana que existem no período.
  const existentes = de && fim ? new Set(intervalo(de, fim).map(diaDaSemana)) : null;
  const opcoesDias = Object.fromEntries(Object.entries(DIAS).filter(([d]) => !existentes || existentes.has(d)));

  return (
    <View style={{ flex: 1 }}>
      <ScrollView contentContainerStyle={s.pagina}>
        <View style={s.seccao}>
          <Text role="heading" style={s.titulo}>De que dia a que dia?</Text>
          <Text style={s.suave}>Toque no primeiro dia e depois no último.</Text>
          <Calendario minimo={hoje} selecionado={(d) => de !== null && fim !== null && d >= de && d <= fim && (d === de || d === fim || dias.includes(diaDaSemana(d)))} aoTocar={tocar} />
        </View>
        <View style={s.seccao}>
          <Text role="heading" style={s.titulo}>Em que dias da semana?</Text>
          <Text style={s.suave}>Retire os que não quer planear.</Text>
          <Caixas opcoes={opcoesDias} escolhidas={dias} mudar={setDias} />
        </View>
        <View style={s.seccao}>
          <Text role="heading" style={s.titulo}>Que refeições?</Text>
          <Caixas opcoes={REFEICOES} escolhidas={refeicoes} mudar={setRefeicoes} />
        </View>
        {ocupadas > 0 && (
          <View style={s.seccao}>
            <Text style={s.texto}>{ocupadas === 1 ? 'Já há 1 refeição planeada nestes dias.' : `Já há ${ocupadas} refeições planeadas nestes dias.`} Sem marcar, ficam como estão.</Text>
            <Caixas opcoes={{ sim: 'Substituir as já planeadas' }} escolhidas={substituir ? ['sim'] : []} mudar={(v) => setSubstituir(v.length > 0)} />
          </View>
        )}
      </ScrollView>
      <View style={[s.rodape, { paddingBottom: bottom + 16 }]}>
        {erro !== '' ? <Text role="alert" style={s.erro}>{erro}</Text> : de && fim && <Text style={s.suave} aria-live="polite">{periodo(de, fim)}: {total === 1 ? '1 refeição' : `${total} refeições`} por planear.</Text>}
        <Botao aoTocar={avancar}>Seguinte</Botao>
      </View>
    </View>
  );
}
