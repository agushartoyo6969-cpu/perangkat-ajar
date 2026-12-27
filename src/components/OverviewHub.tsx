import { ArrowRight, BookOpenCheck, Download, RefreshCw, Sparkles, Upload } from 'lucide-react';
import { useRef } from 'react';
import { DOC_MENU_ITEMS, type MasterLearningData, type ViewRoute } from '../types/learning';

interface OverviewHubProps {
  masterData: MasterLearningData;
  onNavigate: (route: ViewRoute) => void;
  onGenerateMasterPlan: () => Promise<void>;
  onExportBackup: () => void;
  onImportBackup: (file: File) => void;
  isGeneratingMaster: boolean;
}

export function OverviewHub({
  masterData,
  onNavigate,
  onGenerateMasterPlan,
  onExportBackup,
  onImportBackup,
  isGeneratingMaster,
}: OverviewHubProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);

  const ganjilJP = masterData.tpList
    .filter((t) => t.semester === 'Ganjil')
    .reduce((sum, t) => sum + t.alokasiJP, 0);
  const genapJP = masterData.tpList
    .filter((t) => t.semester === 'Genap')
    .reduce((sum, t) => sum + t.alokasiJP, 0);
  const generatedCount = Object.keys(masterData.generatedDocs).length;
  const totalDocsReady = 4 + (masterData.jurnalEntries.length > 0 ? 1 : 0) + generatedCount;

  const activeTargetJP =
    masterData.identity.jpPerMinggu * masterData.identity.jumlahMingguEfektif;

  return (
    <div className="max-w-6xl mx-auto space-y-10">
      {/* Hero Split — 2-column balanced layout */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch bg-white border border-slate-200 rounded-md overflow-hidden">
        <div className="lg:col-span-7 p-8 lg:p-10 flex flex-col justify-between gap-6">
          <div className="space-y-3">
            <p className="text-[12px] font-medium text-slate-500">
              Kurikulum Merdeka · SD, SMP, SMA, dan SMK · Pengembang: Agus Hartoyo, S.Pd.
            </p>
            <h1 className="text-[30px] lg:text-[36px] font-bold text-slate-900 leading-[1.15] tracking-tight text-balance">
              Perangkat pembelajaran terintegrasi dari satu data utama
            </h1>
            <p className="text-[15px] text-slate-600 leading-relaxed max-w-xl">
              Kelola identitas guru, Capaian Pembelajaran (CP), Tujuan Pembelajaran (TP), dan seluruh 12 dokumen ajar secara terhubung. Perubahan pada satu sumber otomatis memperbarui Prota, Promes, ATP, Modul Ajar, hingga instrumen asesmen.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={onGenerateMasterPlan}
              disabled={isGeneratingMaster}
              className="inline-flex items-center gap-2 px-5 py-2.5 text-[13.5px] font-semibold text-white bg-[#1E3A5F] rounded-md hover:bg-[#162C49] disabled:opacity-60 transition-colors whitespace-nowrap"
            >
              {isGeneratingMaster ? (
                <RefreshCw className="w-4 h-4 animate-spin" />
              ) : (
                <Sparkles className="w-4 h-4" />
              )}
              {isGeneratingMaster ? 'Menyusun Data Utama...' : 'Buat Perangkat Pembelajaran'}
            </button>

            <button
              type="button"
              onClick={() => onNavigate('identitas')}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 text-[13.5px] font-medium text-slate-800 bg-white border border-slate-300 rounded-md hover:bg-slate-50 transition-colors whitespace-nowrap"
            >
              Ubah Identitas Guru
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="lg:col-span-5 relative min-h-[240px] bg-slate-100">
          <img
            src="/src/assets/images/hero_teacher_workspace_1798348831858.jpg"
            alt="Meja kerja guru dengan map perangkat pembelajaran tersusun rapi"
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover"
          />
        </div>
      </section>

      {/* 4-column Master Learning Data Summary Strip */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200 rounded-md p-5">
          <p className="text-[12px] text-slate-500">Mata Pelajaran Aktif</p>
          <p className="mt-1.5 text-[17px] font-bold text-slate-900 truncate">
            {masterData.identity.mataPelajaran || 'Belum diatur'}
          </p>
          <p className="mt-1 text-[12px] text-slate-600">
            {masterData.identity.jenjang} · Kelas {masterData.identity.kelas} · Fase {masterData.identity.fase}
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-md p-5">
          <p className="text-[12px] text-slate-500">Beban Belajar Terjadwal</p>
          <p className="mt-1.5 text-[17px] font-bold font-mono tabular-nums text-slate-900">
            {ganjilJP + genapJP} JP / Tahun
          </p>
          <p className="mt-1 text-[12px] font-mono tabular-nums text-slate-600">
            Ganjil {ganjilJP} · Genap {genapJP} · Target {activeTargetJP} JP
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-md p-5">
          <p className="text-[12px] text-slate-500">Status Validasi CP</p>
          <p
            className={`mt-1.5 text-[17px] font-bold ${
              masterData.cp.teacherConfirmed ? 'text-emerald-800' : 'text-amber-800'
            }`}
          >
            {masterData.cp.teacherConfirmed ? 'Dikonfirmasi Guru' : 'Perlu Konfirmasi'}
          </p>
          <p className="mt-1 text-[12px] text-slate-600">
            {masterData.cp.elements.length} elemen · {masterData.tpList.length} rumusan TP
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-md p-5">
          <p className="text-[12px] text-slate-500">Kesiapan 12 Dokumen</p>
          <p className="mt-1.5 text-[17px] font-bold font-mono tabular-nums text-slate-900">
            {Math.min(totalDocsReady, 12)} / 12 Tersedia
          </p>
          <p className="mt-1 text-[12px] text-slate-600">
            Tahun Ajaran {masterData.identity.tahunAjaran}
          </p>
        </div>
      </section>

      {/* Peta Keterkaitan 12 Perangkat */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-end justify-between gap-4 border-b border-slate-200 pb-3">
          <div>
            <h2 className="text-[19px] font-bold text-slate-900">
              12 Perangkat Pembelajaran Terintegrasi
            </h2>
            <p className="text-[13px] text-slate-600 mt-0.5">
              Pilih menu mana saja untuk melihat, menyunting manual, menyusun dengan AI, mencetak PDF, atau mengunduh ke format Word (.doc).
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onExportBackup}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-[12px] font-medium text-slate-700 bg-white border border-slate-300 rounded-md hover:bg-slate-50 whitespace-nowrap"
            >
              <Download className="w-3.5 h-3.5" />
              Cadangkan JSON
            </button>
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-[12px] font-medium text-slate-700 bg-white border border-slate-300 rounded-md hover:bg-slate-50 whitespace-nowrap"
            >
              <Upload className="w-3.5 h-3.5" />
              Pulihkan JSON
            </button>
            <input
              ref={fileInputRef}
              type="file"
              accept="application/json"
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) onImportBackup(file);
                e.target.value = '';
              }}
            />
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {DOC_MENU_ITEMS.map((doc) => {
            let statusText = 'Belum dibuat AI';
            let statusTone = 'text-slate-500';
            if (doc.id === 'cp') {
              statusText = masterData.cp.teacherConfirmed
                ? 'Dikonfirmasi guru'
                : 'Rancangan AI — cek CP';
              statusTone = masterData.cp.teacherConfirmed ? 'text-emerald-700' : 'text-amber-700';
            } else if (doc.id === 'prota' || doc.id === 'promes' || doc.id === 'atp') {
              statusText = 'Otomatis tersinkronisasi';
              statusTone = 'text-emerald-700';
            } else if (doc.id === 'jurnal') {
              statusText = `${masterData.jurnalEntries.length} catatan tersimpan`;
              statusTone = 'text-slate-600';
            } else {
              const entry = masterData.generatedDocs[doc.id];
              if (entry) {
                if (entry.meta.syncedVersion < masterData.masterVersion) {
                  statusText = 'Perlu pembaruan sinkron';
                  statusTone = 'text-amber-700';
                } else {
                  statusText = 'Siap cetak & ekspor';
                  statusTone = 'text-emerald-700';
                }
              }
            }

            return (
              <button
                key={doc.id}
                type="button"
                onClick={() => onNavigate(doc.id)}
                className="group bg-white border border-slate-200 hover:border-[#1E3A5F] rounded-md p-5 text-left transition-colors flex flex-col justify-between gap-3"
              >
                <div>
                  <p className="text-[11.5px] text-slate-500 font-mono tabular-nums">
                    {doc.number} · {doc.group}
                  </p>
                  <h3 className="mt-1 text-[15px] font-semibold text-slate-900 group-hover:text-[#1E3A5F] transition-colors">
                    {doc.fullTitle}
                  </h3>
                  <p className="mt-1 text-[12.5px] text-slate-600 leading-relaxed">
                    {doc.description}
                  </p>
                </div>
                <div className="flex items-center justify-between pt-2 border-t border-slate-100 text-[12px]">
                  <span className={`font-medium ${statusTone}`}>{statusText}</span>
                  <ArrowRight className="w-3.5 h-3.5 text-slate-400 group-hover:text-[#1E3A5F] transition-colors" />
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Catatan Akademik & Penyimpanan */}
      <footer className="pt-4 pb-6 border-t border-slate-200 flex flex-wrap items-center justify-between gap-3 text-[12px] text-slate-500">
        <div className="flex items-center gap-2">
          <BookOpenCheck className="w-4 h-4 text-slate-400" />
          <span>
            SMART TEACHER AI — Pengembang: Agus Hartoyo, S.Pd. Seluruh data tersimpan otomatis di peramban ini (gunakan Cadangkan JSON untuk memindahkan arsip).
          </span>
        </div>
        <span>AI membantu merancang; guru tetap memverifikasi CP resmi sebelum digunakan.</span>
      </footer>
    </div>
  );
}
