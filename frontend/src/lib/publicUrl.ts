import { API_BASE_URL, isNativeApp } from './session';

/**
 * URL pública de la aplicación para enlaces externos (QR, correos).
 *
 * En la APK `window.location.origin` es `http://localhost`, que no sirve para
 * escanear desde otro dispositivo; se usa la URL del backend (nginx), que sirve
 * también el frontend.
 */
export function publicAppUrl(): string {
  const configurada = (import.meta.env.VITE_PUBLIC_APP_URL as string | undefined)
    ?.trim()
    .replace(/\/+$/, '');
  if (configurada) return configurada;

  if (isNativeApp) {
    return API_BASE_URL.replace(/\/api\/v1\/?$/, '');
  }

  return window.location.origin;
}
