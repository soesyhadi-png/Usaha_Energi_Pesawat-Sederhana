import { LabParams } from '../types/lkpd';

export interface StageMeta {
  title: string;
  short: string;
  mascot: string;
  hint1: string;
  hint2: string;
}

export interface MiniQuizItem {
  id: string;
  prompt: string;
  options: string[];
  answer: number;
  explain: string;
}

export interface EvaluationItem {
  id: string;
  question: string;
  options: string[];
  answer: number;
  explain: string;
}

export interface SliderLimit {
  min: number;
  max: number;
  step: number;
  unit: string;
  label: string;
}

/**
 * KONFIGURASI GURU:
 * Ubah teks, identitas sekolah, batas slider, dan soal di objek ini
 * tanpa menyentuh logika simulasi.
 */
export const LESSON_CONFIG = {
  storageKey: 'lkpd_smpn10_jember_usaha_energi_v1',
  school: 'SMP Negeri 10 Jember',
  subject: 'Ilmu Pengetahuan Alam (IPA)',
  gradePhase: 'SMP / Kelas 8 / Fase D',
  topic: 'Usaha, Energi, dan Pesawat Sederhana',
  duration: '3 JP (±120 menit)',
  gravity: 10, // m/s^2 (standar IPA SMP Kurikulum Merdeka)
  classOptions: ['8A', '8B', '8C', '8D', '8E', '8F', '8G', '8H'],
  objectives: [
    'Peserta didik mampu menjelaskan konsep Usaha dan Daya serta menganalisis variabel-variabel yang memengaruhinya melalui percobaan.',
    'Peserta didik mampu mengidentifikasi jenis-jenis energi (kinetik, potensial), menjelaskan hubungan usaha dan energi, serta menyajikan informasi sumber energi terbarukan.',
    'Peserta didik mampu menjelaskan manfaat dan cara kerja berbagai jenis pesawat sederhana serta memilih pesawat sederhana yang tepat untuk menyelesaikan suatu masalah.',
  ],
  assumptions: [
    'Percepatan gravitasi bumi ditetapkan g = 10 m/s².',
    'Lintasan lereng, permukaan datar, dan poros pesawat sederhana dianggap licin sempurna (gaya gesek dan hambatan udara diabaikan).',
    'Pada segmen lereng bebas dorongan, berlaku kekekalan energi mekanik (Em = Ep + Ek konstan); massa papan atau tali pesawat sederhana diabaikan.',
  ],
  sliderLimits: {
    v0: { min: 0, max: 10, step: 1, unit: 'm/s', label: 'Slider Aktivitas (Kecepatan Awal Gerak)' },
    m: { min: 10, max: 100, step: 5, unit: 'kg', label: 'Massa Beban Muatan' },
    h0: { min: 1, max: 8, step: 0.5, unit: 'm', label: 'Ketinggian Awal Lereng' },
    F: { min: 50, max: 300, step: 10, unit: 'N', label: 'Gaya Dorong Segmen Datar' },
    s: { min: 2, max: 10, step: 1, unit: 'm', label: 'Jarak Dorong Segmen Datar' },
  } as Record<keyof LabParams, SliderLimit>,
  stages: [
    {
      title: 'Identitas',
      short: '0. Identitas',
      mascot:
        'Halo sobat mekanik! Aku Umoy Soesy dari Bengkel Karya Jember. Hari ini kita akan membantu petani di lereng Jember mengangkut hasil panen kopi dan merancang energi bersih desa lewat 8 misi!',
      hint1: 'Isi nama lengkap, pilih kelas 8A–8H, dan masukkan nomor absenmu agar laporan PDF tercatat rapi.',
      hint2: 'Tanggal terisi otomatis. Setelah nama dan nomor absen terisi, tekan Mulai Misi 1.',
    },
    {
      title: 'Masalah',
      short: '1. Masalah',
      mascot:
        'Amati peristiwa di tanjakan Gumitir dan gudang panen Jember! Mengapa mendorong karung lewat papan miring terasa lebih ringan, dan mengapa gerobak meluncur lebih kencang saat menuruni lereng?',
      hint1: 'Perhatikan perubahan ketinggian, kelajuan gerak, dan panjang lintasan saat mendorong beban.',
      hint2: 'Tulis satu pertanyaan ilmiah (diawali Mengapa/Bagaimana) dan dugaan awal (hipotesis) milikmu.',
    },
    {
      title: 'Konsep',
      short: '2. Konsep',
      mascot:
        'Sebelum bereksperimen di Lab Maya, pelajari 3 kartu konsep inti berikut lalu kerjakan mini-kuis pencocokan di bawahnya!',
      hint1: 'Buka ketiga tab materi (Usaha & Daya, Energi & Terbarukan, Pesawat Sederhana) agar memahami rumusnya.',
      hint2: 'Ingat: W = F × s, Ep dipengaruhi ketinggian h, Ek dipengaruhi kelajuan v.',
    },
    {
      title: 'Lab Maya',
      short: '3. Lab Maya',
      mascot:
        'Selamat datang di Lab Maya Perubahan Energi! Geser Slider Aktivitas, massa, ketinggian, dan gaya dorong. Jalankan simulasi lalu tekan Rekam Data minimal 3 kali dengan nilai berbeda!',
      hint1: 'Ubah salah satu variabel (misal Slider Aktivitas atau Ketinggian), klik Jalankan untuk melihat gerak, lalu klik Rekam Data.',
      hint2: 'Variabel bebas adalah besaran yang kamu ubah-ubah, variabel terikat adalah hasil yang diamati (Ep, Ek, W, P).',
    },
    {
      title: 'Olah Data',
      short: '4. Olah Data',
      mascot:
        'Bagus sekali! Data simulasimu otomatis dihitung dan digambar menjadi grafik batang energi serta usaha-daya. Sekarang analisis pola pada grafiknya.',
      hint1: 'Bandingkan tinggi batang Ep Awal, Ek Awal, Usaha W, dan Daya P antar percobaan.',
      hint2: 'Saat Slider Aktivitas (v₀) diperbesar 2 kali lipat, perhatikan bagaimana Ek Awal meningkat 4 kali lipat!',
    },
    {
      title: 'Solusi',
      short: '5. Solusi',
      mascot:
        'Saatnya merancang solusi di Bengkel Karya Jember! Uji pesawat sederhana terbaik untuk menaikkan karung kopi 60 kg (600 N) ke truk setinggi 1,5 m dan pilih sumber energi terbarukan desa.',
      hint1: 'Bandingkan gaya kuasa (Fk) dan keuntungan mekanis (KM) antara Bidang Miring, Tuas, dan Katrol.',
      hint2: 'Pilih rancangan yang membuat gaya kuasa aman bagi pekerja serta sesuaikan energi terbarukan dengan potensi alam Jember.',
    },
    {
      title: 'Simpulan',
      short: '6. Simpulan',
      mascot:
        'Mari bandingkan hipotesis awalmu di Misi 1 dengan bukti data Lab Maya! Kaitkan juga dengan kejadian sehari-hari di sekitar kita.',
      hint1: 'Nyatakan apakah dugaan awalmu terbukti oleh data simulasi, lalu jelaskan hubungan Ep, Ek, Usaha, dan Pesawat Sederhana.',
      hint2: 'Contoh lokal bisa berupa papan miring muat barang, katrol timba sumur, jungkat-jungkit, atau kincir air sungai.',
    },
    {
      title: 'Evaluasi',
      short: '7. Evaluasi',
      mascot:
        'Uji kemampuan akhirmu lewat 5 soal pilihan ganda berikut. Perhatikan rumus dan satuannya sebelum menekan Periksa & Hitung Skor!',
      hint1: 'Gunakan g = 10 m/s². Pastikan satuan: Usaha (Joule), Daya (Watt), Gaya (Newton).',
      hint2: 'Jika benda didorong tetapi tidak berpindah (s = 0), maka Usaha W = 0 Joule.',
    },
    {
      title: 'Rekap PDF',
      short: '8. Rekap PDF',
      mascot:
        'Misi Ahli Mekanik tuntas! Cek pencapaian lencana dan unduh laporan PDF lengkapmu beserta grafik hasil percobaan.',
      hint1: 'Pastikan seluruh tahap 0–7 sudah lengkap agar tombol Unduh PDF aktif.',
      hint2: 'File PDF otomatis dinamai LKPD_Usaha_Energi_Pesawat_Sederhana_NamaSiswa.pdf.',
    },
  ] as StageMeta[],
  miniQuiz: [
    {
      id: 'mq1',
      prompt: 'Seorang mekanik mendorong peti bermassa 20 kg dengan gaya 80 N sejauh 3 m. Besar Usaha yang dilakukan adalah ...',
      options: ['240 J', '160 J', '60 J'],
      answer: 0,
      explain: 'W = F × s = 80 N × 3 m = 240 J.',
    },
    {
      id: 'mq2',
      prompt: 'Ketika gerobak meluncur menuruni lereng tanpa gesekan, perubahan energi utama yang terjadi adalah ...',
      options: [
        'Energi Kinetik berubah menjadi Energi Potensial',
        'Energi Potensial berubah menjadi Energi Kinetik',
        'Energi Mekanik berkurang menjadi nol',
      ],
      answer: 1,
      explain: 'Saat turun, ketinggian h berkurang (Ep turun) dan kelajuan v bertambah (Ek naik), sementara Em konstan.',
    },
    {
      id: 'mq3',
      prompt: 'Untuk menaikkan drum berat ke bak truk agar gaya dorong lebih kecil, pesawat sederhana yang paling tepat adalah ...',
      options: ['Katrol tetap tunggal', 'Bidang miring (papan landai)', 'Roda berporos kecil'],
      answer: 1,
      explain: 'Bidang miring memperpanjang jarak s sehingga gaya kuasa Fk = w × h / s menjadi lebih kecil.',
    },
    {
      id: 'mq4',
      prompt: 'Sumber energi terbarukan yang memanfaatkan aliran air sungai berarus di lereng pegunungan adalah ...',
      options: ['PLTU Batubara', 'PLTMH (Mikrohidro)', 'Generator Diesel'],
      answer: 1,
      explain: 'PLTMH mengubah energi potensial dan kinetik air sungai menjadi energi listrik secara berkelanjutan.',
    },
  ] as MiniQuizItem[],
  evaluation: [
    {
      id: 'q1',
      question: '1. Pak Tono mendorong dinding gudang sekuat tenaga dengan gaya 250 N selama 10 detik, tetapi dinding tidak bergeser sama sekali. Besar usaha fisika yang dilakukan Pak Tono adalah ...',
      options: ['0 Joule', '25 Joule', '2.500 Joule', '250 Joule'],
      answer: 0,
      explain: 'Usaha W = F × s. Karena dinding tidak berpindah (s = 0 m), maka W = 250 × 0 = 0 Joule.',
    },
    {
      id: 'q2',
      question: '2. Mesin katrol bengkel melakukan usaha sebesar 1.800 J untuk mengangkat mesin dalam waktu 6 detik. Daya mesin katrol tersebut adalah ...',
      options: ['10.800 Watt', '300 Watt', '180 Watt', '30 Watt'],
      answer: 1,
      explain: 'Daya P = W / t = 1.800 J / 6 s = 300 Watt.',
    },
    {
      id: 'q3',
      question: '3. Sebuah karung kopi bermassa 40 kg berada di rak gudang setinggi 3 meter (g = 10 m/s²). Energi potensial gravitasi karung tersebut adalah ...',
      options: ['120 Joule', '400 Joule', '1.200 Joule', '3.000 Joule'],
      answer: 2,
      explain: 'Ep = m × g × h = 40 kg × 10 m/s² × 3 m = 1.200 Joule.',
    },
    {
      id: 'q4',
      question: '4. Pesepeda bergerak dengan kelajuan 4 m/s. Ketika ia meningkatkan aktivitas kayuhan hingga kelajuannya menjadi 8 m/s (2 kali semula), energi kinetiknya menjadi ...',
      options: ['Tetap sama', '2 kali semula', '4 kali semula', '8 kali semula'],
      answer: 2,
      explain: 'Ek = ½ m v². Karena Ek sebanding dengan kuadrat kelajuan (v²), jika v menjadi 2× semula maka Ek menjadi 2² = 4× semula.',
    },
    {
      id: 'q5',
      question: '5. Pekerja ingin menaikkan peti seberat 600 N ke bak truk setinggi 1,5 m menggunakan papan bidang miring licin sepanjang 4,5 m. Keuntungan mekanis (KM) dan gaya dorong minimal adalah ...',
      options: [
        'KM = 3 dan gaya = 200 N',
        'KM = 4,5 dan gaya = 150 N',
        'KM = 2 dan gaya = 300 N',
        'KM = 3 dan gaya = 600 N',
      ],
      answer: 0,
      explain: 'KM = s / h = 4,5 / 1,5 = 3. Gaya kuasa minimal Fk = w / KM = 600 N / 3 = 200 N.',
    },
  ] as EvaluationItem[],
  references: [
    'Buku Ilmu Pengetahuan Alam SMP/MTs Kelas VIII Kurikulum Merdeka — Kementerian Pendidikan, Kebudayaan, Riset, dan Teknologi RI (Materi Usaha, Energi, dan Pesawat Sederhana).',
    'Prinsip Mekanika Klasik (Hukum Kekekalan Energi Mekanik dan Teorema Usaha-Energi) untuk pendidikan menengah pertama.',
    'Informasi Energi Baru Terbarukan (Mikrohidro/PLTMH, Surya, Biomassa) — Kementerian Energi dan Sumber Daya Mineral (ESDM).',
  ],
};
