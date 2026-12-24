import { File, Paths } from 'expo-file-system';
import { launchImageLibraryAsync } from 'expo-image-picker';

/** Copia a foto escolhida para a app: o original pode ser apagado. Guarda-se só o nome, porque a pasta muda com as atualizações no iOS. */
export async function escolherFoto(): Promise<string | null> {
  const r = await launchImageLibraryAsync({ mediaTypes: ['images'], allowsEditing: true, aspect: [4, 3], quality: 0.7 });
  if (r.canceled) return null;
  const nome = `receita-${Date.now()}.jpg`;
  await new File(r.assets[0].uri).copy(new File(Paths.document, nome));
  return nome;
}
export const uriDaFoto = (nome: string) => new File(Paths.document, nome).uri;
export function apagarFoto(nome: string) {
  const f = new File(Paths.document, nome);
  if (f.exists) f.delete();
}
