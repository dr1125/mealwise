import { launchImageLibraryAsync } from 'expo-image-picker';

export async function escolherFoto(): Promise<string | null> {
  const r = await launchImageLibraryAsync({ mediaTypes: ['images'], quality: 0.5 });
  return r.canceled ? null : r.assets[0].uri;
}
export const uriDaFoto = (uri: string) => uri;
export const apagarFoto = (_: string) => {};
