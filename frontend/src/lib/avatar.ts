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
