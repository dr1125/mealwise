import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { avisosDe, horasDeAgua, mudarHora, temposDe } from './avisos.ts';
import { GRUPOS, INGREDIENTES, nomePara, normalizar, reconhecer, RESTRICOES, trocasDe } from './ingredientes.ts';
import { candidatas, chaveVaga, comprar, cumpreCasa, emFalta, juntarNaAgenda, lerMesa, mesaPropria, resumoDoMes, somarRefeicoes, semDespensa, compararCadeias, custoPorDose, podeComer, precosPara, doses, lerOrcamento, orcamentoPara, planear, restricoesDe, somar, vagasDoPeriodo } from './logica.ts';
import { diaDaSemana, eData, intervalo, mudarMes, periodo, segundaDe, semanasDoMes, somarDias } from './datas.ts';
import { NAO_E_COMIDA, PRATOS } from './pratos.ts';
import { beber, BEBIDAS, calcularMetas, comerPrato, corpoValido, comer, lerValor, somarDia } from './diario.ts';
import { fotoDe } from './fotos.ts';
import { cumpreTodos, fiavel, kcalDe, nutricao, OBJETIVOS, objetivosDe, TABELA } from './nutricao.ts';
import { EQUIPAMENTO, RECEITAS } from './receitas.ts';
import { associar, declaraSem, lerAldi, lerAuchan, lerIngrediente, lerPingoDoce, lerReceita } from './recolha.ts';

const { cadeias } = JSON.parse(readFileSync(new URL('./precos.json', import.meta.url), 'utf8'));
const DIAS = ['seg', 'ter', 'qua', 'qui', 'sex', 'sab', 'dom'];
const pedido = { adultos: 2, criancas: 1, restricoes: [], despensa: [], casa: 'todas', equipamento: Object.keys(EQUIPAMENTO), dias: DIAS, refeicoes: ['pequenoalmoco', 'almoco', 'lanche', 'jantar'], orcamento: '' };
const acaso = () => { let s = 7; return () => (s = (s * 16807) % 2147483647) / 2147483647; };
const semana = (p) => vagasDoPeriodo('2026-12-28', '2027-01-03', p.dias, p.refeicoes); // de segunda a domingo
const planearSemana = (p, escolhidas) => planear(semana(p), p, escolhidas, INGREDIENTES, cadeias, acaso());
const plano = (p) => planearSemana({ ...pedido, ...p }, RECEITAS);
const receita = (id) => RECEITAS.find((r) => r.id === id);
const custo = (vagas) => compararCadeias(somar(vagas.map((v) => receita(v.receita)), doses(pedido), INGREDIENTES), cadeias)[0];

test('compra embalagens inteiras, ou ao peso, e escolhe a mais barata para a quantidade', () => {
  const avulso = { preco: 1.5, tamanho: null, url: '' };
  const saco = { preco: 2, tamanho: 2, url: '' };
  assert.equal(comprar('x', 0.2, [saco, avulso]).custo, 0.3);
  assert.equal(comprar('x', 1.8, [saco, avulso]).custo, 2);
  assert.equal(comprar('x', 2.5, [saco]).embalagens, 2);
  assert.equal(comprar('x', 12, [{ preco: 3, tamanho: 11.96, url: '' }]).embalagens, 1);
  assert.equal(comprar('x', 1, undefined), null);
});

test('nenhuma refeição planeada tem algo que a pessoa não pode comer', () => {
  for (const x of Object.keys(RESTRICOES))
    for (const v of plano({ restricoes: [x] })) {
      const r = receita(v.receita);
      // Só pode ter um ingrediente proibido se o que se compra for a versão que declara não o ter.
      for (const id of Object.keys(r.ingredientes).filter((i) => INGREDIENTES[i].tags.includes(x)))
        assert.ok(Object.values(precosPara([{ r }], { restricoes: [x] }, INGREDIENTES, cadeias)).flatMap((c) => c[id] ?? []).every((o) => o.sem.includes(x)) && INGREDIENTES[id].produto, `${r.id} tem ${x}`);
    }
  const ids = (restricoes) => candidatas({ ...pedido, restricoes }, 'jantar', RECEITAS, INGREDIENTES, cadeias).map((r) => r.id);
  assert.ok(ids([]).includes('bifanas-arroz'));
  assert.ok(!ids(['porco']).includes('bifanas-arroz') && ids(['porco']).includes('bolonhesa'));
  assert.ok(!ids(['carne']).some((id) => /frango|bifanas|^bolonhesa$/.test(id)));
});

