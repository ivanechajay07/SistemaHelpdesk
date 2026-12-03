import { useEffect, useMemo, useState, type RefObject } from 'react';
import { avatarUrl, loadAvatarBackup } from './avatar';

/**
 * Paginación client-side sobre un arreglo ya filtrado.
 * Recorta la página actual automáticamente si los filtros reducen el total.
 */
export function usePagedList<T>(items: T[], initialSize = 10) {
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(initialSize);

  const total = items.length;
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const safePage = Math.min(Math.max(1, page), totalPages);
  const start = (safePage - 1) * pageSize;

  const paged = useMemo(
    () => items.slice(start, start + pageSize),
    [items, start, pageSize]
  );

  return {
    page: safePage,
    setPage,
    pageSize,
    setPageSize,
    paged,
    total,
    totalPages,
  };
}

export function useClickOutside(
  ref: RefObject<HTMLElement | null>,
  handler: () => void
) {
  useEffect(() => {
    const listener = (event: MouseEvent | TouchEvent) => {
      if (!ref.current || ref.current.contains(event.target as Node)) {
        return;
      }
      handler();
    };

    document.addEventListener('mousedown', listener);
    document.addEventListener('touchstart', listener);
    return () => {
      document.removeEventListener('mousedown', listener);
      document.removeEventListener('touchstart', listener);
    };
  }, [ref, handler]);
}

export const PROFILE_IMAGE_EVENT = 'profile-image-updated';

export function getProfileImage(userId?: number | null): string | null {
  if (!userId) return null;
  try {
    return localStorage.getItem(`profile_image_${userId}`);
  } catch {
    return null;
  }
}

/** Imagen de perfil del usuario (localStorage) reactiva a cambios desde Settings */
export function useProfileImage(userId?: number | null): string | null {
  const [image, setImage] = useState<string | null>(() => getProfileImage(userId));

  useEffect(() => {
    let active = true;

    const local = getProfileImage(userId);
    if (local) setImage(local);

    // APK: si el WebView perdió localStorage, restaura la copia nativa.
    void loadAvatarBackup(userId).then((persisted) => {
      if (!active || !persisted) return;
      if (!getProfileImage(userId) && userId) {
        try { localStorage.setItem(`profile_image_${userId}`, persisted); } catch {}
        setImage(persisted);
      }
    });

    // Si el servidor tiene avatar (subido desde otro dispositivo), se usa esa
    // URL; la copia local queda solo como respaldo inmediato.
    const probeServer = () => {
      const url = avatarUrl(userId);
      if (!url) return;
      const probe = new Image();
      probe.onload = () => {
        if (active) setImage(url);
      };
      probe.onerror = () => {
        if (active && !getProfileImage(userId)) setImage(null);
      };
      probe.src = url;
    };

    const sync = () => {
      setImage(getProfileImage(userId));
      probeServer();
    };

    sync();
    window.addEventListener(PROFILE_IMAGE_EVENT, sync);
    window.addEventListener('storage', sync);
    return () => {
      active = false;
      window.removeEventListener(PROFILE_IMAGE_EVENT, sync);
      window.removeEventListener('storage', sync);
    };
  }, [userId]);

  return image;
}
