// O modelo (SigLIP 2) corre no próprio telemóvel: a fotografia não é enviada para lado nenhum.
// Usado pelo site e, dentro de motor.html, pela app Android.
(() => {
  const PASTA = new URL('.', document.currentScript.src).href;
  const CACHE = 'mealwise-ia';
  const LADO = 224;
  const PESADOS = ['siglip2-q4.onnx', 'ort-wasm-simd-threaded.wasm'];
  const LEVES = ['motor.js', 'ort.wasm.min.js', 'ort-wasm-simd-threaded.mjs'];
  const BYTES = 78e6;

  /** Descarrega uma vez e guarda: da segunda vez funciona sem rede. */
  async function buscar(nome, chegou) {
    const url = PASTA + nome;
    const cache = await caches.open(CACHE);
    const guardado = await cache.match(url);
    if (guardado) return guardado.arrayBuffer();
    const r = await fetch(url);
    if (!r.ok || !r.body) throw new Error(`${nome}: ${r.status}`);
    const partes = [];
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

  let sessao = null;
  async function abrir(progresso) {
    let bytes = 0;
    const chegou = (n) => progresso(Math.min(0.99, (bytes += n) / BYTES));
    const [modelo, wasm] = await Promise.all(PESADOS.map((f) => buscar(f, chegou)));
    await caches.open(CACHE).then((c) => c.addAll(LEVES.map((f) => PASTA + f))).catch(() => {}); // sem rede, ficam os guardados
    await new Promise((pronto, falhou) => {
      const script = document.createElement('script');
      script.src = `${PASTA}ort.wasm.min.js`;
      script.onload = pronto;
      script.onerror = () => falhou(new Error('ort'));
      document.head.append(script);
    });
    Object.assign(ort.env.wasm, { numThreads: 1, wasmPaths: PASTA, wasmBinary: wasm });
    return ort.InferenceSession.create(new Uint8Array(modelo));
  }

  /** Pontos da imagem em 224×224, de -1 a 1. Reduz para metade de cada vez, para não perder detalhe. */
  async function pontos(uri) {
    const img = new Image();
    img.src = uri;
    await img.decode();
    let fonte = img;
    let [l, a] = [img.naturalWidth, img.naturalHeight];
    for (;;) {
      const fim = l <= LADO * 2 && a <= LADO * 2;
      [l, a] = fim ? [LADO, LADO] : [Math.max(LADO, Math.round(l / 2)), Math.max(LADO, Math.round(a / 2))];
      const tela = document.createElement('canvas');
      [tela.width, tela.height] = [l, a];
      const c = tela.getContext('2d');
      c.imageSmoothingQuality = 'high';
      c.drawImage(fonte, 0, 0, l, a);
      fonte = tela;
      if (!fim) continue;
      const { data } = c.getImageData(0, 0, LADO, LADO);
      const v = new Float32Array(3 * LADO * LADO);
      for (let p = 0; p < LADO * LADO; p++) for (let k = 0; k < 3; k++) v[k * LADO * LADO + p] = data[p * 4 + k] / 127.5 - 1;
      return v;
    }
  }

  window.motor = {
    descarregado: async () => 'caches' in window && Boolean(await caches.match(PASTA + PESADOS[0])),
    /** Os números que descrevem a fotografia. */
    async ver(uri, progresso) {
      sessao ??= abrir(progresso);
      const s = await sessao.catch((e) => {
        sessao = null; // para poder tentar outra vez
        throw e;
      });
      const r = await s.run({ [s.inputNames[0]]: new ort.Tensor('float32', await pontos(uri), [1, 3, LADO, LADO]) });
      return Array.from(r.pooler_output.data);
    },
  };
})();
