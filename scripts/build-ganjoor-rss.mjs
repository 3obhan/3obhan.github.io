#!/usr/bin/env node
/**
 * Generates an Apple Podcasts / Spotify / Castbox-compatible RSS 2.0 XML feed
 * for «آوای گنجور» (Sobhan Ganji's published classical poetry recitations on Ganjoor).
 *
 * Usage:
 *   node scripts/build-ganjoor-rss.mjs
 *
 * Outputs (when target directories exist):
 *   - public/feeds/ganjoor.xml
 *   - github-pages/feeds/ganjoor.xml
 *   - feeds/ganjoor.xml (if invoked in a standalone GitHub Pages repo root)
 */

import fs from 'node:fs';
import path from 'node:path';

const SITE_URL = 'https://3obhan.github.io';
const FEED_SELF_URL = `${SITE_URL}/feeds/ganjoor.xml`;
const CHANNEL_URL = `${SITE_URL}/listen/podcasts/?show=ganjoor&lang=fa`;
const COVER_URL = `${SITE_URL}/assets/covers/podcast-ganjoor.jpg`;
const API_URL =
  'https://api.ganjoor.net/api/audio/published?Skip=0&Take=1000&SearchTerm=%D8%B3%D8%A8%D8%AD%D8%A7%D9%86%20%DA%AF%D9%86%D8%AC%DB%8C';
const ARTIST_NAME = 'سبحان گنجی';
const AUTHOR_EMAIL = 'Sobhan.Ganji@Yahoo.com';
const SHOW_TITLE = 'آوای گنجور — سبحان گنجی';
const SHOW_SUBTITLE = 'خوانش‌های رسمی اشعار کلاسیک فارسی از پایگاه آوای گنجور';
const SHOW_DESCRIPTION =
  'آرشیو کامل و خودکار خوانش‌های منتشرشده سبحان گنجی در پایگاه «آوای گنجور»؛ از سعدی و حافظ تا ایرج میرزا، قاآنی، سوزنی سمرقندی، انوری و فرخی. این فید به‌صورت خودکار با انتشار خوانش جدید در گنجور به‌روزرسانی می‌شود.';

