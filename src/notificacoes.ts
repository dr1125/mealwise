import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';
import type { Aviso } from './avisos';

const CANAL = 'cozinha';
Notifications.setNotificationHandler({ handleNotification: async () => ({ shouldShowBanner: true, shouldShowList: true, shouldPlaySound: true, shouldSetBadge: false }) });

/** Só se pede quando a pessoa liga um lembrete ou um temporizador. */
export async function pedirPermissao(): Promise<boolean> {
  try {
    if (Platform.OS === 'android') await Notifications.setNotificationChannelAsync(CANAL, { name: 'Cozinha', importance: Notifications.AndroidImportance.HIGH });
    const atual = await Notifications.getPermissionsAsync();
    return atual.granted || (await Notifications.requestPermissionsAsync()).granted;
  } catch {
    return false;
  }
}

// Uma mudança de cada vez: duas seguidas podiam deixar avisos repetidos.
let fila = Promise.resolve();
export function agendar(avisos: Aviso[]) {
  fila = fila
    .then(async () => {
      for (const n of await Notifications.getAllScheduledNotificationsAsync()) if (n.identifier.startsWith('plano-')) await Notifications.cancelScheduledNotificationAsync(n.identifier);
      for (const a of avisos)
        await Notifications.scheduleNotificationAsync({ identifier: a.id, content: { title: a.titulo, body: a.corpo, sound: true }, trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date: a.quando, channelId: CANAL } });
    })
    .catch(() => {});
}

export async function avisarEm(segundos: number, corpo: string): Promise<string | null> {
  if (!(await pedirPermissao())) return null;
  return Notifications.scheduleNotificationAsync({ content: { title: 'Tempo!', body: corpo, sound: true }, trigger: { type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL, seconds: segundos, channelId: CANAL } }).catch(() => null);
}
export const cancelar = (id: string) => void Notifications.cancelScheduledNotificationAsync(id).catch(() => {});
