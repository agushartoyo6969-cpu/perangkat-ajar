import 'dotenv/config';
import express, { type Request, type Response } from 'express';
import path from 'node:path';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import { GoogleGenAI } from '@google/genai';
import { extractOfficialCPFromPdf, getCPIndex } from './server/cpPdfService.ts';
import { deepFormatMath } from './src/utils/mathFormat.ts';
import { parsePokokBahasanList } from './src/utils/topicParser.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const MODEL = 'gemini-helium';

function getAIClient() {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error('GEMINI_API_KEY belum tersedia pada konfigurasi server.');
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
  });
}

function extractCitations(interaction: any): Array<{ title?: string; url: string }> {
  const seen = new Set<string>();
  const citations: Array<{ title?: string; url: string }> = [];
  for (const step of interaction?.steps ?? []) {
    if (step?.type === 'model_output') {
      for (const block of step?.content ?? []) {
        if (block?.type === 'text') {
          for (const ann of block?.annotations ?? []) {
            if (ann?.type === 'url_citation' && ann?.url && !seen.has(ann.url)) {
              seen.add(ann.url);
              citations.push({
                url: ann.url,
                title: ann.title || ann.url,
              });
            }
          }
        }
      }
    }
  }
  return citations;
}

function safeParseJson<T>(raw: string | undefined, fallbackMsg: string): T {
  if (!raw) throw new Error(fallbackMsg);
  const cleaned = raw.trim().replace(/^```json\s*/i, '').replace(/```\s*$/i, '').trim();
  try {
    return JSON.parse(cleaned) as T;
  } catch {
    throw new Error(`${fallbackMsg} (Format keluaran AI tidak valid.)`);
  }
}

function formatTanggalID(): string {
  return new Date().toLocaleDateString('id-ID', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
}

function getApiErrorMessage(err: any): { status: number; message: string } {
  const raw = String(err?.message || err || 'Terjadi kesalahan pada layanan AI.');
  if (raw.includes('API_KEY_INVALID') || raw.includes('PERMISSION_DENIED') || raw.includes('403')) {
    return {
      status: 403,
      message: 'Kunci API Gemini tidak valid atau akses ditolak. Silakan periksa panel Settings > Secrets.',
    };
  }
  if (raw.includes('RESOURCE_EXHAUSTED') || raw.includes('429')) {
    return {
      status: 429,
      message: 'Kuota permintaan Gemini API sedang penuh. Mohon tunggu sejenak lalu coba kembali.',
    };
  }
  return { status: 500, message: raw };
}

async function runCPSearchGrounding(ai: GoogleGenAI, identity: any) {
  const query = `Cari referensi resmi Capaian Pembelajaran (CP) Kurikulum Merdeka terbaru di Indonesia (Keputusan Kepala BSKAP Kemendikbudristek / Kemendikdasmen) untuk:
- Jenjang: ${identity.jenjang}
- Fase: ${identity.fase} (Kelas ${identity.kelas})
- Mata Pelajaran: ${identity.mataPelajaran}

Ringkas:
1. Nomor dan judul Keputusan BSKAP / regulasi resmi yang relevan (hanya sebutkan jika benar-benar muncul pada hasil pencarian).
2. Daftar elemen mata pelajaran tersebut pada Fase ${identity.fase}.
3. Inti kompetensi tiap elemen tanpa mengarang kutipan verbatim jika teks resmi lengkap tidak tersedia.
Gunakan bahasa Indonesia formal.`;

  try {
    const interaction = await ai.interactions.create({
      model: MODEL,
      input: query,
      tools: [{ type: 'google_search' }],
      store: false,
    });
    return {
      summary: interaction.output_text || '',
      citations: extractCitations(interaction),
    };
  } catch {
    return {
      summary: '',
      citations: [] as Array<{ title?: string; url: string }>,
    };
  }
}

const cpSchema = {
  type: 'object',
  properties: {
    statusVerifikasi: {
      type: 'string',
      enum: ['rancangan_ai', 'referensi_terverifikasi'],
    },
    sumberReferensi: { type: 'string' },
    catatanValidasi: { type: 'string' },
    elements: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          namaElemen: { type: 'string' },
          cpResmi: { type: 'string' },
          isOfficialQuote: { type: 'boolean' },
          interpretasiAI: { type: 'string' },
          deskripsiKompetensi: { type: 'string' },
        },
        required: ['namaElemen', 'cpResmi', 'isOfficialQuote', 'interpretasiAI', 'deskripsiKompetensi'],
      },
    },
  },
  required: ['statusVerifikasi', 'sumberReferensi', 'catatanValidasi', 'elements'],
};

const app = express();
app.use(express.json({ limit: '2mb' }));

app.get('/api/health', (_req: Request, res: Response) => {
  res.json({ ok: true, hasKey: Boolean(process.env.GEMINI_API_KEY) });
});

app.get('/api/cp-pdf/index', (_req: Request, res: Response) => {
  const index = getCPIndex();
  res.json({
    documentTitle: 'Keputusan Kepala BSKAP Kemendikdasmen Nomor 046/H/KR/2025',
    pdfUrl: '/assets/aistudio/KepKaBSKAP-046_2025-ttg-CP_45809d2c.pdf',
    totalSubjects: index.length,
    subjects: index,
  });
});

