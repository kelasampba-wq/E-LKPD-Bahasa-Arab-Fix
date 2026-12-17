import express from 'express';
import crypto from 'node:crypto';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';
import { GoogleGenAI } from '@google/genai';
import { createServer as createViteServer } from 'vite';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = 3000;

// Shared Gemini clients (server-side only)
const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
});

const audioAi = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  apiVersion: 'v1beta',
  httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
});

// Server-side teacher credential verification (never exposed in frontend)
const SESSION_SECRET = process.env.SESSION_SECRET || crypto.randomBytes(32).toString('hex');
const DEMO_SALT = 'elkpd-mts-vii-demo-salt';
// Precomputed scrypt hash for initial demo password '123'
const DEMO_PASSWORD_SCRYPT_HEX = crypto.scryptSync('123', DEMO_SALT, 64).toString('hex');

function verifyTeacherCredentials(username: string, password: string): { valid: boolean; isDemo: boolean } {
  const configuredUser = process.env.TEACHER_USERNAME || 'guru';
  const configuredPass = process.env.TEACHER_PASSWORD;

  if (username !== configuredUser) {
    return { valid: false, isDemo: false };
  }

  if (configuredPass && configuredPass.length > 0) {
    const a = Buffer.from(password, 'utf8');
    const b = Buffer.from(configuredPass, 'utf8');
    if (a.length !== b.length) return { valid: false, isDemo: false };
    return { valid: crypto.timingSafeEqual(a, b), isDemo: false };
  }

  const candidate = crypto.scryptSync(password, DEMO_SALT, 64);
  const expected = Buffer.from(DEMO_PASSWORD_SCRYPT_HEX, 'hex');
  return { valid: crypto.timingSafeEqual(candidate, expected), isDemo: true };
}

function createTeacherToken(username: string): string {
  const payload = Buffer.from(
    JSON.stringify({
      sub: username,
      role: 'teacher',
      exp: Date.now() + 1000 * 60 * 60 * 8,
    })
  ).toString('base64url');
  const sig = crypto.createHmac('sha256', SESSION_SECRET).update(payload).digest('base64url');
  return `${payload}.${sig}`;
}

function verifyTeacherToken(token: string): { sub: string; role: string } | null {
  try {
    const parts = token.split('.');
    if (parts.length !== 2) return null;
    const [payload, sig] = parts;
    const expectedSig = crypto.createHmac('sha256', SESSION_SECRET).update(payload).digest('base64url');
    const a = Buffer.from(sig);
    const b = Buffer.from(expectedSig);
    if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;
    const decoded = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8'));
    if (!decoded || decoded.role !== 'teacher' || typeof decoded.exp !== 'number' || decoded.exp < Date.now()) {
      return null;
    }
    return { sub: String(decoded.sub), role: 'teacher' };
  } catch {
    return null;
  }
}

const DARS_CONTEXT: Record<number, string> = {
  1: 'الدَّرْسُ الأَوَّلُ: التَّعَارُفُ (Perkenalan: nama الاسم, alamat العنوان, hobi الهواية, sekolah المدرسة, salam taaruf)',
  2: 'الدَّرْسُ الثَّانِي: الأَدَوَاتُ الْمَدْرَسِيَّةُ وَمَرَافِقُ الْمَدْرَسَةِ (Peralatan dan fasilitas sekolah: القلم, الكتاب, المسطرة, الممحاة, الفصل, المكتبة, المسجد, المعمل)',
  3: 'الدَّرْسُ الثَّالِثُ: يَوْمِيَّاتُنَا (Kegiatan sehari-hari: الاستيقاظ, الصلاة, الدراسة, القراءة, الكتابة, اللعب, النوم)',
};

const LEVEL_GUIDANCE: Record<string, string> = {
  low: 'Level LOW (Pemula): Gunakan bahasa Arab sangat sederhana, kalimat pendek (3-6 kata), WAJIB sertakan harakat lengkap pada semua kata Arab. Jika siswa salah atau bingung, beri koreksi lembut dalam bahasa Indonesia singkat dan berikan 1 contoh jawaban Arab berharakat.',
  middle: 'Level MIDDLE (Menengah): Gunakan dialog situasional dengan kalimat lengkap berstruktur bervariasi, beri harakat pada kata penting. Arahkan siswa menjawab dengan kalimat lengkap, beri saran perbaikan kosakata/struktur secara singkat dan ramah.',
  high: 'Level HIGH (Mahir): Gunakan dialog komunikatif aktif yang menuntut siswa mengembangkan jawaban lengkap dan menjelaskan alasan (لِمَاذَا، كَيْفَ). Berikan evaluasi mendetail atas ketepatan bahasa, kekayaan kosakata, kaidah, dan kelancaran.',
};

