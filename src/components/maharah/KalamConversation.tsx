import React, { useEffect, useRef, useState } from 'react';
import { Keyboard, Loader2, Mic, MicOff, Send, Sparkles } from 'lucide-react';
import { DarsId, LevelId } from '../../types/elkpd';
import { ArabicAudioPlayer } from '../common/ArabicAudioPlayer';
import { ArabicKeyboard } from '../common/ArabicKeyboard';

export interface ChatTurn {
  role: 'ai' | 'student';
  text: string;
  hint?: string;
  feedback?: string;
  correction?: string;
}

interface KalamConversationProps {
  darsId: DarsId;
  level: LevelId;
  studentName: string;
  initialPromptArabic: string;
  starterArabic?: string;
  mode: 'practice' | 'evaluation';
  taskPrompt?: string;
  savedTranscript?: string;
  onTranscriptUpdate?: (transcript: string, hasAudio: boolean, audioBase64?: string, audioMime?: string) => void;
}

export const KalamConversation: React.FC<KalamConversationProps> = ({
  darsId,
  level,
  studentName,
  initialPromptArabic,
  starterArabic,
  mode,
  taskPrompt,
  savedTranscript,
  onTranscriptUpdate,
}) => {
  const [turns, setTurns] = useState<ChatTurn[]>([
    {
      role: 'ai',
      text: initialPromptArabic,
      hint: starterArabic ? `Contoh awalan: ${starterArabic}` : undefined,
    },
  ]);
  const [inputText, setInputText] = useState(savedTranscript || '');
  const [sending, setSending] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const [showKeyboard, setShowKeyboard] = useState(false);
  const [micStatus, setMicStatus] = useState<string>('');
  const [hasRecordedAudio, setHasRecordedAudio] = useState(false);
  const [lastAudioBase64, setLastAudioBase64] = useState<string | undefined>(undefined);
  const [lastAudioMime, setLastAudioMime] = useState<string | undefined>(undefined);

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const recognitionRef = useRef<any>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);

  useEffect(() => {
    setTurns([
      {
        role: 'ai',
        text: initialPromptArabic,
        hint: starterArabic ? `Contoh awalan: ${starterArabic}` : undefined,
      },
    ]);
    setInputText(savedTranscript || '');
    setHasRecordedAudio(false);
    setLastAudioBase64(undefined);
    setLastAudioMime(undefined);
  }, [initialPromptArabic, starterArabic, darsId, level]);

  const stopRecording = () => {
    setIsListening(false);
    if (recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch {
        // ignore
      }
    }
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      try {
        mediaRecorderRef.current.stop();
      } catch {
        // ignore
      }
    }
  };

  const startVoiceInput = async () => {
    setMicStatus('');
    if (isListening) {
      stopRecording();
      return;
    }

    // Start MediaRecorder if available so real audio is captured
    if (navigator.mediaDevices && navigator.mediaDevices.getUserMedia) {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        const recorder = new MediaRecorder(stream);
        chunksRef.current = [];
        recorder.ondataavailable = (e) => {
          if (e.data.size > 0) chunksRef.current.push(e.data);
        };
        recorder.onstop = async () => {
          stream.getTracks().forEach((t) => t.stop());
          const blob = new Blob(chunksRef.current, { type: recorder.mimeType || 'audio/webm' });
          if (blob.size > 200) {
            const reader = new FileReader();
            reader.onloadend = () => {
              const res = String(reader.result || '');
              const base64 = res.split(',')[1];
              if (base64) {
                setHasRecordedAudio(true);
                setLastAudioBase64(base64);
                setLastAudioMime(blob.type || 'audio/webm');
              }
            };
            reader.readAsDataURL(blob);
          }
        };
        mediaRecorderRef.current = recorder;
        recorder.start();
      } catch {
        setMicStatus('Mikrofon tidak diizinkan atau tidak tersedia. Gunakan input ketik di bawah.');
      }
    }

    // Start Web Speech Recognition (Arabic)
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const win = window as any;
    const SpeechRec = win.SpeechRecognition || win.webkitSpeechRecognition;
    if (SpeechRec) {
      const rec = new SpeechRec();
      rec.lang = 'ar-SA';
      rec.interimResults = false;
      rec.maxAlternatives = 1;
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      rec.onresult = (event: any) => {
        const transcript = event.results?.[0]?.[0]?.transcript || '';
        if (transcript) {
          setInputText((prev) => (prev ? `${prev} ${transcript}` : transcript));
        }
      };
      rec.onerror = () => {
        setMicStatus('Pengenalan suara otomatis belum menangkap ucapan. Kamu bisa mengetik jawaban Arab di kotak teks.');
        setIsListening(false);
      };
      rec.onend = () => {
        setIsListening(false);
        if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
          try {
            mediaRecorderRef.current.stop();
          } catch {
            // ignore
          }
        }
      };
      recognitionRef.current = rec;
      setIsListening(true);
      rec.start();
    } else {
      setMicStatus('Speech-to-text browser tidak tersedia. Silakan ketik jawaban atau rekam audio.');
    }
  };

  const handleSend = async () => {
    const message = inputText.trim();
    if (!message || sending) return;

    const studentTurn: ChatTurn = { role: 'student', text: message };
    const nextTurns = [...turns, studentTurn];
    setTurns(nextTurns);
    setInputText('');
    setSending(true);

    const allStudentText = nextTurns
      .filter((t) => t.role === 'student')
      .map((t) => t.text)
      .join(' | ');

    if (onTranscriptUpdate) {
      onTranscriptUpdate(allStudentText, hasRecordedAudio, lastAudioBase64, lastAudioMime);
    }

    try {
      const res = await fetch('/api/kalam/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          darsId,
          level,
          studentName,
          history: nextTurns.map((t) => ({ role: t.role, text: t.text })),
          userMessage: message,
          taskPrompt: taskPrompt || initialPromptArabic,
          turnCount: nextTurns.filter((t) => t.role === 'student').length,
          mode,
        }),
      });

      if (!res.ok) {
        const errData = await res.json().catch(() => ({}));
        throw new Error(errData.error || 'Gagal mendapatkan respons teman bicara AI.');
      }

      const data = await res.json();
      setTurns((prev) => [
        ...prev,
        {
          role: 'ai',
          text: data.aiArabic || 'مُمْتَازٌ! وَاصِلْ.',
          hint: data.aiIndonesianHint || '',
          feedback: data.feedbackIndonesian || '',
          correction: data.correctionArabic || '',
        },
      ]);
    } catch (err) {
      setTurns((prev) => [
        ...prev,
        {
          role: 'ai',
          text: 'أَحْسَنْتَ! حَاوِلْ مَرَّةً أُخْرَى بِجُمْلَةٍ وَاضِحَةٍ.',
          feedback: err instanceof Error ? err.message : 'Koneksi AI sedang sibuk.',
        },
      ]);
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="bg-white border border-amber-200 rounded-3xl overflow-hidden shadow-xs">
      {/* Header */}
      <div className="px-5 py-4 bg-gradient-to-r from-amber-50 to-sky-50 border-b border-amber-100 flex items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <img
            src="/src/assets/images/student_avatar_boy_1797511137291.jpg"
            alt="Partner Dialog AI"
            referrerPolicy="no-referrer"
            className="w-10 h-10 rounded-full object-cover border-2 border-white shadow-xs"
          />
          <div>
            <p className="text-sm font-extrabold text-slate-900">Teman Dialog Bahasa Arab (Hiwar AI)</p>
            <p className="text-xs text-slate-600">
              Level {level.toUpperCase()} · Bicara dengan mikrofon atau ketik jawaban Arabmu
            </p>
          </div>
        </div>
        <Sparkles className="w-5 h-5 text-amber-500 shrink-0" aria-hidden="true" />
      </div>

      {/* Chat Messages */}
      <div className="p-5 space-y-4 max-h-[26rem] overflow-y-auto bg-slate-50/40">
        {turns.map((turn, idx) => (
          <div key={idx} className={`flex flex-col ${turn.role === 'student' ? 'items-end' : 'items-start'}`}>
            <div
              className={`max-w-[88%] rounded-2xl p-4 space-y-2 shadow-2xs ${
                turn.role === 'student'
                  ? 'bg-sky-600 text-white'
                  : 'bg-white border border-amber-200 text-slate-900'
              }`}
            >
              <div className="flex items-center justify-between gap-3">
                <span className={`text-xs font-bold ${turn.role === 'student' ? 'text-sky-100' : 'text-amber-800'}`}>
                  {turn.role === 'student' ? studentName : 'Mu‘allim AI'}
                </span>
                {turn.role === 'ai' && <ArabicAudioPlayer text={turn.text} label="Ulangi" compact />}
              </div>

              <p className="font-arabic-display text-xl font-bold leading-relaxed text-right">{turn.text}</p>

              {turn.correction && (
                <div className="rounded-xl bg-emerald-50 border border-emerald-200 p-2.5 text-right">
                  <p className="text-xs font-bold text-emerald-800 text-left">Contoh kalimat yang lebih tepat:</p>
                  <p className="font-arabic text-lg font-bold text-emerald-950">{turn.correction}</p>
                </div>
              )}

              {turn.feedback && (
                <p className={`text-xs leading-relaxed ${turn.role === 'student' ? 'text-sky-100' : 'text-slate-600'}`}>
                  {turn.feedback}
                </p>
              )}

              {turn.hint && (
                <p className="text-xs font-medium text-amber-800 bg-amber-50 px-2.5 py-1.5 rounded-lg">
                  {turn.hint}
                </p>
              )}
            </div>
          </div>
        ))}
        {sending && (
          <div className="flex items-center gap-2 text-xs text-slate-500">
            <Loader2 className="w-4 h-4 animate-spin text-amber-600" />
            <span>Teman dialog sedang menyimak jawabanmu...</span>
          </div>
        )}
      </div>

      {/* Controls */}
      <div className="p-4 border-t border-slate-200 bg-white space-y-3">
        {micStatus && <p className="text-xs text-amber-800 bg-amber-50 px-3 py-2 rounded-xl">{micStatus}</p>}

        <div className="flex flex-col sm:flex-row gap-2">
          <button
            type="button"
            onClick={startVoiceInput}
            className={`inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl font-bold text-xs transition-colors cursor-pointer whitespace-nowrap ${
              isListening
                ? 'bg-rose-600 text-white hover:bg-rose-700'
                : 'bg-amber-100 text-amber-900 hover:bg-amber-200'
            }`}
          >
            {isListening ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
            <span>{isListening ? 'Berhenti Bicara' : 'Jawab Pakai Suara'}</span>
          </button>

          <input
            type="text"
            dir="rtl"
            value={inputText}
            onChange={(e) => setInputText(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                handleSend();
              }
            }}
            placeholder="اُكْتُبْ جَوَابَكَ هُنَا..."
            className="flex-1 px-4 py-2.5 rounded-xl border border-slate-300 focus:border-sky-500 outline-none font-arabic text-lg text-right"
          />

          <button
            type="button"
            onClick={() => setShowKeyboard((s) => !s)}
            className="inline-flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold cursor-pointer whitespace-nowrap"
          >
            <Keyboard className="w-4 h-4" />
            <span>Keyboard Arab</span>
          </button>

          <button
            type="button"
            onClick={handleSend}
            disabled={sending || !inputText.trim()}
            className="inline-flex items-center justify-center gap-1.5 px-5 py-2.5 rounded-xl bg-sky-600 hover:bg-sky-700 text-white text-xs font-bold cursor-pointer disabled:opacity-50 whitespace-nowrap"
          >
            <Send className="w-4 h-4" />
            <span>Kirim</span>
          </button>
        </div>

        {showKeyboard && (
          <ArabicKeyboard
            onInsert={(ch) => setInputText((prev) => prev + ch)}
            onBackspace={() => setInputText((prev) => prev.slice(0, -1))}
          />
        )}
      </div>
    </div>
  );
};
