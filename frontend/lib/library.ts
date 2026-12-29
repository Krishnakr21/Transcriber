import type { Segment, Transcript } from './api';

/** One saved transcript or note. It lives only in this browser. */
export interface Item {
  id: string;
  jobId?: string; // set when our server has it too, so it can be shared with a link
  title: string;
  createdAt: string;
  folder?: string;
  transcript: Transcript;
  original?: Segment[]; // the lines before the visitor edited them
  partialMinutes?: number;
  ai?: Record<string, string>; // finished AI answers, by button name
}

const OLD_KEY = 'speakapp_history'; // what earlier versions of this site used
const FOLDERS_KEY = 'library_folders';

let opened: Promise<IDBDatabase> | undefined;

function open(): Promise<IDBDatabase> {
  opened ??= new Promise((resolve, reject) => {
    const request = indexedDB.open('transcriber', 1);
    request.onupgradeneeded = () => request.result.createObjectStore('items', { keyPath: 'id' });
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
  opened.catch(() => (opened = undefined));
  return opened;
}

async function run<T>(mode: IDBTransactionMode, action: (store: IDBObjectStore) => IDBRequest<T> | void): Promise<T | undefined> {
  const db = await open();
  return new Promise((resolve, reject) => {
    const tx = db.transaction('items', mode);
    const request = action(tx.objectStore('items'));
    tx.oncomplete = () => resolve(request ? request.result : undefined);
    tx.onerror = tx.onabort = () => reject(tx.error);
  });
}

export async function listItems(): Promise<Item[]> {
  await moveOldHistory();
  const items = (await run<Item[]>('readonly', (store) => store.getAll())) ?? [];
  return items.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

/** Saving may fail in a private window. The transcript on the screen is not affected. */
export async function saveItem(item: Item): Promise<boolean> {
  try {
    await run('readwrite', (store) => store.put(item));
    return true;
  } catch {
    return false;
  }
}

export const deleteItems = (ids: string[]) => run('readwrite', (store) => ids.forEach((id) => store.delete(id)));

export function loadFolders(): string[] {
  try {
    const folders = JSON.parse(localStorage.getItem(FOLDERS_KEY) || '[]');
    return Array.isArray(folders) ? folders.filter((f) => typeof f === 'string') : [];
  } catch {
    return [];
  }
}

export function saveFolders(folders: string[]) {
  try {
    localStorage.setItem(FOLDERS_KEY, JSON.stringify(folders));
  } catch {
    // Private window: folders last until the page is closed.
  }
}

async function moveOldHistory() {
  let old: { id: string | number; toolName: string; createdAt: string; transcript: string; summary?: string }[];
  try {
    old = JSON.parse(localStorage.getItem(OLD_KEY) || '[]');
  } catch {
    return;
  }
  if (!Array.isArray(old) || !old.length) return;
  await run('readwrite', (store) =>
    old.forEach((h) =>
      store.put({
        id: String(h.id),
        title: h.toolName,
        createdAt: h.createdAt,
        transcript: { text: h.transcript, segments: null, source: 'ai', summary: h.summary || undefined },
      } satisfies Item),
    ),
  );
  localStorage.removeItem(OLD_KEY);
}

/** Plain text of the lines, with a label at each change of speaker. */
export function linesToText(segments: Segment[]): string {
  let last = '';
  return segments
    .map((s) => {
      const label = s.speaker && s.speaker !== last ? `${last ? '\n' : ''}${s.speaker}: ` : '';
      last = s.speaker ?? '';
      return label + s.text;
    })
    .join(' ')
    .replace(/ \n/g, '\n');
}
