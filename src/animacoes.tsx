import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Animated, Easing, Platform, Pressable, StyleSheet, View, type PressableProps, type StyleProp, type ViewStyle } from 'react-native';
import Svg, { Circle, Ellipse, G, Path, Rect } from 'react-native-svg';
import { useTema } from './tema';

const NATIVO = Platform.OS !== 'web';
const useValor = (inicial: number) => useState(() => new Animated.Value(inicial))[0];

/** Entra a subir e a aparecer; `ordem` atrasa os seguintes. */
export function Surgir({ children, ordem = 0, style }: { children: ReactNode; ordem?: number; style?: StyleProp<ViewStyle> }) {
  const { parado } = useTema();
  const v = useValor(parado ? 1 : 0);
  useEffect(() => {
    if (parado) return v.setValue(1);
    const a = Animated.timing(v, { toValue: 1, duration: 420, delay: ordem * 70, easing: Easing.out(Easing.cubic), useNativeDriver: NATIVO });
    a.start();
    return () => a.stop();
  }, [parado]);
  return <Animated.View style={[style, { opacity: v, transform: [{ translateY: v.interpolate({ inputRange: [0, 1], outputRange: [18, 0] }) }] }]}>{children}</Animated.View>;
}

/** Dá um pulinho quando `valor` muda. */
export function Pulo({ children, valor, style }: { children: ReactNode; valor: unknown; style?: StyleProp<ViewStyle> }) {
  const { parado } = useTema();
  const v = useValor(1);
  const antes = useRef(valor);
  useEffect(() => {
    if (antes.current === valor) return;
    antes.current = valor;
    if (parado) return;
    v.setValue(0.82);
    Animated.spring(v, { toValue: 1, friction: 3.5, tension: 160, useNativeDriver: NATIVO }).start();
  }, [valor]);
  return <Animated.View style={[style, { transform: [{ scale: v }] }]}>{children}</Animated.View>;
}

const PressableAnimado = Animated.createAnimatedComponent(Pressable);
/** Botão que cede um pouco ao toque. */
export function Toque({ style, ...resto }: Omit<PressableProps, 'style'> & { style?: StyleProp<ViewStyle> }) {
  const { parado } = useTema();
  const v = useValor(1);
  const ir = (toValue: number) => !parado && Animated.spring(v, { toValue, friction: 5, tension: 220, useNativeDriver: NATIVO }).start();
  return <PressableAnimado {...resto} onPressIn={() => ir(0.96)} onPressOut={() => ir(1)} style={[style, { transform: [{ scale: v }] }]} />;
}

/** Barra que se enche da esquerda para a direita. */
export function Encher({ style }: { style: StyleProp<ViewStyle> }) {
  const { parado } = useTema();
  const v = useValor(parado ? 1 : 0);
  useEffect(() => {
    if (!parado) Animated.timing(v, { toValue: 1, duration: 500, easing: Easing.out(Easing.cubic), useNativeDriver: NATIVO }).start();
  }, []);
  return <Animated.View style={[style, { transformOrigin: 'left', transform: [{ scaleX: v }] }]} />;
}

/** Círculo que se enche até `parte` (0 a 1), com o conteúdo no meio. */
export function Anel({ parte, tamanho, grossura, cor: tinta, children }: { parte: number; tamanho: number; grossura: number; cor: string; children?: ReactNode }) {
  const { cor, parado } = useTema();
  const alvo = Math.min(1, parte);
  const v = useValor(parado ? alvo : 0);
  const [cheio, setCheio] = useState(parado ? alvo : 0);
  useEffect(() => {
    const escuta = v.addListener(({ value }) => setCheio(value));
    return () => v.removeListener(escuta);
  }, []);
  useEffect(() => {
    if (parado) return v.setValue(alvo);
    const a = Animated.timing(v, { toValue: alvo, duration: 700, easing: Easing.out(Easing.cubic), useNativeDriver: false });
    a.start();
    return () => a.stop();
  }, [alvo, parado]);
  const meio = tamanho / 2;
  const raio = meio - grossura / 2;
  const volta = 2 * Math.PI * raio;
  return (
    <View style={{ width: tamanho, height: tamanho, alignItems: 'center', justifyContent: 'center' }}>
      <Svg width={tamanho} height={tamanho} style={StyleSheet.absoluteFill} aria-hidden>
        <Circle cx={meio} cy={meio} r={raio} stroke={cor.linha} strokeWidth={grossura} fill="none" />
        {cheio > 0 && <Circle cx={meio} cy={meio} r={raio} stroke={tinta} strokeWidth={grossura} strokeLinecap="round" strokeDasharray={[volta, volta]} strokeDashoffset={volta * (1 - cheio)} transform={`rotate(-90 ${meio} ${meio})`} fill="none" />}
      </Svg>
      {children}
    </View>
  );
}

