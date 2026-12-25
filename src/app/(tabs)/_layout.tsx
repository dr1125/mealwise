import { Tabs } from 'expo-router/js-tabs';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Pulo } from '../../animacoes';
import { Icone, type NomeIcone } from '../../desenhos';
import { useTema } from '../../tema';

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
        tabBarStyle: { height: 62 + bottom, paddingTop: 4, backgroundColor: cor.cartao, borderTopColor: cor.linha }, tabBarActiveTintColor: cor.acento, tabBarInactiveTintColor: cor.suave, tabBarLabelStyle: { fontSize: 12, fontWeight: '600', lineHeight: 17 },
      }}
    >
      <Tabs.Screen name="index" options={{ title: 'Início', headerShown: false, tabBarIcon: icone('inicio') }} />
      <Tabs.Screen name="diario" options={{ title: 'Diário', tabBarIcon: icone('diario') }} />
      <Tabs.Screen name="ideias" options={{ title: 'Ideias', tabBarIcon: icone('ideias') }} />
      <Tabs.Screen name="definicoes" options={{ title: 'Definições', tabBarIcon: icone('definicoes') }} />
    </Tabs>
  );
}
