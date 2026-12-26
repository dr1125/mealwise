import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Platform, Pressable, ScrollView, Text, View } from 'react-native';
import { horasDeAgua, mudarHora } from '../../avisos';
import { Icone, Logotipo, type NomeIcone } from '../../desenhos';
import { ATIVIDADES, corpoValido, lerValor, SEXOS, type Corpo, type Metas } from '../../diario';
import { useEstado } from '../../estado';
import { INGREDIENTES, RESTRICOES } from '../../ingredientes';
import { CASA, lerOrcamento } from '../../logica';
import { pedirPermissao } from '../../notificacoes';
import { OBJETIVOS } from '../../nutricao';
import { EQUIPAMENTO, REFEICOES } from '../../receitas';
import { MODOS, useTema, type ModoCor } from '../../tema';
import { Botao, Caixas, Campo, DIAS, euros } from '../../ui';

const nomes = (ids: string[], todos: Record<string, string>, nada: string) => ids.map((id) => todos[id]).join(', ') || nada;

function Passos({ nome, valor, menos, mais, mudar }: { nome: string; valor: string; menos: string; mais: string; mudar: (sentido: 1 | -1) => void }) {
  const { s } = useTema();
  return (
    <View style={s.linha}>
      <Text style={s.texto}>{nome}</Text>
      <View style={[s.linha, { gap: 8 }]}>
        <Pressable role="button" aria-label={`${nome} ${menos}`} style={s.botaoRedondo} onPress={() => mudar(-1)}><Text style={s.sinal}>−</Text></Pressable>
        <Text style={[s.numero, { minWidth: 62 }]} aria-live="polite">{valor}</Text>
        <Pressable role="button" aria-label={`${nome} ${mais}`} style={s.botaoRedondo} onPress={() => mudar(1)}><Text style={s.sinal}>+</Text></Pressable>
      </View>
    </View>
  );
}

const Hora = ({ nome, valor, mudar }: { nome: string; valor: string; mudar: (h: string) => void }) => (
  <Passos nome={nome} valor={valor} menos="mais cedo" mais="mais tarde" mudar={(sentido) => mudar(mudarHora(valor, sentido * 30))} />
);

const METAS_NOMES: Record<keyof Metas, string> = { kcal: 'Calorias (kcal)', proteina: 'Proteína (g)', hidratos: 'Hidratos (g)', gordura: 'Gordura (g)', agua: 'Água e bebidas (ml)' };

function Meta({ id }: { id: keyof Metas }) {
  const { s } = useTema();
  const { metas, mudarMetas } = useEstado();
  const [texto, setTexto] = useState(() => String(metas[id]).replace('.', ','));
  const mal = !(lerValor(texto) > 0);
  return (
    <View style={{ gap: 6 }}>
      <Campo nome={METAS_NOMES[id]} value={texto} keyboardType="decimal-pad" onChangeText={(t) => { setTexto(t); if (lerValor(t) > 0) mudarMetas({ [id]: lerValor(t) }); }} />
      {mal && <Text role="alert" style={s.erro}>Escreva um número entre 1 e 20000. Até lá, conta o objetivo anterior: {String(metas[id]).replace('.', ',')}.</Text>}
    </View>
  );
}

