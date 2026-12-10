import React, { useEffect, useRef, useState, useCallback } from 'react';
import { LESSON_CONFIG } from '../config/lessonConfig';
import { LabParams } from '../types/lkpd';
import { activityLevelLabel, computePhysics } from '../utils/physics';

interface VirtualLabCanvasProps {
  params: LabParams;
  onChangeParam: (key: keyof LabParams, value: number) => void;
  onRecordData: () => void;
}

export const VirtualLabCanvas: React.FC<VirtualLabCanvasProps> = ({
  params,
  onChangeParam,
  onRecordData,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const animRef = useRef<number | null>(null);
  const progressRef = useRef<number>(0);
  const [playing, setPlaying] = useState(false);

  const phys = computePhysics(params);

  const [liveReadout, setLiveReadout] = useState({
    Ep: phys.Ep0,
    Ek: phys.Ek0,
    Em: phys.Em,
    v: params.v0,
  });

  const drawScene = useCallback(
    (prog: number) => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      const W = canvas.width;
      const H = canvas.height;
      const p = params;
      const ph = computePhysics(p);

      // Langit cerah & siluet pegunungan Argopuro/Gumitir
      const sky = ctx.createLinearGradient(0, 0, 0, H);
      sky.addColorStop(0, '#DBEAFE');
      sky.addColorStop(0.65, '#F0F9FF');
      sky.addColorStop(1, '#DCFCE7');
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, W, H);

      ctx.fillStyle = '#BAE6FD';
      ctx.beginPath();
      ctx.moveTo(0, 215);
      ctx.lineTo(130, 118);
      ctx.lineTo(285, 185);
      ctx.lineTo(445, 125);
      ctx.lineTo(660, 200);
      ctx.lineTo(660, 255);
      ctx.lineTo(0, 255);
      ctx.closePath();
      ctx.fill();

      const groundY = 270;
      const rampStartX = 82;
      const rampEndX = 315;
      const flatEndX = 605;
      const yTop = groundY - (p.h0 / 8) * 165;

      // Kedalaman lintasan 3D-perspektif
      ctx.fillStyle = '#94A3B8';
      ctx.beginPath();
      ctx.moveTo(rampStartX, yTop);
      ctx.lineTo(rampEndX, groundY);
      ctx.lineTo(flatEndX, groundY);
      ctx.lineTo(flatEndX + 16, groundY + 26);
      ctx.lineTo(rampEndX + 12, groundY + 26);
      ctx.lineTo(rampStartX + 12, yTop + 26);
      ctx.closePath();
      ctx.fill();

      // Lintasan utama
      ctx.strokeStyle = '#334155';
      ctx.lineWidth = 8;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.beginPath();
      ctx.moveTo(rampStartX, yTop);
      ctx.lineTo(rampEndX, groundY);
      ctx.lineTo(flatEndX, groundY);
      ctx.stroke();

      // Garis penanda ketinggian h0
      ctx.strokeStyle = '#0284C7';
      ctx.lineWidth = 2;
      ctx.setLineDash([5, 4]);
      ctx.beginPath();
      ctx.moveTo(48, yTop);
      ctx.lineTo(48, groundY);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = '#0369A1';
      ctx.font = 'bold 12px sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText(`h₀ = ${p.h0} m`, 10, (yTop + groundY) / 2);

      // Garis penanda jarak segmen datar s
      ctx.strokeStyle = '#059669';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(rampEndX, groundY + 40);
      ctx.lineTo(flatEndX, groundY + 40);
      ctx.stroke();
      ctx.fillStyle = '#065F46';
      ctx.fillText(`Segmen Dorong s = ${p.s} m (F = ${p.F} N)`, rampEndX + 42, groundY + 56);

      // Hitung posisi dan energi sesaat gerobak
      let cx = rampStartX;
      let cy = yTop;
      let angle = Math.atan2(groundY - yTop, rampEndX - rampStartX);
      let currH = p.h0;
      let currV = p.v0;

      if (prog <= 0.52) {
        const u = prog / 0.52;
        cx = rampStartX + (rampEndX - rampStartX) * u;
        cy = yTop + (groundY - yTop) * u;
        currH = p.h0 * (1 - u);
        const currEpTmp = p.m * LESSON_CONFIG.gravity * currH;
        const currEkTmp = Math.max(0, ph.Em - currEpTmp);
        currV = Math.sqrt((2 * currEkTmp) / p.m);
      } else {
        const u = (prog - 0.52) / 0.48;
        cx = rampEndX + (flatEndX - rampEndX) * u;
        cy = groundY;
        angle = 0;
        currH = 0;
        currV = ph.vBase + (ph.vEnd - ph.vBase) * u;
      }

      const currEp = p.m * LESSON_CONFIG.gravity * currH;
      const currEk = 0.5 * p.m * currV * currV;
      const currEm = currEp + currEk;

      // Gambar Gerobak 3D-styled
      ctx.save();
      ctx.translate(cx, cy - 14);
      ctx.rotate(angle);

      ctx.fillStyle = 'rgba(15, 23, 42, 0.18)';
      ctx.fillRect(-24, 10, 48, 6);

      ctx.fillStyle = '#D97706';
      ctx.fillRect(-24, -20, 48, 22);
      ctx.fillStyle = '#F59E0B';
      ctx.fillRect(-24, -24, 48, 6);

      const sackScale = 0.7 + (p.m / 100) * 0.45;
      ctx.fillStyle = '#78350F';
      ctx.beginPath();
      ctx.ellipse(0, -24, 16 * sackScale, 9 * sackScale, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#FFFFFF';
      ctx.font = 'bold 10px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(`${p.m}kg`, 0, -5);

      [-14, 14].forEach((wx) => {
        ctx.save();
        ctx.translate(wx, 6);
        ctx.rotate(prog * 18);
        ctx.fillStyle = '#1E293B';
        ctx.beginPath();
        ctx.arc(0, 0, 8, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#CBD5E1';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(-6, 0);
        ctx.lineTo(6, 0);
        ctx.moveTo(0, -6);
        ctx.lineTo(0, 6);
        ctx.stroke();
        ctx.restore();
      });

      if (prog > 0.52) {
        ctx.strokeStyle = '#EA580C';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(-50, -10);
        ctx.lineTo(-27, -10);
        ctx.stroke();
        ctx.fillStyle = '#EA580C';
        ctx.beginPath();
        ctx.moveTo(-24, -10);
        ctx.lineTo(-32, -15);
        ctx.lineTo(-32, -5);
        ctx.closePath();
        ctx.fill();
      }
      ctx.restore();

      // Panel Bar Energi real-time di pojok kanan atas
      const maxE = Math.max(ph.Em + ph.W, 1000);
      const bars = [
        { label: 'Ep', val: currEp, color: '#0284C7' },
        { label: 'Ek', val: currEk, color: '#EA580C' },
        { label: 'Em', val: currEm, color: '#059669' },
      ];
      ctx.fillStyle = 'rgba(255,255,255,0.93)';
      ctx.strokeStyle = '#CBD5E1';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      if (typeof ctx.roundRect === 'function') {
        ctx.roundRect(434, 14, 212, 102, 10);
      } else {
        ctx.rect(434, 14, 212, 102);
      }
      ctx.fill();
      ctx.stroke();

      bars.forEach((b, i) => {
        const y = 31 + i * 28;
        ctx.fillStyle = '#0F172A';
        ctx.font = 'bold 11px sans-serif';
        ctx.textAlign = 'left';
        ctx.fillText(b.label, 446, y + 10);
        ctx.fillStyle = '#E2E8F0';
        ctx.fillRect(472, y, 104, 13);
        ctx.fillStyle = b.color;
        ctx.fillRect(472, y, Math.min(104, (b.val / maxE) * 104), 13);
        ctx.fillStyle = '#334155';
        ctx.font = 'bold 10px monospace';
        ctx.fillText(`${Math.round(b.val)} J`, 582, y + 10);
      });

      return { Ep: currEp, Ek: currEk, Em: currEm, v: currV };
    },
    [params]
  );

  useEffect(() => {
    const readout = drawScene(progressRef.current);
    const id = requestAnimationFrame(() => {
      if (readout) setLiveReadout(readout);
    });
    return () => cancelAnimationFrame(id);
  }, [drawScene]);

  useEffect(() => {
    if (!playing) {
      if (animRef.current) cancelAnimationFrame(animRef.current);
      return;
    }

    const tick = () => {
      progressRef.current += 0.011;
      if (progressRef.current >= 1) {
        progressRef.current = 1;
        const readout = drawScene(1);
        if (readout) setLiveReadout(readout);
        setPlaying(false);
        return;
      }
      const readout = drawScene(progressRef.current);
      if (readout) setLiveReadout(readout);
      animRef.current = requestAnimationFrame(tick);
    };

    animRef.current = requestAnimationFrame(tick);
    return () => {
      if (animRef.current) cancelAnimationFrame(animRef.current);
    };
  }, [playing, drawScene]);

  const handlePlay = () => {
    if (progressRef.current >= 1) {
      progressRef.current = 0;
    }
    setPlaying(true);
  };

  const handleResetPos = () => {
    setPlaying(false);
    progressRef.current = 0;
    const readout = drawScene(0);
    if (readout) setLiveReadout(readout);
  };

  const sliderKeys = Object.keys(LESSON_CONFIG.sliderLimits) as Array<keyof LabParams>;

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
      <div className="lg:col-span-7">
        <div className="rounded-2xl overflow-hidden border border-slate-300 bg-sky-50">
          <canvas
            ref={canvasRef}
            width={660}
            height={335}
            className="w-full h-auto block"
            aria-label="Kanvas simulasi perubahan energi dan usaha daya"
          />
        </div>

        <div className="flex flex-wrap gap-2.5 mt-3">
          <button
            type="button"
            onClick={handlePlay}
            className="tactile-btn-primary min-h-[44px] px-4 py-2 rounded-xl font-bold text-sm cursor-pointer whitespace-nowrap"
          >
            Jalankan Simulasi
          </button>
          <button
            type="button"
            onClick={() => setPlaying(false)}
            className="min-h-[44px] px-4 py-2 rounded-xl border border-slate-300 bg-slate-100 hover:bg-slate-200 font-bold text-sm text-slate-800 cursor-pointer whitespace-nowrap"
          >
            Jeda
          </button>
          <button
            type="button"
            onClick={handleResetPos}
            className="min-h-[44px] px-4 py-2 rounded-xl border border-slate-300 bg-slate-100 hover:bg-slate-200 font-bold text-sm text-slate-800 cursor-pointer whitespace-nowrap"
          >
            Ulang Posisi
          </button>
          <button
            type="button"
            onClick={onRecordData}
            className="tactile-btn-amber min-h-[44px] px-4 py-2 rounded-xl font-bold text-sm cursor-pointer whitespace-nowrap"
          >
            Rekam Data
          </button>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 mt-3">
          <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
            <div className="text-xs font-semibold text-slate-500">Energi Potensial (Ep)</div>
            <div className="font-mono font-bold text-base text-sky-700 tabular-nums">
              {Math.round(liveReadout.Ep).toLocaleString('id-ID')} J
            </div>
          </div>
          <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
            <div className="text-xs font-semibold text-slate-500">Energi Kinetik (Ek)</div>
            <div className="font-mono font-bold text-base text-orange-600 tabular-nums">
              {Math.round(liveReadout.Ek).toLocaleString('id-ID')} J
            </div>
          </div>
          <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
            <div className="text-xs font-semibold text-slate-500">Energi Mekanik (Em)</div>
            <div className="font-mono font-bold text-base text-emerald-700 tabular-nums">
              {Math.round(liveReadout.Em).toLocaleString('id-ID')} J
            </div>
          </div>
          <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
            <div className="text-xs font-semibold text-slate-500">Kelajuan Sesaat (v)</div>
            <div className="font-mono font-bold text-base text-slate-900 tabular-nums">
              {liveReadout.v.toFixed(2)} m/s
            </div>
          </div>
          <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
            <div className="text-xs font-semibold text-slate-500">Usaha Dorong (W)</div>
            <div className="font-mono font-bold text-base text-slate-900 tabular-nums">
              {Math.round(phys.W).toLocaleString('id-ID')} J
            </div>
          </div>
          <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
            <div className="text-xs font-semibold text-slate-500">Daya Rata-rata (P)</div>
            <div className="font-mono font-bold text-base text-slate-900 tabular-nums">
              {Math.round(phys.P).toLocaleString('id-ID')} W
            </div>
          </div>
        </div>

        <div className="mt-3 p-3.5 rounded-xl bg-slate-50 border border-slate-200 text-sm text-slate-700">
          <p className="font-bold text-slate-900 mb-1">Asumsi Simulasi</p>
          <ul className="list-disc pl-5 space-y-1">
            {LESSON_CONFIG.assumptions.map((a, idx) => (
              <li key={idx}>{a}</li>
            ))}
          </ul>
        </div>
      </div>

      <div className="lg:col-span-5">
        <h2 className="font-display font-bold text-lg text-slate-900 mb-3">
          Panel Kendali Slider Aktivitas &amp; Variabel
        </h2>
        <div className="space-y-3">
          {sliderKeys.map((key) => {
            const cfg = LESSON_CONFIG.sliderLimits[key];
            const val = params[key];
            return (
              <div
                key={key}
                className="p-3.5 rounded-xl bg-slate-50 border border-slate-200"
              >
                <div className="flex items-center justify-between gap-2 mb-2">
                  <label
                    htmlFor={`slider_${key}`}
                    className="text-sm font-bold text-slate-800"
                  >
                    {cfg.label}
                  </label>
                  <span className="font-mono text-sm font-bold text-sky-700 whitespace-nowrap tabular-nums">
                    {val} {cfg.unit}
                    {key === 'v0' ? ` · ${activityLevelLabel(val)}` : ''}
                  </span>
                </div>
                <input
                  id={`slider_${key}`}
                  type="range"
                  className="mech-slider"
                  min={cfg.min}
                  max={cfg.max}
                  step={cfg.step}
                  value={val}
                  onChange={(e) => onChangeParam(key, Number(e.target.value))}
                />
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
