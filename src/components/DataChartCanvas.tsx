import React, { useEffect } from 'react';
import { LabRecord } from '../types/lkpd';

interface DataChartCanvasProps {
  records: LabRecord[];
  canvasRef: React.RefObject<HTMLCanvasElement | null>;
  hidden?: boolean;
}

export const DataChartCanvas: React.FC<DataChartCanvasProps> = ({
  records,
  canvasRef,
  hidden = false,
}) => {
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const W = canvas.width;
    const H = canvas.height;
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, W, H);

    if (!records.length) {
      ctx.fillStyle = '#64748B';
      ctx.font = '600 14px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('Belum ada data simulasi. Rekam minimal 3 percobaan di Misi 3.', W / 2, H / 2);
      return;
    }

    const padL = 62;
    const padR = 24;
    const padT = 44;
    const padB = 46;
    const plotW = W - padL - padR;
    const plotH = H - padT - padB;
    const maxVal = Math.max(500, ...records.map((r) => Math.max(r.Em, r.W, r.P)));

    ctx.strokeStyle = '#E2E8F0';
    ctx.lineWidth = 1;
    for (let i = 0; i <= 4; i++) {
      const y = padT + (plotH * i) / 4;
      ctx.beginPath();
      ctx.moveTo(padL, y);
      ctx.lineTo(W - padR, y);
      ctx.stroke();

      const labelVal = Math.round(maxVal * (1 - i / 4));
      ctx.fillStyle = '#475569';
      ctx.font = '11px monospace';
      ctx.textAlign = 'right';
      ctx.fillText(String(labelVal), padL - 8, y + 4);
    }

    const groupW = plotW / records.length;
    const series: Array<{ key: keyof LabRecord; name: string; color: string }> = [
      { key: 'Ep0', name: 'Ep Awal (J)', color: '#0284C7' },
      { key: 'Ek0', name: 'Ek Awal (J)', color: '#EA580C' },
      { key: 'W', name: 'Usaha W (J)', color: '#059669' },
      { key: 'P', name: 'Daya P (W)', color: '#6366F1' },
    ];
    const barW = Math.min(26, (groupW - 18) / series.length);

    records.forEach((r, idx) => {
      const gx = padL + idx * groupW + (groupW - barW * series.length - 9) / 2;
      series.forEach((s, si) => {
        const val = Number(r[s.key]);
        const bh = (val / maxVal) * plotH;
        const bx = gx + si * (barW + 3);
        const by = padT + plotH - bh;
        ctx.fillStyle = s.color;
        ctx.fillRect(bx, by, barW, bh);
      });
      ctx.fillStyle = '#0F172A';
      ctx.font = 'bold 11px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(`Uji ${idx + 1}`, padL + idx * groupW + groupW / 2, H - 20);
    });

    let lx = padL;
    series.forEach((s) => {
      ctx.fillStyle = s.color;
      ctx.fillRect(lx, 12, 12, 12);
      ctx.fillStyle = '#0F172A';
      ctx.font = 'bold 11px sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText(s.name, lx + 16, 22);
      lx += 118;
    });
  }, [records, canvasRef]);

  return (
    <canvas
      ref={canvasRef}
      width={760}
      height={320}
      className={hidden ? 'hidden' : 'w-full h-auto block rounded-2xl border border-slate-300 bg-white'}
      aria-label="Grafik perbandingan energi potensial, energi kinetik, usaha, dan daya"
    />
  );
};