test('lê no nome do produto o que ele declara não ter', () => {
  const sem = (nome) => declaraSem(normalizar(nome)).sem;
  assert.deepEqual(sem('FLOCOS CEM PORCENTO AVEIA FINOS SEM GLÚTEN 400G'), ['gluten']);
  assert.deepEqual(sem('MASSA FOLHADA SEM GLÚTEN E LACTOSE PASTA DO DIA280G'), ['gluten', 'lactose']);
  assert.deepEqual(sem('PIZZA SEM GLUTÉN E SEM LACTOSE'), ['gluten', 'lactose']);
  assert.deepEqual(sem('NATAS UHT MIMOSA CULINARIA S/LACTOSE 200 ML'), ['lactose']);
  assert.deepEqual(sem('LEITE MIMOSA UHT ESPECIAL 0% LACTOSE MEIO GORDO 1L'), ['lactose']);
  for (const x of ['Manteiga sem sal', 'Flocos de aveia', 'Pão de forma sem côdea', 'Ovos com leite']) assert.deepEqual(sem(x), [], x);
  const { aveia } = associar([
    { nome: 'FLOCOS DE AVEIA AUCHAN 1 KG', preco: 1.45, tamanho: 1, url: 'a' }, { nome: 'FLOCOS DE AVEIA AUCHAN 500G', preco: 0.99, tamanho: 0.5, url: 'b' },
    { nome: 'FLOCOS CEM PORCENTO AVEIA FINOS SEM GLÚTEN 400G', preco: 3, tamanho: 0.4, url: 'c' }]);
  assert.deepEqual(aveia.find((o) => o.sem), { preco: 3, tamanho: 0.4, url: 'c', sem: ['gluten'] });
});

test('troca pela versão sem glúten ou sem lactose, com o preço dela, e só quando é segura', () => {
  const normal = { preco: 1, tamanho: 0.5, url: 'n' };
  const especial = (sem, preco = 3) => ({ preco, tamanho: 0.5, url: sem.join(), sem });
  const precos = { x: { esparguete: [normal, especial(['gluten'])], leite: [normal, especial(['lactose'])], pao: [normal, especial(['gluten'])] }, y: { esparguete: [normal], leite: [normal], pao: [normal] } };
  const r = (id) => ({ id, nome: id, refeicoes: ['jantar'], modos: [{ precisa: [], passos: [] }], ingredientes: { [id]: 0.1 } });
  const pode = (id, ...restricoes) => podeComer(r(id), restricoes, INGREDIENTES, precos);
  assert.ok(pode('esparguete', 'gluten') && pode('leite', 'lactose') && pode('pao', 'gluten'));
  // Sem lactose continua a ter leite; o pão sem glúten pode levar ovos ou leite.
  assert.ok(!pode('leite', 'leite') && !pode('pao', 'gluten', 'ovos') && !pode('pao', 'gluten', 'lactose') && !pode('esparguete', 'gluten', 'milho'));
  assert.ok(pode('pao', 'ovos') && !podeComer({ ...r('leite'), tags: ['leite'] }, ['lactose'], INGREDIENTES, precos));
  assert.ok(!podeComer({ ...r('esparguete'), ingredientes: { esparguete: 0.1, molhosoja: 0 } }, ['gluten'], INGREDIENTES, precos));
  const minha = { ...r('esparguete'), minha: true };
  assert.ok(podeComer(minha, ['gluten'], INGREDIENTES, precos) && !podeComer(minha, ['gluten'], INGREDIENTES, { y: precos.y }) && podeComer(minha, [], INGREDIENTES, {}));
  assert.ok(Math.abs(custoPorDose(r('esparguete'), INGREDIENTES, precos, ['gluten']) - 0.6) < 1e-9 && Math.abs(custoPorDose(r('esparguete'), INGREDIENTES, precos) - 0.2) < 1e-9);
  // Um convidado com cuidados só muda os ingredientes da refeição dele, e a loja sem essa versão fica sem preço.
  const refeicoes = [{ r: r('esparguete'), mesa: { adultos: 1, criancas: 0, restricoes: ['gluten'], objetivos: [] } }, { r: r('pao') }];
  const servem = precosPara(refeicoes, { restricoes: [] }, INGREDIENTES, precos);
  assert.deepEqual(servem.x.esparguete.map((o) => o.preco), [3]);
  assert.ok(servem.x.pao.length === 2 && !servem.y.esparguete);
  assert.equal(nomePara('massafolhada', ['gluten', 'lactose']), 'Massa folhada sem glúten e lactose');
  assert.deepEqual(trocasDe(r('esparguete'), ['gluten', 'ovos']), ['esparguete ou outra massa sem glúten']);
});

