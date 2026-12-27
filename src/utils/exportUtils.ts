import type { MasterLearningData, TeacherIdentity } from '../types/learning';

function escapeHtml(text: string | number | undefined | null): string {
  return String(text ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function formatDateIndonesian(isoDate: string): string {
  if (!isoDate) {
    return new Date().toLocaleDateString('id-ID', {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    });
  }
  const parsed = new Date(`${isoDate}T00:00:00`);
  if (Number.isNaN(parsed.getTime())) return isoDate;
  return parsed.toLocaleDateString('id-ID', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
}

export function formatIndonesianDate(isoDate: string): string {
  return formatDateIndonesian(isoDate);
}

const LANDSCAPE_SLUGS = new Set(['PROMES', 'RUBRIK_KKTP', 'ATP', 'JURNAL_MENGAJAR']);

function rgbToHex(color: string): string {
  const m = color.match(/rgba?\((\d+),\s*(\d+),\s*(\d+)(?:,\s*([\d.]+))?\)/);
  if (!m) return color;
  if (m[4] !== undefined && parseFloat(m[4]) === 0) return 'transparent';
  const toHex = (n: string) => Number(n).toString(16).padStart(2, '0');
  return `#${toHex(m[1])}${toHex(m[2])}${toHex(m[3])}`;
}

function isBorderVisible(cs: CSSStyleDeclaration, side: 'Top' | 'Right' | 'Bottom' | 'Left'): boolean {
  const width = parseFloat(cs[`border${side}Width` as keyof CSSStyleDeclaration] as string) || 0;
  const style = cs[`border${side}Style` as keyof CSSStyleDeclaration] as string;
  const color = rgbToHex(cs[`border${side}Color` as keyof CSSStyleDeclaration] as string);
  return width > 0 && style !== 'none' && color !== 'transparent';
}

function copyWordSafeInlineStyles(live: HTMLElement, clone: HTMLElement): void {
  const cs = window.getComputedStyle(live);
  const tag = live.tagName.toLowerCase();
  const isMetaTable =
    live.classList.contains('meta-table') ||
    live.classList.contains('meta-outer-table') ||
    live.classList.contains('lkpd-id-table') ||
    live.classList.contains('signature-table') ||
    live.classList.contains('hanging-list-table');

  // Preserve visual colors & typography
  const textColor = rgbToHex(cs.color);
  const bgColor = rgbToHex(cs.backgroundColor);

  if (textColor && textColor !== 'transparent' && textColor !== '#000000') {
    clone.style.color = textColor;
  }
  if (bgColor && bgColor !== 'transparent' && bgColor !== '#ffffff') {
    clone.style.backgroundColor = bgColor;
  }

  if (cs.fontWeight && Number(cs.fontWeight) >= 600) {
    clone.style.fontWeight = 'bold';
  }
  if (cs.fontStyle === 'italic') {
    clone.style.fontStyle = 'italic';
  }
  if (cs.textAlign && cs.textAlign !== 'start') {
    clone.style.textAlign = cs.textAlign;
  }
  if (cs.textDecorationLine && cs.textDecorationLine.includes('underline')) {
    clone.style.textDecoration = 'underline';
  }

  // Font family mapping matching preview (serif title, mono codes, sans prose)
  const ff = cs.fontFamily.toLowerCase();
  if (ff.includes('source serif') || ff.includes('georgia')) {
    clone.style.fontFamily = 'Georgia, "Times New Roman", serif';
  } else if (ff.includes('plex mono') || ff.includes('monospace')) {
    clone.style.fontFamily = 'Consolas, "Courier New", monospace';
  } else {
    clone.style.fontFamily = 'Calibri, Arial, sans-serif';
  }

  // Keep clean table borders strictly for data tables (not layout/meta/list tables)
  if (tag === 'th' || tag === 'td') {
    const insideNoBorderTable = Boolean(
      live.closest('.meta-table, .meta-outer-table, .signature-table, .lkpd-id-table, .hanging-list-table')
    );
    if (insideNoBorderTable) {
      clone.style.border = 'none';
      if (live.classList.contains('meta-label')) {
        clone.style.whiteSpace = 'nowrap';
        clone.style.padding = '1.5pt 4pt 1.5pt 0';
        clone.style.color = '#475569';
      } else if (live.classList.contains('meta-colon')) {
        clone.style.width = '10pt';
        clone.style.textAlign = 'center';
        clone.style.padding = '1.5pt 4pt 1.5pt 0';
        clone.style.color = '#64748b';
      } else if (live.classList.contains('meta-value')) {
        clone.style.padding = '1.5pt 0';
      } else if (live.classList.contains('hanging-num')) {
        clone.style.width = '18pt';
        clone.style.whiteSpace = 'nowrap';
        clone.style.padding = '0 4pt 3pt 0';
        clone.style.color = '#334155';
        clone.style.verticalAlign = 'top';
      } else if (live.classList.contains('hanging-text')) {
        clone.style.padding = '0 0 3pt 0';
        clone.style.textAlign = 'justify';
        clone.style.verticalAlign = 'top';
      }
    } else {
      const hasAnyBorder =
        isBorderVisible(cs, 'Top') ||
        isBorderVisible(cs, 'Right') ||
        isBorderVisible(cs, 'Bottom') ||
        isBorderVisible(cs, 'Left');
      if (hasAnyBorder) {
        const bCol = rgbToHex(cs.borderTopColor || cs.borderBottomColor) || '#94a3b8';
        clone.style.border = `0.75pt solid ${bCol === 'transparent' ? '#94a3b8' : bCol}`;
      }
      clone.style.verticalAlign = cs.verticalAlign || 'top';
      clone.style.padding = tag === 'th' ? '4pt 5pt' : '4pt 5pt';
    }
  }

  // Box borders on cards/sections/headers (skip root print-document-sheet wrapper)
  if (
    !live.classList.contains('print-document-sheet') &&
    !isMetaTable &&
    (tag === 'div' || tag === 'section' || tag === 'article')
  ) {
    const tVis = isBorderVisible(cs, 'Top');
    const rVis = isBorderVisible(cs, 'Right');
    const bVis = isBorderVisible(cs, 'Bottom');
    const lVis = isBorderVisible(cs, 'Left');

    if (tVis && rVis && bVis && lVis) {
      const bStyle = cs.borderTopStyle === 'dashed' ? 'dashed' : cs.borderTopStyle === 'dotted' ? 'dotted' : 'solid';
      const bColor = rgbToHex(cs.borderTopColor);
      clone.style.border = `0.75pt ${bStyle} ${bColor === 'transparent' ? '#cbd5e1' : bColor}`;
      const pt = Math.max(parseFloat(cs.paddingTop) || 0, 6);
      const pr = Math.max(parseFloat(cs.paddingRight) || 0, 8);
      clone.style.padding = `${Math.round(pt * 0.72)}pt ${Math.round(pr * 0.72)}pt`;
      clone.style.marginBottom = '8pt';
    } else {
      if (bVis) {
        const bw = parseFloat(cs.borderBottomWidth) >= 2 ? '1.5pt' : '0.75pt';
        const bs = cs.borderBottomStyle === 'dotted' ? 'dotted' : cs.borderBottomStyle === 'dashed' ? 'dashed' : 'solid';
        const bc = rgbToHex(cs.borderBottomColor);
        clone.style.borderBottom = `${bw} ${bs} ${bc === 'transparent' ? '#334155' : bc}`;
      }
      if (tVis) {
        const bc = rgbToHex(cs.borderTopColor);
        clone.style.borderTop = `0.75pt solid ${bc === 'transparent' ? '#cbd5e1' : bc}`;
      }
    }
  }
}

function buildSpacerHtml(heightPt: number, dotted = false): string {
  if (dotted) {
    return `<p style="margin:0;line-height:${heightPt}pt;border-bottom:0.75pt dotted #64748b;font-size:1pt;">&nbsp;</p>`;
  }
  return `<p style="margin:0;line-height:${heightPt}pt;font-size:1pt;">&nbsp;</p>`;
}

function convertMultiColumnGridsToTables(root: HTMLElement): void {
  // Process bottom-up so nested grids convert cleanly inside parent tables
  const candidates = Array.from(root.querySelectorAll('div, section')).reverse();

  for (const el of candidates) {
    if (!(el instanceof HTMLElement)) continue;
    const cls = typeof el.className === 'string' ? el.className : '';
    if (!cls) continue;

    // 1. Convert Tailwind multi-column grids (md:grid-cols-2, md:grid-cols-3) into Word tables
    const isGrid2 = /\bmd:grid-cols-2\b/.test(cls) && /\bgrid\b/.test(cls);
    const isGrid3 = /\bmd:grid-cols-3\b/.test(cls) && /\bgrid\b/.test(cls);
    if (isGrid2 || isGrid3) {
      const cols = isGrid3 ? 3 : 2;
      const children = Array.from(el.children).filter((c) => c instanceof HTMLElement) as HTMLElement[];
      if (children.length < 2) continue;

      const isDivided = /\bdivide-x\b|\bmd:divide-x\b/.test(cls);
      const table = document.createElement('table');
      table.setAttribute(
        'style',
        `width:100%;border-collapse:collapse;table-layout:fixed;margin:6pt 0;${
          isDivided ? 'border-top:0.75pt solid #e2e8f0;' : ''
        }`
      );
      const tbody = document.createElement('tbody');
      const colPct = (100 / cols).toFixed(2);

      for (let i = 0; i < children.length; i += cols) {
        const tr = document.createElement('tr');
        for (let c = 0; c < cols; c++) {
          const td = document.createElement('td');
          const child = children[i + c];
          const gapRight = c < cols - 1 ? (isDivided ? '0' : '6pt') : '0';
          const gapLeft = c > 0 ? (isDivided ? '0' : '6pt') : '0';
          const dividerBorder = isDivided && c > 0 ? 'border-left:0.75pt solid #cbd5e1;' : '';
          td.setAttribute(
            'style',
            `width:${colPct}%;vertical-align:top;border:none;${dividerBorder}padding:3pt ${gapRight} 6pt ${gapLeft};`
          );
          if (child) {
            // Preserve card background & border directly on cell when cell wraps a simple bordered card
            if (isDivided) {
              td.style.padding = '8pt 10pt';
              if (child.style.backgroundColor) {
                td.style.backgroundColor = child.style.backgroundColor;
              }
              child.style.border = 'none';
              child.style.padding = '0';
              child.style.margin = '0';
            }
            td.appendChild(child);
          }
          tr.appendChild(td);
        }
        tbody.appendChild(tr);
      }
      table.appendChild(tbody);
      el.replaceWith(table);
      continue;
    }

    // 2. Convert flex justify-between header rows (e.g., "Pertemuan 1: ... | Alokasi: 80 menit") into 2-col table
    if (/\bflex\b/.test(cls) && /\bjustify-between\b/.test(cls)) {
      const children = Array.from(el.children).filter((c) => c instanceof HTMLElement) as HTMLElement[];
      if (children.length === 2) {
        const table = document.createElement('table');
        table.setAttribute('style', 'width:100%;border-collapse:collapse;margin:0;');
        const bg = el.style.backgroundColor;
        const bBottom = el.style.borderBottom;
        const tr = document.createElement('tr');
        const tdLeft = document.createElement('td');
        const tdRight = document.createElement('td');
        tdLeft.setAttribute(
          'style',
          `border:none;${bBottom ? `border-bottom:${bBottom};` : ''}${bg ? `background-color:${bg};` : ''}padding:4pt 6pt;text-align:left;vertical-align:baseline;`
        );
        tdRight.setAttribute(
          'style',
          `border:none;${bBottom ? `border-bottom:${bBottom};` : ''}${bg ? `background-color:${bg};` : ''}padding:4pt 6pt;text-align:right;vertical-align:baseline;white-space:nowrap;`
        );
        tdLeft.appendChild(children[0]);
        tdRight.appendChild(children[1]);
        tr.appendChild(tdLeft);
        tr.appendChild(tdRight);
        table.appendChild(tr);
        el.replaceWith(table);
      }
    }
  }
}

async function imageUrlToDataUrl(url: string): Promise<string | null> {
  try {
    const res = await fetch(url);
    if (!res.ok) return null;
    const blob = await res.blob();
    return await new Promise<string | null>((resolve) => {
      const reader = new FileReader();
      reader.onloadend = () => resolve(typeof reader.result === 'string' ? reader.result : null);
      reader.onerror = () => resolve(null);
      reader.readAsDataURL(blob);
    });
  } catch {
    return null;
  }
}

export async function exportElementToWord(
  element: HTMLElement | null,
  documentTitle: string,
  identity: TeacherIdentity,
  filenameSlug: string
): Promise<void> {
  if (!element) return;

  const isLandscape = LANDSCAPE_SLUGS.has(filenameSlug);
  const contentClone = element.cloneNode(true) as HTMLElement;

  // Walk live DOM & cloned DOM in lockstep before removing/converting nodes
  const liveAll = Array.from(element.querySelectorAll('*')) as HTMLElement[];
  const cloneAll = Array.from(contentClone.querySelectorAll('*')) as HTMLElement[];

  for (let i = 0; i < liveAll.length && i < cloneAll.length; i++) {
    const live = liveAll[i];
    const clone = cloneAll[i];
    const tag = live.tagName.toLowerCase();

    if (tag === 'option' || tag === 'svg' || tag === 'path' || tag === 'line' || tag === 'circle' || tag === 'polyline' || tag === 'rect') {
      continue;
    }

    if (tag === 'img') {
      const liveImg = live as HTMLImageElement;
      const cloneImg = clone as HTMLImageElement;
      const srcAttr = liveImg.getAttribute('src') || liveImg.src;
      const dataUrl = srcAttr ? await imageUrlToDataUrl(srcAttr) : null;
      if (dataUrl) {
        cloneImg.setAttribute('src', dataUrl);
      }
      // Compute crisp A4 printable width & height preserving natural aspect ratio
      const maxWidthPx = isLandscape ? 980 : 668;
      const natW = liveImg.naturalWidth || 699;
      const natH = liveImg.naturalHeight || 146;
      const targetH = Math.round((maxWidthPx * natH) / natW);
      cloneImg.setAttribute('width', String(maxWidthPx));
      cloneImg.setAttribute('height', String(targetH));
      cloneImg.style.width = `${isLandscape ? '26.5cm' : '18.0cm'}`;
      cloneImg.style.height = 'auto';
      cloneImg.style.display = 'block';
      cloneImg.style.margin = '0 auto 6pt auto';
      cloneImg.style.border = 'none';
      continue;
    }

    // Sync live form controls into clean text so Promes matrix & editable values show in Word
    if (tag === 'input') {
      const input = live as HTMLInputElement;
      const span = document.createElement('span');
      span.textContent = input.value || '';
      span.style.fontFamily = 'Consolas, "Courier New", monospace';
      span.style.fontSize = '8.5pt';
      if (input.value && Number(input.value) > 0) {
        span.style.fontWeight = 'bold';
        span.style.color = '#1e3a5f';
      }
      clone.replaceWith(span);
      continue;
    }

    if (tag === 'select') {
      const sel = live as HTMLSelectElement;
      const span = document.createElement('span');
      span.textContent = sel.options[sel.selectedIndex]?.text || sel.value || '';
      clone.replaceWith(span);
      continue;
    }

    if (tag === 'textarea') {
      const ta = live as HTMLTextAreaElement;
      const div = document.createElement('div');
      div.style.whiteSpace = 'pre-wrap';
      div.textContent = ta.value || '';
      clone.replaceWith(div);
      continue;
    }

    // Preserve empty writing lines & signature vertical spacers
    if (tag === 'div' && live.children.length === 0 && (live.textContent || '').trim() === '') {
      const cls = typeof live.className === 'string' ? live.className : '';
      const h = parseFloat(window.getComputedStyle(live).height) || 0;
      if (cls.includes('border-dotted') || cls.includes('border-b')) {
        clone.innerHTML = buildSpacerHtml(Math.max(Math.round(h * 0.72), 16), true);
        clone.style.border = 'none';
        continue;
      }
      if (cls.includes('h-16') || h >= 40) {
        clone.innerHTML = buildSpacerHtml(48, false);
        continue;
      }
    }

    if (tag === 'span' && (live.textContent || '').trim() === '') {
      const cls = typeof live.className === 'string' ? live.className : '';
      if (cls.includes('border-dotted') && cls.includes('border-b')) {
        clone.innerHTML = buildSpacerHtml(12, true);
        clone.style.border = 'none';
        continue;
      }
    }

    copyWordSafeInlineStyles(live, clone);
  }

  // Remove interactive/non-print elements
  contentClone.querySelectorAll('.no-print, svg, button').forEach((node) => {
    if (node.classList.contains('no-print') || node.tagName.toLowerCase() === 'svg') {
      node.remove();
    } else if (node.tagName.toLowerCase() === 'button') {
      node.remove();
    }
  });

  // Remove Tailwind responsive wrapper divs around tables so Word stretches 100% cleanly
  contentClone.querySelectorAll('.overflow-x-auto').forEach((wrapper) => {
    (wrapper as HTMLElement).style.overflow = 'visible';
  });

  // Convert multi-column grids & flex header bars into true Word tables
  convertMultiColumnGridsToTables(contentClone);

  // Strip root card styling (Word page itself is the paper sheet)
  contentClone.removeAttribute('style');
  contentClone.removeAttribute('class');

  // Ensure crisp exact width on LKPD identity table & header meta tables
  contentClone.querySelectorAll('table.meta-outer-table, table.lkpd-id-table').forEach((tbl) => {
    const t = tbl as HTMLElement;
    t.style.width = '100%';
    t.style.borderCollapse = 'collapse';
    t.style.tableLayout = 'fixed';
    if (t.classList.contains('lkpd-id-table')) {
      t.style.border = '1pt solid #475569';
      t.style.marginTop = '8pt';
      t.style.marginBottom = '10pt';
    }
    Array.from(t.querySelectorAll(':scope > tbody > tr > td')).forEach((cell, idx) => {
      const td = cell as HTMLElement;
      td.style.width = '50%';
      td.style.verticalAlign = 'top';
      td.style.border = 'none';
      td.style.padding = t.classList.contains('lkpd-id-table')
        ? idx === 0
          ? '8pt 12pt 8pt 10pt'
          : '8pt 10pt 8pt 12pt'
        : idx === 0
        ? '0 14pt 0 0'
        : '0 0 0 10pt';
    });
  });

  // Clean signature table alignment
  contentClone.querySelectorAll('table.signature-table').forEach((tbl) => {
    const t = tbl as HTMLElement;
    t.style.width = '100%';
    t.style.borderCollapse = 'collapse';
    t.style.tableLayout = 'fixed';
    t.style.marginTop = '18pt';
    Array.from(t.querySelectorAll('td')).forEach((cell, idx) => {
      const td = cell as HTMLElement;
      td.style.width = '50%';
      td.style.verticalAlign = 'top';
      td.style.border = 'none';
      td.style.padding = idx === 0 ? '4pt 14pt 0 0' : '4pt 0 0 18pt';
    });
  });

  // Clean bullet spacing & headings spacing
  contentClone.querySelectorAll('h2').forEach((h) => {
    const el = h as HTMLElement;
    el.style.margin = '4pt 0 2pt 0';
    el.style.fontSize = '15pt';
    el.style.fontWeight = 'bold';
    el.style.fontFamily = 'Georgia, "Times New Roman", serif';
    el.style.color = '#0f172a';
  });
  contentClone.querySelectorAll('h3').forEach((h) => {
    const el = h as HTMLElement;
    el.style.margin = '12pt 0 5pt 0';
    el.style.fontSize = '11pt';
    el.style.fontWeight = 'bold';
    el.style.color = '#0f172a';
  });
  contentClone.querySelectorAll('h4').forEach((h) => {
    const el = h as HTMLElement;
    el.style.margin = '4pt 0 3pt 0';
    el.style.fontSize = '10.2pt';
    el.style.fontWeight = 'bold';
    el.style.color = '#0f172a';
  });
  contentClone.querySelectorAll('ul, ol').forEach((list) => {
    const el = list as HTMLElement;
    el.style.margin = '3pt 0 5pt 16pt';
    el.style.padding = '0';
  });
  contentClone.querySelectorAll('li').forEach((li) => {
    const el = li as HTMLElement;
    el.style.marginBottom = '2pt';
    el.style.lineHeight = '1.35';
  });

  // Format data tables cleanly
  contentClone.querySelectorAll('table').forEach((tbl) => {
    if (
      tbl.classList.contains('meta-table') ||
      tbl.classList.contains('meta-outer-table') ||
      tbl.classList.contains('lkpd-id-table') ||
      tbl.classList.contains('signature-table') ||
      tbl.classList.contains('hanging-list-table')
    ) {
      return;
    }
    const t = tbl as HTMLElement;
    if (!t.style.width) t.style.width = '100%';
    t.style.borderCollapse = 'collapse';
    t.style.marginTop = t.style.marginTop || '5pt';
    t.style.marginBottom = t.style.marginBottom || '8pt';
    t.style.fontSize = isLandscape ? '8.5pt' : '9.2pt';
  });

  // Insert explicit Microsoft Word page breaks before multi-sheet sections (e.g. LKPD 2, LKPD 3)
  contentClone.querySelectorAll('.print-page-break').forEach((node) => {
    const br = document.createElement('br');
    br.setAttribute('clear', 'all');
    br.setAttribute('style', 'page-break-before:always; mso-break-type:page-break;');
    node.parentNode?.insertBefore(br, node);
  });

  // Page dimensions & margins tailored to Portrait vs Landscape A4
  const pageRule = isLandscape
    ? '@page WordSection1 { size: 29.7cm 21.0cm; mso-page-orientation: landscape; margin: 1.2cm 1.1cm 1.2cm 1.1cm; mso-header-margin: 0.6cm; mso-footer-margin: 0.6cm; }'
    : '@page WordSection1 { size: 21.0cm 29.7cm; mso-page-orientation: portrait; margin: 1.4cm 1.4cm 1.4cm 1.4cm; mso-header-margin: 0.6cm; mso-footer-margin: 0.6cm; }';

  const html = `<!DOCTYPE html>
<html xmlns:o="urn:schemas-microsoft-com:office:office"
      xmlns:w="urn:schemas-microsoft-com:office:word"
      xmlns="http://www.w3.org/TR/REC-html40">
<head>
<meta charset="utf-8" />
<meta name="ProgId" content="Word.Document" />
<meta name="Generator" content="SMART TEACHER AI" />
<title>${escapeHtml(documentTitle)}</title>
<!--[if gte mso 9]>
<xml>
  <w:WordDocument>
    <w:View>Print</w:View>
    <w:Zoom>100</w:Zoom>
    <w:DoNotOptimizeForBrowser/>
  </w:WordDocument>
</xml>
<![endif]-->
<style>
  ${pageRule}
  div.WordSection1 { page: WordSection1; }
  body {
    font-family: Calibri, Arial, sans-serif;
    font-size: ${isLandscape ? '9pt' : '9.8pt'};
    color: #0f172a;
    line-height: 1.38;
    margin: 0;
    padding: 0;
  }
  p {
    margin: 0 0 3.5pt 0;
  }
  h1, h2, h3, h4 {
    color: #0f172a;
    page-break-after: avoid;
  }
  table {
    border-collapse: collapse;
    width: 100%;
  }
  th {
    background-color: #f1f5f9;
    font-weight: bold;
    color: #0f172a;
    border: 0.75pt solid #64748b;
    padding: 4pt 5pt;
    vertical-align: middle;
  }
  td {
    border: 0.75pt solid #94a3b8;
    padding: 3.5pt 5pt;
    vertical-align: top;
  }
  tr {
    page-break-inside: avoid;
  }
  .meta-table td,
  .meta-outer-table td,
  .lkpd-id-table td,
  .signature-table td,
  .hanging-list-table td {
    border: none !important;
  }
  .hanging-list-table td.hanging-num {
    width: 18pt;
    white-space: nowrap;
    padding: 0 4pt 3pt 0;
    vertical-align: top;
    color: #334155;
  }
  .hanging-list-table td.hanging-text {
    width: 100%;
    padding: 0 0 3pt 0;
    text-align: justify;
    vertical-align: top;
  }
  .meta-table td.meta-label {
    color: #475569;
    white-space: nowrap;
    padding: 1.5pt 4pt 1.5pt 0;
  }
  .meta-table td.meta-colon {
    width: 10pt;
    text-align: center;
    color: #64748b;
    padding: 1.5pt 4pt 1.5pt 0;
  }
  .meta-table td.meta-value {
    padding: 1.5pt 0;
    width: 100%;
  }
  .print-break-inside-avoid {
    page-break-inside: avoid;
  }
  .print-page-break {
    page-break-before: always;
  }
  .bahan-paragraph {
    text-align: justify;
    text-indent: 24pt;
    line-height: 1.45;
    margin: 0 0 6pt 0;
  }
  .bahan-indent-block {
    margin-left: 18pt;
  }
  a {
    color: #1e3a5f;
    text-decoration: underline;
  }
  .footer-note {
    margin-top: 16pt;
    padding-top: 5pt;
    border-top: 0.75pt solid #cbd5e1;
    font-size: 8pt;
    color: #64748b;
    text-align: center;
  }
</style>
</head>
<body>
<div class="WordSection1">
${contentClone.innerHTML}
<p class="footer-note">
  Dokumen disusun melalui SMART TEACHER AI &mdash; Pengembang: Agus Hartoyo, S.Pd. (${escapeHtml(identity.namaSekolah)} &middot; Tahun Ajaran ${escapeHtml(identity.tahunAjaran)})
</p>
</div>
</body>
</html>`;

  const blob = new Blob(['\ufeff', html], { type: 'application/msword' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  const safeSubject = (identity.mataPelajaran || 'Mapel').replace(/[^a-zA-Z0-9]+/g, '_');
  link.href = url;
  link.download = `${filenameSlug}_${safeSubject}_Kelas${identity.kelas || 'X'}.doc`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export async function copyElementText(element: HTMLElement | null): Promise<boolean> {
  if (!element) return false;
  const text = element.innerText.trim();
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    return false;
  }
}

export function exportMasterBackupJSON(data: MasterLearningData): void {
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  const safeMapel = (data.identity.mataPelajaran || 'Pembelajaran').replace(/[^a-zA-Z0-9]+/g, '_');
  link.href = url;
  link.download = `SMART_TEACHER_AI_Master_${safeMapel}_${data.identity.tahunAjaran.replace('/', '-')}.json`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
