// Gera a versão web em dist/. BASE_URL: pasta do site, por exemplo /mealwise.
import { execSync } from 'node:child_process';
import { readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';

execSync('npx expo export -p web --clear', { stdio: 'inherit' });
const html = readFileSync('dist/index.html', 'utf8').replaceAll('__BASE__', process.env.BASE_URL ?? '');
writeFileSync('dist/index.html', html);
writeFileSync('dist/404.html', html); // o GitHub Pages mostra-a nos endereços internos da app
const ficheiros = readdirSync('dist', { recursive: true }).map((f) => f.replaceAll('\\', '/')).filter((f) => statSync(`dist/${f}`).isFile() && /^(_expo|assets)\//.test(f));
writeFileSync('dist/sw.js', readFileSync('dist/sw.js', 'utf8').replace('__FICHEIROS__', JSON.stringify(['./', ...ficheiros])));
