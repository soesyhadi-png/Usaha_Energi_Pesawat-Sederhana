export type SimpleMachineType = 'Bidang Miring' | 'Tuas' | 'Katrol';

export type ConceptTabId = 'usaha' | 'energi' | 'pesawat';

export interface LabParams {
  v0: number;
  m: number;
  h0: number;
  F: number;
  s: number;
}

export interface LabRecord extends LabParams {
  Ep0: number;
  Ek0: number;
  Em: number;
  W: number;
  P: number;
  tFlat: number;
}

export interface StudentIdentity {
  nama: string;
  kelas: string;
  absen: string;
  tanggal: string;
}

export interface LkpdState {
  currentStage: number;
  maxReached: number;
  fontScale: number;
  muted: boolean;
  activeConceptTab: ConceptTabId;
  identity: StudentIdentity;
  misi1: {
    pertanyaan: string;
    hipotesis: string;
  };
  misi2: {
    miniAnswers: Record<string, number>;
    miniChecked: boolean;
  };
  misi3: {
    params: LabParams;
    varBebas: string;
    varTerikat: string;
    varKontrol: string;
    catatanLab: string;
    records: LabRecord[];
  };
  misi4: {
    interpretasi: string;
  };
  misi5: {
    alat: SimpleMachineType;
    paramVal: number;
    energiTerbarukan: string;
    alasan: string;
    prediksi: string;
  };
  misi6: {
    kesimpulan: string;
    contohHarian: string;
    refleksi: string;
  };
  misi7: {
    answers: Record<string, number>;
    checked: boolean;
    score: number;
  };
}
