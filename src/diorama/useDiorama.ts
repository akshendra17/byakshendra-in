import { useContext } from 'react';
import { DioramaContext } from './dioramaStore';

export function useDiorama() {
  const value = useContext(DioramaContext);
  if (!value) {
    throw new Error('useDiorama must be used inside DioramaProvider');
  }
  return value;
}