test('só sugere o que se faz com o equipamento escolhido', () => {
  const ids = (equipamento) => candidatas({ ...pedido, equipamento }, 'jantar', RECEITAS, INGREDIENTES, cadeias).map((r) => r.id);
  assert.ok(ids(['airfryer']).includes('frango-assado') && !ids(['airfryer']).includes('esparguete-atum'));
  assert.deepEqual(ids(['varinha']), ['gaspacho']);
});

test('o plano preenche os dias e refeições pedidos, cada uma do tipo certo e sem repetir à toa', () => {
  const v = plano({ dias: ['seg', 'sab'], refeicoes: ['almoco', 'jantar'] });
  assert.deepEqual(v.map((x) => x.dia + x.refeicao), ['2026-12-28almoco', '2026-12-28jantar', '2027-01-02almoco', '2027-01-02jantar']);
  assert.equal(new Set(v.map((x) => x.receita)).size, 4);
  for (const x of plano({})) assert.ok(receita(x.receita).refeicoes.includes(x.refeicao));
});

test('a semana só usa as refeições escolhidas, e todas entram se couberem', () => {
  const escolhidas = ['tortilha', 'bolonhesa', 'caril-grao'].map(receita);
  const p = { ...pedido, dias: ['seg', 'ter'], refeicoes: ['almoco', 'jantar'] };
  for (const orcamento of ['', '1']) {
    const ids = planearSemana({ ...p, orcamento }, escolhidas).map((v) => v.receita);
    assert.deepEqual([...new Set(ids)].sort(), ['bolonhesa', 'caril-grao', 'tortilha']);
  }
  const semPequenoAlmoco = planearSemana({ ...p, refeicoes: ['pequenoalmoco', 'jantar'] }, escolhidas);
  assert.deepEqual(semPequenoAlmoco.map((v) => v.refeicao), ['jantar', 'jantar']); // sem escolha, o lugar fica por planear
  assert.ok(planearSemana({ ...p, restricoes: ['vaca'] }, escolhidas).every((v) => v.receita !== 'bolonhesa'));
});

test('com poucas escolhidas, o mesmo prato não calha sempre na mesma refeição', () => {
  const v = planearSemana({ ...pedido, refeicoes: ['almoco', 'jantar'] }, ['tortilha', 'bolonhesa'].map(receita));
  assert.equal(new Set(v.filter((x) => x.refeicao === 'almoco').map((x) => x.receita)).size, 2);
  for (const dia of new Set(v.map((x) => x.dia))) assert.equal(new Set(v.filter((x) => x.dia === dia).map((x) => x.receita)).size, 2);
});

test('o orçamento mensal baixa o custo da semana', () => {
  const livre = custo(plano({})).total;
  const alvo = livre * 0.93;
  const p = { orcamento: String((alvo * 52) / 12) };
  assert.ok(Math.abs(orcamentoPara({ ...pedido, ...p }, 28) - alvo) < 0.01);
  assert.ok(custo(plano(p)).total <= alvo);
  assert.ok(custo(plano({ orcamento: '1' })).total < livre); // impossível: aproxima-se o mais que consegue
});

