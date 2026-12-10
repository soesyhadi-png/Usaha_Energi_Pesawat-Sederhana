import { LESSON_CONFIG } from '../config/lessonConfig';
import { LabParams, LkpdState, SimpleMachineType } from '../types/lkpd';

export interface PhysicsResult {
  Ep0: number;
  Ek0: number;
  Em: number;
  vBase: number;
  a: number;
  tFlat: number;
  W: number;
  P: number;
  vEnd: number;
}

export function computePhysics(p: LabParams): PhysicsResult {
  const g = LESSON_CONFIG.gravity;
  const Ep0 = p.m * g * p.h0;
  const Ek0 = 0.5 * p.m * p.v0 * p.v0;
  const Em = Ep0 + Ek0;
  const vBase = Math.sqrt(p.v0 * p.v0 + 2 * g * p.h0);
  const a = p.F / p.m;
  const tFlat = (-vBase + Math.sqrt(vBase * vBase + 2 * a * p.s)) / a;
  const W = p.F * p.s;
  const P = W / tFlat;
  const vEnd = vBase + a * tFlat;
  return { Ep0, Ek0, Em, vBase, a, tFlat, W, P, vEnd };
}

export function computeSimpleMachine(alat: SimpleMachineType, paramVal: number) {
  const w = 600; // 60 kg * 10 m/s^2
  const h = 1.5; // m
  let km = 1;
  let detail = '';

  if (alat === 'Bidang Miring') {
    km = paramVal / h;
    detail = `Panjang papan s = ${paramVal.toFixed(1)} m, tinggi truk h = ${h.toFixed(1)} m`;
  } else if (alat === 'Tuas') {
    const lb = 0.5;
    km = paramVal / lb;
    detail = `Lengan kuasa Lk = ${paramVal.toFixed(1)} m, lengan beban Lb = ${lb.toFixed(1)} m`;
  } else {
    km = Math.max(1, Math.round(paramVal));
    detail = `Jumlah tali penahan n = ${km}`;
  }

  const Fk = w / km;
  return { w, h, km, Fk, detail };
}

export function activityLevelLabel(v0: number): string {
  if (v0 === 0) return 'Diam (0 m/s)';
  if (v0 <= 3) return 'Santai';
  if (v0 <= 6) return 'Sedang';
  if (v0 <= 8) return 'Cepat';
  return 'Maksimal';
}

export function isStageValid(state: LkpdState, idx: number): boolean {
  if (idx === 0) {
    return state.identity.nama.trim().length >= 2 && Number(state.identity.absen) >= 1;
  }
  if (idx === 1) {
    return state.misi1.pertanyaan.trim().length >= 8 && state.misi1.hipotesis.trim().length >= 8;
  }
  if (idx === 2) {
    return (
      Object.keys(state.misi2.miniAnswers).length === LESSON_CONFIG.miniQuiz.length &&
      state.misi2.miniChecked
    );
  }
  if (idx === 3) {
    return (
      state.misi3.records.length >= 3 &&
      state.misi3.varBebas.trim().length >= 3 &&
      state.misi3.varTerikat.trim().length >= 3 &&
      state.misi3.varKontrol.trim().length >= 3 &&
      state.misi3.catatanLab.trim().length >= 6
    );
  }
  if (idx === 4) {
    return state.misi4.interpretasi.trim().length >= 10;
  }
  if (idx === 5) {
    return state.misi5.alasan.trim().length >= 8 && state.misi5.prediksi.trim().length >= 5;
  }
  if (idx === 6) {
    return (
      state.misi6.kesimpulan.trim().length >= 10 &&
      state.misi6.contohHarian.trim().length >= 6 &&
      state.misi6.refleksi.trim().length >= 6
    );
  }
  if (idx === 7) {
    return (
      Object.keys(state.misi7.answers).length === LESSON_CONFIG.evaluation.length &&
      state.misi7.checked
    );
  }
  return true;
}

export function computeGamification(state: LkpdState) {
  let completed = 0;
  for (let i = 0; i <= 7; i++) {
    if (isStageValid(state, i)) completed++;
  }
  const basePoints =
    completed * 50 +
    Math.min(state.misi3.records.length, 5) * 15 +
    (state.misi7.checked ? state.misi7.score : 0);
  const stars = Math.min(5, Math.floor(completed / 2) + (state.misi7.score >= 80 ? 1 : 0));
  let level = 'Mekanik Pemula';
  if (completed >= 4) level = 'Teknisi Andal';
  if (completed >= 7 && state.misi7.score >= 60) level = 'Ahli Mekanik Muda';
  const pct = Math.round((completed / 8) * 100);
  return { completed, basePoints, stars, level, pct };
}
