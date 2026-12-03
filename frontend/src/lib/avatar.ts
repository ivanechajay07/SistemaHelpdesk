import { Capacitor } from '@capacitor/core';
import { Preferences } from '@capacitor/preferences';

/**
 * URL pública del avatar de un usuario.
 *
 * En web `VITE_API_URL` suele ser `/api/v1` y la URL queda relativa; en la APK
 * es absoluta (http://IP:5174/api/v1), así que funciona en ambos.
 */
const API_BASE = (import.meta.env.VITE_API_URL || 'http://localhost:8081/api/v1')
  .replace('/api/v1', '');

export function avatarUrl(userId?: number | null): string | null {
  if (!userId) return null;
  return `${API_BASE}/api/v1/users/${userId}/avatar`;
}

const backupKey = (userId: number) => `hd_profile_image_${userId}`;

/** Copia nativa del avatar: sobrevive aunque el WebView limpie localStorage. */
export async function loadAvatarBackup(userId?: number | null): Promise<string | null> {
  if (!userId || !Capacitor.isNativePlatform()) return null;
  try {
    const { value } = await Preferences.get({ key: backupKey(userId) });
    return value ?? null;
  } catch {
    return null;
  }
}

export async function saveAvatarBackup(userId: number, dataUrl: string): Promise<void> {
  if (!Capacitor.isNativePlatform()) return;
  try {
    await Preferences.set({ key: backupKey(userId), value: dataUrl });
  } catch {
    /* almacenamiento no disponible */
  }
}

export async function removeAvatarBackup(userId: number): Promise<void> {
  if (!Capacitor.isNativePlatform()) return;
  try {
    await Preferences.remove({ key: backupKey(userId) });
  } catch {
    /* almacenamiento no disponible */
  }
}
