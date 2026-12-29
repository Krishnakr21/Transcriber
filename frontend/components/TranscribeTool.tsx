'use client';

import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { audioURL, createLinkJob, createUploadJob, type Transcript, waitForJob } from '../lib/api';
import { DeviceError, type DeviceStep, transcribeOnDevice } from '../lib/device';
import { MODELS, needsBetter, type Quality } from '../lib/device/models';
import { languageName, SPOKEN, TRANSLATE_TO } from '../lib/languages';
import { type Item, saveItem } from '../lib/library';
import type { Mode, Tool } from '../lib/tools';
import { useRecorder } from '../lib/useRecorder';
import AdSlot from './AdSlot';
import { formatTime, saveBlob } from './exportUtils';
import { SMALL_BUTTON } from './ExportButtons';
import { useI18n } from './I18n';
import LinkInput from './LinkInput';
import ResultView from './ResultView';
import { Problem, Progress } from './Status';

const MODES: [Mode, string][] = [
  ['link', '🔗'],
  ['file', '📁'],
  ['record', '🎙️'],
  ['meeting', '🔴'],
];
const MAX_UPLOAD_BYTES = 25 * 1024 * 1024; // the same as in the server
const FAST_MINUTES = 10; // MAX_AUDIO_MINUTES in the server
const never = () => () => {}; // this can't change while the page is open
const SHARED_FILE = '/shared-file'; // where the service worker puts a file shared from another app

type Source = { file?: File | Blob; link?: string; name?: string };
interface Result {
  item: Item;
  source: Source;
  extrasMissing: boolean;
}

interface TranscribeToolProps {
  tool: Tool;
  /** Starts at once with this link. */
  startWith?: string;
}

