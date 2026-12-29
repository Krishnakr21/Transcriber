'use client';

import { type RefObject, useEffect, useRef, useState } from 'react';

interface MediaPlayerProps {
  file?: Blob & { name?: string };
  link?: string;
  seek?: { time: number };
}

export function youtubeId(link: string): string | null {
  return link.match(/(?:youtu\.be\/|[?&]v=|\/(?:shorts|live|embed)\/)([A-Za-z0-9_-]{11})(?![A-Za-z0-9_-])/)?.[1] ?? null;
}

/** Plays the YouTube video or the visitor's own file, and jumps when a time is clicked. */
export default function MediaPlayer({ file, link, seek }: MediaPlayerProps) {
  const mediaRef = useRef<HTMLVideoElement | null>(null);
  const [src, setSrc] = useState('');

  useEffect(() => {
    if (!file) return;
    const url = URL.createObjectURL(file);
    // eslint-disable-next-line react-hooks/set-state-in-effect -- the address must be released with this effect
    setSrc(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);

  useEffect(() => {
    if (!seek || !mediaRef.current) return;
    mediaRef.current.currentTime = seek.time;
    mediaRef.current.play().catch(() => {});
  }, [seek]);

  const id = link ? youtubeId(link) : null;
  if (id) {
    const start = seek ? `?start=${Math.floor(seek.time)}&autoplay=1` : '';
    return (
      <iframe
        key={seek ? `${seek.time}` : 'start'}
        src={`https://www.youtube-nocookie.com/embed/${id}${start}`}
        title="YouTube video"
        allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
        className="w-full max-w-2xl mx-auto aspect-video rounded-2xl border border-slate-800 mb-6"
      />
    );
  }
  if (!file || !src) return null;

  if (file.type.startsWith('video/') && !file.name?.startsWith('recording.')) {
    return <video ref={mediaRef} src={src} controls className="w-full max-w-2xl mx-auto rounded-2xl border border-slate-800 mb-6" />;
  }
  return <audio ref={mediaRef as RefObject<HTMLAudioElement | null>} src={src} controls className="w-full mb-6" />;
}
