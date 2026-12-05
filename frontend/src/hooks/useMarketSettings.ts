import { useAppContext } from '@/contexts/AppContext';

export function useMarketSettings() {
  const { market, setMarket, currency, setCurrency } = useAppContext();
  return { market, setMarket, currency, setCurrency };
}
