import { useRouter } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { Image, Platform, Pressable, ScrollView, Text, View } from 'react-native';
import { Anel, Pulo } from '../../animacoes';
import { curta, intervalo, porExtenso, segundaDe, somarDias } from '../../datas';
import { Icone } from '../../desenhos';
import { beber, BEBIDAS, comer, comerPrato, lerValor, somarDia } from '../../diario';
import { useEstado } from '../../estado';
import { fotoDaComida } from '../../fotominha';
import { normalizar } from '../../ingredientes';
import { MB } from '../../parecidos';
import { PRATOS, type PratoFoto } from '../../pratos';
import { REFEICOES } from '../../receitas';
import { jaDescarregado, Motor, reconhecer } from '../../reconhecer';
import { useTema } from '../../tema';
import { Botao, Caixas, Campo } from '../../ui';

const NUTRIENTES = { proteina: 'Proteína', hidratos: 'Hidratos', gordura: 'Gordura' } as const;
const VAZIO = { nome: '', kcal: '', proteina: '', hidratos: '', gordura: '' };
const NOMES_BEBIDAS = Object.fromEntries(Object.entries(BEBIDAS).map(([id, b]) => [id, b.nome]));

function RegistarAMao({ dia }: { dia: string }) {
  const { s } = useTema();
  const { registar } = useEstado();
  const [aberto, setAberto] = useState(false);
  const [f, setF] = useState(VAZIO);
  const [erro, setErro] = useState('');
  if (!aberto) return <Botao secundario aoTocar={() => setAberto(true)}>Registar outra coisa</Botao>;
  const campo = (k: keyof typeof VAZIO, nome: string) => <Campo nome={nome} value={f[k]} onChangeText={(t) => setF({ ...f, [k]: t })} keyboardType={k === 'nome' ? 'default' : 'decimal-pad'} />;
  function guardar() {
    const [kcal, proteina, hidratos, gordura] = [f.kcal, f.proteina, f.hidratos, f.gordura].map(lerValor);
    if (!(kcal > 0)) return setErro('Escreva as calorias, por exemplo 250.');
    if ([proteina, hidratos, gordura].some(Number.isNaN)) return setErro('Nos nutrientes, escreva só números ou deixe vazio.');
    registar({ dia, nome: f.nome.trim() || 'Sem nome', kcal, proteina, hidratos, gordura });
    setF(VAZIO);
    setErro('');
    setAberto(false);
  }
  return (
    <View style={[s.cartao, { gap: 12 }]}>
      {campo('nome', 'O que comeu')}
      {campo('kcal', 'Calorias (kcal)')}
      <Text style={s.suave}>Os nutrientes são opcionais e estão no rótulo. Conte com a quantidade que comeu, não com 100 g.</Text>
      <View style={{ flexDirection: 'row', gap: 8 }}>
        {(Object.keys(NUTRIENTES) as (keyof typeof NUTRIENTES)[]).map((k) => <View key={k} style={{ flex: 1 }}>{campo(k, `${NUTRIENTES[k]} (g)`)}</View>)}
      </View>
      {erro !== '' && <Text role="alert" style={s.erro}>{erro}</Text>}
      <Botao aoTocar={guardar}>Registar</Botao>
      <Botao secundario aoTocar={() => { setErro(''); setAberto(false); }}>Cancelar</Botao>
    </View>
  );
}

const PORCOES = { '0.5': 'Meia dose', '1.0': 'Dose normal', '1.5': 'Dose e meia', '2.0': 'Duas doses' };

