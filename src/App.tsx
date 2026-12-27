import { useEffect, useState } from 'react';
import { Menu, RefreshCw, Sparkles, X } from 'lucide-react';
import {
  buildBalancedPromesSchedule,
  createStarterMasterData,
} from './data/curriculumDefaults';
import {
  DOC_MENU_ITEMS,
  type CPData,
  type DocumentType,
  type JurnalEntry,
  type MasterLearningData,
  type PromesSchedule,
  type TeacherIdentity,
  type TujuanPembelajaran,
  type ViewRoute,
} from './types/learning';
import {
  generateDocumentAI,
  generateMasterPlanAI,
  verifyCPReferenceAI,
} from './services/aiService';
import { exportMasterBackupJSON } from './utils/exportUtils';
import { Sidebar } from './components/Sidebar';
import { OverviewHub } from './components/OverviewHub';
import { IdentityForm } from './components/IdentityForm';
import {
  ATPView,
  CPView,
  PromesView,
  ProtaView,
} from './components/documents/CorePlanningViews';
import {
  BahanAjarView,
  LKPDView,
  MediaView,
  ModulAjarView,
} from './components/documents/InstructionalViews';
import {
  AsesmenView,
  JurnalView,
  RemedialView,
  RubrikView,
} from './components/documents/AssessmentViews';

const STORAGE_KEY = 'smart_teacher_ai_master_v1';

interface ToastState {
  type: 'success' | 'error' | 'info';
  message: string;
}

function loadInitialData(): MasterLearningData {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as MasterLearningData;
      if (parsed?.identity && Array.isArray(parsed?.tpList) && parsed?.cp) {
        return parsed;
      }
    }
  } catch {
    // Abaikan data rusak dan muat templat awal
  }
  return createStarterMasterData();
}

