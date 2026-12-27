import { useRef, useState } from 'react';
import { BookOpen, ExternalLink, Sparkles } from 'lucide-react';
import type {
  BahanAjarContent,
  DocumentType,
  LKPDContent,
  LKPDItem,
  MasterLearningData,
  MediaPembelajaranContent,
  ModulAjarContent,
} from '../../types/learning';
import { copyElementText, exportElementToWord } from '../../utils/exportUtils';
import { formatMathText } from '../../utils/mathFormat';
import { parsePokokBahasanList } from '../../utils/topicParser';
import { DocumentHeader, DocumentSignature, MetaTable, NumberedList } from '../DocumentHeader';
import { DocumentToolbar } from '../DocumentToolbar';

interface DocProps {
  masterData: MasterLearningData;
  onGenerateDoc: (
    docType: DocumentType,
    options?: { selectedTpIds?: string[]; customInstruction?: string }
  ) => Promise<void>;
  isGeneratingDoc: DocumentType | null;
}

function EmptyAIState({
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
/* 5. MODUL AJAR / RPP                                                        */
/* -------------------------------------------------------------------------- */
export function ModulAjarView({ masterData, onGenerateDoc, isGeneratingDoc }: DocProps) {
  const sheetRef = useRef<HTMLDivElement>(null);
  const { identity, cp, tpList, generatedDocs, masterVersion } = masterData;
  const entry = generatedDocs.modul_ajar;
  const doc: ModulAjarContent | undefined = entry?.data;
  const isOutOfSync = Boolean(entry && entry.meta.syncedVersion < masterVersion);
  const activeTPs = tpList.filter((t) => t.semester === identity.semester);

  const uniqueProfil = Array.from(
    new Set(activeTPs.flatMap((t) => t.profilPelajarPancasila || []).filter(Boolean))
  );
  const dimensiProfil =
    doc?.identifikasi?.dimensiProfilLulusan?.length
      ? doc.identifikasi.dimensiProfilLulusan
      : uniqueProfil.length > 0
      ? uniqueProfil
      : ['Penalaran Kritis', 'Kreativitas', 'Kolaborasi', 'Kemandirian', 'Komunikasi'];

  const cpSummaryList =
    cp?.elements?.map((el) => `${el.namaElemen}: ${el.isOfficialQuote ? el.cpResmi : el.interpretasiAI}`) || [];

  const praktikModel = doc?.praktikPedagogis?.model || doc?.modelPembelajaran || '-';
  const praktikPendekatan =
    doc?.praktikPedagogis?.pendekatan ||
    'Pembelajaran Mendalam (Deep Learning: Berkesadaran, Bermakna, dan Menggembirakan)';
  const praktikMetode = doc?.praktikPedagogis?.metode || doc?.metodePembelajaran || '-';

  const fallbackTeknikInstrumen = doc
    ? doc.teknikDanInstrumenPenilaian?.length
      ? doc.teknikDanInstrumenPenilaian
      : [
          { jenis: 'Asesmen Awal (Diagnostik)', teknik: 'Tanya jawab / kuis singkat', instrumen: 'Daftar pertanyaan pemantik dan diagnostik kesiapan belajar' },
          { jenis: 'Asesmen Proses (Formatif)', teknik: 'Observasi dan penilaian kinerja', instrumen: 'Lembar observasi aktivitas diskusi, LKPD, dan umpan balik lisan' },
          { jenis: 'Asesmen Akhir (Sumatif)', teknik: 'Tes tertulis / penugasan proyek', instrumen: 'Soal uraian/pilihan ganda serta rubrik penilaian produk' },
        ]
    : [];

  const rubrikRows =
    doc?.rubrikRingkas?.length
      ? doc.rubrikRingkas
      : generatedDocs.rubrik?.data?.kriteriaRubrik?.map((k) => ({
          aspek: `${k.aspek}${k.kodeTP ? ` (${k.kodeTP})` : ''}`,
          baruBerkembang: k.baruBerkembang,
          layak: k.layak,
          cakap: k.cakap,
          mahir: k.mahir,
        })) || [];

  const mediaList =
    doc?.mediaDanSumber?.mediaPembelajaran?.length
      ? doc.mediaDanSumber.mediaPembelajaran
      : generatedDocs.media?.data?.daftarMedia?.map((m) => `${m.namaMedia} (${m.jenis})`) || [
          'Papan tulis, lembar kerja peserta didik, serta media visual/presentasi sesuai ketersediaan sekolah.',
        ];

  const alatBahanList =
    doc?.mediaDanSumber?.alatDanBahan?.length
      ? doc.mediaDanSumber.alatDanBahan
      : generatedDocs.lkpd?.data?.alatDanBahan?.length
      ? generatedDocs.lkpd.data.alatDanBahan
      : identity.saranaPrasarana
      ? [identity.saranaPrasarana]
      : ['Alat tulis, buku catatan, dan perangkat pendukung kelas.'];

  const sumberBelajarList =
    doc?.mediaDanSumber?.sumberBelajar?.length
      ? doc.mediaDanSumber.sumberBelajar
      : [
          `Buku teks ${identity.mataPelajaran} Kelas ${identity.kelas} (Kemendikbudristek/Kemendikdasmen).`,
          'Bahan Ajar dan LKPD yang dikembangkan guru.',
          'Lingkungan sekitar peserta didik sebagai sumber belajar kontekstual.',
        ];

  const referensiList =
    doc?.mediaDanSumber?.referensiPembelajaran?.length
      ? doc.mediaDanSumber.referensiPembelajaran
      : doc?.daftarPustaka || [];

  return (
    <div className="max-w-5xl mx-auto">
      <DocumentToolbar
        title="Modul Ajar / RPP"
        docNumber="05"
        onPrint={() => window.print()}
        onExportWord={() =>
          exportElementToWord(sheetRef.current, 'Modul Ajar / RPP', identity, 'MODUL_AJAR')
        }
        onCopy={() => copyElementText(sheetRef.current)}
        onGenerate={(opts) => onGenerateDoc('modul_ajar', opts)}
        isGenerating={isGeneratingDoc === 'modul_ajar'}
        hasGeneratedContent={Boolean(doc)}
        isOutOfSync={isOutOfSync}
        generatedAt={entry?.meta.generatedAt}
        tpOptions={activeTPs}
        allowTpFilter
      />

      {!doc ? (
        <EmptyAIState
          title="Modul Ajar / RPP Pembelajaran Mendalam belum disusun"
          description="AI akan menyusun RPP lengkap 8 komponen Pembelajaran Mendalam: Identitas Pembelajaran, Identifikasi, Desain Pembelajaran, Pengalaman Belajar (Memahami, Mengaplikasi, Merefleksi), Asesmen & Rubrik, Diferensiasi, Media & Sumber Belajar, serta Lampiran."
          onGenerate={() => onGenerateDoc('modul_ajar')}
          isGenerating={isGeneratingDoc === 'modul_ajar'}
        />
      ) : (
        <div
          ref={sheetRef}
          className="print-document-sheet bg-white border border-slate-200 rounded-md p-6 lg:p-10 space-y-6 text-[13px] text-slate-800 leading-relaxed"
        >
          <DocumentHeader
            title="MODUL AJAR / RPP PEMBELAJARAN MENDALAM"
            subtitle={doc.judulModul}
            identity={identity}
            compact
          />

          {/* 1. IDENTITAS PEMBELAJARAN */}
          <section className="space-y-2.5 print-break-inside-avoid">
            <h3 className="text-[14.5px] font-bold text-slate-900 border-b border-slate-300 pb-1">
              1. Identitas Pembelajaran
            </h3>
            <div className="border border-slate-200 rounded-md p-3.5 bg-slate-50/40">
              <table className="meta-outer-table">
                <tbody>
                  <tr>
                    <td className="w-full md:w-1/2 block md:table-cell md:pr-6">
                      <MetaTable
                        labelWidth="148px"
                        rows={[
                          { label: 'Satuan Pendidikan', value: identity.namaSekolah || '-' },
                          { label: 'Mata Pelajaran', value: identity.mataPelajaran || '-' },
                          { label: 'Kelas / Fase', value: `Kelas ${identity.kelas} / Fase ${identity.fase}` },
                          { label: 'Semester', value: identity.semester },
                        ]}
                      />
                    </td>
                    <td className="w-full md:w-1/2 block md:table-cell md:pl-4 pt-2 md:pt-0">
                      <MetaTable
                        labelWidth="140px"
                        rows={[
                          { label: 'Tahun Pelajaran', value: identity.tahunAjaran || '-', mono: true },
                          {
                            label: 'Alokasi Waktu',
                            value: `${identity.jpPerMinggu} JP/minggu × ${identity.menitPerJP} menit (${doc.jumlahPertemuan} pertemuan)`,
                            mono: true,
                          },
                          {
                            label: 'Penyusun',
                            value: `${identity.namaGuru || '-'}${
                              identity.pangkatGolongan ? ` (${identity.pangkatGolongan})` : ''
                            }`,
                          },
                          { label: 'NIP', value: identity.nipGuru || '-', mono: true },
                        ]}
                      />
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </section>

          {/* 2. IDENTIFIKASI */}
          <section className="space-y-3 print-break-inside-avoid">
            <h3 className="text-[14.5px] font-bold text-slate-900 border-b border-slate-300 pb-1">
              2. Identifikasi
            </h3>
            <table className="w-full border-collapse border border-slate-300 text-[12.5px]">
              <tbody>
                <tr>
                  <td className="border border-slate-300 bg-slate-50 px-3 py-2.5 w-52 font-semibold align-top">
                    Karakteristik Peserta Didik
                  </td>
                  <td className="border border-slate-300 px-3 py-2.5 text-slate-800 text-justify">
                    {doc.identifikasi?.karakteristikPesertaDidik ||
                      identity.karakteristikPesertaDidik ||
                      doc.targetPesertaDidik ||
                      'Peserta didik reguler dengan kesiapan dan gaya belajar beragam.'}
                  </td>
                </tr>
                <tr>
                  <td className="border border-slate-300 bg-slate-50 px-3 py-2.5 font-semibold align-top">
                    Karakteristik Materi Pelajaran
                  </td>
                  <td className="border border-slate-300 px-3 py-2.5 text-slate-800 text-justify">
                    {doc.identifikasi?.karakteristikMateri ||
                      `Materi ${doc.topikUtama} mencakup pengetahuan konseptual, prosedural, dan penerapannya dalam konteks kehidupan nyata peserta didik.`}
                  </td>
                </tr>
                <tr>
                  <td className="border border-slate-300 bg-slate-50 px-3 py-2.5 font-semibold align-top">
                    Dimensi Profil Lulusan yang Dikembangkan
                  </td>
                  <td className="border border-slate-300 px-3 py-2.5 text-slate-800">
                    <NumberedList items={dimensiProfil} style="number" className="text-slate-800" />
                  </td>
                </tr>
                {doc.kompetensiAwal.length > 0 && (
                  <tr>
                    <td className="border border-slate-300 bg-slate-50 px-3 py-2.5 font-semibold align-top">
                      Kompetensi Awal
                    </td>
                    <td className="border border-slate-300 px-3 py-2.5 text-slate-800">
                      <NumberedList items={doc.kompetensiAwal} style="number" className="text-slate-800" />
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </section>

          {/* 3. DESAIN PEMBELAJARAN */}
          <section className="space-y-3 print-break-inside-avoid">
            <h3 className="text-[14.5px] font-bold text-slate-900 border-b border-slate-300 pb-1">
              3. Desain Pembelajaran
            </h3>
            <table className="w-full border-collapse border border-slate-300 text-[12.5px]">
              <tbody>
                <tr>
                  <td className="border border-slate-300 bg-slate-50 px-3 py-2.5 w-52 font-semibold align-top">
                    Capaian Pembelajaran (CP)
                  </td>
                  <td className="border border-slate-300 px-3 py-2.5 text-slate-800">
                    {cpSummaryList.length > 0 ? (
                      <NumberedList items={cpSummaryList} style="number" boldPrefixColon className="text-slate-800" />
                    ) : (
                      <p className="text-slate-600 italic">
                        Mengacu pada Capaian Pembelajaran resmi Fase {identity.fase} mata pelajaran{' '}
                        {identity.mataPelajaran}.
                      </p>
                    )}
                  </td>
                </tr>
                <tr>
                  <td className="border border-slate-300 bg-slate-50 px-3 py-2.5 font-semibold align-top">
                    Tujuan Pembelajaran (TP)
                  </td>
                  <td className="border border-slate-300 px-3 py-2.5 text-slate-800">
                    <NumberedList items={doc.tujuanPertemuan} style="number" boldPrefixColon className="text-slate-800" />
                  </td>
                </tr>
                <tr>
                  <td className="border border-slate-300 bg-slate-50 px-3 py-2.5 font-semibold align-top">
                    Topik Pembelajaran
                  </td>
                  <td className="border border-slate-300 px-3 py-2.5 text-slate-900 font-medium">
                    {doc.topikUtama}
                  </td>
                </tr>
                <tr>
                  <td className="border border-slate-300 bg-slate-50 px-3 py-2.5 font-semibold align-top">
                    Praktik Pedagogis
                  </td>
                  <td className="border border-slate-300 px-3 py-2.5 text-slate-800">
                    <MetaTable
                      labelWidth="112px"
                      rows={[
                        { label: 'Model', value: praktikModel },
                        { label: 'Pendekatan', value: praktikPendekatan },
                        { label: 'Metode', value: praktikMetode },
                      ]}
                    />
                  </td>
                </tr>
                <tr>
                  <td className="border border-slate-300 bg-slate-50 px-3 py-2.5 font-semibold align-top">
                    Kemitraan Pembelajaran
                  </td>
                  <td className="border border-slate-300 px-3 py-2.5 text-slate-800 text-justify">
                    {doc.kemitraanPembelajaran ||
                      'Kolaborasi antarguru mata pelajaran serumpun, kerja sama antarpeserta didik dalam kelompok diskusi, serta keterlibatan orang tua dalam pendampingan belajar di rumah.'}
                  </td>
                </tr>
                <tr>
                  <td className="border border-slate-300 bg-slate-50 px-3 py-2.5 font-semibold align-top">
                    Lingkungan Pembelajaran
                  </td>
                  <td className="border border-slate-300 px-3 py-2.5 text-slate-800 text-justify">
                    {doc.lingkunganPembelajaran ||
                      'Ruang kelas yang kondusif untuk diskusi kolaboratif, lingkungan sekitar sekolah untuk observasi kontekstual, serta budaya belajar yang aman, menghargai pendapat, dan saling mendukung.'}
                  </td>
                </tr>
                <tr>
                  <td className="border border-slate-300 bg-slate-50 px-3 py-2.5 font-semibold align-top">
                    Pemanfaatan Digital
                  </td>
                  <td className="border border-slate-300 px-3 py-2.5 text-slate-800 text-justify">
                    {doc.pemanfaatanDigital ||
                      `Pemanfaatan perangkat digital sesuai sarana prasarana sekolah (${
                        identity.saranaPrasarana || 'proyektor/gawai/media luring alternatif'
                      }) untuk tayangan visual, simulasi interaktif, atau kuis formatif.`}
                  </td>
                </tr>
              </tbody>
            </table>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-1">
              <div className="border border-slate-200 rounded-md p-3.5">
                <p className="font-semibold text-slate-900 mb-1.5">Pemahaman Bermakna</p>
                <NumberedList items={doc.pemahamanBermakna} style="number" />
              </div>
              <div className="border border-slate-200 rounded-md p-3.5">
                <p className="font-semibold text-slate-900 mb-1.5">Pertanyaan Pemantik</p>
                <NumberedList items={doc.pertanyaanPemantik} style="number" />
              </div>
            </div>
          </section>

          {/* 4. PENGALAMAN BELAJAR */}
          <section className="space-y-4">
            <h3 className="text-[14.5px] font-bold text-slate-900 border-b border-slate-300 pb-1">
              4. Pengalaman Belajar
            </h3>
            {doc.kegiatanPembelajaran.map((p) => {
              const hasDeepPhases = Boolean(
                p.intiMemahami?.length || p.intiMengaplikasi?.length || p.intiMerefleksi?.length
              );
              return (
                <div
                  key={p.pertemuanKe}
                  className="border border-slate-300 rounded-md overflow-hidden print-break-inside-avoid"
                >
                  <div className="px-4 py-2 bg-slate-100 border-b border-slate-300 flex flex-wrap justify-between gap-2">
                    <span className="font-bold text-slate-900">
                      Pertemuan {p.pertemuanKe}: {p.fokusMateri}
                    </span>
                    <span className="font-mono tabular-nums text-[12px] text-slate-700">
                      Alokasi: {p.durasiMenit} menit
                    </span>
                  </div>
                  <table className="w-full border-collapse text-[12.5px]">
                    <tbody>
                      <tr>
                        <td className="border-b border-r border-slate-300 px-3 py-2.5 w-44 font-semibold bg-slate-50 align-top">
                          Kegiatan Pendahuluan
                        </td>
                        <td className="border-b border-slate-300 px-3 py-2.5">
                          <NumberedList items={p.pendahuluan} style="number" className="text-slate-800" />
                        </td>
                      </tr>
                      {hasDeepPhases ? (
                        <>
                          <tr>
                            <td className="border-b border-r border-slate-300 px-3 py-2.5 font-semibold bg-slate-50 align-top">
                              <span className="block">Kegiatan Inti</span>
                              <span className="block text-[11.5px] font-normal text-slate-600 mt-0.5">
                                a. Memahami
                              </span>
                            </td>
                            <td className="border-b border-slate-300 px-3 py-2.5">
                              <NumberedList
                                items={p.intiMemahami || []}
                                style="number"
                                className="text-slate-800"
                              />
                            </td>
                          </tr>
                          <tr>
                            <td className="border-b border-r border-slate-300 px-3 py-2.5 font-semibold bg-slate-50 align-top">
                              <span className="block text-[11.5px] font-normal text-slate-600">
                                b. Mengaplikasi
                              </span>
                            </td>
                            <td className="border-b border-slate-300 px-3 py-2.5">
                              <NumberedList
                                items={p.intiMengaplikasi || []}
                                style="number"
                                className="text-slate-800"
                              />
                            </td>
                          </tr>
                          <tr>
                            <td className="border-b border-r border-slate-300 px-3 py-2.5 font-semibold bg-slate-50 align-top">
                              <span className="block text-[11.5px] font-normal text-slate-600">
                                c. Merefleksi
                              </span>
                            </td>
                            <td className="border-b border-slate-300 px-3 py-2.5">
                              <NumberedList
                                items={p.intiMerefleksi || []}
                                style="number"
                                className="text-slate-800"
                              />
                            </td>
                          </tr>
                        </>
                      ) : (
                        <tr>
                          <td className="border-b border-r border-slate-300 px-3 py-2.5 font-semibold bg-slate-50 align-top">
                            Kegiatan Inti
                          </td>
                          <td className="border-b border-slate-300 px-3 py-2.5">
                            <NumberedList items={p.inti} style="number" className="text-slate-800" />
                          </td>
                        </tr>
                      )}
                      <tr>
                        <td className="border-r border-slate-300 px-3 py-2.5 font-semibold bg-slate-50 align-top">
                          Kegiatan Penutup
                        </td>
                        <td className="px-3 py-2.5">
                          <NumberedList items={p.penutup} style="number" className="text-slate-800" />
                        </td>
                      </tr>
                    </tbody>
                  </table>
                </div>
              );
            })}
          </section>

          {/* 5. ASESMEN PEMBELAJARAN */}
          <section className="space-y-3 print-break-inside-avoid">
            <h3 className="text-[14.5px] font-bold text-slate-900 border-b border-slate-300 pb-1">
              5. Asesmen Pembelajaran
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-[12.5px]">
              <div className="bg-slate-50 border border-slate-200 rounded-md p-3">
                <p className="font-semibold text-slate-900 mb-1">Asesmen Awal (Diagnostik)</p>
                <p className="text-slate-700 text-justify">{doc.asesmenRingkas.diagnostik}</p>
              </div>
              <div className="bg-slate-50 border border-slate-200 rounded-md p-3">
                <p className="font-semibold text-slate-900 mb-1">Asesmen Proses (Formatif)</p>
                <p className="text-slate-700 text-justify">{doc.asesmenRingkas.formatif}</p>
              </div>
              <div className="bg-slate-50 border border-slate-200 rounded-md p-3">
                <p className="font-semibold text-slate-900 mb-1">Asesmen Akhir (Sumatif)</p>
                <p className="text-slate-700 text-justify">{doc.asesmenRingkas.sumatif}</p>
              </div>
            </div>

            <div className="space-y-1.5 pt-1">
              <p className="font-semibold text-slate-900 text-[13px]">Teknik dan Instrumen Penilaian</p>
              <div className="overflow-x-auto">
                <table className="w-full border-collapse border border-slate-300 text-[12px]">
                  <thead>
                    <tr className="bg-slate-100 text-slate-900">
                      <th className="border border-slate-300 px-3 py-2 text-left w-44">Jenis Asesmen</th>
                      <th className="border border-slate-300 px-3 py-2 text-left w-48">Teknik Penilaian</th>
                      <th className="border border-slate-300 px-3 py-2 text-left">Instrumen Penilaian</th>
                    </tr>
                  </thead>
                  <tbody>
                    {fallbackTeknikInstrumen.map((row, idx) => (
                      <tr key={idx} className="align-top">
                        <td className="border border-slate-300 px-3 py-2 font-medium text-slate-900">
                          {row.jenis}
                        </td>
                        <td className="border border-slate-300 px-3 py-2 text-slate-700">
                          {row.teknik}
                        </td>
                        <td className="border border-slate-300 px-3 py-2 text-slate-700">
                          {row.instrumen}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="space-y-1.5 pt-1">
              <p className="font-semibold text-slate-900 text-[13px]">Rubrik Penilaian</p>
              {rubrikRows.length > 0 ? (
                <div className="overflow-x-auto">
                  <table className="w-full border-collapse border border-slate-300 text-[11.5px]">
                    <thead>
                      <tr className="bg-slate-100 text-slate-900">
                        <th className="border border-slate-300 px-2.5 py-2 text-left w-36">Aspek Dinilai</th>
                        <th className="border border-slate-300 px-2.5 py-2 text-left">Baru Berkembang</th>
                        <th className="border border-slate-300 px-2.5 py-2 text-left">Layak</th>
                        <th className="border border-slate-300 px-2.5 py-2 text-left">Cakap</th>
                        <th className="border border-slate-300 px-2.5 py-2 text-left">Mahir</th>
                      </tr>
                    </thead>
                    <tbody>
                      {rubrikRows.map((rb, idx) => (
                        <tr key={idx} className="align-top">
                          <td className="border border-slate-300 px-2.5 py-2 font-semibold text-slate-900">
                            {rb.aspek}
                          </td>
                          <td className="border border-slate-300 px-2.5 py-2 text-slate-700">
                            {rb.baruBerkembang}
                          </td>
                          <td className="border border-slate-300 px-2.5 py-2 text-slate-700">
                            {rb.layak}
                          </td>
                          <td className="border border-slate-300 px-2.5 py-2 text-slate-700">
                            {rb.cakap}
                          </td>
                          <td className="border border-slate-300 px-2.5 py-2 text-slate-700">
                            {rb.mahir}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <p className="text-[12.5px] text-slate-600 border border-slate-200 rounded-md p-3 bg-slate-50/60">
                  Rubrik penilaian analitik 4 tingkat (Baru Berkembang, Layak, Cakap, Mahir) tersedia pada dokumen terintegrasi <strong>10. Rubrik &amp; KKTP</strong> atau klik tombol <strong>Buat Ulang AI</strong> untuk memuat ringkasannya di sini.
                </p>
              )}
            </div>
          </section>

          {/* 6. DIFERENSIASI PEMBELAJARAN */}
          <section className="space-y-3 print-break-inside-avoid">
            <h3 className="text-[14.5px] font-bold text-slate-900 border-b border-slate-300 pb-1">
              6. Diferensiasi Pembelajaran
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-[12.5px]">
              <div className="border border-slate-200 rounded-md p-3">
                <p className="font-semibold text-slate-900 mb-1">Diferensiasi Konten</p>
                <p className="text-slate-700 text-justify">{doc.diferensiasi.konten}</p>
              </div>
              <div className="border border-slate-200 rounded-md p-3">
                <p className="font-semibold text-slate-900 mb-1">Diferensiasi Proses</p>
                <p className="text-slate-700 text-justify">{doc.diferensiasi.proses}</p>
              </div>
              <div className="border border-slate-200 rounded-md p-3">
                <p className="font-semibold text-slate-900 mb-1">Diferensiasi Produk</p>
                <p className="text-slate-700 text-justify">{doc.diferensiasi.produk}</p>
              </div>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-[12.5px]">
              <div className="border border-slate-200 rounded-md p-3 bg-slate-50/40">
                <p className="font-semibold text-slate-900 mb-1">Tindak Lanjut Remedial</p>
                <p className="text-slate-700 text-justify">{doc.pengayaanDanRemedial.remedial}</p>
              </div>
              <div className="border border-slate-200 rounded-md p-3 bg-slate-50/40">
                <p className="font-semibold text-slate-900 mb-1">Tindak Lanjut Pengayaan</p>
                <p className="text-slate-700 text-justify">{doc.pengayaanDanRemedial.pengayaan}</p>
              </div>
            </div>
          </section>

          {/* 7. MEDIA DAN SUMBER BELAJAR */}
          <section className="space-y-3 print-break-inside-avoid">
            <h3 className="text-[14.5px] font-bold text-slate-900 border-b border-slate-300 pb-1">
              7. Media dan Sumber Belajar
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-[12.5px]">
              <div className="border border-slate-200 rounded-md p-3.5">
                <p className="font-semibold text-slate-900 mb-1.5">Media Pembelajaran</p>
                <NumberedList items={mediaList} style="number" />
              </div>
              <div className="border border-slate-200 rounded-md p-3.5">
                <p className="font-semibold text-slate-900 mb-1.5">Alat dan Bahan</p>
                <NumberedList items={alatBahanList} style="bullet" />
              </div>
              <div className="border border-slate-200 rounded-md p-3.5">
                <p className="font-semibold text-slate-900 mb-1.5">Sumber Belajar</p>
                <NumberedList items={sumberBelajarList} style="number" />
              </div>
              <div className="border border-slate-200 rounded-md p-3.5">
                <p className="font-semibold text-slate-900 mb-1.5">Referensi Pembelajaran</p>
                <NumberedList items={referensiList} style="number" />
              </div>
            </div>
          </section>

          {/* 8. LAMPIRAN */}
          <section className="space-y-4 print-break-inside-avoid">
            <h3 className="text-[14.5px] font-bold text-slate-900 border-b border-slate-300 pb-1">
              8. Lampiran
            </h3>

            <table className="w-full border-collapse border border-slate-300 text-[12.5px]">
              <thead>
                <tr className="bg-slate-100 text-slate-900">
                  <th className="border border-slate-300 px-3 py-2 text-center w-10">No</th>
                  <th className="border border-slate-300 px-3 py-2 text-left w-48">Jenis Lampiran</th>
                  <th className="border border-slate-300 px-3 py-2 text-left">Ringkasan / Rujukan Dokumen</th>
                </tr>
              </thead>
              <tbody>
                <tr className="align-top">
                  <td className="border border-slate-300 px-3 py-2 text-center font-mono">1</td>
                  <td className="border border-slate-300 px-3 py-2 font-semibold text-slate-900">LKPD</td>
                  <td className="border border-slate-300 px-3 py-2 text-slate-700">
                    {doc.lampiran?.lkpdRingkas ||
                      (generatedDocs.lkpd?.data
                        ? generatedDocs.lkpd.data.daftarLKPD?.length
                          ? `Terlampir pada menu 07. LKPD (${generatedDocs.lkpd.data.daftarLKPD.length} LKPD terpisah sesuai pokok bahasan: ${generatedDocs.lkpd.data.daftarLKPD
                              .map((l) => l.pokokBahasan)
                              .join('; ')}).`
                          : `Terlampir pada menu 07. LKPD: "${generatedDocs.lkpd.data.judulLKPD}" (${generatedDocs.lkpd.data.aktivitas.length} aktivitas).`
                        : 'Lembar Kerja Peserta Didik disusun terintegrasi pada menu 07. LKPD (1 LKPD per pokok bahasan, maks. 3 LKPD).')}
                  </td>
                </tr>
                <tr className="align-top">
                  <td className="border border-slate-300 px-3 py-2 text-center font-mono">2</td>
                  <td className="border border-slate-300 px-3 py-2 font-semibold text-slate-900">Bahan Ajar</td>
                  <td className="border border-slate-300 px-3 py-2 text-slate-700">
                    {doc.lampiran?.bahanAjarRingkas ||
                      (generatedDocs.bahan_ajar?.data
                        ? `Terlampir pada menu 06. Bahan Ajar: "${generatedDocs.bahan_ajar.data.judulBahanAjar}".`
                        : 'Uraian materi, contoh kontekstual, dan rangkuman tersedia pada menu 06. Bahan Ajar.')}
                  </td>
                </tr>
                <tr className="align-top">
                  <td className="border border-slate-300 px-3 py-2 text-center font-mono">3</td>
                  <td className="border border-slate-300 px-3 py-2 font-semibold text-slate-900">
                    Instrumen Asesmen
                  </td>
                  <td className="border border-slate-300 px-3 py-2 text-slate-700">
                    {doc.lampiran?.instrumenAsesmenRingkas ||
                      (generatedDocs.asesmen?.data
                        ? `Terlampir pada menu 09. Kisi-Kisi & Asesmen: "${generatedDocs.asesmen.data.judulAsesmen}".`
                        : 'Kisi-kisi, soal diagnostik, pilihan ganda, uraian, dan kunci jawaban tersedia pada menu 09. Kisi-Kisi & Asesmen.')}
                  </td>
                </tr>
                <tr className="align-top">
                  <td className="border border-slate-300 px-3 py-2 text-center font-mono">4</td>
                  <td className="border border-slate-300 px-3 py-2 font-semibold text-slate-900">
                    Rubrik Penilaian
                  </td>
                  <td className="border border-slate-300 px-3 py-2 text-slate-700">
                    {doc.lampiran?.rubrikPenilaianRingkas ||
                      (generatedDocs.rubrik?.data
                        ? `Terlampir pada menu 10. Rubrik & KKTP: "${generatedDocs.rubrik.data.judulRubrik}".`
                        : 'Rubrik analitik 4 tingkat dan kriteria KKTP tersedia pada menu 10. Rubrik & KKTP.')}
                  </td>
                </tr>
              </tbody>
            </table>

            {/* Lembar Refleksi Guru & Peserta Didik siap cetak */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-[12.5px]">
              <div className="border border-slate-300 rounded-md p-3.5 space-y-2">
                <p className="font-bold text-slate-900 border-b border-slate-200 pb-1">
                  Lembar Refleksi Guru
                </p>
                <table className="hanging-list-table text-slate-800">
                  <tbody>
                    {doc.refleksiGuru.map((r, i) => (
                      <tr key={i}>
                        <td className="hanging-num font-mono tabular-nums text-left">{i + 1}.</td>
                        <td className="hanging-text pb-2">
                          <p className="text-slate-800">{r}</p>
                          <div className="h-6 border-b border-dotted border-slate-400" />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <div className="border border-slate-300 rounded-md p-3.5 space-y-2">
                <p className="font-bold text-slate-900 border-b border-slate-200 pb-1">
                  Lembar Refleksi Peserta Didik
                </p>
                <table className="hanging-list-table text-slate-800">
                  <tbody>
                    {doc.refleksiPesertaDidik.map((r, i) => (
                      <tr key={i}>
                        <td className="hanging-num font-mono tabular-nums text-left">{i + 1}.</td>
                        <td className="hanging-text pb-2">
                          <p className="text-slate-800">{r}</p>
                          <div className="h-6 border-b border-dotted border-slate-400" />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {doc.glosarium.length > 0 && (
              <div className="pt-2 border-t border-slate-200 text-[12.5px]">
                <p className="font-semibold text-slate-900 mb-1.5">Glosarium</p>
                <MetaTable
                  labelWidth="148px"
                  rows={doc.glosarium.map((g) => ({
                    label: g.istilah,
                    value: <span className="font-normal text-slate-700">{g.arti}</span>,
                  }))}
                />
              </div>
            )}
          </section>

          <DocumentSignature identity={identity} />
        </div>
      )}
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* 6. BAHAN AJAR / MATERI PEMBELAJARAN                                        */
/* -------------------------------------------------------------------------- */
type ProseBlock =
  | { kind: 'paragraph'; text: string }
  | {
      kind: 'list';
      items: Array<{
        rawMarker: string;
        markerType: 'number' | 'alpha' | 'bullet';
        bodyParagraphs: string[];
        subItems: string[];
      }>;
    };

function splitLongProse(text: string): string[] {
  const clean = text.trim();
  if (!clean) return [];
  if (clean.length <= 420) return [clean];
  const sentences =
    clean.match(/[^.!?]+[.!?]+(?:\s|$)|[^.!?]+$/g)?.map((s) => s.trim()).filter(Boolean) || [clean];
  if (sentences.length <= 3) return [clean];
  const out: string[] = [];
  let chunk: string[] = [];
  let len = 0;
  for (const s of sentences) {
    chunk.push(s);
    len += s.length;
    if (chunk.length >= 3 || len >= 340) {
      out.push(chunk.join(' '));
      chunk = [];
      len = 0;
    }
  }
  if (chunk.length > 0) out.push(chunk.join(' '));
  return out;
}

function normalizeInlineListMarkers(text: string): string {
  // Split inline numbered markers that immediately follow sentence-ending punctuation
  // (e.g. "himpunan A. 4. Penyajian..." -> "himpunan A.\n\n4. Penyajian...")
  // Avoid breaking abbreviations like "No. 1", "Hal. 2", "Jl. 3", or decimals like "3.14".
  let out = (text || '').replace(/\r\n/g, '\n').trim();
  out = out.replace(
    /([.!?])\s+(\d{1,2}\.)\s+(?=[A-Z(}])/g,
    (match, punct, num, offset, full) => {
      const before = full.slice(Math.max(0, offset - 5), offset + 1);
      if (/\b(?:No|Hal|Rp|Jl|Telp|Vol|Bab|Psl)\./i.test(before)) return match;
      return `${punct}\n\n${num} `;
    }
  );
  // Also break inline lettered markers after colon or semicolon (e.g. "yaitu: a. Pertama; b. Kedua")
  out = out.replace(/([;:])\s+([a-h]\.)\s+(?=[A-Z])/g, '$1\n$2 ');
  // Clean corrupted stray leading "}; dan (d)" artifact left over from malformed AI output
  out = out.replace(/^(\d{1,2}\.)\s+[}\];,\s]+(?:dan\s+)?(?:\([a-h]\)\s+)?/gm, '$1 ');
  // Normalize inline "dan (d)" before parenthesized sub-items
  out = out.replace(/;\s*dan\s+\(([a-h])\)\s+/gi, '\n($1) ');
  return out;
}

function extractInlineSubItems(text: string): { lead: string; subItems: string[] } {
  // Detect inline enumerations like "(a) ...; (b) ...; (c) ...; dan (d) ..."
  const markerRegex = /(?:^|[\s:;])(?:\(([a-z0-9])\)|([1-9])\))\s+/gi;
  const matches = Array.from(text.matchAll(markerRegex));
  if (matches.length < 2) {
    return { lead: text, subItems: [] };
  }
  const firstIdx = matches[0].index ?? 0;
  const lead = text.slice(0, firstIdx).replace(/[:;\s]+$/, (m) => (m.includes(':') ? ':' : '')).trim();
  const subItems: string[] = [];
  for (let i = 0; i < matches.length; i++) {
    const start = (matches[i].index ?? 0) + matches[i][0].length;
    const end = i + 1 < matches.length ? (matches[i + 1].index ?? text.length) : text.length;
    const piece = text
      .slice(start, end)
      .replace(/\s*;?\s*(?:dan|serta)?\s*$/i, '')
      .replace(/[;\s]+$/, '')
      .trim();
    if (piece) subItems.push(piece);
  }
  return subItems.length >= 2 ? { lead, subItems } : { lead: text, subItems: [] };
}

function parseStructuredProse(raw: string): ProseBlock[] {
  const normalized = normalizeInlineListMarkers(formatMathText(raw));
  if (!normalized) return [];

  const lines = normalized.split('\n');
  const blocks: ProseBlock[] = [];
  let currentList: Extract<ProseBlock, { kind: 'list' }> | null = null;
  let paragraphBuf: string[] = [];

  const flushParagraph = () => {
    const joined = paragraphBuf.join(' ').trim();
    paragraphBuf = [];
    if (!joined) return;
    for (const p of splitLongProse(joined)) {
      blocks.push({ kind: 'paragraph', text: p });
    }
  };

  const flushList = () => {
    if (currentList && currentList.items.length > 0) {
      blocks.push(currentList);
    }
    currentList = null;
  };

  const listMarkerRe = /^(\d{1,2}[.)]|[a-zA-Z][.)]|[-•●▪])\s+(.*)$/;
  const subMarkerRe = /^(\([a-z0-9]\)|\d{1,2}\))\s+(.*)$/i;

  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line) {
      // Blank line closes normal paragraph, but keeps a list open if the next non-empty line is another list item
      if (!currentList) {
        flushParagraph();
      }
      continue;
    }

    const subMatch = line.match(subMarkerRe);
    if (subMatch && currentList && currentList.items.length > 0) {
      currentList.items[currentList.items.length - 1].subItems.push(subMatch[2].trim());
      continue;
    }

    const match = line.match(listMarkerRe);
    if (match) {
      flushParagraph();
      const marker = match[1];
      const content = match[2].trim();
      const markerType: 'number' | 'alpha' | 'bullet' = /^\d/.test(marker)
        ? 'number'
        : /^[a-zA-Z]/.test(marker)
        ? 'alpha'
        : 'bullet';

      if (!currentList) {
        currentList = { kind: 'list', items: [] };
      }

      const { lead, subItems } = extractInlineSubItems(content);
      currentList.items.push({
        rawMarker: marker,
        markerType,
        bodyParagraphs: lead ? [lead] : [],
        subItems,
      });
      continue;
    }

    // Continuation line without a marker:
    // If we are inside an active list item, attach it cleanly as a continuation sub-paragraph
    // flush under the item text — NEVER detach it with a hanging textbook paragraph indent!
    if (currentList && currentList.items.length > 0) {
      const lastItem = currentList.items[currentList.items.length - 1];
      if (lastItem.subItems.length > 0) {
        lastItem.subItems[lastItem.subItems.length - 1] += ` ${line}`;
      } else {
        const { lead, subItems } = extractInlineSubItems(line);
        if (subItems.length >= 2) {
          if (lead) lastItem.bodyParagraphs.push(lead);
          lastItem.subItems.push(...subItems);
        } else {
          lastItem.bodyParagraphs.push(line);
        }
      }
      continue;
    }

    paragraphBuf.push(line);
  }

  flushParagraph();
  flushList();
  return blocks;
}

function renderBoldColonPrefix(text: string) {
  const colonIdx = text.indexOf(':');
  if (colonIdx > 0 && colonIdx <= 65) {
    return (
      <>
        <strong className="font-semibold text-slate-900">{text.slice(0, colonIdx + 1)}</strong>
        {text.slice(colonIdx + 1)}
      </>
    );
  }
  return text;
}

function formatOutlineMarker(index: number, style: 'number' | 'alpha' | 'bullet'): string {
  if (style === 'bullet') return '•';
  if (style === 'alpha') return `${String.fromCharCode(97 + (index % 26))}.`;
  return `${index + 1}.`;
}

function StructuredProse({
  text,
  listStyle = 'number',
  className = 'text-slate-800',
}: {
  text: string;
  listStyle?: 'number' | 'alpha' | 'bullet';
  className?: string;
}) {
  const blocks = parseStructuredProse(text);

  return (
    <div className={`space-y-2.5 ${className}`}>
      {blocks.map((block, bIdx) => {
        if (block.kind === 'paragraph') {
          return (
            <p key={bIdx} className="bahan-paragraph">
              {block.text}
            </p>
          );
        }

        return (
          <table key={bIdx} className="hanging-list-table">
            <tbody>
              {block.items.map((item, iIdx) => {
                const effectiveStyle =
                  item.markerType === 'bullet' ? 'bullet' : listStyle;
                return (
                  <tr key={iIdx}>
                    <td
                      className={`hanging-num ${
                        effectiveStyle === 'bullet'
                          ? 'text-center'
                          : 'font-mono tabular-nums text-left font-medium text-slate-700'
                      }`}
                    >
                      {formatOutlineMarker(iIdx, effectiveStyle)}
                    </td>
                    <td className="hanging-text pb-2">
                      {item.bodyParagraphs.map((para, pIdx) => (
                        <p
                          key={pIdx}
                          className={
                            pIdx < item.bodyParagraphs.length - 1 || item.subItems.length > 0
                              ? 'mb-1.5 leading-[1.65]'
                              : 'leading-[1.65]'
                          }
                        >
                          {pIdx === 0 ? renderBoldColonPrefix(para) : para}
                        </p>
                      ))}
                      {item.subItems.length > 0 && (
                        <table className="hanging-list-table mt-1">
                          <tbody>
                            {item.subItems.map((sub, sIdx) => (
                              <tr key={sIdx}>
                                <td className="hanging-num font-mono tabular-nums text-left text-slate-600">
                                  {sIdx + 1})
                                </td>
                                <td className="hanging-text pb-1 leading-[1.6]">
                                  {renderBoldColonPrefix(sub)}
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        );
      })}
    </div>
  );
}

const SIBI_CATALOG_URL = 'https://buku.kemendikdasmen.go.id';

export function BahanAjarView({ masterData, onGenerateDoc, isGeneratingDoc }: DocProps) {
  const sheetRef = useRef<HTMLDivElement>(null);
  const { identity, tpList, generatedDocs, masterVersion } = masterData;
  const entry = generatedDocs.bahan_ajar;
  const doc: BahanAjarContent | undefined = entry?.data;
  const isOutOfSync = Boolean(entry && entry.meta.syncedVersion < masterVersion);
  const activeTPs = tpList.filter((t) => t.semester === identity.semester);

  const hasSibiInRefs = Boolean(
    doc?.referensi?.some((r) => /sibi|kemendikdasmen|buku\.kemendikdasmen\.go\.id/i.test(r))
  );
  const referensiLengkap = doc
    ? hasSibiInRefs
      ? doc.referensi
      : [
          `Sistem Informasi Perbukuan Indonesia (SIBI) Kemendikdasmen — Katalog Buku Siswa & Buku Panduan Guru Kurikulum Merdeka ${identity.jenjang} Kelas ${identity.kelas} (${identity.mataPelajaran}). Diakses melalui ${SIBI_CATALOG_URL}.`,
          ...doc.referensi,
        ]
    : [];

  return (
    <div className="max-w-5xl mx-auto">
      <DocumentToolbar
        title="Bahan Ajar / Materi Pembelajaran"
        docNumber="06"
        onPrint={() => window.print()}
        onExportWord={() =>
          exportElementToWord(sheetRef.current, 'Bahan Ajar', identity, 'BAHAN_AJAR')
        }
        onCopy={() => copyElementText(sheetRef.current)}
        onGenerate={(opts) => onGenerateDoc('bahan_ajar', opts)}
        isGenerating={isGeneratingDoc === 'bahan_ajar'}
        hasGeneratedContent={Boolean(doc)}
        isOutOfSync={isOutOfSync}
        generatedAt={entry?.meta.generatedAt}
        tpOptions={activeTPs}
        allowTpFilter
      />

      {/* Rujukan Katalog Buku Resmi SIBI Kemendikdasmen */}
      <div className="no-print mb-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-md border border-[#1E3A5F]/20 bg-[#F4F7FA] px-4 py-3 text-[12.5px] text-slate-700">
        <div className="flex items-start gap-2.5">
          <BookOpen className="w-4 h-4 text-[#1E3A5F] shrink-0 mt-0.5" />
          <div>
            <p className="font-semibold text-slate-900">
              Sumber Referensi Utama: SIBI Kemendikdasmen (Buku Siswa &amp; Panduan Guru)
            </p>
            <p className="text-[12px] text-slate-600 mt-0.5 leading-relaxed">
              Katalog resmi Kurikulum Merdeka {identity.jenjang} — uraian konsep per bab, ilustrasi, contoh, dan aktivitas pembelajaran dalam format PDF maupun buku interaktif.
            </p>
          </div>
        </div>
        <a
          href={SIBI_CATALOG_URL}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center justify-center gap-1.5 shrink-0 px-3.5 py-2 text-[12px] font-semibold text-[#1E3A5F] bg-white border border-[#1E3A5F]/30 rounded-md hover:bg-[#1E3A5F] hover:text-white transition-colors"
        >
          Buka Katalog SIBI
          <ExternalLink className="w-3.5 h-3.5" />
        </a>
      </div>

      {!doc ? (
        <EmptyAIState
          title="Bahan Ajar belum disusun"
          description="AI akan membuat handout bacaan peserta didik dengan paragraf rapi, penomoran berjenjang resmi (A → 1 → a → 1)), merujuk pada katalog SIBI Kemendikdasmen, lengkap dengan peta konsep, uraian materi, contoh kontekstual, rangkuman, latihan mandiri, dan glosarium."
          onGenerate={() => onGenerateDoc('bahan_ajar')}
          isGenerating={isGeneratingDoc === 'bahan_ajar'}
        />
      ) : (
        <div
          ref={sheetRef}
          className="print-document-sheet bg-white border border-slate-200 rounded-md p-6 lg:p-10 space-y-6 text-[13.5px] text-slate-800 leading-relaxed"
        >
          <DocumentHeader
            title="BAHAN AJAR PESERTA DIDIK"
            subtitle={doc.judulBahanAjar}
            identity={identity}
          />

          <section className="space-y-2.5 print-break-inside-avoid">
            <h3 className="text-[14.5px] font-bold text-slate-900 border-b border-slate-300 pb-1">
              A. Pengantar
            </h3>
            <StructuredProse text={doc.pengantar} listStyle="number" className="text-slate-700" />
          </section>

          <section className="space-y-2.5 p-4 bg-slate-50 border border-slate-200 rounded-md print-break-inside-avoid">
            <h3 className="text-[14px] font-bold text-slate-900">B. Alur dan Peta Konsep</h3>
            <NumberedList items={doc.petaKonsep} style="number" className="text-[13px] text-slate-700" />
          </section>

          <section className="space-y-6">
            <h3 className="text-[14.5px] font-bold text-slate-900 border-b border-slate-300 pb-1">
              C. Uraian Materi
            </h3>
            {doc.bagianMateri.map((sec, idx) => (
              <article key={idx} className="space-y-3 border-b border-slate-200 pb-6 print-break-inside-avoid">
                <table className="hanging-list-table">
                  <tbody>
                    <tr>
                      <td className="hanging-num font-serif text-[15.5px] font-bold text-slate-900">
                        {idx + 1}.
                      </td>
                      <td className="hanging-text" style={{ textAlign: 'left' }}>
                        <div className="flex flex-wrap items-baseline justify-between gap-2">
                          <h4 className="text-[15.5px] font-bold text-slate-900 font-serif">
                            {sec.subjudul}
                          </h4>
                          <span className="font-mono tabular-nums text-[11.5px] text-slate-500">
                            Terkait {sec.kodeTP}
                          </span>
                        </div>
                      </td>
                    </tr>
                  </tbody>
                </table>

                <div className="bahan-indent-block space-y-3">
                  <StructuredProse text={sec.uraian} listStyle="alpha" className="text-slate-800" />

                  <div className="bg-slate-50 border border-slate-200 rounded-md p-4 text-[13px]">
                    <p className="font-semibold text-slate-900 mb-1.5">Contoh Kontekstual</p>
                    <StructuredProse
                      text={sec.contohKontekstual}
                      listStyle="number"
                      className="text-slate-700"
                    />
                  </div>

                  <div className="pt-0.5">
                    <p className="font-semibold text-[13px] text-slate-900 mb-1">Poin Penting:</p>
                    <NumberedList items={sec.poinPenting} style="bullet" className="text-[13px] text-slate-700" />
                  </div>
                </div>
              </article>
            ))}
          </section>

          <section className="space-y-2.5 print-break-inside-avoid">
            <h3 className="text-[14.5px] font-bold text-slate-900 border-b border-slate-300 pb-1">
              D. Rangkuman
            </h3>
            <NumberedList items={doc.rangkuman} style="number" />
          </section>

          <section className="space-y-2.5 print-break-inside-avoid">
            <h3 className="text-[14.5px] font-bold text-slate-900 border-b border-slate-300 pb-1">
              E. Latihan Mandiri
            </h3>
            <table className="hanging-list-table text-slate-800">
              <tbody>
                {doc.latihanMandiri.map((lat, i) => (
                  <tr key={i}>
                    <td className="hanging-num font-mono tabular-nums text-left">{i + 1}.</td>
                    <td className="hanging-text pb-2.5">
                      <p className="font-medium text-slate-900 leading-relaxed">
                        {formatMathText(lat.pertanyaan)}
                      </p>
                      <p className="text-[12px] text-slate-500 mt-0.5 leading-relaxed">
                        Petunjuk: {formatMathText(lat.petunjuk)}
                      </p>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </section>

          <section className="grid grid-cols-1 md:grid-cols-2 gap-5 text-[12.5px] pt-3 border-t border-slate-300 print-break-inside-avoid">
            <div>
              <h3 className="text-[13.5px] font-bold text-slate-900 mb-1.5">F. Glosarium</h3>
              <MetaTable
                labelWidth="128px"
                rows={doc.glosarium.map((g) => ({
                  label: g.istilah,
                  value: <span className="font-normal text-slate-700">{formatMathText(g.definisi)}</span>,
                }))}
              />
            </div>
            <div>
              <h3 className="text-[13.5px] font-bold text-slate-900 mb-1.5">G. Referensi Belajar</h3>
              <NumberedList items={referensiLengkap} style="number" />
            </div>
          </section>

          <DocumentSignature identity={identity} />
        </div>
      )}
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* 7. LKPD (LEMBAR KERJA PESERTA DIDIK)                                       */
/* -------------------------------------------------------------------------- */
function LKPDSheet({
  item,
  index,
  total,
  identity,
  pageBreakBefore,
}: {
  item: LKPDItem;
  index: number;
  total: number;
  identity: MasterLearningData['identity'];
  pageBreakBefore: boolean;
}) {
  const titleText = total > 1 ? `LEMBAR KERJA PESERTA DIDIK (LKPD ${item.nomorLKPD || index + 1})` : 'LEMBAR KERJA PESERTA DIDIK (LKPD)';
  return (
    <div
      className={`bg-white border border-slate-200 rounded-md p-6 lg:p-10 space-y-6 text-[13px] text-slate-800 print:border-none print:rounded-none print:p-0 ${
        pageBreakBefore ? 'print-page-break mt-6 print:mt-0' : ''
      }`}
    >
      <DocumentHeader
        title={titleText}
        subtitle={`${formatMathText(item.judulLKPD)}${item.subjudul ? ` — ${formatMathText(item.subjudul)}` : ''}`}
        identity={identity}
        compact
      />

      {/* Kotak identitas siswa siap tulis dengan tanda titik dua sejajar & jarak antar kolom rapi */}
      <div className="p-4 border border-slate-400 rounded-md text-[12.5px] print-break-inside-avoid">
        <table className="lkpd-id-table">
          <tbody>
            <tr>
              <td className="w-full md:w-1/2 block md:table-cell" style={{ paddingRight: '28px' }}>
                <MetaTable
                  labelWidth="122px"
                  rows={[
                    {
                      label: 'Nama / Kelompok',
                      value: <span className="block border-b border-dotted border-slate-500 h-4" />,
                    },
                    {
                      label: 'Anggota 1',
                      value: <span className="block border-b border-dotted border-slate-500 h-4" />,
                    },
                    {
                      label: 'Anggota 2',
                      value: <span className="block border-b border-dotted border-slate-500 h-4" />,
                    },
                    {
                      label: 'Pokok Bahasan',
                      value: formatMathText(item.pokokBahasan || item.judulLKPD),
                    },
                  ]}
                />
              </td>
              <td className="w-full md:w-1/2 block md:table-cell pt-2 md:pt-0" style={{ paddingLeft: '16px' }}>
                <MetaTable
                  labelWidth="116px"
                  rows={[
                    { label: 'Kelas / Semester', value: `${identity.kelas} / ${identity.semester}` },
                    { label: 'Mata Pelajaran', value: identity.mataPelajaran || '-' },
                    {
                      label: 'Kode TP / Waktu',
                      value: `${item.kodeTP || '-'}${item.alokasiWaktu ? ` · ${item.alokasiWaktu}` : ''}`,
                      mono: true,
                    },
                    {
                      label: 'Hari / Tanggal',
                      value: <span className="block border-b border-dotted border-slate-500 h-4" />,
                    },
                  ]}
                />
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      <section className="grid grid-cols-1 md:grid-cols-2 gap-4 print-break-inside-avoid">
        <div className="border border-slate-200 rounded-md p-3.5">
          <h3 className="font-bold text-slate-900 mb-1.5">Petunjuk Belajar</h3>
          <NumberedList items={item.petunjukBelajar} style="number" />
        </div>
        <div className="border border-slate-200 rounded-md p-3.5 space-y-2">
          <div>
            <h3 className="font-bold text-slate-900 mb-1">Alat dan Bahan</h3>
            <NumberedList items={item.alatDanBahan} style="bullet" />
          </div>
          <p className="text-[12px] text-slate-600 pt-1 border-t border-slate-100">
            <strong>Sumber Belajar:</strong> {formatMathText(item.sumberBelajar)}
          </p>
        </div>
      </section>

      <section className="space-y-5">
        {item.aktivitas.map((akt) => (
          <div key={akt.nomor} className="border border-slate-300 rounded-md p-4 space-y-3 print-break-inside-avoid">
            <div>
              <h3 className="text-[14.5px] font-bold text-slate-900">
                Aktivitas {akt.nomor}: {formatMathText(akt.judulAktivitas)}
              </h3>
              <p className="text-[12.5px] text-slate-600 mt-0.5">
                Tujuan: {formatMathText(akt.tujuanAktivitas)}
              </p>
            </div>

            <div>
              <p className="font-semibold text-slate-900 mb-1">Langkah Kerja:</p>
              <NumberedList items={akt.langkahKerja} style="number" />
            </div>

            {akt.tabelHeader && akt.tabelHeader.length > 0 && (
              <div className="overflow-x-auto">
                <table className="w-full border-collapse border border-slate-400 text-[12px]">
                  <thead>
                    <tr className="bg-slate-100">
                      {akt.tabelHeader.map((th, i) => (
                        <th key={i} className="border border-slate-400 px-3 py-2 text-left">
                          {formatMathText(th)}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {Array.from({ length: Math.min(Math.max(akt.jumlahBarisTabel || 4, 3), 8) }).map((_, rIdx) => (
                      <tr key={rIdx}>
                        {akt.tabelHeader!.map((_, cIdx) => (
                          <td key={cIdx} className="border border-slate-400 h-9 px-3 py-2" />
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            <div className="border border-dashed border-slate-400 rounded-md p-3 bg-slate-50/40">
              <p className="text-[11.5px] text-slate-500 mb-1">
                Ruang Jawaban / Hasil Pengamatan ({formatMathText(akt.ruangJawabanHint)}):
              </p>
              <div className="h-16 border-b border-dotted border-slate-400" />
              <div className="h-8 border-b border-dotted border-slate-400" />
            </div>
          </div>
        ))}
      </section>

      <section className="space-y-3 print-break-inside-avoid">
        <h3 className="text-[14.5px] font-bold text-slate-900">Pertanyaan Diskusi</h3>
        <table className="hanging-list-table text-slate-900">
          <tbody>
            {item.pertanyaanDiskusi.map((q, i) => (
              <tr key={i}>
                <td className="hanging-num font-mono tabular-nums text-left">{i + 1}.</td>
                <td className="hanging-text pb-3">
                  <p className="font-medium text-slate-900">{formatMathText(q)}</p>
                  <div className="h-7 border-b border-dotted border-slate-400" />
                  <div className="h-7 border-b border-dotted border-slate-400" />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>

      <section className="space-y-2 border border-slate-300 rounded-md p-4 print-break-inside-avoid">
        <h3 className="text-[14px] font-bold text-slate-900">Kesimpulan</h3>
        <p className="text-[12px] text-slate-600">{formatMathText(item.panduanKesimpulan)}</p>
        <div className="h-8 border-b border-dotted border-slate-400" />
        <div className="h-8 border-b border-dotted border-slate-400" />
      </section>

      <section className="space-y-1.5 print-break-inside-avoid">
        <h3 className="text-[14px] font-bold text-slate-900">Refleksi Singkat Peserta Didik</h3>
        <NumberedList items={item.refleksiSingkat} style="number" className="text-[12.5px] text-slate-700" />
      </section>
    </div>
  );
}

export function LKPDView({ masterData, onGenerateDoc, isGeneratingDoc }: DocProps) {
  const sheetRef = useRef<HTMLDivElement>(null);
  const [selectedIndex, setSelectedIndex] = useState<'all' | number>('all');
  const { identity, tpList, generatedDocs, masterVersion } = masterData;
  const entry = generatedDocs.lkpd;
  const doc: LKPDContent | undefined = entry?.data;
  const isOutOfSync = Boolean(entry && entry.meta.syncedVersion < masterVersion);
  const activeTPs = tpList.filter((t) => t.semester === identity.semester);

  const plannedTopics = parsePokokBahasanList(
    identity.pokokBahasan,
    activeTPs.map((t) => t.materiPokok),
    3
  );

  const lkpdList: LKPDItem[] = doc
    ? doc.daftarLKPD?.length
      ? doc.daftarLKPD.slice(0, 3)
      : [
          {
            nomorLKPD: 1,
            pokokBahasan: plannedTopics[0] || doc.judulLKPD,
            kodeTP: activeTPs[0]?.kode || '-',
            judulLKPD: doc.judulLKPD,
            subjudul: doc.subjudul,
            alokasiWaktu: `${identity.jpPerMinggu} JP × ${identity.menitPerJP} menit`,
            petunjukBelajar: doc.petunjukBelajar,
            alatDanBahan: doc.alatDanBahan,
            sumberBelajar: doc.sumberBelajar,
            aktivitas: doc.aktivitas,
            pertanyaanDiskusi: doc.pertanyaanDiskusi,
            panduanKesimpulan: doc.panduanKesimpulan,
            refleksiSingkat: doc.refleksiSingkat,
          },
        ]
    : [];

  const safeSelectedIndex =
    typeof selectedIndex === 'number' && selectedIndex >= lkpdList.length ? 'all' : selectedIndex;
  const visibleSheets =
    safeSelectedIndex === 'all' ? lkpdList : [lkpdList[safeSelectedIndex]];

  const exportFileSuffix =
    safeSelectedIndex === 'all' ? 'LKPD_SEMUA' : `LKPD_${safeSelectedIndex + 1}`;

  return (
    <div className="max-w-5xl mx-auto">
      <DocumentToolbar
        title="Lembar Kerja Peserta Didik (LKPD)"
        docNumber="07"
        onPrint={() => window.print()}
        onExportWord={() =>
          exportElementToWord(
            sheetRef.current,
            safeSelectedIndex === 'all'
              ? `Paket LKPD (${lkpdList.length} Lembar)`
              : `LKPD ${safeSelectedIndex + 1} - ${lkpdList[safeSelectedIndex].pokokBahasan}`,
            identity,
            exportFileSuffix
          )
        }
        onCopy={() => copyElementText(sheetRef.current)}
        onGenerate={(opts) => {
          setSelectedIndex('all');
          return onGenerateDoc('lkpd', opts);
        }}
        isGenerating={isGeneratingDoc === 'lkpd'}
        hasGeneratedContent={Boolean(doc)}
        isOutOfSync={isOutOfSync}
        generatedAt={entry?.meta.generatedAt}
        tpOptions={activeTPs}
        allowTpFilter
      />

      {plannedTopics.length > 0 && (
        <div className="no-print mb-4 rounded-md border border-slate-200 bg-slate-50 px-4 py-3 text-[12.5px] text-slate-700">
          <p className="font-semibold text-slate-900 mb-1">
            Target LKPD Terpisah ({plannedTopics.length} pokok bahasan — maksimal 3 LKPD):
          </p>
          <NumberedList items={plannedTopics} style="number" className="text-[12px] text-slate-700" />
          {doc && lkpdList.length < plannedTopics.length && (
            <p className="mt-2 text-[12px] font-medium text-amber-800 bg-amber-50 border border-amber-200 rounded px-3 py-1.5">
              Saat ini baru tersimpan {lkpdList.length} LKPD dari hasil sebelumnya. Klik tombol <strong>Buat Ulang AI</strong> di kanan atas untuk membuat sekaligus <strong>{plannedTopics.length} LKPD terpisah</strong>, atau klik <strong>Opsi AI</strong> lalu pilih 1 TP saja jika hanya ingin membuat 1 LKPD tertentu.
            </p>
          )}
          {doc && lkpdList.length >= plannedTopics.length && lkpdList.length > 1 && (
            <p className="mt-2 text-[12px] text-slate-600">
              Menampilkan <strong>{lkpdList.length} LKPD terpisah</strong> — masing-masing dilengkapi Kop Surat dan kotak identitas peserta didik sesuai pokok bahasannya.
            </p>
          )}
        </div>
      )}

      {!doc ? (
        <EmptyAIState
          title="LKPD belum disusun"
          description={`AI akan membuat ${Math.max(plannedTopics.length, 1)} LKPD terpisah (1 LKPD per pokok bahasan, maksimal 3 LKPD) siap cetak lengkap dengan Kop Surat, kolom identitas siswa, petunjuk belajar, alat & bahan, tabel pengamatan, pertanyaan diskusi, dan kesimpulan.`}
          onGenerate={() => onGenerateDoc('lkpd')}
          isGenerating={isGeneratingDoc === 'lkpd'}
        />
      ) : (
        <>
          {lkpdList.length > 1 && (
            <div className="no-print mb-4 flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => setSelectedIndex('all')}
                className={`px-3.5 py-2 text-[12px] font-semibold rounded-md border transition-colors ${
                  safeSelectedIndex === 'all'
                    ? 'bg-[#1E3A5F] text-white border-[#1E3A5F]'
                    : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
                }`}
              >
                Semua ({lkpdList.length} LKPD)
              </button>
              {lkpdList.map((item, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => setSelectedIndex(idx)}
                  className={`px-3.5 py-2 text-[12px] font-semibold rounded-md border transition-colors max-w-[280px] truncate ${
                    safeSelectedIndex === idx
                      ? 'bg-[#1E3A5F] text-white border-[#1E3A5F]'
                      : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
                  }`}
                  title={`LKPD ${item.nomorLKPD || idx + 1}: ${item.pokokBahasan}`}
                >
                  LKPD {item.nomorLKPD || idx + 1}: {item.pokokBahasan}
                </button>
              ))}
            </div>
          )}

          <div ref={sheetRef} className="print-document-sheet">
            {visibleSheets.map((item, idx) => {
              const displayIdx = safeSelectedIndex === 'all' ? idx : safeSelectedIndex;
              return (
                <div key={item.nomorLKPD || displayIdx}>
                  {safeSelectedIndex === 'all' && lkpdList.length > 1 && (
                    <div
                      className={`no-print flex items-center justify-between px-3 py-1.5 mb-2 rounded-md bg-slate-100 border border-slate-200 text-[12px] font-semibold text-slate-700 ${
                        idx > 0 ? 'mt-8' : ''
                      }`}
                    >
                      <span>
                        Lembar {displayIdx + 1} dari {lkpdList.length} — LKPD {item.nomorLKPD || displayIdx + 1}: {formatMathText(item.pokokBahasan)}
                      </span>
                      <span className="font-mono text-[11px] font-normal text-slate-500">
                        {item.kodeTP || '-'}
                      </span>
                    </div>
                  )}
                  <LKPDSheet
                    item={item}
                    index={displayIdx}
                    total={lkpdList.length}
                    identity={identity}
                    pageBreakBefore={safeSelectedIndex === 'all' && idx > 0}
                  />
                </div>
              );
            })}
          </div>
        </>
      )}
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* 8. MEDIA PEMBELAJARAN                                                      */
/* -------------------------------------------------------------------------- */
export function MediaView({ masterData, onGenerateDoc, isGeneratingDoc }: DocProps) {
  const sheetRef = useRef<HTMLDivElement>(null);
  const { identity, tpList, generatedDocs, masterVersion } = masterData;
  const entry = generatedDocs.media;
  const doc: MediaPembelajaranContent | undefined = entry?.data;
  const isOutOfSync = Boolean(entry && entry.meta.syncedVersion < masterVersion);
  const activeTPs = tpList.filter((t) => t.semester === identity.semester);

  return (
    <div className="max-w-5xl mx-auto">
      <DocumentToolbar
        title="Rancangan Media Pembelajaran & Draf Slide"
        docNumber="08"
        onPrint={() => window.print()}
        onExportWord={() =>
          exportElementToWord(sheetRef.current, 'Media Pembelajaran', identity, 'MEDIA_PEMBELAJARAN')
        }
        onCopy={() => copyElementText(sheetRef.current)}
        onGenerate={(opts) => onGenerateDoc('media', opts)}
        isGenerating={isGeneratingDoc === 'media'}
        hasGeneratedContent={Boolean(doc)}
        isOutOfSync={isOutOfSync}
        generatedAt={entry?.meta.generatedAt}
        tpOptions={activeTPs}
        allowTpFilter
      />

      {!doc ? (
        <EmptyAIState
          title="Rancangan Media Pembelajaran belum disusun"
          description="AI akan menyesuaikan rekomendasi media visual, digital, maupun benda konkret dengan sarana prasarana sekolah Anda, dilengkapi draf struktur slide presentasi siap dipakai di kelas."
          onGenerate={() => onGenerateDoc('media')}
          isGenerating={isGeneratingDoc === 'media'}
        />
      ) : (
        <div
          ref={sheetRef}
          className="print-document-sheet bg-white border border-slate-200 rounded-md p-6 lg:p-10 space-y-6 text-[13px] text-slate-800"
        >
          <DocumentHeader
            title="RANCANGAN MEDIA PEMBELAJARAN"
            subtitle={doc.judulPaketMedia}
            identity={identity}
          />

          <section className="space-y-1.5 print-break-inside-avoid">
            <h3 className="text-[14.5px] font-bold text-slate-900">A. Prinsip Pemilihan Media</h3>
            <p className="text-slate-700 leading-relaxed">{doc.prinsipPemilihan}</p>
          </section>

          <section className="space-y-2">
            <h3 className="text-[14.5px] font-bold text-slate-900">B. Daftar Media Pembelajaran</h3>
            <div className="overflow-x-auto">
              <table className="w-full border-collapse border border-slate-300 text-[12px]">
                <thead>
                  <tr className="bg-slate-100 text-slate-900">
                    <th className="border border-slate-300 px-3 py-2 text-left">Media & Jenis</th>
                    <th className="border border-slate-300 px-3 py-2 text-left w-20">Kode TP</th>
                    <th className="border border-slate-300 px-3 py-2 text-left">Kesesuaian Sarpras</th>
                    <th className="border border-slate-300 px-3 py-2 text-left">Tujuan & Langkah Penggunaan</th>
                  </tr>
                </thead>
                <tbody>
                  {doc.daftarMedia.map((m, i) => (
                    <tr key={i} className="align-top">
                      <td className="border border-slate-300 px-3 py-2">
                        <p className="font-semibold text-slate-900">{m.namaMedia}</p>
                        <p className="text-[11px] text-slate-500 mt-0.5">{m.jenis}</p>
                      </td>
                      <td className="border border-slate-300 px-3 py-2 font-mono tabular-nums">
                        {m.kodeTP}
                      </td>
                      <td className="border border-slate-300 px-3 py-2 text-slate-700">
                        {m.kesesuaianSarpras}
                      </td>
                      <td className="border border-slate-300 px-3 py-2 text-slate-700 space-y-1">
                        <p><strong>Tujuan:</strong> {m.tujuanPenggunaan}</p>
                        <p><strong>Langkah:</strong> {m.langkahPenggunaan}</p>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          <section className="space-y-3">
            <h3 className="text-[14.5px] font-bold text-slate-900">C. Rancangan Slide Presentasi Guru</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {doc.rancanganSlide.map((slide) => (
                <div
                  key={slide.slideKe}
                  className="border border-slate-300 rounded-md p-4 space-y-2 print-break-inside-avoid"
                >
                  <div className="flex items-baseline justify-between gap-2 pb-1.5 border-b border-slate-200">
                    <h4 className="font-bold text-slate-900">{slide.judulSlide}</h4>
                    <span className="font-mono tabular-nums text-[11px] text-slate-500 shrink-0">
                      Slide {slide.slideKe}
                    </span>
                  </div>
                  <NumberedList items={slide.poinUtama} style="bullet" className="text-[12.5px] text-slate-700" />
                  <p className="text-[11.5px] text-slate-600 pt-1.5 border-t border-slate-100">
                    <strong>Saran visual:</strong> {slide.visualSaran}
                  </p>
                  <p className="text-[11.5px] text-slate-500">
                    <strong>Catatan penyampaian:</strong> {slide.catatanGuru}
                  </p>
                </div>
              ))}
            </div>
          </section>

          <section className="p-4 bg-slate-50 border border-slate-200 rounded-md print-break-inside-avoid">
            <h3 className="font-bold text-slate-900 mb-1">D. Alternatif Luring (Tanpa Listrik / Internet)</h3>
            <p className="text-slate-700">{doc.alternatifLuring}</p>
          </section>

          <DocumentSignature identity={identity} />
        </div>
      )}
    </div>
  );
}