function Fotografar({ dia }: { dia: string }) {
  const { s } = useTema();
  const { registar } = useEstado();
  const [descarregado, setDescarregado] = useState(true);
  const [foto, setFoto] = useState<string | null>(null);
  /** null: ainda a ver a fotografia. */
  const [opcoes, setOpcoes] = useState<PratoFoto[] | null>(null);
  const [parte, setParte] = useState(0);
  const [nome, setNome] = useState('');
  const [vezes, setVezes] = useState('1.0');
  const [procura, setProcura] = useState('');
  const [erro, setErro] = useState('');
  /** A resposta de uma fotografia cancelada não pode cair na seguinte. */
  const atual = useRef(0);
  useEffect(() => void jaDescarregado().then(setDescarregado, () => setDescarregado(false)), []);

  async function tirar(camara: boolean) {
    setErro('');
    const esta = ++atual.current;
    try {
      const escolhida = await fotoDaComida(camara);
      if (escolhida === 'semCamara') return setErro('Autorize a câmara nas definições do telemóvel, ou escolha uma fotografia da galeria.');
      if (!escolhida) return;
      setFoto(escolhida);
      setParte(0);
      setOpcoes(null);
      setProcura('');
      setVezes('1.0');
      const vistos = await reconhecer(escolhida, setParte);
      setDescarregado(true);
      if (esta !== atual.current) return;
      setOpcoes(vistos);
      setNome(vistos[0]?.nome ?? '');
    } catch {
      if (esta !== atual.current) return;
      setFoto(null);
      setErro('Não foi possível analisar a fotografia. Confirme a ligação à Internet e tente outra vez, ou registe à mão.');
    }
  }
  if (!foto) {
    return (
      <View style={{ gap: 8 }}>
        <Botao aoTocar={() => tirar(true)}>Fotografar a comida</Botao>
        {Platform.OS !== 'web' && <Botao secundario aoTocar={() => tirar(false)}>Escolher da galeria</Botao>}
        {!descarregado && <Text style={s.suave}>Da primeira vez descarrega cerca de {MB} MB: use Wi-Fi. A fotografia não sai do telemóvel.</Text>}
        {erro !== '' && <Text role="alert" style={s.erro}>{erro}</Text>}
      </View>
    );
  }
  const texto = normalizar(procura);
  const visiveis = texto ? PRATOS.filter((p) => normalizar(p.nome).includes(texto)).slice(0, 8) : (opcoes ?? []);
  const prato = PRATOS.find((p) => p.nome === nome);
  const r = prato && comerPrato(dia, prato, Number(vezes));
  return (
    <View style={[s.cartao, { gap: 14 }]}>
      {!opcoes && <Motor />}
      <Image source={{ uri: foto }} aria-label="A sua fotografia" style={{ width: '100%', aspectRatio: 4 / 3, borderRadius: 14 }} />
      {!opcoes ? (
        <Text style={s.texto} aria-live="polite">{parte === 0 || parte >= 0.99 ? 'A ver o que é…' : `A preparar pela primeira vez: ${Math.round(parte * 100)}%`}</Text>
      ) : (
        <>
          <Text role="heading" style={s.forte}>{opcoes.length ? 'Parece ser:' : 'Não reconheci comida nesta fotografia. Procure o prato:'}</Text>
          {visiveis.length > 0 && <Caixas uma opcoes={Object.fromEntries(visiveis.map((p) => [p.nome, p.nome]))} escolhidas={[nome]} mudar={([x]) => setNome(x)} />}
          <Campo nome="Não é nenhum destes? Procure" value={procura} onChangeText={setProcura} placeholder="Por exemplo, francesinha" />
          {texto !== '' && !visiveis.length && <Text style={s.suave}>Não está na lista. Use «Registar outra coisa».</Text>}
          {r && (
            <>
              <Text style={s.forte}>Quanto comeu?</Text>
              <Caixas uma opcoes={PORCOES} escolhidas={[vezes]} mudar={([x]) => setVezes(x)} />
              <Text style={s.texto} aria-live="polite">{r.nome}{'dose' in prato && `, cerca de ${Math.round(prato.dose * Number(vezes))} g`}: <Text style={s.forte}>{Math.round(r.kcal)} kcal</Text>, {Math.round(r.proteina)} g de proteína, {Math.round(r.hidratos)} g de hidratos e {Math.round(r.gordura)} g de gordura.</Text>
              <Text style={s.suave}>É uma estimativa para uma dose habitual: a fotografia não mostra o peso, o azeite nem o açúcar. Não serve para ver alergénios.</Text>
              <Botao aoTocar={() => { registar(r); setFoto(null); }}>Registar</Botao>
            </>
          )}
        </>
      )}
      <Botao secundario aoTocar={() => { atual.current++; setFoto(null); }}>Cancelar</Botao>
    </View>
  );
}

