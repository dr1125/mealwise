import AsyncStorage from '@react-native-async-storage/async-storage';
import { useEffect, useRef } from 'react';
import { View } from 'react-native';
import { WebView } from 'react-native-webview';
import { parecidos } from './parecidos';

// O modelo precisa de um browser: corre numa página escondida, dentro do telemóvel. Da Internet só vem o modelo, e só da primeira vez.
const PAGINA = 'https://dr1125.github.io/mealwise/ia/motor.html?v=1';

type Pedido = { uri: string; progresso: (parte: number) => void; pronto: (v: number[]) => void; falhou: (e: Error) => void };
const pedidos = new Map<number, Pedido>();
let ultimo = 0;
/** Entrega um pedido à página; null enquanto ela não está pronta. */
let enviar: ((n: number) => void) | null = null;

export const jaDescarregado = async () => (await AsyncStorage.getItem('ia')) !== null;

/** `uri` é a imagem em si («data:…»): a página não chega aos ficheiros do telemóvel. Precisa do `Motor` no ecrã. */
export async function reconhecer(uri: string, progresso: (parte: number) => void) {
  const n = ++ultimo;
  const vetor = await new Promise<number[]>((pronto, falhou) => {
    pedidos.set(n, { uri, progresso, pronto, falhou });
    enviar?.(n);
  }).finally(() => pedidos.delete(n));
  AsyncStorage.setItem('ia', '1').catch(() => {});
  return parecidos(vetor);
}

const falharTodos = (motivo: string) => [...pedidos.values()].forEach((p) => p.falhou(new Error(motivo)));

/** Abre a página enquanto está no ecrã; ao sair, liberta a memória do modelo. */
export function Motor() {
  const pagina = useRef<WebView<object>>(null);
  useEffect(() => () => {
    enviar = null;
    falharTodos('fechado');
  }, []);
  return (
    <View style={{ position: 'absolute', width: 1, height: 1, opacity: 0 }} pointerEvents="none" aria-hidden importantForAccessibility="no-hide-descendants">
      <WebView<object>
        ref={pagina}
        source={{ uri: PAGINA }}
        originWhitelist={['https://dr1125.github.io']}
        // Depois da primeira vez, a página abre sem rede.
        cacheMode="LOAD_CACHE_ELSE_NETWORK"
        onMessage={({ nativeEvent }) => {
          const m: { n?: number; pronto?: boolean; parte?: number; vetor?: number[]; erro?: string } = JSON.parse(nativeEvent.data);
          if (m.pronto === false) return falharTodos('motor');
          if (m.pronto) {
            enviar = (n) => pagina.current?.injectJavaScript(`verFoto(${n}, ${JSON.stringify(pedidos.get(n)!.uri)}); true;`);
            return [...pedidos.keys()].forEach(enviar);
          }
          const p = pedidos.get(m.n!);
          if (m.parte !== undefined) p?.progresso(m.parte);
          else if (m.vetor) p?.pronto(m.vetor);
          else p?.falhou(new Error(m.erro));
        }}
        onError={() => falharTodos('sem rede')}
        onHttpError={() => falharTodos('site')}
        // Com pouca memória, o Android pode fechar a página.
        onRenderProcessGone={() => falharTodos('memória')}
      />
    </View>
  );
}
