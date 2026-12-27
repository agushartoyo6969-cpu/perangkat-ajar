import type { Fase, Jenjang, MasterLearningData, PromesSchedule, Semester, TeacherIdentity, TujuanPembelajaran } from '../types/learning';

export const JENJANG_KELAS_MAP: Record<Jenjang, string[]> = {
  SD: ['1', '2', '3', '4', '5', '6'],
  SMP: ['7', '8', '9'],
  SMA: ['10', '11', '12'],
  SMK: ['10', '11', '12'],
};

export function inferFase(jenjang: Jenjang, kelas: string): Fase {
  const k = Number(kelas);
  if (jenjang === 'SD') {
    if (k <= 2) return 'A';
    if (k <= 4) return 'B';
    return 'C';
  }
  if (jenjang === 'SMP') return 'D';
  if (k === 10) return 'E';
  return 'F';
}

export function defaultMenitPerJP(jenjang: Jenjang): number {
  if (jenjang === 'SD') return 35;
  if (jenjang === 'SMP') return 40;
  return 45;
}

export const SUBJECT_SUGGESTIONS: Record<Jenjang, string[]> = {
  SD: [
    'Bahasa Indonesia',
    'Matematika',
    'Ilmu Pengetahuan Alam dan Sosial (IPAS)',
    'Pendidikan Pancasila',
    'Pendidikan Agama dan Budi Pekerti',
    'Seni dan Budaya',
    'PJOK',
    'Bahasa Inggris',
  ],
  SMP: [
    'Matematika',
    'Bahasa Indonesia',
    'Bahasa Inggris',
    'Ilmu Pengetahuan Alam (IPA)',
    'Ilmu Pengetahuan Sosial (IPS)',
    'Informatika',
    'Pendidikan Pancasila',
    'Pendidikan Agama dan Budi Pekerti',
    'Seni Budaya dan Prakarya',
    'PJOK',
  ],
  SMA: [
    'Matematika',
    'Bahasa Indonesia',
    'Bahasa Inggris',
    'Fisika',
    'Kimia',
    'Biologi',
    'Ekonomi',
    'Sosiologi',
    'Geografi',
    'Sejarah',
    'Informatika',
    'Pendidikan Pancasila',
    'Pendidikan Agama dan Budi Pekerti',
    'PJOK',
  ],
  SMK: [
    'Matematika',
    'Bahasa Indonesia',
    'Bahasa Inggris',
    'Projek IPAS',
    'Informatika',
    'Dasar-Dasar Program Keahlian',
    'Konsentrasi Keahlian',
    'Projek Kreatif dan Kewirausahaan',
    'Pendidikan Pancasila',
    'Sejarah',
    'PJOK',
  ],
};

export function getMonthsForSemester(semester: Semester): string[] {
  return semester === 'Ganjil'
    ? ['Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember']
    : ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni'];
}

