/// <reference types="node" />
// `expo-crypto` con lo de Node, para las pruebas: el AES de la app solo corre en un aparato o en el navegador.
import * as c from 'node:crypto';

const both = (b: Buffer) => ({ combined: () => b.toString('base64') });

export const randomUUID = () => c.randomUUID();
export const getRandomBytes = (n: number) => new Uint8Array(c.randomBytes(n));
export const CryptoDigestAlgorithm = { SHA256: 'sha256' };
export const digestStringAsync = async (_: string, text: string) => c.createHash('sha256').update(text).digest('hex');
export const AESEncryptionKey = { import: async (key: string) => Buffer.from(key, 'hex') };
export const AESSealedData = { fromCombined: (text: string) => Buffer.from(text, 'base64') };

export async function aesEncryptAsync(data: Uint8Array, key: Buffer) {
  const iv = c.randomBytes(12);
  const box = c.createCipheriv('aes-256-gcm', key, iv);
  return both(Buffer.concat([iv, box.update(data), box.final(), box.getAuthTag()]));
}

export async function aesDecryptAsync(all: Buffer, key: Buffer) {
  const box = c.createDecipheriv('aes-256-gcm', key, all.subarray(0, 12));
  box.setAuthTag(all.subarray(-16));
  return new Uint8Array(Buffer.concat([box.update(all.subarray(12, -16)), box.final()]));
}
