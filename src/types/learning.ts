export type Jenjang = 'SD' | 'SMP' | 'SMA' | 'SMK';
export type Fase = 'A' | 'B' | 'C' | 'D' | 'E' | 'F';
export type Semester = 'Ganjil' | 'Genap';

export type DocumentType =
  | 'prota'
  | 'promes'
  | 'cp'
  | 'atp'
  | 'modul_ajar'
  | 'bahan_ajar'
  | 'lkpd'
  | 'media'
  | 'asesmen'
  | 'rubrik'
  | 'remedial'
  | 'jurnal';

export type ViewRoute = 'overview' | 'identitas' | DocumentType;

export interface TeacherIdentity {
  namaGuru: string;
  nipGuru: string;
  pangkatGolongan: string;
  namaKepalaSekolah: string;
  nipKepalaSekolah: string;
  namaSekolah: string;
  npsn: string;
  kotaPenetapan: string;
  tanggalPenetapan: string;
  jenjang: Jenjang;
  fase: Fase;
  kelas: string;
  mataPelajaran: string;
  semester: Semester;
  tahunAjaran: string;
  jpPerMinggu: number;
  menitPerJP: number;
  pokokBahasan: string;
  jumlahMingguEfektif: number;
  karakteristikPesertaDidik: string;
  saranaPrasarana: string;
}

export interface CitationSource {
  title?: string;
  url: string;
}

export interface CPElement {
  id: string;
  namaElemen: string;
  cpResmi: string;
  isOfficialQuote: boolean;
  interpretasiAI: string;
  deskripsiKompetensi: string;
}

export interface CPData {
  statusVerifikasi: 'rancangan_ai' | 'referensi_terverifikasi';
  teacherConfirmed: boolean;
  confirmedAt?: string;
  sumberReferensi: string;
  tanggalAkses: string;
  catatanValidasi: string;
  citations: CitationSource[];
  elements: CPElement[];
}

export interface TujuanPembelajaran {
  id: string;
  kode: string;
  elemenId: string;
  namaElemen: string;
  rumusanTP: string;
  materiPokok: string;
  semester: Semester;
  alokasiJP: number;
  jumlahMinggu: number;
  urutan: number;
  indikatorKetercapaian: string[];
  profilPelajarPancasila: string[];
}

export interface ProtaNarrative {
  rasional: string;
  catatanDistribusi: string;
  ketentuanEvaluasi: string;
}

export interface PromesSchedule {
  bulanList: string[];
  allocations: Record<string, number[]>; // key: tpId, value: array of JP per week slot (bulanList.length * 4)
  mingguAsesmenSumatif: { bulanIndex: number; mingguKe: number; keterangan: string }[];
  catatanMingguEfektif: string;
}

export interface ModulAjarContent {
  judulModul: string;
  topikUtama: string;
  jumlahPertemuan: number;
  modelPembelajaran: string;
  metodePembelajaran: string;
  kompetensiAwal: string[];
  targetPesertaDidik: string;
  identifikasi?: {
    karakteristikPesertaDidik: string;
    karakteristikMateri: string;
    dimensiProfilLulusan: string[];
  };
  praktikPedagogis?: {
    model: string;
    pendekatan: string;
    metode: string;
  };
  kemitraanPembelajaran?: string;
  lingkunganPembelajaran?: string;
  pemanfaatanDigital?: string;
  pemahamanBermakna: string[];
  pertanyaanPemantik: string[];
  tujuanPertemuan: string[];
  kegiatanPembelajaran: Array<{
    pertemuanKe: number;
    fokusMateri: string;
    durasiMenit: number;
    pendahuluan: string[];
    inti: string[];
    intiMemahami?: string[];
    intiMengaplikasi?: string[];
    intiMerefleksi?: string[];
    penutup: string[];
  }>;
  diferensiasi: {
    konten: string;
    proses: string;
    produk: string;
  };
  asesmenRingkas: {
    diagnostik: string;
    formatif: string;
    sumatif: string;
  };
  teknikDanInstrumenPenilaian?: Array<{
    jenis: string;
    teknik: string;
    instrumen: string;
  }>;
  rubrikRingkas?: Array<{
    aspek: string;
    baruBerkembang: string;
    layak: string;
    cakap: string;
    mahir: string;
  }>;
  mediaDanSumber?: {
    mediaPembelajaran: string[];
    alatDanBahan: string[];
    sumberBelajar: string[];
    referensiPembelajaran: string[];
  };
  lampiran?: {
    lkpdRingkas: string;
    bahanAjarRingkas: string;
    instrumenAsesmenRingkas: string;
    rubrikPenilaianRingkas: string;
  };
  pengayaanDanRemedial: {
    remedial: string;
    pengayaan: string;
  };
  refleksiGuru: string[];
  refleksiPesertaDidik: string[];
  glosarium: Array<{ istilah: string; arti: string }>;
  daftarPustaka: string[];
}

