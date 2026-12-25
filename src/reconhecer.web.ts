import { NAO_E_COMIDA, PRATOS, type PratoFoto } from './pratos';
import dados from './pratos.vetores.json';

// O modelo (SigLIP 2) corre no próprio telemóvel: a fotografia não é enviada para lado nenhum.
const CACHE = 'mealwise-ia';
const LADO = 224;
const pasta = () => new URL('ia/', (document.querySelector<HTMLLinkElement>('link[rel=manifest]')?.href.replace('__BASE__/', '') ?? `${location.origin}/`)).href;
const PESADOS = ['siglip2-q4.onnx', 'ort-wasm-simd-threaded.wasm'];
const LEVES = ['ort.wasm.min.js', 'ort-wasm-simd-threaded.mjs'];
const MB = 78;

type Sessao = { inputNames: string[]; run: (e: Record<string, unknown>) => Promise<Record<string, { data: Float32Array }>> };
type Ort = {
  env: { wasm: { numThreads: number; wasmPaths: string; wasmBinary: ArrayBuffer } };
  Tensor: new (tipo: 'float32', dados: Float32Array, forma: number[]) => unknown;
  InferenceSession: { create: (modelo: Uint8Array) => Promise<Sessao> };
};

/** Descarrega uma vez e guarda: da segunda vez funciona sem rede. */
async function buscar(nome: string, chegou: (bytes: number) => void): Promise<ArrayBuffer> {
  const url = pasta() + nome;
  const cache = await caches.open(CACHE);
  const guardado = await cache.match(url);
  if (guardado) return guardado.arrayBuffer();
  const r = await fetch(url);
  if (!r.ok || !r.body) throw new Error(`${nome}: ${r.status}`);
  const partes: Uint8Array<ArrayBuffer>[] = [];
  const leitor = r.body.getReader();
  for (let p = await leitor.read(); !p.done; p = await leitor.read()) {
    partes.push(p.value);
    chegou(p.value.length);
  }
  const tudo = new Blob(partes);
  // Sem espaço para guardar, funciona na mesma: volta a descarregar da próxima vez.
  await cache.put(url, new Response(tudo)).catch(() => {});
  return tudo.arrayBuffer();
}

let sessao: Promise<{ ort: Ort; s: Sessao }> | null = null;
async function abrir(progresso: (parte: number) => void) {
  let bytes = 0;
  const chegou = (n: number) => progresso(Math.min(0.99, (bytes += n) / (MB * 1e6)));
  const [modelo, wasm] = await Promise.all(PESADOS.map((f) => buscar(f, chegou)));
  await caches.open(CACHE).then((c) => c.addAll(LEVES.map((f) => pasta() + f))).catch(() => {}); // sem rede, ficam os guardados
  await new Promise<void>((pronto, falhou) => {
    const script = document.createElement('script');
    script.src = `${pasta()}ort.wasm.min.js`;
    script.onload = () => pronto();
    script.onerror = () => falhou(new Error('ort'));
    document.head.append(script);
  });
  const { ort } = window as unknown as { ort: Ort };
  Object.assign(ort.env.wasm, { numThreads: 1, wasmPaths: pasta(), wasmBinary: wasm });
  return { ort, s: await ort.InferenceSession.create(new Uint8Array(modelo)) };
}

/** Pontos da imagem em 224×224, de -1 a 1. Reduz para metade de cada vez, para não perder detalhe. */
async function pontos(uri: string) {
  const img = new Image();
  img.src = uri;
  await img.decode();
  let fonte: CanvasImageSource = img;
  let [l, a] = [img.naturalWidth, img.naturalHeight];
  for (let fim = false; !fim; ) {
    fim = l <= LADO * 2 && a <= LADO * 2;
    [l, a] = fim ? [LADO, LADO] : [Math.max(LADO, Math.round(l / 2)), Math.max(LADO, Math.round(a / 2))];
    const tela = document.createElement('canvas');
    [tela.width, tela.height] = [l, a];
    const c = tela.getContext('2d')!;
    c.imageSmoothingQuality = 'high';
    c.drawImage(fonte, 0, 0, l, a);
    fonte = tela;
    if (!fim) continue;
    const { data } = c.getImageData(0, 0, LADO, LADO);
    const v = new Float32Array(3 * LADO * LADO);
    for (let p = 0; p < LADO * LADO; p++) for (let k = 0; k < 3; k++) v[k * LADO * LADO + p] = data[p * 4 + k] / 127.5 - 1;
    return v;
  }
  throw new Error('imagem');
}

const vetores = Int8Array.from(atob(dados.vetores), (c) => c.charCodeAt(0));
const TAMANHO = vetores.length / dados.textos.length;
function semelhanca(v: Float32Array, i: number) {
  let soma = 0;
  let norma = 0;
  for (let k = 0; k < TAMANHO; k++) {
    const t = vetores[i * TAMANHO + k];
    soma += v[k] * t;
    norma += t * t;
  }
  return soma / Math.sqrt(norma);
}

export const reconhecedor = {
  mb: MB,
  descarregado: async () => 'caches' in window && Boolean(await caches.match(pasta() + PESADOS[0])),
  /** Os pratos mais parecidos, do mais para o menos provável; vazio quando não parece comida. */
  async reconhecer(uri: string, progresso: (parte: number) => void): Promise<PratoFoto[]> {
    sessao ??= abrir(progresso);
    const { ort, s } = await sessao.catch((e) => {
      sessao = null; // para poder tentar outra vez
      throw e;
    });
    const r = await s.run({ [s.inputNames[0]]: new ort.Tensor('float32', await pontos(uri), [1, 3, LADO, LADO]) });
    const v = r.pooler_output.data;
    const ordem = Array.from({ length: PRATOS.length + NAO_E_COMIDA.length }, (_, i) => ({ i, x: semelhanca(v, i) })).sort((a, b) => b.x - a.x);
    return ordem[0].i >= PRATOS.length ? [] : ordem.filter(({ i }) => i < PRATOS.length).slice(0, 5).map(({ i }) => PRATOS[i]);
  },
};
export type Reconhecedor = typeof reconhecedor;
