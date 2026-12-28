import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const SITE_ORIGIN = 'https://3obhan.github.io';
const LASTMOD = '2026-12-27';

// Load site-data.js and poems-data.js in a minimal sandbox
const ctx = { window: {} };
vm.runInNewContext(fs.readFileSync(path.join(ROOT, 'site-data.js'), 'utf8'), ctx);
vm.runInNewContext(fs.readFileSync(path.join(ROOT, 'poems-data.js'), 'utf8'), ctx);

const DATA = ctx.window.SG_DATA || ctx.window.SITE_DATA || {};
const POEMS = ctx.window.SG_POEMS || [];

function esc(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function stripTrim(str, maxLen = 155) {
  const clean = String(str ?? '').replace(/\s+/g, ' ').trim();
  if (clean.length <= maxLen) return clean;
  return clean.slice(0, maxLen - 1).trimEnd() + '…';
}

function absAsset(relPath, fallback = '/assets/about_page.jpg') {
  if (!relPath) return SITE_ORIGIN + fallback;
  if (/^https?:\/\//i.test(relPath)) return relPath;
  const normalized = relPath.replace(/^\.\//, '/').replace(/^\/?/, '/');
  return SITE_ORIGIN + normalized;
}

function relAsset(relPath, depth = 3) {
  if (!relPath) return '';
  if (/^https?:\/\//i.test(relPath)) return relPath;
  const prefix = '../'.repeat(depth);
  return prefix + relPath.replace(/^\.\//, '').replace(/^\/+/, '');
}

function writePage(relDir, html) {
  const dir = path.join(ROOT, relDir);
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, 'index.html'), html, 'utf8');
}

function groupCouplets(poem) {
  const rows = [];
  const verses = poem.verses || [];
  let i = 0;
  while (i < verses.length) {
    const v = verses[i];
    if (!v.text || !v.text.trim()) {
      rows.push({ blank: true });
      i += 1;
      continue;
    }
    if (v.pos === 0 && i + 1 < verses.length && verses[i + 1].pos === 1) {
      rows.push({ left: v.text, right: verses[i + 1].text });
      i += 2;
      continue;
    }
    rows.push({ left: v.text });
    i += 1;
  }
  return rows;
}

function renderShell({
  relDir,
  section,
  lang = 'fa',
  title,
  description,
  ogImage,
  jsonLd,
  breadcrumbHtml,
  cardHtml,
  headRedirectScript = '',
  appVersion = '',
}) {
  const depth = relDir.replace(/\/+$/, '').split('/').length;
  const rootRel = '../'.repeat(depth);
  const canonical = `${SITE_ORIGIN}/${relDir.replace(/^\/+|\/+$/g, '')}/`;
  const dir = lang === 'fa' ? 'rtl' : 'ltr';
  const bodyCls = lang === 'fa' ? 'lang-fa' : 'lang-en';
  const safeDesc = stripTrim(description, 158);
  const safeImg = absAsset(ogImage);
  const ldScript = jsonLd
    ? `<script type="application/ld+json">\n${JSON.stringify(jsonLd, null, 2).replace(/</g, '\\u003c')}\n  </script>`
    : '';
  const appScriptSrc = `${rootRel}app.js${appVersion ? `?v=${appVersion}` : ''}`;

  return `<!doctype html>
<html lang="${lang}" dir="${dir}">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${esc(title)}</title>
  <meta name="description" content="${esc(safeDesc)}" />
  <link rel="canonical" href="${esc(canonical)}" />
  <meta property="og:type" content="article" />
  <meta property="og:site_name" content="Sobhan Ganji · سبحان گنجی" />
  <meta property="og:title" content="${esc(title)}" />
  <meta property="og:description" content="${esc(safeDesc)}" />
  <meta property="og:url" content="${esc(canonical)}" />
  <meta property="og:image" content="${esc(safeImg)}" />
  <meta name="twitter:card" content="summary_large_image" />
  <meta name="twitter:title" content="${esc(title)}" />
  <meta name="twitter:description" content="${esc(safeDesc)}" />
  <meta name="twitter:image" content="${esc(safeImg)}" />
  <link rel="icon" type="image/png" href="${rootRel}favicon-96x96.png?v=20261215" sizes="96x96" />
  <link rel="icon" type="image/x-icon" href="${rootRel}favicon.ico?v=20261215" />
  <link rel="apple-touch-icon" sizes="180x180" href="${rootRel}apple-touch-icon.png?v=20261215" />
  <meta name="apple-mobile-web-app-title" content="Sobhan Ganji" />
  <link rel="manifest" href="${rootRel}site.webmanifest" />
  ${ldScript}
  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
  <link href="https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;600;700&family=JetBrains+Mono:wght@500;700&family=Oswald:wght@500;600;700&family=Vazirmatn:wght@400;600;700;800&display=swap" rel="stylesheet" />
  <link rel="stylesheet" href="${rootRel}styles.css" />
  ${headRedirectScript}
</head>
<body class="${bodyCls}" data-page="item" data-section="${section}" data-default-lang="${lang}" data-root="${rootRel.replace(/\/$/, '')}">
  <div id="sg-header"></div>
  <main class="seo-item-stage">
    <div class="container">
      <nav class="seo-item-crumb" aria-label="Breadcrumb">
        ${breadcrumbHtml}
      </nav>
      <article class="seo-item-card" dir="${dir}">
        ${cardHtml}
      </article>
    </div>
  </main>
  <div id="sg-footer"></div>
  <script src="${rootRel}site-data.js"></script>
  <script src="${appScriptSrc}"></script>
</body>
</html>
`;
}

function buildHeadRedirect(paramKey, targetKey, targetVal) {
  return `<script>(function(){try{var sp=new URLSearchParams(window.location.search||'');if(sp.get(${JSON.stringify(paramKey)})){sp.set(${JSON.stringify(targetKey)},${JSON.stringify(targetVal)});window.location.replace('../?'+sp.toString()+window.location.hash);}}catch(e){}})();</script>`;
}

function shareBtn(canonical, title, label = 'اشتراک‌گذاری') {
  return `<button type="button" class="sg-share-btn sg-share-btn--kindle" data-share-url="${esc(canonical)}" data-share-title="${esc(title)}">${esc(label)}</button>`;
}

const sitemapUrls = [
  { loc: '/', priority: '1.0', freq: 'weekly' },
  { loc: '/listen/', priority: '0.9', freq: 'monthly' },
  { loc: '/listen/music/', priority: '0.85', freq: 'monthly' },
  { loc: '/listen/podcasts/', priority: '0.85', freq: 'weekly' },
  { loc: '/watch/', priority: '0.9', freq: 'monthly' },
  { loc: '/watch/films/', priority: '0.85', freq: 'monthly' },
  { loc: '/watch/videos/', priority: '0.85', freq: 'monthly' },
  { loc: '/watch/designs/', priority: '0.85', freq: 'monthly' },
  { loc: '/read/', priority: '0.9', freq: 'monthly' },
  { loc: '/read/books/', priority: '0.85', freq: 'monthly' },
  { loc: '/read/poems/', priority: '0.9', freq: 'monthly' },
  { loc: '/read/notes/', priority: '0.85', freq: 'monthly' },
  { loc: '/do/', priority: '0.85', freq: 'monthly' },
  { loc: '/do/mantec/', priority: '0.8', freq: 'monthly' },
  { loc: '/do/mr-judge/', priority: '0.8', freq: 'monthly' },
  { loc: '/do/vajhe-tasfie/', priority: '0.8', freq: 'monthly' },
];

// 1. POEMS (201)
POEMS.forEach((poem, idx) => {
  const relDir = `read/poems/${poem.id}`;
  const canonical = `${SITE_ORIGIN}/${relDir}/`;
  const prev = idx > 0 ? POEMS[idx - 1] : null;
  const next = idx < POEMS.length - 1 ? POEMS[idx + 1] : null;
  const firstLines = (poem.verses || [])
    .map((v) => v.text.trim())
    .filter(Boolean)
    .slice(0, 4)
    .join(' / ');
  const fullText = (poem.verses || []).map((v) => v.text).join('\n').trim();
  const title = `${poem.title} — ${poem.categoryLabelFa} | شعرهای سبحان گنجی`;
  const desc = `${poem.title} (${poem.categoryLabelFa}) — سبحان گنجی: ${firstLines}`;

  const bodyHtml = groupCouplets(poem)
    .map((row) => {
      if (row.blank) return '<div class="seo-poem-gap"></div>';
      if (row.right) {
        return `<div class="seo-poem-couplet"><div>${esc(row.left)}</div><div>${esc(row.right)}</div></div>`;
      }
      return `<p class="seo-poem-line">${esc(row.left)}</p>`;
    })
    .join('\n          ');

  const html = renderShell({
    relDir,
    section: 'read',
    lang: 'fa',
    title,
    description: desc,
    ogImage: '/assets/read_page.jpg',
    jsonLd: {
      '@context': 'https://schema.org',
      '@type': 'CreativeWork',
      name: poem.title,
      author: { '@type': 'Person', name: 'سبحان گنجی', alternateName: 'Sobhan Ganji', url: SITE_ORIGIN + '/' },
      inLanguage: 'fa',
      genre: poem.categoryLabelFa,
      url: canonical,
      text: fullText.slice(0, 4000),
    },
    breadcrumbHtml: `<div><a href="../../../">خانه</a> / <a href="../../">خواندنی</a> / <a href="../">شعرها</a> / <span>${esc(poem.title)}</span></div>
        <a href="../?cat=${encodeURIComponent(poem.category)}&amp;poem=${encodeURIComponent(poem.id)}">باز کردن در کتاب‌خوان کیندل ←</a>`,
    cardHtml: `<p class="seo-item-kicker">${esc(poem.categoryLabelFa)} · سبحان گنجی</p>
        <h1 class="seo-item-title">${esc(poem.title)}</h1>
        <hr class="seo-item-divider" />
        <div class="seo-poem-body">
          ${bodyHtml}
        </div>
        <div class="seo-item-actions">
          ${shareBtn(canonical, `${poem.title} — سبحان گنجی`, 'اشتراک‌گذاری شعر')}
          <a class="btn radio-btn-light" href="../?cat=${encodeURIComponent(poem.category)}&amp;poem=${encodeURIComponent(poem.id)}">نمایش در کیندل</a>
        </div>
        <nav class="seo-item-pager" aria-label="Poem navigation">
          ${prev ? `<a href="../${encodeURIComponent(prev.id)}/">→ ${esc(prev.title)}</a>` : '<span></span>'}
          ${next ? `<a href="../${encodeURIComponent(next.id)}/">${esc(next.title)} ←</a>` : '<span></span>'}
        </nav>`,
  });
  writePage(relDir, html);
  sitemapUrls.push({ loc: `/${relDir}/`, priority: '0.75', freq: 'yearly' });
});

// 2. BOOKS (Persian + English)
const allBooks = [
  ...(DATA.STORE_BOOKS || []).map((b) => ({ ...b, isEn: false })),
  ...(DATA.ENGLISH_BOOKS || []).map((b) => ({ ...b, isEn: true })),
];
allBooks.forEach((book, idx) => {
  const relDir = `read/books/${book.id}`;
  const canonical = `${SITE_ORIGIN}/${relDir}/`;
  const prev = idx > 0 ? allBooks[idx - 1] : null;
  const next = idx < allBooks.length - 1 ? allBooks[idx + 1] : null;
  const displayTitle = book.isEn ? book.titleEn || book.title : book.title;
  const altTitle = book.isEn ? book.title : book.titleEn || '';
  const title = book.isEn
    ? `${displayTitle} — Book by Sobhan Ganji`
    : `${displayTitle}${altTitle && altTitle !== displayTitle ? ` (${altTitle})` : ''} — کتاب‌های سبحان گنجی`;
  const desc = book.isEn
    ? `${displayTitle} by Sobhan Ganji. ${book.typeEn || ''} ${book.year || ''}`.trim()
    : `${displayTitle} — سبحان گنجی. ${book.description || book.excerpt || ''}`;
  const coverAbs = book.coverUrl ? absAsset(book.coverUrl) : absAsset('/assets/read_page.jpg');
  const coverSrc = book.coverUrl ? relAsset(book.coverUrl, 3) : '';
  const extLinks = [];
  if (book.amazonUrl) extLinks.push(`<a class="btn btn-red" href="${esc(book.amazonUrl)}" target="_blank" rel="noopener noreferrer">${book.isEn ? 'Buy on Amazon ↗' : 'آمازون ↗'}</a>`);
  if (book.appleBooksUrl) extLinks.push(`<a class="btn radio-btn-light" href="${esc(book.appleBooksUrl)}" target="_blank" rel="noopener noreferrer">${book.isEn ? 'Apple Books ↗' : 'اپل بوکس ↗'}</a>`);

  const html = renderShell({
    relDir,
    section: 'read',
    lang: book.isEn ? 'en' : 'fa',
    title,
    description: desc,
    ogImage: coverAbs,
    jsonLd: {
      '@context': 'https://schema.org',
      '@type': 'Book',
      name: displayTitle,
      alternateName: altTitle || undefined,
      author: { '@type': 'Person', name: 'Sobhan Ganji', alternateName: 'سبحان گنجی', url: SITE_ORIGIN + '/' },
      inLanguage: book.isEn ? 'en' : 'fa',
      datePublished: book.year ? String(book.year) : undefined,
      image: coverAbs,
      url: canonical,
      sameAs: [book.amazonUrl, book.appleBooksUrl].filter(Boolean),
    },
    breadcrumbHtml: `<div><a href="../../../">${book.isEn ? 'Home' : 'خانه'}</a> / <a href="../../">${book.isEn ? 'Read' : 'خواندنی'}</a> / <a href="../">${book.isEn ? 'Books' : 'کتاب‌ها'}</a> / <span>${esc(displayTitle)}</span></div>
        <a href="../?book=${encodeURIComponent(book.id)}&amp;lang=${book.isEn ? 'en' : 'fa'}">${book.isEn ? 'Open in Kindle Reader →' : 'باز کردن در کتاب‌خوان کیندل ←'}</a>`,
    cardHtml: `<p class="seo-item-kicker">${esc(book.isEn ? (book.typeEn || 'Book') : (book.type || 'کتاب'))}${book.year ? ' · ' + esc(book.year) : ''}</p>
        <h1 class="seo-item-title">${esc(displayTitle)}</h1>
        ${coverSrc ? `<img class="seo-item-cover" src="${esc(coverSrc)}" alt="${esc(displayTitle)}" />` : ''}
        ${book.description ? `<p class="seo-item-sub">${esc(book.description)}</p>` : ''}
        ${book.excerpt ? `<hr class="seo-item-divider" /><blockquote class="seo-poem-body" style="margin:0;white-space:pre-line;border-inline-start:3px solid #e7010e;padding-inline-start:16px;">${esc(book.excerpt)}</blockquote>` : ''}
        <div class="seo-item-actions">
          ${shareBtn(canonical, displayTitle, book.isEn ? 'Share Book' : 'اشتراک‌گذاری کتاب')}
          ${extLinks.join('\n          ')}
        </div>
        <nav class="seo-item-pager" aria-label="Book navigation">
          ${prev ? `<a href="../${encodeURIComponent(prev.id)}/">${book.isEn ? '←' : '→'} ${esc(prev.isEn ? prev.titleEn || prev.title : prev.title)}</a>` : '<span></span>'}
          ${next ? `<a href="../${encodeURIComponent(next.id)}/">${esc(next.isEn ? next.titleEn || next.title : next.title)} ${book.isEn ? '→' : '←'}</a>` : '<span></span>'}
        </nav>`,
  });
  writePage(relDir, html);
  sitemapUrls.push({ loc: `/${relDir}/`, priority: '0.8', freq: 'yearly' });
});

// 3. NOTES (15)
const notes = DATA.NOTES_DATA || [];
notes.forEach((note, idx) => {
  const relDir = `read/notes/${note.id}`;
  const canonical = `${SITE_ORIGIN}/${relDir}/`;
  const prev = idx > 0 ? notes[idx - 1] : null;
  const next = idx < notes.length - 1 ? notes[idx + 1] : null;
  const title = `${note.title} — یادداشت‌های سبحان گنجی`;
  const desc = `${note.title} (${note.subtitle || 'یادداشت'}) — ${note.description || ''}`;
  const html = renderShell({
    relDir,
    section: 'read',
    lang: 'fa',
    title,
    description: desc,
    ogImage: '/assets/read_page.jpg',
    jsonLd: {
      '@context': 'https://schema.org',
      '@type': 'Article',
      headline: note.title,
      author: { '@type': 'Person', name: 'سبحان گنجی', alternateName: 'Sobhan Ganji', url: SITE_ORIGIN + '/' },
      inLanguage: 'fa',
      url: canonical,
      description: stripTrim(desc, 220),
    },
    breadcrumbHtml: `<div><a href="../../../">خانه</a> / <a href="../../">خواندنی</a> / <a href="../">یادداشت‌ها</a> / <span>${esc(note.title)}</span></div>
        <a href="../?note=${encodeURIComponent(note.id)}">باز کردن در کتاب‌خوان کیندل ←</a>`,
    cardHtml: `<p class="seo-item-kicker">${esc(note.subtitle || 'یادداشت')}</p>
        <h1 class="seo-item-title">${esc(note.title)}</h1>
        <hr class="seo-item-divider" />
        <div class="seo-item-sub" style="white-space:pre-line;">${esc(note.description || '')}</div>
        <div class="seo-item-actions">
          ${shareBtn(canonical, `${note.title} — سبحان گنجی`, 'اشتراک‌گذاری یادداشت')}
          <a class="btn radio-btn-light" href="../?note=${encodeURIComponent(note.id)}">نمایش در کیندل</a>
        </div>
        <nav class="seo-item-pager" aria-label="Note navigation">
          ${prev ? `<a href="../${encodeURIComponent(prev.id)}/">→ ${esc(prev.title)}</a>` : '<span></span>'}
          ${next ? `<a href="../${encodeURIComponent(next.id)}/">${esc(next.title)} ←</a>` : '<span></span>'}
        </nav>`,
  });
  writePage(relDir, html);
  sitemapUrls.push({ loc: `/${relDir}/`, priority: '0.75', freq: 'yearly' });
});

// 4. ALBUMS / MUSIC (11)
const albums = DATA.STORE_ALBUMS || [];
albums.forEach((album, idx) => {
  const relDir = `listen/music/${album.id}`;
  const canonical = `${SITE_ORIGIN}/${relDir}/`;
  const prev = idx > 0 ? albums[idx - 1] : null;
  const next = idx < albums.length - 1 ? albums[idx + 1] : null;
  const tracks = album.tracks || [];
  const trackNames = tracks.map((t) => t.title).join('، ');
  const title = `${album.title}${album.titleEn ? ` (${album.titleEn})` : ''} — موسیقی سبحان گنجی`;
  const desc = `آلبوم ${album.title} اثر سبحان گنجی شامل قطعات: ${trackNames}`;
  const coverAbs = absAsset(album.artworkUrl || '/assets/listen_page.jpg');
  const coverSrc = album.artworkUrl ? relAsset(album.artworkUrl, 3) : '';
  const trackListHtml = tracks
    .map((t, ti) => {
      const poetStr = t.poet ? `<span class="seo-track-meta">شاعر: ${esc(t.poet)}</span>` : '';
      const durStr = t.duration ? `<span class="seo-track-meta font-mono-tabular">${esc(t.duration)}</span>` : '';
      return `<li class="seo-track-item"><div><strong>${ti + 1}. ${esc(t.title)}</strong>${t.titleEn ? ` <span class="seo-track-meta">(${esc(t.titleEn)})</span>` : ''}${poetStr ? `<br/>${poetStr}` : ''}</div><div>${durStr}</div></li>`;
    })
    .join('\n          ');

  const html = renderShell({
    relDir,
    section: 'listen',
    lang: 'fa',
    title,
    description: desc,
    ogImage: coverAbs,
    headRedirectScript: buildHeadRedirect('track', 'album', album.id),
    appVersion: '20261228',
    jsonLd: {
      '@context': 'https://schema.org',
      '@type': 'MusicAlbum',
      name: album.title,
      alternateName: album.titleEn || undefined,
      byArtist: { '@type': 'MusicGroup', name: 'Sobhan Ganji', alternateName: 'سبحان گنجی', url: SITE_ORIGIN + '/' },
      image: coverAbs,
      url: canonical,
      numTracks: tracks.length,
      track: tracks.map((t, ti) => ({
        '@type': 'MusicRecording',
        name: t.title,
        position: ti + 1,
      })),
    },
    breadcrumbHtml: `<div><a href="../../../">خانه</a> / <a href="../../">شنیدنی</a> / <a href="../">موسیقی</a> / <span>${esc(album.title)}</span></div>
        <a href="../?album=${encodeURIComponent(album.id)}">پخش در آیپاد کلاسیک ←</a>`,
    cardHtml: `<p class="seo-item-kicker">${esc(album.releaseKind || 'آلبوم')} · ${esc(album.year || '')}</p>
        <h1 class="seo-item-title">${esc(album.title)}${album.titleEn ? ` <span style="font-weight:600;color:#52525b;font-size:0.65em;">(${esc(album.titleEn)})</span>` : ''}</h1>
        ${coverSrc ? `<img class="seo-item-cover" src="${esc(coverSrc)}" alt="${esc(album.title)}" />` : ''}
        ${album.description ? `<p class="seo-item-sub">${esc(album.description)}</p>` : ''}
        <ul class="seo-track-list">
          ${trackListHtml}
        </ul>
        <div class="seo-item-actions">
          ${shareBtn(canonical, `${album.title} — سبحان گنجی`, 'اشتراک‌گذاری آلبوم')}
          <a class="btn btn-red" href="../?album=${encodeURIComponent(album.id)}">پخش در پلیر سایت</a>
          ${album.spotifyUrl ? `<a class="btn radio-btn-light" href="${esc(album.spotifyUrl)}" target="_blank" rel="noopener noreferrer">اسپاتیفای ↗</a>` : ''}
          ${album.appleMusicUrl ? `<a class="btn radio-btn-light" href="${esc(album.appleMusicUrl)}" target="_blank" rel="noopener noreferrer">اپل میوزیک ↗</a>` : ''}
        </div>
        <nav class="seo-item-pager" aria-label="Album navigation">
          ${prev ? `<a href="../${encodeURIComponent(prev.id)}/">→ ${esc(prev.title)}</a>` : '<span></span>'}
          ${next ? `<a href="../${encodeURIComponent(next.id)}/">${esc(next.title)} ←</a>` : '<span></span>'}
        </nav>`,
  });
  writePage(relDir, html);
  sitemapUrls.push({ loc: `/${relDir}/`, priority: '0.8', freq: 'monthly' });
});

// 5. PODCASTS (4)
const podcasts = DATA.PODCASTS_DATA || [];
podcasts.forEach((show, idx) => {
  const relDir = `listen/podcasts/${show.id}`;
  const canonical = `${SITE_ORIGIN}/${relDir}/`;
  const prev = idx > 0 ? podcasts[idx - 1] : null;
  const next = idx < podcasts.length - 1 ? podcasts[idx + 1] : null;
  const eps = show.episodes || [];
  const title = `${show.title} — پادکست‌های سبحان گنجی`;
  const desc = `${show.title} — ${show.description || show.tagline || ''}`;
  const coverAbs = absAsset(show.coverUrl || '/assets/listen_page.jpg');
  const coverSrc = show.coverUrl ? relAsset(show.coverUrl, 3) : '';
  const epListHtml = eps
    .slice(0, 40)
    .map((ep, ei) => `<li class="seo-track-item"><div><strong>${ei + 1}. ${esc(ep.title)}</strong>${ep.pubDate ? `<br/><span class="seo-track-meta">${esc(ep.pubDate)}</span>` : ''}</div></li>`)
    .join('\n          ');

  const html = renderShell({
    relDir,
    section: 'listen',
    lang: 'fa',
    title,
    description: desc,
    ogImage: coverAbs,
    headRedirectScript: buildHeadRedirect('ep', 'show', show.id),
    appVersion: '20261228',
    jsonLd: {
      '@context': 'https://schema.org',
      '@type': 'PodcastSeries',
      name: show.title,
      alternateName: show.titleEn || undefined,
      author: { '@type': 'Person', name: 'سبحان گنجی', alternateName: 'Sobhan Ganji' },
      description: stripTrim(desc, 260),
      url: canonical,
      webFeed: show.rssUrl || undefined,
    },
    breadcrumbHtml: `<div><a href="../../../">خانه</a> / <a href="../../">شنیدنی</a> / <a href="../">پادکست‌ها</a> / <span>${esc(show.title)}</span></div>
        <a href="../?show=${encodeURIComponent(show.id)}">شنیدن در رادیو ←</a>`,
    cardHtml: `<p class="seo-item-kicker">پادکست · سبحان گنجی</p>
        <h1 class="seo-item-title">${esc(show.title)}</h1>
        ${coverSrc ? `<img class="seo-item-cover" src="${esc(coverSrc)}" alt="${esc(show.title)}" />` : ''}
        <p class="seo-item-sub">${esc(show.description || show.tagline || '')}</p>
        ${epListHtml ? `<ul class="seo-track-list">${epListHtml}</ul>` : ''}
        <div class="seo-item-actions">
          ${shareBtn(canonical, `${show.title} — سبحان گنجی`, 'اشتراک‌گذاری پادکست')}
          <a class="btn btn-red" href="../?show=${encodeURIComponent(show.id)}">پخش در رادیو</a>
          ${show.channelUrl ? `<a class="btn radio-btn-light" href="${esc(show.channelUrl)}" target="_blank" rel="noopener noreferrer">${esc(show.channelLabel || 'کانال')} ↗</a>` : ''}
        </div>
        <nav class="seo-item-pager" aria-label="Podcast navigation">
          ${prev ? `<a href="../${encodeURIComponent(prev.id)}/">→ ${esc(prev.title)}</a>` : '<span></span>'}
          ${next ? `<a href="../${encodeURIComponent(next.id)}/">${esc(next.title)} ←</a>` : '<span></span>'}
        </nav>`,
  });
  writePage(relDir, html);
  sitemapUrls.push({ loc: `/${relDir}/`, priority: '0.8', freq: 'weekly' });
});

// 6. FILMS (16)
const films = DATA.STORE_FILMS || [];
films.forEach((film, idx) => {
  const relDir = `watch/films/${film.id}`;
  const canonical = `${SITE_ORIGIN}/${relDir}/`;
  const prev = idx > 0 ? films[idx - 1] : null;
  const next = idx < films.length - 1 ? films[idx + 1] : null;
  const title = `${film.title}${film.titleEn ? ` (${film.titleEn})` : ''} — فیلم‌های سبحان گنجی`;
  const desc = `فیلم ${film.title} ساخته سبحان گنجی (${film.year || ''}). ${film.synopsis || ''}`;
  const embedHtml = film.youtubeId
    ? `<div class="seo-item-video"><iframe title="${esc(film.title)}" src="https://www.youtube.com/embed/${encodeURIComponent(film.youtubeId)}?rel=0" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" allowfullscreen loading="lazy"></iframe></div>`
    : '';

  const html = renderShell({
    relDir,
    section: 'watch',
    lang: 'fa',
    title,
    description: desc,
    ogImage: film.youtubeId ? `https://i.ytimg.com/vi/${film.youtubeId}/hqdefault.jpg` : '/assets/watch_page.jpg',
    jsonLd: {
      '@context': 'https://schema.org',
      '@type': 'Movie',
      name: film.title,
      alternateName: film.titleEn || undefined,
      director: { '@type': 'Person', name: 'Sobhan Ganji', alternateName: 'سبحان گنجی', url: SITE_ORIGIN + '/' },
      dateCreated: film.year ? String(film.year) : undefined,
      description: stripTrim(desc, 260),
      url: canonical,
    },
    breadcrumbHtml: `<div><a href="../../../">خانه</a> / <a href="../../">دیدنی</a> / <a href="../">فیلم‌ها</a> / <span>${esc(film.title)}</span></div>
        <a href="../?film=${encodeURIComponent(film.id)}">تماشا در تلویزیون ←</a>`,
    cardHtml: `<p class="seo-item-kicker">${esc(film.type || 'فیلم کوتاه')}${film.year ? ' · ' + esc(film.year) : ''}${film.duration ? ' · ' + esc(film.duration) : ''}</p>
        <h1 class="seo-item-title">${esc(film.title)}${film.titleEn ? ` <span style="font-weight:600;color:#52525b;font-size:0.65em;">(${esc(film.titleEn)})</span>` : ''}</h1>
        ${embedHtml}
        ${film.synopsis ? `<p class="seo-item-sub">${esc(film.synopsis)}</p>` : ''}
        ${film.directorNotes ? `<hr class="seo-item-divider" /><p class="seo-item-sub">${esc(film.directorNotes)}</p>` : ''}
        <div class="seo-item-actions">
          ${shareBtn(canonical, `${film.title} — سبحان گنجی`, 'اشتراک‌گذاری فیلم')}
          <a class="btn btn-red" href="../?film=${encodeURIComponent(film.id)}">پخش در تلویزیون سایت</a>
          ${film.youtubeUrl ? `<a class="btn radio-btn-light" href="${esc(film.youtubeUrl)}" target="_blank" rel="noopener noreferrer">یوتیوب ↗</a>` : ''}
        </div>
        <nav class="seo-item-pager" aria-label="Film navigation">
          ${prev ? `<a href="../${encodeURIComponent(prev.id)}/">→ ${esc(prev.title)}</a>` : '<span></span>'}
          ${next ? `<a href="../${encodeURIComponent(next.id)}/">${esc(next.title)} ←</a>` : '<span></span>'}
        </nav>`,
  });
  writePage(relDir, html);
  sitemapUrls.push({ loc: `/${relDir}/`, priority: '0.8', freq: 'yearly' });
});

// 7. VIDEO PLAYLISTS (3)
const playlists = DATA.VIDEO_PLAYLISTS_DATA || [];
playlists.forEach((pl, idx) => {
  const relDir = `watch/videos/${pl.id}`;
  const canonical = `${SITE_ORIGIN}/${relDir}/`;
  const prev = idx > 0 ? playlists[idx - 1] : null;
  const next = idx < playlists.length - 1 ? playlists[idx + 1] : null;
  const videos = pl.videos || [];
  const title = `${pl.title} — ویدیوهای سبحان گنجی`;
  const desc = `${pl.title} — ${pl.description || ''}`;
  const vidListHtml = videos
    .map((v, vi) => `<li class="seo-track-item"><div><strong>${vi + 1}. ${esc(v.title)}</strong></div>${v.videoId ? `<a class="seo-track-meta" href="https://www.youtube.com/watch?v=${encodeURIComponent(v.videoId)}" target="_blank" rel="noopener noreferrer">یوتیوب ↗</a>` : ''}</li>`)
    .join('\n          ');

  const html = renderShell({
    relDir,
    section: 'watch',
    lang: 'fa',
    title,
    description: desc,
    ogImage: '/assets/watch_page.jpg',
    headRedirectScript: buildHeadRedirect('video', 'playlist', pl.id),
    appVersion: '20261228',
    jsonLd: {
      '@context': 'https://schema.org',
      '@type': 'CollectionPage',
      name: pl.title,
      url: canonical,
      description: stripTrim(desc, 220),
    },
    breadcrumbHtml: `<div><a href="../../../">خانه</a> / <a href="../../">دیدنی</a> / <a href="../">ویدیوها</a> / <span>${esc(pl.title)}</span></div>
        <a href="../?playlist=${encodeURIComponent(pl.id)}">تماشا در تلویزیون ←</a>`,
    cardHtml: `<p class="seo-item-kicker">مجموعه ویدیو · سبحان گنجی</p>
        <h1 class="seo-item-title">${esc(pl.title)}</h1>
        ${pl.description ? `<p class="seo-item-sub">${esc(pl.description)}</p>` : ''}
        <ul class="seo-track-list">${vidListHtml}</ul>
        <div class="seo-item-actions">
          ${shareBtn(canonical, `${pl.title} — سبحان گنجی`, 'اشتراک‌گذاری لیست')}
          <a class="btn btn-red" href="../?playlist=${encodeURIComponent(pl.id)}">پخش در تلویزیون سایت</a>
          ${pl.youtubeUrl ? `<a class="btn radio-btn-light" href="${esc(pl.youtubeUrl)}" target="_blank" rel="noopener noreferrer">یوتیوب ↗</a>` : ''}
        </div>
        <nav class="seo-item-pager" aria-label="Playlist navigation">
          ${prev ? `<a href="../${encodeURIComponent(prev.id)}/">→ ${esc(prev.title)}</a>` : '<span></span>'}
          ${next ? `<a href="../${encodeURIComponent(next.id)}/">${esc(next.title)} ←</a>` : '<span></span>'}
        </nav>`,
  });
  writePage(relDir, html);
  sitemapUrls.push({ loc: `/${relDir}/`, priority: '0.75', freq: 'monthly' });
});

// 8. SITEMAP.XML
const sitemapXml =
  `<?xml version="1.0" encoding="UTF-8"?>\n` +
  `<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n` +
  sitemapUrls
    .map(
      (u) =>
        `  <url>\n    <loc>${SITE_ORIGIN}${u.loc}</loc>\n    <lastmod>${LASTMOD}</lastmod>\n    <changefreq>${u.freq}</changefreq>\n    <priority>${u.priority}</priority>\n  </url>`
    )
    .join('\n') +
  `\n</urlset>\n`;

fs.writeFileSync(path.join(ROOT, 'sitemap.xml'), sitemapXml, 'utf8');
console.log(
  `Generated SEO pages: ${POEMS.length} poems, ${allBooks.length} books, ${notes.length} notes, ${albums.length} albums, ${podcasts.length} podcasts, ${films.length} films, ${playlists.length} playlists. Total sitemap URLs: ${sitemapUrls.length}`
);