app.post('/api/ai/verify-cp', async (req: Request, res: Response) => {
  try {
    const { identity } = req.body || {};
    if (!identity?.mataPelajaran || !identity?.jenjang || !identity?.fase) {
      res.status(400).json({ error: 'Identitas jenjang, fase, dan mata pelajaran wajib diisi.' });
      return;
    }

    const ai = getAIClient();
    const accessDate = formatTanggalID();
    const pdfExtract = await extractOfficialCPFromPdf({
      mataPelajaran: identity.mataPelajaran,
      jenjang: identity.jenjang,
      fase: identity.fase,
    });

    const grounded = pdfExtract.found
      ? {
          summary: '',
          citations: [
            {
              title: pdfExtract.sumberReferensi || 'KepKaBSKAP Nomor 046/H/KR/2025',
              url: pdfExtract.pdfUrl || '/assets/aistudio/KepKaBSKAP-046_2025-ttg-CP_45809d2c.pdf',
            },
          ],
        }
      : await runCPSearchGrounding(ai, identity);

    const hasOfficialSource = pdfExtract.found || grounded.citations.length > 0;

    const prompt = pdfExtract.found
      ? `Berikut adalah KUTIPAN RESMI dari dokumen resmi pemerintah yang diunggah guru:
Sumber: ${pdfExtract.sumberReferensi}
Jenjang: ${identity.jenjang} | Fase: ${identity.fase} | Kelas: ${identity.kelas} | Mata Pelajaran: ${identity.mataPelajaran}

=== TEKS RESMI KEPUTUSAN KEPALA BSKAP NO. 046/H/KR/2025 ===
${pdfExtract.verbatimText}
=== AKHIR TEKS RESMI ===

TUGAS:
1. Pecah setiap Elemen Capaian Pembelajaran pada Fase ${identity.fase} dari teks resmi di atas.
2. Pada field "cpResmi", SALIN teks resmi verbatim dari dokumen di atas secara akurat (rapikan spasi/patahan baris tanpa mengubah makna hukum atau substansi kata-katanya). Set isOfficialQuote = true.
3. Pada field "interpretasiAI", berikan penjelasan operasional yang mudah dipahami guru untuk merancang TP dan pembelajaran sehari-hari (terpisah tegas dari kutipan resmi).
4. Pada field "deskripsiKompetensi", ringkas kompetensi utama yang ditargetkan.
5. Set statusVerifikasi = "referensi_terverifikasi" dan sumberReferensi = "${pdfExtract.sumberReferensi}".
6. Gunakan bahasa Indonesia baku sesuai istilah pendidikan Indonesia.`
      : `Susun analisis Capaian Pembelajaran (CP) terstruktur untuk:
Jenjang: ${identity.jenjang}
Fase: ${identity.fase}
Kelas: ${identity.kelas}
Mata Pelajaran: ${identity.mataPelajaran}

Catatan: Mata pelajaran ini tidak ditemukan secara persis pada indeks lokal KepKaBSKAP 046/2025.
Hasil pencarian daring:
${grounded.summary || 'Tidak ditemukan hasil pencarian daring langsung.'}

Daftar tautan sumber ditemukan:
${grounded.citations.map((c) => `- ${c.title}: ${c.url}`).join('\n') || '(Kosong)'}

ATURAN WAJIB ANTI-HALUSINASI:
1. JANGAN pernah mengarang kutipan CP resmi verbatim apabila teks resmi tidak benar-benar terverifikasi di hasil pencarian di atas.
2. Bila tautan sumber resmi ditemukan (${hasOfficialSource ? 'YA' : 'TIDAK'}), rangkum rujukan resminya dengan jujur pada field cpResmi dan isi statusVerifikasi = "${hasOfficialSource ? 'referensi_terverifikasi' : 'rancangan_ai'}". Jika tidak ada sumber resmi atau teks lengkap tidak muncul, set isOfficialQuote = false, tulis pada cpResmi bahwa kutipan verbatim belum terverifikasi dan minta guru mengecek dokumen BSKAP resmi.
3. Pisahkan dengan tegas antara cpResmi (fakta/rujukan regulasi) dengan interpretasiAI (penjelasan operasional dari AI).
4. Gunakan bahasa Indonesia baku sesuai istilah pendidikan Indonesia.`;

    const structured = await ai.interactions.create({
      model: MODEL,
      system_instruction:
        'Anda adalah pakar kurikulum pendidikan Indonesia (Kurikulum Merdeka) yang jujur secara akademik. Saat diberikan teks resmi KepKaBSKAP No. 046/H/KR/2025, salin kutipan resmi tiap elemen secara setia dan pisahkan dari interpretasi operasional AI.',
      input: prompt,
      store: false,
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: cpSchema,
      },
    });

    const parsed = safeParseJson<any>(structured.output_text, 'Gagal memproses hasil verifikasi CP.');
    const elements = (parsed.elements || []).map((el: any, idx: number) => ({
      id: `el-${idx + 1}`,
      namaElemen: el.namaElemen,
      cpResmi: el.cpResmi,
      isOfficialQuote: pdfExtract.found ? true : hasOfficialSource ? Boolean(el.isOfficialQuote) : false,
      interpretasiAI: el.interpretasiAI,
      deskripsiKompetensi: el.deskripsiKompetensi,
    }));

    res.json({
      statusVerifikasi: pdfExtract.found ? 'referensi_terverifikasi' : hasOfficialSource ? parsed.statusVerifikasi : 'rancangan_ai',
      teacherConfirmed: false,
      sumberReferensi: pdfExtract.found ? pdfExtract.sumberReferensi : parsed.sumberReferensi,
      tanggalAkses: accessDate,
      catatanValidasi: pdfExtract.found
        ? 'Kutipan CP Resmi diambil langsung dari berkas salinan Keputusan Kepala BSKAP Kemendikdasmen Nomor 046/H/KR/2025 yang terlampir di aplikasi. Mohon guru tetap memeriksa kesesuaian elemen dan mengonfirmasi sebelum menyusun perangkat.'
        : parsed.catatanValidasi,
      citations: grounded.citations,
      elements,
    });
  } catch (err) {
    const { status, message } = getApiErrorMessage(err);
    res.status(status).json({ error: message });
  }
});

