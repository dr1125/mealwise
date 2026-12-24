import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { Estado } from '../estado';
import { Tema, useTema } from '../tema';

function Ecras() {
  const { cor, eEscuro } = useTema();
  return (
    <>
      <StatusBar style={eEscuro ? 'light' : 'dark'} />
      <Stack screenOptions={{ title: 'MealWise', headerStyle: { backgroundColor: cor.fundo }, headerTintColor: cor.texto, headerShadowVisible: false, contentStyle: { backgroundColor: cor.fundo } }}>
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        <Stack.Screen name="escolher" options={{ title: 'Escolher refeições' }} />
        <Stack.Screen name="dia/[data]" options={{ title: 'Dia' }} />
        <Stack.Screen name="nova" options={{ title: 'Planear uma refeição' }} />
        <Stack.Screen name="planear" options={{ title: 'Planear vários dias' }} />
        <Stack.Screen name="plano" options={{ title: 'Refeições planeadas' }} />
        <Stack.Screen name="compras" options={{ title: 'Lista de compras' }} />
        <Stack.Screen name="mesa" options={{ title: 'Para quem é?' }} />
        <Stack.Screen name="mes" options={{ title: 'O meu mês' }} />
        <Stack.Screen name="minha" options={{ title: 'Receita minha' }} />
        <Stack.Screen name="cozinhar/[id]" options={{ title: 'Cozinhar' }} />
        <Stack.Screen name="receita/[id]" options={{ title: 'Receita' }} />
      </Stack>
    </>
  );
}

export default function Layout() {
  return (
    <Tema>
      <Estado>
        <Ecras />
      </Estado>
    </Tema>
  );
}
