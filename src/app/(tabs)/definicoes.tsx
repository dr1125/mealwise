import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Platform, Pressable, ScrollView, Text, View } from 'react-native';
import { mudarHora } from '../../avisos';
import { Icone, Logotipo, type NomeIcone } from '../../desenhos';
import { useEstado } from '../../estado';
import { INGREDIENTES, RESTRICOES } from '../../ingredientes';
import { CASA, lerOrcamento } from '../../logica';
import { pedirPermissao } from '../../notificacoes';
import { OBJETIVOS } from '../../nutricao';
import { EQUIPAMENTO, REFEICOES } from '../../receitas';
import { MODOS, useTema, type ModoCor } from '../../tema';
import { Botao, Caixas, DIAS, euros } from '../../ui';

const nomes = (ids: string[], todos: Record<string, string>, nada: string) => ids.map((id) => todos[id]).join(', ') || nada;

function Hora({ nome, valor, mudar }: { nome: string; valor: string; mudar: (h: string) => void }) {
  const { s } = useTema();
  return (
    <View style={s.linha}>
      <Text style={s.texto}>{nome}</Text>
      <View style={[s.linha, { gap: 8 }]}>
        <Pressable role="button" aria-label={`${nome} mais cedo`} style={s.botaoRedondo} onPress={() => mudar(mudarHora(valor, -30))}><Text style={s.sinal}>−</Text></Pressable>
        <Text style={[s.numero, { minWidth: 62 }]} aria-live="polite">{valor}</Text>
        <Pressable role="button" aria-label={`${nome} mais tarde`} style={s.botaoRedondo} onPress={() => mudar(mudarHora(valor, 30))}><Text style={s.sinal}>+</Text></Pressable>
      </View>
    </View>
  );
}

const WEB = Platform.OS === 'web';
const LEMBRAR = { descongelar: 'Descongelar na véspera', cozinhar: 'Hora de cozinhar' };

export default function Definicoes() {
  const { cor, s, modo, mudarModo } = useTema();
  const router = useRouter();
  const { pedido: p, minhas, lembretes, mudarLembretes, dataPrecos, recolha, atualizarAgora } = useEstado();
  const [recusado, setRecusado] = useState(false);
  async function lembrar(ligados: string[]) {
    const novos = { descongelar: ligados.includes('descongelar'), cozinhar: ligados.includes('cozinhar') };
    const liga = (novos.descongelar && !lembretes.descongelar) || (novos.cozinhar && !lembretes.cozinhar);
    const pode = !liga || (await pedirPermissao());
    setRecusado(!pode);
    if (pode) mudarLembretes(novos);
  }
  const mensal = lerOrcamento(p.orcamento);

  // O número é o da pergunta em etapa/[n].
  const perfil: [number, NomeIcone, string, string][] = [
    [1, 'pessoas', 'Pessoas', `${p.adultos} ${p.adultos === 1 ? 'adulto' : 'adultos'}${p.criancas ? ` e ${p.criancas} ${p.criancas === 1 ? 'criança' : 'crianças'}` : ''}`],
    [2, 'proibido', 'Intolerâncias', nomes(p.restricoes, RESTRICOES, 'Nenhuma')],
    [3, 'alvo', 'Dieta e objetivos', nomes(p.objetivos, OBJETIVOS, 'Nenhum')],
    [4, 'tacho', 'Cozinha', nomes(p.equipamento, EQUIPAMENTO, 'Nada escolhido')],
    [5, 'casa', 'O que tenho em casa', p.despensa.length ? `${p.casa === 'todas' ? '' : `${CASA[p.casa]}: `}${nomes(p.despensa, Object.fromEntries(p.despensa.map((i) => [i, INGREDIENTES[i]?.nome])), '')}` : 'Nada marcado'],
    [6, 'calendario', 'Dias habituais', nomes(p.dias, DIAS, 'Nenhum')],
    [7, 'ideias', 'Refeições habituais', nomes(p.refeicoes, REFEICOES, 'Nenhuma')],
    [8, 'euro', 'Orçamento mensal', mensal ? euros(mensal) : 'Sem orçamento'],
  ];

  return (
    <ScrollView contentContainerStyle={[s.pagina, { paddingTop: 8 }]}>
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
        <Text style={s.suave}>{WEB ? 'Na véspera, o Início mostra o que é preciso descongelar. Nesta versão, a app não envia avisos.' : 'Avisos sobre o que planeou. Podem chegar uns minutos depois da hora.'}</Text>
        {!WEB && <Caixas opcoes={LEMBRAR} escolhidas={Object.keys(LEMBRAR).filter((k) => lembretes[k as keyof typeof LEMBRAR])} mudar={lembrar} />}
        {recusado && <Text role="alert" style={s.erro}>O telemóvel não deixa a app enviar avisos. Autorize as notificações da MealWise nas definições do telemóvel.</Text>}
        {lembretes.descongelar && <Text style={s.suave}>O aviso para descongelar chega às 20:00 da véspera.</Text>}
        {lembretes.cozinhar && (
          <>
            <Hora nome="Almoço à mesa" valor={lembretes.almoco} mudar={(almoco) => mudarLembretes({ almoco })} />
            <Hora nome="Jantar à mesa" valor={lembretes.jantar} mudar={(jantar) => mudarLembretes({ jantar })} />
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