export interface BahanAjarContent {
  judulBahanAjar: string;
  pengantar: string;
  petaKonsep: string[];
  bagianMateri: Array<{
    subjudul: string;
    kodeTP: string;
    uraian: string;
    contohKontekstual: string;
    poinPenting: string[];
  }>;
  rangkuman: string[];
  latihanMandiri: Array<{ pertanyaan: string; petunjuk: string }>;
  glosarium: Array<{ istilah: string; definisi: string }>;
  referensi: string[];
}

export interface LKPDItem {
  nomorLKPD: number;
  pokokBahasan: string;
  kodeTP: string;
  judulLKPD: string;
  subjudul: string;
  alokasiWaktu?: string;
  petunjukBelajar: string[];
  alatDanBahan: string[];
  sumberBelajar: string;
  aktivitas: Array<{
    nomor: number;
    judulAktivitas: string;
    tujuanAktivitas: string;
    langkahKerja: string[];
    tabelHeader?: string[];
    jumlahBarisTabel?: number;
    ruangJawabanHint: string;
  }>;
  pertanyaanDiskusi: string[];
  panduanKesimpulan: string;
  refleksiSingkat: string[];
}

export interface LKPDContent {
  judulLKPD: string;
  subjudul: string;
  petunjukBelajar: string[];
  alatDanBahan: string[];
  sumberBelajar: string;
  aktivitas: Array<{
    nomor: number;
    judulAktivitas: string;
    tujuanAktivitas: string;
    langkahKerja: string[];
    tabelHeader?: string[];
    jumlahBarisTabel?: number;
    ruangJawabanHint: string;
  }>;
  pertanyaanDiskusi: string[];
  panduanKesimpulan: string;
  refleksiSingkat: string[];
  daftarLKPD?: LKPDItem[];
}

export interface MediaPembelajaranContent {
  judulPaketMedia: string;
  prinsipPemilihan: string;
  daftarMedia: Array<{
    namaMedia: string;
    jenis: string;
    kesesuaianSarpras: string;
    tujuanPenggunaan: string;
    langkahPenggunaan: string;
    kodeTP: string;
  }>;
  rancanganSlide: Array<{
    slideKe: number;
    judulSlide: string;
    poinUtama: string[];
    visualSaran: string;
    catatanGuru: string;
  }>;
  alternatifLuring: string;
}

export interface AsesmenContent {
  judulAsesmen: string;
  diagnostik: Array<{ pertanyaan: string; tujuan: string; tindakLanjut: string }>;
  kisiKisi: Array<{
    no: number;
    kodeTP: string;
    materi: string;
    indikatorSoal: string;
    levelKognitif: string;
    bentukSoal: string;
    nomorSoal: string;
    bobot: number;
  }>;
  soalPilihanGanda: Array<{
    nomor: number;
    kodeTP: string;
    pertanyaan: string;
    opsi: string[];
    kunci: string;
    pembahasan: string;
  }>;
  soalUraian: Array<{
    nomor: number;
    kodeTP: string;
    pertanyaan: string;
    pedomanPenskoran: string;
    skorMaksimal: number;
  }>;
  rumusNilai: string;
}

export interface RubrikContent {
  judulRubrik: string;
  pendekatanKKTP: string;
  intervalKKTP: Array<{
    rentang: string;
    kategori: string;
    tindakLanjut: string;
  }>;
  kriteriaRubrik: Array<{
    aspek: string;
    kodeTP: string;
    bobotPersen: number;
    baruBerkembang: string;
    layak: string;
    cakap: string;
    mahir: string;
  }>;
  panduanKonversiNilai: string;
}

export interface RemedialContent {
  judulProgram: string;
  kriteriaKetuntasan: string;
  strategiRemedial: Array<{
    polaKesulitan: string;
    metodeRemedial: string;
    bentukTugas: string;
    alokasiWaktu: string;
    kodeTP: string;
  }>;
  strategiPengayaan: Array<{
    sasaran: string;
    kegiatanTantangan: string;
    produkAkhir: string;
    kodeTP: string;
  }>;
  jadwalPelaksanaan: string;
  instrumenTindakLanjut: string[];
}

export interface JurnalEntry {
  id: string;
  pertemuanKe: number;
  tanggal: string;
  jamKe: string;
  kodeTP: string;
  materiPokok: string;
  metode: string;
  jumlahHadir: number;
  jumlahTidakHadir: number;
  ketercapaian: 'Tercapai' | 'Tercapai Sebagian' | 'Perlu Pengulangan';
  hambatan: string;
  tindakLanjut: string;
  refleksiGuru: string;
}

export interface GeneratedDocMeta {
  generatedAt: string;
  syncedVersion: number;
  selectedTpIds?: string[];
  customInstruction?: string;
}

export interface GeneratedDocuments {
  prota?: { meta: GeneratedDocMeta; data: ProtaNarrative };
  promes?: { meta: GeneratedDocMeta; data: PromesSchedule };
  modul_ajar?: { meta: GeneratedDocMeta; data: ModulAjarContent };
  bahan_ajar?: { meta: GeneratedDocMeta; data: BahanAjarContent };
  lkpd?: { meta: GeneratedDocMeta; data: LKPDContent };
  media?: { meta: GeneratedDocMeta; data: MediaPembelajaranContent };
  asesmen?: { meta: GeneratedDocMeta; data: AsesmenContent };
  rubrik?: { meta: GeneratedDocMeta; data: RubrikContent };
  remedial?: { meta: GeneratedDocMeta; data: RemedialContent };
}

