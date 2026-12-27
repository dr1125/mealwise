import { uriDaFoto } from './fotominha';
import { openBrowserAsync } from 'expo-web-browser';
import { useState } from 'react';
import { Animated, Image, Platform, Text, View } from 'react-native';
import Svg, { Circle, Path } from 'react-native-svg';
import { fotoDe } from './fotos';
import type { Receita } from './receitas';
import { useTema } from './tema';

// Cor de cada ingrediente no prato desenhado. Os que faltam (alho, ervas, especiarias) não se veem.
const CORES: Record<string, string> = Object.fromEntries(
  Object.entries({
    '#F3E3B3': 'arroz cuscuz quinoa esparguete massafilo amidomilho farinha nabo couveflor',
    '#E9C46A': 'batata ananas queijoralado queijomozzarella massafolhada maca pera',
    '#F2D13D': 'ovos milhodoce limao banana manga',
    '#E98A3A': 'cenoura abobora batatadoce laranja salmao salmaofumado meloa',
    '#D9482F': 'tomate tomatefresco pimento chourico tomateseco morango framboesa melancia presunto',
    '#4E9A51': 'brocolos espinafres couve alface rucula agriao feijaoverde ervilhas grelos espargos curgete pepino lima kiwi chuchu',
    '#9CC069': 'abacate alhofrances uva azeitonas',
    '#8A4B32': 'carnepicada bifevaca feijao lentilhas castanha',
    '#C98B52': 'pao paoralado aveia grao noz amendoa caju avela girassol tamaras sultanas',
    '#E8B98A': 'frango pernafrango peru frangointeiro coelho lomboporco costeletaporco',
    '#F2A3A0': 'camarao fiambre bacon rabanete polvo atum bifeatum',
    '#F7F3E8': 'iogurte leite requeijao feta queijocreme natas pescada bacalhau lulas dourada ameijoa leitecoco',
    '#A79AC0': 'beterraba couveroxa mirtilo beringela',
    '#B79A7C': 'cogumelos cebola',
  }).flatMap(([c, ids]) => ids.split(' ').map((id) => [id, c])),
);

const LUGARES = [
  [[32, 32, 17]],
  [[25, 34, 13], [41, 29, 11]],
  [[24, 28, 12], [42, 29, 10], [33, 43, 9]],
  [[24, 26, 11], [42, 26, 9], [40, 42, 9], [24, 42, 7]],
];

/** Um prato com as cores dos ingredientes principais: cada receita tem o seu, sem usar fotografias de ninguém. */
export function Prato({ receita, tamanho = 56 }: { receita: Receita; tamanho?: number }) {
  const { cor } = useTema();
  const peso = (id: string) => receita.ingredientes[id] * (id === 'ovos' ? 0.055 : 1);
  const cores = [...new Set(Object.keys(receita.ingredientes).filter((id) => CORES[id]).sort((a, b) => peso(b) - peso(a)).map((id) => CORES[id]))].slice(0, 4);
  const sopa = /^(sopa|creme|aveludado|canja|caldo|batido|papas)/i.test(receita.nome);
  return (
    <Svg width={tamanho} height={tamanho} viewBox="0 0 64 64" aria-hidden>
      <Circle cx={32} cy={32} r={31} fill={cor.prato} stroke={cor.linha} strokeWidth={1.5} />
      <Circle cx={32} cy={32} r={24} fill={sopa ? (cores[0] ?? cor.pratoFundo) : cor.pratoFundo} />
      {sopa
        ? cores.slice(1).map((c, i) => <Circle key={c} cx={24 + i * 8} cy={i % 2 ? 37 : 28} r={3.5} fill={c} />)
        : LUGARES[Math.max(0, cores.length - 1)].map(([x, y, r], i) => cores[i] && <Circle key={i} cx={x} cy={y} r={r} fill={cores[i]} />)}
      <Path d="M14 26 A20 20 0 0 1 26 13" stroke="#FFFFFF" strokeOpacity={0.6} strokeWidth={2.5} strokeLinecap="round" fill="none" />
    </Svg>
  );
}

/** No modo escuro vai sobre branco: o verde-escuro do nome não se lia no fundo da app. */
export const AUTOR = 'Feita por Duarte Rei';

export function Logotipo() {
  const { s, eEscuro } = useTema();
  return (
    <View style={{ alignSelf: 'center', alignItems: 'center', gap: 10 }}>
      <View style={eEscuro && { backgroundColor: '#FFFFFF', borderRadius: 24, padding: 16 }}>
        <Image source={require('../assets/logotipo.png')} aria-label="MealWise. Planeia. Cozinha. Poupa." style={{ width: 190, height: 190 * (633 / 720) }} />
      </View>
      <Text style={s.suave}>{AUTOR}</Text>
    </View>
  );
}

