import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { ALERGENIOS, OUTRAS, RESTRICOES } from './ingredientes';
import type { Mesa } from './logica';
import { DIETAS, OBJETIVOS, regraDe, SAUDE, type Objetivo } from './nutricao';
import { useTema } from './tema';
import { Caixas } from './ui';

type Campo = { p: Mesa; mudar: (m: Partial<Mesa>) => void };

/** «2 adultos e 1 criança» */
export const quemCome = ({ adultos: a, criancas: c }: Pick<Mesa, 'adultos' | 'criancas'>) =>
  [a > 0 && `${a} ${a === 1 ? 'adulto' : 'adultos'}`, c > 0 && `${c} ${c === 1 ? 'criança' : 'crianças'}`].filter(Boolean).join(' e ');
/** «Para 2 adultos, sem glúten, rica em fibra» */
export const resumoDaMesa = (m: Mesa) =>
  [`Para ${quemCome(m)}`, m.restricoes.length > 0 && `sem ${m.restricoes.map((r) => RESTRICOES[r]?.toLowerCase()).join(', ')}`, ...m.objetivos.map((o) => OBJETIVOS[o as Objetivo]?.toLowerCase())].filter(Boolean).join(' · ');

export const erroDosObjetivos = (m: Mesa) => m.objetivos.includes('hidratos') && m.objetivos.includes('poucoshidratos') && 'Escolha só um: rica ou baixa em hidratos.';

function Contador({ nome, nota, minimo, valor, mudar }: { nome: string; nota?: string; minimo: number; valor: number; mudar: (n: number) => void }) {
  const { s } = useTema();
  return (
    <View style={s.linha}>
      <View style={{ flexShrink: 1 }}>
        <Text style={s.texto}>{nome}</Text>
        {nota && <Text style={s.suave}>{nota}</Text>}
      </View>
      <View style={[s.linha, { gap: 8 }]}>
        <Pressable role="button" aria-label={`Menos ${nome.toLowerCase()}`} style={s.botaoRedondo} onPress={() => mudar(Math.max(minimo, valor - 1))}>
          <Text style={s.sinal}>−</Text>
        </Pressable>
        <Text style={s.numero} aria-live="polite">{valor}</Text>
        <Pressable role="button" aria-label={`Mais ${nome.toLowerCase()}`} style={s.botaoRedondo} onPress={() => mudar(Math.min(20, valor + 1))}>
          <Text style={s.sinal}>+</Text>
        </Pressable>
      </View>
    </View>
  );
}

export function Pessoas({ p, mudar }: Campo) {
  return (
    <View style={{ gap: 20 }}>
      <Contador nome="Adultos" minimo={p.criancas ? 0 : 1} valor={p.adultos} mudar={(adultos) => mudar({ adultos })} />
      <Contador nome="Crianças" nota="Contam como meia dose" minimo={p.adultos ? 0 : 1} valor={p.criancas} mudar={(criancas) => mudar({ criancas })} />
    </View>
  );
}

export function Restricoes({ p, mudar }: Campo) {
  const { s } = useTema();
  return (
    <View style={{ gap: 20 }}>
      <Text role="heading" style={s.titulo}>Alergénios</Text>
      <Caixas opcoes={ALERGENIOS} escolhidas={p.restricoes} mudar={(restricoes) => mudar({ restricoes })} />
      <Text style={s.suave}>«Leite» exclui tudo o que vem do leite, para quem tem alergia. Para a intolerância à lactose, marque só «Lactose», abaixo: aceita leite e queijos sem lactose.</Text>
      <Text role="heading" style={s.titulo}>Outros alimentos</Text>
      <Caixas opcoes={OUTRAS} escolhidas={p.restricoes} mudar={(restricoes) => mudar({ restricoes })} />
    </View>
  );
}

/** As que já estavam marcadas à vista; a lista completa só quando é precisa. */
export function RestricoesCurtas({ p, mudar }: Campo) {
  const { s } = useTema();
  const [iniciais] = useState(p.restricoes);
  const [todas, setTodas] = useState(false);
  if (todas) return <Restricoes p={p} mudar={mudar} />;
  return (
    <View style={{ gap: 8 }}>
      {iniciais.length > 0 ? <Caixas opcoes={Object.fromEntries(iniciais.map((r) => [r, RESTRICOES[r]]))} escolhidas={p.restricoes} mudar={(restricoes) => mudar({ restricoes })} /> : <Text style={s.texto}>Nenhuma.</Text>}
      <Pressable role="button" onPress={() => setTodas(true)} style={s.toque}><Text style={s.ligacao}>+ Juntar intolerância ou restrição</Text></Pressable>
    </View>
  );
}

export function Objetivos({ p, mudar }: Campo) {
  const { s } = useTema();
  return (
    <View style={{ gap: 16 }}>
      <Caixas opcoes={DIETAS} escolhidas={p.objetivos} mudar={(objetivos) => mudar({ objetivos })} />
      <Text role="heading" style={s.forte}>Cuidados de saúde</Text>
      <Caixas opcoes={SAUDE} escolhidas={p.objetivos} mudar={(objetivos) => mudar({ objetivos })} />
      {(p.objetivos as Objetivo[]).map((o) => <Text key={o} style={s.suave}><Text style={{ fontWeight: '700' }}>{OBJETIVOS[o]}:</Text> {regraDe(o)}.</Text>)}
      <Text style={s.suave}>Os valores são aproximados e por dose de adulto. Não são para dietas de crianças. Os cuidados de saúde ajudam a escolher receitas, mas não são conselho médico: se tem uma doença, toma medicação ou está grávida, siga o que o seu médico ou nutricionista indicar.</Text>
    </View>
  );
}