function escapeXml(raw) {
  return String(raw ?? '')
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function buildTitle(item) {
  const full = String(item.poemFullTitle || '').trim();
  if (!full) return String(item.audioTitle || `خوانش ${item.id}`).trim();
  const parts = full.split('»').map((s) => s.trim()).filter(Boolean);
  if (parts.length >= 2) {
    return `${parts[0]} — ${parts[parts.length - 1]}`;
  }
  return full;
}

function buildDescription(item) {
  const fullTitle = String(item.poemFullTitle || '').trim();
  const poemText = String(item.plainText || '')
    .replace(/\r\n/g, '\n')
    .replace(/\r/g, '\n')
    .trim();
  const poemUrl = item.poemFullUrl ? `https://ganjoor.net${item.poemFullUrl}` : 'https://ava.ganjoor.net/';
  const parts = [];
  if (fullTitle) parts.push(fullTitle);
  if (poemText) parts.push(poemText);
  parts.push(`خوانش: ${ARTIST_NAME}`);
  parts.push(`متن شعر در گنجور: ${poemUrl}`);
  return parts.join('\n\n');
}

function toRfc2822(value) {
  const d = value ? new Date(value) : new Date();
  if (Number.isNaN(d.getTime())) return new Date().toUTCString();
  return d.toUTCString();
}

function normalizeAudioUrl(url) {
  const s = String(url || '').trim();
  if (!s) return '';
  if (s.startsWith('http://i.ganjoor.net/')) return s.replace('http://', 'https://');
  return s;
}

async function fetchAllSobhanItems() {
  const all = [];
  const take = 1000;
  let skip = 0;
  for (let page = 0; page < 5; page += 1) {
    const url = `https://api.ganjoor.net/api/audio/published?Skip=${skip}&Take=${take}&SearchTerm=${encodeURIComponent(ARTIST_NAME)}`;
    const res = await fetch(url, {
      headers: {
        'User-Agent': '3obhan-ganjoor-rss/1.0 (+https://3obhan.github.io)',
        Accept: 'application/json',
      },
    });
    if (!res.ok) {
      throw new Error(`Ganjoor API returned HTTP ${res.status}`);
    }
    const batch = await res.json();
    if (!Array.isArray(batch) || batch.length === 0) break;
    for (const item of batch) {
      const artist = String(item?.audioArtist || '').trim();
      const mp3 = normalizeAudioUrl(item?.mp3Url);
      if (artist === ARTIST_NAME && mp3) {
        all.push(item);
      }
    }
    if (batch.length < take) break;
    skip += take;
  }

  // Deduplicate by item.id and sort newest first
  const seen = new Set();
  const deduped = [];
  for (const item of all) {
    const key = String(item.id);
    if (seen.has(key)) continue;
    seen.add(key);
    deduped.push(item);
  }
  deduped.sort((a, b) => {
    const ta = new Date(a.publishDate || a.fileLastUpdated || 0).getTime() || 0;
    const tb = new Date(b.publishDate || b.fileLastUpdated || 0).getTime() || 0;
    if (tb !== ta) return tb - ta;
    return Number(b.id || 0) - Number(a.id || 0);
  });
  return deduped;
}

function generateRssXml(items) {
  const latestDate = items[0]?.publishDate || items[0]?.fileLastUpdated || new Date().toISOString();
  const lastBuildDate = toRfc2822(latestDate);

  const itemsXml = items
    .map((item) => {
      const id = String(item.id);
      const title = buildTitle(item);
      const description = buildDescription(item);
      const mp3Url = normalizeAudioUrl(item.mp3Url);
      const lengthBytes = Number.isFinite(Number(item.mp3SizeInBytes)) && Number(item.mp3SizeInBytes) > 0
        ? Math.floor(Number(item.mp3SizeInBytes))
        : 0;
      const pubDate = toRfc2822(item.publishDate || item.fileLastUpdated);
      const pageLink = `${SITE_URL}/listen/podcasts/?show=ganjoor&ep=ganjoor-${id}&lang=fa`;
      const poetParts = String(item.poemFullTitle || '').split('»').map((s) => s.trim()).filter(Boolean);
      const summaryLine = poetParts.length > 0 ? poetParts.join(' » ') : title;

      return [
        '    <item>',
        `      <title>${escapeXml(title)}</title>`,
        `      <link>${escapeXml(pageLink)}</link>`,
        `      <guid isPermaLink="false">ganjoor-audio-${escapeXml(id)}</guid>`,
        `      <pubDate>${escapeXml(pubDate)}</pubDate>`,
        `      <description>${escapeXml(description)}</description>`,
        `      <itunes:title>${escapeXml(title)}</itunes:title>`,
        `      <itunes:author>${escapeXml(ARTIST_NAME)}</itunes:author>`,
        `      <itunes:subtitle>${escapeXml(summaryLine)}</itunes:subtitle>`,
        `      <itunes:summary>${escapeXml(description)}</itunes:summary>`,
        `      <itunes:image href="${escapeXml(COVER_URL)}" />`,
        '      <itunes:explicit>false</itunes:explicit>',
        `      <enclosure url="${escapeXml(mp3Url)}" length="${lengthBytes}" type="audio/mpeg" />`,
        '    </item>',
      ].join('\n');
    })
    .join('\n');

  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<rss version="2.0"',
    '  xmlns:itunes="http://www.itunes.com/dtds/podcast-1.0.dtd"',
    '  xmlns:atom="http://www.w3.org/2005/Atom"',
    '  xmlns:content="http://purl.org/rss/1.0/modules/content/">',
    '  <channel>',
    `    <title>${escapeXml(SHOW_TITLE)}</title>`,
    `    <link>${escapeXml(CHANNEL_URL)}</link>`,
    `    <atom:link href="${escapeXml(FEED_SELF_URL)}" rel="self" type="application/rss+xml" />`,
    '    <language>fa</language>',
    `    <copyright>© ${new Date().getUTCFullYear()} ${escapeXml(ARTIST_NAME)} · Ava-ye Ganjoor</copyright>`,
    `    <description>${escapeXml(SHOW_DESCRIPTION)}</description>`,
    `    <lastBuildDate>${escapeXml(lastBuildDate)}</lastBuildDate>`,
    '    <generator>3obhan Ganjoor RSS Builder</generator>',
    '    <ttl>720</ttl>',
    `    <itunes:author>${escapeXml(ARTIST_NAME)}</itunes:author>`,
    `    <itunes:subtitle>${escapeXml(SHOW_SUBTITLE)}</itunes:subtitle>`,
    `    <itunes:summary>${escapeXml(SHOW_DESCRIPTION)}</itunes:summary>`,
    '    <itunes:type>episodic</itunes:type>',
    '    <itunes:explicit>false</itunes:explicit>',
    `    <itunes:image href="${escapeXml(COVER_URL)}" />`,
    '    <image>',
    `      <url>${escapeXml(COVER_URL)}</url>`,
    `      <title>${escapeXml(SHOW_TITLE)}</title>`,
    `      <link>${escapeXml(CHANNEL_URL)}</link>`,
    '    </image>',
    '    <itunes:owner>',
    `      <itunes:name>${escapeXml(ARTIST_NAME)}</itunes:name>`,
    `      <itunes:email>${escapeXml(AUTHOR_EMAIL)}</itunes:email>`,
    '    </itunes:owner>',
    '    <itunes:category text="Arts">',
    '      <itunes:category text="Books" />',
    '    </itunes:category>',
    itemsXml,
    '  </channel>',
    '</rss>',
    '',
  ].join('\n');
}

function resolveOutputTargets() {
  const cwd = process.cwd();
  const targets = [];
  if (fs.existsSync(path.join(cwd, 'public'))) {
    targets.push(path.join(cwd, 'public', 'feeds', 'ganjoor.xml'));
  }
  if (fs.existsSync(path.join(cwd, 'github-pages'))) {
    targets.push(path.join(cwd, 'github-pages', 'feeds', 'ganjoor.xml'));
  }
  if (targets.length === 0) {
    targets.push(path.join(cwd, 'feeds', 'ganjoor.xml'));
  }
  return targets;
}

async function main() {
  console.log(`Fetching recitations from ${API_URL} ...`);
  const items = await fetchAllSobhanItems();
  if (items.length === 0) {
    throw new Error('No recitations returned for Sobhan Ganji; aborting without overwriting feed.');
  }
  const xml = generateRssXml(items);
  const targets = resolveOutputTargets();
  for (const outPath of targets) {
    fs.mkdirSync(path.dirname(outPath), { recursive: true });
    fs.writeFileSync(outPath, xml, 'utf8');
    console.log(`Wrote ${outPath} (${items.length} episodes, ${Buffer.byteLength(xml, 'utf8')} bytes)`);
  }
}

main().catch((err) => {
  console.error('Failed to build Ganjoor RSS feed:', err.message || err);
  process.exit(1);
});
