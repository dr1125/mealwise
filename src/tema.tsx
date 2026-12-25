import AsyncStorage from '@react-native-async-storage/async-storage';
import { setBackgroundColorAsync } from 'expo-system-ui';
import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { AccessibilityInfo, StyleSheet, useColorScheme } from 'react-native';

const claro = {
  fundo: '#FBF4E6', cartao: '#FFFDF7', texto: '#2B2A20', suave: '#645E4F', linha: '#E8DCC4', inativo: '#A59C88',
  acento: '#1E6E33', acentoClaro: '#E3F0D9', sobreAcento: '#FFFFFF', laranja: '#F2A541', laranjaClaro: '#FCEBD0', erro: '#A3291F',
  heroi: '#1E6E33', sobreHeroi: '#FFFFFF', heroiSuave: '#CFE6D8', prato: '#FFFFFF', pratoFundo: '#F0EDE2', agua: '#2B78B0',
};
const escuro: typeof claro = {
  fundo: '#1A1612', cartao: '#26201A', texto: '#F5ECDD', suave: '#BDB09C', linha: '#40372C', inativo: '#7D715F',
  acento: '#8FD17A', acentoClaro: '#2C3A22', sobreAcento: '#14210E', laranja: '#F2A541', laranjaClaro: '#4A351B', erro: '#FF9E8F',
  heroi: '#28492B', sobreHeroi: '#F2F8F3', heroiSuave: '#A9CDB8', prato: '#E9E6DB', pratoFundo: '#CFCBBD', agua: '#7DBDE8',
};
type Cores = typeof claro;

const criarEstilos = (cor: Cores) =>
  StyleSheet.create({
    pagina: { padding: 20, gap: 28, width: '100%', maxWidth: 640, alignSelf: 'center' },
    seccao: { gap: 12 },
    titulo: { fontSize: 20, fontWeight: '700', color: cor.texto },
    texto: { fontSize: 16, lineHeight: 23, color: cor.texto, flexShrink: 1 },
    forte: { fontSize: 16, lineHeight: 22, fontWeight: '700', color: cor.texto, flexShrink: 1 },
    pergunta: { fontSize: 30, lineHeight: 37, fontWeight: '800', color: cor.texto },
    suave: { fontSize: 14, lineHeight: 20, color: cor.suave },
    erro: { fontSize: 15, lineHeight: 21, color: cor.erro },
    linha: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 12 },
    cartao: { backgroundColor: cor.cartao, borderRadius: 22, padding: 16, gap: 6, borderWidth: 1, borderColor: cor.linha },
    cartaoAtivo: { borderColor: cor.acento, backgroundColor: cor.acentoClaro },
    preco: { fontSize: 18, fontWeight: '700', color: cor.acento },
    caixas: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
    caixa: { flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 48, paddingLeft: 12, paddingRight: 16, borderRadius: 24, borderWidth: 1, borderColor: cor.linha, backgroundColor: cor.cartao },
    quadrado: { width: 22, height: 22, borderRadius: 7, borderWidth: 2, borderColor: cor.suave, alignItems: 'center', justifyContent: 'center' },
    quadradoMarcado: { backgroundColor: cor.acento, borderColor: cor.acento },
    visto: { color: cor.sobreAcento, fontSize: 14, fontWeight: '700', lineHeight: 18 },
    botaoRedondo: { width: 48, height: 48, borderRadius: 24, borderWidth: 1, borderColor: cor.acento, alignItems: 'center', justifyContent: 'center', backgroundColor: cor.cartao },
    sinal: { fontSize: 24, lineHeight: 28, color: cor.acento },
    numero: { fontSize: 20, fontWeight: '700', color: cor.texto, minWidth: 28, textAlign: 'center' },
    campo: { fontSize: 18, padding: 14, borderRadius: 14, borderWidth: 1, borderColor: cor.linha, backgroundColor: cor.cartao, color: cor.texto },
    botao: { minHeight: 54, borderRadius: 27, backgroundColor: cor.acento, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 16 },
    botaoSecundario: { backgroundColor: 'transparent', borderWidth: 1.5, borderColor: cor.acento },
    botaoTexto: { color: cor.sobreAcento, fontSize: 17, fontWeight: '700', textAlign: 'center' },
    botaoPequeno: { minHeight: 44, minWidth: 64, alignItems: 'center', justifyContent: 'center' },
    escolher: { minHeight: 44, minWidth: 92, paddingHorizontal: 12, borderRadius: 22, borderWidth: 1.5, borderColor: cor.acento, alignItems: 'center', justifyContent: 'center' },
    ligacao: { fontSize: 16, fontWeight: '600', color: cor.acento },
    toque: { minHeight: 48, justifyContent: 'center' },
    destaque: { backgroundColor: cor.heroi, borderRadius: 28, overflow: 'hidden' },
    atalho: { flex: 1, minHeight: 124, borderRadius: 20, padding: 16, gap: 10, justifyContent: 'space-between' },
    selo: { alignSelf: 'flex-start', backgroundColor: cor.laranjaClaro, borderRadius: 12, paddingHorizontal: 10, paddingVertical: 4 },
    celula: { flex: 1, height: 46, alignItems: 'center', justifyContent: 'center', borderRadius: 14, borderWidth: 2, borderColor: 'transparent' },
    ponto: { width: 6, height: 6, borderRadius: 3, marginTop: 2 },
    progresso: { flexDirection: 'row', gap: 6, paddingHorizontal: 20, paddingTop: 4, width: '100%', maxWidth: 640, alignSelf: 'center' },
    troco: { flex: 1, height: 6, borderRadius: 3, backgroundColor: cor.linha },
    rodape: { gap: 10, paddingHorizontal: 20, paddingTop: 12, width: '100%', maxWidth: 640, alignSelf: 'center' },
    separadores: { flexDirection: 'row', flexWrap: 'wrap', gap: 4, borderBottomWidth: 1, borderColor: cor.linha },
    separador: { minHeight: 44, justifyContent: 'center', paddingHorizontal: 12, borderBottomWidth: 3, borderColor: 'transparent' },
    separadorAtivo: { borderColor: cor.acento },
    separadorTextoAtivo: { color: cor.acento, fontWeight: '700' },
  });