app.post('/api/ai/master-plan', async (req: Request, res: Response) => {
  try {
    const { identity } = req.body || {};
    if (!identity?.mataPelajaran || !identity?.jenjang || !identity?.kelas) {
      res.status(400).json({ error: 'Harap lengkapi jenjang, kelas, dan mata pelajaran terlebih dahulu.' });
      return;
    }

    const ai = getAIClient();
    const accessDate = formatTanggalID();
    const pdfExtract = await extractOfficialCPFromPdf({
      mataPelajaran: identity.mataPelajaran,
      jenjang: identity.jenjang,
      fase: identity.fase,
    });

    const grounded = pdfExtract.found
      ? {
          summary: '',
          citations: [
            {
              title: pdfExtract.sumberReferensi || 'KepKaBSKAP Nomor 046/H/KR/2025',
              url: pdfExtract.pdfUrl || '/assets/aistudio/KepKaBSKAP-046_2025-ttg-CP_45809d2c.pdf',
            },
          ],
        }
      : await runCPSearchGrounding(ai, identity);

    const hasOfficialSource = pdfExtract.found || grounded.citations.length > 0;
    const totalJPSemester = Math.max(Number(identity.jpPerMinggu || 4), 1) * Math.max(Number(identity.jumlahMingguEfektif || 18), 4);
    const otherSemester = identity.semester === 'Ganjil' ? 'Genap' : 'Ganjil';

    const masterSchema = {
      type: 'object',
      properties: {
        cp: cpSchema,
        tpList: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              kode: { type: 'string' },
              namaElemen: { type: 'string' },
              rumusanTP: { type: 'string' },
              materiPokok: { type: 'string' },
              semester: { type: 'string', enum: ['Ganjil', 'Genap'] },
              alokasiJP: { type: 'integer' },
              jumlahMinggu: { type: 'integer' },
              indikatorKetercapaian: { type: 'array', items: { type: 'string' } },
              profilPelajarPancasila: { type: 'array', items: { type: 'string' } },
            },
            required: [
              'kode',
              'namaElemen',
              'rumusanTP',
              'materiPokok',
              'semester',
              'alokasiJP',
              'jumlahMinggu',
              'indikatorKetercapaian',
              'profilPelajarPancasila',
            ],
          },
        },
        protaCatatan: { type: 'string' },
      },
      required: ['cp', 'tpList', 'protaCatatan'],
    };

    const cpSourceBlock = pdfExtract.found
      ? `SUMBER CP RESMI UTAMA (KEPUTUSAN KEPALA BSKAP KEMENDIKDASMEN NOMOR 046/H/KR/2025):
${pdfExtract.sumberReferensi}
=== TEKS RESMI ===
${pdfExtract.verbatimText}
=== AKHIR TEKS RESMI ===`
      : `Referensi hasil pencarian daring CP resmi:
${grounded.summary || 'Tidak ditemukan hasil pencarian langsung.'}

Tautan sumber daring:
${grounded.citations.map((c) => `- ${c.title}: ${c.url}`).join('\n') || '(Kosong)'}`;

    const prompt = `Bangun Basis Data Pembelajaran Utama (Master Learning Data) terintegrasi Kurikulum Merdeka untuk:
- Sekolah: ${identity.namaSekolah || 'Satuan Pendidikan'} (${identity.jenjang})
- Fase / Kelas: Fase ${identity.fase} / Kelas ${identity.kelas}
- Mata Pelajaran: ${identity.mataPelajaran}
- Semester Aktif: ${identity.semester} (${identity.tahunAjaran})
- Alokasi Waktu: ${identity.jpPerMinggu} JP/minggu × ${identity.menitPerJP} menit/JP
- Minggu Efektif Semester Aktif: ${identity.jumlahMingguEfektif} minggu (target total semester ${identity.semester}: tepat sekitar ${totalJPSemester} JP)
- Pokok Bahasan Semester ${identity.semester}:
${identity.pokokBahasan || 'Susun pokok bahasan inti yang paling sesuai untuk mata pelajaran dan kelas ini.'}
- Karakteristik Peserta Didik: ${identity.karakteristikPesertaDidik || 'Umum sesuai usia perkembangan kelas.'}
- Sarana & Prasarana: ${identity.saranaPrasarana || 'Standar ruang kelas dan papan tulis.'}

${cpSourceBlock}

INSTRUKSI PENYUSUNAN:
1. Untuk bagian cp:
   ${
     pdfExtract.found
       ? '- Ekstrak setiap elemen Fase ' + identity.fase + ' dari teks resmi KepKaBSKAP 046/2025 di atas. Salin teks resmi verbatim pada cpResmi (set isOfficialQuote=true) dan tulis interpretasi operasional pada interpretasiAI. Set statusVerifikasi="referensi_terverifikasi".'
       : '- Pisahkan secara tegas cpResmi dan interpretasiAI. Jangan memalsukan kutipan resmi verbatim. Bila teks resmi tidak lengkap/tidak ditemukan, set isOfficialQuote=false dan statusVerifikasi="rancangan_ai".'
   }
2. Untuk bagian tpList:
   - Turunkan 4 sampai 6 Tujuan Pembelajaran (TP) untuk semester aktif (${identity.semester}) yang selaras dengan CP di atas dan pokok bahasan guru sehingga TOTAL alokasiJP semester ${identity.semester} mendekati atau sama dengan ${totalJPSemester} JP dan total jumlahMinggu mendekati ${identity.jumlahMingguEfektif} minggu.
   - Tambahkan juga 3 sampai 4 TP pelengkap untuk semester ${otherSemester} agar Program Tahunan (Prota) lengkap selama 1 tahun ajaran dengan total JP seimbang.
   - Kode TP harus runtut (misalnya TP.${identity.kelas}.1, TP.${identity.kelas}.2, dst).
   - Setiap TP harus memiliki 2-3 indikator ketercapaian yang terukur dan 2-3 dimensi Profil Pelajar Pancasila.
3. Bahasa Indonesia baku, formal, sesuai kaidah pendidikan Indonesia.`;

    const result = await ai.interactions.create({
      model: MODEL,
      system_instruction:
        'Anda adalah arsitek kurikulum Indonesia yang ahli merancang CP, TP, ATP, Prota, dan Promes terintegrasi berdasarkan Keputusan Kepala BSKAP Kemendikdasmen Nomor 046/H/KR/2025. Jangan pernah mengarang kutipan CP resmi.',
      input: prompt,
      store: false,
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: masterSchema,
      },
    });

    const parsed = safeParseJson<any>(result.output_text, 'Gagal menyusun Master Learning Data.');
    const elements = (parsed.cp?.elements || []).map((el: any, idx: number) => ({
      id: `el-${idx + 1}`,
      namaElemen: el.namaElemen,
      cpResmi: el.cpResmi,
      isOfficialQuote: pdfExtract.found ? true : hasOfficialSource ? Boolean(el.isOfficialQuote) : false,
      interpretasiAI: el.interpretasiAI,
      deskripsiKompetensi: el.deskripsiKompetensi,
    }));

    const tpList = (parsed.tpList || []).map((tp: any, idx: number) => {
      const matchedEl = elements.find(
        (e: any) => e.namaElemen.toLowerCase() === String(tp.namaElemen || '').toLowerCase()
      ) || elements[0];
      return {
        id: `tp-${idx + 1}`,
        kode: tp.kode || `TP.${identity.kelas}.${idx + 1}`,
        elemenId: matchedEl?.id || 'el-1',
        namaElemen: tp.namaElemen || matchedEl?.namaElemen || 'Elemen Utama',
        rumusanTP: tp.rumusanTP,
        materiPokok: tp.materiPokok,
        semester: tp.semester === 'Genap' ? 'Genap' : 'Ganjil',
        alokasiJP: Math.max(Number(tp.alokasiJP || identity.jpPerMinggu || 4), 1),
        jumlahMinggu: Math.max(Number(tp.jumlahMinggu || 1), 1),
        urutan: idx + 1,
        indikatorKetercapaian: Array.isArray(tp.indikatorKetercapaian) ? tp.indikatorKetercapaian : [],
        profilPelajarPancasila: Array.isArray(tp.profilPelajarPancasila) ? tp.profilPelajarPancasila : [],
      };
    });

    res.json({
      cp: {
        statusVerifikasi: pdfExtract.found ? 'referensi_terverifikasi' : hasOfficialSource ? parsed.cp.statusVerifikasi : 'rancangan_ai',
        teacherConfirmed: false,
        sumberReferensi: pdfExtract.found ? pdfExtract.sumberReferensi : parsed.cp.sumberReferensi,
        tanggalAkses: accessDate,
        catatanValidasi: pdfExtract.found
          ? 'Kutipan CP Resmi diambil langsung dari berkas salinan Keputusan Kepala BSKAP Kemendikdasmen Nomor 046/H/KR/2025. Mohon guru memeriksa kembali dan menekan Konfirmasi CP.'
          : parsed.cp.catatanValidasi,
        citations: grounded.citations,
        elements,
      },
      tpList,
      protaCatatan: parsed.protaCatatan,
    });
  } catch (err) {
    const { status, message } = getApiErrorMessage(err);
    res.status(status).json({ error: message });
  }
});

