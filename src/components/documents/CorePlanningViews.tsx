import { useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  CheckCircle2,
  ExternalLink,
  FileText,
  Plus,
  RefreshCw,
  Search,
  ShieldAlert,
  Trash2,
} from 'lucide-react';
import type {
  CPData,
  CPElement,
  DocumentType,
  MasterLearningData,
  PromesSchedule,
  ProtaNarrative,
  Semester,
  TujuanPembelajaran,
} from '../../types/learning';
import { copyElementText, exportElementToWord } from '../../utils/exportUtils';
import { DocumentHeader, DocumentSignature, MetaTable, NumberedList } from '../DocumentHeader';
import { DocumentToolbar } from '../DocumentToolbar';

interface CommonDocProps {
  masterData: MasterLearningData;
  onGenerateDoc: (
    docType: DocumentType,
    options?: { selectedTpIds?: string[]; customInstruction?: string }
  ) => Promise<void>;
  isGeneratingDoc: DocumentType | null;
}

/* -------------------------------------------------------------------------- */
/* 1. PROGRAM TAHUNAN (PROTA)                                                 */
/* -------------------------------------------------------------------------- */
export function ProtaView({ masterData, onGenerateDoc, isGeneratingDoc }: CommonDocProps) {
  const sheetRef = useRef<HTMLDivElement>(null);
  const { identity, cp, tpList, generatedDocs, masterVersion } = masterData;
  const narrativeEntry = generatedDocs.prota;
  const narrative: ProtaNarrative | undefined = narrativeEntry?.data;
  const isOutOfSync = Boolean(narrativeEntry && narrativeEntry.meta.syncedVersion < masterVersion);

  const ganjilTPs = tpList.filter((t) => t.semester === 'Ganjil').sort((a, b) => a.urutan - b.urutan);
  const genapTPs = tpList.filter((t) => t.semester === 'Genap').sort((a, b) => a.urutan - b.urutan);
  const totalGanjil = ganjilTPs.reduce((s, t) => s + t.alokasiJP, 0);
  const totalGenap = genapTPs.reduce((s, t) => s + t.alokasiJP, 0);
  const totalTahun = totalGanjil + totalGenap;

  return (
    <div className="max-w-5xl mx-auto">
      <DocumentToolbar
        title="Program Tahunan (Prota)"
        docNumber="01"
        onPrint={() => window.print()}
        onExportWord={() =>
          exportElementToWord(sheetRef.current, 'Program Tahunan (Prota)', identity, 'PROTA')
        }
        onCopy={() => copyElementText(sheetRef.current)}
        onGenerate={(opts) => onGenerateDoc('prota', opts)}
        isGenerating={isGeneratingDoc === 'prota'}
        hasGeneratedContent={Boolean(narrative)}
        isOutOfSync={isOutOfSync}
        generatedAt={narrativeEntry?.meta.generatedAt}
      />

      <div
        ref={sheetRef}
        className="print-document-sheet bg-white border border-slate-200 rounded-md p-6 lg:p-10 space-y-6"
      >
        <DocumentHeader
          title="PROGRAM TAHUNAN (PROTA)"
          subtitle={`Tahun Ajaran ${identity.tahunAjaran} · Kurikulum Merdeka`}
          identity={identity}
          extraMeta={[
            { label: 'Kepala Sekolah', value: identity.namaKepalaSekolah || '-' },
            { label: 'Total Beban Tahunan', value: `${totalTahun} JP (${ganjilTPs.length + genapTPs.length} TP)` },
          ]}
        />

        {/* Ringkasan CP */}
        <section className="space-y-2 print-break-inside-avoid">
          <h3 className="text-[14px] font-bold text-slate-900">
            A. Capaian Pembelajaran (CP) Fase {identity.fase}
          </h3>
          <p className="text-[12px] text-slate-600">
            Status: {cp.teacherConfirmed ? 'Telah dikonfirmasi guru' : 'Rancangan AI — menunggu konfirmasi guru'} · Sumber: {cp.sumberReferensi}
          </p>
          <div className="space-y-2 text-[13px] text-slate-800 leading-relaxed">
            {cp.elements.map((el) => (
              <div key={el.id} className="border border-slate-200 rounded-md p-3">
                <p className="font-semibold text-slate-900">{el.namaElemen}</p>
                <p className="mt-0.5 text-slate-700">
                  {el.isOfficialQuote ? el.cpResmi : el.interpretasiAI}
                </p>
              </div>
            ))}
          </div>
        </section>

        {narrative?.rasional && (
          <section className="space-y-1.5 print-break-inside-avoid">
            <h3 className="text-[14px] font-bold text-slate-900">B. Rasional Program Tahunan</h3>
            <p className="text-[13px] text-slate-700 leading-relaxed">{narrative.rasional}</p>
          </section>
        )}

        {/* Tabel Distribusi Tahunan */}
        <section className="space-y-2">
          <h3 className="text-[14px] font-bold text-slate-900">
            {narrative?.rasional ? 'C.' : 'B.'} Distribusi Materi, Tujuan Pembelajaran, dan Alokasi Waktu
          </h3>
          <div className="overflow-x-auto">
            <table className="w-full border-collapse border border-slate-300 text-[12.5px]">
              <thead>
                <tr className="bg-slate-100 text-slate-900">
                  <th className="border border-slate-300 px-3 py-2 w-20 text-left">Kode TP</th>
                  <th className="border border-slate-300 px-3 py-2 text-left">Materi Pokok</th>
                  <th className="border border-slate-300 px-3 py-2 text-left">Tujuan Pembelajaran (TP)</th>
                  <th className="border border-slate-300 px-3 py-2 w-20 text-center">Semester</th>
                  <th className="border border-slate-300 px-3 py-2 w-24 text-right">Alokasi (JP)</th>
                </tr>
              </thead>
              <tbody>
                <tr className="bg-slate-50 font-semibold text-slate-800">
                  <td colSpan={5} className="border border-slate-300 px-3 py-1.5">
                    Semester Ganjil
                  </td>
                </tr>
                {ganjilTPs.map((tp) => (
                  <tr key={tp.id}>
                    <td className="border border-slate-300 px-3 py-2 font-mono tabular-nums font-medium">{tp.kode}</td>
                    <td className="border border-slate-300 px-3 py-2 font-medium text-slate-900">{tp.materiPokok}</td>
                    <td className="border border-slate-300 px-3 py-2 text-slate-700 leading-snug">{tp.rumusanTP}</td>
                    <td className="border border-slate-300 px-3 py-2 text-center">Ganjil</td>
                    <td className="border border-slate-300 px-3 py-2 text-right font-mono tabular-nums">{tp.alokasiJP} JP</td>
                  </tr>
                ))}
                <tr className="bg-slate-50 font-semibold">
                  <td colSpan={4} className="border border-slate-300 px-3 py-1.5 text-right">
                    Jumlah Semester Ganjil
                  </td>
                  <td className="border border-slate-300 px-3 py-1.5 text-right font-mono tabular-nums">
                    {totalGanjil} JP
                  </td>
                </tr>

                <tr className="bg-slate-50 font-semibold text-slate-800">
                  <td colSpan={5} className="border border-slate-300 px-3 py-1.5">
                    Semester Genap
                  </td>
                </tr>
                {genapTPs.map((tp) => (
                  <tr key={tp.id}>
                    <td className="border border-slate-300 px-3 py-2 font-mono tabular-nums font-medium">{tp.kode}</td>
                    <td className="border border-slate-300 px-3 py-2 font-medium text-slate-900">{tp.materiPokok}</td>
                    <td className="border border-slate-300 px-3 py-2 text-slate-700 leading-snug">{tp.rumusanTP}</td>
                    <td className="border border-slate-300 px-3 py-2 text-center">Genap</td>
                    <td className="border border-slate-300 px-3 py-2 text-right font-mono tabular-nums">{tp.alokasiJP} JP</td>
                  </tr>
                ))}
                <tr className="bg-slate-50 font-semibold">
                  <td colSpan={4} className="border border-slate-300 px-3 py-1.5 text-right">
                    Jumlah Semester Genap
                  </td>
                  <td className="border border-slate-300 px-3 py-1.5 text-right font-mono tabular-nums">
                    {totalGenap} JP
                  </td>
                </tr>

                <tr className="bg-[#1E3A5F] text-white font-bold">
                  <td colSpan={4} className="border border-[#1E3A5F] px-3 py-2 text-right">
                    TOTAL ALOKASI WAKTU SATU TAHUN AJARAN
                  </td>
                  <td className="border border-[#1E3A5F] px-3 py-2 text-right font-mono tabular-nums">
                    {totalTahun} JP
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
          <p className="text-[11.5px] text-slate-500">
            Catatan sinkronisasi: Perubahan alokasi JP atau rumusan TP di menu ATP otomatis memperbarui tabel Prota dan matriks Promes.
          </p>
        </section>

        {narrative && (
          <section className="grid grid-cols-1 md:grid-cols-2 gap-4 text-[12.5px] text-slate-700 print-break-inside-avoid">
            <div className="border border-slate-200 rounded-md p-3.5">
              <p className="font-semibold text-slate-900 mb-1">Catatan Distribusi Waktu</p>
              <p className="leading-relaxed">{narrative.catatanDistribusi}</p>
            </div>
            <div className="border border-slate-200 rounded-md p-3.5">
              <p className="font-semibold text-slate-900 mb-1">Ketentuan Penilaian & Evaluasi</p>
              <p className="leading-relaxed">{narrative.ketentuanEvaluasi}</p>
            </div>
          </section>
        )}

        <DocumentSignature identity={identity} />
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* 2. PROGRAM SEMESTER (PROMES)                                               */
/* -------------------------------------------------------------------------- */
export function PromesView({
  masterData,
  onUpdatePromes,
  onAutoBalancePromes,
}: {
  masterData: MasterLearningData;
  onUpdatePromes: (schedule: PromesSchedule) => void;
  onAutoBalancePromes: () => void;
}) {
  const sheetRef = useRef<HTMLDivElement>(null);
  const { identity, tpList, promesSchedule } = masterData;
  const activeTPs = tpList
    .filter((tp) => tp.semester === identity.semester)
    .sort((a, b) => a.urutan - b.urutan);

  const bulanList = promesSchedule.bulanList;
  const totalSlots = bulanList.length * 4;

  const handleCellChange = (tpId: string, slotIndex: number, rawVal: string) => {
    const val = Math.max(0, Math.min(20, Number(rawVal) || 0));
    const currentRow = promesSchedule.allocations[tpId]
      ? [...promesSchedule.allocations[tpId]]
      : new Array(totalSlots).fill(0);
    currentRow[slotIndex] = val;
    onUpdatePromes({
      ...promesSchedule,
      allocations: {
        ...promesSchedule.allocations,
        [tpId]: currentRow,
      },
    });
  };

  const totalScheduledSemester = activeTPs.reduce((sum, tp) => {
    const row = promesSchedule.allocations[tp.id] || [];
    return sum + row.reduce((a, b) => a + b, 0);
  }, 0);
  const totalProtaSemester = activeTPs.reduce((s, tp) => s + tp.alokasiJP, 0);

  return (
    <div className="max-w-6xl mx-auto">
      <DocumentToolbar
        title="Program Semester (Promes)"
        docNumber="02"
        onPrint={() => window.print()}
        onExportWord={() =>
          exportElementToWord(sheetRef.current, 'Program Semester (Promes)', identity, 'PROMES')
        }
        onCopy={() => copyElementText(sheetRef.current)}
      />

      <div className="no-print mb-4 flex flex-wrap items-center justify-between gap-3 px-4 py-3 bg-white border border-slate-200 rounded-md text-[12.5px]">
        <div className="text-slate-700">
          Rekonsiliasi dengan Prota ({identity.semester}):{' '}
          <strong className="font-mono tabular-nums text-slate-900">
            {totalScheduledSemester} JP terjadwal
          </strong>{' '}
          dari target Prota{' '}
          <strong className="font-mono tabular-nums text-slate-900">
            {totalProtaSemester} JP
          </strong>
          {totalScheduledSemester !== totalProtaSemester ? (
            <span className="ml-2 text-amber-700 font-medium">
              (Selisih {totalScheduledSemester - totalProtaSemester} JP — klik sel atau distribusikan ulang)
            </span>
          ) : (
            <span className="ml-2 text-emerald-700 font-medium">(Konsisten dengan Prota)</span>
          )}
        </div>
        <button
          type="button"
          onClick={onAutoBalancePromes}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-[12px] font-medium text-white bg-[#1E3A5F] rounded-md hover:bg-[#162C49] whitespace-nowrap"
        >
          <RefreshCw className="w-3.5 h-3.5" />
          Distribusikan Otomatis dari Prota
        </button>
      </div>

      <div
        ref={sheetRef}
        className="print-document-sheet bg-white border border-slate-200 rounded-md p-6 lg:p-8 space-y-6"
      >
        <DocumentHeader
          title="PROGRAM SEMESTER (PROMES)"
          subtitle={`Semester ${identity.semester} · Tahun Ajaran ${identity.tahunAjaran}`}
          identity={identity}
          extraMeta={[
            { label: 'Minggu Efektif', value: `${identity.jumlahMingguEfektif} minggu` },
            { label: 'Kapasitas Semester', value: `${identity.jumlahMingguEfektif * identity.jpPerMinggu} JP` },
          ]}
        />

        <div className="overflow-x-auto">
          <table className="w-full border-collapse border border-slate-300 text-[11.5px]">
            <thead>
              <tr className="bg-slate-100 text-slate-900">
                <th rowSpan={2} className="border border-slate-300 px-2 py-2 text-left min-w-[72px]">
                  Kode
                </th>
                <th rowSpan={2} className="border border-slate-300 px-2 py-2 text-left min-w-[180px]">
                  Materi Pokok / Tujuan Pembelajaran
                </th>
                <th rowSpan={2} className="border border-slate-300 px-2 py-2 text-right w-14">
                  JP Prota
                </th>
                {bulanList.map((bulan) => (
                  <th key={bulan} colSpan={4} className="border border-slate-300 px-1 py-1.5 text-center">
                    {bulan}
                  </th>
                ))}
                <th rowSpan={2} className="border border-slate-300 px-2 py-2 text-right w-14">
                  Total
                </th>
              </tr>
              <tr className="bg-slate-50 text-slate-600 font-mono">
                {bulanList.map((bulan) =>
                  [1, 2, 3, 4].map((w) => (
                    <th key={`${bulan}-${w}`} className="border border-slate-300 px-0.5 py-1 w-7 text-center font-normal">
                      {w}
                    </th>
                  ))
                )}
              </tr>
            </thead>
            <tbody>
              {activeTPs.map((tp) => {
                const row = promesSchedule.allocations[tp.id] || new Array(totalSlots).fill(0);
                const rowTotal = row.reduce((a, b) => a + b, 0);
                return (
                  <tr key={tp.id}>
                    <td className="border border-slate-300 px-2 py-2 font-mono tabular-nums font-medium">
                      {tp.kode}
                    </td>
                    <td className="border border-slate-300 px-2 py-2">
                      <p className="font-semibold text-slate-900">{tp.materiPokok}</p>
                      <p className="text-[11px] text-slate-600 leading-snug mt-0.5">{tp.rumusanTP}</p>
                    </td>
                    <td className="border border-slate-300 px-2 py-2 text-right font-mono tabular-nums font-medium">
                      {tp.alokasiJP}
                    </td>
                    {Array.from({ length: totalSlots }).map((_, slotIdx) => {
                      const val = row[slotIdx] || 0;
                      return (
                        <td
                          key={slotIdx}
                          className={`border border-slate-300 p-0 text-center ${
                            val > 0 ? 'bg-slate-100 font-semibold text-[#1E3A5F]' : ''
                          }`}
                        >
                          <input
                            type="number"
                            min={0}
                            max={20}
                            aria-label={`${tp.kode} minggu ${slotIdx + 1}`}
                            value={val === 0 ? '' : val}
                            onChange={(e) => handleCellChange(tp.id, slotIdx, e.target.value)}
                            className="w-7 h-8 text-center bg-transparent font-mono tabular-nums text-[11px] focus:outline-none focus:bg-sky-50"
                          />
                        </td>
                      );
                    })}
                    <td
                      className={`border border-slate-300 px-2 py-2 text-right font-mono tabular-nums font-semibold ${
                        rowTotal === tp.alokasiJP ? 'text-emerald-800' : 'text-amber-800'
                      }`}
                    >
                      {rowTotal}
                    </td>
                  </tr>
                );
              })}

              {/* Ringkasan jadwal asesmen */}
              <tr className="bg-slate-50">
                <td colSpan={3} className="border border-slate-300 px-2 py-2 font-semibold text-slate-800">
                  Evaluasi & Asesmen Sumatif
                </td>
                {Array.from({ length: totalSlots }).map((_, slotIdx) => {
                  const bIdx = Math.floor(slotIdx / 4);
                  const wNum = (slotIdx % 4) + 1;
                  const mark = promesSchedule.mingguAsesmenSumatif.find(
                    (m) => m.bulanIndex === bIdx && m.mingguKe === wNum
                  );
                  return (
                    <td
                      key={slotIdx}
                      title={mark?.keterangan}
                      className={`border border-slate-300 px-0.5 py-1 text-center text-[10px] font-semibold ${
                        mark ? 'bg-amber-100 text-amber-900' : ''
                      }`}
                    >
                      {mark ? (mark.keterangan.includes('Tengah') ? 'TS' : 'AS') : ''}
                    </td>
                  );
                })}
                <td className="border border-slate-300 px-2 py-2 text-right font-mono tabular-nums font-bold">
                  {totalScheduledSemester}
                </td>
              </tr>
            </tbody>
          </table>
        </div>

        <div className="text-[12px] text-slate-600 space-y-1 print-break-inside-avoid">
          <p>
            <strong>Keterangan:</strong> TS = Asesmen Sumatif Tengah Semester (ASTS), AS = Asesmen Sumatif Akhir Semester (ASAS).
          </p>
          <p>{promesSchedule.catatanMingguEfektif}</p>
        </div>

        <DocumentSignature identity={identity} />
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* 3. CAPAIAN PEMBELAJARAN (CP)                                               */
/* -------------------------------------------------------------------------- */
export function CPView({
  masterData,
  onUpdateCP,
  onVerifyCPOnline,
  isVerifyingCP,
}: {
  masterData: MasterLearningData;
  onUpdateCP: (updated: CPData) => void;
  onVerifyCPOnline: () => Promise<void>;
  isVerifyingCP: boolean;
}) {
  const sheetRef = useRef<HTMLDivElement>(null);
  const { identity, cp } = masterData;
  const [editingElId, setEditingElId] = useState<string | null>(null);

  const toggleConfirm = () => {
    onUpdateCP({
      ...cp,
      teacherConfirmed: !cp.teacherConfirmed,
      confirmedAt: !cp.teacherConfirmed ? new Date().toISOString() : undefined,
    });
  };

  const updateElement = (elId: string, patch: Partial<CPElement>) => {
    onUpdateCP({
      ...cp,
      elements: cp.elements.map((el) => (el.id === elId ? { ...el, ...patch } : el)),
    });
  };

  const addElement = () => {
    const newEl: CPElement = {
      id: `el-${Date.now()}`,
      namaElemen: `Elemen Baru ${cp.elements.length + 1}`,
      cpResmi: 'Tempelkan kutipan CP resmi dari dokumen Keputusan Kepala BSKAP di sini apabila sudah tersedia.',
      isOfficialQuote: false,
      interpretasiAI: 'Tuliskan deskripsi interpretasi kompetensi operasional untuk elemen ini.',
      deskripsiKompetensi: 'Ringkasan kompetensi inti yang dicapai peserta didik.',
    };
    onUpdateCP({ ...cp, elements: [...cp.elements, newEl] });
    setEditingElId(newEl.id);
  };

  return (
    <div className="max-w-5xl mx-auto">
      <DocumentToolbar
        title="Capaian Pembelajaran (CP)"
        docNumber="03"
        onPrint={() => window.print()}
        onExportWord={() =>
          exportElementToWord(sheetRef.current, 'Capaian Pembelajaran (CP)', identity, 'CP')
        }
        onCopy={() => copyElementText(sheetRef.current)}
      />

      {/* Panel Verifikasi & Konfirmasi Guru */}
      <div className="no-print mb-5 p-4 bg-white border border-slate-200 rounded-md flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-start gap-3 max-w-2xl">
          {cp.teacherConfirmed ? (
            <CheckCircle2 className="w-5 h-5 text-emerald-700 shrink-0 mt-0.5" />
          ) : (
            <ShieldAlert className="w-5 h-5 text-amber-700 shrink-0 mt-0.5" />
          )}
          <div className="text-[13px]">
            <p className="font-semibold text-slate-900">
              {cp.teacherConfirmed
                ? 'CP Telah Dikonfirmasi oleh Guru'
                : 'Peringatan Akademik: CP Belum Dikonfirmasi Guru'}
            </p>
            <p className="text-slate-600 mt-0.5">
              Aplikasi tidak pernah mengklaim teks AI sebagai kutipan CP resmi tanpa verifikasi sumber. Periksa rujukan BSKAP resmi lalu konfirmasi CP sebagai dasar penyusunan ATP.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <a
            href="/assets/aistudio/KepKaBSKAP-046_2025-ttg-CP_45809d2c.pdf"
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1.5 px-3 py-2 text-[12.5px] font-medium text-[#1E3A5F] bg-white border border-slate-300 rounded-md hover:bg-slate-50 whitespace-nowrap"
          >
            <FileText className="w-3.5 h-3.5" />
            Buka PDF 046/2025
          </a>
          <button
            type="button"
            onClick={onVerifyCPOnline}
            disabled={isVerifyingCP}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-[12.5px] font-medium text-slate-800 bg-white border border-slate-300 rounded-md hover:bg-slate-50 disabled:opacity-60 whitespace-nowrap"
          >
            {isVerifyingCP ? (
              <RefreshCw className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <Search className="w-3.5 h-3.5" />
            )}
            {isVerifyingCP ? 'Mengambil CP...' : 'Ambil CP Resmi (046/2025)'}
          </button>
          <button
            type="button"
            onClick={toggleConfirm}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-[12.5px] font-semibold rounded-md whitespace-nowrap transition-colors ${
              cp.teacherConfirmed
                ? 'bg-slate-100 text-slate-800 border border-slate-300 hover:bg-slate-200'
                : 'bg-emerald-700 text-white hover:bg-emerald-800'
            }`}
          >
            <CheckCircle2 className="w-3.5 h-3.5" />
            {cp.teacherConfirmed ? 'Batalkan Konfirmasi' : 'Konfirmasi CP oleh Guru'}
          </button>
        </div>
      </div>

      <div
        ref={sheetRef}
        className="print-document-sheet bg-white border border-slate-200 rounded-md p-6 lg:p-10 space-y-6"
      >
        <DocumentHeader
          title="CAPAIAN PEMBELAJARAN (CP)"
          subtitle={`Mata Pelajaran ${identity.mataPelajaran} · Fase ${identity.fase}`}
          identity={identity}
          extraMeta={[
            {
              label: 'Status Referensi CP',
              value:
                cp.statusVerifikasi === 'referensi_terverifikasi'
                  ? 'Terverifikasi (KepKaBSKAP 046/2025)'
                  : 'Rancangan AI — Perlu Verifikasi Guru',
            },
            { label: 'Tanggal Akses', value: cp.tanggalAkses || '-' },
          ]}
        />

        {/* Sumber & Referensi */}
        <section className="p-4 bg-slate-50 border border-slate-200 rounded-md space-y-2.5 text-[12.5px]">
          <p className="font-semibold text-slate-900">Sumber Referensi Kurikulum</p>
          <MetaTable
            labelWidth="136px"
            rows={[
              { label: 'Dasar Regulasi', value: cp.sumberReferensi },
              { label: 'Tanggal Akses', value: cp.tanggalAkses || '-', mono: true },
              { label: 'Catatan Validasi', value: cp.catatanValidasi },
            ]}
          />
          {cp.citations.length > 0 && (
            <div className="pt-2 border-t border-slate-200 space-y-1">
              <p className="font-medium text-slate-800">Tautan Dokumen Rujukan:</p>
              <ul className="space-y-1">
                {cp.citations.map((src) => (
                  <li key={src.url}>
                    <a
                      href={src.url}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 text-[#1E3A5F] hover:underline break-all"
                    >
                      <ExternalLink className="w-3 h-3 shrink-0" />
                      {src.title || src.url}
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </section>

        {/* Pemisahan Tegas: CP Resmi vs Interpretasi AI */}
        <section className="space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-[14.5px] font-bold text-slate-900">
              Rincian Elemen Capaian Pembelajaran
            </h3>
            <button
              type="button"
              onClick={addElement}
              className="no-print inline-flex items-center gap-1 px-2.5 py-1.5 text-[12px] font-medium text-[#1E3A5F] border border-slate-300 rounded-md hover:bg-slate-50"
            >
              <Plus className="w-3.5 h-3.5" />
              Tambah Elemen
            </button>
          </div>

          {cp.elements.map((el) => {
            const editing = editingElId === el.id;
            return (
              <div key={el.id} className="border border-slate-300 rounded-md overflow-hidden print-break-inside-avoid">
                <div className="px-4 py-2.5 bg-slate-100 border-b border-slate-300 flex items-center justify-between gap-2">
                  {editing ? (
                    <input
                      type="text"
                      value={el.namaElemen}
                      onChange={(e) => updateElement(el.id, { namaElemen: e.target.value })}
                      className="px-2 py-1 text-[13.5px] font-semibold bg-white border border-slate-300 rounded-md flex-1"
                    />
                  ) : (
                    <h4 className="font-bold text-[14px] text-slate-900">{el.namaElemen}</h4>
                  )}
                  <button
                    type="button"
                    onClick={() => setEditingElId(editing ? null : el.id)}
                    className="no-print text-[12px] font-medium text-[#1E3A5F] hover:underline"
                  >
                    {editing ? 'Selesai Sunting' : 'Sunting Teks CP'}
                  </button>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 divide-y md:divide-y-0 md:divide-x divide-slate-200">
                  <div className="p-4 space-y-1.5">
                    <p className="text-[11.5px] font-semibold text-slate-700">
                      {el.isOfficialQuote
                        ? 'Rujukan / Teks CP Resmi'
                        : 'Status Kutipan CP Resmi (Belum Terverifikasi)'}
                    </p>
                    {editing ? (
                      <div className="space-y-2">
                        <textarea
                          rows={4}
                          value={el.cpResmi}
                          onChange={(e) => updateElement(el.id, { cpResmi: e.target.value })}
                          className="w-full p-2 text-[12.5px] border border-slate-300 rounded-md"
                        />
                        <label className="flex items-center gap-2 text-[12px] text-slate-700">
                          <input
                            type="checkbox"
                            checked={el.isOfficialQuote}
                            onChange={(e) =>
                              updateElement(el.id, { isOfficialQuote: e.target.checked })
                            }
                          />
                          Tandai sebagai kutipan resmi hasil verifikasi guru
                        </label>
                      </div>
                    ) : (
                      <p className="text-[13px] text-slate-800 leading-relaxed">{el.cpResmi}</p>
                    )}
                  </div>

                  <div className="p-4 space-y-1.5 bg-slate-50/50">
                    <p className="text-[11.5px] font-semibold text-amber-800">
                      Penjelasan Operasional Pedagogis
                    </p>
                    {editing ? (
                      <textarea
                        rows={4}
                        value={el.interpretasiAI}
                        onChange={(e) => updateElement(el.id, { interpretasiAI: e.target.value })}
                        className="w-full p-2 text-[12.5px] border border-slate-300 rounded-md bg-white"
                      />
                    ) : (
                      <p className="text-[13px] text-slate-700 leading-relaxed">{el.interpretasiAI}</p>
                    )}
                  </div>
                </div>

                <div className="px-4 py-3 border-t border-slate-200 bg-white text-[12.5px]">
                  <span className="font-semibold text-slate-800">Deskripsi Kompetensi Utama: </span>
                  {editing ? (
                    <input
                      type="text"
                      value={el.deskripsiKompetensi}
                      onChange={(e) =>
                        updateElement(el.id, { deskripsiKompetensi: e.target.value })
                      }
                      className="mt-1 w-full px-2 py-1 border border-slate-300 rounded-md"
                    />
                  ) : (
                    <span className="text-slate-700">{el.deskripsiKompetensi}</span>
                  )}
                </div>
              </div>
            );
          })}
        </section>

        <DocumentSignature identity={identity} />
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* 4. ALUR TUJUAN PEMBELAJARAN (ATP)                                          */
/* -------------------------------------------------------------------------- */
export function ATPView({
  masterData,
  onUpdateTPList,
  onGoToCP,
}: {
  masterData: MasterLearningData;
  onUpdateTPList: (updated: TujuanPembelajaran[]) => void;
  onGoToCP: () => void;
}) {
  const sheetRef = useRef<HTMLDivElement>(null);
  const { identity, cp, tpList } = masterData;
  const [editingId, setEditingId] = useState<string | null>(null);
  const [filterSem, setFilterSem] = useState<'Semua' | Semester>('Semua');

  const sorted = [...tpList].sort((a, b) => a.urutan - b.urutan);
  const visible = filterSem === 'Semua' ? sorted : sorted.filter((t) => t.semester === filterSem);

  const updateTP = (id: string, patch: Partial<TujuanPembelajaran>) => {
    onUpdateTPList(tpList.map((t) => (t.id === id ? { ...t, ...patch } : t)));
  };

  const addTP = () => {
    const newIndex = tpList.length + 1;
    const defaultEl = cp.elements[0];
    const newTP: TujuanPembelajaran = {
      id: `tp-${Date.now()}`,
      kode: `TP.${identity.kelas}.${newIndex}`,
      elemenId: defaultEl?.id || 'el-1',
      namaElemen: defaultEl?.namaElemen || 'Elemen Utama',
      rumusanTP: 'Tuliskan rumusan tujuan pembelajaran yang operasional dan terukur.',
      materiPokok: 'Materi Pokok Baru',
      semester: identity.semester,
      alokasiJP: identity.jpPerMinggu * 2,
      jumlahMinggu: 2,
      urutan: newIndex,
      indikatorKetercapaian: ['Peserta didik mampu menjelaskan konsep utama secara tepat.'],
      profilPelajarPancasila: ['Bernalar Kritis'],
    };
    onUpdateTPList([...tpList, newTP]);
    setEditingId(newTP.id);
  };

  const deleteTP = (id: string) => {
    const remaining = tpList
      .filter((t) => t.id !== id)
      .sort((a, b) => a.urutan - b.urutan)
      .map((t, idx) => ({ ...t, urutan: idx + 1 }));
    onUpdateTPList(remaining);
  };

  const moveTP = (id: string, direction: -1 | 1) => {
    const list = [...sorted];
    const index = list.findIndex((t) => t.id === id);
    const target = index + direction;
    if (index < 0 || target < 0 || target >= list.length) return;
    [list[index], list[target]] = [list[target], list[index]];
    onUpdateTPList(list.map((t, idx) => ({ ...t, urutan: idx + 1 })));
  };

  return (
    <div className="max-w-6xl mx-auto">
      <DocumentToolbar
        title="Alur Tujuan Pembelajaran (ATP)"
        docNumber="04"
        onPrint={() => window.print()}
        onExportWord={() =>
          exportElementToWord(sheetRef.current, 'Alur Tujuan Pembelajaran (ATP)', identity, 'ATP')
        }
        onCopy={() => copyElementText(sheetRef.current)}
      />

      {!cp.teacherConfirmed && (
        <div className="no-print mb-4 px-4 py-3 bg-amber-50 border border-amber-200 rounded-md flex flex-wrap items-center justify-between gap-2 text-[12.5px] text-amber-900">
          <span>
            ATP ini disusun dari CP yang masih berstatus <strong>Rancangan AI</strong>. Mohon periksa dan konfirmasi CP terlebih dahulu agar dasar alur pembelajaran valid.
          </span>
          <button
            type="button"
            onClick={onGoToCP}
            className="px-3 py-1.5 text-[12px] font-semibold bg-amber-700 text-white rounded-md hover:bg-amber-800 whitespace-nowrap"
          >
            Buka Menu CP
          </button>
        </div>
      )}

      <div className="no-print mb-4 flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex items-center gap-1 p-1 bg-slate-200/70 rounded-md">
          {(['Semua', 'Ganjil', 'Genap'] as const).map((sem) => (
            <button
              key={sem}
              type="button"
              onClick={() => setFilterSem(sem)}
              className={`px-3 py-1.5 text-[12px] font-medium rounded transition-colors ${
                filterSem === sem
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {sem === 'Semua' ? 'Semua Semester' : `Semester ${sem}`}
            </button>
          ))}
        </div>

        <button
          type="button"
          onClick={addTP}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 text-[12.5px] font-semibold text-white bg-[#1E3A5F] rounded-md hover:bg-[#162C49]"
        >
          <Plus className="w-4 h-4" />
          Tambah Tujuan Pembelajaran
        </button>
      </div>

      <div
        ref={sheetRef}
        className="print-document-sheet bg-white border border-slate-200 rounded-md p-6 lg:p-8 space-y-6"
      >
        <DocumentHeader
          title="ALUR TUJUAN PEMBELAJARAN (ATP)"
          subtitle={`Fase ${identity.fase} · ${identity.mataPelajaran} · Kelas ${identity.kelas}`}
          identity={identity}
          extraMeta={[
            { label: 'Dasar CP', value: cp.teacherConfirmed ? 'CP dikonfirmasi guru' : 'Rancangan AI' },
            { label: 'Jumlah TP', value: `${visible.length} Tujuan Pembelajaran` },
          ]}
        />

        <div className="overflow-x-auto">
          <table className="w-full border-collapse border border-slate-300 text-[12px]">
            <thead>
              <tr className="bg-slate-100 text-slate-900">
                <th className="border border-slate-300 px-2.5 py-2 w-12 text-center">No</th>
                <th className="border border-slate-300 px-2.5 py-2 w-20 text-left">Kode TP</th>
                <th className="border border-slate-300 px-2.5 py-2 w-32 text-left">Elemen</th>
                <th className="border border-slate-300 px-2.5 py-2 text-left">Tujuan Pembelajaran & Indikator</th>
                <th className="border border-slate-300 px-2.5 py-2 w-36 text-left">Materi Pokok</th>
                <th className="border border-slate-300 px-2.5 py-2 w-20 text-center">Smt</th>
                <th className="border border-slate-300 px-2.5 py-2 w-16 text-right">JP</th>
                <th className="no-print border border-slate-300 px-2.5 py-2 w-28 text-center">Aksi</th>
              </tr>
            </thead>
            <tbody>
              {visible.map((tp, idx) => {
                const editing = editingId === tp.id;
                return (
                  <tr key={tp.id} className="align-top">
                    <td className="border border-slate-300 px-2.5 py-2 text-center font-mono tabular-nums">
                      {idx + 1}
                    </td>
                    <td className="border border-slate-300 px-2.5 py-2 font-mono tabular-nums font-semibold">
                      {editing ? (
                        <input
                          value={tp.kode}
                          onChange={(e) => updateTP(tp.id, { kode: e.target.value })}
                          className="w-full px-1.5 py-1 border border-slate-300 rounded text-[11.5px]"
                        />
                      ) : (
                        tp.kode
                      )}
                    </td>
                    <td className="border border-slate-300 px-2.5 py-2 text-slate-700">
                      {editing ? (
                        <input
                          value={tp.namaElemen}
                          onChange={(e) => updateTP(tp.id, { namaElemen: e.target.value })}
                          className="w-full px-1.5 py-1 border border-slate-300 rounded text-[11.5px]"
                        />
                      ) : (
                        tp.namaElemen
                      )}
                    </td>
                    <td className="border border-slate-300 px-2.5 py-2 space-y-1.5">
                      {editing ? (
                        <>
                          <textarea
                            rows={2}
                            value={tp.rumusanTP}
                            onChange={(e) => updateTP(tp.id, { rumusanTP: e.target.value })}
                            className="w-full px-1.5 py-1 border border-slate-300 rounded text-[11.5px]"
                          />
                          <textarea
                            rows={2}
                            value={tp.indikatorKetercapaian.join('\n')}
                            onChange={(e) =>
                              updateTP(tp.id, {
                                indikatorKetercapaian: e.target.value.split('\n').filter(Boolean),
                              })
                            }
                            placeholder="Satu indikator per baris"
                            className="w-full px-1.5 py-1 border border-slate-300 rounded text-[11px]"
                          />
                        </>
                      ) : (
                        <>
                          <p className="text-slate-900 font-medium leading-snug">{tp.rumusanTP}</p>
                          {tp.indikatorKetercapaian.length > 0 && (
                            <NumberedList
                              items={tp.indikatorKetercapaian}
                              style="alpha"
                              className="text-[11.5px] text-slate-600"
                            />
                          )}
                          {tp.profilPelajarPancasila.length > 0 && (
                            <p className="text-[11px] text-slate-500">
                              Profil Pelajar Pancasila: {tp.profilPelajarPancasila.join(', ')}
                            </p>
                          )}
                        </>
                      )}
                    </td>
                    <td className="border border-slate-300 px-2.5 py-2 font-medium text-slate-800">
                      {editing ? (
                        <input
                          value={tp.materiPokok}
                          onChange={(e) => updateTP(tp.id, { materiPokok: e.target.value })}
                          className="w-full px-1.5 py-1 border border-slate-300 rounded text-[11.5px]"
                        />
                      ) : (
                        tp.materiPokok
                      )}
                    </td>
                    <td className="border border-slate-300 px-2.5 py-2 text-center">
                      {editing ? (
                        <select
                          value={tp.semester}
                          onChange={(e) =>
                            updateTP(tp.id, { semester: e.target.value as Semester })
                          }
                          className="px-1 py-1 border border-slate-300 rounded text-[11px]"
                        >
                          <option value="Ganjil">Ganjil</option>
                          <option value="Genap">Genap</option>
                        </select>
                      ) : (
                        tp.semester
                      )}
                    </td>
                    <td className="border border-slate-300 px-2.5 py-2 text-right font-mono tabular-nums font-medium">
                      {editing ? (
                        <input
                          type="number"
                          min={1}
                          value={tp.alokasiJP}
                          onChange={(e) =>
                            updateTP(tp.id, { alokasiJP: Math.max(1, Number(e.target.value) || 1) })
                          }
                          className="w-12 px-1 py-1 border border-slate-300 rounded text-right text-[11.5px]"
                        />
                      ) : (
                        `${tp.alokasiJP}`
                      )}
                    </td>
                    <td className="no-print border border-slate-300 px-2 py-2">
                      <div className="flex flex-col items-center gap-1">
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => moveTP(tp.id, -1)}
                            className="p-1 text-slate-600 hover:text-slate-900 border border-slate-200 rounded"
                            title="Geser ke atas"
                          >
                            <ArrowUp className="w-3 h-3" />
                          </button>
                          <button
                            type="button"
                            onClick={() => moveTP(tp.id, 1)}
                            className="p-1 text-slate-600 hover:text-slate-900 border border-slate-200 rounded"
                            title="Geser ke bawah"
                          >
                            <ArrowDown className="w-3 h-3" />
                          </button>
                          <button
                            type="button"
                            onClick={() => deleteTP(tp.id)}
                            className="p-1 text-red-600 hover:text-red-800 border border-red-200 rounded"
                            title="Hapus TP"
                          >
                            <Trash2 className="w-3 h-3" />
                          </button>
                        </div>
                        <button
                          type="button"
                          onClick={() => setEditingId(editing ? null : tp.id)}
                          className="text-[11px] font-medium text-[#1E3A5F] hover:underline"
                        >
                          {editing ? 'Simpan' : 'Sunting'}
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        <DocumentSignature identity={identity} />
      </div>
    </div>
  );
}
