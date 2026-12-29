export interface HistoryItem {
  id: string | number;
  toolName: string;
  createdAt: string;
  transcript: string;
  summary?: string;
}

const KEY = 'speakapp_history'; // the old name is kept so saved history still opens
const MAX_ITEMS = 20;

export function loadHistory(): HistoryItem[] {
  try {
    const items = JSON.parse(localStorage.getItem(KEY) || '[]');
    return Array.isArray(items) ? items : [];
  } catch {
    return [];
  }
}

export function saveToHistory(item: HistoryItem) {
  let items = [item, ...loadHistory().filter((h) => h.id !== item.id)].slice(0, MAX_ITEMS);
  // Browsers allow about 5 MB, so drop the oldest until it fits.
  while (items.length > 0) {
    try {
      localStorage.setItem(KEY, JSON.stringify(items));
      return;
    } catch {
      items = items.slice(0, -1);
    }
  }
}

export function clearHistory() {
  localStorage.removeItem(KEY);
}
