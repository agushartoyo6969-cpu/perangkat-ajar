import { useState } from 'react';
import { Check, Copy, Download, Printer, RefreshCw, SlidersHorizontal, Sparkles } from 'lucide-react';
import type { TujuanPembelajaran } from '../types/learning';

interface DocumentToolbarProps {
  title: string;
  docNumber: string;
  onPrint: () => void;
  onExportWord: () => void;
  onCopy: () => Promise<boolean>;
  onGenerate?: (options: { selectedTpIds?: string[]; customInstruction?: string }) => void;
  isGenerating?: boolean;
  hasGeneratedContent?: boolean;
  isOutOfSync?: boolean;
  generatedAt?: string;
  tpOptions?: TujuanPembelajaran[];
  allowTpFilter?: boolean;
}

export function DocumentToolbar({
  title,
  docNumber,
  onPrint,
  onExportWord,
  onCopy,
  onGenerate,
  isGenerating = false,
  hasGeneratedContent = false,
  isOutOfSync = false,
  generatedAt,
  tpOptions = [],
  allowTpFilter = false,
}: DocumentToolbarProps) {
  const [copied, setCopied] = useState(false);
  const [showOptions, setShowOptions] = useState(false);
  const [selectedTpIds, setSelectedTpIds] = useState<string[]>([]);
  const [customInstruction, setCustomInstruction] = useState('');

  const handleCopyClick = async () => {
    const ok = await onCopy();
    if (ok) {
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    }
  };

  const toggleTp = (id: string) => {
    setSelectedTpIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const triggerGenerate = () => {
    if (!onGenerate) return;
    onGenerate({
      selectedTpIds: selectedTpIds.length > 0 ? selectedTpIds : undefined,
      customInstruction: customInstruction.trim() || undefined,
    });
    setShowOptions(false);
  };

  return (
    <div className="no-print mb-5 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-200">
        <div className="min-w-0">
          <p className="text-[12px] text-slate-500">
            Perangkat Pembelajaran {docNumber}
            {generatedAt ? ` · Diperbarui ${new Date(generatedAt).toLocaleString('id-ID', { dateStyle: 'medium', timeStyle: 'short' })}` : ''}
          </p>
          <h1 className="text-[20px] font-bold text-slate-900 tracking-tight truncate">
            {title}
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {onGenerate && (
            <>
              <button
                type="button"
                onClick={() => setShowOptions((prev) => !prev)}
                className="inline-flex items-center gap-1.5 px-3 py-2 text-[12.5px] font-medium text-slate-700 bg-white border border-slate-300 rounded-md hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0"
              >
                <SlidersHorizontal className="w-3.5 h-3.5" />
                Opsi AI
              </button>
              <button
                type="button"
                onClick={triggerGenerate}
                disabled={isGenerating}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-[12.5px] font-semibold text-white bg-[#1E3A5F] rounded-md hover:bg-[#162C49] disabled:opacity-60 transition-colors whitespace-nowrap shrink-0"
              >
                {isGenerating ? (
                  <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Sparkles className="w-3.5 h-3.5" />
                )}
                {isGenerating
                  ? 'Menyusun...'
                  : isOutOfSync
                  ? 'Perbarui Otomatis'
                  : hasGeneratedContent
                  ? 'Buat Ulang AI'
                  : 'Susun dengan AI'}
              </button>
            </>
          )}

          <button
            type="button"
            onClick={handleCopyClick}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-[12.5px] font-medium text-slate-700 bg-white border border-slate-300 rounded-md hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0"
          >
            {copied ? <Check className="w-3.5 h-3.5 text-emerald-700" /> : <Copy className="w-3.5 h-3.5" />}
            {copied ? 'Disalin' : 'Salin'}
          </button>

          <button
            type="button"
            onClick={onExportWord}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-[12.5px] font-medium text-slate-700 bg-white border border-slate-300 rounded-md hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0"
          >
            <Download className="w-3.5 h-3.5" />
            Word (.doc)
          </button>

          <button
            type="button"
            onClick={onPrint}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-[12.5px] font-medium text-slate-900 bg-slate-100 border border-slate-300 rounded-md hover:bg-slate-200 transition-colors whitespace-nowrap shrink-0"
          >
            <Printer className="w-3.5 h-3.5" />
            Cetak / PDF
          </button>
        </div>
      </div>

      {isOutOfSync && (
        <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-2.5 bg-amber-50 border border-amber-200 rounded-md text-[12.5px] text-amber-900">
          <span>
            <strong>Perlu Sinkronisasi:</strong> Data Identitas, CP, atau TP pada Master Learning Data telah diperbarui setelah dokumen ini terakhir disusun. Header dan tanda tangan sudah otomatis mutakhir; klik <em>Perbarui Otomatis</em> untuk menyelaraskan isi dokumen.
          </span>
          {onGenerate && (
            <button
              type="button"
              onClick={triggerGenerate}
              disabled={isGenerating}
              className="px-3 py-1.5 text-[12px] font-semibold bg-amber-700 text-white rounded-md hover:bg-amber-800 whitespace-nowrap shrink-0"
            >
              Sinkronkan Sekarang
            </button>
          )}
        </div>
      )}

      {showOptions && onGenerate && (
        <div className="p-4 bg-white border border-slate-200 rounded-md space-y-3">
          {allowTpFilter && tpOptions.length > 0 && (
            <div>
              <p className="text-[12px] font-semibold text-slate-800 mb-1.5">
                Fokus Tujuan Pembelajaran (opsional — kosongkan untuk seluruh TP semester aktif)
              </p>
              <div className="flex flex-wrap gap-2">
                {tpOptions.map((tp) => {
                  const selected = selectedTpIds.includes(tp.id);
                  return (
                    <button
                      key={tp.id}
                      type="button"
                      onClick={() => toggleTp(tp.id)}
                      className={`px-2.5 py-1 text-[12px] rounded-md border transition-colors text-left ${
                        selected
                          ? 'bg-[#1E3A5F] text-white border-[#1E3A5F]'
                          : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                      }`}
                    >
                      {tp.kode} — {tp.materiPokok}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          <div>
            <label className="block text-[12px] font-semibold text-slate-800 mb-1">
              Arahan Tambahan untuk AI (opsional)
            </label>
            <input
              type="text"
              value={customInstruction}
              onChange={(e) => setCustomInstruction(e.target.value)}
              placeholder="Contoh: Gunakan model Problem Based Learning, tambahkan contoh kontekstual daerah pesisir, atau tingkat kesulitan HOTS..."
              className="w-full px-3 py-2 text-[13px] border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-[#1E3A5F]"
            />
          </div>

          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowOptions(false)}
              className="px-3 py-1.5 text-[12px] font-medium text-slate-600 hover:text-slate-900"
            >
              Tutup
            </button>
            <button
              type="button"
              onClick={triggerGenerate}
              disabled={isGenerating}
              className="px-3.5 py-1.5 text-[12px] font-semibold bg-[#1E3A5F] text-white rounded-md hover:bg-[#162C49]"
            >
              Terapkan & Susun Dokumen
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
