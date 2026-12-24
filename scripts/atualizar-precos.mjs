// Atualiza os preços que vão dentro da app: os do telemóvel (primeira abertura) ou, com --web, os da versão web.
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { juntarPrecos, recolherPrecos } from '../src/recolha.ts';

const web = process.argv.includes('--web');
const ficheiro = new URL(web ? '../src/precos.web.json' : '../src/precos.json', import.meta.url);
const novos = await recolherPrecos(undefined, web ? ['auchan', 'aldi'] : undefined);
const antes = existsSync(ficheiro) ? JSON.parse(readFileSync(ficheiro, 'utf8')).cadeias : novos;
const cadeias = juntarPrecos(antes, novos);
const falharam = Object.keys(novos).filter((c) => cadeias[c] !== novos[c] || !Object.keys(novos[c]).length);
for (const c of Object.keys(novos)) console.log(`${c}: ${Object.keys(novos[c]).length} ingredientes`);
for (const c of falharam) console.log(`::warning::${c}: recolha incompleta, ficam os preços anteriores`);
if (falharam.length === Object.keys(novos).length || (!web && falharam.length)) throw new Error('Preços por atualizar: os sites mudaram ou recusaram os pedidos. O ficheiro não foi alterado.');
writeFileSync(ficheiro, JSON.stringify({ atualizado: new Date().toISOString(), cadeias }, null, 1) + '\n');
