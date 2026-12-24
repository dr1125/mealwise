import type { Aviso } from './avisos';

// Um browser não agenda avisos.
export const pedirPermissao = async () => false;
export const agendar = (_: Aviso[]) => {};
export const avisarEm = async (_segundos: number, _corpo: string): Promise<string | null> => null;
export const cancelar = (_: string) => {};
