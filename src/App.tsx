import { useEffect, useRef, useState } from 'react';
import { DataChartCanvas } from './components/DataChartCanvas';
import { MascotGuide } from './components/MascotGuide';
import { SimpleMachineLab } from './components/SimpleMachineLab';
import { VirtualLabCanvas } from './components/VirtualLabCanvas';
import { LESSON_CONFIG } from './config/lessonConfig';
import { ConceptTabId, LabParams, LkpdState, SimpleMachineType } from './types/lkpd';
import { exportLkpdPdf } from './utils/pdfExport';
import { computeGamification, computePhysics, isStageValid } from './utils/physics';
import { playTone } from './utils/sound';
import { downloadStandaloneHtml } from './utils/standaloneHtml';

function todayId(): string {
  return new Date().toLocaleDateString('id-ID', {
    day: '2-digit',
    month: 'long',
    year: 'numeric',
  });
}

function createInitialState(): LkpdState {
  return {
    currentStage: 0,
    maxReached: 0,
    fontScale: 1,
    muted: false,
    activeConceptTab: 'usaha',
    identity: { nama: '', kelas: '8A', absen: '', tanggal: todayId() },
    misi1: { pertanyaan: '', hipotesis: '' },
    misi2: { miniAnswers: {}, miniChecked: false },
    misi3: {
      params: { v0: 4, m: 40, h0: 4, F: 120, s: 5 },
      varBebas: '',
      varTerikat: '',
      varKontrol: '',
      catatanLab: '',
      records: [],
    },
    misi4: { interpretasi: '' },
    misi5: {
      alat: 'Bidang Miring',
      paramVal: 4.5,
      energiTerbarukan: 'PLTMH (Mikrohidro Aliran Sungai)',
      alasan: '',
      prediksi: '',
    },
    misi6: { kesimpulan: '', contohHarian: '', refleksi: '' },
    misi7: { answers: {}, checked: false, score: 0 },
  };
}

function loadSavedState(): LkpdState {
  try {
    const raw = localStorage.getItem(LESSON_CONFIG.storageKey);
    if (!raw) return createInitialState();
    const parsed = JSON.parse(raw) as Partial<LkpdState>;
    const base = createInitialState();
    return {
      ...base,
      ...parsed,
      identity: { ...base.identity, ...(parsed.identity || {}) },
      misi1: { ...base.misi1, ...(parsed.misi1 || {}) },
      misi2: { ...base.misi2, ...(parsed.misi2 || {}) },
      misi3: {
        ...base.misi3,
        ...(parsed.misi3 || {}),
        params: { ...base.misi3.params, ...(parsed.misi3?.params || {}) },
        records: Array.isArray(parsed.misi3?.records) ? parsed.misi3.records : [],
      },
      misi4: { ...base.misi4, ...(parsed.misi4 || {}) },
      misi5: { ...base.misi5, ...(parsed.misi5 || {}) },
      misi6: { ...base.misi6, ...(parsed.misi6 || {}) },
      misi7: { ...base.misi7, ...(parsed.misi7 || {}) },
    };
  } catch {
    return createInitialState();
  }
}