function Agua({ dia, bebida: total }: { dia: string; bebida: number }) {
  const { cor, s } = useTema();
  const { metas, registar } = useEstado();
  const [id, setId] = useState('agua');
  const [outra, setOutra] = useState('');
  const [erro, setErro] = useState(false);
  const { hidrata, medidas } = BEBIDAS[id];
  function juntarOutra() {
    const ml = lerValor(outra);
    setErro(!(ml > 0));
    if (!(ml > 0)) return;
    registar(beber(dia, id, ml));
    setOutra('');
  }
  return (
    <View style={s.seccao}>
      <Text role="heading" style={s.titulo}>Água e bebidas</Text>
      <View style={[s.cartao, { gap: 16 }]}>
        <View style={[s.linha, { justifyContent: 'flex-start', gap: 18 }]}>
          <Anel parte={total / metas.agua} tamanho={104} grossura={11} cor={cor.agua}>
            <Text style={[s.numero, { color: cor.agua }]}>{Math.floor((total / metas.agua) * 100)}%</Text>
          </Anel>
          <View style={{ flex: 1 }}>
            <Pulo valor={total}><Text style={[s.titulo, { fontSize: 24 }]}>{Math.round(total)} ml</Text></Pulo>
            <Text style={s.suave}>de {Math.round(metas.agua)} ml de hidratação</Text>
          </View>
        </View>
        <Caixas uma opcoes={NOMES_BEBIDAS} escolhidas={[id]} mudar={([b]) => setId(b)} />
        <Text style={s.suave} aria-live="polite">{hidrata ? `${BEBIDAS[id].nome}: cada 100 ml contam como ${Math.round(hidrata * 100)} ml de água.` : `${BEBIDAS[id].nome}: conta nas calorias, mas não na hidratação, por ter álcool.`}</Text>
        <View style={{ flexDirection: 'row', gap: 8 }}>
          {Object.entries(medidas).map(([nome, ml]) => <View key={nome} style={{ flex: 1 }}><Botao aoTocar={() => registar(beber(dia, id, ml))}>{`+ ${nome}\n${ml} ml`}</Botao></View>)}
        </View>
        <Campo nome="Outra quantidade (ml)" value={outra} onChangeText={setOutra} onSubmitEditing={juntarOutra} keyboardType="decimal-pad" placeholder="Por exemplo, 330" />
        {erro && <Text role="alert" style={s.erro}>Escreva os mililitros, por exemplo 330.</Text>}
        <Botao secundario aoTocar={juntarOutra}>Juntar esta quantidade</Botao>
      </View>
    </View>
  );
}