test('datas: meses, anos bissextos, mudança da hora e fim do ano', () => {
  assert.equal(somarDias('2026-12-31', 1), '2027-01-01');
  assert.equal(somarDias('2028-02-28', 1), '2028-02-29');
  assert.equal(intervalo('2027-03-20', '2027-04-05').length, 17); // muda a hora a 28 de março
  assert.equal(diaDaSemana('2026-12-24'), 'qui');
  assert.equal(segundaDe('2026-12-27'), '2026-12-21');
  assert.equal(segundaDe('2026-12-28'), '2026-12-28');
  assert.equal(mudarMes('2026-12', 1), '2027-01');
  assert.equal(mudarMes('2027-01', -1), '2026-12');
  assert.ok(eData('2026-12-24') && !eData('2026-02-30') && !eData('x') && !eData(undefined));
  assert.equal(periodo('2026-12-28', '2027-01-03'), '28 de dezembro a 3 de janeiro');
  for (const mes of ['2026-12', '2027-01', '2027-02', '2028-02']) {
    const semanas = semanasDoMes(mes);
    assert.ok(semanas.every((x) => x.length === 7) && semanas.every((x) => x.some(Boolean)));
    assert.deepEqual(semanas.flat().filter(Boolean), intervalo(`${mes}-01`, somarDias(`${mudarMes(mes, 1)}-01`, -1)));
  }
});

test('um período só tem os dias da semana e as refeições pedidos', () => {
  const v = vagasDoPeriodo('2026-12-24', '2027-01-02', ['sab', 'dom'], ['jantar']);
  assert.deepEqual(v.map((x) => x.dia), ['2026-12-26', '2026-12-27', '2027-01-02']);
  assert.ok(Math.abs(orcamentoPara({ ...pedido, orcamento: '520', dias: ['sab', 'dom'], refeicoes: ['jantar'] }, 1) - 60) < 0.01);
});

test('custo por dose: só a parte usada, na cadeia mais barata que tem tudo', () => {
  const o = (preco, tamanho) => [{ preco, tamanho, url: '' }];
  const r = { ingredientes: { arroz: 0.1, sal: 0, ovos: 2 } };
  assert.equal(custoPorDose(r, INGREDIENTES, { a: { arroz: o(1, 1), ovos: o(3, 12) }, b: { arroz: o(0.1, 1) } }), 0.6);
});

test('uma cadeia com preços em falta nunca aparece como a mais barata', () => {
  const cestos = compararCadeias({ cebola: 1 }, { vazia: {}, ...cadeias });
  assert.equal(cestos[0].faltam.length, 0);
  assert.equal(cestos.at(-1).cadeia, 'vazia');
});

test('doses e orçamento', () => {
  assert.equal(doses(pedido), 2.5);
  assert.equal(lerOrcamento('12,50'), 12.5);
  assert.equal(lerOrcamento(' '), null);
  assert.ok(Number.isNaN(lerOrcamento('abc')) && Number.isNaN(lerOrcamento('-3')));
});

test('as receitas próprias só usam ingredientes conhecidos e têm preço em alguma cadeia', () => {
  for (const r of RECEITAS) {
    for (const id of Object.keys(r.ingredientes)) assert.ok(INGREDIENTES[id], `${r.id}: ${id}`);
    assert.ok(compararCadeias(somar([r], 2, INGREDIENTES), cadeias)[0].faltam.length === 0, `${r.id} sem preço completo`);
  }
});

test('reconhece ingredientes sem confundir os que mudam as intolerâncias', () => {
  assert.equal(reconhecer('cebola-roxa picada Pingo Doce'), 'cebola');
  assert.equal(reconhecer('leite de coco'), 'leitecoco');
  assert.equal(reconhecer('ovo M (gema)'), 'ovos');
  for (const x of ['massa sem glúten', 'leite sem lactose', 'manteiga de amendoim', 'manteiga ou margarina', 'bebida de amêndoa', 'molho pesto']) assert.equal(reconhecer(x), null, x);
});

test('lê quantidades', () => {
  const q = (t) => lerIngrediente(t)?.quantidade.toFixed(3);
  assert.equal(q('2 unid. (300 g) cenoura'), '0.300');
  assert.equal(q('1 e ½ unid. pepino'), '0.375');
  assert.equal(q('2 dente alho'), '0.010');
  assert.equal(q('1,5 dl natas'), '0.150');
  assert.equal(q('3 unid. ovo M'), '3.000');
  assert.equal(lerIngrediente('1 emb. cebola'), null);
});

