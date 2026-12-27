import type { TeacherIdentity } from '../types/learning';
import { formatIndonesianDate } from '../utils/exportUtils';
import { formatMathText } from '../utils/mathFormat';

export interface MetaRowItem {
  label: string;
  value: React.ReactNode;
  mono?: boolean;
  labelWidth?: string;
}

export function MetaTable({
  rows,
  labelWidth = '148px',
}: {
  rows: MetaRowItem[];
  labelWidth?: string;
}) {
  return (
    <table className="meta-table text-[12.5px] text-slate-800">
      <tbody>
        {rows.map((row) => (
          <tr key={row.label}>
            <td
              className="meta-label text-slate-600"
              style={{ width: row.labelWidth || labelWidth }}
            >
              {row.label}
            </td>
            <td className="meta-colon text-slate-500">:</td>
            <td
              className={`meta-value ${
                row.mono ? 'font-mono tabular-nums text-[12px]' : 'font-medium'
              } text-slate-900`}
            >
              {row.value}
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

function stripLeadingMarker(text: string): string {
  return text
    .trim()
    .replace(/^\d+[.)]\s+/, '')
    .replace(/^[a-zA-Z][.)]\s+/, '')
    .replace(/^[-•●▪]\s+/, '')
    .trim();
}

function formatMarker(index: number, style: 'number' | 'alpha' | 'bullet'): string {
  if (style === 'bullet') return '•';
  if (style === 'alpha') {
    const letter = String.fromCharCode(97 + (index % 26));
    return `${letter}.`;
  }
  return `${index + 1}.`;
}

export function NumberedList({
  items,
  style = 'number',
  boldPrefixColon = false,
  className = 'text-slate-700',
}: {
  items: string[];
  style?: 'number' | 'alpha' | 'bullet';
  boldPrefixColon?: boolean;
  className?: string;
}) {
  return (
    <table className={`hanging-list-table ${className}`}>
      <tbody>
        {items.map((raw, idx) => {
          const clean = formatMathText(stripLeadingMarker(raw));
          const colonIdx = boldPrefixColon ? clean.indexOf(':') : -1;
          const hasPrefix = colonIdx > 0 && colonIdx <= 65;

          return (
            <tr key={idx}>
              <td
                className={`hanging-num ${
                  style === 'bullet' ? 'text-center' : 'font-mono tabular-nums text-left'
                }`}
              >
                {formatMarker(idx, style)}
              </td>
              <td className="hanging-text">
                {hasPrefix ? (
                  <>
                    <strong className="font-semibold text-slate-900">
                      {clean.slice(0, colonIdx + 1)}
                    </strong>
                    {clean.slice(colonIdx + 1)}
                  </>
                ) : (
                  clean
                )}
              </td>
            </tr>
          );
        })}
      </tbody>
    </table>
  );
}

interface DocumentHeaderProps {
  title: string;
  subtitle?: string;
  identity: TeacherIdentity;
  extraMeta?: Array<{ label: string; value: string }>;
  compact?: boolean;
}

export function DocumentHeader({
  title,
  subtitle,
  identity,
  extraMeta = [],
  compact = false,
}: DocumentHeaderProps) {
  const leftRows: MetaRowItem[] = [
    { label: 'Satuan Pendidikan', value: identity.namaSekolah || '-' },
    { label: 'Mata Pelajaran', value: identity.mataPelajaran || '-' },
    {
      label: 'Jenjang / Fase / Kelas',
      value: `${identity.jenjang} / Fase ${identity.fase} / Kelas ${identity.kelas}`,
    },
    {
      label: 'Alokasi Waktu',
      value: `${identity.jpPerMinggu} JP/minggu × ${identity.menitPerJP} menit`,
      mono: true,
    },
  ];

  const rightRows: MetaRowItem[] = [
    { label: 'Tahun Ajaran', value: identity.tahunAjaran || '-', mono: true },
    { label: 'Semester', value: identity.semester },
    {
      label: 'Guru Pengampu',
      value: `${identity.namaGuru || '-'}${
        identity.pangkatGolongan ? ` (${identity.pangkatGolongan})` : ''
      }`,
    },
    { label: 'NIP Guru', value: identity.nipGuru || '-', mono: true },
  ];

  // Distribute extraMeta evenly across left & right columns
  extraMeta.forEach((meta, idx) => {
    if (idx % 2 === 0) {
      leftRows.push({ label: meta.label, value: meta.value });
    } else {
      rightRows.push({ label: meta.label, value: meta.value });
    }
  });

  return (
    <div className="mb-6 print-break-inside-avoid">
      <div className="text-center pb-3">
        <div className="kop-surat-wrapper w-full mb-3">
          <img
            src="/assets/aistudio/image_4f8412fc.png"
            alt="Kop Surat Resmi Pemerintah Kabupaten Demak — SMP Negeri 2 Sayung"
            referrerPolicy="no-referrer"
            className="kop-surat-img w-full h-auto block mx-auto"
          />
        </div>
        <h2 className="mt-2 text-lg md:text-xl font-bold text-slate-900 tracking-tight font-serif">
          {title}
        </h2>
        {subtitle && (
          <p className="mt-0.5 text-[13px] text-slate-600">{subtitle}</p>
        )}
      </div>

      {!compact && (
        <div className="mt-4 border-b border-slate-200 pb-4">
          <table className="meta-outer-table">
            <tbody>
              <tr>
                <td className="w-full md:w-1/2 block md:table-cell md:pr-6">
                  <MetaTable rows={leftRows} labelWidth="148px" />
                </td>
                <td className="w-full md:w-1/2 block md:table-cell md:pl-4 pt-2 md:pt-0">
                  <MetaTable rows={rightRows} labelWidth="132px" />
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

export function DocumentSignature({ identity }: { identity: TeacherIdentity }) {
  return (
    <div className="mt-10 pt-4 print-break-inside-avoid">
      <table className="signature-table w-full border-none text-[12.5px] text-slate-800">
        <tbody>
          <tr>
            <td className="w-1/2 border-none align-top pr-6 py-0">
              <p className="text-slate-600">Mengetahui,</p>
              <p className="font-medium">Kepala {identity.namaSekolah || 'Sekolah'}</p>
              <div className="h-16" />
              <p className="font-semibold underline underline-offset-2">
                {identity.namaKepalaSekolah || '________________________'}
              </p>
              <p className="font-mono tabular-nums text-[11.5px] text-slate-600 mt-0.5">
                NIP. {identity.nipKepalaSekolah || '-'}
              </p>
            </td>
            <td className="w-1/2 border-none align-top pl-6 py-0">
              <p className="text-slate-600">
                {identity.kotaPenetapan || '................'}, {formatIndonesianDate(identity.tanggalPenetapan)}
              </p>
              <p className="font-medium">Guru Mata Pelajaran</p>
              <div className="h-16" />
              <p className="font-semibold underline underline-offset-2">
                {identity.namaGuru || '________________________'}
              </p>
              {identity.pangkatGolongan && (
                <p className="text-[11.5px] text-slate-600 mt-0.5">{identity.pangkatGolongan}</p>
              )}
              <p className="font-mono tabular-nums text-[11.5px] text-slate-600">
                NIP. {identity.nipGuru || '-'}
              </p>
            </td>
          </tr>
        </tbody>
      </table>
    </div>
  );
}
