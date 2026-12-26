import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';
import type { Aviso } from './avisos';

const CANAL = 'cozinha';
/** À parte, para se poder silenciar só este nas definições do telemóvel. */
const CANAL_AGUA = 'agua';
Notifications.setNotificationHandler({ handleNotification: async () => ({ shouldShowBanner: true, shouldShowList: true, shouldPlaySound: true, shouldSetBadge: false }) });

/** Só se pede quando a pessoa liga um lembrete ou um temporizador. */
export async function pedirPermissao(): Promise<boolean> {
  try {
    if (Platform.OS === 'android') {
      await Notifications.setNotificationChannelAsync(CANAL, { name: 'Cozinha', importance: Notifications.AndroidImportance.HIGH });
      await Notifications.setNotificationChannelAsync(CANAL_AGUA, { name: 'Beber água', importance: Notifications.AndroidImportance.DEFAULT });
    }
    const atual = await Notifications.getPermissionsAsync();
    return atual.granted || (await Notifications.requestPermissionsAsync()).granted;
  } catch {
    return false;
  }
}

// Uma mudança de cada vez: duas seguidas podiam deixar avisos repetidos.
let fila = Promise.resolve();
function refazer(prefixo: string, novos: Notifications.NotificationRequestInput[]) {
  fila = fila
    .then(async () => {
      for (const n of await Notifications.getAllScheduledNotificationsAsync()) if (n.identifier.startsWith(prefixo)) await Notifications.cancelScheduledNotificationAsync(n.identifier);
      for (const n of novos) await Notifications.scheduleNotificationAsync(n);
    })
    .catch(() => {});
}
export const agendar = (avisos: Aviso[]) =>
  refazer('plano-', avisos.map((a) => ({ identifier: a.id, content: { title: a.titulo, body: a.corpo, sound: true }, trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date: a.quando, channelId: CANAL } })));

/** Repetem-se todos os dias, mesmo sem abrir a app. */
export const agendarAgua = (horas: string[]) =>
  refazer('agua-', horas.map((h) => ({
    identifier: `agua-${h}`,
    content: { title: 'Hora de beber água', body: 'Beba um copo e registe-o no Diário.', sound: true, group: 'agua' },
    trigger: { type: Notifications.SchedulableTriggerInputTypes.DAILY, hour: Number(h.slice(0, 2)), minute: Number(h.slice(3)), channelId: CANAL_AGUA },
  })));

/** Ao abrir a app, os avisos de água que ficaram por ver já não servem. */
export async function limparAvisosAgua() {
  try {
    for (const n of await Notifications.getPresentedNotificationsAsync()) if (n.request.identifier.startsWith('agua-')) await Notifications.dismissNotificationAsync(n.request.identifier);
  } catch {
    // ficam até a pessoa os apagar
  }
}

export async function avisarEm(segundos: number, corpo: string): Promise<string | null> {
  if (!(await pedirPermissao())) return null;
  return Notifications.scheduleNotificationAsync({ content: { title: 'Tempo!', body: corpo, sound: true }, trigger: { type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL, seconds: segundos, channelId: CANAL } }).catch(() => null);
}
export const cancelar = (id: string) => void Notifications.cancelScheduledNotificationAsync(id).catch(() => {});
