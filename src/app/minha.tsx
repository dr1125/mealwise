import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { Image, Pressable, ScrollView, Text, TextInput, View, type TextInputProps } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Cozinha } from '../cozinha';
import { useEstado } from '../estado';
import { apagarFoto, escolherFoto, uriDaFoto } from '../fotominha';
import { ALERGENIOS, INGREDIENTES, normalizar, OUTRAS, type Restricao } from '../ingredientes';
import { TABELA } from '../nutricao';
import { REFEICOES, type Equipamento, type Refeicao } from '../receitas';
import { useTema } from '../tema';
import { Botao, Caixas } from '../ui';

const numero = (t: string) => Number(t.trim().replace(',', '.'));
const linhas = (t: string) => t.split('\n').map((l) => l.trim()).filter(Boolean);
/** Quem escreve pensa em gramas e mililitros; guarda-se em kg e litros. */
const UNIDADE = { kg: 'g', L: 'ml', un: 'un.' };
const fator = (id: string) => (INGREDIENTES[id].unidade === 'un' ? 1 : 1000);
const contaQuantidade = (id: string) => Boolean(INGREDIENTES[id].produto || TABELA[id]);

function Campo({ nome, nota, ...resto }: { nome: string; nota?: string } & TextInputProps) {
  const { cor, s } = useTema();
  return (
    <View style={{ gap: 6 }}>
      <Text style={s.forte}>{nome}</Text>
      {nota && <Text style={s.suave}>{nota}</Text>}
      <TextInput aria-label={nome} placeholderTextColor={cor.suave} {...resto} style={[s.campo, resto.multiline && { minHeight: 130, textAlignVertical: 'top' }]} />
    </View>
  );
}

