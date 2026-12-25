// Transforma as descrições de src/pratos.ts nos números que o modelo compara com a fotografia. Correr depois de mudar a lista:
// npm i --no-save @huggingface/transformers && node scripts/vetores.mjs
import { writeFileSync } from 'node:fs';
import { AutoTokenizer, SiglipTextModel } from '@huggingface/transformers';
import { NAO_E_COMIDA, PRATOS } from '../src/pratos.ts';

const MODELO = 'onnx-community/siglip2-base-patch16-224-ONNX';
const ler = await AutoTokenizer.from_pretrained(MODELO);
const modelo = await SiglipTextModel.from_pretrained(MODELO, { dtype: 'q8' });
const unitario = (v) => { const n = Math.hypot(...v); return Array.from(v, (x) => x / n); };
const vetor = async (texto) => unitario((await modelo(ler(texto.toLowerCase(), { padding: 'max_length', max_length: 64, truncation: true }))).pooler_output.data);
const textos = [...PRATOS.map((p) => p.en), ...NAO_E_COMIDA];
const bytes = [];
for (const [i, t] of textos.entries()) {
  const frases = i < PRATOS.length ? [`this is a photo of ${t}.`, t] : [`a photo of ${t}.`];
  const vs = await Promise.all(frases.map(vetor));
  const v = unitario(vs[0].map((_, k) => vs.reduce((s, x) => s + x[k], 0)));
  const maior = Math.max(...v.map(Math.abs));
  bytes.push(...v.map((x) => Math.round((x / maior) * 127)));
}
writeFileSync(new URL('../src/pratos.vetores.json', import.meta.url), JSON.stringify({ textos, vetores: Buffer.from(Int8Array.from(bytes).buffer).toString('base64') }));