export function buildBalancedPromesSchedule(
  tpList: TujuanPembelajaran[],
  semester: Semester,
  jpPerMinggu: number,
  jumlahMingguEfektif: number
): PromesSchedule {
  const bulanList = getMonthsForSemester(semester);
  const totalSlots = bulanList.length * 4; // 4 minggu per bulan
  const activeTPs = tpList.filter((tp) => tp.semester === semester).sort((a, b) => a.urutan - b.urutan);
  const allocations: Record<string, number[]> = {};

  activeTPs.forEach((tp) => {
    allocations[tp.id] = new Array(totalSlots).fill(0);
  });

  // Skip minggu pertama Juli/Januari (MPLS/orientasi) dan sisakan akhir semester untuk evaluasi
  let cursor = semester === 'Ganjil' ? 1 : 0;
  const maxUsableSlot = Math.min(totalSlots - 2, cursor + Math.max(jumlahMingguEfektif, 4));
  const safeJPPerWeek = Math.max(jpPerMinggu, 1);

  activeTPs.forEach((tp) => {
    let remaining = tp.alokasiJP;
    while (remaining > 0 && cursor < maxUsableSlot) {
      const currentWeekLoad = activeTPs.reduce((sum, item) => sum + (allocations[item.id]?.[cursor] || 0), 0);
      const freeJP = Math.max(0, safeJPPerWeek - currentWeekLoad);
      if (freeJP === 0) {
        cursor += 1;
        continue;
      }
      const assigned = Math.min(remaining, freeJP);
      allocations[tp.id][cursor] = (allocations[tp.id][cursor] || 0) + assigned;
      remaining -= assigned;
      if (assigned === freeJP) {
        cursor += 1;
      }
    }
  });

  const midSlot = Math.min(totalSlots - 1, Math.floor(bulanList.length / 2) * 4 - 1);
  const finalSlot = Math.max(0, totalSlots - 2);

  return {
    bulanList,
    allocations,
    mingguAsesmenSumatif: [
      {
        bulanIndex: Math.floor(midSlot / 4),
        mingguKe: (midSlot % 4) + 1,
        keterangan: 'Asesmen Sumatif Tengah Semester (ASTS)',
      },
      {
        bulanIndex: Math.floor(finalSlot / 4),
        mingguKe: (finalSlot % 4) + 1,
        keterangan: 'Asesmen Sumatif Akhir Semester (ASAS)',
      },
    ],
    catatanMingguEfektif: `Distribusi otomatis berbasis ${jumlahMingguEfektif} minggu efektif × ${jpPerMinggu} JP/minggu (total kapasitas ${jumlahMingguEfektif * jpPerMinggu} JP). Sesuaikan bila terdapat hari libur kalender pendidikan daerah.`,
  };
}

export const EMPTY_IDENTITY: TeacherIdentity = {
  namaGuru: '',
  nipGuru: '',
  pangkatGolongan: '',
  namaKepalaSekolah: '',
  nipKepalaSekolah: '',
  namaSekolah: '',
  npsn: '',
  kotaPenetapan: '',
  tanggalPenetapan: new Date().toISOString().slice(0, 10),
  jenjang: 'SMP',
  fase: 'D',
  kelas: '7',
  mataPelajaran: 'Ilmu Pengetahuan Alam (IPA)',
  semester: 'Ganjil',
  tahunAjaran: '2026/2027',
  jpPerMinggu: 5,
  menitPerJP: 40,
  pokokBahasan: '',
  jumlahMingguEfektif: 18,
  karakteristikPesertaDidik: '',
  saranaPrasarana: '',
};

