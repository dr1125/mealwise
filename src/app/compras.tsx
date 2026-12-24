import { Redirect, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Linking, Pressable, ScrollView, Share, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Pulo } from '../animacoes';
import { eData, periodo } from '../datas';
import { useEstado } from '../estado';
import { cuidadosCom, INGREDIENTES, nomePara } from '../ingredientes';
import { compararCadeias, cuidadosDe, somarRefeicoes } from '../logica';
import { useTema } from '../tema';
import { Botao, euros, NOME_CADEIA, quantidade, SEM_PRECOS } from '../ui';

type Linha = { id: string; nome: string; nota?: string; custo?: number; url?: string };

export default function Compras() {
  const { s } = useTema();
  const { bottom } = useSafeAreaInsets();
  const { de, ate } = useLocalSearchParams<{ de: string; ate: string }>();
  const { entre, pedido, precosDe, dataPrecos, carrinho, alternarCarrinho, arrumarCompras, comprasDe, mudarPedido } = useEstado();
  const [escolhida, setEscolhida] = useState<string | null>(null);
  const refeicoes = eData(de) && eData(ate) ? entre(de, ate) : [];
  const receitas = refeicoes.map((v) => v.r).filter((r) => r !== undefined);
  if (!receitas.length) return <Redirect href="/" />;

  const tudo = somarRefeicoes(refeicoes, pedido, INGREDIENTES);
  const quantidades = comprasDe(refeicoes);
  const emCasa = Object.keys(tudo).filter((id) => !(id in quantidades));
  const cestos = compararCadeias(quantidades, precosDe(refeicoes));
  const cuidados = cuidadosDe(refeicoes, pedido);
  const especiais = Object.keys(tudo).some((id) => cuidadosCom(id, cuidados[id]).length);
  const cesto = cestos.find((c) => c.cadeia === escolhida) ?? cestos[0];
  const basicos = [...new Set(receitas.flatMap((r) => Object.keys(r.ingredientes)))].filter((id) => !INGREDIENTES[id].produto && id !== 'agua').map((id) => INGREDIENTES[id].nome.toLowerCase());
  const quanto = (id: string) => `${nomePara(id, cuidados[id])}: ${quantidade(quantidades[id], INGREDIENTES[id].unidade)}`;

  const linhas: Linha[] = [
    ...cesto.compras.map((c) => {
      const { unidade } = INGREDIENTES[c.id];
      const { tamanho, url } = c.oferta;
      return { id: c.id, nome: quanto(c.id), url, custo: c.custo, nota: tamanho === null ? 'Avulso, preço ao kg' : `Comprar ${c.embalagens} × ${quantidade(unidade === 'un' ? Math.round(tamanho) : tamanho > 0.3 ? Math.round(tamanho * 100) / 100 : tamanho, unidade)}` };
    }),
    ...cesto.faltam.map((id) => ({ id, nome: quanto(id), nota: 'Sem preço nesta cadeia' })),
    ...[...new Set(receitas.flatMap((r) => r.outros ?? []))].map((nome) => ({ id: `outro:${nome}`, nome, nota: 'Das suas receitas, sem preço' })),
  ];
  const vistos = linhas.filter((l) => carrinho.includes(l.id));

  function partilhar() {
    const porComprar = linhas.filter((l) => !carrinho.includes(l.id)).map((l) => `☐ ${l.nome}`);
    Share.share({ message: [`Lista de compras MealWise, ${periodo(de, ate)} (${NOME_CADEIA[cesto.cadeia]})`, ...porComprar].join('\n') }).catch(() => {});
  }

  return (
    <ScrollView contentContainerStyle={[s.pagina, { paddingBottom: bottom + 24 }]}>
      {Object.keys(quantidades).length > 0 && (
        <View style={s.seccao}>
          <Text style={s.suave}>Para {receitas.length === 1 ? 'a refeição' : `as ${receitas.length} refeições`} de {periodo(de, ate)}.</Text>
          <Text role="heading" style={s.titulo}>Comparar supermercados</Text>
          {cestos.map((c) => {
            const ativa = c.cadeia === cesto.cadeia;
            return (
              <Pressable key={c.cadeia} role="radio" aria-checked={ativa} onPress={() => setEscolhida(c.cadeia)} style={[s.cartao, ativa && s.cartaoAtivo]}>
                <View style={s.linha}>
                  <Text style={[s.texto, { fontWeight: '600' }]}>{NOME_CADEIA[c.cadeia]}</Text>
                  {c.faltam.length === 0 ? <Text style={s.preco}>{euros(c.total)}</Text> : <Text style={s.suave}>{c.faltam.length === 1 ? 'Falta 1 preço' : `Faltam ${c.faltam.length} preços`}</Text>}
                </View>
              </Pressable>
            );
          })}
          <Text style={s.suave}>Preços online de {dataPrecos}. Podem variar na loja. Ainda sem preços: {SEM_PRECOS}.</Text>
        </View>
      )}

      <View style={s.seccao}>
        {linhas.length ? (
          <>
            <View style={s.linha}>
              <Text role="heading" style={s.titulo}>Lista no {NOME_CADEIA[cesto.cadeia]}</Text>
              <Text style={s.suave} aria-live="polite">{vistos.length} de {linhas.length}</Text>
            </View>
            <View style={[s.cartao, { gap: 0, paddingVertical: 6 }]}>
              {linhas.map((l) => {
                const visto = carrinho.includes(l.id);
                return (
                  <View key={l.id} style={[s.linha, { minHeight: 56 }, visto && { opacity: 0.55 }]}>
                    <Pressable role="checkbox" aria-checked={visto} aria-label={l.nome} onPress={() => alternarCarrinho(l.id)} style={{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 56 }}>
                      <Pulo valor={visto} style={[s.quadrado, visto && s.quadradoMarcado]}>{visto && <Text style={s.visto}>✓</Text>}</Pulo>
                      <View style={{ flex: 1 }}>
                        <Text style={[s.texto, visto && { textDecorationLine: 'line-through' }]}>{l.nome}</Text>
                        <Text style={s.suave}>{l.nota}</Text>
                      </View>
                    </Pressable>
                    {l.url && (
                      <Pressable role="link" aria-label={`Ver ${l.nome} na loja`} onPress={() => Linking.openURL(l.url!)} style={[s.toque, { alignItems: 'flex-end' }]}>
                        <Text style={s.texto}>{euros(l.custo!)}</Text>
                        <Text style={[s.suave, { textDecorationLine: 'underline' }]}>ver</Text>
                      </Pressable>
                    )}
                  </View>
                );
              })}
            </View>
            {vistos.length > 0 && <Botao aoTocar={() => arrumarCompras(vistos.map((l) => l.id))}>{`Já comprei: guardar ${vistos.length === 1 ? '1 ingrediente' : `${vistos.length} ingredientes`} em casa`}</Botao>}
            {vistos.length < linhas.length && <Botao secundario aoTocar={partilhar}>Partilhar lista</Botao>}
          </>
        ) : (
          <Text style={s.texto}>Não precisa de comprar nada: já tem tudo em casa.</Text>
        )}
      </View>

      <View style={s.seccao}>
        {emCasa.length > 0 && (
          <>
            <Text role="heading" style={s.titulo}>Já tem em casa</Text>
            <Text style={s.suave}>Confirme se chega. Desmarque o que quer comprar.</Text>
            <View style={s.caixas}>
              {emCasa.map((id) => (
                <Pressable key={id} role="checkbox" aria-checked aria-label={nomePara(id, cuidados[id])} onPress={() => mudarPedido({ despensa: pedido.despensa.filter((x) => x !== id) })} style={[s.caixa, s.cartaoAtivo]}>
                  <View style={[s.quadrado, s.quadradoMarcado]}><Text style={s.visto}>✓</Text></View>
                  <Text style={s.texto}>{nomePara(id, cuidados[id])}: {quantidade(tudo[id], INGREDIENTES[id].unidade)}</Text>
                </Pressable>
              ))}
            </View>
          </>
        )}
        {especiais && <Text style={s.suave}>As versões especiais são as que a loja anuncia no nome do produto. Confirme sempre o rótulo.</Text>}
        <Text style={s.suave}>Confirme também se tem: {[...new Set(['sal', 'pimenta', 'azeite', ...basicos])].join(', ')}. Não estão no total.</Text>
      </View>
    </ScrollView>
  );
}
