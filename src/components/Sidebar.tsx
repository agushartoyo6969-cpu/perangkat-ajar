import { BookOpenCheck, FileText, LayoutDashboard, UserCheck, X } from 'lucide-react';
import { DOC_MENU_ITEMS, type DocumentType, type MasterLearningData, type ViewRoute } from '../types/learning';

interface SidebarProps {
  activeRoute: ViewRoute;
  onSelectRoute: (route: ViewRoute) => void;
  masterData: MasterLearningData;
  isOpenMobile: boolean;
  onCloseMobile: () => void;
}

const GROUPS: Array<'Perencanaan Kurikulum' | 'Pelaksanaan Pembelajaran' | 'Asesmen & Tindak Lanjut'> = [
  'Perencanaan Kurikulum',
  'Pelaksanaan Pembelajaran',
  'Asesmen & Tindak Lanjut',
];

function getDocStatusText(id: DocumentType, data: MasterLearningData): { label: string; tone: string } {
  if (id === 'cp') {
    return data.cp.teacherConfirmed
      ? { label: 'Dikonfirmasi', tone: 'text-emerald-700' }
      : { label: 'Perlu cek', tone: 'text-amber-700' };
  }
  if (id === 'prota' || id === 'promes' || id === 'atp') {
    return data.tpList.length > 0
      ? { label: 'Sinkron', tone: 'text-emerald-700' }
      : { label: 'Kosong', tone: 'text-slate-400' };
  }
  if (id === 'jurnal') {
    return { label: `${data.jurnalEntries.length} catatan`, tone: 'text-slate-500' };
  }
  const entry = data.generatedDocs[id];
  if (!entry) {
    return { label: 'Belum dibuat', tone: 'text-slate-400' };
  }
  if (entry.meta.syncedVersion < data.masterVersion) {
    return { label: 'Perlu update', tone: 'text-amber-700' };
  }
  return { label: 'Siap cetak', tone: 'text-emerald-700' };
}

export function Sidebar({
  activeRoute,
  onSelectRoute,
  masterData,
  isOpenMobile,
  onCloseMobile,
}: SidebarProps) {
  const handleSelect = (route: ViewRoute) => {
    onSelectRoute(route);
    onCloseMobile();
  };

  return (
    <>
      {isOpenMobile && (
        <div
          className="fixed inset-0 z-30 bg-slate-900/30 backdrop-blur-[1px] lg:hidden no-print"
          onClick={onCloseMobile}
          aria-hidden="true"
        />
      )}

      <aside
        className={`fixed inset-y-0 left-0 z-40 w-[272px] shrink-0 bg-white border-r border-slate-200 flex flex-col transition-transform duration-200 lg:static lg:translate-x-0 no-print ${
          isOpenMobile ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="h-16 px-5 border-b border-slate-200 flex items-center justify-between gap-2 shrink-0">
          <button
            type="button"
            onClick={() => handleSelect('overview')}
            className="flex items-center gap-2.5 text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1E3A5F] rounded-md"
          >
            <span className="w-8 h-8 rounded-md bg-[#1E3A5F] text-white flex items-center justify-center shrink-0">
              <BookOpenCheck className="w-4 h-4" />
            </span>
            <span className="font-bold text-[15px] tracking-tight text-slate-900 whitespace-nowrap">
              Smart Teacher AI
            </span>
          </button>
          <button
            type="button"
            onClick={onCloseMobile}
            className="lg:hidden p-1.5 text-slate-500 hover:text-slate-900 rounded-md"
            aria-label="Tutup menu"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-5">
          <div className="space-y-0.5">
            <button
              type="button"
              onClick={() => handleSelect('overview')}
              className={`w-full flex items-center gap-2.5 px-3 py-2 text-[13px] font-medium rounded-md transition-colors text-left ${
                activeRoute === 'overview'
                  ? 'bg-[#1E3A5F] text-white'
                  : 'text-slate-700 hover:bg-slate-100 hover:text-slate-900'
              }`}
            >
              <LayoutDashboard className="w-4 h-4 shrink-0" />
              <span className="truncate">Ringkasan Data Utama</span>
            </button>

            <button
              type="button"
              onClick={() => handleSelect('identitas')}
              className={`w-full flex items-center justify-between gap-2 px-3 py-2 text-[13px] font-medium rounded-md transition-colors text-left ${
                activeRoute === 'identitas'
                  ? 'bg-[#1E3A5F] text-white'
                  : 'text-slate-700 hover:bg-slate-100 hover:text-slate-900'
              }`}
            >
              <span className="flex items-center gap-2.5 min-w-0">
                <UserCheck className="w-4 h-4 shrink-0" />
                <span className="truncate">Identitas Guru & Sekolah</span>
              </span>
              <span
                className={`text-[11px] font-normal shrink-0 ${
                  activeRoute === 'identitas'
                    ? 'text-slate-200'
                    : masterData.identitySaved
                    ? 'text-emerald-700'
                    : 'text-amber-700'
                }`}
              >
                {masterData.identitySaved ? 'Tersimpan' : 'Draf'}
              </span>
            </button>
          </div>

          {GROUPS.map((group) => {
            const items = DOC_MENU_ITEMS.filter((item) => item.group === group);
            return (
              <div key={group}>
                <div className="px-3 mb-1.5 text-[11px] font-semibold tracking-wide text-slate-500">
                  {group}
                </div>
                <div className="space-y-0.5">
                  {items.map((item) => {
                    const active = activeRoute === item.id;
                    const status = getDocStatusText(item.id, masterData);
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => handleSelect(item.id)}
                        className={`w-full flex items-start justify-between gap-2 px-3 py-2 rounded-md text-left transition-colors ${
                          active
                            ? 'bg-[#1E3A5F] text-white'
                            : 'text-slate-700 hover:bg-slate-100 hover:text-slate-900'
                        }`}
                      >
                        <span className="flex items-baseline gap-2 min-w-0">
                          <span
                            className={`font-mono tabular-nums text-[11px] shrink-0 ${
                              active ? 'text-slate-300' : 'text-slate-400'
                            }`}
                          >
                            {item.number}.
                          </span>
                          <span className="text-[12.5px] font-medium truncate">
                            {item.shortTitle}
                          </span>
                        </span>
                        <span
                          className={`text-[10.5px] shrink-0 whitespace-nowrap mt-0.5 ${
                            active ? 'text-slate-200' : status.tone
                          }`}
                        >
                          {status.label}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </nav>

        <div className="p-4 border-t border-slate-200 bg-slate-50/70 shrink-0">
          <div className="flex items-start gap-2">
            <FileText className="w-3.5 h-3.5 text-slate-500 mt-0.5 shrink-0" />
            <div className="min-w-0 text-[11px] leading-relaxed text-slate-600">
              <p className="font-semibold text-slate-800 truncate">
                {masterData.identity.namaSekolah || 'Belum ada nama sekolah'}
              </p>
              <p className="truncate">
                {masterData.identity.mataPelajaran} · Kelas {masterData.identity.kelas} ({masterData.identity.semester})
              </p>
              <p className="mt-1.5 text-[10.5px] text-slate-500">
                Pengembang: Agus Hartoyo, S.Pd.
              </p>
            </div>
          </div>
        </div>
      </aside>
    </>
  );
}