function Objetivos() {
  const { s } = useTema();
  const { corpo, metas, ajustado, mudarCorpo, limparMetas } = useEstado();
  const texto = (n?: number) => (n ? String(n).replace('.', ',') : '');
  const [f, setF] = useState({ peso: texto(corpo?.peso), altura: texto(corpo?.altura), idade: texto(corpo?.idade) });
  const [sexo, setSexo] = useState<string | undefined>(corpo?.sexo);
  const [atividade, setAtividade] = useState<string>(corpo?.atividade ?? 'leve');
  const [erro, setErro] = useState('');
  const [feito, setFeito] = useState(false);
  // Os campos dos objetivos recomeçam com os valores novos.
  const [versao, setVersao] = useState(0);
  const campo = (k: keyof typeof f, nome: string) => <View style={{ flex: 1 }}><Campo nome={nome} value={f[k]} keyboardType="decimal-pad" onChangeText={(t) => { setF({ ...f, [k]: t }); setFeito(false); }} /></View>;
  function calcular() {
    const c = { peso: lerValor(f.peso), altura: lerValor(f.altura), idade: lerValor(f.idade), sexo, atividade } as Corpo;
    // Quem escreve 1,75 está a pensar em metros.
    if (c.altura > 1 && c.altura < 2.5) c.altura = Math.round(c.altura * 100);
    if (c.idade > 0 && c.idade < 18) return setErro('O cálculo só serve para adultos. Para menores, peça os valores a um pediatra ou nutricionista.');
    if (!sexo) return setErro('Escolha mulher ou homem: a fórmula é diferente.');
    if (!corpoValido(c)) return setErro('Confirme os números: peso em kg, altura em cm e idade em anos.');
    setErro('');
    mudarCorpo(c);
    setFeito(true);
    setVersao(versao + 1);
  }
  return (
    <View style={s.seccao}>
      <Text role="heading" style={s.titulo}>Objetivos do dia</Text>
      <Text style={s.suave}>A app calcula as calorias, os nutrientes e a água a partir dos seus dados e da dieta que escolheu em cima. Ficam só neste telemóvel.</Text>
      <View style={{ flexDirection: 'row', gap: 8 }}>{campo('peso', 'Peso (kg)')}{campo('altura', 'Altura (cm)')}{campo('idade', 'Idade')}</View>
      <Text style={s.forte}>Sexo</Text>
      <Caixas uma opcoes={SEXOS} escolhidas={sexo ? [sexo] : []} mudar={([x]) => { setSexo(x); setFeito(false); }} />
      <Text style={s.forte}>Atividade</Text>
      <Caixas uma opcoes={ATIVIDADES} escolhidas={[atividade]} mudar={([x]) => { setAtividade(x); setFeito(false); }} />
      {erro !== '' && <Text role="alert" style={s.erro}>{erro}</Text>}
      <Botao aoTocar={calcular}>Calcular os meus objetivos</Botao>
      {feito && <Text role="status" style={s.texto}>Pronto: {metas.kcal} kcal e {metas.agua} ml por dia.</Text>}
      <Text style={s.suave}>{corpo ? 'Pode acertar cada valor à mão.' : 'Até lá, contam os valores de referência da UE para um adulto médio.'}</Text>
      {(Object.keys(METAS_NOMES) as (keyof Metas)[]).map((id) => <Meta key={`${id}${versao}`} id={id} />)}
      {metas.kcal < 1200 && <Text style={s.erro}>Menos de 1200 kcal por dia é muito pouco para a maioria dos adultos. Fale primeiro com um profissional de saúde.</Text>}
      {ajustado && <Botao secundario aoTocar={() => { limparMetas(); setVersao(versao + 1); }}>{corpo ? 'Voltar aos valores calculados' : 'Voltar aos valores de referência'}</Botao>}
      <Text style={s.suave}>É uma estimativa, não um conselho médico. Na gravidez, a amamentar, ou com problemas de rins, coração ou alimentação, siga o que lhe disser o médico, também na água.</Text>
    </View>
  );
}

const WEB = Platform.OS === 'web';
const LEMBRAR = { descongelar: 'Descongelar na véspera', cozinhar: 'Hora de cozinhar', agua: 'Beber água' };
type Lembrar = keyof typeof LEMBRAR;