export default function Diario() {
  const { cor, s } = useTema();
  const router = useRouter();
  const { hoje, diario, metas, corpo, ajustado, entre, registar, apagarRegisto } = useEstado();
  const [escolhido, setEscolhido] = useState<string | null>(null);
  const dia = escolhido ?? hoje;
  const abrir = (d: string) => setEscolhido(d >= hoje ? null : d);
  const t = somarDia(diario, dia);
  const falta = Math.round(metas.kcal) - Math.round(t.kcal);
  const doDia = diario.filter((r) => r.dia === dia);
  const segunda = segundaDe(dia);
  const porRegistar = entre(dia, dia).filter((v) => v.r && !doDia.some((r) => r.receita === v.receita && (r.refeicao ?? v.refeicao) === v.refeicao));

  return (
    <ScrollView automaticallyAdjustKeyboardInsets keyboardShouldPersistTaps="handled" contentContainerStyle={[s.pagina, { paddingTop: 8 }]}>
      <View style={s.seccao}>
        <View style={s.linha}>
          <Pressable role="button" aria-label="Semana anterior" onPress={() => abrir(somarDias(dia, -7))} style={s.botaoRedondo}><Icone nome="anterior" cor={cor.acento} /></Pressable>
          <Text role="heading" style={[s.forte, { textAlign: 'center' }]}>{dia === hoje ? 'Hoje' : porExtenso(dia)}</Text>
          <Pressable role="button" aria-label="Semana seguinte" aria-disabled={somarDias(segunda, 7) > hoje} disabled={somarDias(segunda, 7) > hoje} onPress={() => abrir(somarDias(dia, 7))} style={[s.botaoRedondo, somarDias(segunda, 7) > hoje && { opacity: 0.35 }]}><Icone nome="seguinte" cor={cor.acento} /></Pressable>
        </View>
        <View style={{ flexDirection: 'row' }}>
          {intervalo(segunda, somarDias(segunda, 6)).map((d) => {
            const { kcal } = somarDia(diario, d);
            return (
              <Pressable key={d} role="button" aria-label={`${porExtenso(d)}: ${Math.round(kcal)} kcal`} aria-selected={d === dia} disabled={d > hoje} onPress={() => abrir(d)} style={[{ flex: 1, alignItems: 'center', gap: 4, paddingVertical: 8, borderRadius: 14 }, d === dia && { backgroundColor: cor.acentoClaro }, d > hoje && { opacity: 0.4 }]}>
                <Text style={[s.suave, { fontSize: 12, textAlign: 'center' }, d === dia && { color: cor.acento, fontWeight: '700' }]}>{curta(d).replace(' ', '\n')}</Text>
                <Anel parte={kcal / metas.kcal} tamanho={30} grossura={5} cor={kcal > metas.kcal ? cor.laranja : cor.acento} />
                <Text style={[s.suave, { fontSize: 12 }]}>{Math.round(kcal)}</Text>
              </Pressable>
            );
          })}
        </View>
      </View>

      <View style={[s.cartao, { alignItems: 'center', gap: 16, paddingVertical: 24 }]}>
        <Anel parte={t.kcal / metas.kcal} tamanho={260} grossura={20} cor={falta < 0 ? cor.laranja : cor.acento}>
          <Text style={[s.pergunta, { fontSize: 46, lineHeight: 52 }]}>{Math.round(t.kcal)}</Text>
          <Text style={s.suave}>de {Math.round(metas.kcal)} kcal</Text>
          <View style={{ flexDirection: 'row', gap: 10, marginTop: 10 }}>
            {(Object.keys(NUTRIENTES) as (keyof typeof NUTRIENTES)[]).map((k) => (
              <View key={k} style={{ alignItems: 'center' }}>
                <Text style={s.forte}>{Math.round(t[k])} g</Text>
                <Text style={[s.suave, { fontSize: 12 }]}>{NUTRIENTES[k]}</Text>
              </View>
            ))}
          </View>
        </Anel>
        <Text style={s.forte} aria-live="polite">{falta < 0 ? `${-falta} kcal acima do objetivo` : falta ? `Faltam ${falta} kcal` : 'Objetivo cumprido'}</Text>
        <View style={{ alignSelf: 'stretch', gap: 10 }}>
          {(Object.keys(NUTRIENTES) as (keyof typeof NUTRIENTES)[]).map((k) => (
            <View key={k} style={{ gap: 4 }}>
              <View style={s.linha}><Text style={s.texto}>{NUTRIENTES[k]}</Text><Text style={s.suave}>{Math.round(t[k])} de {Math.round(metas[k])} g</Text></View>
              <View style={{ height: 8, borderRadius: 4, backgroundColor: cor.linha, overflow: 'hidden' }}><View style={{ height: 8, borderRadius: 4, width: `${Math.min(100, (t[k] / metas[k]) * 100)}%`, backgroundColor: cor.acento }} /></View>
            </View>
          ))}
        </View>
      </View>

      {!corpo && !ajustado && <Botao secundario aoTocar={() => router.push('/definicoes')}>Calcular os meus objetivos</Botao>}

      <View style={s.seccao}>
        <Text role="heading" style={s.titulo}>O que comi e bebi</Text>
        {porRegistar.map((v) => {
          const r = comer(dia, v.r!, v.refeicao);
          return (
            <View key={v.refeicao} style={[s.cartao, s.linha]}>
              <View style={{ flex: 1 }}>
                <Text style={s.suave}>{REFEICOES[v.refeicao]}, planeado</Text>
                <Text style={s.forte}>{v.r!.nome}</Text>
                <Text style={s.suave}>{r ? `${Math.round(r.kcal)} kcal por dose` : 'Sem valores fiáveis: registe à mão.'}</Text>
              </View>
              {r && <Pressable role="button" aria-label={`Comi: ${v.r!.nome}`} onPress={() => registar(r)} style={s.escolher}><Text style={s.ligacao}>Comi</Text></Pressable>}
            </View>
          );
        })}
        {doDia.length > 0 && (
          <View style={[s.cartao, { gap: 0, paddingVertical: 4 }]}>
            {doDia.map((r, i) => (
              <View key={i} style={[s.linha, { minHeight: 56, borderTopWidth: i ? 1 : 0, borderColor: cor.linha }]}>
                <View style={{ flex: 1 }}>
                  <Text style={s.texto}>{r.nome}</Text>
                  <Text style={s.suave}>{r.ml ? `${Math.round(r.ml)} ml · ` : ''}{Math.round(r.kcal)} kcal</Text>
                </View>
                <Pressable role="button" aria-label={`Retirar ${r.nome}`} onPress={() => apagarRegisto(r)} style={s.botaoPequeno}><Text style={s.ligacao}>Retirar</Text></Pressable>
              </View>
            ))}
          </View>
        )}
        {!doDia.length && !porRegistar.length && <Text style={s.suave}>Ainda não há nada neste dia. Também pode registar uma dose na página de cada receita.</Text>}
        <Fotografar key={`foto${dia}`} dia={dia} />
        <RegistarAMao key={dia} dia={dia} />
      </View>

      <Agua dia={dia} bebida={t.agua} />
      <Text style={s.suave}>Valores aproximados. Mude os objetivos nas Definições.</Text>
    </ScrollView>
  );
}
