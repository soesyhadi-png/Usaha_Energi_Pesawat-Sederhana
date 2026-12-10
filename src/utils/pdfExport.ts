import { LESSON_CONFIG } from '../config/lessonConfig';
import { LkpdState } from '../types/lkpd';
import { computeGamification, computeSimpleMachine } from './physics';

interface JsPdfInstance {
  setFont: (font: string, style: string) => void;
  setFontSize: (size: number) => void;
  text: (text: string, x: number, y: number) => void;
  autoTable: (opts: Record<string, unknown>) => void;
  lastAutoTable: { finalY: number };
  addPage: () => void;
  addImage: (data: string, format: string, x: number, y: number, w: number, h: number) => void;
  save: (filename: string) => void;
}

export function exportLkpdPdf(
  state: LkpdState,
  chartCanvas: HTMLCanvasElement | null
): { ok: boolean; message: string } {
  const win = window as unknown as {
    jspdf?: { jsPDF: new (opts: Record<string, unknown>) => JsPdfInstance };
  };

  if (!win.jspdf || !win.jspdf.jsPDF) {
    return {
      ok: false,
      message: 'Pustaka PDF (jsPDF) belum termuat. Pastikan koneksi aktif saat membuka halaman.',
    };
  }

  const doc = new win.jspdf.jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const g = computeGamification(state);
  const mac = computeSimpleMachine(state.misi5.alat, state.misi5.paramVal);
  const printDate = new Date().toLocaleDateString('id-ID', {
    day: '2-digit',
    month: 'long',
    year: 'numeric',
  });

  let y = 16;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(14);
  doc.text(`LKPD INTERAKTIF IPA — ${LESSON_CONFIG.school.toUpperCase()}`, 14, y);
  y += 6;
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  doc.text(`Topik: ${LESSON_CONFIG.topic} | ${LESSON_CONFIG.gradePhase}`, 14, y);
  y += 8;

  doc.autoTable({
    startY: y,
    head: [['Identitas Peserta Didik', 'Keterangan']],
    body: [
      ['Nama Lengkap', state.identity.nama],
      ['Kelas / No. Absen', `${state.identity.kelas} / Absen ${state.identity.absen}`],
      ['Tanggal Cetak', printDate],
      ['Level & Skor Evaluasi', `${g.level} | Skor: ${state.misi7.score}/100 | Bintang: ${g.stars}/5`],
    ],
    theme: 'grid',
    styles: { fontSize: 9, cellPadding: 2.5 },
    headStyles: { fillColor: [2, 132, 199] },
  });

  y = doc.lastAutoTable.finalY + 6;
  doc.autoTable({
    startY: y,
    head: [['Tujuan Pembelajaran']],
    body: LESSON_CONFIG.objectives.map((o, i) => [`${i + 1}. ${o}`]),
    theme: 'plain',
    styles: { fontSize: 8.5, cellPadding: 1.8 },
    headStyles: { fillColor: [241, 245, 249], textColor: [15, 23, 42] },
  });

  y = doc.lastAutoTable.finalY + 6;
  const miniCorrect = LESSON_CONFIG.miniQuiz.filter(
    (q) => state.misi2.miniAnswers[q.id] === q.answer
  ).length;

  const answerRows = [
    ['Misi 1 — Pertanyaan', state.misi1.pertanyaan],
    ['Misi 1 — Hipotesis Awal', state.misi1.hipotesis],
    ['Misi 2 — Mini-Kuis', `${miniCorrect}/${LESSON_CONFIG.miniQuiz.length} benar`],
    [
      'Misi 3 — Variabel Percobaan',
      `Bebas: ${state.misi3.varBebas}\nTerikat: ${state.misi3.varTerikat}\nKontrol: ${state.misi3.varKontrol}`,
    ],
    ['Misi 3 — Catatan Lab', state.misi3.catatanLab],
    ['Misi 4 — Interpretasi Grafik', state.misi4.interpretasi],
    [
      'Misi 5 — Rancangan Solusi',
      `Alat: ${state.misi5.alat} (${mac.detail}, KM = ${mac.km.toFixed(1)}x, Fk = ${Math.round(
        mac.Fk
      )} N)\nEnergi Terbarukan: ${state.misi5.energiTerbarukan}\nAlasan: ${state.misi5.alasan}\nPrediksi: ${state.misi5.prediksi}`,
    ],
    ['Misi 6 — Kesimpulan & Hipotesis', state.misi6.kesimpulan],
    ['Misi 6 — Contoh Sehari-hari', state.misi6.contohHarian],
    ['Misi 6 — Refleksi Diri', state.misi6.refleksi],
  ];

  doc.autoTable({
    startY: y,
    head: [['Tahap / Misi', 'Jawaban Peserta Didik']],
    body: answerRows,
    theme: 'grid',
    styles: { fontSize: 8.5, cellPadding: 2.5, overflow: 'linebreak' },
    columnStyles: { 0: { cellWidth: 52, fontStyle: 'bold' }, 1: { cellWidth: 130 } },
    headStyles: { fillColor: [3, 105, 161] },
  });

  doc.addPage();
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(12);
  doc.text('Tabel Data Simulasi Lab Maya (Data Simulasi)', 14, 16);

  doc.autoTable({
    startY: 20,
    head: [['No', 'Ket.', 'v0 (m/s)', 'm (kg)', 'h0 (m)', 'F (N)', 's (m)', 'Ep0 (J)', 'Ek0 (J)', 'W (J)', 'P (W)']],
    body: state.misi3.records.map((r, i) => [
      i + 1,
      'Data Simulasi',
      r.v0,
      r.m,
      r.h0,
      r.F,
      r.s,
      Math.round(r.Ep0),
      Math.round(r.Ek0),
      Math.round(r.W),
      Math.round(r.P),
    ]),
    theme: 'grid',
    styles: { fontSize: 8, cellPadding: 2 },
    headStyles: { fillColor: [234, 88, 12] },
  });

  if (chartCanvas) {
    const imgData = chartCanvas.toDataURL('image/png');
    const chartY = doc.lastAutoTable.finalY + 8;
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(11);
    doc.text('Grafik Data Simulasi Perubahan Energi, Usaha & Daya', 14, chartY);
    doc.addImage(imgData, 'PNG', 14, chartY + 4, 180, 76);
  }

  const safeName = (state.identity.nama || 'Siswa').trim().replace(/[^a-zA-Z0-9_-]+/g, '_');
  const filename = `LKPD_Usaha_Energi_Pesawat_Sederhana_${safeName}.pdf`;
  doc.save(filename);

  return { ok: true, message: `PDF berhasil diunduh: ${filename}` };
}