export default function App() {
  const [state, setState] = useState<LkpdState>(() => loadSavedState());
  const [showResetModal, setShowResetModal] = useState(false);
  const [miniError, setMiniError] = useState('');
  const [evalError, setEvalError] = useState('');
  const [pdfFeedback, setPdfFeedback] = useState<{ ok: boolean; message: string } | null>(null);
  const chartCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const confettiRef = useRef<HTMLCanvasElement | null>(null);
  const bgmRef = useRef<HTMLAudioElement | null>(null);

  useEffect(() => {
    try {
      localStorage.setItem(LESSON_CONFIG.storageKey, JSON.stringify(state));
    } catch {
      // Ignore storage quota errors
    }
  }, [state]);

  useEffect(() => {
    document.documentElement.style.setProperty('--lkpd-scale', String(state.fontScale));
  }, [state.fontScale]);

  useEffect(() => {
    const audio = bgmRef.current;
    if (!audio) return;
    audio.volume = 0.35;
    audio.loop = true;

    if (state.currentStage >= 1 && !state.muted) {
      audio.play().catch(() => {
        // Browser may wait for next user click if page reloaded on stage >= 1
      });
    } else {
      audio.pause();
      if (state.currentStage === 0) {
        audio.currentTime = 0;
      }
    }
  }, [state.currentStage, state.muted]);

  useEffect(() => {
    const unlockAudio = () => {
      const audio = bgmRef.current;
      if (audio && state.currentStage >= 1 && !state.muted && audio.paused) {
        audio.volume = 0.35;
        audio.play().catch(() => {});
      }
    };
    window.addEventListener('pointerdown', unlockAudio);
    return () => window.removeEventListener('pointerdown', unlockAudio);
  }, [state.currentStage, state.muted]);

  const launchConfetti = () => {
    if (
      typeof window !== 'undefined' &&
      window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
    ) {
      return;
    }
    const canvas = confettiRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
    const colors = ['#0284C7', '#EA580C', '#059669', '#FACC15', '#38BDF8'];
    const pieces = Array.from({ length: 48 }, () => ({
      x: Math.random() * canvas.width,
      y: -20 - Math.random() * 120,
      w: 7 + Math.random() * 6,
      h: 7 + Math.random() * 6,
      vx: (Math.random() - 0.5) * 3,
      vy: 3 + Math.random() * 4,
      rot: Math.random() * Math.PI,
      color: colors[Math.floor(Math.random() * colors.length)],
    }));
    let frames = 0;
    const tick = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      pieces.forEach((p) => {
        p.x += p.vx;
        p.y += p.vy;
        p.rot += 0.08;
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        ctx.fillStyle = p.color;
        ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
        ctx.restore();
      });
      frames += 1;
      if (frames < 85) requestAnimationFrame(tick);
      else ctx.clearRect(0, 0, canvas.width, canvas.height);
    };
    requestAnimationFrame(tick);
  };

  const gamification = computeGamification(state);
  const currentValid = isStageValid(state, state.currentStage);

  const goStage = (idx: number) => {
    playTone('click', state.muted);
    setState((prev) => ({ ...prev, currentStage: idx }));
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleNext = () => {
    if (!currentValid || state.currentStage >= 8) return;
    playTone('success', state.muted);
    const nextIdx = state.currentStage + 1;
    if (nextIdx >= 1 && !state.muted && bgmRef.current) {
      bgmRef.current.volume = 0.35;
      bgmRef.current.loop = true;
      bgmRef.current.play().catch(() => {});
    }
    if (nextIdx === 8) launchConfetti();
    setState((prev) => ({
      ...prev,
      currentStage: nextIdx,
      maxReached: Math.max(prev.maxReached, nextIdx),
    }));
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleConfirmReset = () => {
    try {
      localStorage.removeItem(LESSON_CONFIG.storageKey);
    } catch {
      // Ignore
    }
    setState(createInitialState());
    setMiniError('');
    setEvalError('');
    setPdfFeedback(null);
    setShowResetModal(false);
  };

  const handleParamChange = (key: keyof LabParams, value: number) => {
    setState((prev) => ({
      ...prev,
      misi3: {
        ...prev.misi3,
        params: { ...prev.misi3.params, [key]: value },
      },
    }));
  };

  const handleRecordData = () => {
    const ph = computePhysics(state.misi3.params);
    playTone('record', state.muted);
    setState((prev) => ({
      ...prev,
      misi3: {
        ...prev.misi3,
        records: [
          ...prev.misi3.records,
          {
            ...prev.misi3.params,
            Ep0: ph.Ep0,
            Ek0: ph.Ek0,
            Em: ph.Em,
            W: ph.W,
            P: ph.P,
            tFlat: ph.tFlat,
          },
        ],
      },
    }));
  };

  const allStagesReady = [0, 1, 2, 3, 4, 5, 6, 7].every((i) => isStageValid(state, i));

  return (
    <div className="min-h-screen bg-[#F4F7FB] text-slate-900">
      <audio
        ref={bgmRef}
        src="/assets/aistudio/Dean_Lewis___With_You__Instrumental___Karaoke_Version__60e4cb7c.mp3"
        loop
        preload="auto"
      />
      <canvas
        ref={confettiRef}
        className="fixed inset-0 pointer-events-none z-50"
        aria-hidden="true"
      />

      {/* Top Bar: 3-Zone Contract */}
      <header className="sticky top-0 z-40 bg-white/95 backdrop-blur border-b border-slate-200">
        <div className="max-w-6xl mx-auto px-4 py-3 flex items-center justify-between gap-8">
          <span className="font-display font-extrabold text-lg tracking-tight text-slate-900 whitespace-nowrap shrink-0">
            Bengkel Fisika
          </span>

          <nav
            className="flex items-center gap-3 sm:gap-5 text-sm font-semibold text-slate-700 overflow-x-auto"
            aria-label="Pengaturan aksesibilitas"
          >
            <button
              type="button"
              onClick={() =>
                setState((p) => ({
                  ...p,
                  fontScale: Math.max(0.88, Number((p.fontScale - 0.08).toFixed(2))),
                }))
              }
              className="hover:text-sky-700 cursor-pointer whitespace-nowrap shrink-0 min-h-[40px] px-2"
              aria-label="Perkecil ukuran huruf"
            >
              A-
            </button>
            <button
              type="button"
              onClick={() =>
                setState((p) => ({
                  ...p,
                  fontScale: Math.min(1.24, Number((p.fontScale + 0.08).toFixed(2))),
                }))
              }
              className="hover:text-sky-700 cursor-pointer whitespace-nowrap shrink-0 min-h-[40px] px-2"
              aria-label="Perbesar ukuran huruf"
            >
              A+
            </button>
            <button
              type="button"
              onClick={() => setState((p) => ({ ...p, muted: !p.muted }))}
              aria-pressed={state.muted}
              className="hover:text-sky-700 cursor-pointer whitespace-nowrap shrink-0 min-h-[40px] px-2"
            >
              {state.muted ? 'Suara: Bisu' : 'Suara: Aktif'}
            </button>
            <button
              type="button"
              onClick={() => setShowResetModal(true)}
              className="text-red-600 hover:text-red-700 cursor-pointer whitespace-nowrap shrink-0 min-h-[40px] px-2"
            >
              Mulai Ulang
            </button>
          </nav>

          <div className="shrink-0">
            <button
              type="button"
              onClick={downloadStandaloneHtml}
              className="tactile-btn-primary px-4 py-2 rounded-xl text-xs sm:text-sm font-bold whitespace-nowrap shrink-0 cursor-pointer"
            >
              Unduh HTML
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-4 py-6 pb-16">
        {/* Progress & Mission Stepper */}
        <section className="tactile-panel p-4 sm:p-5 mb-5" aria-label="Progres misi belajar">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs sm:text-sm text-slate-600 mb-2.5">
            <span>
              {LESSON_CONFIG.school} · {LESSON_CONFIG.gradePhase} · {LESSON_CONFIG.topic}
            </span>
            <span className="font-mono font-bold text-slate-800 tabular-nums">
              Poin: {gamification.basePoints} · Bintang: {gamification.stars}/5 · Progres:{' '}
              {gamification.pct}%
            </span>
          </div>

          <div
            className="w-full h-2.5 bg-slate-200 rounded-full overflow-hidden mb-3.5"
            role="progressbar"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={gamification.pct}
          >
            <div
              className="h-full bg-gradient-to-r from-sky-600 to-emerald-600 transition-all duration-300"
              style={{ width: `${gamification.pct}%` }}
            />
          </div>

          <nav
            className="grid grid-cols-3 sm:grid-cols-5 lg:grid-cols-9 gap-2"
            aria-label="Peta misi pembelajaran"
          >
            {LESSON_CONFIG.stages.map((st, idx) => {
              const done = isStageValid(state, idx) && idx < 8;
              const isActive = idx === state.currentStage;
              const disabled = idx > state.maxReached;
              return (
                <button
                  key={st.title}
                  type="button"
                  disabled={disabled}
                  onClick={() => goStage(idx)}
                  className={`min-h-[46px] px-2.5 py-2 rounded-xl border text-left transition-colors cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed ${
                    isActive
                      ? 'bg-sky-50 border-sky-600 shadow-sm'
                      : done
                      ? 'bg-emerald-50 border-emerald-500'
                      : 'bg-slate-50 border-slate-200 hover:bg-slate-100'
                  }`}
                >
                  <div className="text-[11px] font-bold text-slate-500">
                    {done ? 'Selesai' : `Tahap ${idx}`}
                  </div>
                  <div className="text-xs font-bold text-slate-900 truncate">{st.title}</div>
                </button>
              );
            })}
          </nav>
        </section>

        {/* Mascot Guide */}
        <MascotGuide stageIndex={state.currentStage} />

        {/* Active Stage Card */}
        <section className="tactile-panel p-5 sm:p-7">
          {state.currentStage === 0 && (
            <div>
              <div className="text-sm font-semibold text-slate-500 mb-1">
                {LESSON_CONFIG.school} · {LESSON_CONFIG.gradePhase} · {LESSON_CONFIG.duration}
              </div>
              <h1 className="font-display font-extrabold text-2xl sm:text-3xl text-slate-900 mb-2">
                {LESSON_CONFIG.topic}
              </h1>
              <p className="text-slate-600 mb-6 max-w-3xl">
                Media pembelajaran interaktif berbasis STEM dengan Lab Maya Simulasi Perubahan
                Energi, Usaha, Daya, dan Bengkel Pesawat Sederhana.
              </p>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-4">
                  <h2 className="font-display font-bold text-xl text-slate-900">
                    Identitas Peserta Didik
                  </h2>
                  <div>
                    <label htmlFor="inNama" className="block text-sm font-bold text-slate-800 mb-1">
                      Nama Lengkap *
                    </label>
                    <input
                      id="inNama"
                      type="text"
                      placeholder="Contoh: Siti Rahmawati"
                      value={state.identity.nama}
                      onChange={(e) =>
                        setState((p) => ({
                          ...p,
                          identity: { ...p.identity, nama: e.target.value },
                        }))
                      }
                      className="w-full min-h-[44px] px-3.5 rounded-xl border border-slate-300 bg-white"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label
                        htmlFor="inKelas"
                        className="block text-sm font-bold text-slate-800 mb-1"
                      >
                        Kelas *
                      </label>
                      <select
                        id="inKelas"
                        value={state.identity.kelas}
                        onChange={(e) =>
                          setState((p) => ({
                            ...p,
                            identity: { ...p.identity, kelas: e.target.value },
                          }))
                        }
                        className="w-full min-h-[44px] px-3.5 rounded-xl border border-slate-300 bg-white"
                      >
                        {LESSON_CONFIG.classOptions.map((c) => (
                          <option key={c} value={c}>
                            {c}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label
                        htmlFor="inAbsen"
                        className="block text-sm font-bold text-slate-800 mb-1"
                      >
                        Nomor Absen *
                      </label>
                      <input
                        id="inAbsen"
                        type="number"
                        min={1}
                        max={45}
                        placeholder="1-40"
                        value={state.identity.absen}
                        onChange={(e) =>
                          setState((p) => ({
                            ...p,
                            identity: { ...p.identity, absen: e.target.value },
                          }))
                        }
                        className="w-full min-h-[44px] px-3.5 rounded-xl border border-slate-300 bg-white"
                      />
                    </div>
                  </div>
                  <div>
                    <label
                      htmlFor="inTanggal"
                      className="block text-sm font-bold text-slate-800 mb-1"
                    >
                      Tanggal Pengerjaan (Otomatis)
                    </label>
                    <input
                      id="inTanggal"
                      type="text"
                      readOnly
                      value={state.identity.tanggal}
                      className="w-full min-h-[44px] px-3.5 rounded-xl border border-slate-200 bg-slate-50 text-slate-600"
                    />
                  </div>
                </div>

                <div className="p-5 rounded-2xl bg-slate-50 border border-slate-200">
                  <h2 className="font-display font-bold text-xl text-slate-900 mb-3">
                    Tujuan Pembelajaran
                  </h2>
                  <ol className="list-decimal pl-5 space-y-3 text-slate-700 text-sm sm:text-base">
                    {LESSON_CONFIG.objectives.map((obj, idx) => (
                      <li key={idx}>{obj}</li>
                    ))}
                  </ol>
                </div>
              </div>
            </div>
          )}

          {state.currentStage === 1 && (
            <div>
              <div className="text-sm font-semibold text-slate-500 mb-1">
                Misi 1 · Konteks Lokal Jember · TP 1 &amp; TP 2
              </div>
              <h1 className="font-display font-extrabold text-2xl sm:text-3xl text-slate-900 mb-4">
                Misteri Tanjakan Gumitir &amp; Gudang Panen Kopi
              </h1>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-5 items-center mb-6">
                <div className="rounded-2xl border border-sky-200 bg-sky-50 p-4">
                  <svg
                    viewBox="0 0 360 190"
                    className="w-full h-auto"
                    aria-label="Ilustrasi pekerja mengangkut karung dan gerobak menuruni lereng"
                  >
                    <rect width="360" height="190" rx="12" fill="#E0F2FE" />
                    <path d="M0 140 L150 55 L360 140 L360 190 L0 190 Z" fill="#86EFAC" />
                    <path
                      d="M20 145 L150 65 L335 145"
                      fill="none"
                      stroke="#334155"
                      strokeWidth="6"
                      strokeLinecap="round"
                    />
                    <rect x="275" y="96" width="65" height="46" rx="4" fill="#0284C7" />
                    <line x1="205" y1="142" x2="275" y2="106" stroke="#B45309" strokeWidth="7" />
                    <rect x="226" y="108" width="24" height="16" rx="3" fill="#78350F" />
                    <circle cx="95" cy="94" r="10" fill="#EA580C" />
                    <text x="16" y="26" fontSize="12" fontWeight="bold" fill="#0369A1">
                      Lereng Turunan &amp; Papan Bidang Miring
                    </text>
                  </svg>
                </div>

                <div className="space-y-3 text-slate-700">
                  <p>
                    Di gudang kopi kaki Gunung Argopuro, Jember, Pak Hasan merasa sangat berat saat
                    mengangkat karung kopi 60 kg langsung ke bak truk. Namun saat memakai papan
                    kayu panjang yang dipasang miring, karung itu jauh lebih mudah didorong!
                  </p>
                  <p>
                    Sementara itu, ketika gerobak muatan meluncur dari jalan lereng atas menuju
                    bagian datar, kelajuannya terus bertambah meski tidak didorong.
                  </p>
                </div>
              </div>

              <div className="space-y-4">
                <div>
                  <label
                    htmlFor="inPertanyaan"
                    className="block text-sm font-bold text-slate-800 mb-1.5"
                  >
                    1. Tuliskan satu pertanyaan ilmiahmu tentang fenomena di atas! *
                  </label>
                  <textarea
                    id="inPertanyaan"
                    rows={3}
                    placeholder="Contoh: Mengapa mendorong karung lewat papan miring terasa lebih ringan dan mengapa gerobak bertambah cepat saat menuruni lereng?"
                    value={state.misi1.pertanyaan}
                    onChange={(e) =>
                      setState((p) => ({
                        ...p,
                        misi1: { ...p.misi1, pertanyaan: e.target.value },
                      }))
                    }
                    className="w-full p-3.5 rounded-xl border border-slate-300 bg-white"
                  />
                </div>
                <div>
                  <label
                    htmlFor="inHipotesis"
                    className="block text-sm font-bold text-slate-800 mb-1.5"
                  >
                    2. Tuliskan dugaan awal (hipotesis) untuk menjawab pertanyaanmu! *
                  </label>
                  <textarea
                    id="inHipotesis"
                    rows={3}
                    placeholder="Contoh: Energi ketinggian berubah menjadi energi gerak saat turun, dan papan miring memperkecil gaya dorong karena lintasannya lebih panjang."
                    value={state.misi1.hipotesis}
                    onChange={(e) =>
                      setState((p) => ({
                        ...p,
                        misi1: { ...p.misi1, hipotesis: e.target.value },
                      }))
                    }
                    className="w-full p-3.5 rounded-xl border border-slate-300 bg-white"
                  />
                </div>
              </div>
            </div>
          )}

          {state.currentStage === 2 && (
            <div>
              <div className="text-sm font-semibold text-slate-500 mb-1">
                Misi 2 · Materi Interaktif &amp; Mini-Kuis · TP 1, 2, 3
              </div>
              <h1 className="font-display font-extrabold text-2xl sm:text-3xl text-slate-900 mb-4">
                Pelajari Konsep Dasar Mekanika
              </h1>

              <div className="flex flex-wrap gap-2 p-1.5 bg-slate-100 rounded-xl mb-5" role="tablist">
                {(
                  [
                    ['usaha', 'Usaha & Daya'],
                    ['energi', 'Energi & Terbarukan'],
                    ['pesawat', 'Pesawat Sederhana'],
                  ] as Array<[ConceptTabId, string]>
                ).map(([id, label]) => (
                  <button
                    key={id}
                    type="button"
                    role="tab"
                    aria-selected={state.activeConceptTab === id}
                    onClick={() => {
                      playTone('click', state.muted);
                      setState((p) => ({ ...p, activeConceptTab: id }));
                    }}
                    className={`flex-1 min-w-[140px] min-h-[42px] px-4 py-2 rounded-lg text-sm font-bold transition-colors cursor-pointer whitespace-nowrap ${
                      state.activeConceptTab === id
                        ? 'bg-white text-sky-800 shadow-sm'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>

              <div className="p-5 rounded-2xl border border-slate-200 bg-slate-50 mb-6">
                {state.activeConceptTab === 'usaha' && (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div>
                      <h2 className="font-display font-bold text-lg mb-2">Konsep Usaha (W)</h2>
                      <p className="text-slate-700 mb-3">
                        Usaha terjadi bila gaya <span className="font-mono font-bold">F</span>{' '}
                        bekerja pada benda dan menyebabkan benda <strong>berpindah</strong> sejauh{' '}
                        <span className="font-mono font-bold">s</span> searah gaya.
                      </p>
                      <div className="font-mono font-bold bg-sky-50 border border-sky-200 px-3.5 py-2.5 rounded-xl text-sky-900 mb-2">
                        W = F × s (Satuan: Joule, J)
                      </div>
                      <p className="text-sm text-slate-600">
                        Jika benda tidak berpindah (<span className="font-mono">s = 0</span>), maka
                        usaha fisika bernilai <strong>0 Joule</strong>.
                      </p>
                    </div>
                    <div>
                      <h2 className="font-display font-bold text-lg mb-2">Konsep Daya (P)</h2>
                      <p className="text-slate-700 mb-3">
                        Daya menyatakan besarnya usaha yang dilakukan tiap satuan waktu (
                        <span className="font-mono font-bold">t</span>).
                      </p>
                      <div className="font-mono font-bold bg-orange-50 border border-orange-200 px-3.5 py-2.5 rounded-xl text-orange-900 mb-2">
                        P = W / t (Satuan: Watt, W)
                      </div>
                      <p className="text-sm text-slate-600">
                        Semakin singkat waktu untuk melakukan usaha yang sama, semakin besar
                        dayanya.
                      </p>
                    </div>
                  </div>
                )}

                {state.activeConceptTab === 'energi' && (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div>
                      <h2 className="font-display font-bold text-lg mb-2">
                        Energi Potensial, Kinetik &amp; Mekanik
                      </h2>
                      <ul className="list-disc pl-5 space-y-2 text-slate-700">
                        <li>
                          <strong>Energi Potensial</strong>:{' '}
                          <span className="font-mono">Ep = m × g × h</span> (akibat ketinggian).
                        </li>
                        <li>
                          <strong>Energi Kinetik</strong>:{' '}
                          <span className="font-mono">Ek = ½ × m × v²</span> (akibat kelajuan).
                        </li>
                        <li>
                          <strong>Energi Mekanik</strong>:{' '}
                          <span className="font-mono">Em = Ep + Ek</span> (kekal jika tanpa
                          gesekan; gaya luar melakukan usaha{' '}
                          <span className="font-mono">W = ΔEk</span>).
                        </li>
                      </ul>
                    </div>
                    <div>
                      <h2 className="font-display font-bold text-lg mb-2">
                        Sumber Energi Terbarukan Lokal
                      </h2>
                      <ul className="list-disc pl-5 space-y-2 text-slate-700">
                        <li>
                          <strong>PLTMH (Mikrohidro)</strong>: aliran sungai lereng pegunungan
                          memutar turbin generator.
                        </li>
                        <li>
                          <strong>Panel Surya</strong>: mengubah energi cahaya matahari menjadi
                          energi listrik.
                        </li>
                        <li>
                          <strong>Biomassa / Biogas</strong>: memanfaatkan limbah pertanian dan
                          peternakan desa.
                        </li>
                      </ul>
                    </div>
                  </div>
                )}

                {state.activeConceptTab === 'pesawat' && (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div>
                      <h2 className="font-display font-bold text-lg mb-2">
                        Fungsi &amp; Keuntungan Mekanis
                      </h2>
                      <p className="text-slate-700 mb-3">
                        Pesawat sederhana mempermudah pekerjaan dengan memperkecil gaya kuasa (
                        <span className="font-mono">Fk</span>) atau mengubah arah gaya, tanpa
                        mengurangi usaha total ideal.
                      </p>
                      <div className="font-mono font-bold bg-emerald-50 border border-emerald-200 px-3.5 py-2.5 rounded-xl text-emerald-900">
                        KM = w / Fk
                      </div>
                    </div>
                    <div>
                      <h2 className="font-display font-bold text-lg mb-2">
                        Jenis Pesawat Sederhana
                      </h2>
                      <ul className="list-disc pl-5 space-y-2 text-slate-700">
                        <li>
                          <strong>Tuas / Pengungkit</strong>:{' '}
                          <span className="font-mono">KM = Lk / Lb</span> (linggis, gunting,
                          jungkat-jungkit).
                        </li>
                        <li>
                          <strong>Bidang Miring</strong>:{' '}
                          <span className="font-mono">KM = s / h</span> (papan tanjakan, jalan
                          gunung, sekrup).
                        </li>
                        <li>
                          <strong>Katrol &amp; Roda Berporos</strong>:{' '}
                          <span className="font-mono">KM = jumlah tali penahan beban</span>.
                        </li>
                      </ul>
                    </div>
                  </div>
                )}
              </div>

              <h2 className="font-display font-bold text-xl text-slate-900 mb-3">
                Mini-Kuis Pemahaman (Wajib Diperiksa)
              </h2>
              <div className="space-y-4">
                {LESSON_CONFIG.miniQuiz.map((q, qi) => (
                  <div key={q.id} className="p-4 rounded-2xl border border-slate-200 bg-white">
                    <p className="font-bold text-slate-900 mb-2.5">
                      {qi + 1}. {q.prompt}
                    </p>
                    <div className="space-y-2">
                      {q.options.map((opt, oi) => {
                        const picked = state.misi2.miniAnswers[q.id] === oi;
                        let cls = 'border-slate-300 bg-white text-slate-800 hover:bg-slate-50';
                        if (picked) cls = 'border-sky-600 bg-sky-50 text-sky-950 font-bold';
                        if (state.misi2.miniChecked) {
                          if (oi === q.answer) {
                            cls = 'border-emerald-600 bg-emerald-50 text-emerald-900 font-bold';
                          } else if (picked) {
                            cls = 'border-red-500 bg-red-50 text-red-900';
                          }
                        }
                        return (
                          <button
                            key={oi}
                            type="button"
                            onClick={() => {
                              playTone('click', state.muted);
                              setMiniError('');
                              setState((p) => ({
                                ...p,
                                misi2: {
                                  miniAnswers: { ...p.misi2.miniAnswers, [q.id]: oi },
                                  miniChecked: false,
                                },
                              }));
                            }}
                            className={`w-full min-h-[44px] px-3.5 py-2.5 rounded-xl border text-left transition-colors cursor-pointer ${cls}`}
                          >
                            {String.fromCharCode(65 + oi)}. {opt}
                          </button>
                        );
                      })}
                    </div>
                    {state.misi2.miniChecked && (
                      <div
                        className={`mt-2.5 px-3.5 py-2 rounded-xl text-sm font-semibold ${
                          state.misi2.miniAnswers[q.id] === q.answer
                            ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                            : 'bg-red-50 text-red-800 border border-red-200'
                        }`}
                      >
                        {state.misi2.miniAnswers[q.id] === q.answer ? 'Benar! ' : 'Kurang tepat. '}
                        {q.explain}
                      </div>
                    )}
                  </div>
                ))}
              </div>

              <div className="mt-4 flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={() => {
                    if (
                      Object.keys(state.misi2.miniAnswers).length < LESSON_CONFIG.miniQuiz.length
                    ) {
                      setMiniError('Pilih semua 4 jawaban terlebih dahulu sebelum memeriksa.');
                      return;
                    }
                    playTone('success', state.muted);
                    setMiniError('');
                    setState((p) => ({
                      ...p,
                      misi2: { ...p.misi2, miniChecked: true },
                    }));
                  }}
                  className="tactile-btn-emerald min-h-[46px] px-5 py-2.5 rounded-xl font-bold cursor-pointer"
                >
                  Periksa Jawaban Mini-Kuis
                </button>
                {miniError && <span className="text-sm font-bold text-red-600">{miniError}</span>}
              </div>
            </div>
          )}

          {state.currentStage === 3 && (
            <div>
              <div className="text-sm font-semibold text-slate-500 mb-1">
                Misi 3 · Lab Maya Perubahan Energi · TP 1 &amp; TP 2
              </div>
              <h1 className="font-display font-extrabold text-2xl sm:text-3xl text-slate-900 mb-4">
                Simulasi Perubahan Energi dengan Slider Aktivitas
              </h1>

              <VirtualLabCanvas
                params={state.misi3.params}
                onChangeParam={handleParamChange}
                onRecordData={handleRecordData}
              />

              <h2 className="font-display font-bold text-xl text-slate-900 mt-7 mb-3">
                Tabel Data Simulasi (Minimal 3 Percobaan: {state.misi3.records.length}/3)
              </h2>

              <div className="overflow-x-auto rounded-2xl border border-slate-200 mb-6">
                <table className="w-full text-sm border-collapse">
                  <thead>
                    <tr className="bg-slate-100 text-slate-800">
                      <th className="p-3 text-left font-bold whitespace-nowrap">No</th>
                      <th className="p-3 text-left font-bold whitespace-nowrap">Keterangan</th>
                      <th className="p-3 text-left font-bold whitespace-nowrap">v₀ (m/s)</th>
                      <th className="p-3 text-left font-bold whitespace-nowrap">m (kg)</th>
                      <th className="p-3 text-left font-bold whitespace-nowrap">h₀ (m)</th>
                      <th className="p-3 text-left font-bold whitespace-nowrap">F (N)</th>
                      <th className="p-3 text-left font-bold whitespace-nowrap">s (m)</th>
                      <th className="p-3 text-left font-bold whitespace-nowrap">Ep₀ (J)</th>
                      <th className="p-3 text-left font-bold whitespace-nowrap">Ek₀ (J)</th>
                      <th className="p-3 text-left font-bold whitespace-nowrap">W (J)</th>
                      <th className="p-3 text-left font-bold whitespace-nowrap">P (W)</th>
                      <th className="p-3 text-left font-bold whitespace-nowrap">Aksi</th>
                    </tr>
                  </thead>
                  <tbody>
                    {state.misi3.records.length === 0 ? (
                      <tr>
                        <td colSpan={12} className="p-5 text-center text-slate-500">
                          Belum ada rekaman. Atur slider lalu tekan <strong>Rekam Data</strong>.
                        </td>
                      </tr>
                    ) : (
                      state.misi3.records.map((r, i) => (
                        <tr key={i} className="border-t border-slate-200">
                          <td className="p-3 font-mono tabular-nums">{i + 1}</td>
                          <td className="p-3">Data Simulasi</td>
                          <td className="p-3 font-mono tabular-nums">{r.v0}</td>
                          <td className="p-3 font-mono tabular-nums">{r.m}</td>
                          <td className="p-3 font-mono tabular-nums">{r.h0}</td>
                          <td className="p-3 font-mono tabular-nums">{r.F}</td>
                          <td className="p-3 font-mono tabular-nums">{r.s}</td>
                          <td className="p-3 font-mono tabular-nums">{Math.round(r.Ep0)}</td>
                          <td className="p-3 font-mono tabular-nums">{Math.round(r.Ek0)}</td>
                          <td className="p-3 font-mono tabular-nums">{Math.round(r.W)}</td>
                          <td className="p-3 font-mono tabular-nums">{Math.round(r.P)}</td>
                          <td className="p-3">
                            <button
                              type="button"
                              onClick={() =>
                                setState((p) => ({
                                  ...p,
                                  misi3: {
                                    ...p.misi3,
                                    records: p.misi3.records.filter((_, idx) => idx !== i),
                                  },
                                }))
                              }
                              className="px-2.5 py-1 rounded-lg border border-red-200 text-red-600 text-xs font-bold hover:bg-red-50 cursor-pointer"
                            >
                              Hapus
                            </button>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label
                    htmlFor="inVarBebas"
                    className="block text-sm font-bold text-slate-800 mb-1"
                  >
                    Variabel Bebas (yang kamu ubah) *
                  </label>
                  <input
                    id="inVarBebas"
                    type="text"
                    placeholder="Contoh: Slider Aktivitas (v₀) dan ketinggian h₀"
                    value={state.misi3.varBebas}
                    onChange={(e) =>
                      setState((p) => ({
                        ...p,
                        misi3: { ...p.misi3, varBebas: e.target.value },
                      }))
                    }
                    className="w-full min-h-[44px] px-3.5 rounded-xl border border-slate-300 bg-white"
                  />
                </div>
                <div>
                  <label
                    htmlFor="inVarTerikat"
                    className="block text-sm font-bold text-slate-800 mb-1"
                  >
                    Variabel Terikat (yang diukur/diamati) *
                  </label>
                  <input
                    id="inVarTerikat"
                    type="text"
                    placeholder="Contoh: Energi Potensial, Energi Kinetik, Usaha, dan Daya"
                    value={state.misi3.varTerikat}
                    onChange={(e) =>
                      setState((p) => ({
                        ...p,
                        misi3: { ...p.misi3, varTerikat: e.target.value },
                      }))
                    }
                    className="w-full min-h-[44px] px-3.5 rounded-xl border border-slate-300 bg-white"
                  />
                </div>
                <div>
                  <label
                    htmlFor="inVarKontrol"
                    className="block text-sm font-bold text-slate-800 mb-1"
                  >
                    Variabel Kontrol (yang dibuat tetap) *
                  </label>
                  <input
                    id="inVarKontrol"
                    type="text"
                    placeholder="Contoh: Percepatan gravitasi g = 10 m/s² dan massa beban"
                    value={state.misi3.varKontrol}
                    onChange={(e) =>
                      setState((p) => ({
                        ...p,
                        misi3: { ...p.misi3, varKontrol: e.target.value },
                      }))
                    }
                    className="w-full min-h-[44px] px-3.5 rounded-xl border border-slate-300 bg-white"
                  />
                </div>
                <div>
                  <label
                    htmlFor="inCatatanLab"
                    className="block text-sm font-bold text-slate-800 mb-1"
                  >
                    Catatan Pengamatan Percobaan *
                  </label>
                  <input
                    id="inCatatanLab"
                    type="text"
                    placeholder="Contoh: Saat slider aktivitas dinaikkan, Ek awal meningkat tajam"
                    value={state.misi3.catatanLab}
                    onChange={(e) =>
                      setState((p) => ({
                        ...p,
                        misi3: { ...p.misi3, catatanLab: e.target.value },
                      }))
                    }
                    className="w-full min-h-[44px] px-3.5 rounded-xl border border-slate-300 bg-white"
                  />
                </div>
              </div>
            </div>
          )}

          {state.currentStage === 4 && (
            <div>
              <div className="text-sm font-semibold text-slate-500 mb-1">
                Misi 4 · Olah Data &amp; Grafik Otomatis · TP 1 &amp; TP 2
              </div>
              <h1 className="font-display font-extrabold text-2xl sm:text-3xl text-slate-900 mb-2">
                Grafik Perubahan Energi, Usaha, dan Daya
              </h1>
              <p className="text-slate-600 mb-4">
                Grafik berikut dibuat otomatis dari <strong>Data Simulasi</strong> pada Misi 3 dan
                akan tersemat ke dalam laporan PDF.
              </p>

              <div className="mb-5">
                <DataChartCanvas records={state.misi3.records} canvasRef={chartCanvasRef} />
              </div>

              <div className="overflow-x-auto rounded-2xl border border-slate-200 mb-5">
                <table className="w-full text-sm border-collapse">
                  <thead>
                    <tr className="bg-slate-100 text-slate-800">
                      <th className="p-3 text-left font-bold">Percobaan</th>
                      <th className="p-3 text-left font-bold">Em Total (J)</th>
                      <th className="p-3 text-left font-bold">Kelajuan Dasar Lereng (m/s)</th>
                      <th className="p-3 text-left font-bold">Waktu Segmen Datar (s)</th>
                      <th className="p-3 text-left font-bold">Usaha W (J)</th>
                      <th className="p-3 text-left font-bold">Daya P (W)</th>
                    </tr>
                  </thead>
                  <tbody>
                    {state.misi3.records.map((r, i) => {
                      const ph = computePhysics(r);
                      return (
                        <tr key={i} className="border-t border-slate-200">
                          <td className="p-3">Data Simulasi #{i + 1}</td>
                          <td className="p-3 font-mono tabular-nums">{Math.round(ph.Em)} J</td>
                          <td className="p-3 font-mono tabular-nums">{ph.vBase.toFixed(2)} m/s</td>
                          <td className="p-3 font-mono tabular-nums">{ph.tFlat.toFixed(2)} s</td>
                          <td className="p-3 font-mono tabular-nums">{Math.round(ph.W)} J</td>
                          <td className="p-3 font-mono tabular-nums">{Math.round(ph.P)} W</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              <div>
                <label
                  htmlFor="inInterpretasi"
                  className="block text-sm font-bold text-slate-800 mb-1.5"
                >
                  Interpretasi Pola Grafik: Bagaimana pengaruh perubahan Slider Aktivitas,
                  ketinggian, dan gaya dorong terhadap energi, usaha, dan daya? *
                </label>
                <textarea
                  id="inInterpretasi"
                  rows={3}
                  placeholder="Tuliskan pola hubungan antar variabel berdasarkan grafik percobaanmu..."
                  value={state.misi4.interpretasi}
                  onChange={(e) =>
                    setState((p) => ({
                      ...p,
                      misi4: { interpretasi: e.target.value },
                    }))
                  }
                  className="w-full p-3.5 rounded-xl border border-slate-300 bg-white"
                />
              </div>
            </div>
          )}

          {state.currentStage === 5 && (
            <div>
              <div className="text-sm font-semibold text-slate-500 mb-1">
                Misi 5 · Rekayasa Teknologi &amp; Energi Terbarukan · TP 2 &amp; TP 3
              </div>
              <h1 className="font-display font-extrabold text-2xl sm:text-3xl text-slate-900 mb-4">
                Bengkel Solusi: Angkat Karung Kopi 60 kg (600 N)
              </h1>

              <SimpleMachineLab
                alat={state.misi5.alat}
                paramVal={state.misi5.paramVal}
                energiTerbarukan={state.misi5.energiTerbarukan}
                onChangeAlat={(alat: SimpleMachineType) =>
                  setState((p) => ({
                    ...p,
                    misi5: {
                      ...p.misi5,
                      alat,
                      paramVal:
                        alat === 'Bidang Miring' ? 4.5 : alat === 'Tuas' ? 2.5 : 3,
                    },
                  }))
                }
                onChangeParamVal={(val) =>
                  setState((p) => ({ ...p, misi5: { ...p.misi5, paramVal: val } }))
                }
                onChangeEnergi={(val) =>
                  setState((p) => ({ ...p, misi5: { ...p.misi5, energiTerbarukan: val } }))
                }
              />

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-6">
                <div>
                  <label
                    htmlFor="inAlasanDesain"
                    className="block text-sm font-bold text-slate-800 mb-1.5"
                  >
                    Alasan Ilmiah Pemilihan Pesawat Sederhana &amp; Energi Terbarukan *
                  </label>
                  <textarea
                    id="inAlasanDesain"
                    rows={3}
                    placeholder="Jelaskan mengapa alat dan energi terbarukan pilihanmu paling cocok untuk kondisi di Jember..."
                    value={state.misi5.alasan}
                    onChange={(e) =>
                      setState((p) => ({
                        ...p,
                        misi5: { ...p.misi5, alasan: e.target.value },
                      }))
                    }
                    className="w-full p-3.5 rounded-xl border border-slate-300 bg-white"
                  />
                </div>
                <div>
                  <label
                    htmlFor="inPrediksi"
                    className="block text-sm font-bold text-slate-800 mb-1.5"
                  >
                    Prediksi Hasil Rancangan (KM, Gaya Kuasa, &amp; Manfaat) *
                  </label>
                  <textarea
                    id="inPrediksi"
                    rows={3}
                    placeholder="Contoh: Dengan papan miring 4,5 m, KM = 3 sehingga gaya dorong turun dari 600 N menjadi 200 N..."
                    value={state.misi5.prediksi}
                    onChange={(e) =>
                      setState((p) => ({
                        ...p,
                        misi5: { ...p.misi5, prediksi: e.target.value },
                      }))
                    }
                    className="w-full p-3.5 rounded-xl border border-slate-300 bg-white"
                  />
                </div>
              </div>
            </div>
          )}

          {state.currentStage === 6 && (
            <div>
              <div className="text-sm font-semibold text-slate-500 mb-1">
                Misi 6 · Kesimpulan &amp; Refleksi Diri · TP 1, 2, 3
              </div>
              <h1 className="font-display font-extrabold text-2xl sm:text-3xl text-slate-900 mb-4">
                Simpulkan &amp; Kaitkan dengan Kehidupan Sehari-hari
              </h1>

              <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 mb-5 text-sm text-slate-700">
                <strong className="text-slate-900">Hipotesis Awalmu (Misi 1):</strong>
                <p className="mt-1 italic">&ldquo;{state.misi1.hipotesis}&rdquo;</p>
              </div>

              <div className="space-y-4">
                <div>
                  <label
                    htmlFor="inKesimpulan"
                    className="block text-sm font-bold text-slate-800 mb-1.5"
                  >
                    1. Kesimpulan terhadap Hipotesis (Apakah dugaan awalmu terbukti oleh data Lab
                    Maya?) *
                  </label>
                  <textarea
                    id="inKesimpulan"
                    rows={3}
                    placeholder="Jelaskan kesimpulanmu tentang hubungan Usaha, Energi Potensial, Energi Kinetik, Daya, dan Pesawat Sederhana..."
                    value={state.misi6.kesimpulan}
                    onChange={(e) =>
                      setState((p) => ({
                        ...p,
                        misi6: { ...p.misi6, kesimpulan: e.target.value },
                      }))
                    }
                    className="w-full p-3.5 rounded-xl border border-slate-300 bg-white"
                  />
                </div>
                <div>
                  <label
                    htmlFor="inContoh"
                    className="block text-sm font-bold text-slate-800 mb-1.5"
                  >
                    2. Penerapan dalam Kehidupan Sehari-hari di Sekitarmu *
                  </label>
                  <textarea
                    id="inContoh"
                    rows={3}
                    placeholder="Sebutkan minimal 2 contoh di rumah, SMPN 10 Jember, atau lingkungan sekitar..."
                    value={state.misi6.contohHarian}
                    onChange={(e) =>
                      setState((p) => ({
                        ...p,
                        misi6: { ...p.misi6, contohHarian: e.target.value },
                      }))
                    }
                    className="w-full p-3.5 rounded-xl border border-slate-300 bg-white"
                  />
                </div>
                <div>
                  <label
                    htmlFor="inRefleksi"
                    className="block text-sm font-bold text-slate-800 mb-1.5"
                  >
                    3. Refleksi Diri (Apa yang sudah kamu kuasai dan apa yang ingin dipelajari lagi?)
                    *
                  </label>
                  <textarea
                    id="inRefleksi"
                    rows={3}
                    placeholder="Tuliskan refleksi belajarmu hari ini..."
                    value={state.misi6.refleksi}
                    onChange={(e) =>
                      setState((p) => ({
                        ...p,
                        misi6: { ...p.misi6, refleksi: e.target.value },
                      }))
                    }
                    className="w-full p-3.5 rounded-xl border border-slate-300 bg-white"
                  />
                </div>
              </div>
            </div>
          )}

          {state.currentStage === 7 && (
            <div>
              <div className="text-sm font-semibold text-slate-500 mb-1">
                Misi 7 · Evaluasi Akhir (5 Soal) · TP 1, 2, 3
              </div>
              <h1 className="font-display font-extrabold text-2xl sm:text-3xl text-slate-900 mb-4">
                Uji Pemahaman Ahli Mekanik
              </h1>

              <div className="space-y-4">
                {LESSON_CONFIG.evaluation.map((q) => (
                  <div key={q.id} className="p-4 rounded-2xl border border-slate-200 bg-white">
                    <p className="font-bold text-slate-900 mb-3">{q.question}</p>
                    <div className="space-y-2">
                      {q.options.map((opt, oi) => {
                        const picked = state.misi7.answers[q.id] === oi;
                        let cls = 'border-slate-300 bg-white text-slate-800 hover:bg-slate-50';
                        if (picked) cls = 'border-sky-600 bg-sky-50 text-sky-950 font-bold';
                        if (state.misi7.checked) {
                          if (oi === q.answer) {
                            cls = 'border-emerald-600 bg-emerald-50 text-emerald-900 font-bold';
                          } else if (picked) {
                            cls = 'border-red-500 bg-red-50 text-red-900';
                          }
                        }
                        return (
                          <button
                            key={oi}
                            type="button"
                            onClick={() => {
                              playTone('click', state.muted);
                              setEvalError('');
                              setState((p) => ({
                                ...p,
                                misi7: {
                                  ...p.misi7,
                                  answers: { ...p.misi7.answers, [q.id]: oi },
                                  checked: false,
                                },
                              }));
                            }}
                            className={`w-full min-h-[44px] px-3.5 py-2.5 rounded-xl border text-left transition-colors cursor-pointer ${cls}`}
                          >
                            {String.fromCharCode(65 + oi)}. {opt}
                          </button>
                        );
                      })}
                    </div>
                    {state.misi7.checked && (
                      <div
                        className={`mt-2.5 px-3.5 py-2 rounded-xl text-sm font-semibold ${
                          state.misi7.answers[q.id] === q.answer
                            ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                            : 'bg-red-50 text-red-800 border border-red-200'
                        }`}
                      >
                        {state.misi7.answers[q.id] === q.answer ? 'Benar! ' : 'Belum tepat. '}
                        {q.explain}
                      </div>
                    )}
                  </div>
                ))}
              </div>

              <div className="mt-5 flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={() => {
                    if (
                      Object.keys(state.misi7.answers).length < LESSON_CONFIG.evaluation.length
                    ) {
                      setEvalError('Jawab semua 5 soal terlebih dahulu.');
                      return;
                    }
                    let correct = 0;
                    LESSON_CONFIG.evaluation.forEach((q) => {
                      if (state.misi7.answers[q.id] === q.answer) correct += 1;
                    });
                    const score = Math.round((correct / LESSON_CONFIG.evaluation.length) * 100);
                    playTone('success', state.muted);
                    setEvalError('');
                    setState((p) => ({
                      ...p,
                      misi7: { ...p.misi7, score, checked: true },
                    }));
                  }}
                  className="tactile-btn-emerald min-h-[46px] px-5 py-2.5 rounded-xl font-bold cursor-pointer"
                >
                  Periksa &amp; Hitung Skor
                </button>

                {state.misi7.checked && (
                  <span className="font-mono font-bold text-slate-900 tabular-nums">
                    Skor Evaluasi: {state.misi7.score}/100
                  </span>
                )}
                {evalError && <span className="text-sm font-bold text-red-600">{evalError}</span>}
              </div>
            </div>
          )}

          {state.currentStage === 8 && (
            <div>
              <div className="text-sm font-semibold text-slate-500 mb-1">
                Misi 8 · Rekap Pencapaian &amp; Ekspor PDF · {LESSON_CONFIG.school}
              </div>
              <h1 className="font-display font-extrabold text-2xl sm:text-3xl text-slate-900 mb-4">
                Selamat, {state.identity.nama || 'Sobat Mekanik'}!
              </h1>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mb-6">
                <div className="p-4 rounded-xl bg-slate-50 border border-slate-200">
                  <div className="text-xs font-semibold text-slate-500">Level Akhir</div>
                  <div className="font-display font-bold text-lg text-sky-700">
                    {gamification.level}
                  </div>
                </div>
                <div className="p-4 rounded-xl bg-slate-50 border border-slate-200">
                  <div className="text-xs font-semibold text-slate-500">Skor Evaluasi</div>
                  <div className="font-mono font-bold text-lg text-emerald-700 tabular-nums">
                    {state.misi7.score}/100
                  </div>
                </div>
                <div className="p-4 rounded-xl bg-slate-50 border border-slate-200">
                  <div className="text-xs font-semibold text-slate-500">Total Poin &amp; Bintang</div>
                  <div className="font-mono font-bold text-lg text-slate-900 tabular-nums">
                    {gamification.basePoints} pts · {gamification.stars}/5 ★
                  </div>
                </div>
              </div>

              <h2 className="font-display font-bold text-xl text-slate-900 mb-3">Lencana Misi</h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 mb-6">
                {[
                  { name: 'Peneliti Jember', unlocked: isStageValid(state, 1) },
                  { name: 'Penguji Lab Maya', unlocked: isStageValid(state, 3) },
                  { name: 'Analis Grafik Energi', unlocked: isStageValid(state, 4) },
                  { name: 'Perancang Bengkel Hijau', unlocked: isStageValid(state, 5) },
                  { name: 'Lulusan Ahli Mekanik', unlocked: state.misi7.score >= 60 },
                ].map((b) => (
                  <div
                    key={b.name}
                    className={`p-3.5 rounded-xl border ${
                      b.unlocked
                        ? 'bg-emerald-50 border-emerald-300'
                        : 'bg-slate-50 border-slate-200'
                    }`}
                  >
                    <div
                      className={`font-bold text-sm ${
                        b.unlocked ? 'text-emerald-900' : 'text-slate-500'
                      }`}
                    >
                      {b.name}
                    </div>
                    <div className="text-xs text-slate-600 mt-0.5">
                      {b.unlocked ? 'Tercapai' : 'Belum tercapai'}
                    </div>
                  </div>
                ))}
              </div>

              {/* Hidden canvas for exporting chart image cleanly from Stage 8 */}
              <DataChartCanvas
                records={state.misi3.records}
                canvasRef={chartCanvasRef}
                hidden={true}
              />

              <div className="p-5 rounded-2xl bg-sky-50 border border-sky-200 flex flex-wrap items-center justify-between gap-4 mb-5">
                <div>
                  <h3 className="font-display font-bold text-lg text-slate-900">
                    Unduh Laporan LKPD Lengkap (PDF)
                  </h3>
                  <p className="text-sm text-slate-700">
                    Memuat identitas siswa, jawaban seluruh misi, tabel <em>Data Simulasi</em>,
                    grafik energi, skor, dan lencana.
                  </p>
                </div>
                <div className="flex flex-wrap gap-2.5">
                  <button
                    type="button"
                    disabled={!allStagesReady}
                    onClick={() => {
                      const res = exportLkpdPdf(state, chartCanvasRef.current);
                      if (res.ok) playTone('success', state.muted);
                      setPdfFeedback(res);
                    }}
                    className="tactile-btn-primary min-h-[46px] px-5 py-2.5 rounded-xl font-bold cursor-pointer whitespace-nowrap"
                  >
                    Unduh PDF LKPD
                  </button>
                  <button
                    type="button"
                    onClick={downloadStandaloneHtml}
                    className="min-h-[46px] px-4 py-2.5 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 font-bold text-slate-800 cursor-pointer whitespace-nowrap"
                  >
                    Unduh File HTML Mandiri
                  </button>
                </div>
              </div>

              {pdfFeedback && (
                <div
                  className={`mb-5 px-4 py-3 rounded-xl text-sm font-semibold ${
                    pdfFeedback.ok
                      ? 'bg-emerald-50 text-emerald-900 border border-emerald-200'
                      : 'bg-red-50 text-red-900 border border-red-200'
                  }`}
                >
                  {pdfFeedback.message}
                </div>
              )}

              <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 text-sm text-slate-700">
                <p className="font-bold text-slate-900 mb-1.5">Fakta Sains / Sumber Rujukan</p>
                <ul className="list-disc pl-5 space-y-1">
                  {LESSON_CONFIG.references.map((ref, idx) => (
                    <li key={idx}>{ref}</li>
                  ))}
                </ul>
              </div>
            </div>
          )}

          {/* Stage Footer Navigation */}
          <div className="mt-7 pt-5 border-t border-slate-200 flex flex-wrap items-center justify-between gap-3">
            <div>
              {state.currentStage > 0 && (
                <button
                  type="button"
                  onClick={() => goStage(state.currentStage - 1)}
                  className="min-h-[46px] px-5 py-2.5 rounded-xl border border-slate-300 bg-slate-100 hover:bg-slate-200 font-bold text-slate-800 cursor-pointer"
                >
                  Kembali
                </button>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <span
                className={`text-sm font-semibold ${
                  currentValid ? 'text-emerald-700' : 'text-amber-700'
                }`}
              >
                {currentValid
                  ? 'Tahap siap dilanjutkan'
                  : 'Lengkapi semua isian wajib untuk lanjut'}
              </span>

              {state.currentStage < 8 && (
                <button
                  type="button"
                  disabled={!currentValid}
                  onClick={handleNext}
                  className="tactile-btn-primary min-h-[46px] px-5 py-2.5 rounded-xl font-bold cursor-pointer"
                >
                  {state.currentStage === 0 ? 'Mulai Misi 1' : 'Simpan & Lanjut'}
                </button>
              )}
            </div>
          </div>
        </section>
      </main>

      {/* Custom Confirmation Modal (replaces window.confirm) */}
      {showResetModal && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/55 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="resetModalTitle"
        >
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-slate-200">
            <h2 id="resetModalTitle" className="font-display font-bold text-xl text-slate-900 mb-2">
              Mulai Ulang LKPD?
            </h2>
            <p className="text-slate-600 text-sm mb-5">
              Semua jawaban, tabel data simulasi, dan skor evaluasi yang tersimpan di perangkat ini
              akan dihapus.
            </p>
            <div className="flex justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setShowResetModal(false)}
                className="min-h-[44px] px-4 py-2 rounded-xl border border-slate-300 bg-slate-100 hover:bg-slate-200 font-bold text-slate-800 cursor-pointer"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={handleConfirmReset}
                className="tactile-btn-amber min-h-[44px] px-4 py-2 rounded-xl font-bold cursor-pointer"
              >
                Ya, Mulai Ulang
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