/** Fotografia da receita com o crédito; sem Internet ou sem fotografia, fica o prato desenhado. */
export function Foto({ receita }: { receita: Receita }) {
  const { cor, s } = useTema();
  const [falhou, setFalhou] = useState(false);
  const [luz] = useState(() => new Animated.Value(0));
  const foto = receita.minha ? receita.foto && { url: uriDaFoto(receita.foto), credito: '', pagina: '' } : fotoDe(receita);
  if (!foto || falhou) return <Prato receita={receita} tamanho={132} />;
  return (
    <View style={{ width: '100%', gap: 6 }}>
      <View style={{ borderRadius: 24, overflow: 'hidden', backgroundColor: cor.linha }}>
      <Animated.Image
        // O Wikimedia pede que cada app se identifique.
        source={{ uri: foto.url, headers: { 'User-Agent': 'MealWise/1.5' } }}
        aria-label={receita.nome}
        onError={() => setFalhou(true)}
        onLoad={() => Animated.timing(luz, { toValue: 1, duration: 350, useNativeDriver: Platform.OS !== 'web' }).start()}
        style={{ width: '100%', aspectRatio: 4 / 3, opacity: luz }}
      />
      </View>
      {foto.credito !== '' && <Text role="link" onPress={() => openBrowserAsync(foto.pagina)} style={[s.suave, { fontSize: 12, textDecorationLine: 'underline' }]}>{foto.credito}</Text>}
    </View>
  );
}

const TRACOS = {
  inicio: 'M3 11 L12 3.5 L21 11 M5.5 9.5 V20 H18.5 V9.5 M10 20 V14 H14 V20',
  ideias: 'M7 3 V9 M4.5 3 V8 Q4.5 10.5 7 10.5 Q9.5 10.5 9.5 8 V3 M7 10.5 V21 M17 21 V3 Q13.5 5 13.5 10 Q13.5 13 17 13',
  definicoes: 'M4 7 H11 M17 7 H20 M4 17 H7 M13 17 H20 M14 4.5 A2.5 2.5 0 1 0 14 9.5 A2.5 2.5 0 1 0 14 4.5 M10 14.5 A2.5 2.5 0 1 0 10 19.5 A2.5 2.5 0 1 0 10 14.5',
  diario: 'M12 3 A9 9 0 1 0 21 12 M12 7.500 A4.500 4.500 0 1 0 16.500 12',
  anterior: 'M15 5 L8 12 L15 19',
  mais: 'M12 5 V19 M5 12 H19',
  calendario: 'M4 6 H20 V20 H4 Z M4 10.5 H20 M8 3.5 V7.5 M16 3.5 V7.5',
  casa: 'M7 3.5 H17 V7 H7 Z M6 7 H18 Q19.5 9 19.5 11 V18 Q19.5 20.5 17 20.5 H7 Q4.5 20.5 4.5 18 V11 Q4.5 9 6 7 M8.5 12 H15.5 V16.5 H8.5 Z',
  relogio: 'M12 3 A9 9 0 1 0 12 21 A9 9 0 1 0 12 3 M12 7.5 V12 L15.5 14',
  seguinte: 'M9 5 L16 12 L9 19',
  pessoas: 'M9 4 A3.5 3.5 0 1 0 9 11 A3.5 3.5 0 1 0 9 4 M2.5 20 Q2.5 14 9 14 Q15.5 14 15.5 20 M16 5 A3 3 0 0 1 16 10.5 M18 14.5 Q21.5 15.5 21.5 20',
  proibido: 'M12 3 A9 9 0 1 0 12 21 A9 9 0 1 0 12 3 M5.8 5.8 L18.2 18.2',
  alvo: 'M12 3 A9 9 0 1 0 12 21 A9 9 0 1 0 12 3 M12 8 A4 4 0 1 0 12 16 A4 4 0 1 0 12 8',
  tacho: 'M5 10 H19 V17 Q19 20 16 20 H8 Q5 20 5 17 Z M2.5 12 H5 M19 12 H21.5 M4 7 H20 M12 7 V4.5',
  euro: 'M18 6 A7.5 7.5 0 1 0 18 18 M3 10.5 H13 M3 13.5 H13',
} as const;
export type NomeIcone = keyof typeof TRACOS;

export function Icone({ nome, cor, tamanho = 24 }: { nome: NomeIcone; cor: string; tamanho?: number }) {
  return (
    <Svg width={tamanho} height={tamanho} viewBox="0 0 24 24" aria-hidden>
      <Path d={TRACOS[nome]} stroke={cor} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" fill="none" />
    </Svg>
  );
}
