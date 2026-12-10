import React, { useState, useEffect } from 'react';
import { LESSON_CONFIG } from '../config/lessonConfig';

interface MascotGuideProps {
  stageIndex: number;
}

const UMOY_PHOTO_SRC = '/assets/aistudio/Gemini_Generated_Image_ggunj6ggunj6ggun_fffe3756.jfif';

export const MascotGuide: React.FC<MascotGuideProps> = ({ stageIndex }) => {
  const stage = LESSON_CONFIG.stages[stageIndex];
  const [activeHint, setActiveHint] = useState<string | null>(null);
  const [imgError, setImgError] = useState(false);

  useEffect(() => {
    setActiveHint(null);
  }, [stageIndex]);

  return (
    <section
      className="tactile-panel mb-5 p-4 sm:p-5 bg-gradient-to-br from-white to-sky-50 border-sky-200"
      aria-live="polite"
    >
      <div className="flex flex-col sm:flex-row items-start gap-4">
        <div className="w-20 h-20 sm:w-24 sm:h-24 shrink-0 rounded-2xl overflow-hidden border-2 border-amber-400 bg-sky-100 shadow-md">
          {!imgError ? (
            <img
              src={UMOY_PHOTO_SRC}
              alt="Umoy Soesy — Ahli Mekanik Bengkel Karya Jember"
              referrerPolicy="no-referrer"
              onError={() => setImgError(true)}
              className="w-full h-full object-cover object-top"
            />
          ) : (
            <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-sky-600 to-amber-500 text-white font-display font-bold text-xl">
              US
            </div>
          )}
        </div>

        <div className="flex-1 min-w-0">
          <p className="font-display font-bold text-sky-800 text-sm sm:text-base mb-1">
            Umoy Soesy · Ahli Mekanik Bengkel Karya Jember
          </p>
          <p className="text-slate-800 text-sm sm:text-base leading-relaxed mb-3">
            {stage.mascot}
          </p>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setActiveHint(`Petunjuk 1: ${stage.hint1}`)}
              className="min-h-[40px] px-3.5 py-1.5 rounded-lg border border-slate-300 bg-white text-slate-700 text-sm font-semibold hover:bg-slate-50 transition-colors cursor-pointer"
            >
              Petunjuk 1
            </button>
            <button
              type="button"
              onClick={() => setActiveHint(`Petunjuk 2: ${stage.hint2}`)}
              className="min-h-[40px] px-3.5 py-1.5 rounded-lg border border-slate-300 bg-white text-slate-700 text-sm font-semibold hover:bg-slate-50 transition-colors cursor-pointer"
            >
              Petunjuk 2
            </button>
          </div>
          {activeHint && (
            <div className="mt-3 px-3.5 py-2.5 rounded-xl bg-amber-50 border border-amber-200 text-amber-950 text-sm">
              {activeHint}
            </div>
          )}
        </div>
      </div>
    </section>
  );
};