test('lê preços das páginas, incluindo acentos, granel e artigos à unidade', () => {
  const auchan = (nome, preco, url, medida) => `<div class="product" data-pid="1"><div data-gtm="{&quot;name&quot;:&quot;${nome}&quot;,&quot;id&quot;:&quot;1&quot;,&quot;price&quot;:&quot;${preco}&quot;}"><a href="/pt/x/${url}/1.html"><span class="auc-measures--price-per-unit">${medida}</span>`;
  const itens = associar(lerAuchan(auchan('BR&amp;Oacute;COLOS KG', '2.99', 'brocolos-kg', '1.64 &euro;/un') + auchan('MANJERICAO VASO', '1.79', 'manjericao-vaso', '1.79 &euro;/Un')));
  assert.deepEqual(itens.brocolos, [{ preco: 2.99, tamanho: null, url: 'https://www.auchan.pt/pt/x/brocolos-kg/1.html' }]);
  assert.equal(itens.manjericao, undefined);
  const pd = lerPingoDoce(`<div class="product-tile-pd" data-gtm-info='{&quot;value&quot;:1.19,&quot;items&quot;:[{&quot;item_name&quot;:&quot;Arroz Agulha&quot;,&quot;x&quot;:1}]}'><a href="/home/produtos/a-1.html"><div class="product-unit"> 1 Kg | 1,19 €/Kg </div>`);
  assert.equal(associar(pd).arroz[0].tamanho, 1);
  const aldi = (t) => lerAldi(`<p>Página inicial Produto ${t} ALDI Newsletter</p>{"price":2.89}`, 'u');
  assert.equal(aldi('Cebola 21.12 - 27.12 Cebola 2.89 Embalagem - 3000 g kg = 0.96')[0].tamanho, 3);
  assert.deepEqual(aldi('Cebola Promoção de 28.12 Cebola 2.89 - 3000 g'), []);
});

test('receitas recolhidas: rejeita ingredientes desconhecidos e deteta alergénios escondidos nos passos', () => {
  const pagina = (ingredientes, passos) => `<script type="application/ld+json">${JSON.stringify({ '@type': 'Recipe', name: 'Arroz de frango', recipeYield: 4, recipeCategory: 'Carne', prepTime: 'PT30M', recipeIngredient: ingredientes, recipeInstructions: [{ text: passos }] })}</script>`;
  const base = ['400 g peito de frango', '300 g arroz agulha', '1 q.b. sal'];
  const r = lerReceita(pagina(base, 'Unte com manteiga e leve ao forno. Triture o molho.'), 'https://x/receitas/arroz-de-frango/');
  assert.equal(r.ingredientes.frango, 0.1);
  assert.ok(r.tags.includes('leite'));
  assert.deepEqual(r.modos.map((m) => m.precisa.join()), ['forno,varinha', 'forno,liquidificadora', 'forno,robo']);
  assert.equal(lerReceita(pagina([...base, '20 g ingrediente misterioso'], 'Coza no tacho.'), 'https://x/receitas/a/'), null);
});

test('as fotografias das receitas da app têm crédito; das recolhidas só se aceita a do próprio site', () => {
  for (const r of RECEITAS) {
    const f = fotoDe(r);
    if (f) assert.ok(f.url.startsWith('https://upload.wikimedia.org/') && f.pagina.startsWith('https://commons.wikimedia.org/') && /CC|domínio público/.test(f.credito), r.id);
  }
  assert.equal(fotoDe({ id: 'x', url: 'https://p/r' }), null);
  assert.equal(fotoDe({ id: 'x', url: 'https://p/r', foto: 'https://p/f.jpg' }).pagina, 'https://p/r');
});

test('todos os ingredientes à venda têm valores nutricionais coerentes', () => {
  for (const [id, i] of Object.entries(INGREDIENTES)) assert.ok(!i.produto || TABELA[id], id);
  // Proteína e hidratos dão 4 kcal por grama, a gordura 9 e a fibra 2.
  for (const [id, [kcal, p, g, h, f]] of Object.entries(TABELA)) assert.ok(Math.abs(p * 4 + g * 9 + h * 4 + f * 2 - kcal) <= Math.max(10, kcal * 0.12), `${id}: ${kcal} e não ${p * 4 + g * 9 + h * 4 + f * 2}`);
});

