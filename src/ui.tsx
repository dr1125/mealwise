import type { ReactNode } from 'react';
import { Platform, Pressable, Text, TextInput, View, type TextInputProps } from 'react-native';
import { Pulo, Toque } from './animacoes';
import { useTema } from './tema';

export const euros = (n: number) => `${n.toFixed(2).replace('.', ',')} €`;

export const quantidade = (n: number, unidade: string) => {
  if (unidade === 'un') return `${Math.ceil(n)} un.`;
  if (n >= 1) return `${n.toFixed(2).replace(/\.?0+$/, '').replace('.', ',')} ${unidade}`;
  return `${Math.max(1, Math.round(n * 1000))} ${unidade === 'kg' ? 'g' : 'ml'}`;
};

export const DIAS: Record<string, string> = { seg: 'Segunda', ter: 'Terça', qua: 'Quarta', qui: 'Quinta', sex: 'Sexta', sab: 'Sábado', dom: 'Domingo' };

export const NOME_CADEIA: Record<string, string> = { auchan: 'Auchan', pingodoce: 'Pingo Doce', aldi: 'Aldi' };
export const SEM_PRECOS = (Platform.OS === 'web' ? 'Pingo Doce, ' : '') + 'Lidl, Continente, Intermarché e Amanhecer';

export function Caixas({ opcoes, escolhidas, mudar, uma }: { opcoes: Record<string, string>; escolhidas: string[]; mudar: (v: string[]) => void; uma?: boolean }) {
  const { s } = useTema();
  return (
    <View style={s.caixas} role={uma ? 'radiogroup' : undefined}>
      {Object.entries(opcoes).map(([id, nome]) => {
        const marcada = escolhidas.includes(id);
        return (
          <Pressable
            key={id}
            role={uma ? 'radio' : 'checkbox'}
            aria-checked={marcada}
            aria-label={nome}
            onPress={() => mudar(uma ? [id] : marcada ? escolhidas.filter((e) => e !== id) : [...escolhidas, id])}
            style={[s.caixa, marcada && s.cartaoAtivo]}
          >
            <Pulo valor={marcada} style={[s.quadrado, uma && { borderRadius: 11 }, marcada && s.quadradoMarcado]}>{marcada && <Text style={s.visto}>✓</Text>}</Pulo>
            <Text style={s.texto}>{nome}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

export function Campo({ nome, nota, ...resto }: { nome: string; nota?: string } & TextInputProps) {
  const { cor, s } = useTema();
  return (
    <View style={{ gap: 6 }}>
      <Text style={s.forte}>{nome}</Text>
      {nota && <Text style={s.suave}>{nota}</Text>}
      <TextInput aria-label={nome} placeholderTextColor={cor.suave} {...resto} style={[s.campo, resto.multiline && { minHeight: 130, textAlignVertical: 'top' }]} />
    </View>
  );
}

export function Botao({ children, aoTocar, secundario }: { children: ReactNode; aoTocar: () => void; secundario?: boolean }) {
  const { cor, s } = useTema();
  return (
    <Toque role="button" onPress={aoTocar} style={[s.botao, secundario && s.botaoSecundario]}>
      <Text style={[s.botaoTexto, secundario && { color: cor.acento }]}>{children}</Text>
    </Toque>
  );
}
