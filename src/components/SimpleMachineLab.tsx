import React, { useEffect, useRef } from 'react';
import { SimpleMachineType } from '../types/lkpd';
import { computeSimpleMachine } from '../utils/physics';

interface SimpleMachineLabProps {
  alat: SimpleMachineType;
  paramVal: number;
  energiTerbarukan: string;
  onChangeAlat: (alat: SimpleMachineType) => void;
  onChangeParamVal: (val: number) => void;
  onChangeEnergi: (val: string) => void;
}

export const SimpleMachineLab: React.FC<SimpleMachineLabProps> = ({
  alat,
  paramVal,
  energiTerbarukan,
  onChangeAlat,
  onChangeParamVal,
  onChangeEnergi,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const cfgParam =
    alat === 'Bidang Miring'
      ? { min: 2.0, max: 6.0, step: 0.5, label: 'Panjang Papan Miring (s)', unit: 'm' }
      : alat === 'Tuas'
      ? { min: 1.0, max: 4.0, step: 0.5, label: 'Panjang Lengan Kuasa (Lk)', unit: 'm' }
      : { min: 1, max: 4, step: 1, label: 'Jumlah Tali Penahan Katrol (n)', unit: 'tali' };

  const safeParam =
    paramVal < cfgParam.min || paramVal > cfgParam.max
      ? (cfgParam.min + cfgParam.max) / 2
      : paramVal;

  const res = computeSimpleMachine(alat, safeParam);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const W = canvas.width;
    const H = canvas.height;
    ctx.clearRect(0, 0, W, H);
    ctx.fillStyle = '#F8FAFC';
    ctx.fillRect(0, 0, W, H);

    ctx.fillStyle = '#CBD5E1';
    ctx.fillRect(0, 225, W, 35);

    if (alat === 'Bidang Miring') {
      ctx.fillStyle = '#0284C7';
      ctx.fillRect(360, 125, 140, 80);
      ctx.fillStyle = '#1E293B';
      ctx.beginPath();
      ctx.arc(400, 215, 16, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(470, 215, 16, 0, Math.PI * 2);
      ctx.fill();

      const startX = Math.max(40, 360 - safeParam * 50);
      ctx.strokeStyle = '#B45309';
      ctx.lineWidth = 10;
      ctx.beginPath();
      ctx.moveTo(startX, 222);
      ctx.lineTo(360, 128);
      ctx.stroke();

      const mx = (startX + 360) / 2;
      const my = (222 + 128) / 2 - 14;
      ctx.fillStyle = '#78350F';
      ctx.fillRect(mx - 18, my - 14, 36, 24);
      ctx.fillStyle = '#FFFFFF';
      ctx.font = 'bold 11px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('600 N', mx, my + 2);
    } else if (alat === 'Tuas') {
      const fulcrumX = 160;
      ctx.fillStyle = '#475569';
      ctx.beginPath();
      ctx.moveTo(fulcrumX, 175);
      ctx.lineTo(fulcrumX - 20, 225);
      ctx.lineTo(fulcrumX + 20, 225);
      ctx.closePath();
      ctx.fill();

      const leverLen = 65 + safeParam * 65;
      ctx.strokeStyle = '#0369A1';
      ctx.lineWidth = 10;
      ctx.beginPath();
      ctx.moveTo(75, 178);
      ctx.lineTo(fulcrumX + leverLen, 162);
      ctx.stroke();

      ctx.fillStyle = '#78350F';
      ctx.fillRect(60, 146, 36, 28);
      ctx.fillStyle = '#FFFFFF';
      ctx.font = 'bold 10px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('600N', 78, 164);

      ctx.fillStyle = '#EA580C';
      ctx.font = 'bold 12px sans-serif';
      ctx.fillText(`↓ Fk = ${Math.round(res.Fk)} N`, fulcrumX + leverLen - 10, 146);
    } else {
      ctx.fillStyle = '#334155';
      ctx.fillRect(140, 24, 240, 14);
      const n = Math.max(1, Math.round(safeParam));
      const cx = 260;
      ctx.strokeStyle = '#0F172A';
      ctx.lineWidth = 2.5;
      for (let i = 0; i < n; i++) {
        const rx = cx - 22 + i * 14;
        ctx.beginPath();
        ctx.moveTo(rx, 38);
        ctx.lineTo(rx, 155);
        ctx.stroke();
      }
      ctx.fillStyle = '#0284C7';
      ctx.beginPath();
      ctx.arc(cx, 56, 18, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#78350F';
      ctx.fillRect(cx - 24, 155, 48, 34);
      ctx.fillStyle = '#FFFFFF';
      ctx.font = 'bold 11px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('600 N', cx, 176);
    }

    ctx.fillStyle = '#0F172A';
    ctx.font = 'bold 13px sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(`KM = ${res.km.toFixed(1)}× · Gaya Kuasa Fk = ${Math.round(res.Fk)} N`, 16, 24);
  }, [alat, safeParam, res.Fk, res.km]);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
      <div className="lg:col-span-6">
        <div className="rounded-2xl overflow-hidden border border-slate-300 bg-slate-50">
          <canvas
            ref={canvasRef}
            width={540}
            height={260}
            className="w-full h-auto block"
            aria-label="Simulator bengkel pesawat sederhana"
          />
        </div>
        <div className="mt-3 p-3.5 rounded-xl bg-slate-50 border border-slate-200 text-sm text-slate-700">
          Beban tetap: <strong>600 N</strong> (60 kg), tinggi bak truk: <strong>1,5 m</strong> (Usaha
          angkat ideal = 900 J). Asumsi: papan/poros/tali licin sempurna dan massanya diabaikan.
        </div>
      </div>

      <div className="lg:col-span-6 space-y-4">
        <div>
          <label htmlFor="selAlat" className="block text-sm font-bold text-slate-800 mb-1.5">
            1. Pilih Jenis Pesawat Sederhana
          </label>
          <select
            id="selAlat"
            value={alat}
            onChange={(e) => onChangeAlat(e.target.value as SimpleMachineType)}
            className="w-full min-h-[44px] px-3.5 rounded-xl border border-slate-300 bg-white text-slate-900"
          >
            <option value="Bidang Miring">Bidang Miring (Papan Landai)</option>
            <option value="Tuas">Tuas / Pengungkit</option>
            <option value="Katrol">Sistem Katrol</option>
          </select>
        </div>

        <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200">
          <div className="flex justify-between items-center gap-2 mb-2">
            <label htmlFor="slMachine" className="text-sm font-bold text-slate-800">
              {cfgParam.label}
            </label>
            <span className="font-mono text-sm font-bold text-sky-700 tabular-nums">
              {safeParam} {cfgParam.unit}
            </span>
          </div>
          <input
            id="slMachine"
            type="range"
            className="mech-slider"
            min={cfgParam.min}
            max={cfgParam.max}
            step={cfgParam.step}
            value={safeParam}
            onChange={(e) => onChangeParamVal(Number(e.target.value))}
          />
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
            <div className="text-xs font-semibold text-slate-500">Keuntungan Mekanis (KM)</div>
            <div className="font-mono font-bold text-lg text-slate-900 tabular-nums">
              {res.km.toFixed(1)}×
            </div>
          </div>
          <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
            <div className="text-xs font-semibold text-slate-500">Gaya Kuasa Minimal (Fk)</div>
            <div className="font-mono font-bold text-lg text-orange-600 tabular-nums">
              {Math.round(res.Fk)} N
            </div>
          </div>
        </div>

        <div>
          <label htmlFor="selEnergi" className="block text-sm font-bold text-slate-800 mb-1.5">
            2. Pilih Sumber Energi Terbarukan Gudang Desa Jember
          </label>
          <select
            id="selEnergi"
            value={energiTerbarukan}
            onChange={(e) => onChangeEnergi(e.target.value)}
            className="w-full min-h-[44px] px-3.5 rounded-xl border border-slate-300 bg-white text-slate-900"
          >
            <option value="PLTMH (Mikrohidro Aliran Sungai)">
              PLTMH (Mikrohidro Aliran Sungai Lereng Argopuro)
            </option>
            <option value="Panel Surya Atap Gudang">Panel Surya Atap Gudang</option>
            <option value="Biogas Limbah Pertanian & Ternak">
              Biogas Limbah Pertanian &amp; Ternak
            </option>
          </select>
        </div>
      </div>
    </div>
  );
};