export const MODOS = { sistema: 'Como o telemóvel', claro: 'Claro', escuro: 'Escuro' } as const;
export type ModoCor = keyof typeof MODOS;

const TEMAS = { claro: { cor: claro, s: criarEstilos(claro), eEscuro: false }, escuro: { cor: escuro, s: criarEstilos(escuro), eEscuro: true } };
const Contexto = createContext({ ...TEMAS.claro, modo: 'sistema' as ModoCor, parado: false, mudarModo: (_: ModoCor) => {} });
export const useTema = () => useContext(Contexto);

export function Tema({ children }: { children: ReactNode }) {
  const doTelemovel = useColorScheme();
  const [modo, setModo] = useState<ModoCor | null>(null);
  /** A pessoa pediu ao telemóvel para reduzir as animações. */
  const [parado, setParado] = useState(false);
  const tema = TEMAS[modo === 'claro' || modo === 'escuro' ? modo : doTelemovel === 'dark' ? 'escuro' : 'claro'];

  useEffect(() => {
    AsyncStorage.getItem('tema').then((m) => setModo(m !== null && m in MODOS ? (m as ModoCor) : 'sistema'), () => setModo('sistema'));
  }, []);
  useEffect(() => {
    AccessibilityInfo.isReduceMotionEnabled().then(setParado, () => {});
    const escuta = AccessibilityInfo.addEventListener('reduceMotionChanged', setParado);
    return () => escuta.remove();
  }, []);
  // Evita um clarão branco entre ecrãs no modo escuro.
  useEffect(() => void setBackgroundColorAsync(tema.cor.fundo).catch(() => {}), [tema]);

  const mudarModo = (m: ModoCor) => {
    setModo(m);
    AsyncStorage.setItem('tema', m).catch(() => {});
  };
  return <Contexto.Provider value={{ ...tema, modo: modo ?? 'sistema', parado, mudarModo }}>{modo ? children : null}</Contexto.Provider>;
}