/** Valor em ciclo de 0 a 1; com `volta`, vai e vem. */
function useCiclo(duracao: number, volta = false, atraso = 0) {
  const { parado } = useTema();
  const v = useValor(0);
  useEffect(() => {
    if (parado) return v.setValue(0);
    const passo = (toValue: number) => Animated.timing(v, { toValue, duration: duracao, easing: volta ? Easing.inOut(Easing.sin) : Easing.linear, useNativeDriver: NATIVO });
    const ciclo = Animated.loop(volta ? Animated.sequence([passo(1), passo(0)]) : passo(1));
    const espera = setTimeout(() => ciclo.start(), atraso);
    return () => {
      clearTimeout(espera);
      ciclo.stop();
    };
  }, [parado]);
  return v;
}

/** Folhas e pintinhas a cair uma vez, para festejar um plano novo. */
export function Festa() {
  const { cor, parado } = useTema();
  const v = useValor(0);
  useEffect(() => {
    if (!parado) Animated.timing(v, { toValue: 1, duration: 2600, easing: Easing.in(Easing.quad), useNativeDriver: NATIVO }).start();
  }, []);
  if (parado) return null;
  return (
    <View pointerEvents="none" style={[StyleSheet.absoluteFill, { overflow: 'hidden' }]} aria-hidden>
      {Array.from({ length: 18 }, (_, i) => {
        const lado = i % 2 ? 1 : -1;
        return (
          <Animated.View
            key={i}
            style={{
              position: 'absolute', top: -30 - (i % 5) * 45, left: `${3 + ((i * 37) % 92)}%`,
              opacity: v.interpolate({ inputRange: [0, 0.75, 1], outputRange: [1, 1, 0] }),
              transform: [
                { translateY: v.interpolate({ inputRange: [0, 1], outputRange: [0, 620 + (i % 4) * 90] }) },
                { translateX: v.interpolate({ inputRange: [0, 0.33, 0.66, 1], outputRange: [0, 22 * lado, -14 * lado, 18 * lado] }) },
                { rotate: v.interpolate({ inputRange: [0, 1], outputRange: ['0deg', `${lado * (200 + i * 20)}deg`] }) },
              ],
            }}
          >
            <Svg width={20} height={20} viewBox="0 0 20 20">
              {i % 3 ? <Path d="M2 18 Q2 3 18 2 Q17 17 2 18 Z" fill={i % 3 === 1 ? '#56AE31' : cor.acento} /> : <Circle cx={10} cy={10} r={6} fill={cor.laranja} />}
            </Svg>
          </Animated.View>
        );
      })}
    </View>
  );
}

const CENA = '0 0 340 170';
/** Uma camada da cena que se mexe: todas partilham as mesmas coordenadas. */
const Camada = ({ children, style }: { children: ReactNode; style: Animated.WithAnimatedValue<ViewStyle> }) => (
  <Animated.View style={[StyleSheet.absoluteFill, style as ViewStyle]}>
    <Svg width="100%" height="100%" viewBox={CENA}>{children}</Svg>
  </Animated.View>
);

function Vapor({ x, atraso }: { x: number; atraso: number }) {
  const v = useCiclo(3200, false, atraso);
  return (
    <Camada style={{ opacity: v.interpolate({ inputRange: [0, 0.25, 0.7, 1], outputRange: [0, 0.75, 0.4, 0] }), transform: [{ translateY: v.interpolate({ inputRange: [0, 1], outputRange: [8, -26] }) }] }}>
      <Path d={`M${x} 86 q-6 -8 0 -16 q6 -8 0 -16`} stroke="#FFFFFF" strokeWidth={4} strokeLinecap="round" fill="none" />
    </Camada>
  );
}

