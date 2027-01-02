// Build PDF manual book dari docs/22 Buku Panduan Pengujian Tim.md.
// Butuh: playwright (devDependency) dan Python + pypdf untuk merge/bookmark.
import { execFileSync } from 'node:child_process';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { chromium } from 'playwright';

const root = process.cwd();
const mdPath = path.join(root, 'docs', '22 Buku Panduan Pengujian Tim.md');
const outPath = path.join(root, 'docs', '22 Buku Panduan Pengujian Tim.pdf');
const tmp = path.join(os.tmpdir(), 'opencode', 'manual-pdf');
mkdirSync(tmp, { recursive: true });

function escapeHtml(value) {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function inline(text) {
  let s = escapeHtml(text);
  const codes = [];
  s = s.replace(/`([^`]+)`/g, (_, code) => {
    codes.push(code);
    return `\u0000${codes.length - 1}\u0000`;
  });
  s = s.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
  s = s.replace(/(https?:\/\/[^\s<)]+)/g, '<span class="url">$1</span>');
  s = s.replace(/\u0000(\d+)\u0000/g, (_, i) => `<code>${codes[Number(i)]}</code>`);
  return s;
}

function plain(text) {
  return text.replace(/\*\*/g, '').replace(/`/g, '').trim();
}

function slug(prefix, index) {
  return `${prefix}-${index}`;
}

function parseTableRow(line) {
  return line
    .trim()
    .replace(/^\|/, '')
    .replace(/\|$/, '')
    .split('|')
    .map((cell) => cell.trim());
}

function isTableSeparator(line) {
  return /^\s*\|?\s*:?-{3,}:?\s*(\|\s*:?-{3,}:?\s*)+\|?\s*$/.test(line);
}

