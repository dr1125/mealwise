import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { diaEMes, MESES, mudarMes, semanasDoMes } from './datas';
import { useEstado } from './estado';
import { useTema } from './tema';

/** Mês com os dias planeados marcados. `minimo` desativa os dias anteriores. */
export function Calendario({ aoTocar, selecionado, minimo }: { aoTocar: (dia: string) => void; selecionado?: (dia: string) => boolean; minimo?: string }) {
  const { cor, s } = useTema();
  const { agenda, hoje } = useEstado();
  const [mes, setMes] = useState(hoje.slice(0, 7));
  const planeadas = new Map<string, number>();
  for (const v of agenda) planeadas.set(v.dia, (planeadas.get(v.dia) ?? 0) + 1);

  return (
    <View style={[s.cartao, { padding: 10, gap: 2 }]}>
      <View style={s.linha}>
        <Pressable role="button" aria-label="Mês anterior" disabled={minimo !== undefined && mes <= minimo.slice(0, 7)} onPress={() => setMes(mudarMes(mes, -1))} style={s.botaoPequeno}>
          <Text style={[s.sinal, minimo !== undefined && mes <= minimo.slice(0, 7) && { color: cor.linha }]}>‹</Text>
        </Pressable>
        <Text role="heading" style={[s.texto, { fontWeight: '700' }]}>{MESES[Number(mes.slice(5)) - 1]} de {mes.slice(0, 4)}</Text>
        <Pressable role="button" aria-label="Mês seguinte" onPress={() => setMes(mudarMes(mes, 1))} style={s.botaoPequeno}>
          <Text style={s.sinal}>›</Text>
        </Pressable>
      </View>
      <View style={{ flexDirection: 'row' }} aria-hidden>
        {['S', 'T', 'Q', 'Q', 'S', 'S', 'D'].map((d, i) => <Text key={i} style={[s.suave, { flex: 1, textAlign: 'center' }]}>{d}</Text>)}
      </View>
      {semanasDoMes(mes).map((semana, i) => (
        <View key={i} style={{ flexDirection: 'row' }}>
          {semana.map((dia, k) => {
            if (!dia) return <View key={k} style={s.celula} />;
            const n = planeadas.get(dia) ?? 0;
            const marcado = selecionado?.(dia) ?? false;
            const inativo = minimo !== undefined && dia < minimo;
            return (
              <Pressable
                key={k}
                role="button"
                aria-label={`${diaEMes(dia)}${dia === hoje ? ', hoje' : ''}${n ? `, ${n} ${n === 1 ? 'refeição planeada' : 'refeições planeadas'}` : ''}${marcado ? ', selecionado' : ''}`}
                disabled={inativo}
                onPress={() => aoTocar(dia)}
                style={[s.celula, n > 0 && { backgroundColor: cor.acentoClaro }, dia === hoje && { borderColor: cor.acento }, marcado && { backgroundColor: cor.acento }]}
              >
                <Text style={{ fontSize: 16, fontWeight: n || dia === hoje ? '700' : '400', color: marcado ? cor.sobreAcento : inativo ? cor.inativo : cor.texto }}>{Number(dia.slice(8))}</Text>
                <View style={[s.ponto, n > 0 && { backgroundColor: marcado ? cor.sobreAcento : cor.acento }]} />
              </Pressable>
            );
          })}
        </View>
      ))}
    </View>
  );
}