export default function Definicoes() {
  const { cor, s, modo, mudarModo } = useTema();
  const router = useRouter();
  const { pedido: p, minhas, lembretes, mudarLembretes, dataPrecos, recolha, atualizarAgora } = useEstado();
  const [recusado, setRecusado] = useState(false);
  async function lembrar(ligados: string[]) {
    const novos = { descongelar: ligados.includes('descongelar'), cozinhar: ligados.includes('cozinhar'), agua: ligados.includes('agua') };
    const liga = ligados.some((k) => !lembretes[k as Lembrar]);
    const pode = !liga || (await pedirPermissao());
    setRecusado(!pode);
    if (pode) mudarLembretes(novos);
  }
  const mensal = lerOrcamento(p.orcamento);

  // O número é o da pergunta em etapa/[n].
  const perfil: [number, NomeIcone, string, string][] = [
    [1, 'pessoas', 'Pessoas', `${p.adultos} ${p.adultos === 1 ? 'adulto' : 'adultos'}${p.criancas ? ` e ${p.criancas} ${p.criancas === 1 ? 'criança' : 'crianças'}` : ''}`],
    [2, 'proibido', 'Intolerâncias', nomes(p.restricoes, RESTRICOES, 'Nenhuma')],
    [3, 'alvo', 'Dieta e saúde', nomes(p.objetivos, OBJETIVOS, 'Nenhum')],
    [4, 'tacho', 'Cozinha', nomes(p.equipamento, EQUIPAMENTO, 'Nada escolhido')],
    [5, 'casa', 'O que tenho em casa', p.despensa.length ? `${p.casa === 'todas' ? '' : `${CASA[p.casa]}: `}${nomes(p.despensa, Object.fromEntries(p.despensa.map((i) => [i, INGREDIENTES[i]?.nome])), '')}` : 'Nada marcado'],
    [6, 'calendario', 'Dias habituais', nomes(p.dias, DIAS, 'Nenhum')],
    [7, 'ideias', 'Refeições habituais', nomes(p.refeicoes, REFEICOES, 'Nenhuma')],
    [8, 'euro', 'Orçamento mensal', mensal ? euros(mensal) : 'Sem orçamento'],
  ];

  return (
    <ScrollView automaticallyAdjustKeyboardInsets keyboardShouldPersistTaps="handled" contentContainerStyle={[s.pagina, { paddingTop: 8 }]}>
      <View style={s.seccao}>
        <Text role="heading" style={s.titulo}>Sobre mim</Text>
        <Text style={s.suave}>Fica guardado neste telemóvel e conta em todas as ideias e planos.</Text>
        <View style={[s.cartao, { paddingVertical: 4, gap: 0 }]}>
          {perfil.map(([n, icone, nome, valor], i) => (
            <Pressable
              key={n}
              role="button"
              aria-label={`${nome}: ${valor}`}
              onPress={() => router.push({ pathname: '/etapa/[n]', params: { n: String(n), editar: '1' } })}
              style={[s.linha, { minHeight: 64, paddingVertical: 10, borderTopWidth: i ? 1 : 0, borderColor: cor.linha }]}
            >
              <Icone nome={icone} cor={cor.acento} />
              <View style={{ flex: 1 }}>
                <Text style={s.forte}>{nome}</Text>
                <Text numberOfLines={2} style={s.suave}>{valor}</Text>
              </View>
              <Icone nome="seguinte" cor={cor.inativo} tamanho={18} />
            </Pressable>
          ))}
        </View>
      </View>

      <Objetivos />

      <View style={s.seccao}>
        <Text role="heading" style={s.titulo}>As minhas receitas</Text>
        {minhas.map((r) => (
          <Pressable key={r.id} role="button" onPress={() => router.push({ pathname: '/receita/[id]', params: { id: r.id } })} style={[s.cartao, s.linha]}>
            <Text style={s.forte}>{r.nome}</Text>
            <Icone nome="seguinte" cor={cor.inativo} tamanho={18} />
          </Pressable>
        ))}
        <Botao secundario aoTocar={() => router.push('/minha')}>Juntar receita</Botao>
      </View>

      <View style={s.seccao}>
        <Text role="heading" style={s.titulo}>Lembretes</Text>
        <Text style={s.suave}>{WEB ? 'Na véspera, o Início mostra o que é preciso descongelar. Nesta versão, a app não envia avisos.' : 'Avisos sobre o que planeou e para beber água. Podem chegar uns minutos depois da hora.'}</Text>
        {!WEB && <Caixas opcoes={LEMBRAR} escolhidas={Object.keys(LEMBRAR).filter((k) => lembretes[k as Lembrar])} mudar={lembrar} />}
        {recusado && <Text role="alert" style={s.erro}>O telemóvel não deixa a app enviar avisos. Autorize as notificações da MealWise nas definições do telemóvel.</Text>}
        {lembretes.descongelar && <Text style={s.suave}>O aviso para descongelar chega às 20:00 da véspera.</Text>}
        {lembretes.cozinhar && (
          <>
            <Hora nome="Almoço à mesa" valor={lembretes.almoco} mudar={(almoco) => mudarLembretes({ almoco })} />
            <Hora nome="Jantar à mesa" valor={lembretes.jantar} mudar={(jantar) => mudarLembretes({ jantar })} />
          </>
        )}
        {lembretes.agua && (
          <>
            <Passos nome="Beber água a cada" valor={`${lembretes.aguaCada} min`} menos="menos tempo" mais="mais tempo" mudar={(sentido) => mudarLembretes({ aguaCada: Math.min(240, Math.max(15, lembretes.aguaCada + sentido * 15)) })} />
            <Hora nome="Primeiro aviso" valor={lembretes.aguaDe} mudar={(aguaDe) => mudarLembretes({ aguaDe })} />
            <Hora nome="Não avisar depois das" valor={lembretes.aguaAte} mudar={(aguaAte) => mudarLembretes({ aguaAte })} />
            <Text style={s.suave} aria-live="polite">Avisos por dia: {horasDeAgua(lembretes).length}, todos os dias, mesmo sem abrir a app.</Text>
          </>
        )}
      </View>

      <View style={s.seccao}>
        <Text role="heading" style={s.titulo}>Aspeto</Text>
        <Caixas uma opcoes={MODOS} escolhidas={[modo]} mudar={([m]) => mudarModo(m as ModoCor)} />
      </View>

      <View style={s.seccao}>
        <Text role="heading" style={s.titulo}>Preços e receitas</Text>
        <Text style={s.suave} aria-live="polite">
          {recolha === 'a decorrer' ? 'A recolher preços e receitas novas…' : `${recolha === 'falhou' ? 'Não foi possível atualizar. ' : ''}Preços de ${dataPrecos}. Atualizam-se sozinhos uma vez por dia.`}
        </Text>
        {!WEB && recolha !== 'a decorrer' && <Botao secundario aoTocar={atualizarAgora}>Atualizar agora</Botao>}
      </View>
      <Logotipo />
    </ScrollView>
  );
}