async function startServer() {
  const app = express();
  app.set('trust proxy', 1);
  app.use(express.json({ limit: '10mb' }));

  // Health check
  app.get('/api/health', (_req, res) => {
    res.json({ ok: true });
  });

  // Teacher Login (backend verified)
  app.post('/api/teacher/login', (req, res) => {
    const { username, password } = req.body ?? {};
    if (typeof username !== 'string' || typeof password !== 'string') {
      res.status(400).json({ error: 'Username dan password harus diisi.' });
      return;
    }
    const check = verifyTeacherCredentials(username.trim(), password);
    if (!check.valid) {
      res.status(401).json({ error: 'Username atau password guru tidak sesuai.' });
      return;
    }
    const token = createTeacherToken(username.trim());
    res.json({ token, username: username.trim(), isDemoCredential: check.isDemo });
  });

  app.get('/api/teacher/me', (req, res) => {
    const authHeader = req.headers.authorization || '';
    const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7) : '';
    const session = verifyTeacherToken(token);
    if (!session) {
      res.status(401).json({ authenticated: false });
      return;
    }
    res.json({ authenticated: true, username: session.sub, role: session.role });
  });

  // Arabic Text-to-Speech via Gemini TTS
  app.post('/api/tts', async (req, res) => {
    try {
      const { text, style, voice } = req.body ?? {};
      if (typeof text !== 'string' || !text.trim() || text.length > 1500) {
        res.status(400).json({ error: 'Teks bahasa Arab tidak valid.' });
        return;
      }
      if (!process.env.GEMINI_API_KEY) {
        res.status(503).json({ error: 'Layanan audio Gemini belum dikonfigurasi.' });
        return;
      }

      const selectedVoice = ['Kore', 'Puck', 'Charon', 'Fenrir', 'Zephyr'].includes(voice) ? voice : 'Kore';
      const interaction = await audioAi.interactions.create({
        model: 'gemini-3.8-flash-lite-tts',
        input: [
          {
            type: 'text',
            text: text.trim(),
            annotations: [
              {
                type: 'speech_metadata',
                style:
                  typeof style === 'string' && style.trim()
                    ? style.trim()
                    : 'Clear, warm, well-paced Modern Standard Arabic (Fusha) teacher voice with accurate harakat pronunciation for grade 7 students',
              },
            ],
          },
        ],
        response_format: { type: 'audio' },
        generation_config: {
          speech_config: [{ voice: selectedVoice }],
        },
        store: false,
      });

      const audio = interaction.output_audio;
      if (!audio?.data) {
        res.status(502).json({ error: 'Audio tidak dihasilkan oleh layanan TTS.' });
        return;
      }

      res.json({
        audioBase64: audio.data,
        mimeType: audio.mime_type || 'audio/wav',
      });
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Gagal menghasilkan audio.';
      console.error('TTS error:', message);
      res.status(500).json({ error: message });
    }
  });

  // AI Kalam Conversation Partner
  app.post('/api/kalam/chat', async (req, res) => {
    try {
      const {
        darsId = 1,
        level = 'low',
        studentName = 'الطالب',
        history = [],
        userMessage = '',
        taskPrompt = '',
        turnCount = 1,
        mode = 'practice',
      } = req.body ?? {};

      if (typeof userMessage !== 'string' || !userMessage.trim()) {
        res.status(400).json({ error: 'Jawaban siswa tidak boleh kosong.' });
        return;
      }
      if (!process.env.GEMINI_API_KEY) {
        res.status(503).json({ error: 'GEMINI_API_KEY belum tersedia di server.' });
        return;
      }

      const darsDesc = DARS_CONTEXT[Number(darsId)] || DARS_CONTEXT[1];
      const levelDesc = LEVEL_GUIDANCE[String(level)] || LEVEL_GUIDANCE.low;

      const historyText = Array.isArray(history)
        ? history
            .slice(-8)
            .map((m: { role?: string; text?: string }) => `${m.role === 'ai' ? 'Muallim' : 'Siswa'}: ${String(m.text || '')}`)
            .join('\n')
        : '';

      const systemInstruction = `Kamu adalah guru bahasa Arab MTs kelas VII yang ramah, sabar, dan komunikatif bernama Ustaz/Ustazah AI.
Topik: ${darsDesc}
Tingkat Kemampuan: ${levelDesc}
Mode: ${mode === 'evaluation' ? 'Evaluasi Tugas Hiwar (2-3 giliran bicara lalu simpulkan)' : 'Latihan Hiwar Interaktif'}.
Tugas saat ini: ${String(taskPrompt || darsDesc)}
Nama siswa: ${String(studentName)}
Giliran ke: ${Number(turnCount)}

Aturan respons:
1. Selalu tanggapi isi jawaban siswa secara kontekstual dalam bahasa Arab yang sesuai levelnya (gunakan harakat yang jelas).
2. Jika siswa masih menggunakan kata terpisah/kurang tepat atau menulis tercampur bahasa Indonesia, berikan koreksi sederhana (correctionArabic) dan contoh kalimat yang benar dalam bahasa Indonesia singkat di feedbackIndonesian.
3. Ajukan 1 pertanyaan lanjutan yang relevan dalam bahasa Arab (kecuali jika giliran >= 3 pada mode evaluasi, maka tutup dengan kalimat apresiasi Arab dan set taskCompleted: true).
4. Jangan menyinggung nama sistem/API apapun.`;

      const prompt = `Riwayat dialog sebelumnya:\n${historyText || '(Awal percakapan)'}\n\nJawaban terbaru siswa: "${userMessage.trim()}"\n\nBerikan respons terstruktur JSON.`;

      const interaction = await ai.interactions.create({
        model: 'gemini-4-hydrogen',
        input: prompt,
        system_instruction: systemInstruction,
        generation_config: { thinking_level: 'low' },
        store: false,
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: {
            type: 'object',
            properties: {
              aiArabic: { type: 'string', description: 'Respons dan pertanyaan lanjutan guru dalam bahasa Arab berharakat.' },
              aiIndonesianHint: { type: 'string', description: 'Petunjuk singkat dalam bahasa Indonesia jika siswa perlu bantuan (khususnya level Low).' },
              feedbackIndonesian: { type: 'string', description: 'Umpan balik edukatif singkat tentang ketepatan jawaban, kosakata, dan struktur.' },
              correctionArabic: { type: 'string', description: 'Contoh kalimat Arab yang lebih tepat jika perlu perbaikan, atau string kosong jika sudah tepat.' },
              isCorrect: { type: 'boolean', description: 'Apakah jawaban siswa sudah sesuai konteks.' },
              taskCompleted: { type: 'boolean', description: 'True jika dialog evaluasi sudah cukup (biasanya setelah 2-3 respons siswa).' },
            },
            required: ['aiArabic', 'aiIndonesianHint', 'feedbackIndonesian', 'correctionArabic', 'isCorrect', 'taskCompleted'],
          },
        },
      });

      const raw = interaction.output_text?.trim() || '{}';
      const parsed = JSON.parse(raw);
      res.json(parsed);
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Gagal memproses percakapan AI Kalam.';
      console.error('Kalam chat error:', message);
      res.status(500).json({ error: message });
    }
  });

  // AI Kalam Task Evaluation (Rubric: Ketepatan 30%, Mufradat 25%, Struktur 25%, Pelafalan/Kelancaran 20%)
  app.post('/api/kalam/evaluate', async (req, res) => {
    try {
      const {
        darsId = 1,
        level = 'low',
        taskPrompt = '',
        transcriptLines = [],
        audioBase64,
        audioMimeType,
        hasAudioRecording = false,
      } = req.body ?? {};

      if (!process.env.GEMINI_API_KEY) {
        res.status(503).json({ error: 'GEMINI_API_KEY belum tersedia di server.' });
        return;
      }

      let audioTranscription = '';
      if (typeof audioBase64 === 'string' && audioBase64.length > 50 && typeof audioMimeType === 'string') {
        try {
          const trans = await audioAi.interactions.create({
            model: 'gemini-3.5-transcribe',
            input: [
              { type: 'audio', data: audioBase64, mime_type: audioMimeType },
              { type: 'text', text: 'Transkripsikan ucapan bahasa Arab siswa ini apa adanya.' },
            ],
            store: false,
          });
          audioTranscription = trans.output_text?.trim() || '';
        } catch (transErr) {
          console.warn('Audio transcription fallback:', transErr);
        }
      }

      const combinedTranscript = [
        ...(Array.isArray(transcriptLines) ? transcriptLines.map(String) : []),
        ...(audioTranscription ? [`[Transkrip Audio]: ${audioTranscription}`] : []),
      ]
        .filter(Boolean)
        .join('\n');

      if (!combinedTranscript.trim()) {
        res.status(400).json({ error: 'Belum ada jawaban kalam yang dapat dinilai.' });
        return;
      }

      const darsDesc = DARS_CONTEXT[Number(darsId)] || DARS_CONTEXT[1];
      const levelDesc = LEVEL_GUIDANCE[String(level)] || LEVEL_GUIDANCE.low;

      // Critical pedagogical rule: Do NOT score pronunciation from STT text alone!
      const canAssessPronunciation = Boolean(hasAudioRecording && audioTranscription);

      const prompt = `Evaluasi tugas Maharah Kalam siswa kelas VII MTs berikut.
Topik: ${darsDesc}
Level: ${levelDesc}
Instruksi Tugas: ${String(taskPrompt)}
Jawaban/Transkrip Siswa:
${combinedTranscript}

Rubrik Penilaian (Total maksimal 50 poin untuk 1 tugas):
1. Ketepatan jawaban (30% -> maks 15 poin)
2. Penggunaan mufradat (25% -> maks 12.5 poin)
3. Ketepatan struktur kalimat (25% -> maks 12.5 poin)
4. Pelafalan & kelancaran (20% -> maks 10 poin): ${
        canAssessPronunciation
          ? 'Audio rekaman tersedia, nilai kelancaran/kejelasan secara konservatif dan tetap tandai untuk verifikasi guru.'
          : 'PENTING: Kualitas audio pelafalan tidak dapat dinilai hanya dari teks hasil speech recognition/ketikan. Berikan nilai pelafalan netral sementara (misal 6) dan tandai agar diperiksa guru!'
      }

Berikan penilaian awal yang adil dan umpan balik membangun dalam bahasa Indonesia.`;

      const interaction = await ai.interactions.create({
        model: 'gemini-4-hydrogen',
        input: prompt,
        generation_config: { thinking_level: 'low' },
        store: false,
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: {
            type: 'object',
            properties: {
              accuracyScore: { type: 'number', description: 'Skor ketepatan jawaban 0 - 15' },
              vocabularyScore: { type: 'number', description: 'Skor mufradat 0 - 12.5' },
              structureScore: { type: 'number', description: 'Skor struktur 0 - 12.5' },
              fluencyScore: { type: 'number', description: 'Skor pelafalan/kelancaran sementara 0 - 10' },
              feedbackIndonesian: { type: 'string', description: 'Umpan balik dan saran perbaikan singkat dalam bahasa Indonesia.' },
              suggestedArabic: { type: 'string', description: 'Contoh pengucapan/kalimat Arab terbaik.' },
            },
            required: ['accuracyScore', 'vocabularyScore', 'structureScore', 'fluencyScore', 'feedbackIndonesian', 'suggestedArabic'],
          },
        },
      });

      const parsed = JSON.parse(interaction.output_text?.trim() || '{}');
      const accuracy = Math.min(15, Math.max(0, Number(parsed.accuracyScore || 0)));
      const vocab = Math.min(12.5, Math.max(0, Number(parsed.vocabularyScore || 0)));
      const structure = Math.min(12.5, Math.max(0, Number(parsed.structureScore || 0)));
      const fluency = canAssessPronunciation ? Math.min(10, Math.max(0, Number(parsed.fluencyScore || 0))) : Math.min(10, Math.max(0, Number(parsed.fluencyScore || 6)));
      const totalScore = Math.round((accuracy + vocab + structure + fluency) * 10) / 10;

      res.json({
        score: Math.min(50, Math.max(0, totalScore)),
        rubric: { accuracy, vocabulary: vocab, structure, fluency },
        feedbackIndonesian: String(parsed.feedbackIndonesian || ''),
        suggestedArabic: String(parsed.suggestedArabic || ''),
        audioTranscription,
        needsTeacherReview: true,
        pronunciationEvaluated: canAssessPronunciation,
      });
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Gagal mengevaluasi Kalam.';
      console.error('Kalam evaluate error:', message);
      res.status(500).json({ error: message });
    }
  });

  // AI Kitabah Evaluation (Rubric: Isi 30%, Kosakata 25%, Kaidah 25%, Susunan 20%)
  app.post('/api/kitabah/evaluate', async (req, res) => {
    try {
      const { darsId = 1, level = 'low', taskPrompt = '', studentText = '' } = req.body ?? {};
      if (typeof studentText !== 'string' || !studentText.trim()) {
        res.status(400).json({ error: 'Tulisan bahasa Arab tidak boleh kosong.' });
        return;
      }
      if (!process.env.GEMINI_API_KEY) {
        res.status(503).json({ error: 'GEMINI_API_KEY belum tersedia di server.' });
        return;
      }

      const darsDesc = DARS_CONTEXT[Number(darsId)] || DARS_CONTEXT[1];
      const levelDesc = LEVEL_GUIDANCE[String(level)] || LEVEL_GUIDANCE.low;

      const prompt = `Nilai tugas Maharah Kitabah (menulis bahasa Arab) siswa kelas VII MTs berikut.
Topik: ${darsDesc}
Level: ${levelDesc}
Instruksi Tugas: ${String(taskPrompt)}
Tulisan Siswa:
"${studentText.trim()}"

Rubrik Penilaian (Total maksimal 50 poin untuk 1 tugas):
1. Kesesuaian isi dengan gambar/perintah (30% -> maks 15 poin)
2. Ketepatan kosakata (25% -> maks 12.5 poin)
3. Ketepatan kaidah bahasa & penulisan huruf/harakat (25% -> maks 12.5 poin)
4. Susunan kalimat/paragraf (20% -> maks 10 poin)

Sesuaikan ketegasan penilaian dengan level (${String(level)}). Berikan umpan balik edukatif dalam bahasa Indonesia serta koreksi penulisan Arab yang tepat.`;

      const interaction = await ai.interactions.create({
        model: 'gemini-4-hydrogen',
        input: prompt,
        generation_config: { thinking_level: 'low' },
        store: false,
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: {
            type: 'object',
            properties: {
              contentScore: { type: 'number', description: 'Skor kesesuaian isi 0 - 15' },
              vocabularyScore: { type: 'number', description: 'Skor ketepatan kosakata 0 - 12.5' },
              grammarScore: { type: 'number', description: 'Skor kaidah bahasa 0 - 12.5' },
              structureScore: { type: 'number', description: 'Skor susunan kalimat 0 - 10' },
              feedbackIndonesian: { type: 'string', description: 'Catatan edukatif guru AI dalam bahasa Indonesia.' },
              correctedArabic: { type: 'string', description: 'Contoh penulisan bahasa Arab yang benar/diperbaiki.' },
            },
            required: ['contentScore', 'vocabularyScore', 'grammarScore', 'structureScore', 'feedbackIndonesian', 'correctedArabic'],
          },
        },
      });

      const parsed = JSON.parse(interaction.output_text?.trim() || '{}');
      const content = Math.min(15, Math.max(0, Number(parsed.contentScore || 0)));
      const vocabulary = Math.min(12.5, Math.max(0, Number(parsed.vocabularyScore || 0)));
      const grammar = Math.min(12.5, Math.max(0, Number(parsed.grammarScore || 0)));
      const structure = Math.min(10, Math.max(0, Number(parsed.structureScore || 0)));
      const totalScore = Math.min(50, Math.max(0, Math.round((content + vocabulary + grammar + structure) * 10) / 10));

      res.json({
        score: totalScore,
        rubric: { content, vocabulary, grammar, structure },
        feedbackIndonesian: String(parsed.feedbackIndonesian || ''),
        correctedArabic: String(parsed.correctedArabic || ''),
      });
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Gagal mengevaluasi Kitabah.';
      console.error('Kitabah evaluate error:', message);
      res.status(500).json({ error: message });
    }
  });

  // Vite middleware in development, static dist in production
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`E-LKPD Bahasa Arab server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
