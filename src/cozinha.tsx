import type { ReactNode } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, Ellipse, G, Line, Path, Rect } from 'react-native-svg';
import { EQUIPAMENTO, type Equipamento } from './receitas';
import { Pulo } from './animacoes';
import { useTema } from './tema';

// Medidas da cena; os utensílios colocam-se em percentagem para crescer com o ecrã.
const L = 360;
const A = 480;

type Tinta = { corpo: string; claro: string; escuro: string; destaque: string; traco: string };
const LIGADO: Tinta = { corpo: '#2F8F63', claro: '#CFEBDB', escuro: '#17452F', destaque: '#F2A541', traco: '#17452F' };
const DESLIGADO: Tinta = { corpo: '#D5DAD3', claro: '#F1F3EF', escuro: '#8B968D', destaque: '#BAC3BB', traco: '#7C887F' };

// De noite: a mesma cozinha com a luz apagada, para não encandear no modo escuro.
const LIGADO_NOITE: Tinta = { ...LIGADO, traco: '#BFE8D1' };
const DESLIGADO_NOITE: Tinta = { corpo: '#4A554E', claro: '#66726A', escuro: '#2C342F', destaque: '#7C887F', traco: '#93A198' };
const DIA = { parede: '#F7EBD8', azulejo: '#EAD9BE', madeira: '#A56F3F', calha: '#7B6A58', bancada: '#6E4A2C', armario: '#C98F59', porta: '#D9A471', chao: '#8A6A4F' };
const NOITE = { parede: '#262E29', azulejo: '#323C36', madeira: '#7A5433', calha: '#6B5F52', bancada: '#4A3220', armario: '#5A3F29', porta: '#6B4B31', chao: '#33261C' };