test('cada objetivo tem ideias para as refeições principais e para as leves', () => {
  for (const o of Object.keys(OBJETIVOS))
    for (const m of ['almoco', 'lanche']) assert.ok(RECEITAS.filter((r) => r.refeicoes.includes(m) && cumpreTodos(r, [o])).length >= 2, `${o}, ${m}`);
});

test('os cuidados de saúde deixam de fora o que faz mal a cada um', () => {
  const serve = (id, o) => cumpreTodos(receita(id), [o]);
  for (const id of ['carbonara', 'quiche', 'bacalhau-natas']) assert.ok(!serve(id, 'colesterol'), id);
  for (const id of ['feijoada', 'pao-tomate-presunto', 'frango-teriyaki', 'bacalhau-bras', 'taca-salmao']) assert.ok(!serve(id, 'tensao'), id);
  for (const id of ['arroz-doce', 'granola', 'bolinhas-tamara']) assert.ok(!serve(id, 'diabetes'), id);
  assert.ok(!serve('risoto-cogumelos', 'triglicerideos') && serve('salada-quinoa', 'colesterol'));
  // Uma receita recolhida pode referir álcool só nos passos.
  assert.ok(!cumpreTodos({ ...receita('salada-quinoa'), tags: ['alcool'] }, ['triglicerideos']));
});

test('sem objetivos tudo serve; com vários, só o que cumpre todos', () => {
  assert.ok(RECEITAS.every((r) => cumpreTodos(r, [])));
  const frango = receita('frango-grelhado');
  assert.ok(cumpreTodos(frango, ['proteina', 'musculo', 'poucagordura']) && !cumpreTodos(frango, ['proteina', 'poucoshidratos']));
});

test('uma receita recolhida só conta para objetivos se bater certo com as calorias publicadas', () => {
  const r = { ...receita('frango-grelhado'), url: 'x' };
  const kcal = nutricao(r).kcal;
  assert.ok(!fiavel(r) && objetivosDe(r).length === 0);
  assert.ok(fiavel({ ...r, kcal: kcal * 1.1 }) && !fiavel({ ...r, kcal: kcal * 2 }));
  assert.equal(kcalDe({ ...r, kcal: 480 }), 480);
});

test('a despensa decide que receitas aparecem e o que se compra', () => {
  const r = receita('omelete');
  const ids = Object.keys(r.ingredientes).filter((id) => INGREDIENTES[id].produto);
  assert.equal(emFalta(r, ids, INGREDIENTES).length, 0);
  assert.equal(emFalta({ ...r, outros: ['alheira'] }, ids, INGREDIENTES).join(), 'alheira');
  assert.ok(cumpreCasa(r, { despensa: ids, casa: 'so' }, INGREDIENTES) && !cumpreCasa(r, { despensa: ids.slice(1), casa: 'so' }, INGREDIENTES));
  assert.ok(cumpreCasa(r, { despensa: ids.slice(1), casa: 'quase' }, INGREDIENTES) && cumpreCasa(r, { despensa: [], casa: 'todas' }, INGREDIENTES));
  assert.deepEqual(semDespensa({ arroz: 1, ovos: 6 }, ['arroz']), { ovos: 6 });
  const arrumados = Object.values(GRUPOS).flat();
  assert.deepEqual([...arrumados].sort(), Object.keys(INGREDIENTES).filter((id) => INGREDIENTES[id].produto).sort());
});

test('as sobras saem da agenda quando a refeição de origem muda ou desaparece', () => {
  const origem = { dia: '2026-12-28', refeicao: 'jantar', receita: 'a' };
  const sobra = { dia: '2026-12-29', refeicao: 'almoco', receita: 'a', sobraDe: chaveVaga(origem) };
  const agenda = juntarNaAgenda([origem], [sobra]);
  assert.equal(agenda.length, 2);
  assert.deepEqual(juntarNaAgenda(agenda, [{ ...origem, receita: 'b' }]).map((v) => v.receita), ['b']);
  assert.equal(juntarNaAgenda([sobra], []).length, 0);
  assert.equal(juntarNaAgenda(agenda, [{ ...sobra, receita: 'c', sobraDe: undefined }]).length, 2);
});

