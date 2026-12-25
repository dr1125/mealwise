import { File, Paths } from 'expo-file-system';
import { launchCameraAsync, launchImageLibraryAsync, requestCameraPermissionsAsync } from 'expo-image-picker';

/** Copia a foto escolhida para a app: o original pode ser apagado. Guarda-se só o nome, porque a pasta muda com as atualizações no iOS. */
export async function escolherFoto(): Promise<string | null> {
  const r = await launchImageLibraryAsync({ mediaTypes: ['images'], allowsEditing: true, aspect: [4, 3], quality: 0.7 });
  if (r.canceled) return null;
  const nome = `receita-${Date.now()}.jpg`;
  await new File(r.assets[0].uri).copy(new File(Paths.document, nome));
  return nome;
}
/** Fotografia para reconhecer, como imagem «data:…»; não fica guardada na app. `semCamara`: a pessoa não deixou usar a câmara. */
export async function fotoDaComida(camara: boolean): Promise<string | null | 'semCamara'> {
  if (camara && !(await requestCameraPermissionsAsync()).granted) return 'semCamara';
  const r = await (camara ? launchCameraAsync : launchImageLibraryAsync)({ mediaTypes: ['images'], quality: 0.4, base64: true });
  const foto = r.canceled ? null : r.assets[0];
  return foto && `data:${foto.mimeType ?? 'image/jpeg'};base64,${foto.base64}`;
}
export const uriDaFoto = (nome: string) => new File(Paths.document, nome).uri;
export function apagarFoto(nome: string) {
  const f = new File(Paths.document, nome);
  if (f.exists) f.delete();
}
