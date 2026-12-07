export type Holding = {
  id: string; // coin id e.g. 'bitcoin'
  symbol: string;
  amount: number;
  buyPrice?: number; // optional average entry price
};

const KEY = 'ax-portfolio';

export function getPortfolio(): Holding[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = localStorage.getItem(KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function savePortfolio(holdings: Holding[]) {
  localStorage.setItem(KEY, JSON.stringify(holdings));
  window.dispatchEvent(new Event('ax-portfolio-change'));
}

export function addHolding(h: Holding) {
  const list = getPortfolio().filter((x) => x.id !== h.id);
  list.push(h);
  savePortfolio(list);
}

export function removeHolding(id: string) {
  savePortfolio(getPortfolio().filter((x) => x.id !== id));
}

export function clearPortfolio() {
  savePortfolio([]);
}
