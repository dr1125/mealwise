import { useState } from 'react';
import { Pressable, Text, TextInput, View } from 'react-native';
import { GRUPOS, INGREDIENTES, normalizar } from './ingredientes';
import { CASA, type Casa, type Pedido } from './logica';
import { useTema } from './tema';
import { Caixas } from './ui';

export function CriterioCasa({ casa, mudar }: { casa: Casa; mudar: (c: Casa) => void }) {
  return <Caixas uma opcoes={CASA} escolhidas={[casa]} mudar={([c]) => mudar(c as Casa)} />;
}

/** Os ingredientes que há em casa e se as receitas têm de se fazer com eles. */
export function Despensa({ p, mudar }: { p: Pedido; mudar: (m: Partial<Pedido>) => void }) {
  const { cor, s } = useTema();
  const [procura, setProcura] = useState('');
  const texto = normalizar(procura);
  const n = p.despensa.length;
  return (
    <View style={{ gap: 24 }}>
      <View style={s.seccao}>
        <Text role="heading" style={s.titulo}>Que receitas quer ver?</Text>
        <CriterioCasa casa={p.casa} mudar={(casa) => mudar({ casa })} />
      </View>
      <View style={s.seccao}>
        <View style={s.linha}>
          <Text role="heading" style={s.titulo}>{n ? `Tenho ${n} ${n === 1 ? 'ingrediente' : 'ingredientes'}` : 'O que tenho'}</Text>
          {n > 0 && <Pressable role="button" onPress={() => mudar({ despensa: [] })} style={s.toque}><Text style={s.ligacao}>Limpar</Text></Pressable>}
        </View>
        <Text style={s.suave}>Sal, pimenta, azeite, óleo, vinagre, açúcar e especiarias contam como tendo.</Text>
        <TextInput aria-label="Procurar ingrediente" value={procura} onChangeText={setProcura} placeholder="Procurar" placeholderTextColor={cor.suave} style={s.campo} />
      </View>
      {Object.entries(GRUPOS).map(([grupo, ids]) => {
        const visiveis = ids.filter((id) => normalizar(INGREDIENTES[id].nome).includes(texto));
        return (
          visiveis.length > 0 && (
            <View key={grupo} style={s.seccao}>
              <Text role="heading" style={s.forte}>{grupo}</Text>
              <Caixas opcoes={Object.fromEntries(visiveis.map((id) => [id, INGREDIENTES[id].nome]))} escolhidas={p.despensa} mudar={(despensa) => mudar({ despensa })} />
            </View>
          )
        );
      })}
    </View>
  );
}