function convert(markdown) {
  const lines = markdown.replace(/\r\n/g, '\n').split('\n');
  const html = [];
  const headings = [];
  const toc = [];
  let h2Count = 0;
  let h3Count = 0;
  let i = 0;

  while (i < lines.length) {
    const line = lines[i];

    if (!line.trim()) {
      i += 1;
      continue;
    }

    if (line.startsWith('```')) {
      const lang = line.slice(3).trim();
      const body = [];
      i += 1;
      while (i < lines.length && !lines[i].startsWith('```')) {
        body.push(lines[i]);
        i += 1;
      }
      i += 1;
      html.push(
        `<pre${lang ? ` data-lang="${escapeHtml(lang)}"` : ''}><code>${escapeHtml(body.join('\n'))}</code></pre>`
      );
      continue;
    }

    const headingMatch = /^(#{1,3})\s+(.+)$/.exec(line);
    if (headingMatch) {
      const level = headingMatch[1].length;
      const raw = headingMatch[2].trim();
      const text = plain(raw);
      i += 1;
      if (level === 1) continue;
      if (level === 2) {
        h2Count += 1;
        const id = slug('sec', h2Count);
        headings.push({ id, level: 2, text });
        toc.push({ id, text });
        html.push(`<h2 id="${id}">${inline(raw)}</h2>`);
      } else {
        h3Count += 1;
        const id = slug('sub', h3Count);
        headings.push({ id, level: 3, text });
        html.push(`<h3 id="${id}">${inline(raw)}</h3>`);
      }
      continue;
    }

    if (line.trim().startsWith('|') && isTableSeparator(lines[i + 1] ?? '')) {
      const header = parseTableRow(line);
      const statusCol = header.length - 1;
      const statusTable = header[statusCol]?.toLowerCase().includes('status') ?? false;
      i += 2;
      const rows = [];
      while (i < lines.length && lines[i].trim().startsWith('|')) {
        rows.push(parseTableRow(lines[i]));
        i += 1;
      }
      const th = header
        .map(
          (cell, index) =>
            `<th${statusTable && index === statusCol ? ' class="status-col"' : ''}>${inline(cell)}</th>`
        )
        .join('');
      const trs = rows
        .map((cells) => {
          const tds = cells
            .map((cell, index) => {
              const isStatus = statusTable && index === statusCol;
              const content = cell === '⬜' ? '<span class="cbox"></span>' : inline(cell);
              return `<td${isStatus ? ' class="status-col"' : ''}>${content}</td>`;
            })
            .join('');
          return `<tr>${tds}</tr>`;
        })
        .join('');
      html.push(`<table><thead><tr>${th}</tr></thead><tbody>${trs}</tbody></table>`);
      continue;
    }

    if (line.startsWith('>')) {
      const quote = [];
      while (i < lines.length && lines[i].startsWith('>')) {
        quote.push(lines[i].replace(/^>\s?/, ''));
        i += 1;
      }
      html.push(`<blockquote><p>${inline(quote.join(' '))}</p></blockquote>`);
      continue;
    }

    const checkMatch = /^-\s+\[ \]\s+(.+)$/.exec(line);
    if (checkMatch) {
      const items = [];
      while (i < lines.length) {
        const m = /^-\s+\[ \]\s+(.+)$/.exec(lines[i]);
        if (m) {
          items.push(m[1]);
          i += 1;
        } else if (lines[i].startsWith('  ') && items.length && lines[i].trim()) {
          items[items.length - 1] += ` ${lines[i].trim()}`;
          i += 1;
        } else {
          break;
        }
      }
      html.push(
        `<ul class="checklist">${items.map((item) => `<li><span class="cbox"></span><span>${inline(item)}</span></li>`).join('')}</ul>`
      );
      continue;
    }

    if (/^-\s+/.test(line)) {
      const items = [];
      while (i < lines.length) {
        const m = /^-\s+(.+)$/.exec(lines[i]);
        if (m) {
          items.push(m[1]);
          i += 1;
        } else if (lines[i].startsWith('  ') && items.length && lines[i].trim()) {
          items[items.length - 1] += ` ${lines[i].trim()}`;
          i += 1;
        } else {
          break;
        }
      }
      html.push(`<ul>${items.map((item) => `<li>${inline(item)}</li>`).join('')}</ul>`);
      continue;
    }

    if (/^\d+\.\s+/.test(line)) {
      const items = [];
      while (i < lines.length) {
        const m = /^\d+\.\s+(.+)$/.exec(lines[i]);
        if (m) {
          items.push(m[1]);
          i += 1;
        } else if (lines[i].startsWith('  ') && items.length && lines[i].trim()) {
          items[items.length - 1] += ` ${lines[i].trim()}`;
          i += 1;
        } else {
          break;
        }
      }
      html.push(`<ol>${items.map((item) => `<li>${inline(item)}</li>`).join('')}</ol>`);
      continue;
    }

    const paragraph = [line.trim()];
    i += 1;
    while (
      i < lines.length &&
      lines[i].trim() &&
      !/^(#{1,3}\s|```|>|\||-\s|\d+\.\s)/.test(lines[i])
    ) {
      paragraph.push(lines[i].trim());
      i += 1;
    }
    html.push(`<p>${inline(paragraph.join(' '))}</p>`);
  }

  return { html: html.join('\n'), headings, toc };
}

const baseCss = `
  :root { --brand: #0e3b2e; --lime: #cdf564; --ink: #131917; --muted: #5b6460; --line: #d8dcd7; --soft: #f2f3f0; }
  * { box-sizing: border-box; }
`;

const coverHtml = `<!doctype html>
<html lang="id"><head><meta charset="utf-8"><title>Buku Panduan Pengujian Tim</title>
<style>
  ${baseCss}
  @page { size: A4; margin: 0; }
  html, body { margin: 0; padding: 0; }
  body { font-family: "Segoe UI", "Helvetica Neue", Arial, sans-serif; }
  .cover { width: 210mm; height: 297mm; background: var(--brand); color: #fff; position: relative; overflow: hidden; padding: 24mm 22mm 20mm; display: flex; flex-direction: column; }
  .glow { position: absolute; width: 140mm; height: 140mm; border-radius: 50%; background: rgba(205,245,100,0.08); right: -55mm; top: -45mm; }
  .glow2 { position: absolute; width: 80mm; height: 80mm; border-radius: 50%; border: 1px solid rgba(205,245,100,0.25); left: -28mm; bottom: 32mm; }
  .top { display: flex; justify-content: space-between; align-items: flex-start; position: relative; }
  .brand { font-size: 44px; font-weight: 650; letter-spacing: -1.2px; line-height: 1; }
  .tag { color: var(--lime); font-size: 9pt; font-weight: 600; letter-spacing: 2.2px; text-transform: uppercase; margin-top: 6px; }
  .doc-code { color: var(--lime); font-family: Consolas, monospace; font-size: 10pt; border: 1px solid rgba(205,245,100,0.45); padding: 6px 10px; border-radius: 4px; }
  .main { margin-top: 72mm; position: relative; }
  .eyebrow { color: var(--lime); font-size: 9.5pt; font-weight: 600; letter-spacing: 2.4px; text-transform: uppercase; margin-bottom: 10px; }
  h1 { font-size: 42px; line-height: 1.08; letter-spacing: -0.8px; margin: 0; font-weight: 650; max-width: 150mm; }
  .rule { width: 62px; height: 5px; background: var(--lime); border-radius: 2px; margin: 20px 0 16px; }
  .subtitle { color: #cfe0d7; font-size: 13pt; line-height: 1.5; max-width: 130mm; margin: 0; }
  .bottom { margin-top: auto; position: relative; border-top: 1px solid rgba(255,255,255,0.22); padding-top: 12px; display: grid; grid-template-columns: 1.2fr 1fr 1.3fr; gap: 14px; font-size: 8.8pt; color: #b9d0c5; }
  .bottom .label { color: var(--lime); text-transform: uppercase; letter-spacing: 1.3px; font-size: 7.2pt; font-weight: 600; margin-bottom: 4px; }
  .bottom .value { color: #fff; font-size: 9.4pt; line-height: 1.45; word-break: break-word; }
  .note { margin-top: 10px; color: #8fb0a1; font-size: 7.8pt; }
</style></head>
<body>
  <div class="cover">
    <div class="glow"></div><div class="glow2"></div>
    <div class="top">
      <div><div class="brand">Louis</div></div>
      <div class="doc-code">DOC 22 / MANUAL</div>
    </div>
    <div class="main">
      <div class="eyebrow">Buku Panduan</div>
      <h1>Panduan Pengujian Tim</h1>
      <div class="rule"></div>
      <p class="subtitle">Langkah, skenario, format laporan temuan, dan daftar periksa untuk menguji aplikasi Louis secara manual.</p>
    </div>
    <div class="bottom">
      <div><div class="label">Produksi</div><div class="value">https://louis-agent.vercel.app</div></div>
      <div><div class="label">Versi</div><div class="value">1.0 · 3 Januari 2027</div></div>
      <div><div class="label">Untuk</div><div class="value">Tim Louis — Tech League 2026<br>Software Development</div></div>
    </div>
    <div class="note">Dokumen internal tim. Gunakan data sintetis dan jangan sebarkan kredensial.</div>
  </div>
</body></html>`;

const bodyCss = `
  ${baseCss}
  @page { size: A4; }
  html, body { margin: 0; padding: 0; }
  body { font-family: "Segoe UI", "Helvetica Neue", Arial, sans-serif; color: var(--ink); font-size: 9.8pt; line-height: 1.5; }
  .toc-title { color: var(--brand); font-size: 21pt; font-weight: 650; letter-spacing: -0.3px; margin: 0 0 4px; }
  .toc-sub { color: var(--muted); font-size: 9.5pt; margin: 0 0 18px; padding-bottom: 10px; border-bottom: 2px solid var(--lime); }
  .toc ol { list-style: none; padding: 0; margin: 0; }
  .toc > ol > li { display: flex; align-items: baseline; gap: 6px; padding: 8px 0; border-bottom: 1px solid var(--line); font-size: 10.5pt; }
  .toc .toc-text { font-weight: 500; }
  .toc .toc-dots { flex: 1; border-bottom: 1px dotted #aeb8b2; transform: translateY(-3px); }
  .toc .toc-page { font-family: Consolas, monospace; font-size: 9.5pt; color: var(--brand); font-weight: 600; min-width: 18px; text-align: right; }
  .toc-note { margin-top: 18px; padding: 9px 12px; background: var(--soft); border-left: 3px solid var(--lime); color: #33403a; font-size: 8.8pt; }
  h2 { break-before: page; color: var(--brand); font-size: 18.5pt; line-height: 1.2; letter-spacing: -0.3px; margin: 0 0 10px; padding-bottom: 7px; border-bottom: 2px solid var(--lime); }
  h3 { color: var(--brand); font-size: 12.2pt; margin: 17px 0 5px; break-after: avoid; }
  .preamble-title { color: var(--brand); font-size: 12.2pt; font-weight: 600; margin: 22px 0 6px; }
  p { margin: 0 0 8px; }
  strong { font-weight: 600; }
  code { font-family: Consolas, "Cascadia Mono", monospace; font-size: 8.5pt; background: #edf0ec; padding: 1px 4px; border-radius: 3px; }
  pre { background: var(--brand); color: #e9f1ec; padding: 10px 12px; border-radius: 5px; font-family: Consolas, monospace; font-size: 8.5pt; line-height: 1.55; white-space: pre-wrap; break-inside: avoid; margin: 8px 0 12px; }
  pre code { background: transparent; color: inherit; padding: 0; }
  blockquote { margin: 8px 0 12px; padding: 8px 12px; border-left: 3px solid var(--lime); background: var(--soft); color: #33403a; font-size: 9pt; break-inside: avoid; }
  blockquote p { margin: 0; }
  table { width: 100%; border-collapse: collapse; margin: 6px 0 14px; font-size: 8.2pt; line-height: 1.42; }
  thead { display: table-header-group; }
  tr { break-inside: avoid; }
  th { text-align: left; background: var(--brand); color: #fff; font-weight: 600; padding: 6px 7px; border: 1px solid #0a2e23; }
  td { padding: 5px 7px; border: 1px solid var(--line); vertical-align: top; }
  tbody tr:nth-child(even) td { background: #f7f8f6; }
  th.status-col, td.status-col { width: 40px; text-align: center; }
  .cbox { display: inline-block; width: 10px; height: 10px; border: 1.3px solid var(--brand); border-radius: 2px; vertical-align: -1px; background: #fff; }
  ul, ol { margin: 4px 0 10px; padding-left: 18px; }
  li { margin: 2px 0; }
  ul.checklist { list-style: none; padding-left: 0; margin-top: 8px; }
  ul.checklist li { display: flex; gap: 9px; align-items: flex-start; padding: 7px 0; border-bottom: 1px solid #e5e9e4; }
  ul.checklist .cbox { margin-top: 3px; flex-shrink: 0; }
  .url { color: var(--brand); font-weight: 500; word-break: break-word; }
`;

const markdown = readFileSync(mdPath, 'utf8');
const { html, headings, toc } = convert(markdown);

function buildBody(tocPages = {}) {
  const tocHtml = toc
    .map(
      (item) =>
        `<li><span class="toc-text">${escapeHtml(item.text)}</span><span class="toc-dots"></span><span class="toc-page">${tocPages[item.id] ?? '—'}</span></li>`
    )
    .join('');
  const firstH2 = html.indexOf('<h2');
  const preamble = firstH2 >= 0 ? html.slice(0, firstH2) : html;
  const rest = firstH2 >= 0 ? html.slice(firstH2) : '';
  return `<!doctype html>
<html lang="id"><head><meta charset="utf-8"><title>Buku Panduan Pengujian Tim</title>
<style>${bodyCss}</style></head>
<body>
  <section class="toc">
    <div class="toc-title">Daftar Isi</div>
    <p class="toc-sub">Buku Panduan Pengujian Tim · Louis · Tech League 2026</p>
    <ol>${tocHtml}</ol>
    <p class="toc-note">Nomor halaman mengacu pada nomor halaman di bagian bawah dokumen ini. Setiap bagian dimulai di halaman baru agar mudah dicetak dan dicentang saat pengujian.</p>
    <div class="preamble-title">Tentang panduan ini</div>
    ${preamble}
  </section>
  <main>${rest}</main>
</body></html>`;
}

const headingsJsonPath = path.join(tmp, 'headings.json');
const mapJsonPath = path.join(tmp, 'pages.json');
const helperPath = path.join(tmp, 'pdf_finish.py');
writeFileSync(headingsJsonPath, JSON.stringify(headings, null, 2), 'utf8');

const pythonHelper = `
import json, re, sys
from pypdf import PdfReader, PdfWriter

def norm(s):
    return re.sub(r'\\s+', ' ', s or '').strip()

mode = sys.argv[1]
if mode == 'pages':
    pdf_path, out_json, headings_path = sys.argv[2:5]
    reader = PdfReader(pdf_path)
    pages = [norm(page.extract_text() or '') for page in reader.pages]
    toc_pages = [i for i, text in enumerate(pages) if 'Daftar Isi' in text]
    start = (max(toc_pages) + 1) if toc_pages else 0
    headings = json.load(open(headings_path, encoding='utf-8'))
    result = {}
    for heading in headings:
        title = norm(heading['text'])
        found = None
        for i in range(start, len(pages)):
            if title in pages[i] or (len(title) > 28 and title[:28] in pages[i]):
                found = i + 1
                break
        result[heading['id']] = found
    json.dump({'pages': len(pages), 'map': result}, open(out_json, 'w', encoding='utf-8'))
elif mode == 'merge':
    cover_path, body_path, out_path, headings_path, map_path = sys.argv[2:7]
    cover = PdfReader(cover_path)
    body = PdfReader(body_path)
    writer = PdfWriter()
    for page in cover.pages:
        writer.add_page(page)
    offset = len(cover.pages)
    for page in body.pages:
        writer.add_page(page)
    writer.add_metadata({
        '/Title': 'Buku Panduan Pengujian Tim - Louis',
        '/Author': 'Tim Louis',
        '/Subject': 'Panduan manual testing aplikasi Louis untuk tim (Tech League 2026)',
        '/Creator': 'Louis build-manual-pdf',
        '/Keywords': 'Louis, manual testing, panduan, Tech League 2026',
    })
    headings = json.load(open(headings_path, encoding='utf-8'))
    page_map = json.load(open(map_path, encoding='utf-8'))['map']
    parent = None
    for heading in headings:
        page = page_map.get(heading['id'])
        if not page:
            continue
        idx = offset + page - 1
        if heading['level'] == 2:
            parent = writer.add_outline_item(heading['text'], idx)
        elif parent is not None:
            writer.add_outline_item(heading['text'], idx, parent=parent)
    writer.page_mode = '/UseOutlines'
    with open(out_path, 'wb') as fh:
        writer.write(fh)
`;
writeFileSync(helperPath, pythonHelper, 'utf8');

function runPython(args) {
  return execFileSync('python', [helperPath, ...args], {
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'pipe'],
  });
}

const browser = await chromium.launch();
try {
  // Cover: full-bleed, no header/footer.
  const coverPage = await browser.newPage();
  await coverPage.setContent(coverHtml, { waitUntil: 'load' });
  const coverPdf = path.join(tmp, 'cover.pdf');
  await coverPage.pdf({
    path: coverPdf,
    format: 'A4',
    printBackground: true,
    preferCSSPageSize: true,
    margin: { top: '0', right: '0', bottom: '0', left: '0' },
  });
  await coverPage.close();

  const headerTemplate = `
    <div style="width:100%;font-family:'Segoe UI',Arial,sans-serif;font-size:7.2px;color:#5b6460;padding:0 15mm;display:flex;justify-content:space-between;align-items:center;">
      <span>Louis · Buku Panduan Pengujian Tim</span><span>Tech League 2026 · Software Development</span>
    </div>`;
  const footerTemplate = `
    <div style="width:100%;font-family:'Segoe UI',Arial,sans-serif;font-size:7.2px;color:#5b6460;padding:0 15mm;display:flex;justify-content:space-between;align-items:center;">
      <span>Dokumen internal tim — gunakan data sintetis, jangan sebarkan kredensial</span>
      <span>Halaman <span class="pageNumber"></span> dari <span class="totalPages"></span></span>
    </div>`;

  async function renderBody(pdfPath, tocPages) {
    const page = await browser.newPage();
    await page.setContent(buildBody(tocPages), { waitUntil: 'load' });
    await page.pdf({
      path: pdfPath,
      format: 'A4',
      printBackground: true,
      displayHeaderFooter: true,
      headerTemplate,
      footerTemplate,
      margin: { top: '18mm', right: '15mm', bottom: '18mm', left: '15mm' },
      preferCSSPageSize: true,
    });
    await page.close();
  }

  // Pass 1: render, extract heading pages, then re-render TOC with page numbers.
  const pass1 = path.join(tmp, 'body-pass1.pdf');
  await renderBody(pass1, {});
  runPython(['pages', pass1, mapJsonPath, headingsJsonPath]);
  let pageData = JSON.parse(readFileSync(mapJsonPath, 'utf8'));
  let tocPages = pageData.map;

  const bodyPdf = path.join(tmp, 'body.pdf');
  await renderBody(bodyPdf, tocPages);
  runPython(['pages', bodyPdf, mapJsonPath, headingsJsonPath]);
  const finalPages = JSON.parse(readFileSync(mapJsonPath, 'utf8'));
  if (JSON.stringify(finalPages.map) !== JSON.stringify(tocPages)) {
    tocPages = finalPages.map;
    await renderBody(bodyPdf, tocPages);
    runPython(['pages', bodyPdf, mapJsonPath, headingsJsonPath]);
  }

  const missing = Object.entries(tocPages).filter(([, page]) => !page);
  if (missing.length) {
    console.warn('heading tanpa nomor halaman:', missing.map(([id]) => id).join(', '));
  }

  runPython([
    'merge',
    coverPdf,
    bodyPdf,
    outPath,
    headingsJsonPath,
    mapJsonPath,
  ]);
  console.log('PDF dibuat:', outPath);
  console.log('Halaman body:', finalPages.pages, '+ 1 sampul =', finalPages.pages + 1);
  for (const item of toc) {
    console.log(`  ${String(tocPages[item.id] ?? '-').padStart(2)}  ${item.text}`);
  }
} finally {
  await browser.close();
}