const DESENHOS: Record<Equipamento, { x: number; y: number; w: number; h: number; desenho: (t: Tinta) => ReactNode }> = {
  microondas: {
    x: 8, y: 34, w: 112, h: 72,
    desenho: (t) => (
      <G stroke={t.traco} strokeWidth={2}>
        <Rect x={3} y={6} width={106} height={62} rx={7} fill={t.corpo} />
        <Rect x={11} y={14} width={66} height={46} rx={4} fill={t.claro} />
        <Line x1={72} y1={20} x2={72} y2={54} strokeWidth={4} strokeLinecap="round" />
        <Rect x={83} y={15} width={20} height={10} rx={2} fill={t.escuro} />
        <Circle cx={93} cy={36} r={6} fill={t.destaque} />
        <Circle cx={93} cy={53} r={4} fill={t.claro} />
      </G>
    ),
  },
  varinha: {
    x: 140, y: 26, w: 56, h: 104,
    desenho: (t) => (
      <G stroke={t.traco} strokeWidth={2}>
        <Path d="M28 0 V10" />
        <Path d="M20 10 H36 L38 48 Q28 56 18 48 Z" fill={t.corpo} />
        <Rect x={25} y={18} width={6} height={13} rx={3} fill={t.destaque} />
        <Rect x={24} y={52} width={8} height={34} fill={t.claro} />
        <Path d="M16 100 Q16 86 28 86 Q40 86 40 100 Z" fill={t.escuro} />
      </G>
    ),
  },
  pressao: {
    x: 208, y: 30, w: 72, h: 76,
    desenho: (t) => (
      <G stroke={t.traco} strokeWidth={2}>
        <Rect x={32} y={6} width={8} height={10} rx={2} fill={t.destaque} />
        <Path d="M10 32 Q12 16 36 16 Q60 16 62 32 Z" fill={t.claro} />
        <Rect x={2} y={38} width={68} height={8} rx={4} fill={t.escuro} />
        <Path d="M10 32 H62 V66 Q62 72 56 72 H16 Q10 72 10 66 Z" fill={t.corpo} />
        <Circle cx={36} cy={53} r={8} fill={t.claro} />
        <Line x1={36} y1={53} x2={40} y2={49} />
      </G>
    ),
  },
  grelhador: {
    x: 282, y: 44, w: 74, h: 62,
    desenho: (t) => (
      <G stroke={t.traco} strokeWidth={2}>
        <Path d="M8 32 L14 8 Q15 4 20 4 H54 Q59 4 60 8 L66 32 Z" fill={t.corpo} />
        <Path d="M28 4 Q37 -4 46 4" fill="none" strokeWidth={4} />
        <Rect x={4} y={32} width={66} height={8} rx={2} fill={t.destaque} />
        <Path d="M6 40 H68 L64 56 H10 Z" fill={t.escuro} />
        {[20, 31, 42, 53].map((x) => <Line key={x} x1={x} y1={12} x2={x} y2={26} stroke={t.claro} strokeWidth={3} />)}
      </G>
    ),
  },
  airfryer: {
    x: 6, y: 204, w: 76, h: 92,
    desenho: (t) => (
      <G stroke={t.traco} strokeWidth={2}>
        <Path d="M10 88 V30 Q10 6 38 6 Q66 6 66 30 V88 Z" fill={t.corpo} />
        <Rect x={24} y={15} width={28} height={12} rx={6} fill={t.escuro} />
        <Circle cx={31} cy={21} r={2.5} fill={t.destaque} stroke="none" />
        <Circle cx={45} cy={21} r={2.5} fill={t.destaque} stroke="none" />
        <Path d="M15 38 H61 V78 H15 Z" fill={t.claro} />
        <Rect x={31} y={48} width={14} height={26} rx={5} fill={t.escuro} />
      </G>
    ),
  },
  liquidificadora: {
    x: 84, y: 186, w: 62, h: 110,
    desenho: (t) => (
      <G stroke={t.traco} strokeWidth={2}>
        <Rect x={16} y={4} width={30} height={8} rx={3} fill={t.escuro} />
        <Path d="M11 12 H51 L44 72 H18 Z" fill={t.claro} />
        <Path d="M15 44 Q24 38 32 44 T48 44 L44 72 H18 Z" fill={t.destaque} />
        <Path d="M50 22 H59 V52 H47" fill="none" strokeWidth={4} />
        <Path d="M16 72 H46 L52 106 H10 Z" fill={t.corpo} />
        <Circle cx={31} cy={90} r={7} fill={t.claro} />
      </G>
    ),
  },
  fogao: {
    x: 150, y: 226, w: 112, h: 70,
    desenho: (t) => (
      <G stroke={t.traco} strokeWidth={2}>
        <Path d="M16 24 H70 V46 Q70 52 64 52 H22 Q16 52 16 46 Z" fill={t.corpo} />
        <Ellipse cx={43} cy={24} rx={27} ry={6} fill={t.claro} />
        <Line x1={70} y1={31} x2={104} y2={25} strokeWidth={6} strokeLinecap="round" />
        <Path d="M34 14 Q29 8 34 2 M46 14 Q41 8 46 2" fill="none" />
        <Path d="M28 58 q4 -8 8 0 M40 58 q4 -8 8 0 M52 58 q4 -8 8 0" fill={t.destaque} stroke={t.destaque} />
        <Rect x={2} y={58} width={108} height={9} rx={3} fill={t.escuro} />
      </G>
    ),
  },
  robo: {
    x: 268, y: 196, w: 86, h: 100,
    desenho: (t) => (
      <G stroke={t.traco} strokeWidth={2}>
        <Path d="M8 96 V72 Q8 64 16 64 H70 Q78 64 78 72 V96 Z" fill={t.corpo} />
        <Rect x={34} y={72} width={36} height={17} rx={3} fill={t.escuro} />
        <Circle cx={21} cy={81} r={6} fill={t.destaque} />
        <Path d="M20 20 H66 L60 64 H26 Z" fill={t.claro} />
        <Path d="M66 28 H78 V52 H62" fill="none" strokeWidth={4} />
        <Path d="M18 20 Q18 12 30 12 H56 Q68 12 68 20 Z" fill={t.escuro} />
        <Rect x={36} y={4} width={14} height={8} rx={2} fill={t.destaque} />
      </G>
    ),
  },
  forno: {
    x: 142, y: 342, w: 126, h: 104,
    desenho: (t) => (
      <G stroke={t.traco} strokeWidth={2}>
        <Rect x={2} y={2} width={122} height={100} rx={5} fill={t.corpo} />
        {[22, 42, 84, 104].map((x) => <Circle key={x} cx={x} cy={14} r={5} fill={t.claro} />)}
        <Rect x={54} y={8} width={18} height={12} rx={2} fill={t.escuro} />
        <Line x1={16} y1={32} x2={110} y2={32} strokeWidth={5} strokeLinecap="round" />
        <Rect x={14} y={42} width={98} height={50} rx={4} fill={t.escuro} />
        <Path d="M34 78 Q36 60 63 60 Q90 60 92 78 Z" fill={t.destaque} />
        <Line x1={20} y1={80} x2={106} y2={80} stroke={t.claro} strokeWidth={3} />
      </G>
    ),
  },
};