test('os lembretes chegam a tempo de descongelar e de cozinhar', () => {
  const l = { descongelar: true, cozinhar: true, almoco: '13:00', jantar: '20:00' };
  const r = receita('frango-grelhado'); // 30 minutos
  const v = { dia: '2026-12-28', refeicao: 'jantar', receita: r.id, r };
  const hora = (a) => a.map((x) => `${x.quando.getDate()} ${x.quando.getHours()}:${x.quando.getMinutes()}`);
  assert.deepEqual(hora(avisosDe([v], l, new Date('2026-12-27T10:00:00'))), ['27 20:0', '28 19:30']);
  assert.deepEqual(hora(avisosDe([v], l, new Date('2026-12-27T21:00:00'))), ['28 19:30']);
  assert.deepEqual(hora(avisosDe([{ ...v, sobraDe: 'x' }], l, new Date('2026-12-27T10:00:00'))), ['28 19:45']);
  assert.equal(avisosDe([v, { ...v, r: undefined }], { ...l, descongelar: false, cozinhar: false }, new Date(0)).length, 0);
  assert.equal(mudarHora('13:00', -30), '12:30');
  assert.equal(mudarHora('23:30', 30), '23:30');
});

test('os temporizadores leem os minutos dos passos, e não as temperaturas', () => {
  assert.deepEqual(temposDe('Asse a 200 °C durante 15 minutos e vire. Mais 10 a 12 min.'), [15, 10]);
  assert.deepEqual(temposDe('Deixe 1 hora no frigorífico.'), [60]);
  assert.deepEqual(temposDe('Junte 200 g de arroz a 74 °C.'), []);
});

test('o resumo do mês soma as semanas e desconta o que há em casa só daqui para a frente', () => {
  const r = receita('frango-grelhado');
  const v = (dia) => ({ dia, refeicao: 'jantar', receita: r.id, r });
  const plano = [v('2026-12-01'), v('2026-12-29'), v('2026-12-30'), v('2027-01-02')];
  const sem = resumoDoMes(plano, '2026-12', '2026-12-24', pedido, INGREDIENTES, cadeias);
  assert.deepEqual(sem.map((s) => [s.de, s.ate, s.refeicoes]), [['2026-12-01', '2026-12-01', 1], ['2026-12-29', '2026-12-30', 2]]);
  const com = resumoDoMes(plano, '2026-12', '2026-12-24', { ...pedido, despensa: ['arroz', 'frango'] }, INGREDIENTES, cadeias);
  assert.equal(com[0].total, sem[0].total);
  assert.ok(com[1].total < sem[1].total && com[1].casa > 0 && sem[1].casa === 0);
});

test('cada refeição conta com quem lá come, e sem mudanças segue as definições', () => {
  const p = { ...pedido, objetivos: [], restricoes: ['leite', 'gluten'] };
  assert.equal(mesaPropria({ adultos: 2, criancas: 1, restricoes: ['gluten', 'leite'], objetivos: [] }, p), undefined);
  const festa = { adultos: 6, criancas: 0, restricoes: ['leite'], objetivos: [] };
  assert.deepEqual(mesaPropria(festa, p), festa);
  assert.deepEqual(lerMesa(JSON.stringify(festa)), festa);
  for (const mau of [undefined, '', 'x', '3', '{}', JSON.stringify({ ...festa, adultos: 0 }), JSON.stringify({ ...festa, adultos: -1 }), JSON.stringify({ ...festa, restricoes: 'leite' })]) assert.equal(lerMesa(mau), undefined);
  const r = receita('frango-grelhado');
  const [id, dose] = Object.entries(r.ingredientes).find(([i]) => INGREDIENTES[i].produto);
  assert.ok(Math.abs(somarRefeicoes([{ r }, { r, mesa: festa }, { r: undefined }], p, INGREDIENTES)[id] - dose * 8.5) < 1e-9);
});

