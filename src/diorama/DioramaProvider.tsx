import {
  useCallback,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { DioramaContext } from './dioramaStore';
import type { LandmarkId, NavId } from './landmarks';

export function DioramaProvider({ children }: { children: ReactNode }) {
  const [hovered, setHovered] = useState<LandmarkId | null>(null);
  const [selected, setSelected] = useState<LandmarkId | null>(null);
  const [nav, setNav] = useState<NavId>('home');
  const [flying, setFlying] = useState(false);
  const [homeNonce, setHomeNonce] = useState(0);
  const [toast, setToast] = useState<string | null>(null);

  const select = useCallback((id: LandmarkId) => {
    setSelected(id);
    if (id === 'txnnova') setNav('projects');
    else if (id === 'library') setNav('about');
    else if (id === 'email' || id === 'github') setNav('contact');
    else setNav('home');
  }, []);

  const goHome = useCallback(() => {
    setSelected(null);
    setNav('home');
    setHomeNonce((value) => value + 1);
  }, []);

  const goNav = useCallback((id: NavId) => {
    setNav(id);
    if (id === 'home') {
      setSelected(null);
      setHomeNonce((value) => value + 1);
      return;
    }
    if (id === 'projects') setSelected('txnnova');
    if (id === 'about') setSelected('library');
    if (id === 'contact') setSelected('email');
  }, []);

  const closeOverlay = useCallback(() => {
    setSelected((current) =>
      current === 'email' || current === 'github' ? current : null,
    );
  }, []);

  const showToast = useCallback((message: string) => {
    setToast(message);
    window.setTimeout(() => setToast(null), 2400);
  }, []);

  const value = useMemo(
    () => ({
      hovered,
      selected,
      nav,
      flying,
      homeNonce,
      toast,
      setHovered,
      select,
      goHome,
      goNav,
      closeOverlay,
      setFlying,
      showToast,
    }),
    [
      hovered,
      selected,
      nav,
      flying,
      homeNonce,
      toast,
      select,
      goHome,
      goNav,
      closeOverlay,
      showToast,
    ],
  );

  return (
    <DioramaContext.Provider value={value}>{children}</DioramaContext.Provider>
  );
}