const LUZES = [[14, 11], [52, 19], [92, 22], [132, 17], [172, 11], [210, 18], [250, 22], [290, 18], [326, 11]];

/** Cozinha ao vivo: o céu segue a hora, a panela deita vapor e o gato dorme. */
export function Cena() {
  const { eEscuro } = useTema();
  const agora = new Date();
  const noite = agora.getHours() < 7 || agora.getHours() >= 18;
  const inverno = [11, 0, 1].includes(agora.getMonth());
  const respira = useCiclo(1900, true);
  const luz = useCiclo(1300, true);
  const neve = useCiclo(3600);
  const [largura, setLargura] = useState(340);
  const parede = eEscuro ? '#3A2E23' : '#F8E2BF';
  return (
    <View style={{ width: '100%', aspectRatio: 2, overflow: 'hidden', backgroundColor: parede }} onLayout={(ev) => setLargura(ev.nativeEvent.layout.width)} aria-hidden>
      <Svg style={StyleSheet.absoluteFill} width="100%" height="100%" viewBox={CENA}>
        {/* céu */}
        <Rect x={118} y={34} width={104} height={82} fill={noite ? '#24345C' : '#A9DAEE'} />
        {noite ? (
          <G>
            <Circle cx={196} cy={54} r={10} fill="#FBEFC4" />
            <Circle cx={191} cy={51} r={9} fill="#24345C" />
            {[[130, 48], [150, 60], [164, 45], [208, 76]].map(([x, y]) => <Circle key={x} cx={x} cy={y} r={1.4} fill="#FFFFFF" />)}
          </G>
        ) : (
          <Circle cx={196} cy={56} r={11} fill="#FFD25E" />
        )}
        <Path d="M118 104 Q144 82 170 98 Q196 84 222 100 V116 H118 Z" fill={inverno ? (noite ? '#B9C8DE' : '#FFFFFF') : noite ? '#234C38' : '#79BC63'} />
      </Svg>
      {inverno && (
        <Camada style={{ transform: [{ translateY: neve.interpolate({ inputRange: [0, 1], outputRange: [0, (40 / 340) * largura] }) }] }}>
          {/* os flocos repetem-se de 40 em 40: o ciclo não dá salto */}
          {[-6, 34, 74, 114].flatMap((y) => [126, 143, 158, 177, 193, 213].map((x, i) => <Circle key={`${x}-${y}`} cx={x} cy={y + ((i * 17) % 38) - 20} r={1.8} fill="#FFFFFF" />))}
        </Camada>
      )}
      <Svg style={StyleSheet.absoluteFill} width="100%" height="100%" viewBox={CENA}>
        {/* a parede à volta da janela tapa a neve que sai dela */}
        <Path d="M0 0 H340 V170 H0 Z M118 34 V116 H222 V34 Z" fill={parede} fillRule="evenodd" />
        <Rect x={115} y={31} width={110} height={88} rx={5} fill="none" stroke="#FFF9EC" strokeWidth={7} />
        <Path d="M170 34 V116 M118 75 H222" stroke="#FFF9EC" strokeWidth={4} />
        <Path d="M108 28 H142 Q140 66 112 92 Q106 60 108 28 Z M232 28 H198 Q200 66 228 92 Q234 60 232 28 Z" fill="#D9785B" />
        <Path d="M118 28 Q118 58 112 80 M222 28 Q222 58 228 80" stroke="#BE5F44" strokeWidth={2} fill="none" />
        <Rect x={102} y={24} width={136} height={6} rx={3} fill="#8A5A34" />
        <Rect x={106} y={117} width={128} height={7} rx={2} fill="#FFF9EC" />
        {/* luzinhas */}
        <Path d="M-4 4 Q46 26 92 18 T172 6 T250 18 T344 4" stroke={eEscuro ? '#8C7A64' : '#A98A62'} strokeWidth={1.6} fill="none" />
        {/* mesa */}
        <Rect y={140} width={340} height={30} fill="#A9693C" />
        <Rect y={138} width={340} height={7} fill="#C98A56" />
        <Path d="M20 156 H110 M150 162 H250 M270 153 H330" stroke="#93582F" strokeWidth={2} strokeLinecap="round" />
        {/* panela */}
        <Path d="M22 108 H12 V118 H22 M98 108 H108 V118 H98" stroke="#1C5B2E" strokeWidth={5} fill="none" strokeLinejoin="round" />
        <Path d="M20 98 H100 V126 Q100 139 87 139 H33 Q20 139 20 126 Z" fill="#2F8737" />
        <Path d="M29 104 V124" stroke="#6FBF6B" strokeWidth={4} strokeLinecap="round" />
        <Rect x={16} y={92} width={88} height={8} rx={4} fill="#1C5B2E" />
        {/* caneca */}
        <Path d="M212 122 h7 q5 0 5 6 q0 6 -5 6 h-7" stroke="#E9B44C" strokeWidth={4} fill="none" />
        <Path d="M190 116 H213 V133 Q213 139 207 139 H196 Q190 139 190 133 Z" fill="#F2C867" />
        <Path d="M201.500 131 l-5 -5 q-2 -4 2 -4.500 q2 0 3 2 q1 -2 3 -2 q4 .5 2 4.500 z" fill="#D9785B" />
        {/* vela */}
        <Rect x={146} y={122} width={13} height={17} rx={2} fill="#FFF6E2" />
        <Path d="M152.500 122 V118" stroke="#6B4A33" strokeWidth={1.6} />
      </Svg>
      {[0, 1].map((par) => (
        <Camada key={par} style={{ opacity: luz.interpolate({ inputRange: [0, 1], outputRange: par ? [0.45, 1] : [1, 0.45] }) }}>
          {LUZES.map(([x, y], i) => i % 2 === par && <G key={x}><Circle cx={x} cy={y} r={8} fill="#FFD978" opacity={0.3} /><Circle cx={x} cy={y} r={3.6} fill={['#FFD25E', '#F08A5D', '#8CCB6E'][i % 3]} /></G>)}
        </Camada>
      ))}
      <Camada style={{ transformOrigin: '45% 70%', transform: [{ scaleY: luz.interpolate({ inputRange: [0, 1], outputRange: [1, 1.03] }) }] }}>
        <Circle cx={152.5} cy={111} r={13} fill="#FFD978" opacity={0.35} />
        <Path d="M152.500 101 Q159 110 156.500 115 Q152.500 120 148.500 115 Q146 110 152.500 101 Z" fill="#F7A23B" />
      </Camada>
      <Vapor x={42} atraso={0} />
      <Vapor x={60} atraso={1000} />
      <Vapor x={78} atraso={2000} />
      {/* gato a dormir */}
      <Camada style={{ transformOrigin: '50% 82%', transform: [{ scaleY: respira.interpolate({ inputRange: [0, 1], outputRange: [1, 1.05] }) }] }}>
        <Path d="M318 132 Q334 116 322 106" stroke="#D98B45" strokeWidth={8} strokeLinecap="round" fill="none" />
        <Ellipse cx={291} cy={124} rx={34} ry={16} fill="#E9A15B" />
        <Path d="M288 109 V117 M299 109 V118 M310 113 V121" stroke="#C9773A" strokeWidth={4} strokeLinecap="round" />
        <Path d="M246 114 L248 99 L258 107 Z M272 114 L271 99 L261 107 Z" fill="#E9A15B" />
        <Circle cx={259} cy={121} r={15.5} fill="#EFAE6C" />
        <Path d="M250 121 q3 3 6 0 M262 121 q3 3 6 0" stroke="#5A3A22" strokeWidth={1.8} strokeLinecap="round" fill="none" />
        <Path d="M257 126 h4 l-2 2.500 z" fill="#C4553D" />
        <Ellipse cx={272} cy={137} rx={9} ry={3.5} fill="#FBE3C6" />
      </Camada>
    </View>
  );
}