export default function App() {
  const [masterData, setMasterData] = useState<MasterLearningData>(loadInitialData);
  const [activeRoute, setActiveRoute] = useState<ViewRoute>('overview');
  const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState(false);
  const [isGeneratingMaster, setIsGeneratingMaster] = useState(false);
  const [isVerifyingCP, setIsVerifyingCP] = useState(false);
  const [isGeneratingDoc, setIsGeneratingDoc] = useState<DocumentType | null>(null);
  const [toast, setToast] = useState<ToastState | null>(null);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(masterData));
    } catch {
      // Penyimpanan penuh atau tidak tersedia
    }
  }, [masterData]);

  const showToast = (type: ToastState['type'], message: string) => {
    setToast({ type, message });
    window.setTimeout(() => {
      setToast((prev) => (prev?.message === message ? null : prev));
    }, 5500);
  };

  const handleSaveIdentity = (updated: TeacherIdentity) => {
    setMasterData((prev) => {
      const curriculumChanged =
        prev.identity.jenjang !== updated.jenjang ||
        prev.identity.fase !== updated.fase ||
        prev.identity.kelas !== updated.kelas ||
        prev.identity.mataPelajaran !== updated.mataPelajaran ||
        prev.identity.semester !== updated.semester ||
        prev.identity.tahunAjaran !== updated.tahunAjaran ||
        prev.identity.pokokBahasan !== updated.pokokBahasan ||
        prev.identity.jpPerMinggu !== updated.jpPerMinggu ||
        prev.identity.jumlahMingguEfektif !== updated.jumlahMingguEfektif;

      const nextPromes =
        curriculumChanged
          ? buildBalancedPromesSchedule(
              prev.tpList,
              updated.semester,
              updated.jpPerMinggu,
              updated.jumlahMingguEfektif
            )
          : prev.promesSchedule;

      return {
        ...prev,
        identity: updated,
        identitySaved: true,
        masterVersion: curriculumChanged ? prev.masterVersion + 1 : prev.masterVersion,
        lastUpdated: new Date().toISOString(),
        promesSchedule: nextPromes,
      };
    });
    showToast('success', 'Identitas disimpan dan langsung diterapkan ke seluruh 12 perangkat.');
  };

  const handleGenerateMasterPlan = async (overrideIdentity?: TeacherIdentity) => {
    const targetIdentity = overrideIdentity || masterData.identity;
    if (!targetIdentity.mataPelajaran.trim()) {
      setActiveRoute('identitas');
      showToast('error', 'Harap isi Mata Pelajaran pada formulir Identitas terlebih dahulu.');
      return;
    }

    setIsGeneratingMaster(true);
    try {
      const result = await generateMasterPlanAI(targetIdentity);
      setMasterData((prev) => {
        const nextVersion = prev.masterVersion + 1;
        const balancedPromes = buildBalancedPromesSchedule(
          result.tpList,
          targetIdentity.semester,
          targetIdentity.jpPerMinggu,
          targetIdentity.jumlahMingguEfektif
        );
        return {
          ...prev,
          identity: targetIdentity,
          identitySaved: true,
          masterVersion: nextVersion,
          lastUpdated: new Date().toISOString(),
          cp: result.cp,
          tpList: result.tpList,
          promesSchedule: balancedPromes,
        };
      });
      showToast(
        'success',
        'Basis Data Pembelajaran Utama (CP, TP, ATP, Prota, Promes) berhasil disusun oleh AI. Mohon periksa & konfirmasi CP.'
      );
      setActiveRoute('cp');
    } catch (err: any) {
      showToast('error', err?.message || 'Gagal menyusun Basis Data Pembelajaran dengan AI.');
    } finally {
      setIsGeneratingMaster(false);
    }
  };

  const handleVerifyCPOnline = async () => {
    setIsVerifyingCP(true);
    try {
      const verifiedCP = await verifyCPReferenceAI(masterData.identity);
      setMasterData((prev) => ({
        ...prev,
        cp: verifiedCP,
        masterVersion: prev.masterVersion + 1,
        lastUpdated: new Date().toISOString(),
      }));
      showToast(
        'success',
        verifiedCP.statusVerifikasi === 'referensi_terverifikasi'
          ? `CP resmi berhasil diambil dari ${verifiedCP.sumberReferensi}. Mohon periksa lalu klik Konfirmasi CP.`
          : 'Teks resmi verbatim tidak ditemukan untuk mata pelajaran ini. Hasil ditandai sebagai Rancangan AI.'
      );
    } catch (err: any) {
      showToast('error', err?.message || 'Gagal mencari referensi CP.');
    } finally {
      setIsVerifyingCP(false);
    }
  };

  const handleUpdateCP = (updatedCP: CPData) => {
    setMasterData((prev) => ({
      ...prev,
      cp: updatedCP,
      masterVersion: prev.masterVersion + 1,
      lastUpdated: new Date().toISOString(),
    }));
  };

  const handleUpdateTPList = (updatedTPs: TujuanPembelajaran[]) => {
    setMasterData((prev) => ({
      ...prev,
      tpList: updatedTPs,
      promesSchedule: buildBalancedPromesSchedule(
        updatedTPs,
        prev.identity.semester,
        prev.identity.jpPerMinggu,
        prev.identity.jumlahMingguEfektif
      ),
      masterVersion: prev.masterVersion + 1,
      lastUpdated: new Date().toISOString(),
    }));
  };

  const handleUpdatePromes = (schedule: PromesSchedule) => {
    setMasterData((prev) => ({
      ...prev,
      promesSchedule: schedule,
      lastUpdated: new Date().toISOString(),
    }));
  };

  const handleAutoBalancePromes = () => {
    setMasterData((prev) => ({
      ...prev,
      promesSchedule: buildBalancedPromesSchedule(
        prev.tpList,
        prev.identity.semester,
        prev.identity.jpPerMinggu,
        prev.identity.jumlahMingguEfektif
      ),
      lastUpdated: new Date().toISOString(),
    }));
    showToast('info', 'Distribusi Promes telah diselaraskan ulang dengan Prota dan minggu efektif.');
  };

  const handleUpdateJurnal = (entries: JurnalEntry[]) => {
    setMasterData((prev) => ({
      ...prev,
      jurnalEntries: entries,
      lastUpdated: new Date().toISOString(),
    }));
  };

  const handleGenerateDoc = async (
    docType: DocumentType,
    options?: { selectedTpIds?: string[]; customInstruction?: string }
  ) => {
    setIsGeneratingDoc(docType);
    try {
      const content = await generateDocumentAI<any>({
        docType,
        masterData,
        selectedTpIds: options?.selectedTpIds,
        customInstruction: options?.customInstruction,
      });
      setMasterData((prev) => ({
        ...prev,
        generatedDocs: {
          ...prev.generatedDocs,
          [docType]: {
            meta: {
              generatedAt: new Date().toISOString(),
              syncedVersion: prev.masterVersion,
              selectedTpIds: options?.selectedTpIds,
              customInstruction: options?.customInstruction,
            },
            data: content,
          },
        },
        lastUpdated: new Date().toISOString(),
      }));
      const itemTitle = DOC_MENU_ITEMS.find((i) => i.id === docType)?.shortTitle || docType;
      showToast('success', `${itemTitle} berhasil disusun dan disinkronkan dengan data utama.`);
    } catch (err: any) {
      showToast('error', err?.message || 'Gagal menyusun dokumen dengan AI.');
    } finally {
      setIsGeneratingDoc(null);
    }
  };

  const handleImportBackup = (file: File) => {
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result || '')) as MasterLearningData;
        if (!parsed?.identity || !Array.isArray(parsed?.tpList) || !parsed?.cp) {
          throw new Error('Struktur berkas cadangan tidak valid.');
        }
        setMasterData(parsed);
        showToast('success', 'Data Master Pembelajaran berhasil dipulihkan dari berkas JSON.');
      } catch {
        showToast('error', 'Berkas JSON tidak valid atau rusak.');
      }
    };
    reader.readAsText(file);
  };

  const activeDocItem = DOC_MENU_ITEMS.find((i) => i.id === activeRoute);
  const breadcrumbTitle =
    activeRoute === 'overview'
      ? 'Ringkasan Data Utama'
      : activeRoute === 'identitas'
      ? 'Identitas Guru & Sekolah'
      : activeDocItem?.shortTitle || '';

  return (
    <div className="min-h-screen flex bg-[#F8FAFC] text-[#0F172A]">
      <Sidebar
        activeRoute={activeRoute}
        onSelectRoute={setActiveRoute}
        masterData={masterData}
        isOpenMobile={isMobileSidebarOpen}
        onCloseMobile={() => setIsMobileSidebarOpen(false)}
      />

      <div className="flex-1 flex flex-col min-w-0">
        {/* Compact Workspace Top Header */}
        <header className="no-print h-16 bg-white border-b border-slate-200 px-4 lg:px-8 flex items-center justify-between gap-4 sticky top-0 z-20 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setIsMobileSidebarOpen(true)}
              className="lg:hidden p-2 -ml-2 text-slate-600 hover:text-slate-900 rounded-md"
              aria-label="Buka menu navigasi"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="flex items-center gap-2 text-[13px] min-w-0 truncate">
              <span className="text-slate-500 hidden sm:inline whitespace-nowrap">
                Smart Teacher AI
              </span>
              <span className="text-slate-300 hidden sm:inline">/</span>
              <span className="font-semibold text-slate-900 truncate">{breadcrumbTitle}</span>
            </div>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <span className="hidden md:inline text-[12px] text-slate-500 whitespace-nowrap">
              {masterData.identity.jenjang} Kelas {masterData.identity.kelas} · Fase {masterData.identity.fase} · {masterData.identity.semester}
            </span>
            <button
              type="button"
              onClick={() => handleGenerateMasterPlan()}
              disabled={isGeneratingMaster}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-[12.5px] font-semibold text-white bg-[#1E3A5F] rounded-md hover:bg-[#162C49] disabled:opacity-60 transition-colors whitespace-nowrap shrink-0"
            >
              {isGeneratingMaster ? (
                <RefreshCw className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Sparkles className="w-3.5 h-3.5" />
              )}
              {isGeneratingMaster ? 'Memproses AI...' : 'Susun Data Utama'}
            </button>
          </div>
        </header>

        {/* Main Scrollable Viewport */}
        <main className="flex-1 p-4 sm:p-6 lg:p-8 print-full-width">
          {toast && (
            <div
              role="status"
              className={`no-print mb-5 max-w-6xl mx-auto px-4 py-3 rounded-md border text-[13px] flex items-center justify-between gap-3 ${
                toast.type === 'success'
                  ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                  : toast.type === 'error'
                  ? 'bg-red-50 border-red-200 text-red-900'
                  : 'bg-sky-50 border-sky-200 text-sky-900'
              }`}
            >
              <span>{toast.message}</span>
              <button
                type="button"
                onClick={() => setToast(null)}
                className="p-1 opacity-70 hover:opacity-100"
                aria-label="Tutup pemberitahuan"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          )}

          {activeRoute === 'overview' && (
            <OverviewHub
              masterData={masterData}
              onNavigate={setActiveRoute}
              onGenerateMasterPlan={() => handleGenerateMasterPlan()}
              onExportBackup={() => exportMasterBackupJSON(masterData)}
              onImportBackup={handleImportBackup}
              isGeneratingMaster={isGeneratingMaster}
            />
          )}

          {activeRoute === 'identitas' && (
            <IdentityForm
              identity={masterData.identity}
              identitySaved={masterData.identitySaved}
              onSaveIdentity={handleSaveIdentity}
              onGenerateMasterPlan={handleGenerateMasterPlan}
              isGeneratingMaster={isGeneratingMaster}
            />
          )}

          {activeRoute === 'prota' && (
            <ProtaView
              masterData={masterData}
              onGenerateDoc={handleGenerateDoc}
              isGeneratingDoc={isGeneratingDoc}
            />
          )}

          {activeRoute === 'promes' && (
            <PromesView
              masterData={masterData}
              onUpdatePromes={handleUpdatePromes}
              onAutoBalancePromes={handleAutoBalancePromes}
            />
          )}

          {activeRoute === 'cp' && (
            <CPView
              masterData={masterData}
              onUpdateCP={handleUpdateCP}
              onVerifyCPOnline={handleVerifyCPOnline}
              isVerifyingCP={isVerifyingCP}
            />
          )}

          {activeRoute === 'atp' && (
            <ATPView
              masterData={masterData}
              onUpdateTPList={handleUpdateTPList}
              onGoToCP={() => setActiveRoute('cp')}
            />
          )}

          {activeRoute === 'modul_ajar' && (
            <ModulAjarView
              masterData={masterData}
              onGenerateDoc={handleGenerateDoc}
              isGeneratingDoc={isGeneratingDoc}
            />
          )}

          {activeRoute === 'bahan_ajar' && (
            <BahanAjarView
              masterData={masterData}
              onGenerateDoc={handleGenerateDoc}
              isGeneratingDoc={isGeneratingDoc}
            />
          )}

          {activeRoute === 'lkpd' && (
            <LKPDView
              masterData={masterData}
              onGenerateDoc={handleGenerateDoc}
              isGeneratingDoc={isGeneratingDoc}
            />
          )}

          {activeRoute === 'media' && (
            <MediaView
              masterData={masterData}
              onGenerateDoc={handleGenerateDoc}
              isGeneratingDoc={isGeneratingDoc}
            />
          )}

          {activeRoute === 'asesmen' && (
            <AsesmenView
              masterData={masterData}
              onGenerateDoc={handleGenerateDoc}
              isGeneratingDoc={isGeneratingDoc}
            />
          )}

          {activeRoute === 'rubrik' && (
            <RubrikView
              masterData={masterData}
              onGenerateDoc={handleGenerateDoc}
              isGeneratingDoc={isGeneratingDoc}
            />
          )}

          {activeRoute === 'remedial' && (
            <RemedialView
              masterData={masterData}
              onGenerateDoc={handleGenerateDoc}
              isGeneratingDoc={isGeneratingDoc}
            />
          )}

          {activeRoute === 'jurnal' && (
            <JurnalView
              masterData={masterData}
              onUpdateJurnal={handleUpdateJurnal}
            />
          )}
        </main>
      </div>
    </div>
  );
}
