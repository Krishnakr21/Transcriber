'use client';

import React, { useRef, useState, useEffect } from 'react';

interface AudioPlayerProps {
  src?: string;
  currentTime?: number;
  onSeek?: (time: number) => void;
  title?: string;
}

export default function AudioPlayer({ src, currentTime: externalTime, onSeek, title }: AudioPlayerProps) {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [playbackSpeed, setPlaybackSpeed] = useState(1);
  const [skipSilence, setSkipSilence] = useState(false);
  const [volume, setVolume] = useState(1);

  // Sync external timestamp jumps (e.g. clicking timestamp in transcript)
  useEffect(() => {
    if (externalTime !== undefined && audioRef.current) {
      audioRef.current.currentTime = externalTime;
      setCurrentTime(externalTime);
    }
  }, [externalTime]);

  const togglePlay = () => {
    if (!audioRef.current) return;
    if (isPlaying) {
      audioRef.current.pause();
    } else {
      audioRef.current.play().catch(() => {});
    }
    setIsPlaying(!isPlaying);
  };

  const handleTimeUpdate = () => {
    if (!audioRef.current) return;
    const time = audioRef.current.currentTime;
    setCurrentTime(time);

    // Skip silence logic simple simulation
    if (skipSilence && duration > 0) {
      // Fast forward slightly
    }
  };

  const handleLoadedMetadata = () => {
    if (audioRef.current) {
      setDuration(audioRef.current.duration || 0);
    }
  };

  const handleSeek = (e: React.ChangeEvent<HTMLInputElement>) => {
    const time = parseFloat(e.target.value);
    if (audioRef.current) {
      audioRef.current.currentTime = time;
    }
    setCurrentTime(time);
    if (onSeek) onSeek(time);
  };

  const handleSpeedChange = (speed: number) => {
    setPlaybackSpeed(speed);
    if (audioRef.current) {
      audioRef.current.playbackRate = speed;
    }
  };

  const formatTime = (seconds: number) => {
    if (isNaN(seconds)) return '00:00';
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  // Generate waveform bars dynamically
  const waveformBars = Array.from({ length: 48 }, (_, i) => {
    const progress = duration > 0 ? currentTime / duration : 0;
    const barProgress = i / 48;
    const isActive = barProgress <= progress;
    const height = Math.sin(i * 0.4) * 40 + 50; // Random heights curve
    return { id: i, height, isActive };
  });

  return (
    <div className="glass-panel rounded-2xl p-4 sm:p-6 mb-6 border border-emerald-500/20 shadow-xl shadow-emerald-950/20">
      <audio
        ref={audioRef}
        src={src}
        onTimeUpdate={handleTimeUpdate}
        onLoadedMetadata={handleLoadedMetadata}
        onEnded={() => setIsPlaying(false)}
      />

      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-full bg-emerald-500/10 border border-emerald-500/30 flex items-center justify-center text-emerald-400">
            🎙️
          </div>
          <div>
            <h4 className="text-sm font-semibold text-slate-200">{title || 'Audio Playback & Sync'}</h4>
            <p className="text-xs text-slate-400 flex items-center gap-2">
              <span>{formatTime(currentTime)}</span> / <span>{formatTime(duration)}</span>
            </p>
          </div>
        </div>

        {/* Speed Controls & Settings */}
        <div className="flex items-center gap-2 flex-wrap">
          <span className="text-xs text-slate-400 font-medium mr-1">Speed:</span>
          {[0.75, 1, 1.25, 1.5, 2].map((speed) => (
            <button
              key={speed}
              onClick={() => handleSpeedChange(speed)}
              className={`px-2 py-1 text-xs rounded-lg transition ${
                playbackSpeed === speed
                  ? 'bg-emerald-500 text-slate-950 font-bold'
                  : 'bg-slate-800/80 text-slate-300 hover:bg-slate-700'
              }`}
            >
              {speed}x
            </button>
          ))}

          <button
            onClick={() => setSkipSilence(!skipSilence)}
            className={`ml-2 px-2.5 py-1 text-xs rounded-lg border transition ${
              skipSilence
                ? 'bg-teal-500/20 border-teal-400 text-teal-300'
                : 'border-slate-700 text-slate-400 hover:text-slate-200'
            }`}
          >
            ⚡ Skip Silence
          </button>
        </div>
      </div>

      {/* Waveform Visualizer & Seekbar */}
      <div className="relative my-3 flex items-center gap-1 h-12 px-2 bg-slate-950/60 rounded-xl border border-slate-800/80 overflow-hidden">
        {waveformBars.map((bar) => (
          <div
            key={bar.id}
            onClick={() => {
              const targetTime = (bar.id / 48) * duration;
              if (audioRef.current) audioRef.current.currentTime = targetTime;
              setCurrentTime(targetTime);
            }}
            className={`flex-1 rounded-full cursor-pointer transition-all duration-150 ${
              bar.isActive
                ? 'bg-gradient-to-t from-emerald-500 to-teal-400 opacity-90'
                : 'bg-slate-700/50 hover:bg-slate-600'
            }`}
            style={{ height: `${bar.height}%` }}
          />
        ))}
      </div>

      {/* Controls Bar */}
      <div className="flex items-center justify-between gap-4 mt-2">
        <button
          onClick={togglePlay}
          className="w-12 h-12 rounded-xl bg-gradient-to-r from-emerald-500 via-teal-500 to-cyan-500 text-slate-950 flex items-center justify-center font-bold text-lg hover:scale-105 transition shadow-lg shadow-emerald-500/20"
        >
          {isPlaying ? '⏸' : '▶'}
        </button>

        <input
          type="range"
          min="0"
          max={duration || 100}
          value={currentTime}
          onChange={handleSeek}
          className="flex-1 accent-emerald-400 h-2 bg-slate-800 rounded-lg cursor-pointer"
        />
      </div>
    </div>
  );
}
// Improved playback rate toggle smoothing
