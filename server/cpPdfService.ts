import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export interface CPIndexEntry {
  lampiran: 'II' | 'III';
  title: string;
  startPage: number;
  endPage: number;
}

export interface OfficialCPExtract {
  found: boolean;
  entry?: CPIndexEntry;
  faseStartPage?: number;
  faseEndPage?: number;
  sumberReferensi?: string;
  pdfUrl?: string;
  verbatimText?: string;
}

const PDF_REL_PUBLIC = 'public/assets/aistudio/KepKaBSKAP-046_2025-ttg-CP_45809d2c.pdf';
const PDF_PUBLIC_URL = '/assets/aistudio/KepKaBSKAP-046_2025-ttg-CP_45809d2c.pdf';
const INDEX_PATH = path.resolve(__dirname, 'cp_index_046_2025.json');

let cachedIndex: CPIndexEntry[] | null = null;
let cachedPdfDocPromise: Promise<any> | null = null;

export function getCPIndex(): CPIndexEntry[] {
  if (!cachedIndex) {
    try {
      const raw = fs.readFileSync(INDEX_PATH, 'utf8');
      cachedIndex = JSON.parse(raw) as CPIndexEntry[];
    } catch {
      cachedIndex = [];
    }
  }
  return cachedIndex;
}

async function getPdfDocument() {
  if (!cachedPdfDocPromise) {
    cachedPdfDocPromise = (async () => {
      const pdfjsLib = await import('pdfjs-dist/legacy/build/pdf.mjs');
      const fullPath = path.resolve(__dirname, '..', PDF_REL_PUBLIC);
      const data = new Uint8Array(fs.readFileSync(fullPath));
      return pdfjsLib.getDocument({ data, useSystemFonts: true, verbosity: 0 }).promise;
    })();
  }
  return cachedPdfDocPromise;
}

const ALIAS_MAP: Array<{ keys: string[]; target: string; lampiran?: 'II' | 'III' }> = [
  { keys: ['projek ipas', 'pipas'], target: 'PROJEK ILMU PENGETAHUAN ALAM DAN SOSIAL', lampiran: 'III' },
  { keys: ['ipas', 'ilmu pengetahuan alam dan sosial'], target: 'ILMU PENGETAHUAN ALAM DAN SOSIAL (IPAS)', lampiran: 'II' },
  { keys: ['ipa', 'ilmu pengetahuan alam'], target: 'ILMU PENGETAHUAN ALAM (IPA)', lampiran: 'II' },
  { keys: ['ips', 'ilmu pengetahuan sosial'], target: 'ILMU PENGETAHUAN SOSIAL', lampiran: 'II' },
  { keys: ['pjok', 'penjas', 'penjasorkes', 'olahraga'], target: 'PENDIDIKAN JASMANI, OLAHRAGA, DAN KESEHATAN', lampiran: 'II' },
  { keys: ['pkn', 'ppkn', 'pendidikan pancasila'], target: 'PENDIDIKAN PANCASILA', lampiran: 'II' },
  { keys: ['pai', 'agama islam', 'pendidikan agama islam'], target: 'PENDIDIKAN AGAMA ISLAM DAN BUDI PEKERTI', lampiran: 'II' },
  { keys: ['agama kristen', 'pak'], target: 'PENDIDIKAN AGAMA KRISTEN DAN BUDI PEKERTI', lampiran: 'II' },
  { keys: ['agama katolik'], target: 'PENDIDIKAN AGAMA KATOLIK DAN BUDI PEKERTI', lampiran: 'II' },
  { keys: ['agama hindu'], target: 'PENDIDIKAN AGAMA HINDU DAN BUDI PEKERTI', lampiran: 'II' },
  { keys: ['agama buddha'], target: 'PENDIDIKAN AGAMA BUDDHA DAN BUDI PEKERTI', lampiran: 'II' },
  { keys: ['agama khonghucu', 'konghucu'], target: 'PENDIDIKAN AGAMA KHONGHUCU DAN BUDI PEKERTI', lampiran: 'II' },
  { keys: ['koding', 'kka', 'kecerdasan artifisial'], target: 'KODING DAN KECERDASAN ARTIFISIAL', lampiran: 'II' },
  { keys: ['b. indonesia', 'b indonesia', 'bahasa indonesia'], target: 'BAHASA INDONESIA', lampiran: 'II' },
  { keys: ['b. inggris', 'b inggris', 'bahasa inggris'], target: 'BAHASA INGGRIS', lampiran: 'II' },
  { keys: ['seni dan budaya', 'seni budaya'], target: 'SENI RUPA', lampiran: 'II' },
  { keys: ['mtk', 'matematika'], target: 'MATEMATIKA', lampiran: 'II' },
];