export default function Minha() {
  const { s } = useTema();
  const router = useRouter();
  const { bottom } = useSafeAreaInsets();
  const { id } = useLocalSearchParams<{ id?: string }>();
  const { receita: procurar, guardarReceita, apagarReceita, alternarEscolha } = useEstado();
  const [antes] = useState(() => { const r = id ? procurar(id) : undefined; return r?.minha ? r : undefined; });
  const [nome, setNome] = useState(antes?.nome ?? '');
  const [foto, setFoto] = useState(antes?.foto);
  const [minutos, setMinutos] = useState(antes?.minutos ? String(antes.minutos) : '');
  const [pessoas, setPessoas] = useState(String(antes?.pessoas ?? 4).replace('.', ','));
  const [refeicoes, setRefeicoes] = useState<string[]>(antes?.refeicoes ?? ['almoco', 'jantar']);
  const [equipamento, setEquipamento] = useState<string[]>(antes?.modos[0].precisa ?? []);
  const [ingredientes, setIngredientes] = useState<Record<string, string>>(() =>
    Object.fromEntries(Object.entries(antes?.ingredientes ?? {}).map(([i, q]) => [i, q ? String(Math.round(q * (antes?.pessoas ?? 1) * fator(i) * 100) / 100).replace('.', ',') : ''])));
  const [outros, setOutros] = useState(antes?.outros?.join('\n') ?? '');
  const [tags, setTags] = useState<string[]>(antes?.tags ?? []);
  const [passos, setPassos] = useState(antes?.modos[0].passos.join('\n') ?? '');
  const [procura, setProcura] = useState('');
  const [erro, setErro] = useState('');
  const [aApagar, setAApagar] = useState(false);

  const texto = normalizar(procura);
  const achados = texto ? Object.keys(INGREDIENTES).filter((i) => !(i in ingredientes) && normalizar(INGREDIENTES[i].nome).includes(texto)).slice(0, 8) : [];

  async function mudarFoto() {
    try {
      const nova = await escolherFoto();
      if (nova) setFoto(nova);
    } catch {
      setErro('Não foi possível abrir essa fotografia. Tente outra.');
    }
  }

  function guardar() {
    const p = numero(pessoas);
    const m = minutos.trim() ? numero(minutos) : 0;
    const mal = Object.keys(ingredientes).find((i) => contaQuantidade(i) && !(numero(ingredientes[i]) > 0));
    const problema =
      !nome.trim() ? 'Dê um nome à receita.'
      : !(p > 0) ? 'Indique para quantas pessoas são as quantidades.'
      : !(m >= 0) ? 'Escreva o tempo em minutos, por exemplo 40.'
      : !refeicoes.length ? 'Escolha pelo menos uma refeição.'
      : !Object.keys(ingredientes).length && !linhas(outros).length ? 'Junte pelo menos um ingrediente.'
      : mal ? `Indique a quantidade de ${INGREDIENTES[mal].nome.toLowerCase()}.`
      : !linhas(passos).length ? 'Escreva a preparação.'
      : '';
    setErro(problema);
    if (problema) return;
    const novoId = antes?.id ?? `minha-${Date.now()}`;
    if (antes?.foto && antes.foto !== foto) apagarFoto(antes.foto);
    guardarReceita({
      id: novoId, minha: true, nome: nome.trim(), foto, minutos: Math.round(m), refeicoes: refeicoes as Refeicao[],
      ingredientes: Object.fromEntries(Object.entries(ingredientes).map(([i, q]) => [i, contaQuantidade(i) ? numero(q) / fator(i) / p : 0])),
      outros: linhas(outros), pessoas: p, tags: linhas(outros).length ? (tags as Restricao[]) : [],
      modos: [{ precisa: equipamento as Equipamento[], passos: linhas(passos) }],
    });
    if (antes) router.back();
    else {
      alternarEscolha(novoId);
      router.replace({ pathname: '/receita/[id]', params: { id: novoId } });
    }
  }

  return (
    <View style={{ flex: 1 }}>
      <Stack.Screen options={{ title: antes ? 'Editar receita' : 'Nova receita minha' }} />
      <ScrollView automaticallyAdjustKeyboardInsets keyboardShouldPersistTaps="handled" contentContainerStyle={s.pagina}>
        <Campo nome="Nome" value={nome} onChangeText={setNome} placeholder="Por exemplo, Arroz de pato da avó" />
        <View style={s.seccao}>
          {foto && <Image source={{ uri: uriDaFoto(foto) }} aria-label="Fotografia escolhida" style={{ width: '100%', aspectRatio: 4 / 3, borderRadius: 24 }} />}
          <Botao secundario aoTocar={mudarFoto}>{foto ? 'Trocar fotografia' : 'Juntar fotografia'}</Botao>
        </View>
        <View style={{ flexDirection: 'row', gap: 12 }}>
          <View style={{ flex: 1 }}><Campo nome="Pessoas" value={pessoas} onChangeText={setPessoas} keyboardType="decimal-pad" /></View>
          <View style={{ flex: 1 }}><Campo nome="Minutos" value={minutos} onChangeText={setMinutos} keyboardType="number-pad" placeholder="40" /></View>
        </View>
        <View style={s.seccao}>
          <Text role="heading" style={s.titulo}>Refeições</Text>
          <Caixas opcoes={REFEICOES} escolhidas={refeicoes} mudar={setRefeicoes} />
        </View>
        <View style={s.seccao}>
          <Text role="heading" style={s.titulo}>Ingredientes</Text>
          <Text style={s.suave}>Quantidades para {pessoas || '…'} {numero(pessoas) === 1 ? 'pessoa' : 'pessoas'}.</Text>
          {Object.entries(ingredientes).map(([i, q]) => (
            <View key={i} style={s.linha}>
              <Text style={[s.texto, { flex: 1 }]}>{INGREDIENTES[i].nome}</Text>
              {contaQuantidade(i) ? (
                <>
                  <TextInput aria-label={`Quantidade de ${INGREDIENTES[i].nome}`} value={q} onChangeText={(v) => setIngredientes({ ...ingredientes, [i]: v })} keyboardType="decimal-pad" style={[s.campo, { width: 90, paddingVertical: 10, textAlign: 'right' }]} />
                  <Text style={[s.suave, { width: 26 }]}>{UNIDADE[INGREDIENTES[i].unidade]}</Text>
                </>
              ) : <Text style={s.suave}>a gosto</Text>}
              <Pressable role="button" aria-label={`Retirar ${INGREDIENTES[i].nome}`} onPress={() => setIngredientes(Object.fromEntries(Object.entries(ingredientes).filter(([x]) => x !== i)))} style={[s.botaoPequeno, { minWidth: 44 }]}>
                <Text style={s.ligacao}>✕</Text>
              </Pressable>
            </View>
          ))}
          <Campo nome="Juntar ingrediente" value={procura} onChangeText={setProcura} placeholder="Escreva, por exemplo, arroz" />
          <View style={s.caixas}>
            {achados.map((i) => (
              <Pressable key={i} role="button" aria-label={`Juntar ${INGREDIENTES[i].nome}`} onPress={() => { setIngredientes({ ...ingredientes, [i]: '' }); setProcura(''); }} style={s.caixa}>
                <Text style={s.texto}>+ {INGREDIENTES[i].nome}</Text>
              </Pressable>
            ))}
          </View>
          {texto !== '' && !achados.length && <Text style={s.suave}>A app não conhece este ingrediente. Escreva-o no campo abaixo.</Text>}
          <Campo nome="Outros ingredientes" nota="Um por linha, com a quantidade. Não entram nos preços nem nos valores nutricionais." value={outros} onChangeText={setOutros} multiline />
        </View>
        {linhas(outros).length > 0 && (
          <View style={s.seccao}>
            <Text role="heading" style={s.titulo}>Os outros ingredientes contêm…</Text>
            <Text style={s.suave}>A app não sabe o que eles têm: marque, para respeitar as intolerâncias.</Text>
            <Caixas opcoes={{ ...ALERGENIOS, ...OUTRAS }} escolhidas={tags} mudar={setTags} />
          </View>
        )}
        <View style={s.seccao}>
          <Text role="heading" style={s.titulo}>Utensílios de que precisa</Text>
          <Cozinha escolhidos={equipamento} mudar={setEquipamento} />
        </View>
        <Campo nome="Preparação" nota="Um passo por linha. Se escrever «15 minutos», o modo cozinhar conta o tempo." value={passos} onChangeText={setPassos} multiline />
        {antes && (
          <Botao
            secundario
            aoTocar={() => {
              if (!aApagar) return setAApagar(true);
              apagarReceita(antes.id);
              if (antes.foto) apagarFoto(antes.foto);
              router.dismissTo('/ideias');
            }}
          >
            {aApagar ? 'Tocar outra vez para apagar de vez' : 'Apagar receita'}
          </Botao>
        )}
      </ScrollView>
      <View style={[s.rodape, { paddingBottom: bottom + 16 }]}>
        {erro !== '' && <Text role="alert" style={s.erro}>{erro}</Text>}
        <Botao aoTocar={guardar}>Guardar receita</Botao>
      </View>
    </View>
  );
}
