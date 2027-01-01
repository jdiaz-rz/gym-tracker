// Habla con el servidor de la nube (Supabase): entrar, seguir adentro, y guardar y traer copias. Todo lo que falla sale como
// `CloudError`. Las direcciones y la clave pública están en `.env`; sin ellas la app no ofrece la nube.
import { randomUUID } from 'expo-crypto';

import {
  CLOUD_MAX_BYTES,
  CloudError,
  type CloudPass,
  type CloudSession,
  PHOTO_MAX_BYTES,
  authFail,
  dataFail,
  readPass,
} from '@/domain/cloud-server';
import { drop, keep, kept } from '@/ui/cloud-keep';

const URL = process.env.EXPO_PUBLIC_SUPABASE_URL;
const KEY = process.env.EXPO_PUBLIC_SUPABASE_KEY;
export const HAS_CLOUD = !!URL && !!KEY;

const SESSION = 'cloud_session';
const DEVICE = 'cloud_device';
const WAIT_MS = 20_000;
/** Una copia puede pesar varios megas y el internet del gimnasio ser malo. */
const WAIT_COPY_MS = 90_000;

type Answer = { status: number; ok: boolean; body: never };

async function ask(path: string, access: string | null, send?: object, wait = WAIT_MS): Promise<Answer> {
  const stop = new AbortController();
  const timer = setTimeout(() => stop.abort(), wait);
  try {
    const res = await fetch(`${URL}${path}`, {
      method: send ? 'POST' : 'GET',
      headers: {
        apikey: KEY!,
        'Content-Type': 'application/json',
        ...(access ? { Authorization: `Bearer ${access}` } : null),
      },
      body: send ? JSON.stringify(send) : undefined,
      signal: stop.signal,
    });
    const text = await res.text();
    let body = null;
    try {
      body = text ? JSON.parse(text) : null;
    } catch {
      // Una página de error del camino, no del servidor: queda el número.
    }
    return { status: res.status, ok: res.ok, body: body as never };
  } catch {
    throw new CloudError('internet');
  } finally {
    clearTimeout(timer);
  }
}

/** El pase de ahora. Vive en la memoria: al abrir la app se pide otro con la sesión guardada. */
let pass: CloudPass | null = null;

async function enter(path: string, send: object): Promise<CloudPass> {
  const { ok, status, body } = await ask(path, null, send);
  if (!ok) throw new CloudError(authFail(status));
  const next = readPass(body, Date.now());
  if (!next) throw new CloudError('servidor');
  const { refresh, user, email } = next;
  await keep(SESSION, JSON.stringify({ refresh, user, email } satisfies CloudSession));
  return (pass = next);
}

/** Entra con lo que dio Google. Si es la primera vez, crea la cuenta. */
export const signIn = (idToken: string, nonce?: string) =>
  enter('/auth/v1/token?grant_type=id_token', { provider: 'google', id_token: idToken, nonce });

export async function getSession(): Promise<CloudSession | null> {
  try {
    return JSON.parse((await kept(SESSION)) ?? 'null');
  } catch {
    // El almacén se dañó o cambió de llave: es como no haber entrado.
    return null;
  }
}

/** De a una: renovar dos veces a la vez con el mismo pase puede cerrar la sesión. */
let renewing: Promise<CloudPass> | null = null;
const renew = () => (renewing ??= renewOnce().finally(() => (renewing = null)));

async function renewOnce(): Promise<CloudPass> {
  const session = await getSession();
  if (!session) throw new CloudError('sesion');
  try {
    return await enter('/auth/v1/token?grant_type=refresh_token', { refresh_token: session.refresh });
  } catch (e) {
    if (e instanceof CloudError && e.why === 'sesion') await forgetSession();
    throw e;
  }
}

async function forgetSession(): Promise<void> {
  pass = null;
  await drop(SESSION);
}

/** Sale en este celular. Si no hay internet igual sale: al servidor solo se le avisa. */
export async function signOut(): Promise<void> {
  const access = pass?.access;
  await forgetSession();
  if (access) await ask('/auth/v1/logout?scope=local', access, {}).catch(() => undefined);
}