function getDocSchema(docType: string): any {
  switch (docType) {
    case 'prota':
      return {
        type: 'object',
        properties: {
          rasional: { type: 'string' },
          catatanDistribusi: { type: 'string' },
          ketentuanEvaluasi: { type: 'string' },
        },
        required: ['rasional', 'catatanDistribusi', 'ketentuanEvaluasi'],
      };
    case 'modul_ajar':
      return {
        type: 'object',
        properties: {
          judulModul: { type: 'string' },
          topikUtama: { type: 'string' },
          jumlahPertemuan: { type: 'integer' },
          modelPembelajaran: { type: 'string' },
          metodePembelajaran: { type: 'string' },
          kompetensiAwal: { type: 'array', items: { type: 'string' } },
          targetPesertaDidik: { type: 'string' },
          identifikasi: {
            type: 'object',
            properties: {
              karakteristikPesertaDidik: { type: 'string' },
              karakteristikMateri: { type: 'string' },
              dimensiProfilLulusan: { type: 'array', items: { type: 'string' } },
            },
            required: ['karakteristikPesertaDidik', 'karakteristikMateri', 'dimensiProfilLulusan'],
          },
          praktikPedagogis: {
            type: 'object',
            properties: {
              model: { type: 'string' },
              pendekatan: { type: 'string' },
              metode: { type: 'string' },
            },
            required: ['model', 'pendekatan', 'metode'],
          },
          kemitraanPembelajaran: { type: 'string' },
          lingkunganPembelajaran: { type: 'string' },
          pemanfaatanDigital: { type: 'string' },
          pemahamanBermakna: { type: 'array', items: { type: 'string' } },
          pertanyaanPemantik: { type: 'array', items: { type: 'string' } },
          tujuanPertemuan: { type: 'array', items: { type: 'string' } },
          kegiatanPembelajaran: {
            type: 'array',
            items: {
              type: 'object',
              properties: {
                pertemuanKe: { type: 'integer' },
                fokusMateri: { type: 'string' },
                durasiMenit: { type: 'integer' },
                pendahuluan: { type: 'array', items: { type: 'string' } },
                inti: { type: 'array', items: { type: 'string' } },
                intiMemahami: { type: 'array', items: { type: 'string' } },
                intiMengaplikasi: { type: 'array', items: { type: 'string' } },
                intiMerefleksi: { type: 'array', items: { type: 'string' } },
                penutup: { type: 'array', items: { type: 'string' } },
              },
              required: [
                'pertemuanKe',
                'fokusMateri',
                'durasiMenit',
                'pendahuluan',
                'inti',
                'intiMemahami',
                'intiMengaplikasi',
                'intiMerefleksi',
                'penutup',
              ],
            },
          },
          diferensiasi: {
            type: 'object',
            properties: {
              konten: { type: 'string' },
              proses: { type: 'string' },
              produk: { type: 'string' },
            },
            required: ['konten', 'proses', 'produk'],
          },
          asesmenRingkas: {
            type: 'object',
            properties: {
              diagnostik: { type: 'string' },
              formatif: { type: 'string' },
              sumatif: { type: 'string' },
            },
            required: ['diagnostik', 'formatif', 'sumatif'],
          },
          teknikDanInstrumenPenilaian: {
            type: 'array',
            items: {
              type: 'object',
              properties: {
                jenis: { type: 'string' },
                teknik: { type: 'string' },
                instrumen: { type: 'string' },
              },
              required: ['jenis', 'teknik', 'instrumen'],
            },
          },
          rubrikRingkas: {
            type: 'array',
            items: {
              type: 'object',
              properties: {
                aspek: { type: 'string' },
                baruBerkembang: { type: 'string' },
                layak: { type: 'string' },
                cakap: { type: 'string' },
                mahir: { type: 'string' },
              },
              required: ['aspek', 'baruBerkembang', 'layak', 'cakap', 'mahir'],
            },
          },
          mediaDanSumber: {
            type: 'object',
            properties: {
              mediaPembelajaran: { type: 'array', items: { type: 'string' } },
              alatDanBahan: { type: 'array', items: { type: 'string' } },
              sumberBelajar: { type: 'array', items: { type: 'string' } },
              referensiPembelajaran: { type: 'array', items: { type: 'string' } },
            },
            required: ['mediaPembelajaran', 'alatDanBahan', 'sumberBelajar', 'referensiPembelajaran'],
          },
          lampiran: {
            type: 'object',
            properties: {
              lkpdRingkas: { type: 'string' },
              bahanAjarRingkas: { type: 'string' },
              instrumenAsesmenRingkas: { type: 'string' },
              rubrikPenilaianRingkas: { type: 'string' },
            },
            required: [
              'lkpdRingkas',
              'bahanAjarRingkas',
              'instrumenAsesmenRingkas',
              'rubrikPenilaianRingkas',
            ],
          },
          pengayaanDanRemedial: {
            type: 'object',
            properties: {
              remedial: { type: 'string' },
              pengayaan: { type: 'string' },
            },
            required: ['remedial', 'pengayaan'],
          },
          refleksiGuru: { type: 'array', items: { type: 'string' } },
          refleksiPesertaDidik: { type: 'array', items: { type: 'string' } },
          glosarium: {
            type: 'array',
            items: {
              type: 'object',
              properties: {
                istilah: { type: 'string' },
                arti: { type: 'string' },
              },
              required: ['istilah', 'arti'],
            },
          },
          daftarPustaka: { type: 'array', items: { type: 'string' } },
        },
        required: [
          'judulModul',
          'topikUtama',
          'jumlahPertemuan',
          'modelPembelajaran',
          'metodePembelajaran',
          'kompetensiAwal',
          'targetPesertaDidik',
          'identifikasi',
          'praktikPedagogis',
          'kemitraanPembelajaran',
          'lingkunganPembelajaran',
          'pemanfaatanDigital',
          'pemahamanBermakna',
          'pertanyaanPemantik',
          'tujuanPertemuan',
          'kegiatanPembelajaran',
          'diferensiasi',
          'asesmenRingkas',
          'teknikDanInstrumenPenilaian',
          'rubrikRingkas',
          'mediaDanSumber',
          'lampiran',
          'pengayaanDanRemedial',
          'refleksiGuru',
          'refleksiPesertaDidik',
          'glosarium',
          'daftarPustaka',
        ],
      };
    case 'bahan_ajar':
      return {
        type: 'object',
        properties: {
          judulBahanAjar: { type: 'string' },
          pengantar: { type: 'string' },
          petaKonsep: { type: 'array', items: { type: 'string' } },
          bagianMateri: {
            type: 'array',
            items: {
              type: 'object',
              properties: {
                subjudul: { type: 'string' },
                kodeTP: { type: 'string' },
                uraian: { type: 'string' },
                contohKontekstual: { type: 'string' },
                poinPenting: { type: 'array', items: { type: 'string' } },
              },
              required: ['subjudul', 'kodeTP', 'uraian', 'contohKontekstual', 'poinPenting'],
            },
          },
          rangkuman: { type: 'array', items: { type: 'string' } },
          latihanMandiri: {
            type: 'array',
            items: {
              type: 'object',
              properties: {
                pertanyaan: { type: 'string' },
                petunjuk: { type: 'string' },
              },
              required: ['pertanyaan', 'petunjuk'],
            },
          },
          glosarium: {
            type: 'array',
            items: {
              type: 'object',
              properties: {
                istilah: { type: 'string' },
                definisi: { type: 'string' },
              },
              required: ['istilah', 'definisi'],
            },
          },
          referensi: { type: 'array', items: { type: 'string' } },
        },
        required: ['judulBahanAjar', 'pengantar', 'petaKonsep', 'bagianMateri', 'rangkuman', 'latihanMandiri', 'glosarium', 'referensi'],
      };
    case 'lkpd': {
      const lkpdItemSchema = {
        type: 'object',
        properties: {
          nomorLKPD: { type: 'integer' },
          pokokBahasan: { type: 'string' },
          kodeTP: { type: 'string' },
          judulLKPD: { type: 'string' },
          subjudul: { type: 'string' },
          alokasiWaktu: { type: 'string' },
          petunjukBelajar: { type: 'array', items: { type: 'string' } },
          alatDanBahan: { type: 'array', items: { type: 'string' } },
          sumberBelajar: { type: 'string' },
          aktivitas: {
            type: 'array',
            items: {
              type: 'object',
              properties: {
                nomor: { type: 'integer' },
                judulAktivitas: { type: 'string' },
                tujuanAktivitas: { type: 'string' },
                langkahKerja: { type: 'array', items: { type: 'string' } },
                tabelHeader: { type: 'array', items: { type: 'string' } },
                jumlahBarisTabel: { type: 'integer' },
                ruangJawabanHint: { type: 'string' },
              },
              required: ['nomor', 'judulAktivitas', 'tujuanAktivitas', 'langkahKerja', 'ruangJawabanHint'],
            },
          },
          pertanyaanDiskusi: { type: 'array', items: { type: 'string' } },
          panduanKesimpulan: { type: 'string' },
          refleksiSingkat: { type: 'array', items: { type: 'string' } },
        },
        required: [
          'nomorLKPD',
          'pokokBahasan',
          'kodeTP',
          'judulLKPD',
          'subjudul',
          'alokasiWaktu',
          'petunjukBelajar',
          'alatDanBahan',
          'sumberBelajar',
          'aktivitas',
          'pertanyaanDiskusi',
          'panduanKesimpulan',
          'refleksiSingkat',
        ],
      };
      return {
        type: 'object',
        properties: {
          daftarLKPD: {
            type: 'array',
            items: lkpdItemSchema,
          },
        },
        required: ['daftarLKPD'],
      };
    }
    case 'media':
      return {
        type: 'object',
        properties: {
          judulPaketMedia: { type: 'string' },
          prinsipPemilihan: { type: 'string' },
          daftarMedia: {
            type: 'array',
            items: {
              type: 'object',
              properties: {
                namaMedia: { type: 'string' },
                jenis: { type: 'string' },
                kesesuaianSarpras: { type: 'string' },
                tujuanPenggunaan: { type: 'string' },
                langkahPenggunaan: { type: 'string' },
                kodeTP: { type: 'string' },
              },
              required: ['namaMedia', 'jenis', 'kesesuaianSarpras', 'tujuanPenggunaan', 'langkahPenggunaan', 'kodeTP'],
            },
          },
          rancanganSlide: {
            type: 'array',
            items: {
              type: 'object',
              properties: {
                slideKe: { type: 'integer' },
                judulSlide: { type: 'string' },
                poinUtama: { type: 'array', items: { type: 'string' } },
                visualSaran: { type: 'string' },
                catatanGuru: { type: 'string' },
              },
              required: ['slideKe', 'judulSlide', 'poinUtama', 'visualSaran', 'catatanGuru'],
            },
          },
          alternatifLuring: { type: 'string' },
        },
        required: ['judulPaketMedia', 'prinsipPemilihan', 'daftarMedia', 'rancanganSlide', 'alternatifLuring'],
      };
    case 'asesmen':
      return {
        type: 'object',
        properties: {
          judulAsesmen: { type: 'string' },
          diagnostik: {
            type: 'array',
            items: {
              type: 'object',
              properties: {
                pertanyaan: { type: 'string' },
                tujuan: { type: 'string' },
                tindakLanjut: { type: 'string' },
              },
              required: ['pertanyaan', 'tujuan', 'tindakLanjut'],
            },
          },
          kisiKisi: {
            type: 'array',
            items: {
              type: 'object',
              properties: {
                no: { type: 'integer' },
                kodeTP: { type: 'string' },
                materi: { type: 'string' },
                indikatorSoal: { type: 'string' },
                levelKognitif: { type: 'string' },
                bentukSoal: { type: 'string' },
                nomorSoal: { type: 'string' },
                bobot: { type: 'integer' },
              },
              required: ['no', 'kodeTP', 'materi', 'indikatorSoal', 'levelKognitif', 'bentukSoal', 'nomorSoal', 'bobot'],
            },
          },
          soalPilihanGanda: {
            type: 'array',
            items: {
              type: 'object',
              properties: {
                nomor: { type: 'integer' },
                kodeTP: { type: 'string' },
                pertanyaan: { type: 'string' },
                opsi: { type: 'array', items: { type: 'string' } },
                kunci: { type: 'string' },
                pembahasan: { type: 'string' },
              },
              required: ['nomor', 'kodeTP', 'pertanyaan', 'opsi', 'kunci', 'pembahasan'],
            },
          },
          soalUraian: {
            type: 'array',
            items: {
              type: 'object',
              properties: {
                nomor: { type: 'integer' },
                kodeTP: { type: 'string' },
                pertanyaan: { type: 'string' },
                pedomanPenskoran: { type: 'string' },
                skorMaksimal: { type: 'integer' },
              },
              required: ['nomor', 'kodeTP', 'pertanyaan', 'pedomanPenskoran', 'skorMaksimal'],
            },
          },
          rumusNilai: { type: 'string' },
        },
        required: ['judulAsesmen', 'diagnostik', 'kisiKisi', 'soalPilihanGanda', 'soalUraian', 'rumusNilai'],
      };
    case 'rubrik':
      return {
        type: 'object',
        properties: {
          judulRubrik: { type: 'string' },
          pendekatanKKTP: { type: 'string' },
          intervalKKTP: {
            type: 'array',
            items: {
              type: 'object',
              properties: {
                rentang: { type: 'string' },
                kategori: { type: 'string' },
                tindakLanjut: { type: 'string' },
              },
              required: ['rentang', 'kategori', 'tindakLanjut'],
            },
          },
          kriteriaRubrik: {
            type: 'array',
            items: {
              type: 'object',
              properties: {
                aspek: { type: 'string' },
                kodeTP: { type: 'string' },
                bobotPersen: { type: 'integer' },
                baruBerkembang: { type: 'string' },
                layak: { type: 'string' },
                cakap: { type: 'string' },
                mahir: { type: 'string' },
              },
              required: ['aspek', 'kodeTP', 'bobotPersen', 'baruBerkembang', 'layak', 'cakap', 'mahir'],
            },
          },
          panduanKonversiNilai: { type: 'string' },
        },
        required: ['judulRubrik', 'pendekatanKKTP', 'intervalKKTP', 'kriteriaRubrik', 'panduanKonversiNilai'],
      };
    case 'remedial':
      return {
        type: 'object',
        properties: {
          judulProgram: { type: 'string' },
          kriteriaKetuntasan: { type: 'string' },
          strategiRemedial: {
            type: 'array',
            items: {
              type: 'object',
              properties: {
                polaKesulitan: { type: 'string' },
                metodeRemedial: { type: 'string' },
                bentukTugas: { type: 'string' },
                alokasiWaktu: { type: 'string' },
                kodeTP: { type: 'string' },
              },
              required: ['polaKesulitan', 'metodeRemedial', 'bentukTugas', 'alokasiWaktu', 'kodeTP'],
            },
          },
          strategiPengayaan: {
            type: 'array',
            items: {
              type: 'object',
              properties: {
                sasaran: { type: 'string' },
                kegiatanTantangan: { type: 'string' },
                produkAkhir: { type: 'string' },
                kodeTP: { type: 'string' },
              },
              required: ['sasaran', 'kegiatanTantangan', 'produkAkhir', 'kodeTP'],
            },
          },
          jadwalPelaksanaan: { type: 'string' },
          instrumenTindakLanjut: { type: 'array', items: { type: 'string' } },
        },
        required: ['judulProgram', 'kriteriaKetuntasan', 'strategiRemedial', 'strategiPengayaan', 'jadwalPelaksanaan', 'instrumenTindakLanjut'],
      };
    default:
      throw new Error(`Jenis dokumen tidak didukung: ${docType}`);
  }
}

