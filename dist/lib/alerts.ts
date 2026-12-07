export type PriceAlert = {
  id: string; // coin id
  symbol: string;
  target: number;
  direction: 'above' | 'below';
  createdAt: number;
};

const KEY = 'ax-alerts';

export function getAlerts(): PriceAlert[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = localStorage.getItem(KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveAlerts(alerts: PriceAlert[]) {
  localStorage.setItem(KEY, JSON.stringify(alerts));
  window.dispatchEvent(new Event('ax-alerts-change'));
}

export function upsertAlert(a: PriceAlert) {
  saveAlerts([...getAlerts().filter((x) => x.id !== a.id), a]);
}

export function removeAlert(id: string) {
  saveAlerts(getAlerts().filter((x) => x.id !== id));
}
