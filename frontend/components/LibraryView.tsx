'use client';

import { useEffect, useMemo, useState } from 'react';
import { deleteItems, type Item, listItems, loadFolders, saveFolders, saveItem } from '../lib/library';
import { asTXT, download } from './exportUtils';
import { SMALL_BUTTON } from './ExportButtons';
import { useI18n } from './I18n';
import ResultView from './ResultView';

/** Every transcript saved in this browser, with folders, search and bulk actions. */
export default function LibraryView() {
  const { ui, locale, fill } = useI18n();
  const [items, setItems] = useState<Item[] | null>(null);
  const [folders, setFolders] = useState<string[]>([]);
  const [folder, setFolder] = useState('');
  const [query, setQuery] = useState('');
  const [selected, setSelected] = useState<string[]>([]);
  const [openId, setOpenId] = useState('');

  useEffect(() => {
    listItems()
      .catch(() => [])
      .then((all) => {
        setItems(all);
        setFolders(loadFolders());
      });
  }, []);

  const shown = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return (items ?? []).filter((i) => (!folder || i.folder === folder) && (!needle || `${i.title} ${i.transcript.text}`.toLowerCase().includes(needle)));
  }, [items, folder, query]);

  const replace = (changed: Item) => setItems((all) => (all ?? []).map((i) => (i.id === changed.id ? changed : i)));
  const update = (item: Item, patch: Partial<Item>) => {
    const next = { ...item, ...patch };
    saveItem(next);
    replace(next);
  };
  const changeFolders = (next: string[]) => {
    setFolders(next);
    saveFolders(next);
  };

  const remove = async (ids: string[]) => {
    if (!window.confirm(fill(ui.library.deleteConfirm, { n: ids.length }))) return;
    await deleteItems(ids);
    setItems((all) => (all ?? []).filter((i) => !ids.includes(i.id)));
    setSelected([]);
  };
  const move = (ids: string[], target: string) => {
    (items ?? []).filter((i) => ids.includes(i.id)).forEach((i) => update(i, { folder: target || undefined }));
    setSelected([]);
  };
  const addFolder = () => {
    const name = window.prompt(ui.library.folderName)?.trim().slice(0, 40);
    if (name && !folders.includes(name)) changeFolders([...folders, name]);
  };
  const removeFolder = (name: string) => {
    if (!window.confirm(fill(ui.library.deleteFolder, { name }))) return;
    (items ?? []).filter((i) => i.folder === name).forEach((i) => update(i, { folder: undefined }));
    changeFolders(folders.filter((f) => f !== name));
    setFolder('');
  };
  const exportSelected = () => {
    const headings = { summary: ui.ai.actions.summary, text: ui.viewer.title, translation: ui.ai.translate };
    const texts = (items ?? []).filter((i) => selected.includes(i.id)).map((i) => asTXT({ title: i.title, transcript: i.transcript, times: false, headings }));
    download(texts.join(`\n${'-'.repeat(40)}\n\n`), 'text/plain', ui.library.title, 'txt');
  };

  if (!items) return null;

  const open = items.find((i) => i.id === openId);
  if (open) {
    return (
      <>
        <button type="button" onClick={() => setOpenId('')} className={`${SMALL_BUTTON} mb-5`}>
          ← {ui.library.back}
        </button>
        <ResultView key={open.id} item={open} onChange={replace} />
      </>
    );
  }

  const chip = (active: boolean) =>
    `px-3.5 py-2 rounded-xl text-xs font-semibold border ${active ? 'bg-emerald-500 text-slate-950 border-emerald-500' : 'bg-slate-900/60 text-slate-200 border-slate-700'}`;

  return (
    <>
      <p className="text-sm text-slate-400 mb-6">{ui.library.help}</p>
      <div className="flex flex-wrap gap-2 mb-4">
        <button type="button" onClick={() => setFolder('')} className={chip(!folder)}>
          {ui.library.allFolders} ({items.length})
        </button>
        {folders.map((name) => (
          <button key={name} type="button" onClick={() => setFolder(name)} className={chip(folder === name)}>
            📁 {name} ({items.filter((i) => i.folder === name).length})
          </button>
        ))}
        <button type="button" onClick={addFolder} className={chip(false)}>
          + {ui.library.newFolder}
        </button>
        {folder && (
          <button type="button" onClick={() => removeFolder(folder)} className="px-3 text-xs text-rose-300 hover:underline">
            {ui.library.delete}: {folder}
          </button>
        )}
      </div>

      {items.length > 0 && (
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder={ui.library.search}
          aria-label={ui.library.search}
          className="glass-input w-full px-4 py-3 rounded-2xl text-sm mb-4"
        />
      )}

      {shown.length > 0 && (
        <div className="flex flex-wrap items-center gap-2 mb-4 min-h-10">
          <label className="flex items-center gap-2 text-xs text-slate-300 me-2">
            <input
              type="checkbox"
              checked={shown.every((i) => selected.includes(i.id))}
              onChange={(e) => setSelected(e.target.checked ? shown.map((i) => i.id) : [])}
              className="w-4 h-4 accent-emerald-400"
            />
            {selected.length ? fill(ui.library.selected, { n: selected.length }) : ui.library.selectAll}
          </label>
          {selected.length > 0 && (
            <>
              <button type="button" onClick={exportSelected} className={SMALL_BUTTON}>
                {ui.library.export}
              </button>
              {folders.length > 0 && <FolderPicker folders={folders} onPick={(target) => move(selected, target)} />}
              <button type="button" onClick={() => remove(selected)} className={`${SMALL_BUTTON} text-rose-300`}>
                {ui.library.delete}
              </button>
            </>
          )}
        </div>
      )}

      {shown.length === 0 && <p className="glass-panel rounded-2xl p-10 text-center text-sm text-slate-300">{items.length ? ui.viewer.noMatch : ui.library.empty}</p>}

      <ul className="space-y-3">
        {shown.map((item) => (
          <li key={item.id} className="glass-panel rounded-2xl p-4 flex gap-3">
            <input
              type="checkbox"
              aria-label={item.title}
              checked={selected.includes(item.id)}
              onChange={(e) => setSelected((s) => (e.target.checked ? [...s, item.id] : s.filter((id) => id !== item.id)))}
              className="w-4 h-4 mt-1 shrink-0 accent-emerald-400"
            />
            <div className="min-w-0 flex-1">
              <button type="button" onClick={() => setOpenId(item.id)} className="block w-full text-start group">
                <span dir="auto" className="block text-sm font-bold text-slate-100 group-hover:text-emerald-300 break-words">
                  {item.title}
                </span>
                <span className="block text-xs text-slate-400 mt-0.5">
                  {new Date(item.createdAt).toLocaleString(locale, { dateStyle: 'medium', timeStyle: 'short' })}
                  {item.folder && ` · 📁 ${item.folder}`}
                </span>
                <span dir="auto" className="block text-sm text-slate-300 mt-2 line-clamp-2">
                  {item.transcript.summary || item.transcript.text}
                </span>
              </button>
              <div className="flex flex-wrap gap-2 mt-3">
                <button type="button" onClick={() => setOpenId(item.id)} className={SMALL_BUTTON}>
                  {ui.library.open}
                </button>
                <button
                  type="button"
                  className={SMALL_BUTTON}
                  onClick={() => {
                    const title = window.prompt(ui.library.rename, item.title)?.trim().slice(0, 150);
                    if (title) update(item, { title });
                  }}
                >
                  {ui.library.rename}
                </button>
                {folders.length > 0 && <FolderPicker folders={folders} onPick={(target) => move([item.id], target)} />}
                <button type="button" onClick={() => remove([item.id])} className={`${SMALL_BUTTON} text-rose-300`}>
                  {ui.library.delete}
                </button>
              </div>
            </div>
          </li>
        ))}
      </ul>

      {items.length > 0 && (
        <button type="button" onClick={() => remove(items.map((i) => i.id))} className="mt-8 text-xs text-rose-300 hover:underline">
          {ui.library.deleteAll}
        </button>
      )}
    </>
  );
}

function FolderPicker({ folders, onPick }: { folders: string[]; onPick: (folder: string) => void }) {
  const { ui } = useI18n();
  return (
    <select aria-label={ui.library.moveTo} value="?" onChange={(e) => onPick(e.target.value)} className="glass-input px-2 py-2 rounded-xl text-xs">
      <option value="?" disabled className="bg-slate-900">
        {ui.library.moveTo}
      </option>
      {folders.map((f) => (
        <option key={f} value={f} className="bg-slate-900">
          {f}
        </option>
      ))}
      <option value="" className="bg-slate-900">
        {ui.library.noFolder}
      </option>
    </select>
  );
}