const DOC_PROMPTS: Record<string, string> = {
  prota: 'Susun rasional program tahunan, catatan distribusi semester Ganjil/Genap, dan ketentuan evaluasi yang selaras dengan alokasi JP Master TP.',
  modul_ajar: `Susun Modul Ajar / RPP dengan pendekatan Pembelajaran Mendalam (Deep Learning) yang lengkap, sistematis, dan siap cetak sesuai 8 komponen resmi:
1. Identifikasi: karakteristikPesertaDidik, karakteristikMateri (jenis pengetahuan, tingkat kesulitan, konteks nyata), dan dimensiProfilLulusan (pilih 3-5 yang paling relevan dari 8 dimensi: Keimanan & Ketakwaan terhadap Tuhan YME, Kewargaan, Penalaran Kritis, Kreativitas, Kolaborasi, Kemandirian, Kesehatan, Komunikasi).
2. Desain Pembelajaran: tujuanPertemuan (awali tiap butir dengan label "Pertemuan X (Kode TP): ..."), topikUtama, praktikPedagogis (model, pendekatan berkesadaran/bermakna/menggembirakan, dan metode), kemitraanPembelajaran (kolaborasi guru/siswa/orang tua/komunitas), lingkunganPembelajaran (ruang fisik, virtual, budaya belajar), pemanfaatanDigital (selaras sarpras sekolah), pemahamanBermakna, dan pertanyaanPemantik.
3. Pengalaman Belajar: buat 2-3 pertemuan rinci dengan durasi menit realistis sesuai alokasi JP. Setiap pertemuan WAJIB memuat pendahuluan, kegiatan inti yang dibagi ke 3 tahap Pembelajaran Mendalam (intiMemahami, intiMengaplikasi, intiMerefleksi — isi juga inti sebagai ringkasan gabungan), dan penutup.
4. Asesmen Pembelajaran: asesmenRingkas (diagnostik/awal, formatif/proses, sumatif/akhir), teknikDanInstrumenPenilaian (3-4 baris mencakup Awal, Proses, Akhir), dan rubrikRingkas (3-4 aspek dengan 4 tingkat: baruBerkembang, layak, cakap, mahir).
5. Diferensiasi Pembelajaran: konten, proses, produk, serta pengayaanDanRemedial.
6. Media dan Sumber Belajar: mediaDanSumber (mediaPembelajaran, alatDanBahan sesuai sarpras, sumberBelajar, referensiPembelajaran) dan daftarPustaka.
7. Lampiran: ringkasan isi lkpdRingkas, bahanAjarRingkas, instrumenAsesmenRingkas, rubrikPenilaianRingkas, serta daftar pertanyaan refleksiGuru (3-4 butir), refleksiPesertaDidik (3-4 butir), dan glosarium (4-6 istilah).`,
  bahan_ajar: `Susun Bahan Ajar / handout peserta didik yang komunikatif, enak dibaca, dan terstruktur per bagian sesuai kode TP dengan merujuk pada katalog resmi SIBI Kemendikdasmen (https://buku.kemendikdasmen.go.id — Buku Siswa & Buku Panduan Guru Kurikulum Merdeka, PDF maupun buku interaktif).

ATURAN PENULISAN PARAGRAF & PENOMORAN RESMI INDONESIA:
- Tulis field "pengantar" dan "contohKontekstual" dalam paragraf pendek yang rapi (maksimal 3-4 kalimat per paragraf), dipisahkan dengan baris kosong (\\n\\n).
- Di dalam field "uraian", karena judul bagian sudah bernomor (1., 2., 3.), gunakan penomoran berjenjang huruf kecil untuk subpoin: "a. Judul Subpoin: ..." diikuti baris kosong (\\n\\n) sebelum "b. Judul Subpoin: ...".
- Jika ada rincian bertingkat di dalam satu subpoin, tuliskan di baris baru memakai format "1) ...", "2) ...", "3) ..." (JANGAN menuliskan (a), (b), (c) bertumpuk dalam satu paragraf panjang, dan JANGAN menyisipkan angka "4." di tengah paragraf).
- Pastikan tidak ada karakter kurung kurawal atau tanda baca rusak (seperti "};"). Gunakan notasi matematika/himpunan dalam teks biasa yang rapi.
- Gunakan bahasa Indonesia baku, hangat, runtut, dan sesuai usia perkembangan peserta didik.

ATURAN SUMBER REFERENSI:
- Sertakan rujukan ke SIBI Kemendikdasmen (https://buku.kemendikdasmen.go.id) pada field "referensi" (cantumkan Buku Siswa dan Buku Panduan Guru Kurikulum Merdeka sesuai jenjang, kelas, dan mata pelajaran).
- JANGAN mengarang nomor ISBN, nomor halaman spesifik, atau kutipan verbatim jika tidak muncul pada hasil pencarian SIBI yang diberikan.`,
  lkpd: 'Susun LKPD (Lembar Kerja Peserta Didik) terpisah pada array "daftarLKPD": TEPAT 1 LKPD untuk setiap pokok bahasan target yang diberikan di atas (MAKSIMAL 3 LKPD). Setiap LKPD wajib siap cetak untuk kelas nyata dengan nomorLKPD berurutan (1, 2, 3), pokokBahasan, kodeTP terkait, alokasiWaktu, petunjukBelajar, alatDanBahan sesuai sarpras sekolah, sumberBelajar, 2 aktivitas terstruktur (sertakan tabelHeader dan jumlahBarisTabel bila relevan untuk tabel pengamatan), 3-4 pertanyaanDiskusi, panduanKesimpulan, dan 2-3 refleksiSingkat.',
  media: 'Susun rancangan paket Media Pembelajaran sesuai sarana prasarana sekolah, dilengkapi 6-8 rancangan slide presentasi (judulSlide, poinUtama, visualSaran, catatanGuru) serta alternatif luring bila listrik/internet terkendala.',
  asesmen: 'Susun instrumen Asesmen lengkap yang terhubung langsung ke Kode TP: 3 pertanyaan diagnostik, tabel kisi-kisi lengkap, 5 soal Pilihan Ganda (dengan 4 opsi A-D, kunci jawaban tepat, dan pembahasan singkat), 3 soal Uraian dengan pedoman penskoran, dan rumus nilai akhir.',
  rubrik: 'Susun Rubrik Penilaian analitik 4 tingkat (Baru Berkembang, Layak, Cakap, Mahir) dan Kriteria Ketercapaian Tujuan Pembelajaran (KKTP) berbasis interval nilai. Pastikan total bobotPersen pada kriteriaRubrik tepat berjumlah 100.',
  remedial: 'Susun Program Remedial dan Pengayaan terintegrasi dengan kode TP, mencakup pola kesulitan umum siswa, metode bimbingan ulang, bentuk tugas, kegiatan tantangan pengayaan, produk akhir, jadwal pelaksanaan, dan daftar periksa tindak lanjut.',
};