export function createStarterMasterData(): MasterLearningData {
  const identity: TeacherIdentity = {
    namaGuru: 'Agus Hartoyo, S.Pd.',
    nipGuru: '19860815 201001 1 012',
    pangkatGolongan: 'Penata / IIIc',
    namaKepalaSekolah: 'Drs. Hendra Wijaya, M.Pd.',
    nipKepalaSekolah: '19700402 199512 1 004',
    namaSekolah: 'SMP Negeri 2 Sayung',
    npsn: '',
    kotaPenetapan: 'Demak',
    tanggalPenetapan: '2026-07-13',
    jenjang: 'SMP',
    fase: 'D',
    kelas: '7',
    mataPelajaran: 'Ilmu Pengetahuan Alam (IPA)',
    semester: 'Ganjil',
    tahunAjaran: '2026/2027',
    jpPerMinggu: 5,
    menitPerJP: 40,
    pokokBahasan:
      '1. Hakikat Ilmu Sains dan Metode Ilmiah\n2. Zat dan Perubahannya\n3. Suhu, Kalor, dan Pemuaian\n4. Gerak dan Gaya',
    jumlahMingguEfektif: 18,
    karakteristikPesertaDidik:
      'Peserta didik kelas VII berada pada tahap transisi berpikir konkret ke abstrak, antusias dengan praktik langsung, diskusi kelompok, dan media visual sederhana.',
    saranaPrasarana:
      'Ruang kelas dengan proyektor LCD, papan tulis, laboratorium IPA dasar (termometer, neraca, gelas ukur), gawai terbatas dalam kelompok, dan jaringan internet sekolah.',
  };

  const today = new Date().toLocaleDateString('id-ID', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });

  const tpList: TujuanPembelajaran[] = [
    {
      id: 'tp-1',
      kode: 'TP.7.1',
      elemenId: 'el-1',
      namaElemen: 'Pemahaman IPA & Keterampilan Proses',
      rumusanTP: 'Mengidentifikasi cabang-cabang ilmu sains, merancang percobaan sederhana sesuai metode ilmiah, serta menerapkan keselamatan kerja laboratorium.',
      materiPokok: 'Hakikat Ilmu Sains dan Metode Ilmiah',
      semester: 'Ganjil',
      alokasiJP: 20,
      jumlahMinggu: 4,
      urutan: 1,
      indikatorKetercapaian: [
        'Menyebutkan cabang ilmu sains beserta contoh penerapannya dalam kehidupan sehari-hari.',
        'Merumuskan pertanyaan penyelidikan dan hipotesis sederhana secara logis.',
        'Melakukan pengukuran dasar dengan satuan baku menggunakan alat ukur yang tepat.',
      ],
      profilPelajarPancasila: ['Bernalar Kritis', 'Mandiri', 'Gotong Royong'],
    },
    {
      id: 'tp-2',
      kode: 'TP.7.2',
      elemenId: 'el-1',
      namaElemen: 'Pemahaman IPA & Keterampilan Proses',
      rumusanTP: 'Menganalisis karakteristik wujud zat padat, cair, dan gas serta membedakan perubahan fisika dan perubahan kimia melalui pengamatan.',
      materiPokok: 'Zat dan Perubahannya',
      semester: 'Ganjil',
      alokasiJP: 25,
      jumlahMinggu: 5,
      urutan: 2,
      indikatorKetercapaian: [
        'Menjelaskan susunan partikel zat padat, cair, dan gas menggunakan model sederhana.',
        'Membedakan ciri perubahan fisika dan perubahan kimia berdasarkan bukti pengamatan.',
        'Menentukan kerapatan (massa jenis) benda secara eksperimen dan perhitungan.',
      ],
      profilPelajarPancasila: ['Bernalar Kritis', 'Kreatif'],
    },
    {
      id: 'tp-3',
      kode: 'TP.7.3',
      elemenId: 'el-1',
      namaElemen: 'Pemahaman IPA & Keterampilan Proses',
      rumusanTP: 'Menerapkan konsep suhu, kalor, perpindahan kalor, dan pemuaian untuk menjelaskan fenomena alam serta pemanfaatannya dalam teknologi sederhana.',
      materiPokok: 'Suhu, Kalor, dan Pemuaian',
      semester: 'Ganjil',
      alokasiJP: 25,
      jumlahMinggu: 5,
      urutan: 3,
      indikatorKetercapaian: [
        'Mengonversi skala suhu (Celcius, Reamur, Fahrenheit, Kelvin) dengan benar.',
        'Membedakan perpindahan kalor secara konduksi, konveksi, dan radiasi.',
        'Menjelaskan prinsip pemuaian pada kehidupan sehari-hari seperti kabel listrik dan rel kereta.',
      ],
      profilPelajarPancasila: ['Bernalar Kritis', 'Bergotong Royong'],
    },
    {
      id: 'tp-4',
      kode: 'TP.7.4',
      elemenId: 'el-1',
      namaElemen: 'Pemahaman IPA & Keterampilan Proses',
      rumusanTP: 'Mendeskripsikan gerak lurus, resultan gaya, dan penerapan Hukum Newton pada peristiwa gerak benda di lingkungan sekitar.',
      materiPokok: 'Gerak dan Gaya',
      semester: 'Ganjil',
      alokasiJP: 20,
      jumlahMinggu: 4,
      urutan: 4,
      indikatorKetercapaian: [
        'Membedakan jarak dan perpindahan serta menghitung kelajuan rata-rata benda.',
        'Menggambarkan arah dan besar resultan gaya pada suatu benda.',
        'Memberikan contoh penerapan Hukum I, II, dan III Newton dalam kehidupan sehari-hari.',
      ],
      profilPelajarPancasila: ['Bernalar Kritis', 'Mandiri'],
    },
    {
      id: 'tp-5',
      kode: 'TP.7.5',
      elemenId: 'el-2',
      namaElemen: 'Pemahaman IPA (Semester Genap)',
      rumusanTP: 'Mengklasifikasikan makhluk hidup berdasarkan ciri-ciri yang diamati dan menggunakan kunci dikotom sederhana.',
      materiPokok: 'Klasifikasi Makhluk Hidup',
      semester: 'Genap',
      alokasiJP: 25,
      jumlahMinggu: 5,
      urutan: 5,
      indikatorKetercapaian: [
        'Membedakan makhluk hidup dan benda tak hidup berdasarkan karakteristik utamanya.',
        'Menggunakan kunci dikotom untuk mengelompokkan spesimen tumbuhan/hewan.',
      ],
      profilPelajarPancasila: ['Beriman dan Bertakwa', 'Bernalar Kritis'],
    },
    {
      id: 'tp-6',
      kode: 'TP.7.6',
      elemenId: 'el-2',
      namaElemen: 'Pemahaman IPA (Semester Genap)',
      rumusanTP: 'Menganalisis interaksi antarkomponen ekosistem, jaring-jaring makanan, dan upaya pelestarian keanekaragaman hayati di lingkungan sekitar.',
      materiPokok: 'Ekologi dan Keanekaragaman Hayati',
      semester: 'Genap',
      alokasiJP: 25,
      jumlahMinggu: 5,
      urutan: 6,
      indikatorKetercapaian: [
        'Mengidentifikasi komponen biotik dan abiotik dalam ekosistem sekolah.',
        'Menganalisis dampak perubahan populasi terhadap keseimbangan jaring-jaring makanan.',
      ],
      profilPelajarPancasila: ['Berkebinekaan Global', 'Gotong Royong'],
    },
    {
      id: 'tp-7',
      kode: 'TP.7.7',
      elemenId: 'el-2',
      namaElemen: 'Pemahaman IPA (Semester Genap)',
      rumusanTP: 'Menjelaskan struktur tata surya, rotasi dan revolusi bumi serta dampaknya terhadap kehidupan di bumi.',
      materiPokok: 'Bumi dan Tata Surya',
      semester: 'Genap',
      alokasiJP: 25,
      jumlahMinggu: 5,
      urutan: 7,
      indikatorKetercapaian: [
        'Membandingkan karakteristik planet dalam tata surya.',
        'Menghubungkan rotasi dan revolusi bumi dengan pergantian siang-malam dan musim.',
      ],
      profilPelajarPancasila: ['Beriman dan Bertakwa', 'Kreatif'],
    },
  ];

  return {
    identity,
    identitySaved: true,
    masterVersion: 1,
    lastUpdated: new Date().toISOString(),
    cp: {
      statusVerifikasi: 'referensi_terverifikasi',
      teacherConfirmed: false,
      sumberReferensi:
        'Keputusan Kepala BSKAP Kemendikdasmen Nomor 046/H/KR/2025 — ILMU PENGETAHUAN ALAM (IPA) (Lampiran II, hlm. 157–159)',
      tanggalAkses: today,
      catatanValidasi:
        'Kutipan CP Resmi di bawah ini diambil langsung dari salinan Keputusan Kepala BSKAP Nomor 046/H/KR/2025 yang terlampir di aplikasi. Mohon periksa kesesuaian dengan sekolah Anda lalu klik "Konfirmasi CP oleh Guru".',
      citations: [
        {
          title: 'KepKaBSKAP Nomor 046/H/KR/2025 — IPA Fase D (Lampiran II, hlm. 157–159)',
          url: '/assets/aistudio/KepKaBSKAP-046_2025-ttg-CP_45809d2c.pdf#page=157',
        },
      ],
      elements: [
        {
          id: 'el-1',
          namaElemen: 'Pemahaman IPA',
          cpResmi:
            'Menelaah hasil identifikasi makhluk hidup sesuai dengan karakteristiknya; menganalisis klasifikasi, sifat, dan perubahan materi; menganalisis sistem organisasi kehidupan, fungsi, serta kelainan atau gangguan yang muncul pada sistem organ; menganalisis interaksi antar makhluk hidup dan lingkungannya dalam merancang upaya-upaya untuk mencegah dan mengatasi perubahan iklim; menganalisis pewarisan sifat; membuat bioteknologi konvensional di lingkungan sekitarnya; menerapkan pengukuran terhadap aspek fisis dalam kehidupan sehari-hari; menganalisis ragam gerak, gaya, dan tekanan; menganalisis hubungan usaha dan energi; menganalisis pengaruh kalor dan perpindahannya terhadap perubahan suhu; menganalisis gelombang dan pemanfaatannya dalam kehidupan sehari-hari; menganalisis gejala kemagnetan dan kelistrikan untuk menyelesaikan tantangan yang dihadapi dalam kehidupan sehari-hari termasuk pemanfaatan sumber energi listrik ramah lingkungan; menganalisis posisi relatif bumi-bulan-matahari dalam sistem tata surya untuk menjelaskan fenomena alam dan perubahan iklim; serta mengevaluasi keputusan yang tepat untuk menghindari zat aditif dan adiktif yang membahayakan dirinya dan lingkungan.',
          isOfficialQuote: true,
          interpretasiAI:
            'Peserta didik diharapkan memahami konsep penyelidikan ilmiah, pengukuran, wujud dan perubahan zat, suhu dan kalor, gerak dan gaya, klasifikasi makhluk hidup, ekologi, hingga sistem tata surya secara kontekstual untuk menjelaskan fenomena sehari-hari.',
          deskripsiKompetensi:
            'Kemampuan mengaitkan konsep biologi, kimia, dan fisika dasar dengan fakta lingkungan sekitar secara bernalar kritis dan solutif.',
        },
        {
          id: 'el-2',
          namaElemen: 'Keterampilan Proses',
          cpResmi:
            'Mampu menerapkan keterampilan proses yang meliputi: Mengamati (melakukan pengamatan terhadap fenomena dan peristiwa di sekitarnya dan mencatat hasil pengamatannya dengan memperhatikan karakteristik objek yang diamati); Mempertanyakan dan Memprediksi (mengidentifikasi pertanyaan yang dapat diselidiki secara ilmiah dan membuat prediksinya); Merencanakan dan Melakukan Penyelidikan (merencanakan dan melakukan langkah-langkah operasional untuk menjawab pertanyaan dengan alat bantu pengukuran); Memproses, Menganalisis Data dan Informasi (mengolah data dalam bentuk tabel, grafik, dan model serta menarik kesimpulan berdasarkan bukti); Mengevaluasi dan Refleksi (mengidentifikasi sumber ketidakpastian dan cara meningkatkan kualitas data); serta Mengomunikasikan Hasil (mengomunikasikan hasil penyelidikan secara sistematis dan utuh yang ditunjang argumen dan bahasa sesuai konteks).',
          isOfficialQuote: true,
          interpretasiAI:
            'Peserta didik dilatih melakukan praktik penyelidikan bertahap—mulai dari mengamati, berhipotesis, mengukur, mengolah tabel/grafik, mengevaluasi, hingga menyajikan kesimpulan tertulis maupun lisan.',
          deskripsiKompetensi:
            'Keterampilan proses sains dan kerja ilmiah terpadu untuk membangun pemahaman konsep IPA secara bermakna.',
        },
      ],
    },
    tpList,
    promesSchedule: buildBalancedPromesSchedule(tpList, identity.semester, identity.jpPerMinggu, identity.jumlahMingguEfektif),
    jurnalEntries: [
      {
        id: 'jr-1',
        pertemuanKe: 1,
        tanggal: '2026-07-20',
        jamKe: '1–2',
        kodeTP: 'TP.7.1',
        materiPokok: 'Hakikat Ilmu Sains dan Cabang Sains',
        metode: 'Diskusi kelompok & pengamatan gambar',
        jumlahHadir: 31,
        jumlahTidakHadir: 1,
        ketercapaian: 'Tercapai',
        hambatan: 'Beberapa peserta didik masih tertukar antara cabang biologi dan ekologi.',
        tindakLanjut: 'Memberikan kartu pengelompokan contoh kasus pada awal pertemuan berikutnya.',
        refleksiGuru: 'Antusiasme kelas tinggi saat mengaitkan sains dengan profesi di sekitar siswa.',
      },
    ],
    generatedDocs: {},
  };
}
