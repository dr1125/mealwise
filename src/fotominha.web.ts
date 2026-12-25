import { launchImageLibraryAsync } from 'expo-image-picker';

export async function escolherFoto(): Promise<string | null> {
  const r = await launchImageLibraryAsync({ mediaTypes: ['images'], quality: 0.5 });
  return r.canceled ? null : r.assets[0].uri;
}
/** O próprio telemóvel pergunta se é para fotografar ou escolher. */
export const fotoDaComida = (_camara: boolean): Promise<string | null | 'semCamara'> => escolherFoto();
export const uriDaFoto = (uri: string) => uri;
export const apagarFoto = (_: string) => {};