export interface MasterLearningData {
  identity: TeacherIdentity;
  identitySaved: boolean;
  masterVersion: number;
  lastUpdated: string;
  cp: CPData;
  tpList: TujuanPembelajaran[];
  promesSchedule: PromesSchedule;
  jurnalEntries: JurnalEntry[];
  generatedDocs: GeneratedDocuments;
}

export interface DocMenuItem {
  id: DocumentType;
  number: string;
  shortTitle: string;
  fullTitle: string;
  group: 'Perencanaan Kurikulum' | 'Pelaksanaan Pembelajaran' | 'Asesmen & Tindak Lanjut';
  description: string;
}

export const DOC_MENU_ITEMS: DocMenuItem[] = [
  {
    id: 'prota',
    number: '01',
    shortTitle: 'Program Tahunan (Prota)',
    fullTitle: 'Program Tahunan (Prota)',
    group: 'Perencanaan Kurikulum',
    description: 'Distribusi materi, TP, dan alokasi JP selama satu tahun ajaran.',
  },
  {
    id: 'promes',
    number: '02',
    shortTitle: 'Program Semester (Promes)',
    fullTitle: 'Program Semester (Promes)',
    group: 'Perencanaan Kurikulum',
    description: 'Matriks jadwal mingguan dan bulanan selaras dengan Prota.',
  },
  {
    id: 'cp',
    number: '03',
    shortTitle: 'Capaian Pembelajaran (CP)',
    fullTitle: 'Capaian Pembelajaran (CP)',
    group: 'Perencanaan Kurikulum',
    description: 'Referensi CP resmi terpisah dari penjelasan operasional pedagogis.',
  },
  {
    id: 'atp',
    number: '04',
    shortTitle: 'Alur Tujuan Pembelajaran',
    fullTitle: 'Alur Tujuan Pembelajaran (ATP)',
    group: 'Perencanaan Kurikulum',
    description: 'Urutan TP, elemen, alokasi JP, dan indikator ketercapaian.',
  },
  {
    id: 'modul_ajar',
    number: '05',
    shortTitle: 'Modul Ajar / RPP',
    fullTitle: 'Modul Ajar / Rencana Pelaksanaan Pembelajaran',
    group: 'Pelaksanaan Pembelajaran',
    description: 'Langkah kegiatan pembelajaran berdiferensiasi dan asesmen.',
  },
  {
    id: 'bahan_ajar',
    number: '06',
    shortTitle: 'Bahan Ajar / Materi',
    fullTitle: 'Bahan Ajar dan Uraian Materi Pembelajaran',
    group: 'Pelaksanaan Pembelajaran',
    description: 'Handout materi, peta konsep, contoh kontekstual, dan latihan.',
  },
  {
    id: 'lkpd',
    number: '07',
    shortTitle: 'LKPD',
    fullTitle: 'Lembar Kerja Peserta Didik (LKPD)',
    group: 'Pelaksanaan Pembelajaran',
    description: 'Lembar aktivitas siap cetak, langkah kerja, dan diskusi.',
  },
  {
    id: 'media',
    number: '08',
    shortTitle: 'Media Pembelajaran',
    fullTitle: 'Rancangan Media Pembelajaran dan Draf Slide',
    group: 'Pelaksanaan Pembelajaran',
    description: 'Panduan media sesuai sarpras sekolah dan rancangan presentasi.',
  },
  {
    id: 'asesmen',
    number: '09',
    shortTitle: 'Kisi-Kisi & Asesmen',
    fullTitle: 'Kisi-Kisi, Instrumen Asesmen, dan Kunci Jawaban',
    group: 'Asesmen & Tindak Lanjut',
    description: 'Asesmen diagnostik, formatif, sumatif, dan pedoman penskoran.',
  },
  {
    id: 'rubrik',
    number: '10',
    shortTitle: 'Rubrik & KKTP',
    fullTitle: 'Rubrik Penilaian dan Kriteria Ketercapaian (KKTP)',
    group: 'Asesmen & Tindak Lanjut',
    description: 'Rubrik analitik 4 tingkat, interval nilai, dan kalkulator skor.',
  },
  {
    id: 'remedial',
    number: '11',
    shortTitle: 'Remedial & Pengayaan',
    fullTitle: 'Program Remedial dan Pengayaan',
    group: 'Asesmen & Tindak Lanjut',
    description: 'Strategi tindak lanjut ketuntasan belajar dan tantangan pengayaan.',
  },
  {
    id: 'jurnal',
    number: '12',
    shortTitle: 'Jurnal & Refleksi Guru',
    fullTitle: 'Jurnal Mengajar dan Refleksi Pembelajaran Guru',
    group: 'Asesmen & Tindak Lanjut',
    description: 'Catatan harian pelaksanaan kelas, ketercapaian TP, dan refleksi.',
  },
];