/** Borra la cuenta: las copias, el correo y las sesiones de todos los celulares. Repetirlo no falla. */
export async function deleteAccount(): Promise<void> {
  await asMe('/rest/v1/rpc/delete_account', {});
  await forgetSession();
  await drop(DEVICE);
}

/** Pide algo con la sesión. Si el pase ya no sirve, lo renueva y vuelve a intentar una vez. */
async function asMe(path: string, send?: object, wait?: number): Promise<never> {
  const now = pass && pass.until > Date.now() ? pass : await renew();
  let answer = await ask(path, now.access, send, wait);
  if (answer.status === 401) answer = await ask(path, (await renew()).access, send, wait);
  if (!answer.ok) throw new CloudError(dataFail(answer.status, answer.body));
  return answer.body;
}

/** El número de este celular en la nube. No sale de él ni dice cuál es. */
async function deviceId(): Promise<string> {
  const mine = await kept(DEVICE).catch(() => null);
  if (mine) return mine;
  const made = randomUUID();
  await keep(DEVICE, made);
  return made;
}

/** Quién sube: este celular, otro, o nadie todavía. */
export async function whoUploads(): Promise<'este' | 'otro' | 'nadie'> {
  const [row] = (await asMe('/rest/v1/cloud_account?select=device')) as { device: string }[];
  return !row ? 'nadie' : row.device === (await deviceId()) ? 'este' : 'otro';
}

/** Desde ahora sube este celular y el anterior deja de poder. */
export const uploadFromHere = async () => void (await asMe('/rest/v1/rpc/use_device', { p_device: await deviceId() }));

/** Deja en el servidor la prueba de que se aceptó esa versión de la política; la fecha la pone él. */
export const sendPolicy = async (version: number) =>
  void (await asMe('/rest/v1/rpc/accept_policy', { p_version: version }));

/** Borra todas las copias menos la última. */
export const keepLastCopy = async () =>
  void (await asMe('/rest/v1/rpc/keep_last_copy', { p_device: await deviceId() }));

/** Los nombres de las fotos que ya están allá. */
export const listCloudPhotos = async (): Promise<string[]> =>
  ((await asMe('/rest/v1/cloud_photo?select=name')) as { name: string }[]).map(({ name }) => name);

export async function saveCloudPhoto(name: string, content: string): Promise<void> {
  if (content.length > PHOTO_MAX_BYTES) throw new CloudError('grande');
  const send = { p_device: await deviceId(), p_name: name, p_content: content };
  await asMe('/rest/v1/rpc/save_photo', send, WAIT_COPY_MS);
}

/** null: ya no está. */
export async function readCloudPhoto(name: string): Promise<string | null> {
  const [row] = (await asMe(`/rest/v1/cloud_photo?select=content&name=eq.${name}`, undefined, WAIT_COPY_MS)) as {
    content: string;
  }[];
  return row?.content ?? null;
}

/** Guarda una copia y devuelve cuándo quedó. `photos`: las que usa; el servidor borra las que ya no usa ninguna copia. */
export async function saveCloudCopy(content: string, photos: string[]): Promise<string> {
  if (content.length > CLOUD_MAX_BYTES) throw new CloudError('grande');
  return asMe(
    '/rest/v1/rpc/save_copy',
    { p_device: await deviceId(), p_content: content, p_photos: photos },
    WAIT_COPY_MS,
  );
}

export type CloudCopyRow = { id: number; created_at: string };

/** Las que hay, la más nueva primero. */
export const listCloudCopies = (): Promise<CloudCopyRow[]> =>
  asMe('/rest/v1/cloud_copy?select=id,created_at&order=id.desc');

/** El archivo de una. null: ya no está. */
export async function readCloudCopy(id: number): Promise<string | null> {
  const [row] = (await asMe(`/rest/v1/cloud_copy?select=content&id=eq.${id}`, undefined, WAIT_COPY_MS)) as {
    content: string;
  }[];
  return row?.content ?? null;
}
