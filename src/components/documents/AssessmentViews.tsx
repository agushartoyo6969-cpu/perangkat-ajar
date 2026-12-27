import { useRef, useState } from 'react';
import { Eye, EyeOff, Plus, Sparkles, Trash2 } from 'lucide-react';
import type {
  AsesmenContent,
  DocumentType,
  JurnalEntry,
  MasterLearningData,
  RemedialContent,
  RubrikContent,
} from '../../types/learning';
import { copyElementText, exportElementToWord } from '../../utils/exportUtils';
import { formatMathText } from '../../utils/mathFormat';
import { DocumentHeader, DocumentSignature, NumberedList } from '../DocumentHeader';
import { DocumentToolbar } from '../DocumentToolbar';

interface DocProps {
  masterData: MasterLearningData;
  onGenerateDoc: (
    docType: DocumentType,
    options?: { selectedTpIds?: string[]; customInstruction?: string }
  ) => Promise<void>;
  isGeneratingDoc: DocumentType | null;
}

function EmptyDocCard({
  title,
  description,
  onGenerate,
  isGenerating,
}: {
  title: string;
  description: string;
  onGenerate: () => void;
  isGenerating: boolean;
}) {
  return (
    <div className="bg-white border border-dashed border-slate-300 rounded-md p-10 text-center space-y-3">
      <h3 className="text-[17px] font-semibold text-slate-900">{title}</h3>
      <p className="text-[13.5px] text-slate-600 max-w-lg mx-auto leading-relaxed">{description}</p>
      <div className="pt-2">
        <button
          type="button"
          onClick={onGenerate}
          disabled={isGenerating}
          className="inline-flex items-center gap-2 px-5 py-2.5 text-[13px] font-semibold text-white bg-[#1E3A5F] rounded-md hover:bg-[#162C49] disabled:opacity-60"
        >
          <Sparkles className="w-4 h-4" />
          {isGenerating ? 'Menyusun dengan AI...' : 'Susun Dokumen dengan AI'}
        </button>
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* 9. KISI-KISI & SOAL ASESMEN                                                */
/* -------------------------------------------------------------------------- */
export function AsesmenView({ masterData, onGenerateDoc, isGeneratingDoc }: DocProps) {
  const sheetRef = useRef<HTMLDivElement>(null);
  const [showKey, setShowKey] = useState(true);
  const { identity, tpList, generatedDocs, masterVersion } = masterData;
  const entry = generatedDocs.asesmen;
  const doc: AsesmenContent | undefined = entry?.data;
  const isOutOfSync = Boolean(entry && entry.meta.syncedVersion < masterVersion);
  const activeTPs = tpList.filter((t) => t.semester === identity.semester);

  return (
    <div className="max-w-5xl mx-auto">
      <DocumentToolbar
        title="Kisi-Kisi, Instrumen Asesmen & Kunci Jawaban"
        docNumber="09"
        onPrint={() => window.print()}
        onExportWord={() =>
          exportElementToWord(sheetRef.current, 'Instrumen Asesmen', identity, 'ASESMEN')
        }
        onCopy={() => copyElementText(sheetRef.current)}
        onGenerate={(opts) => onGenerateDoc('asesmen', opts)}
        isGenerating={isGeneratingDoc === 'asesmen'}
        hasGeneratedContent={Boolean(doc)}
        isOutOfSync={isOutOfSync}
        generatedAt={entry?.meta.generatedAt}
        tpOptions={activeTPs}
        allowTpFilter
      />

      {doc && (
        <div className="no-print mb-4 flex justify-end">
          <button
            type="button"
            onClick={() => setShowKey((v) => !v)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-[12px] font-medium text-slate-700 bg-white border border-slate-300 rounded-md hover:bg-slate-50"
          >
            {showKey ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
            {showKey ? 'Sembunyikan Kunci Jawaban (Mode Naskah Siswa)' : 'Tampilkan Kunci Jawaban & Kisi-Kisi'}
          </button>
        </div>
      )}

      {!doc ? (
        <EmptyDocCard
          title="Instrumen Asesmen belum disusun"
          description="AI akan membuat paket asesmen diagnostik, tabel kisi-kisi lengkap, soal pilihan ganda dan uraian yang selaras langsung dengan Kode TP, dilengkapi kunci jawaban serta pedoman penskoran."
          onGenerate={() => onGenerateDoc('asesmen')}
          isGenerating={isGeneratingDoc === 'asesmen'}
        />
      ) : (
        <div
          ref={sheetRef}
          className="print-document-sheet bg-white border border-slate-200 rounded-md p-6 lg:p-10 space-y-6 text-[13px] text-slate-800"
        >
          <DocumentHeader
            title="INSTRUMEN ASESMEN PEMBELAJARAN"
            subtitle={doc.judulAsesmen}
            identity={identity}
          />

          {showKey && (
            <>
              <section className="space-y-2 print-break-inside-avoid">
                <h3 className="text-[14.5px] font-bold text-slate-900">A. Asesmen Diagnostik Awal</h3>
                <table className="w-full border-collapse border border-slate-300 text-[12px]">
                  <thead>
                    <tr className="bg-slate-100">
                      <th className="border border-slate-300 px-3 py-2 text-left">Pertanyaan Pemetaan</th>
                      <th className="border border-slate-300 px-3 py-2 text-left">Tujuan</th>
                      <th className="border border-slate-300 px-3 py-2 text-left">Tindak Lanjut</th>
                    </tr>
                  </thead>
                  <tbody>
                    {doc.diagnostik.map((d, i) => (
                      <tr key={i} className="align-top">
                        <td className="border border-slate-300 px-3 py-2">{d.pertanyaan}</td>
                        <td className="border border-slate-300 px-3 py-2 text-slate-700">{d.tujuan}</td>
                        <td className="border border-slate-300 px-3 py-2 text-slate-700">{d.tindakLanjut}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </section>

              <section className="space-y-2">
                <h3 className="text-[14.5px] font-bold text-slate-900">B. Kisi-Kisi Penulisan Soal</h3>
                <div className="overflow-x-auto">
                  <table className="w-full border-collapse border border-slate-300 text-[11.5px]">
                    <thead>
                      <tr className="bg-slate-100">
                        <th className="border border-slate-300 px-2 py-2 text-center">No</th>
                        <th className="border border-slate-300 px-2 py-2 text-left">Kode TP</th>
                        <th className="border border-slate-300 px-2 py-2 text-left">Materi</th>
                        <th className="border border-slate-300 px-2 py-2 text-left">Indikator Soal</th>
                        <th className="border border-slate-300 px-2 py-2 text-center">Level</th>
                        <th className="border border-slate-300 px-2 py-2 text-center">Bentuk</th>
                        <th className="border border-slate-300 px-2 py-2 text-center">No. Soal</th>
                        <th className="border border-slate-300 px-2 py-2 text-right">Bobot</th>
                      </tr>
                    </thead>
                    <tbody>
                      {doc.kisiKisi.map((k) => (
                        <tr key={k.no} className="align-top">
                          <td className="border border-slate-300 px-2 py-1.5 text-center font-mono tabular-nums">{k.no}</td>
                          <td className="border border-slate-300 px-2 py-1.5 font-mono tabular-nums">{k.kodeTP}</td>
                          <td className="border border-slate-300 px-2 py-1.5 font-medium">{k.materi}</td>
                          <td className="border border-slate-300 px-2 py-1.5">{k.indikatorSoal}</td>
                          <td className="border border-slate-300 px-2 py-1.5 text-center">{k.levelKognitif}</td>
                          <td className="border border-slate-300 px-2 py-1.5 text-center">{k.bentukSoal}</td>
                          <td className="border border-slate-300 px-2 py-1.5 text-center font-mono tabular-nums">{k.nomorSoal}</td>
                          <td className="border border-slate-300 px-2 py-1.5 text-right font-mono tabular-nums">{k.bobot}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </section>
            </>
          )}

          <section className="space-y-4">
            <h3 className="text-[14.5px] font-bold text-slate-900">
              {showKey ? 'C.' : 'I.'} Soal Pilihan Ganda
            </h3>
            <div className="space-y-4">
              {doc.soalPilihanGanda.map((s) => (
                <div key={s.nomor} className="space-y-1.5 print-break-inside-avoid">
                  <p className="font-medium text-slate-900">
                    {s.nomor}. {formatMathText(s.pertanyaan)}{' '}
                    {showKey && (
                      <span className="font-mono text-[11px] text-slate-500">[{s.kodeTP}]</span>
                    )}
                  </p>
                  <ul className="ml-5 space-y-0.5 text-slate-700">
                    {s.opsi.map((op, i) => (
                      <li key={i}>{formatMathText(op)}</li>
                    ))}
                  </ul>
                  {showKey && (
                    <p className="ml-5 text-[12px] text-emerald-800 bg-emerald-50 border border-emerald-200 rounded px-2.5 py-1">
                      <strong>Kunci: {s.kunci}</strong> — {formatMathText(s.pembahasan)}
                    </p>
                  )}
                </div>
              ))}
            </div>
          </section>

          <section className="space-y-4">
            <h3 className="text-[14.5px] font-bold text-slate-900">
              {showKey ? 'D.' : 'II.'} Soal Uraian
            </h3>
            {doc.soalUraian.map((u) => (
              <div key={u.nomor} className="space-y-1.5 print-break-inside-avoid">
                <p className="font-medium text-slate-900">
                  {u.nomor}. {formatMathText(u.pertanyaan)}{' '}
                  <span className="font-mono text-[11.5px] text-slate-500">
                    (Skor maks: {u.skorMaksimal})
                  </span>
                </p>
                {showKey ? (
                  <p className="ml-5 text-[12px] text-slate-700 bg-slate-50 border border-slate-200 rounded px-3 py-1.5">
                    <strong>Pedoman Penskoran:</strong> {formatMathText(u.pedomanPenskoran)}
                  </p>
                ) : (
                  <div className="ml-5 space-y-4 pt-1">
                    <div className="h-5 border-b border-dotted border-slate-400" />
                    <div className="h-5 border-b border-dotted border-slate-400" />
                    <div className="h-5 border-b border-dotted border-slate-400" />
                  </div>
                )}
              </div>
            ))}
          </section>

          {showKey && (
            <section className="p-3.5 bg-slate-50 border border-slate-200 rounded-md text-[12.5px] print-break-inside-avoid">
              <strong>Rumus Nilai Akhir: </strong>
              <span className="font-mono">{formatMathText(doc.rumusNilai)}</span>
            </section>
          )}

          <DocumentSignature identity={identity} />
        </div>
      )}
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* 10. RUBRIK & KRITERIA PENILAIAN (KKTP)                                     */
/* -------------------------------------------------------------------------- */
export function RubrikView({ masterData, onGenerateDoc, isGeneratingDoc }: DocProps) {
  const sheetRef = useRef<HTMLDivElement>(null);
  const { identity, tpList, generatedDocs, masterVersion } = masterData;
  const entry = generatedDocs.rubrik;
  const doc: RubrikContent | undefined = entry?.data;
  const isOutOfSync = Boolean(entry && entry.meta.syncedVersion < masterVersion);
  const activeTPs = tpList.filter((t) => t.semester === identity.semester);

  const [scores, setScores] = useState<Record<number, number>>({});

  const computedTotal = doc
    ? doc.kriteriaRubrik.reduce((sum, crit, idx) => {
        const level = scores[idx] ?? 3; // default Cakap (3/4)
        return sum + (level / 4) * crit.bobotPersen;
      }, 0)
    : 0;

  return (
    <div className="max-w-6xl mx-auto">
      <DocumentToolbar
        title="Rubrik Penilaian & Kriteria Ketercapaian (KKTP)"
        docNumber="10"
        onPrint={() => window.print()}
        onExportWord={() =>
          exportElementToWord(sheetRef.current, 'Rubrik & KKTP', identity, 'RUBRIK_KKTP')
        }
        onCopy={() => copyElementText(sheetRef.current)}
        onGenerate={(opts) => onGenerateDoc('rubrik', opts)}
        isGenerating={isGeneratingDoc === 'rubrik'}
        hasGeneratedContent={Boolean(doc)}
        isOutOfSync={isOutOfSync}
        generatedAt={entry?.meta.generatedAt}
        tpOptions={activeTPs}
        allowTpFilter
      />

      {!doc ? (
        <EmptyDocCard
          title="Rubrik & KKTP belum disusun"
          description="AI akan menyusun rubrik analitik 4 tingkat (Baru Berkembang, Layak, Cakap, Mahir) dan interval KKTP lengkap dengan kalkulator simulasi nilai otomatis."
          onGenerate={() => onGenerateDoc('rubrik')}
          isGenerating={isGeneratingDoc === 'rubrik'}
        />
      ) : (
        <div className="space-y-6">
          {/* Interactive KKTP Calculator */}
          <div className="no-print bg-white border border-slate-200 rounded-md p-5 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-slate-100">
              <div>
                <h3 className="text-[14.5px] font-bold text-slate-900">
                  Kalkulator Simulasi Nilai Rubrik
                </h3>
                <p className="text-[12px] text-slate-600">
                  Pilih tingkat capaian peserta didik pada tiap aspek untuk menghitung nilai akhir terbobot.
                </p>
              </div>
              <div className="text-right font-mono tabular-nums">
                <span className="text-[11.5px] text-slate-500 block">Nilai Akhir Simulasi</span>
                <span className="text-[22px] font-bold text-[#1E3A5F]">
                  {computedTotal.toFixed(1)}
                </span>
              </div>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
              {doc.kriteriaRubrik.map((k, idx) => (
                <label key={idx} className="block text-[12px] border border-slate-200 rounded-md p-2.5">
                  <span className="font-semibold text-slate-800 block truncate">
                    {k.aspek} ({k.bobotPersen}%)
                  </span>
                  <select
                    value={scores[idx] ?? 3}
                    onChange={(e) =>
                      setScores((prev) => ({ ...prev, [idx]: Number(e.target.value) }))
                    }
                    className="mt-1.5 w-full px-2 py-1 text-[12px] border border-slate-300 rounded bg-white"
                  >
                    <option value={1}>1 — Baru Berkembang</option>
                    <option value={2}>2 — Layak</option>
                    <option value={3}>3 — Cakap</option>
                    <option value={4}>4 — Mahir</option>
                  </select>
                </label>
              ))}
            </div>
          </div>

          <div
            ref={sheetRef}
            className="print-document-sheet bg-white border border-slate-200 rounded-md p-6 lg:p-10 space-y-6 text-[12.5px] text-slate-800"
          >
            <DocumentHeader
              title="RUBRIK PENILAIAN DAN KKTP"
              subtitle={doc.judulRubrik}
              identity={identity}
            />

            <section className="space-y-2 print-break-inside-avoid">
              <h3 className="text-[14px] font-bold text-slate-900">
                A. Interval Kriteria Ketercapaian Tujuan Pembelajaran (KKTP)
              </h3>
              <p className="text-slate-700">{doc.pendekatanKKTP}</p>
              <table className="w-full border-collapse border border-slate-300">
                <thead>
                  <tr className="bg-slate-100">
                    <th className="border border-slate-300 px-3 py-2 w-28 text-center">Rentang Nilai</th>
                    <th className="border border-slate-300 px-3 py-2 w-40 text-left">Kategori</th>
                    <th className="border border-slate-300 px-3 py-2 text-left">Tindak Lanjut</th>
                  </tr>
                </thead>
                <tbody>
                  {doc.intervalKKTP.map((iv, i) => (
                    <tr key={i}>
                      <td className="border border-slate-300 px-3 py-2 text-center font-mono tabular-nums font-medium">
                        {iv.rentang}
                      </td>
                      <td className="border border-slate-300 px-3 py-2 font-semibold">{iv.kategori}</td>
                      <td className="border border-slate-300 px-3 py-2 text-slate-700">{iv.tindakLanjut}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </section>

            <section className="space-y-2">
              <h3 className="text-[14px] font-bold text-slate-900">B. Rubrik Penilaian Analitik</h3>
              <div className="overflow-x-auto">
                <table className="w-full border-collapse border border-slate-300 text-[11.5px]">
                  <thead>
                    <tr className="bg-slate-100">
                      <th className="border border-slate-300 px-2.5 py-2 text-left min-w-[130px]">Aspek & Bobot</th>
                      <th className="border border-slate-300 px-2.5 py-2 text-left">Baru Berkembang (1)</th>
                      <th className="border border-slate-300 px-2.5 py-2 text-left">Layak (2)</th>
                      <th className="border border-slate-300 px-2.5 py-2 text-left">Cakap (3)</th>
                      <th className="border border-slate-300 px-2.5 py-2 text-left">Mahir (4)</th>
                    </tr>
                  </thead>
                  <tbody>
                    {doc.kriteriaRubrik.map((k, i) => (
                      <tr key={i} className="align-top">
                        <td className="border border-slate-300 px-2.5 py-2">
                          <p className="font-semibold text-slate-900">{k.aspek}</p>
                          <p className="font-mono tabular-nums text-[11px] text-slate-500 mt-0.5">
                            {k.kodeTP} · {k.bobotPersen}%
                          </p>
                        </td>
                        <td className="border border-slate-300 px-2.5 py-2 text-slate-700">{k.baruBerkembang}</td>
                        <td className="border border-slate-300 px-2.5 py-2 text-slate-700">{k.layak}</td>
                        <td className="border border-slate-300 px-2.5 py-2 text-slate-700">{k.cakap}</td>
                        <td className="border border-slate-300 px-2.5 py-2 text-slate-700">{k.mahir}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <p className="text-[12px] text-slate-600 pt-1">
                <strong>Panduan Konversi:</strong> {formatMathText(doc.panduanKonversiNilai)}
              </p>
            </section>

            <DocumentSignature identity={identity} />
          </div>
        </div>
      )}
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* 11. PROGRAM REMEDIAL & PENGAYAAN                                           */
/* -------------------------------------------------------------------------- */
export function RemedialView({ masterData, onGenerateDoc, isGeneratingDoc }: DocProps) {
  const sheetRef = useRef<HTMLDivElement>(null);
  const { identity, tpList, generatedDocs, masterVersion } = masterData;
  const entry = generatedDocs.remedial;
  const doc: RemedialContent | undefined = entry?.data;
  const isOutOfSync = Boolean(entry && entry.meta.syncedVersion < masterVersion);
  const activeTPs = tpList.filter((t) => t.semester === identity.semester);

  return (
    <div className="max-w-5xl mx-auto">
      <DocumentToolbar
        title="Program Remedial & Pengayaan"
        docNumber="11"
        onPrint={() => window.print()}
        onExportWord={() =>
          exportElementToWord(sheetRef.current, 'Program Remedial & Pengayaan', identity, 'REMEDIAL_PENGAYAAN')
        }
        onCopy={() => copyElementText(sheetRef.current)}
        onGenerate={(opts) => onGenerateDoc('remedial', opts)}
        isGenerating={isGeneratingDoc === 'remedial'}
        hasGeneratedContent={Boolean(doc)}
        isOutOfSync={isOutOfSync}
        generatedAt={entry?.meta.generatedAt}
        tpOptions={activeTPs}
        allowTpFilter
      />

      {!doc ? (
        <EmptyDocCard
          title="Program Remedial & Pengayaan belum disusun"
          description="AI akan menyusun strategi bimbingan ulang (remedial) berdasarkan pola kesulitan materi, kegiatan tantangan (pengayaan), jadwal pelaksanaan, serta format daftar peserta didik siap cetak."
          onGenerate={() => onGenerateDoc('remedial')}
          isGenerating={isGeneratingDoc === 'remedial'}
        />
      ) : (
        <div
          ref={sheetRef}
          className="print-document-sheet bg-white border border-slate-200 rounded-md p-6 lg:p-10 space-y-6 text-[12.5px] text-slate-800"
        >
          <DocumentHeader
            title="PROGRAM REMEDIAL DAN PENGAYAAN"
            subtitle={doc.judulProgram}
            identity={identity}
          />

          <section className="space-y-1 print-break-inside-avoid">
            <h3 className="text-[14px] font-bold text-slate-900">A. Kriteria Ketuntasan</h3>
            <p className="text-slate-700">{doc.kriteriaKetuntasan}</p>
          </section>

          <section className="space-y-2">
            <h3 className="text-[14px] font-bold text-slate-900">B. Strategi Pelaksanaan Remedial</h3>
            <table className="w-full border-collapse border border-slate-300 text-[12px]">
              <thead>
                <tr className="bg-slate-100">
                  <th className="border border-slate-300 px-3 py-2 w-20 text-left">Kode TP</th>
                  <th className="border border-slate-300 px-3 py-2 text-left">Pola Kesulitan</th>
                  <th className="border border-slate-300 px-3 py-2 text-left">Metode Remedial</th>
                  <th className="border border-slate-300 px-3 py-2 text-left">Bentuk Tugas</th>
                  <th className="border border-slate-300 px-3 py-2 w-24 text-left">Waktu</th>
                </tr>
              </thead>
              <tbody>
                {doc.strategiRemedial.map((r, i) => (
                  <tr key={i} className="align-top">
                    <td className="border border-slate-300 px-3 py-2 font-mono tabular-nums">{r.kodeTP}</td>
                    <td className="border border-slate-300 px-3 py-2">{r.polaKesulitan}</td>
                    <td className="border border-slate-300 px-3 py-2">{r.metodeRemedial}</td>
                    <td className="border border-slate-300 px-3 py-2">{r.bentukTugas}</td>
                    <td className="border border-slate-300 px-3 py-2">{r.alokasiWaktu}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </section>

          <section className="space-y-2">
            <h3 className="text-[14px] font-bold text-slate-900">C. Strategi Pelaksanaan Pengayaan</h3>
            <table className="w-full border-collapse border border-slate-300 text-[12px]">
              <thead>
                <tr className="bg-slate-100">
                  <th className="border border-slate-300 px-3 py-2 w-20 text-left">Kode TP</th>
                  <th className="border border-slate-300 px-3 py-2 text-left">Sasaran</th>
                  <th className="border border-slate-300 px-3 py-2 text-left">Kegiatan Tantangan</th>
                  <th className="border border-slate-300 px-3 py-2 text-left">Produk Akhir</th>
                </tr>
              </thead>
              <tbody>
                {doc.strategiPengayaan.map((p, i) => (
                  <tr key={i} className="align-top">
                    <td className="border border-slate-300 px-3 py-2 font-mono tabular-nums">{p.kodeTP}</td>
                    <td className="border border-slate-300 px-3 py-2">{p.sasaran}</td>
                    <td className="border border-slate-300 px-3 py-2">{p.kegiatanTantangan}</td>
                    <td className="border border-slate-300 px-3 py-2">{p.produkAkhir}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </section>

          <section className="grid grid-cols-1 md:grid-cols-2 gap-4 print-break-inside-avoid">
            <div className="border border-slate-200 rounded-md p-3.5">
              <p className="font-bold text-slate-900 mb-1">Jadwal Pelaksanaan</p>
              <p className="text-slate-700">{doc.jadwalPelaksanaan}</p>
            </div>
            <div className="border border-slate-200 rounded-md p-3.5">
              <p className="font-bold text-slate-900 mb-1">Instrumen Tindak Lanjut</p>
              <NumberedList items={doc.instrumenTindakLanjut} style="number" />
            </div>
          </section>

          <section className="space-y-2 print-break-inside-avoid">
            <h3 className="text-[14px] font-bold text-slate-900">
              D. Daftar Peserta Didik Remedial / Pengayaan (Blanko Cetak)
            </h3>
            <table className="w-full border-collapse border border-slate-400 text-[12px]">
              <thead>
                <tr className="bg-slate-100">
                  <th className="border border-slate-400 px-2 py-2 w-10 text-center">No</th>
                  <th className="border border-slate-400 px-3 py-2 text-left">Nama Peserta Didik</th>
                  <th className="border border-slate-400 px-2 py-2 w-20 text-center">Nilai Awal</th>
                  <th className="border border-slate-400 px-3 py-2 w-28 text-center">Program (R/P)</th>
                  <th className="border border-slate-400 px-2 py-2 w-24 text-center">Nilai Akhir</th>
                  <th className="border border-slate-400 px-3 py-2 text-left">Keterangan</th>
                </tr>
              </thead>
              <tbody>
                {Array.from({ length: 6 }).map((_, i) => (
                  <tr key={i}>
                    <td className="border border-slate-400 px-2 py-2.5 text-center font-mono">{i + 1}</td>
                    <td className="border border-slate-400 px-3 py-2.5" />
                    <td className="border border-slate-400 px-2 py-2.5" />
                    <td className="border border-slate-400 px-3 py-2.5" />
                    <td className="border border-slate-400 px-2 py-2.5" />
                    <td className="border border-slate-400 px-3 py-2.5" />
                  </tr>
                ))}
              </tbody>
            </table>
          </section>

          <DocumentSignature identity={identity} />
        </div>
      )}
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* 12. JURNAL MENGAJAR & REFLEKSI GURU                                        */
/* -------------------------------------------------------------------------- */
export function JurnalView({
  masterData,
  onUpdateJurnal,
}: {
  masterData: MasterLearningData;
  onUpdateJurnal: (entries: JurnalEntry[]) => void;
}) {
  const sheetRef = useRef<HTMLDivElement>(null);
  const { identity, tpList, jurnalEntries } = masterData;
  const activeTPs = tpList.filter((t) => t.semester === identity.semester);
  const defaultTP = activeTPs[0] || tpList[0];

  const [newEntry, setNewEntry] = useState<Omit<JurnalEntry, 'id'>>({
    pertemuanKe: jurnalEntries.length + 1,
    tanggal: new Date().toISOString().slice(0, 10),
    jamKe: '1–2',
    kodeTP: defaultTP?.kode || 'TP.1',
    materiPokok: defaultTP?.materiPokok || '',
    metode: 'Diskusi dan tanya jawab',
    jumlahHadir: 30,
    jumlahTidakHadir: 0,
    ketercapaian: 'Tercapai',
    hambatan: '',
    tindakLanjut: '',
    refleksiGuru: '',
  });

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    const created: JurnalEntry = {
      ...newEntry,
      id: `jr-${Date.now()}`,
    };
    onUpdateJurnal([...jurnalEntries, created]);
    setNewEntry((prev) => ({
      ...prev,
      pertemuanKe: prev.pertemuanKe + 1,
      hambatan: '',
      tindakLanjut: '',
      refleksiGuru: '',
    }));
  };

  const handleDelete = (id: string) => {
    onUpdateJurnal(jurnalEntries.filter((j) => j.id !== id));
  };

  return (
    <div className="max-w-6xl mx-auto">
      <DocumentToolbar
        title="Jurnal Mengajar & Refleksi Guru"
        docNumber="12"
        onPrint={() => window.print()}
        onExportWord={() =>
          exportElementToWord(sheetRef.current, 'Jurnal Mengajar Guru', identity, 'JURNAL_MENGAJAR')
        }
        onCopy={() => copyElementText(sheetRef.current)}
      />

      {/* Form Input Entri Baru */}
      <form
        onSubmit={handleAdd}
        className="no-print mb-6 bg-white border border-slate-200 rounded-md p-5 space-y-4"
      >
        <h3 className="text-[14.5px] font-bold text-slate-900">Catat Pelaksanaan Pertemuan Baru</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3 text-[12.5px]">
          <div>
            <label className="block text-slate-700 font-medium mb-1">Pertemuan Ke-</label>
            <input
              type="number"
              min={1}
              required
              value={newEntry.pertemuanKe}
              onChange={(e) => setNewEntry({ ...newEntry, pertemuanKe: Number(e.target.value) })}
              className="w-full px-2.5 py-1.5 border border-slate-300 rounded font-mono tabular-nums"
            />
          </div>
          <div>
            <label className="block text-slate-700 font-medium mb-1">Tanggal</label>
            <input
              type="date"
              required
              value={newEntry.tanggal}
              onChange={(e) => setNewEntry({ ...newEntry, tanggal: e.target.value })}
              className="w-full px-2.5 py-1.5 border border-slate-300 rounded font-mono tabular-nums"
            />
          </div>
          <div>
            <label className="block text-slate-700 font-medium mb-1">Jam Ke-</label>
            <input
              type="text"
              required
              value={newEntry.jamKe}
              onChange={(e) => setNewEntry({ ...newEntry, jamKe: e.target.value })}
              placeholder="Contoh: 1–2"
              className="w-full px-2.5 py-1.5 border border-slate-300 rounded"
            />
          </div>
          <div>
            <label className="block text-slate-700 font-medium mb-1">Kode TP (Terhubung ATP)</label>
            <select
              value={newEntry.kodeTP}
              onChange={(e) => {
                const picked = tpList.find((t) => t.kode === e.target.value);
                setNewEntry({
                  ...newEntry,
                  kodeTP: e.target.value,
                  materiPokok: picked?.materiPokok || newEntry.materiPokok,
                });
              }}
              className="w-full px-2.5 py-1.5 border border-slate-300 rounded bg-white"
            >
              {tpList.map((t) => (
                <option key={t.id} value={t.kode}>
                  {t.kode} — {t.materiPokok}
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-2">
            <label className="block text-slate-700 font-medium mb-1">Materi yang Disampaikan</label>
            <input
              type="text"
              required
              value={newEntry.materiPokok}
              onChange={(e) => setNewEntry({ ...newEntry, materiPokok: e.target.value })}
              className="w-full px-2.5 py-1.5 border border-slate-300 rounded"
            />
          </div>
          <div>
            <label className="block text-slate-700 font-medium mb-1">Metode Pembelajaran</label>
            <input
              type="text"
              value={newEntry.metode}
              onChange={(e) => setNewEntry({ ...newEntry, metode: e.target.value })}
              className="w-full px-2.5 py-1.5 border border-slate-300 rounded"
            />
          </div>
          <div>
            <label className="block text-slate-700 font-medium mb-1">Ketercapaian TP</label>
            <select
              value={newEntry.ketercapaian}
              onChange={(e) =>
                setNewEntry({
                  ...newEntry,
                  ketercapaian: e.target.value as JurnalEntry['ketercapaian'],
                })
              }
              className="w-full px-2.5 py-1.5 border border-slate-300 rounded bg-white"
            >
              <option value="Tercapai">Tercapai</option>
              <option value="Tercapai Sebagian">Tercapai Sebagian</option>
              <option value="Perlu Pengulangan">Perlu Pengulangan</option>
            </select>
          </div>

          <div>
            <label className="block text-slate-700 font-medium mb-1">Hadir / Tidak Hadir</label>
            <div className="grid grid-cols-2 gap-2">
              <input
                type="number"
                min={0}
                value={newEntry.jumlahHadir}
                onChange={(e) => setNewEntry({ ...newEntry, jumlahHadir: Number(e.target.value) })}
                className="w-full px-2 py-1.5 border border-slate-300 rounded font-mono tabular-nums"
                placeholder="Hadir"
              />
              <input
                type="number"
                min={0}
                value={newEntry.jumlahTidakHadir}
                onChange={(e) =>
                  setNewEntry({ ...newEntry, jumlahTidakHadir: Number(e.target.value) })
                }
                className="w-full px-2 py-1.5 border border-slate-300 rounded font-mono tabular-nums"
                placeholder="Absen"
              />
            </div>
          </div>
          <div>
            <label className="block text-slate-700 font-medium mb-1">Kendala / Hambatan</label>
            <input
              type="text"
              value={newEntry.hambatan}
              onChange={(e) => setNewEntry({ ...newEntry, hambatan: e.target.value })}
              placeholder="Catatan kendala di kelas"
              className="w-full px-2.5 py-1.5 border border-slate-300 rounded"
            />
          </div>
          <div>
            <label className="block text-slate-700 font-medium mb-1">Tindak Lanjut</label>
            <input
              type="text"
              value={newEntry.tindakLanjut}
              onChange={(e) => setNewEntry({ ...newEntry, tindakLanjut: e.target.value })}
              placeholder="Langkah perbaikan pertemuan berikutnya"
              className="w-full px-2.5 py-1.5 border border-slate-300 rounded"
            />
          </div>
          <div>
            <label className="block text-slate-700 font-medium mb-1">Refleksi Guru</label>
            <input
              type="text"
              value={newEntry.refleksiGuru}
              onChange={(e) => setNewEntry({ ...newEntry, refleksiGuru: e.target.value })}
              placeholder="Evaluasi keberhasilan pembelajaran"
              className="w-full px-2.5 py-1.5 border border-slate-300 rounded"
            />
          </div>
        </div>
        <div className="flex justify-end">
          <button
            type="submit"
            className="inline-flex items-center gap-1.5 px-4 py-2 text-[12.5px] font-semibold text-white bg-[#1E3A5F] rounded-md hover:bg-[#162C49]"
          >
            <Plus className="w-4 h-4" />
            Simpan ke Jurnal
          </button>
        </div>
      </form>

      <div
        ref={sheetRef}
        className="print-document-sheet bg-white border border-slate-200 rounded-md p-6 lg:p-8 space-y-6"
      >
        <DocumentHeader
          title="JURNAL MENGAJAR DAN REFLEKSI GURU"
          subtitle={`Semester ${identity.semester} · Tahun Ajaran ${identity.tahunAjaran}`}
          identity={identity}
        />

        <div className="overflow-x-auto">
          <table className="w-full border-collapse border border-slate-300 text-[11.5px]">
            <thead>
              <tr className="bg-slate-100 text-slate-900">
                <th className="border border-slate-300 px-2 py-2 w-10 text-center">Pert.</th>
                <th className="border border-slate-300 px-2 py-2 w-24 text-left">Tanggal / Jam</th>
                <th className="border border-slate-300 px-2 py-2 w-20 text-left">Kode TP</th>
                <th className="border border-slate-300 px-2 py-2 text-left">Materi & Metode</th>
                <th className="border border-slate-300 px-2 py-2 w-16 text-center">H/TH</th>
                <th className="border border-slate-300 px-2 py-2 w-24 text-left">Status TP</th>
                <th className="border border-slate-300 px-2 py-2 text-left">Hambatan, Tindak Lanjut & Refleksi</th>
                <th className="no-print border border-slate-300 px-2 py-2 w-10 text-center">Hapus</th>
              </tr>
            </thead>
            <tbody>
              {jurnalEntries.length === 0 ? (
                <tr>
                  <td colSpan={8} className="border border-slate-300 px-4 py-6 text-center text-slate-500">
                    Belum ada catatan jurnal. Tambahkan pertemuan pertama melalui formulir di atas.
                  </td>
                </tr>
              ) : (
                jurnalEntries.map((j) => (
                  <tr key={j.id} className="align-top">
                    <td className="border border-slate-300 px-2 py-2 text-center font-mono tabular-nums">
                      {j.pertemuanKe}
                    </td>
                    <td className="border border-slate-300 px-2 py-2 font-mono tabular-nums">
                      <div>{j.tanggal}</div>
                      <div className="text-slate-500">Jam {j.jamKe}</div>
                    </td>
                    <td className="border border-slate-300 px-2 py-2 font-mono tabular-nums font-medium">
                      {j.kodeTP}
                    </td>
                    <td className="border border-slate-300 px-2 py-2">
                      <p className="font-semibold text-slate-900">{j.materiPokok}</p>
                      <p className="text-slate-600 mt-0.5">{j.metode}</p>
                    </td>
                    <td className="border border-slate-300 px-2 py-2 text-center font-mono tabular-nums">
                      {j.jumlahHadir}/{j.jumlahTidakHadir}
                    </td>
                    <td className="border border-slate-300 px-2 py-2 font-medium">
                      <span
                        className={
                          j.ketercapaian === 'Tercapai'
                            ? 'text-emerald-800'
                            : j.ketercapaian === 'Tercapai Sebagian'
                            ? 'text-amber-800'
                            : 'text-red-700'
                        }
                      >
                        {j.ketercapaian}
                      </span>
                    </td>
                    <td className="border border-slate-300 px-2 py-2 space-y-1 text-slate-700">
                      {j.hambatan && <p><strong>Hambatan:</strong> {j.hambatan}</p>}
                      {j.tindakLanjut && <p><strong>Tindak lanjut:</strong> {j.tindakLanjut}</p>}
                      {j.refleksiGuru && <p><strong>Refleksi:</strong> {j.refleksiGuru}</p>}
                    </td>
                    <td className="no-print border border-slate-300 px-2 py-2 text-center">
                      <button
                        type="button"
                        onClick={() => handleDelete(j.id)}
                        className="p-1 text-red-600 hover:text-red-800"
                        title="Hapus catatan"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        <DocumentSignature identity={identity} />
      </div>
    </div>
  );
}
