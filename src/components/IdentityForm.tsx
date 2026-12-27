import { useEffect, useState } from 'react';
import { Pencil, RotateCcw, Save, Sparkles } from 'lucide-react';
import {
  defaultMenitPerJP,
  EMPTY_IDENTITY,
  inferFase,
  JENJANG_KELAS_MAP,
  SUBJECT_SUGGESTIONS,
} from '../data/curriculumDefaults';
import type { Fase, Jenjang, Semester, TeacherIdentity } from '../types/learning';

interface IdentityFormProps {
  identity: TeacherIdentity;
  identitySaved: boolean;
  onSaveIdentity: (updated: TeacherIdentity) => void;
  onGenerateMasterPlan: (updated: TeacherIdentity) => Promise<void>;
  isGeneratingMaster: boolean;
}

export function IdentityForm({
  identity,
  identitySaved,
  onSaveIdentity,
  onGenerateMasterPlan,
  isGeneratingMaster,
}: IdentityFormProps) {
  const [form, setForm] = useState<TeacherIdentity>(identity);
  const [isEditing, setIsEditing] = useState(!identitySaved);
  const [feedback, setFeedback] = useState<string | null>(null);

  useEffect(() => {
    setForm(identity);
  }, [identity]);

  const updateField = <K extends keyof TeacherIdentity>(key: K, value: TeacherIdentity[K]) => {
    setForm((prev) => {
      const next = { ...prev, [key]: value };
      if (key === 'jenjang') {
        const jenjang = value as Jenjang;
        const allowedKelas = JENJANG_KELAS_MAP[jenjang];
        next.kelas = allowedKelas[0];
        next.fase = inferFase(jenjang, next.kelas);
        next.menitPerJP = defaultMenitPerJP(jenjang);
      }
      if (key === 'kelas') {
        next.fase = inferFase(next.jenjang, value as string);
      }
      return next;
    });
    setFeedback(null);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    onSaveIdentity(form);
    setIsEditing(false);
    setFeedback('Identitas guru dan sekolah telah disimpan serta otomatis diperbarui pada seluruh 12 perangkat pembelajaran.');
  };

  const handleReset = () => {
    setForm({ ...EMPTY_IDENTITY, mataPelajaran: '' });
    setIsEditing(true);
    setFeedback('Formulir telah dikosongkan. Silakan isi data baru lalu klik Simpan Identitas.');
  };

  const handleGenerate = async () => {
    if (!form.mataPelajaran.trim()) {
      setFeedback('Harap isi Mata Pelajaran terlebih dahulu sebelum membuat perangkat pembelajaran.');
      return;
    }
    onSaveIdentity(form);
    setIsEditing(false);
    await onGenerateMasterPlan(form);
  };

  const totalJPSemester = Math.max(Number(form.jpPerMinggu || 0), 0) * Math.max(Number(form.jumlahMingguEfektif || 0), 0);
  const disabled = !isEditing;

  const inputCls = `w-full px-3 py-2 text-[13.5px] border rounded-md transition-colors focus:outline-none focus:ring-2 focus:ring-[#1E3A5F] ${
    disabled
      ? 'bg-slate-50 border-slate-200 text-slate-700 cursor-default'
      : 'bg-white border-slate-300 text-slate-900'
  }`;

  return (
    <div className="max-w-5xl mx-auto">
      <div className="flex flex-wrap items-end justify-between gap-4 pb-5 border-b border-slate-200 mb-6">
        <div>
          <p className="text-[12px] text-slate-500">
            Basis Data Pembelajaran Utama · {identitySaved ? 'Tersimpan di perangkat lokal' : 'Belum disimpan'}
          </p>
          <h1 className="text-[24px] font-bold text-slate-900 tracking-tight mt-0.5">
            Formulir Identitas Guru dan Sekolah
          </h1>
          <p className="text-[13.5px] text-slate-600 mt-1 max-w-2xl">
            Setiap perubahan mata pelajaran, kelas, fase, semester, alokasi waktu, atau identitas pejabat akan langsung tersinkronisasi ke seluruh 12 perangkat pembelajaran.
          </p>
        </div>
        <div className="text-right font-mono tabular-nums text-[12px] text-slate-600">
          <div className="text-slate-500">Kapasitas Semester Aktif</div>
          <div className="text-[16px] font-semibold text-[#1E3A5F]">
            {totalJPSemester} JP · {form.jumlahMingguEfektif} minggu
          </div>
        </div>
      </div>

      {feedback && (
        <div className="mb-5 px-4 py-2.5 bg-emerald-50 border border-emerald-200 text-emerald-900 text-[13px] rounded-md">
          {feedback}
        </div>
      )}

      <form onSubmit={handleSave} className="space-y-8">
        {/* Bagian 1: Identitas Guru, Kepala Sekolah, dan Sekolah */}
        <section className="bg-white border border-slate-200 rounded-md p-6">
          <h2 className="text-[15px] font-semibold text-slate-900 mb-4 pb-2 border-b border-slate-100">
            1. Identitas Pendidik dan Satuan Pendidikan
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            <div>
              <label className="block text-[12px] font-medium text-slate-700 mb-1">1. Nama Guru *</label>
              <input
                type="text"
                required
                disabled={disabled}
                value={form.namaGuru}
                onChange={(e) => updateField('namaGuru', e.target.value)}
                placeholder="Nama lengkap beserta gelar"
                className={inputCls}
              />
            </div>
            <div>
              <label className="block text-[12px] font-medium text-slate-700 mb-1">2. NIP Guru</label>
              <input
                type="text"
                disabled={disabled}
                value={form.nipGuru}
                onChange={(e) => updateField('nipGuru', e.target.value)}
                placeholder="Contoh: 19860815 201001 1 012"
                className={`${inputCls} font-mono tabular-nums`}
              />
            </div>
            <div>
              <label className="block text-[12px] font-medium text-slate-700 mb-1">3. Pangkat / Golongan (opsional)</label>
              <input
                type="text"
                disabled={disabled}
                value={form.pangkatGolongan}
                onChange={(e) => updateField('pangkatGolongan', e.target.value)}
                placeholder="Contoh: Penata / IIIc"
                className={inputCls}
              />
            </div>

            <div>
              <label className="block text-[12px] font-medium text-slate-700 mb-1">4. Nama Kepala Sekolah *</label>
              <input
                type="text"
                required
                disabled={disabled}
                value={form.namaKepalaSekolah}
                onChange={(e) => updateField('namaKepalaSekolah', e.target.value)}
                placeholder="Nama lengkap beserta gelar"
                className={inputCls}
              />
            </div>
            <div>
              <label className="block text-[12px] font-medium text-slate-700 mb-1">5. NIP Kepala Sekolah</label>
              <input
                type="text"
                disabled={disabled}
                value={form.nipKepalaSekolah}
                onChange={(e) => updateField('nipKepalaSekolah', e.target.value)}
                placeholder="Contoh: 19700402 199512 1 004"
                className={`${inputCls} font-mono tabular-nums`}
              />
            </div>
            <div>
              <label className="block text-[12px] font-medium text-slate-700 mb-1">6. Nama Sekolah *</label>
              <input
                type="text"
                required
                disabled={disabled}
                value={form.namaSekolah}
                onChange={(e) => updateField('namaSekolah', e.target.value)}
                placeholder="Contoh: SMP Negeri 1 Nusantara"
                className={inputCls}
              />
            </div>

            <div>
              <label className="block text-[12px] font-medium text-slate-700 mb-1">7. NPSN Sekolah (opsional)</label>
              <input
                type="text"
                disabled={disabled}
                value={form.npsn}
                onChange={(e) => updateField('npsn', e.target.value)}
                placeholder="8 digit NPSN"
                className={`${inputCls} font-mono tabular-nums`}
              />
            </div>
            <div>
              <label className="block text-[12px] font-medium text-slate-700 mb-1">Kota Penetapan Dokumen</label>
              <input
                type="text"
                disabled={disabled}
                value={form.kotaPenetapan}
                onChange={(e) => updateField('kotaPenetapan', e.target.value)}
                placeholder="Contoh: Semarang"
                className={inputCls}
              />
            </div>
            <div>
              <label className="block text-[12px] font-medium text-slate-700 mb-1">Tanggal Penetapan Dokumen</label>
              <input
                type="date"
                disabled={disabled}
                value={form.tanggalPenetapan}
                onChange={(e) => updateField('tanggalPenetapan', e.target.value)}
                className={`${inputCls} font-mono tabular-nums`}
              />
            </div>
          </div>
        </section>

        {/* Bagian 2: Parameter Kurikulum & Alokasi Waktu */}
        <section className="bg-white border border-slate-200 rounded-md p-6">
          <h2 className="text-[15px] font-semibold text-slate-900 mb-4 pb-2 border-b border-slate-100">
            2. Parameter Kurikulum dan Alokasi Waktu
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            <div>
              <label className="block text-[12px] font-medium text-slate-700 mb-1">8. Jenjang Pendidikan *</label>
              <select
                disabled={disabled}
                value={form.jenjang}
                onChange={(e) => updateField('jenjang', e.target.value as Jenjang)}
                className={inputCls}
              >
                <option value="SD">SD</option>
                <option value="SMP">SMP</option>
                <option value="SMA">SMA</option>
                <option value="SMK">SMK</option>
              </select>
            </div>
            <div>
              <label className="block text-[12px] font-medium text-slate-700 mb-1">10. Kelas *</label>
              <select
                disabled={disabled}
                value={form.kelas}
                onChange={(e) => updateField('kelas', e.target.value)}
                className={inputCls}
              >
                {JENJANG_KELAS_MAP[form.jenjang].map((k) => (
                  <option key={k} value={k}>
                    Kelas {k}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-[12px] font-medium text-slate-700 mb-1">9. Fase Pembelajaran *</label>
              <select
                disabled={disabled}
                value={form.fase}
                onChange={(e) => updateField('fase', e.target.value as Fase)}
                className={inputCls}
              >
                {(['A', 'B', 'C', 'D', 'E', 'F'] as Fase[]).map((f) => (
                  <option key={f} value={f}>
                    Fase {f}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-[12px] font-medium text-slate-700 mb-1">12. Semester *</label>
              <select
                disabled={disabled}
                value={form.semester}
                onChange={(e) => updateField('semester', e.target.value as Semester)}
                className={inputCls}
              >
                <option value="Ganjil">Ganjil</option>
                <option value="Genap">Genap</option>
              </select>
            </div>

            <div className="md:col-span-2">
              <label className="block text-[12px] font-medium text-slate-700 mb-1">11. Mata Pelajaran *</label>
              <input
                type="text"
                list="daftar-mapel"
                required
                disabled={disabled}
                value={form.mataPelajaran}
                onChange={(e) => updateField('mataPelajaran', e.target.value)}
                placeholder="Pilih atau ketik nama mata pelajaran"
                className={inputCls}
              />
              <datalist id="daftar-mapel">
                {SUBJECT_SUGGESTIONS[form.jenjang].map((m) => (
                  <option key={m} value={m} />
                ))}
              </datalist>
            </div>
            <div>
              <label className="block text-[12px] font-medium text-slate-700 mb-1">13. Tahun Ajaran *</label>
              <input
                type="text"
                required
                disabled={disabled}
                value={form.tahunAjaran}
                onChange={(e) => updateField('tahunAjaran', e.target.value)}
                placeholder="2026/2027"
                className={`${inputCls} font-mono tabular-nums`}
              />
            </div>
            <div>
              <label className="block text-[12px] font-medium text-slate-700 mb-1">16. Jumlah Minggu Efektif *</label>
              <input
                type="number"
                min={4}
                max={26}
                required
                disabled={disabled}
                value={form.jumlahMingguEfektif}
                onChange={(e) => updateField('jumlahMingguEfektif', Number(e.target.value))}
                className={`${inputCls} font-mono tabular-nums`}
              />
            </div>

            <div className="md:col-span-2 grid grid-cols-2 gap-3">
              <div>
                <label className="block text-[12px] font-medium text-slate-700 mb-1">14a. Alokasi JP / Minggu *</label>
                <input
                  type="number"
                  min={1}
                  max={24}
                  required
                  disabled={disabled}
                  value={form.jpPerMinggu}
                  onChange={(e) => updateField('jpPerMinggu', Number(e.target.value))}
                  className={`${inputCls} font-mono tabular-nums`}
                />
              </div>
              <div>
                <label className="block text-[12px] font-medium text-slate-700 mb-1">14b. Menit per JP *</label>
                <input
                  type="number"
                  min={25}
                  max={60}
                  required
                  disabled={disabled}
                  value={form.menitPerJP}
                  onChange={(e) => updateField('menitPerJP', Number(e.target.value))}
                  className={`${inputCls} font-mono tabular-nums`}
                />
              </div>
            </div>
            <div className="md:col-span-2 flex items-end pb-1">
              <p className="text-[12.5px] text-slate-600">
                Total beban belajar semester {form.semester}:{' '}
                <strong className="font-mono tabular-nums text-slate-900">
                  {totalJPSemester} JP ({totalJPSemester * (form.menitPerJP || 0)} menit)
                </strong>
                . Digunakan otomatis pada Prota, Promes, dan Modul Ajar.
              </p>
            </div>
          </div>
        </section>

        {/* Bagian 3: Konteks Materi, Karakteristik & Sarpras */}
        <section className="bg-white border border-slate-200 rounded-md p-6 space-y-4">
          <h2 className="text-[15px] font-semibold text-slate-900 pb-2 border-b border-slate-100">
            3. Pokok Bahasan, Karakteristik Peserta Didik, dan Sarana Prasarana
          </h2>
          <div>
            <label className="block text-[12px] font-medium text-slate-700 mb-1">
              15. Pokok Bahasan / Materi Selama Satu Semester
            </label>
            <textarea
              rows={4}
              disabled={disabled}
              value={form.pokokBahasan}
              onChange={(e) => updateField('pokokBahasan', e.target.value)}
              placeholder="Tuliskan daftar bab atau materi pokok satu semester (satu materi per baris)"
              className={inputCls}
            />
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-[12px] font-medium text-slate-700 mb-1">
                17. Karakteristik Peserta Didik
              </label>
              <textarea
                rows={3}
                disabled={disabled}
                value={form.karakteristikPesertaDidik}
                onChange={(e) => updateField('karakteristikPesertaDidik', e.target.value)}
                placeholder="Gaya belajar dominan, kemampuan awal, motivasi, atau kebutuhan khusus"
                className={inputCls}
              />
            </div>
            <div>
              <label className="block text-[12px] font-medium text-slate-700 mb-1">
                18. Sarana dan Prasarana Sekolah
              </label>
              <textarea
                rows={3}
                disabled={disabled}
                value={form.saranaPrasarana}
                onChange={(e) => updateField('saranaPrasarana', e.target.value)}
                placeholder="Proyektor, laboratorium, perpustakaan, internet, gawai, atau media konvensional"
                className={inputCls}
              />
            </div>
          </div>
        </section>

        {/* Action Buttons Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-2 pb-6">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleReset}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 text-[13px] font-medium text-slate-700 bg-white border border-slate-300 rounded-md hover:bg-slate-50 transition-colors whitespace-nowrap"
            >
              <RotateCcw className="w-4 h-4" />
              Reset Formulir
            </button>

            {!isEditing ? (
              <button
                type="button"
                onClick={() => {
                  setIsEditing(true);
                  setFeedback(null);
                }}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 text-[13px] font-medium text-slate-900 bg-slate-100 border border-slate-300 rounded-md hover:bg-slate-200 transition-colors whitespace-nowrap"
              >
                <Pencil className="w-4 h-4" />
                Edit Identitas
              </button>
            ) : (
              <button
                type="submit"
                className="inline-flex items-center gap-1.5 px-4 py-2.5 text-[13px] font-semibold text-white bg-emerald-700 rounded-md hover:bg-emerald-800 transition-colors whitespace-nowrap"
              >
                <Save className="w-4 h-4" />
                Simpan Identitas
              </button>
            )}
          </div>

          <button
            type="button"
            onClick={handleGenerate}
            disabled={isGeneratingMaster}
            className="inline-flex items-center gap-2 px-5 py-2.5 text-[13px] font-semibold text-white bg-[#1E3A5F] rounded-md hover:bg-[#162C49] disabled:opacity-60 transition-colors whitespace-nowrap"
          >
            <Sparkles className="w-4 h-4" />
            {isGeneratingMaster ? 'Menyusun Basis Data AI...' : 'Buat Perangkat Pembelajaran'}
          </button>
        </div>
      </form>
    </div>
  );
}
