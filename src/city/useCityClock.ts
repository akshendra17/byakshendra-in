import { useContext } from 'react';
import { CityClockContext } from './cityClockContext';

export function useCityClock() {
  const value = useContext(CityClockContext);
  if (!value) {
    throw new Error('useCityClock must be used inside CityClockProvider');
  }
  return value;
}
