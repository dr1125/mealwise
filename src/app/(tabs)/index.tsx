import { Redirect, useRouter } from 'expo-router';
import { Image, Pressable, ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Cena, Encher, Surgir, Toque } from '../../animacoes';
import { avisosDe } from '../../avisos';
import { Calendario } from '../../calendario';
import { curta, intervalo, porExtenso, segundaDe, somarDias } from '../../datas';
import { Icone, Prato } from '../../desenhos';
import { useEstado } from '../../estado';
import { compararCadeias } from '../../logica';
import { REFEICOES } from '../../receitas';
import { useTema } from '../../tema';
import { Botao, euros, NOME_CADEIA } from '../../ui';

const saudacao = () => {
  const h = new Date().getHours();
  return h >= 6 && h < 12 ? 'Bom dia' : h >= 12 && h < 20 ? 'Boa tarde' : 'Boa noite';
};

export default function Inicio() {
  const { cor, s } = useTema();
  const router = useRouter();
  const { top } = useSafeAreaInsets();
  const { respondeu, hoje, entre, precosDe, recolha, lembretes, comprasDe, mesDe, orcamento } = useEstado();
  if (!respondeu) return <Redirect href={{ pathname: '/etapa/[n]', params: { n: '1' } }} />;

  const segunda = segundaDe(hoje);
  const domingo = somarDias(segunda, 6);
  const semana = entre(segunda, domingo);
  const deHoje = semana.filter((v) => v.dia === hoje);
  const porComprar = semana.filter((v) => v.dia >= hoje && v.r);
  const [melhor] = compararCadeias(comprasDe(porComprar), precosDe(porComprar));
  const doMes = mesDe(hoje.slice(0, 7)).reduce((t, x) => t + x.total, 0);
  // Também aqui, para quem não liga os avisos ou usa a versão web, que não os envia.
  const descongelar = avisosDe(entre(hoje, somarDias(hoje, 1)), { ...lembretes, descongelar: true, cozinhar: false }, new Date(`${hoje}T00:00:00`));
  const abrirDia = (data: string) => router.push({ pathname: '/dia/[data]', params: { data } });

  return (
    <ScrollView contentContainerStyle={[s.pagina, { paddingTop: top + 20 }]}>
      <View style={s.linha}>
        <View style={{ flex: 1 }}>
          <Text role="heading" style={s.pergunta}>{saudacao()}</Text>
          <Text style={s.suave}>{porExtenso(hoje)}</Text>
          {recolha === 'a decorrer' && <Text style={s.suave}>A recolher preços e receitas novas…</Text>}
        </View>
        <Image source={require('../../../assets/simbolo.png')} aria-label="MealWise" style={{ width: 60, height: 48 }} />
      </View>

      <Surgir>
      <Toque role="button" onPress={() => abrirDia(hoje)} style={s.destaque}>
        <Cena />
        <View style={{ padding: 20, gap: 14 }}>
        <Text style={{ color: cor.sobreHeroi, fontSize: 20, fontWeight: '800' }}>Hoje à mesa</Text>
        {deHoje.map((v) => (
          <View key={v.refeicao} style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}>
            {v.r && <Prato receita={v.r} tamanho={60} />}
            <View style={{ flex: 1 }}>
              <Text style={{ color: cor.heroiSuave, fontSize: 14 }}>{REFEICOES[v.refeicao]}{v.sobraDe && ', sobras'}</Text>
              <Text style={{ color: cor.sobreHeroi, fontSize: 17, lineHeight: 23, fontWeight: '700' }}>{v.r?.nome ?? 'Escolha outra: esta já não serve'}</Text>
            </View>
          </View>
        ))}
        {!deHoje.length && <Text style={{ color: cor.heroiSuave, fontSize: 16 }}>Ainda não planeou nada para hoje.</Text>}
        </View>
      </Toque>
      </Surgir>

      {descongelar.length > 0 && (
        <View style={[s.cartao, { gap: 4 }]}>
          <Text style={s.forte}>Para amanhã</Text>
          {descongelar.map((a) => <Text key={a.id} style={s.texto}>{a.corpo}</Text>)}
        </View>
      )}

      <Surgir ordem={1} style={{ flexDirection: 'row', gap: 12 }}>
        <Toque role="button" onPress={() => router.push('/nova')} style={[s.atalho, { backgroundColor: cor.laranjaClaro }]}>
          <Icone nome="mais" cor={cor.texto} tamanho={32} />
          <Text style={[s.forte, { flexShrink: 0 }]}>Planear uma refeição</Text>
        </Toque>
        <Toque role="button" onPress={() => router.push('/planear')} style={[s.atalho, { backgroundColor: cor.acentoClaro }]}>
          <Icone nome="calendario" cor={cor.texto} tamanho={32} />
          <Text style={[s.forte, { flexShrink: 0 }]}>Planear vários dias</Text>
        </Toque>
      </Surgir>

      <Surgir ordem={2} style={s.seccao}>
        <Text role="heading" style={s.titulo}>Esta semana</Text>
        <View style={[s.cartao, { gap: 2, padding: 8 }]}>
          {intervalo(segunda, domingo).map((dia) => {
            const refeicoes = semana.filter((v) => v.dia === dia);
            return (
              <Pressable key={dia} role="button" onPress={() => abrirDia(dia)} style={[s.linha, { minHeight: 56, padding: 8, borderRadius: 12 }, dia === hoje && { backgroundColor: cor.acentoClaro }]}>
                <Text style={[s.forte, { width: 58, flexShrink: 0 }, dia === hoje && { color: cor.acento }, dia < hoje && { color: cor.suave }]}>{curta(dia)}</Text>
                <View style={{ flex: 1 }}>
                  {refeicoes.map((v) => <Text key={v.refeicao} numberOfLines={1} style={[s.texto, dia < hoje && { color: cor.suave }]}>{v.r?.nome ?? 'Escolha outra'}</Text>)}
                  {!refeicoes.length && <Text style={s.suave}>Por planear</Text>}
                </View>
                {refeicoes[0]?.r && <Prato receita={refeicoes[0].r} tamanho={36} />}
              </Pressable>
            );
          })}
        </View>
        {porComprar.length > 0 && (
          <>
            <Text style={s.suave}>{!melhor.compras.length && !melhor.faltam.length ? 'Tem em casa tudo o que precisa. ' : ''}Compras {hoje === domingo ? 'de hoje' : 'de hoje a domingo'}: cerca de {euros(melhor.total)} no {NOME_CADEIA[melhor.cadeia]}{melhor.faltam.length > 0 && ', com preços em falta'}.</Text>
            <Botao aoTocar={() => router.push({ pathname: '/compras', params: { de: hoje, ate: domingo } })}>Ver lista de compras</Botao>
          </>
        )}
      </Surgir>

      <Toque role="button" onPress={() => router.push('/mes')} style={[s.cartao, { gap: 10 }]}>
        <View style={s.linha}>
          <Text style={s.titulo}>O meu mês</Text>
          <Text style={s.preco}>{euros(doMes)}</Text>
        </View>
        {orcamento !== null && (
          <View style={{ height: 10, borderRadius: 5, backgroundColor: cor.linha, overflow: 'hidden' }}>
            <Encher style={{ height: 10, borderRadius: 5, width: `${Math.min(100, (doMes / orcamento) * 100)}%`, backgroundColor: doMes > orcamento ? cor.erro : cor.acento }} />
          </View>
        )}
        <Text style={s.suave}>{orcamento === null ? 'Compras previstas. Toque para ver quanto poupa.' : `Previsto, de ${euros(orcamento)} de orçamento. Toque para ver quanto poupa.`}</Text>
      </Toque>

      <View style={s.seccao}>
        <Text role="heading" style={s.titulo}>Calendário</Text>
        <Calendario aoTocar={abrirDia} />
        <Text style={s.suave}>Os dias com ponto têm refeições planeadas. Toque num dia para as ver.</Text>
      </View>
    </ScrollView>
  );
}