function normalize(str: string): string {
  return str
    .toLowerCase()
    .replace(/[().,/&-]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function findSubjectEntry(mataPelajaran: string, jenjang: string): CPIndexEntry | undefined {
  const index = getCPIndex();
  const q = normalize(mataPelajaran);
  if (!q) return undefined;

  const isSMK = jenjang === 'SMK';
  const preferredLampiran: 'II' | 'III' = isSMK ? 'III' : 'II';

  // 1. Check explicit alias map (prefer Lampiran II for general subjects even on SMK if asked)
  for (const alias of ALIAS_MAP) {
    if (alias.keys.some((k) => q === normalize(k) || q.includes(normalize(k)))) {
      const targetNorm = normalize(alias.target);
      const hit = index.find(
        (e) =>
          (!alias.lampiran || e.lampiran === alias.lampiran) &&
          normalize(e.title) === targetNorm
      );
      if (hit) return hit;
    }
  }

  // 2. Exact match in preferred Lampiran, then other Lampiran
  const exactPreferred = index.find((e) => e.lampiran === preferredLampiran && normalize(e.title) === q);
  if (exactPreferred) return exactPreferred;

  const exactAny = index.find((e) => normalize(e.title) === q);
  if (exactAny) return exactAny;

  // 3. Substring / token overlap scoring
  const qTokens = q.split(' ').filter((t) => t.length >= 2);
  let best: { entry: CPIndexEntry; score: number } | undefined;

  for (const entry of index) {
    const tNorm = normalize(entry.title);
    let score = 0;
    if (tNorm.includes(q) || q.includes(tNorm)) {
      score += 50;
    }
    const overlap = qTokens.filter((tok) => tNorm.includes(tok)).length;
    if (overlap === 0 && score === 0) continue;
    score += (overlap / Math.max(qTokens.length, 1)) * 40;
    if (entry.lampiran === preferredLampiran) score += 8;
    // Slight preference for non-"tingkat lanjut" unless user requested "tingkat lanjut"
    if (tNorm.includes('tingkat lanjut') && !q.includes('tingkat lanjut')) {
      score -= 12;
    }
    if (!best || score > best.score) {
      best = { entry, score };
    }
  }

  if (best && best.score >= 30) {
    return best.entry;
  }
  return undefined;
}

export async function extractOfficialCPFromPdf(params: {
  mataPelajaran: string;
  jenjang: string;
  fase: string;
}): Promise<OfficialCPExtract> {
  const entry = findSubjectEntry(params.mataPelajaran, params.jenjang);
  if (!entry) return { found: false };

  const pdfPath = path.resolve(__dirname, '..', PDF_REL_PUBLIC);
  if (!fs.existsSync(pdfPath)) return { found: false };

  try {
    const doc = await getPdfDocument();
    const pages: Array<{ page: number; text: string }> = [];

    // Locate "D. Capaian Pembelajaran" section within entry page range (cap scan to 18 pages for safety)
    const scanEnd = Math.min(entry.endPage, entry.startPage + 18, doc.numPages);
    for (let p = entry.startPage; p <= scanEnd; p++) {
      const page = await doc.getPage(p);
      const tc = await page.getTextContent();
      const text = tc.items.map((i: any) => i.str).join(' ').replace(/\s+/g, ' ').trim();
      pages.push({ page: p, text });
    }

    // Find start of CP section & requested Fase
    const faseRegex = new RegExp(`(?:^|\\s)(?:\\d+\\.\\s*)?Fase\\s+${params.fase}\\b`, 'i');
    const nextFaseLetters = ['A', 'B', 'C', 'D', 'E', 'F'].filter((f) => f > params.fase);
    const nextFaseRegex =
      nextFaseLetters.length > 0
        ? new RegExp(`(?:\\d+\\.\\s*)?Fase\\s+(?:${nextFaseLetters.join('|')})\\s*\\(`, 'i')
        : null;

    let cpSectionStartIdx = pages.findIndex((p) => /D\.\s*Capaian\s+Pembelajaran/i.test(p.text));
    if (cpSectionStartIdx < 0) cpSectionStartIdx = 0;

    let faseIdx = -1;
    for (let i = cpSectionStartIdx; i < pages.length; i++) {
      if (faseRegex.test(pages[i].text)) {
        // Ensure we don't accidentally hit table/intro mention before actual section
        if (i >= cpSectionStartIdx) {
          faseIdx = i;
          break;
        }
      }
    }

    const startSlice = faseIdx >= 0 ? faseIdx : cpSectionStartIdx;
    let endSlice = pages.length - 1;
    if (nextFaseRegex) {
      for (let i = startSlice; i < pages.length; i++) {
        const textToCheck =
          i === startSlice
            ? pages[i].text.slice(Math.max(0, pages[i].text.search(faseRegex) + 12))
            : pages[i].text;
        if (nextFaseRegex.test(textToCheck)) {
          endSlice = i;
          break;
        }
      }
    }

    const slicePages = pages.slice(startSlice, Math.min(endSlice + 1, startSlice + 5));
    const faseStartPage = slicePages[0]?.page || entry.startPage;
    const faseEndPage = slicePages[slicePages.length - 1]?.page || entry.endPage;
    const combinedText = slicePages
      .map((p) => `[Halaman ${p.page} Lampiran ${entry.lampiran}]\n${p.text}`)
      .join('\n\n')
      .slice(0, 14000);

    return {
      found: true,
      entry,
      faseStartPage,
      faseEndPage,
      sumberReferensi: `Keputusan Kepala BSKAP Kemendikdasmen Nomor 046/H/KR/2025 — ${entry.title} (Lampiran ${entry.lampiran}, hlm. ${faseStartPage}${faseEndPage > faseStartPage ? `–${faseEndPage}` : ''})`,
      pdfUrl: `${PDF_PUBLIC_URL}#page=${faseStartPage}`,
      verbatimText: combinedText,
    };
  } catch (err) {
    console.error('Gagal membaca PDF KepKaBSKAP 046/2025:', err);
    return { found: false };
  }
}