const pct = (n: number, total: number) => `${(n / total) * 100}%` as const;

export function Cozinha({ escolhidos, mudar }: { escolhidos: string[]; mudar: (v: string[]) => void }) {
  const { cor, eEscuro } = useTema();
  const c = eEscuro ? NOITE : DIA;
  return (
    <View style={e.cena}>
      <Svg viewBox={`0 0 ${L} ${A}`} width="100%" height="100%" style={StyleSheet.absoluteFill} pointerEvents="none">
        <Rect width={L} height={A} fill={c.parede} />
        {/* azulejos */}
        {[152, 180, 208, 236, 264].map((y) => <Line key={y} x1={0} y1={y} x2={L} y2={y} stroke={c.azulejo} />)}
        {[30, 60, 90, 120, 150, 180, 210, 240, 270, 300, 330].map((x) => <Line key={x} x1={x} y1={152} x2={x} y2={296} stroke={c.azulejo} />)}
        {/* prateleiras e calha da varinha */}
        <Rect x={4} y={106} width={122} height={8} rx={2} fill={c.madeira} />
        <Rect x={204} y={106} width={152} height={8} rx={2} fill={c.madeira} />
        <Rect x={134} y={22} width={66} height={5} rx={2} fill={c.calha} />
        {/* bancada, armários e chão */}
        <Rect x={0} y={296} width={L} height={12} fill={c.bancada} />
        <Rect x={0} y={308} width={L} height={146} fill={c.armario} />
        <Rect x={10} y={346} width={122} height={98} rx={4} fill={c.porta} stroke={c.madeira} strokeWidth={2} />
        <Rect x={278} y={346} width={72} height={98} rx={4} fill={c.porta} stroke={c.madeira} strokeWidth={2} />
        <Circle cx={120} cy={394} r={4} fill={c.bancada} />
        <Circle cx={290} cy={394} r={4} fill={c.bancada} />
        <Rect x={0} y={454} width={L} height={26} fill={c.chao} />
      </Svg>
      {(Object.keys(DESENHOS) as Equipamento[]).map((id) => {
        const { x, y, w, h, desenho } = DESENHOS[id];
        const ligado = escolhidos.includes(id);
        const noForno = id === 'forno';
        return (
          <Pressable
            key={id}
            role="checkbox"
            aria-checked={ligado}
            aria-label={EQUIPAMENTO[id]}
            onPress={() => mudar(ligado ? escolhidos.filter((i) => i !== id) : [...escolhidos, id])}
            // O botão inclui a etiqueta, por baixo do desenho.
            style={{ position: 'absolute', left: pct(x, L), top: pct(y, A), width: pct(w, L), height: pct(h + (noForno ? 0 : 42), A) }}
          >
            <Pulo valor={ligado} style={{ width: '100%', height: noForno ? '100%' : pct(h, h + 42) }}>
              <Svg viewBox={`0 0 ${w} ${h}`} width="100%" height="100%" pointerEvents="none">{desenho(eEscuro ? (ligado ? LIGADO_NOITE : DESLIGADO_NOITE) : ligado ? LIGADO : DESLIGADO)}</Svg>
              {ligado && <View style={[e.selo, { backgroundColor: cor.acento, borderColor: cor.cartao }]}><Text style={[e.visto, { color: cor.sobreAcento }]}>✓</Text></View>}
            </Pulo>
            <Text style={[e.nome, { color: ligado ? cor.sobreAcento : cor.texto, backgroundColor: ligado ? cor.acento : cor.cartao }, noForno && e.nomeForno]}>{EQUIPAMENTO[id]}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const e = StyleSheet.create({
  cena: { width: '100%', aspectRatio: L / A, borderRadius: 14, overflow: 'hidden' },
  selo: { position: 'absolute', top: -2, right: -2, width: 22, height: 22, borderRadius: 11, borderWidth: 2, alignItems: 'center', justifyContent: 'center' },
  visto: { fontSize: 11, lineHeight: 14, fontWeight: '700' },
  nome: { marginTop: 12, alignSelf: 'center', textAlign: 'center', fontSize: 11, lineHeight: 13, fontWeight: '600', borderRadius: 5, paddingHorizontal: 4, paddingVertical: 1, overflow: 'hidden' },
  nomeForno: { position: 'absolute', top: '100%', marginTop: 6 },
});
