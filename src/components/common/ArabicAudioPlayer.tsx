import React, { useEffect, useRef, useState } from 'react';
import { Loader2, Pause, Play, RotateCcw, Volume2 } from 'lucide-react';

// Session cache for generated TTS WAV URLs to keep replay instantaneous
const audioUrlCache = new Map<string, string>();

interface ArabicAudioPlayerProps {
  text: string;
  label?: string;
  compact?: boolean;
  styleHint?: string;
}

export const ArabicAudioPlayer: React.FC<ArabicAudioPlayerProps> = ({
  text,
  label = 'Dengarkan Audio',
  compact = false,
  styleHint,
}) => {
  const [status, setStatus] = useState<'idle' | 'loading' | 'playing' | 'paused' | 'error'>('idle');
  const [speed, setSpeed] = useState<number>(1);
  const [errorNote, setErrorNote] = useState<string>('');
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const usingSpeechSynthRef = useRef(false);

  useEffect(() => {
    return () => {
      if (audioRef.current) {
        audioRef.current.pause();
      }
      if (usingSpeechSynthRef.current && typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, [text]);

  const playWithSpeechSynth = (rate: number) => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
      setStatus('error');
      setErrorNote('Perangkat tidak mendukung pemutar suara otomatis.');
      return;
    }
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = 'ar-SA';
    utterance.rate = rate;
    const voices = window.speechSynthesis.getVoices();
    const arabicVoice = voices.find((v) => v.lang.toLowerCase().startsWith('ar'));
    if (arabicVoice) utterance.voice = arabicVoice;

    utterance.onstart = () => {
      usingSpeechSynthRef.current = true;
      setStatus('playing');
    };
    utterance.onend = () => {
      usingSpeechSynthRef.current = false;
      setStatus('idle');
    };
    utterance.onerror = () => {
      usingSpeechSynthRef.current = false;
      setStatus('error');
      setErrorNote('Audio cadangan tidak tersedia pada browser ini.');
    };
    window.speechSynthesis.speak(utterance);
  };

  const fetchAndPlay = async (restart = false) => {
    setErrorNote('');

    if (status === 'playing' && !restart) {
      if (audioRef.current) {
        audioRef.current.pause();
        setStatus('paused');
      } else if (usingSpeechSynthRef.current && 'speechSynthesis' in window) {
        window.speechSynthesis.pause();
        setStatus('paused');
      }
      return;
    }

    if (status === 'paused' && !restart) {
      if (audioRef.current) {
        audioRef.current.playbackRate = speed;
        await audioRef.current.play();
        setStatus('playing');
        return;
      }
      if (usingSpeechSynthRef.current && 'speechSynthesis' in window) {
        window.speechSynthesis.resume();
        setStatus('playing');
        return;
      }
    }

    const cacheKey = text.trim();
    let url = audioUrlCache.get(cacheKey);

    if (!url) {
      setStatus('loading');
      try {
        const res = await fetch('/api/tts', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ text: cacheKey, style: styleHint }),
        });
        if (!res.ok) throw new Error('TTS unavailable');
        const data = await res.json();
        if (!data.audioBase64) throw new Error('No audio returned');
        const binary = atob(data.audioBase64);
        const bytes = new Uint8Array(binary.length);
        for (let i = 0; i < binary.length; i++) {
          bytes[i] = binary.charCodeAt(i);
        }
        const blob = new Blob([bytes], { type: data.mimeType || 'audio/wav' });
        url = URL.createObjectURL(blob);
        audioUrlCache.set(cacheKey, url);
      } catch {
        // Fallback smoothly to Web Speech API
        playWithSpeechSynth(speed);
        return;
      }
    }

    try {
      if (audioRef.current) {
        audioRef.current.pause();
      }
      const el = new Audio(url);
      el.playbackRate = speed;
      el.onended = () => setStatus('idle');
      el.onerror = () => playWithSpeechSynth(speed);
      audioRef.current = el;
      await el.play();
      setStatus('playing');
    } catch {
      playWithSpeechSynth(speed);
    }
  };

  const handleSpeedChange = (nextSpeed: number) => {
    setSpeed(nextSpeed);
    if (audioRef.current) {
      audioRef.current.playbackRate = nextSpeed;
    }
  };

  if (compact) {
    return (
      <div className="inline-flex items-center gap-1.5">
        <button
          type="button"
          onClick={() => fetchAndPlay(false)}
          title={label}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-sky-100 hover:bg-sky-200 text-sky-900 font-medium text-xs transition-colors cursor-pointer whitespace-nowrap"
        >
          {status === 'loading' ? (
            <Loader2 className="w-3.5 h-3.5 animate-spin" />
          ) : status === 'playing' ? (
            <Pause className="w-3.5 h-3.5" />
          ) : (
            <Volume2 className="w-3.5 h-3.5" />
          )}
          <span>{status === 'playing' ? 'Jeda' : label}</span>
        </button>
        <button
          type="button"
          onClick={() => fetchAndPlay(true)}
          title="Putar Ulang"
          className="p-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 transition-colors cursor-pointer"
        >
          <RotateCcw className="w-3.5 h-3.5" />
        </button>
      </div>
    );
  }

  return (
    <div className="bg-white border border-sky-200 rounded-2xl p-3.5 shadow-xs space-y-2">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => fetchAndPlay(false)}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-sky-600 hover:bg-sky-700 text-white font-semibold text-sm transition-colors cursor-pointer whitespace-nowrap"
          >
            {status === 'loading' ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : status === 'playing' ? (
              <Pause className="w-4 h-4" />
            ) : (
              <Play className="w-4 h-4" />
            )}
            <span>
              {status === 'loading'
                ? 'Menyiapkan Audio...'
                : status === 'playing'
                ? 'Jeda Audio'
                : status === 'paused'
                ? 'Lanjutkan'
                : label}
            </span>
          </button>

          <button
            type="button"
            onClick={() => fetchAndPlay(true)}
            title="Putar ulang dari awal"
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-medium text-xs transition-colors cursor-pointer whitespace-nowrap"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Ulangi</span>
          </button>
        </div>

        <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-xl">
          {[0.75, 1, 1.25].map((rate) => (
            <button
              key={rate}
              type="button"
              onClick={() => handleSpeedChange(rate)}
              className={`px-2.5 py-1 rounded-lg text-xs font-semibold tabular-nums transition-colors cursor-pointer ${
                speed === rate ? 'bg-white text-sky-800 shadow-xs' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {rate}x
            </button>
          ))}
        </div>
      </div>

      {errorNote && <p className="text-xs text-amber-700">{errorNote}</p>}
    </div>
  );
};