test('o diário soma só o dia pedido, e cada bebida hidrata à sua maneira', () => {
  const r = receita('frango-grelhado');
  const almoco = comer('2026-12-25', r, 'almoco');
  const dia = [almoco, beber('2026-12-25', 'agua', 250), beber('2026-12-25', 'sumo', 200), beber('2026-12-25', 'vinho', 150), beber('2026-12-24', 'agua', 999)];
  const t = somarDia(dia, '2026-12-25');
  assert.ok(Math.abs(t.agua - (250 + 200 * BEBIDAS.sumo.hidrata)) < 1e-9);
  assert.ok(Math.abs(t.kcal - (kcalDe(r) + 90 + 124.5)) < 1e-9);
  assert.equal(somarDia(dia, '2026-12-23').kcal, 0);
  assert.equal(comer('2026-12-25', { ...r, url: 'x', kcal: undefined }), null);
  assert.deepEqual(['1.500', '1,5', '', '250'].map(lerValor), [1500, 1.5, 0, 250]);
  for (const mau of ['abc', '-5', '99999', '1,2,3']) assert.ok(Number.isNaN(lerValor(mau)));
});

test('os objetivos seguem o corpo, a atividade e a dieta, sem descer abaixo do seguro', () => {
  const ana = { peso: 60, altura: 165, idade: 30, sexo: 'mulher', atividade: 'leve' };
  const m = calcularMetas(ana, []);
  assert.deepEqual([m.kcal, m.proteina, m.agua], [1820, 50, 1800]); // repouso 1320,25 x 1,375
  assert.ok(Math.abs(m.proteina * 4 + m.hidratos * 4 + m.gordura * 9 - m.kcal) < 15);
  assert.ok(calcularMetas({ ...ana, sexo: 'homem', peso: 85, altura: 180 }, []).kcal > m.kcal);
  assert.ok(calcularMetas(ana, ['peso']).kcal < m.kcal && calcularMetas(ana, ['musculo']).kcal > m.kcal);
  assert.equal(calcularMetas({ ...ana, peso: 45 }, ['peso']).kcal, calcularMetas({ ...ana, peso: 45 }, []).kcal);
  assert.ok(calcularMetas({ peso: 40, altura: 145, idade: 85, sexo: 'mulher', atividade: 'parado' }, ['peso']).kcal >= 1200);
  for (const mau of [{ idade: 12 }, { peso: NaN }, { altura: 17 }]) assert.equal(corpoValido({ ...ana, ...mau }), false);
});

test('cada prato da fotografia tem valores que batem certo e o seu vetor', () => {
  const { textos, vetores } = JSON.parse(readFileSync(new URL('./pratos.vetores.json', import.meta.url), 'utf8'));
  assert.deepEqual(textos, [...PRATOS.map((p) => p.en), ...NAO_E_COMIDA], 'corra scripts/vetores.mjs');
  assert.equal(Buffer.from(vetores, 'base64').length, textos.length * 768);
  assert.equal(new Set(PRATOS.map((p) => p.nome)).size, PRATOS.length);
  for (const p of PRATOS) {
    const r = comerPrato('2026-12-25', p, 1);
    const soma = r.proteina * 4 + r.hidratos * 4 + r.gordura * 9;
    assert.ok(r.kcal > 15 && r.kcal < 1200 && Math.abs(soma - r.kcal) < Math.max(25, r.kcal * 0.25), `${p.nome}: ${r.kcal} e ${soma}`);
    assert.ok(Math.abs(comerPrato('2026-12-25', p, 2).kcal - 2 * r.kcal) < 1e-6);
  }
});

test('os avisos de água respeitam o intervalo e as horas de sono', () => {
  const l = { agua: true, aguaCada: 30, aguaDe: '08:00', aguaAte: '22:00' };
  const h = horasDeAgua(l);
  assert.deepEqual([h.length, h[0], h[1], h.at(-1)], [29, '08:00', '08:30', '22:00']);
  assert.deepEqual(horasDeAgua({ ...l, aguaCada: 45, aguaAte: '10:00' }), ['08:00', '08:45', '09:30']);
  assert.deepEqual(horasDeAgua({ ...l, aguaCada: 60, aguaDe: '22:30', aguaAte: '01:00' }), ['22:30', '23:30', '00:30']);
  assert.equal(new Set(horasDeAgua({ ...l, aguaCada: 15, aguaDe: '00:30', aguaAte: '00:00' })).size, 95);
  assert.deepEqual(horasDeAgua({ ...l, agua: false }), []);
});