/** Turns a link, a file or a recording into text, on our server or on the visitor's own device. */
export default function TranscribeTool({ tool, startWith }: TranscribeToolProps) {
  const { ui, locale, fill, errorText } = useI18n();
  const [mode, setMode] = useState<Mode>(startWith ? 'link' : tool.mode);
  const [link, setLink] = useState(startWith ?? '');
  const [file, setFile] = useState<File | null>(null);
  const recorder = useRecorder();
  const meetingWorks = useSyncExternalStore(never, () => Boolean(navigator.mediaDevices?.getDisplayMedia), () => true); // not on phones

  const [device, setDevice] = useState(false);
  const [chosenQuality, setQuality] = useState<Quality>(needsBetter(locale) ? 'better' : 'normal');
  const [speakers, setSpeakers] = useState(Boolean(tool.speakers));
  const [summary, setSummary] = useState(false);
  const [translateTo, setTranslateTo] = useState(tool.translate ? TRANSLATE_TO[locale] : '');
  const [spoken, setSpoken] = useState('');
  const quality = spoken && needsBetter(spoken) ? 'better' : chosenQuality;

  const [progress, setProgress] = useState('');
  const [step, setStep] = useState<DeviceStep | null>(null);
  const [error, setError] = useState('');
  const [offer, setOffer] = useState<Source | null>(null); // can be done on the device instead
  const [result, setResult] = useState<Result | null>(null);
  const abort = useRef<AbortController | null>(null);
  const resultRef = useRef<HTMLDivElement | null>(null);

  const media = mode === 'file' ? file : mode === 'link' ? null : recorder.file;
  const tooBig = Boolean(media && media.size > MAX_UPLOAD_BYTES);
  const onDevice = mode !== 'link' && (device || tooBig);
  const busy = Boolean(progress || step);

  useEffect(() => () => abort.current?.abort(), []);
  useEffect(() => {
    if (result) resultRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }, [result]);

  /** Runs one attempt, and shows its error unless a newer attempt has started. */
  const attempt = useCallback(
    async (source: Source, work: (signal: AbortSignal) => Promise<Result>) => {
      abort.current?.abort();
      const current = (abort.current = new AbortController());
      setError('');
      setOffer(null);
      setResult(null);
      try {
        const done = await work(current.signal);
        if (current.signal.aborted) return;
        setResult(done);
        saveItem(done.item);
        if (done.item.partialMinutes) setOffer(source);
      } catch (err) {
        if (current.signal.aborted) return;
        if (err instanceof DeviceError) {
          setError(err.reason === 'noSpeech' ? errorText(new Error("We couldn't hear any speech in this recording.")) : ui.engine[err.reason]);
        } else {
          setError(errorText(err));
          if (/^(You have used today's free AI trans|The free service is full|Something went wrong while)/.test((err as Error).message)) setOffer(source);
        }
      } finally {
        if (!current.signal.aborted) {
          setProgress('');
          setStep(null);
        }
      }
    },
    [errorText, ui],
  );

  const newItem = (source: Source, transcript: Transcript, more: Partial<Item> = {}): Item => {
    const named = source.name && !source.name.startsWith('recording.');
    return {
      id: more.jobId ?? crypto.randomUUID(),
      title: named ? source.name!.replace(/\.[a-z0-9]{2,4}$/i, '') : new Date().toLocaleString(locale, { dateStyle: 'medium', timeStyle: 'short' }),
      createdAt: new Date().toISOString(),
      transcript,
      ...more,
    };
  };

  const runOnServer = (source: Source) =>
    attempt(source, async (signal) => {
      const options = { diarize: speakers, summarize: summary, translate_to: translateTo, language: spoken };
      setProgress(source.link ? ui.progress.checking : ui.progress.uploading);
      const created = source.link ? await createLinkJob(source.link, tool.slug, options) : await createUploadJob(source.file as File, tool.slug, options);
      setProgress(ui.progress.waiting);
      const job = await waitForJob(created.job_id, (j) => setProgress(j.status === 'processing' ? ui.progress.writing : ui.progress.waiting), signal);
      if (!job.transcript) throw new Error('generic');
      const item = newItem(source, job.transcript, { jobId: job.job_id, partialMinutes: job.partial_minutes, ...(job.title && { title: job.title }) });
      return {
        item,
        source,
        extrasMissing: (summary && !job.transcript.summary) || (Boolean(translateTo) && !job.transcript.translated_text),
      };
    });

  const runOnDevice = (source: Source) =>
    attempt(source, async (signal) => {
      let { file: sound, name } = source;
      if (!sound) {
        // For a link, our server gets the sound and the device does the writing.
        setProgress(ui.progress.audio);
        const created = await createLinkJob(source.link!, tool.slug, { audio: true });
        const job = await waitForJob(created.job_id, () => {}, signal);
        sound = await fetch(audioURL(job.job_id)).then((r) => (r.ok ? r.blob() : Promise.reject(new Error('generic'))));
        name = job.title;
        setProgress('');
      }
      const transcript = await transcribeOnDevice(sound!, { quality, language: spoken || undefined, signal, onStep: setStep });
      return { item: newItem({ ...source, name }, transcript), source, extrasMissing: false };
    });

  const start = () => {
    setError('');
    if (mode === 'link') return link.trim() ? runOnServer({ link: link.trim() }) : setError(ui.errors.needLink);
    if (!media) return setError(mode === 'file' ? ui.errors.needFile : ui.errors.needRecording);
    const source = { file: media, name: media.name };
    return onDevice ? runOnDevice(source) : runOnServer(source);
  };

  // A link from the audio page, or a file or link shared from another app on Android.
  const begin = useRef(start);
  useEffect(() => {
    if (startWith) {
      begin.current();
      return;
    }
    const query = new URLSearchParams(location.search);
    const shared = query.get('link')?.match(/https?:\/\/\S+/)?.[0];
    /* eslint-disable react-hooks/set-state-in-effect -- reads the address bar once, which the server can't see */
    if (shared) {
      setMode('link');
      setLink(shared);
    } else if (query.has('shared') && 'caches' in window) {
      caches.open('shared').then(async (cache) => {
        const saved = await cache.match(SHARED_FILE);
        if (!saved) return;
        const blob = await saved.blob();
        await cache.delete(SHARED_FILE);
        setFile(new File([blob], decodeURIComponent(saved.headers.get('X-File-Name') || 'shared.ogg'), { type: blob.type }));
        setMode('file');
      });
    }
    /* eslint-enable react-hooks/set-state-in-effect */
  }, [startWith]);

  const canContinue = offer && (offer.file || !/youtu\.?be/.test(offer.link ?? ''));

  const engineCard = (active: boolean) =>
    `flex-1 min-w-52 text-start p-3.5 rounded-2xl border transition ${active ? 'border-emerald-500 bg-emerald-500/10' : 'border-slate-700 hover:border-slate-500'} disabled:opacity-40`;

  return (
    <div className="w-full text-start">
      <div className="glass-panel rounded-3xl p-5 sm:p-8 mb-8">
        <div className="grid grid-cols-4 gap-1 bg-slate-950/80 p-1 rounded-2xl border border-slate-800 mb-5 sm:w-fit" role="tablist">
          {MODES.map(([id, icon]) => (
            <button
              key={id}
              type="button"
              role="tab"
              aria-selected={mode === id}
              disabled={recorder.recording}
              onClick={() => setMode(id)}
              className={`px-1 sm:px-5 py-2.5 rounded-xl text-xs font-semibold transition disabled:opacity-60 ${mode === id ? 'bg-emerald-500 text-slate-950' : 'text-slate-400 hover:text-slate-200'}`}
            >
              <span className="block sm:inline sm:me-1.5">{icon}</span>
              {ui.modes[id]}
            </button>
          ))}
        </div>

        {mode === 'link' && <LinkInput platform={tool.platform} value={link} onChange={setLink} onEnter={() => !busy && start()} />}

        {mode === 'file' && (
          <label
            onDragOver={(e) => e.preventDefault()}
            onDrop={(e) => {
              e.preventDefault();
              if (e.dataTransfer.files[0]) setFile(e.dataTransfer.files[0]);
            }}
            className="block border-2 border-dashed border-emerald-500/30 hover:border-emerald-400/60 focus-within:border-emerald-400 rounded-2xl p-8 text-center bg-slate-950/40 transition cursor-pointer"
          >
            <input type="file" accept="audio/*,video/*,.ogg,.oga,.opus,.m4a,.amr" onChange={(e) => e.target.files?.[0] && setFile(e.target.files[0])} className="sr-only" />
            <span className="block text-3xl mb-2">📂</span>
            {file ? (
              <>
                <span className="block text-sm font-bold text-emerald-300 break-all">{file.name}</span>
                <span className="block text-xs text-slate-400 mt-1">{(file.size / (1024 * 1024)).toFixed(1)} MB</span>
              </>
            ) : (
              <>
                <span className="block text-sm font-semibold text-slate-200">{ui.form.drop}</span>
                <span className="block text-xs text-slate-400 mt-1">{ui.form.fileTypes}</span>
              </>
            )}
          </label>
        )}

        {(mode === 'record' || mode === 'meeting') && (
          <div className="text-center p-6 bg-slate-950/40 rounded-2xl border border-slate-800">
            {mode === 'meeting' && <p className="text-sm text-slate-300 max-w-xl mx-auto mb-5">{meetingWorks ? ui.form.meetingHelp : ui.form.meetingUnsupported}</p>}
            {(mode === 'record' || meetingWorks) && (
              <button
                type="button"
                onClick={() => (recorder.recording ? recorder.stop() : recorder.start(mode === 'meeting' ? 'meeting' : 'microphone'))}
                aria-label={recorder.recording ? ui.form.stopRecording : ui.form.startRecording}
                className={`w-20 h-20 rounded-full mx-auto mb-4 flex items-center justify-center text-3xl transition ${recorder.recording ? 'bg-rose-500 text-white animate-pulse' : 'bg-emerald-500 text-slate-950'}`}
              >
                {recorder.recording ? '⏹' : '🎙️'}
              </button>
            )}
            <p className="text-sm font-semibold text-slate-200">
              {recorder.recording
                ? fill(ui.form.recording, { time: formatTime(recorder.seconds) })
                : recorder.file
                  ? fill(ui.form.recorded, { time: formatTime(recorder.seconds) })
                  : (mode === 'record' || meetingWorks) && ui.form.tapToRecord}
            </p>
            {mode === 'meeting' && meetingWorks && !recorder.file && <p className="text-xs text-slate-400 mt-2">{ui.form.meetingConsent}</p>}
            {recorder.file && !recorder.recording && (
              <button type="button" onClick={() => saveBlob(recorder.file!, recorder.file!.name)} className={`${SMALL_BUTTON} mt-4`}>
                {ui.form.saveRecording}
              </button>
            )}
          </div>
        )}
        {recorder.problem && mode !== 'link' && mode !== 'file' && <Problem text={recorder.problem === 'microphone' ? ui.errors.microphone : ui.form.noTabAudio} />}

        {mode !== 'link' && (
          <fieldset className="mt-5" disabled={busy}>
            <legend className="text-xs text-slate-400 mb-2">{ui.engine.label}</legend>
            <div className="flex flex-wrap gap-3">
              <button type="button" aria-pressed={!onDevice} disabled={tooBig || busy} onClick={() => setDevice(false)} className={engineCard(!onDevice)}>
                <span className="block text-sm font-bold text-slate-100">⚡ {ui.engine.fast}</span>
                <span className="block text-xs text-slate-400 mt-1">{fill(ui.engine.fastHelp, { n: FAST_MINUTES })}</span>
              </button>
              <button type="button" aria-pressed={onDevice} disabled={busy} onClick={() => setDevice(true)} className={engineCard(onDevice)}>
                <span className="block text-sm font-bold text-slate-100">♾️ {ui.engine.device}</span>
                <span className="block text-xs text-slate-400 mt-1">{ui.engine.deviceHelp}</span>
              </button>
            </div>
            {tooBig && !device && <p className="text-xs text-amber-200 mt-2">{ui.engine.tooBigSwitched}</p>}
          </fieldset>
        )}

        <div className="mt-5 pt-5 border-t border-slate-800 flex items-center gap-x-5 gap-y-3 flex-wrap text-xs text-slate-300">
          {onDevice ? (
            <label className="flex items-center gap-2">
              {ui.engine.quality}
              <select value={quality} onChange={(e) => setQuality(e.target.value as Quality)} className="glass-input px-2 py-2 rounded-lg">
                {(['normal', 'better'] as const).map((q) => (
                  <option key={q} value={q} disabled={q !== 'better' && Boolean(spoken) && needsBetter(spoken)} className="bg-slate-900">
                    {fill(ui.engine[q], { size: MODELS[q].size })}
                  </option>
                ))}
              </select>
            </label>
          ) : (
            <>
              <label className="flex items-center gap-2 cursor-pointer py-1">
                <input type="checkbox" checked={speakers} onChange={(e) => setSpeakers(e.target.checked)} className="accent-emerald-400" />
                {ui.form.speakers}
              </label>
              <label className="flex items-center gap-2 cursor-pointer py-1">
                <input type="checkbox" checked={summary} onChange={(e) => setSummary(e.target.checked)} className="accent-emerald-400" />
                {ui.form.summary}
              </label>
              {tool.translate && (
                <label className="flex items-center gap-2">
                  {ui.form.translateTo}
                  <select value={translateTo} onChange={(e) => setTranslateTo(e.target.value)} className="glass-input px-2 py-2 rounded-lg">
                    {Object.entries(TRANSLATE_TO).map(([code, name]) => (
                      <option key={code} value={name} suppressHydrationWarning className="bg-slate-900">
                        {languageName(code, locale)}
                      </option>
                    ))}
                  </select>
                </label>
              )}
            </>
          )}
          <label className="flex items-center gap-2">
            {ui.form.spokenLanguage}
            <select value={spoken} onChange={(e) => setSpoken(e.target.value)} className="glass-input px-2 py-2 rounded-lg max-w-44">
              <option value="" className="bg-slate-900">
                {ui.form.autoDetect}
              </option>
              {SPOKEN.map((code) => (
                <option key={code} value={code} suppressHydrationWarning className="bg-slate-900">
                  {languageName(code, locale)}
                </option>
              ))}
            </select>
          </label>
        </div>

        <button type="button" onClick={start} disabled={busy || recorder.recording} className="mt-5 w-full px-8 py-4 rounded-2xl btn-primary-gradient text-base font-bold disabled:opacity-50">
          {busy ? ui.form.working : ui.form.start}
        </button>

        {error && (
          <Problem text={error}>
            {canContinue && (
              <span className="block mt-3">
                <span className="block text-slate-200 mb-2">{ui.engine.offer}</span>
                <button type="button" onClick={() => runOnDevice(offer)} className="px-4 py-2 rounded-xl bg-emerald-500 text-slate-950 text-xs font-bold">
                  {ui.engine.offerButton}
                </button>
              </span>
            )}
          </Problem>
        )}
        {progress && <Progress text={progress} />}
        {step && (
          <Progress
            text={
              step.step === 'reading'
                ? ui.engine.reading
                : step.step === 'progress'
                  ? fill(ui.engine.progress, { n: step.percent })
                  : fill(step.forLanguage ? ui.engine.betterNeeded : ui.engine.downloading, { n: step.percent, size: MODELS.better.size })
            }
            percent={step.step === 'reading' ? undefined : step.percent}
          >
            <p className="text-center text-xs text-slate-400 mt-2">{ui.engine.keepOpen}</p>
            {step.step === 'progress' && step.lines.length > 0 && (
              <p dir="auto" className="mt-4 p-3 rounded-xl bg-slate-950/60 text-slate-300 max-h-40 overflow-y-auto">
                {step.lines.slice(-6).map((l) => l.text).join(' ')}
              </p>
            )}
          </Progress>
        )}
      </div>

      {result && (
        <div ref={resultRef} className="scroll-mt-20">
          {result.extrasMissing && <p className="mb-4 p-3 rounded-xl bg-amber-950/50 border border-amber-500/30 text-amber-200 text-sm">{ui.result.extrasMissing}</p>}
          {canContinue && !busy && (
            <p className="mb-4 flex flex-wrap items-center gap-3 text-sm text-slate-200">
              {ui.engine.offer}
              <button type="button" onClick={() => runOnDevice(offer)} className="px-4 py-2 rounded-xl bg-emerald-500 text-slate-950 text-xs font-bold">
                {ui.engine.offerButton}
              </button>
            </p>
          )}
          <ResultView key={result.item.id} item={result.item} source={result.source} highlight={tool.highlight} />
          {tool.kind === 'text' && !startWith && <AdSlot />}
        </div>
      )}
    </div>
  );
}
