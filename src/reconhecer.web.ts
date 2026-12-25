import { parecidos } from './parecidos';

type MotorIA = { descarregado: () => Promise<boolean>; ver: (uri: string, progresso: (parte: number) => void) => Promise<number[]> };
const pasta = () => new URL('ia/', (document.querySelector<HTMLLinkElement>('link[rel=manifest]')?.href.replace('__BASE__/', '') ?? `${location.origin}/`)).href;

let motor: Promise<MotorIA> | null = null;
const abrir = () =>
  (motor ??= new Promise<MotorIA>((pronto, falhou) => {
    const script = document.createElement('script');
    script.src = `${pasta()}motor.js`;
    script.onload = () => pronto((window as unknown as { motor: MotorIA }).motor);
    script.onerror = () => {
      motor = null; // para poder tentar outra vez
      falhou(new Error('motor'));
    };
    document.head.append(script);
  }));

export const jaDescarregado = async () => (await abrir()).descarregado();
export const reconhecer = async (uri: string, progresso: (parte: number) => void) => parecidos(await (await abrir()).ver(uri, progresso));
/** Só a app Android precisa de um componente. */
export const Motor = () => null;