app.post('/api/ai/generate-document', async (req: Request, res: Response) => {
  try {
    const { docType, masterData, selectedTpIds, customInstruction } = req.body || {};
    if (!docType || !masterData?.identity) {
      res.status(400).json({ error: 'Data permintaan dokumen tidak lengkap.' });
      return;
    }

    const schema = getDocSchema(docType);
    const { identity, cp, tpList } = masterData;
    const semesterTPs = (tpList || []).filter((tp: any) => tp.semester === identity.semester);
    const focusTPs =
      Array.isArray(selectedTpIds) && selectedTpIds.length > 0
        ? (tpList || []).filter((tp: any) => selectedTpIds.includes(tp.id))
        : semesterTPs.length > 0
        ? semesterTPs
        : tpList || [];

    let sibiReferenceBlock = '';
    if (docType === 'bahan_ajar') {
      try {
        const sibiQuery = `Cari judul resmi Buku Siswa dan Buku Panduan Guru Kurikulum Merdeka di SIBI Kemendikdasmen (site:buku.kemendikdasmen.go.id) untuk jenjang ${identity.jenjang} Kelas ${identity.kelas} mata pelajaran ${identity.mataPelajaran}. Sebutkan judul buku resmi dan tautan katalognya bila ditemukan.`;
        const sibiAi = getAIClient();
        const sibiRes = await sibiAi.interactions.create({
          model: MODEL,
          input: sibiQuery,
          tools: [{ type: 'google_search' }],
          store: false,
        });
        const sibiCites = extractCitations(sibiRes)
          .filter((c) => c.url.includes('kemendikdasmen.go.id') || c.url.includes('kemdikbud.go.id'))
          .slice(0, 5);
        sibiReferenceBlock = `\nRUJUKAN KATALOG RESMI SIBI KEMENDIKDASMEN (https://buku.kemendikdasmen.go.id):
${sibiRes.output_text || 'Gunakan rujukan umum katalog Buku Teks Kurikulum Merdeka di https://buku.kemendikdasmen.go.id.'}
${
  sibiCites.length > 0
    ? `Tautan resmi ditemukan:\n${sibiCites.map((c) => `- ${c.title}: ${c.url}`).join('\n')}`
    : '- Katalog Resmi SIBI Kemendikdasmen: https://buku.kemendikdasmen.go.id'
}\n`;
      } catch {
        sibiReferenceBlock = `\nRUJUKAN KATALOG RESMI SIBI KEMENDIKDASMEN:
- Portal resmi Buku Siswa & Buku Panduan Guru Kurikulum Merdeka (PDF & buku interaktif): https://buku.kemendikdasmen.go.id\n`;
      }
    }

    let lkpdTopicsBlock = '';
    let expectedLkpdCount = 1;
    let targetLkpdTopics: string[] = [];
    if (docType === 'lkpd') {
      const hasExplicitTpFilter = Array.isArray(selectedTpIds) && selectedTpIds.length > 0;
      const fromTPs = focusTPs.map((tp: any) => String(tp.materiPokok || '').trim());
      const parsedTopics = hasExplicitTpFilter
        ? parsePokokBahasanList('', fromTPs, 3)
        : parsePokokBahasanList(identity.pokokBahasan, fromTPs, 3);
      targetLkpdTopics = parsedTopics.length > 0 ? parsedTopics : ['Materi Pembelajaran Utama'];
      expectedLkpdCount = targetLkpdTopics.length;
      lkpdTopicsBlock = `\nDAFTAR POKOK BAHASAN TARGET LKPD (TEPAT ${expectedLkpdCount} LKPD TERPISAH — MAKSIMAL 3 LKPD):
${targetLkpdTopics.map((topic: string, idx: number) => `${idx + 1}. ${topic}`).join('\n')}
ATURAN KETAT:
- Buat TEPAT ${expectedLkpdCount} elemen terpisah di dalam array "daftarLKPD".
- Setiap elemen HANYA membahas 1 pokok bahasan saja secara mendalam (JANGAN menggabungkan 2 atau 3 pokok bahasan dalam 1 LKPD).
- Isi field "pokokBahasan" setiap elemen persis dengan 1 nama pokok bahasan di atas.\n`;
    }

    const contextText = `DATA PEMBELAJARAN UTAMA (MASTER LEARNING DATA — SATU SUMBER KEBENARAN):
- Satuan Pendidikan: ${identity.namaSekolah} (NPSN: ${identity.npsn || '-'})
- Jenjang / Fase / Kelas: ${identity.jenjang} / Fase ${identity.fase} / Kelas ${identity.kelas}
- Mata Pelajaran: ${identity.mataPelajaran}
- Semester / Tahun Ajaran: ${identity.semester} / ${identity.tahunAjaran}
- Alokasi Waktu: ${identity.jpPerMinggu} JP/minggu (${identity.menitPerJP} menit per JP)
- Minggu Efektif: ${identity.jumlahMingguEfektif} minggu
- Guru Pengampu: ${identity.namaGuru} (NIP: ${identity.nipGuru || '-'})
- Kepala Sekolah: ${identity.namaKepalaSekolah} (NIP: ${identity.nipKepalaSekolah || '-'})
- Karakteristik Peserta Didik: ${identity.karakteristikPesertaDidik || 'Umum'}
- Sarana & Prasarana: ${identity.saranaPrasarana || 'Standar'}
- Status CP: ${cp?.teacherConfirmed ? 'Sudah dikonfirmasi guru' : 'Rancangan AI — belum dikonfirmasi guru'}
- Elemen CP:
${(cp?.elements || [])
  .map((e: any) => `  * ${e.namaElemen}: ${e.isOfficialQuote ? e.cpResmi : e.interpretasiAI}`)
  .join('\n')}

- Tujuan Pembelajaran (TP) Fokus Dokumen Ini:
${focusTPs
  .map(
    (tp: any) =>
      `  * ${tp.kode} | ${tp.materiPokok} (${tp.alokasiJP} JP, ${tp.semester}): ${tp.rumusanTP}\n    Indikator: ${(tp.indikatorKetercapaian || []).join('; ')}`
  )
  .join('\n')}
${sibiReferenceBlock}${lkpdTopicsBlock}
TUGAS:
${DOC_PROMPTS[docType] || 'Susun dokumen perangkat pembelajaran terintegrasi.'}
${customInstruction ? `\nINSTRUKSI TAMBAHAN DARI GURU:\n${customInstruction}` : ''}

Pastikan seluruh isi dokumen menggunakan bahasa Indonesia yang baku, formal, praktis untuk guru Indonesia, dan konsisten dengan Kode TP serta identitas di atas.

ATURAN PENULISAN MATEMATIKA & MATA UANG (WAJIB, TANPA LATEX):
- JANGAN gunakan format LaTeX ($...$, \\frac, \\times, ^, _, atau kurung kurawal rumus).
- Gunakan simbol Unicode standar buku pelajaran Indonesia: pangkat (x², x³, 4³, aⁿ, 10⁻⁵, cm², m³), subskrip (x₁, x₂, y₁, y₂, Uₙ, Sₙ, H₂O, CO₂), perkalian/pembagian (× dan ÷, bukan huruf x atau *), serta simbol (≤, ≥, ≠, ±, ≈, √, π, °, ∈, ∉, ⊂, ∪, ∩, ∅, →, ∠, △, ∥, ⊥).
- Tulis nominal Rupiah secara utuh tanpa terpotong (contoh: Rp5.000, Rp15.000, Rp100.000).`;

    const ai = getAIClient();
    if (docType === 'lkpd') {
      const singleLkpdSchema = schema.properties?.daftarLKPD?.items || schema;
      const generatedItems = await Promise.all(
        targetLkpdTopics.map(async (topic: string, idx: number) => {
          const singleInput = `DATA PEMBELAJARAN UTAMA (MASTER LEARNING DATA — SATU SUMBER KEBENARAN):
- Satuan Pendidikan: ${identity.namaSekolah} (NPSN: ${identity.npsn || '-'})
- Jenjang / Fase / Kelas: ${identity.jenjang} / Fase ${identity.fase} / Kelas ${identity.kelas}
- Mata Pelajaran: ${identity.mataPelajaran}
- Semester / Tahun Ajaran: ${identity.semester} / ${identity.tahunAjaran}
- Alokasi Waktu: ${identity.jpPerMinggu} JP/minggu (${identity.menitPerJP} menit per JP)
- Guru Pengampu: ${identity.namaGuru} (NIP: ${identity.nipGuru || '-'})
- Karakteristik Peserta Didik: ${identity.karakteristikPesertaDidik || 'Umum'}
- Sarana & Prasarana: ${identity.saranaPrasarana || 'Standar'}
- Tujuan Pembelajaran (TP) Tersedia:
${focusTPs
  .map(
    (tp: any) =>
      `  * ${tp.kode} | ${tp.materiPokok} (${tp.alokasiJP} JP, ${tp.semester}): ${tp.rumusanTP}\n    Indikator: ${(tp.indikatorKetercapaian || []).join('; ')}`
  )
  .join('\n')}

FOKUS LKPD INI (WAJIB BERDIRI SENDIRI):
- Nomor LKPD: ${idx + 1} dari ${targetLkpdTopics.length}
- Pokok Bahasan Tunggal: ${topic}
- Susun TEPAT 1 LKPD lengkap yang HANYA membahas pokok bahasan "${topic}". JANGAN mencampur pokok bahasan lain (${targetLkpdTopics.filter((_, i) => i !== idx).join(', ') || 'tidak ada'}) ke dalam LKPD ini.
- Pilih kodeTP yang paling sesuai dengan "${topic}", serta isi alokasiWaktu realistis berdasarkan JP TP tersebut (${identity.menitPerJP} menit per JP).
- Wajib memuat: nomorLKPD (${idx + 1}), pokokBahasan ("${topic}"), kodeTP, judulLKPD, subjudul, alokasiWaktu, petunjukBelajar, alatDanBahan sesuai sarpras sekolah, sumberBelajar, 2 aktivitas terstruktur (sertakan tabelHeader dan jumlahBarisTabel bila relevan untuk tabel pengamatan), 3-4 pertanyaanDiskusi, panduanKesimpulan, dan 2-3 refleksiSingkat.
${customInstruction ? `\nINSTRUKSI TAMBAHAN DARI GURU:\n${customInstruction}` : ''}

ATURAN PENULISAN MATEMATIKA & MATA UANG (WAJIB, TANPA LATEX):
- JANGAN gunakan format LaTeX ($...$, \\frac, \\times, ^, _, atau kurung kurawal rumus).
- Gunakan simbol Unicode standar buku pelajaran Indonesia: pangkat (x², x³, 4³, aⁿ, 10⁻⁵, cm², m³), subskrip (x₁, x₂, y₁, y₂, Uₙ, Sₙ, H₂O, CO₂), perkalian/pembagian (× dan ÷), serta simbol (≤, ≥, ≠, ±, ≈, √, π, °).
- Tulis nominal Rupiah secara utuh tanpa terpotong (contoh: Rp5.000, Rp15.000, Rp100.000).`;

          const itemInteraction = await ai.interactions.create({
            model: MODEL,
            system_instruction:
              'Anda adalah asisten penyusun LKPD resmi bagi guru Indonesia (SD/SMP/SMA/SMK). Gunakan bahasa Indonesia yang baku, formal, praktis, dan selaras dengan Kurikulum Merdeka. Jangan pernah memakai LaTeX; selalu gunakan simbol matematika Unicode standar (x², x³, 4³, ×, ÷, ≤, ≥, ≠, √, π, °, H₂O, dsb.) dan tulis nominal Rupiah utuh.',
            input: singleInput,
            store: false,
            response_format: {
              type: 'text',
              mime_type: 'application/json',
              schema: singleLkpdSchema,
            },
          });

          const parsedItem: any = deepFormatMath(
            safeParseJson(
              itemInteraction.output_text,
              `Gagal memproses LKPD ${idx + 1} (${topic}) yang dihasilkan AI.`
            )
          );
          return {
            ...parsedItem,
            nomorLKPD: idx + 1,
            pokokBahasan: topic,
          };
        })
      );

      const first = generatedItems[0];
      res.json({
        content: {
          judulLKPD: first.judulLKPD,
          subjudul: first.subjudul,
          petunjukBelajar: first.petunjukBelajar || [],
          alatDanBahan: first.alatDanBahan || [],
          sumberBelajar: first.sumberBelajar || '',
          aktivitas: first.aktivitas || [],
          pertanyaanDiskusi: first.pertanyaanDiskusi || [],
          panduanKesimpulan: first.panduanKesimpulan || '',
          refleksiSingkat: first.refleksiSingkat || [],
          daftarLKPD: generatedItems,
        },
      });
      return;
    }

    const interaction = await ai.interactions.create({
      model: MODEL,
      system_instruction:
        'Anda adalah asisten penyusun perangkat pembelajaran resmi bagi guru Indonesia (SD/SMP/SMA/SMK). Gunakan bahasa Indonesia yang baku, formal, sistematis, dan selaras dengan Kurikulum Merdeka. Jangan mengklaim kutipan regulasi CP resmi tanpa sumber. Jangan pernah memakai LaTeX; selalu gunakan simbol matematika Unicode standar (x², x³, 4³, ×, ÷, ≤, ≥, ≠, √, π, °, H₂O, dsb.) dan tulis nominal Rupiah utuh.',
      input: contextText,
      store: false,
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema,
      },
    });

    const parsedContent: any = deepFormatMath(
      safeParseJson(interaction.output_text, 'Gagal memproses dokumen yang dihasilkan AI.')
    );

    res.json({ content: parsedContent });
  } catch (err) {
    const { status, message } = getApiErrorMessage(err);
    res.status(status).json({ error: message });
  }
});

async function startServer() {
  const isProd = process.env.NODE_ENV === 'production';

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    if (fs.existsSync(distPath)) {
      app.use(express.static(distPath));
      app.get('*', (_req, res) => {
        res.sendFile(path.join(distPath, 'index.html'));
      });
    }
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`SMART TEACHER AI server berjalan di http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Gagal memulai server:', err);
  process.exit(1);
});
