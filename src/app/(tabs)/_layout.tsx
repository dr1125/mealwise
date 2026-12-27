import { Tabs } from 'expo-router/js-tabs';
import { Text } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Pulo } from '../../animacoes';
import { AUTOR, Icone, type NomeIcone } from '../../desenhos';
import { useTema } from '../../tema';

/** Altura da marca do autor. */
const MARCA = 16;
const icone = (nome: NomeIcone) => ({ color, focused }: { color: unknown; focused: boolean }) => <Pulo valor={focused}><Icone nome={nome} cor={String(color)} /></Pulo>;

export default function Separadores() {
  const { cor } = useTema();
  const { bottom } = useSafeAreaInsets();
  return (
    <Tabs
      screenOptions={{
        animation: 'fade',
        headerStyle: { backgroundColor: cor.fundo }, headerTintColor: cor.texto, headerShadowVisible: false, headerTitleStyle: { fontSize: 24, fontWeight: '800' }, headerTitleAlign: 'left',
        sceneStyle: { backgroundColor: cor.fundo },
        // A altura de origem corta os nomes por baixo dos ícones.
        tabBarStyle: { height: 62 + MARCA + bottom, paddingTop: 4, paddingBottom: MARCA + bottom, backgroundColor: cor.cartao, borderTopColor: cor.linha }, tabBarActiveTintColor: cor.acento, tabBarInactiveTintColor: cor.suave, tabBarLabelStyle: { fontSize: 12, fontWeight: '600', lineHeight: 17 },
        // A marca do autor, por baixo dos separadores, sem tapar nada.
        tabBarBackground: () => <Text maxFontSizeMultiplier={1} style={{ position: 'absolute', left: 0, right: 0, bottom: bottom + 3, textAlign: 'center', fontSize: 11, lineHeight: 14, color: cor.suave }}>{AUTOR}</Text>,
      }}
    >
      <Tabs.Screen name="index" options={{ title: 'Início', headerShown: false, tabBarIcon: icone('inicio') }} />
      <Tabs.Screen name="diario" options={{ title: 'Diário', tabBarIcon: icone('diario') }} />
      <Tabs.Screen name="ideias" options={{ title: 'Ideias', tabBarIcon: icone('ideias') }} />
      <Tabs.Screen name="definicoes" options={{ title: 'Definições', tabBarIcon: icone('definicoes') }} />
    </Tabs>
  );
}
