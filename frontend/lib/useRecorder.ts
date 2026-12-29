import { useCallback, useEffect, useRef, useState } from 'react';

export type RecordProblem = 'microphone' | 'noTabAudio' | null;

/** Records the microphone, or a meeting tab together with the microphone. Nothing leaves the browser. */
export function useRecorder() {
  const [recording, setRecording] = useState(false);
  const [seconds, setSeconds] = useState(0);
  const [file, setFile] = useState<File | null>(null);
  const [problem, setProblem] = useState<RecordProblem>(null);
  const recorder = useRef<MediaRecorder | null>(null);
  const release = useRef<() => void>(() => {});

  const stop = useCallback(() => {
    if (recorder.current?.state !== 'inactive') recorder.current?.stop();
  }, []);

  const start = async (source: 'microphone' | 'meeting') => {
    setProblem(null);
    const streams: MediaStream[] = [];
    let context: AudioContext | undefined;
    let wakeLock: WakeLockSentinel | undefined = undefined;
    release.current = () => {
      streams.forEach((s) => s.getTracks().forEach((t) => t.stop()));
      context?.close().catch(() => {});
      wakeLock?.release().catch(() => {});
    };
    const microphone = () => navigator.mediaDevices.getUserMedia({ audio: true });

    let sound: MediaStream;
    if (source === 'microphone') {
      try {
        sound = await microphone();
        streams.push(sound);
      } catch {
        return setProblem('microphone');
      }
    } else {
      let screen: MediaStream;
      try {
        // Browsers only offer the sound of a tab together with its picture. The picture is not recorded.
        screen = await navigator.mediaDevices.getDisplayMedia({ video: true, audio: true, systemAudio: 'include' } as DisplayMediaStreamOptions);
      } catch {
        return; // the visitor closed the window
      }
      streams.push(screen);
      const voice = await microphone().catch(() => null);
      if (voice) streams.push(voice);
      const heard = streams.filter((s) => s.getAudioTracks().length > 0);
      if (!heard.length) {
        release.current();
        return setProblem('noTabAudio');
      }
      if (!screen.getAudioTracks().length) setProblem('noTabAudio');
      context = new AudioContext();
      const mix = context.createMediaStreamDestination();
      for (const s of heard) context.createMediaStreamSource(new MediaStream(s.getAudioTracks())).connect(mix);
      sound = mix.stream;
      screen.getTracks().forEach((t) => t.addEventListener('ended', stop)); // “Stop sharing” in the browser's own bar
    }

    // 48 kbit/s keeps about an hour of speech under the upload limit.
    const active = new MediaRecorder(sound, { audioBitsPerSecond: 48000 });
    const chunks: Blob[] = [];
    active.ondataavailable = (e) => e.data.size && chunks.push(e.data);
    active.onstop = () => {
      const type = active.mimeType || 'audio/webm'; // Safari records MP4, other browsers WebM
      setFile(new File(chunks, type.includes('mp4') ? 'recording.m4a' : 'recording.webm', { type }));
      setRecording(false);
      release.current();
    };
    recorder.current = active;
    active.start(1000);
    setFile(null);
    setSeconds(0);
    setRecording(true);
    wakeLock = await navigator.wakeLock?.request('screen').catch(() => undefined); // a phone that sleeps stops recording
  };

  useEffect(() => {
    if (!recording) return;
    const started = Date.now();
    const timer = setInterval(() => setSeconds(Math.round((Date.now() - started) / 1000)), 500);
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener('beforeunload', warn);
    return () => {
      clearInterval(timer);
      window.removeEventListener('beforeunload', warn);
    };
  }, [recording]);

  useEffect(
    () => () => {
      if (recorder.current) recorder.current.onstop = null;
      release.current();
    },
    [],
  );

  return { recording, seconds, file, problem, start, stop };
}
