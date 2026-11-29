#!/usr/bin/env node
/**
 * Add Simplified Chinese content from MW Stats to the local catalog.
 *
 * MW Stats exposes a Simplified Chinese edition at `?lang=zh-hans`.
 * This script reads public/data/catalog.json, fetches each item's Chinese
 * detail page, and merges localized names, descriptions, pros/cons, history,
 * characteristics and module names back into the catalog.
 *
 * Usage:
 *   node scripts/localize-zh.js
 *   node scripts/localize-zh.js --force
 *   node scripts/localize-zh.js --limit=5
 *
 * Parsed records are cached in .cache/zh/ so an interrupted run resumes.
 */

'use strict';

const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');
const DATA_DIR = path.join(ROOT, 'public', 'data');
const CATALOG_PATH = path.join(DATA_DIR, 'catalog.json');
const CACHE_DIR = path.join(ROOT, '.cache', 'zh');
const IMG_DIR = path.join(ROOT, 'public', 'assets', 'img');
const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36';
const CONCURRENCY = 4;
const LANG = 'zh-hans';

const args = process.argv.slice(2);
const FORCE = args.includes('--force');
const LIMIT = Number((args.find((a) => a.startsWith('--limit=')) || '').split('=')[1]) || 0;

fs.mkdirSync(CACHE_DIR, { recursive: true });

function log(...parts) {
  console.log(`[${new Date().toISOString().slice(11, 19)}]`, ...parts);
}

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function fetchText(url, attempts = 4) {
  let lastError;
  for (let attempt = 1; attempt <= attempts; attempt += 1) {
    try {
      const res = await fetch(url, {
        headers: {
          'user-agent': UA,
          accept: 'text/html,application/xhtml+xml',
          'accept-language': 'zh-CN,zh;q=0.9,en;q=0.6',
        },
        redirect: 'follow',
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      return await res.text();
    } catch (error) {
      lastError = error;
      if (attempt < attempts) await sleep(500 * attempt * attempt);
    }
  }
  throw new Error(`GET ${url} failed: ${lastError && lastError.message}`);
}

function decodeEntities(value) {
  return String(value)
    .replace(/&#x([0-9a-f]+);/gi, (_, hex) => String.fromCodePoint(parseInt(hex, 16)))
    .replace(/&#(\d+);/g, (_, num) => String.fromCodePoint(parseInt(num, 10)))
    .replace(/&(nbsp|ensp|emsp|thinsp);/g, ' ')
    .replace(/&(mdash|ndash|hellip|middot|times|deg|rsquo|lsquo|ldquo|rdquo|laquo|raquo);/g, (m) => ({
      '&mdash;': '—',
      '&ndash;': '–',
      '&hellip;': '…',
      '&middot;': '·',
      '&times;': '×',
      '&deg;': '°',
      '&rsquo;': '’',
      '&lsquo;': '‘',
      '&ldquo;': '“',
      '&rdquo;': '”',
      '&laquo;': '«',
      '&raquo;': '»',
    }[m] || m))
    .replace(/&quot;/g, '"')
    .replace(/&apos;|&#0?39;/g, "'")
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&');
}

function cleanText(value) {
  return decodeEntities(
    String(value)
      .replace(/<script[\s\S]*?<\/script>/gi, ' ')
      .replace(/<style[\s\S]*?<\/style>/gi, ' ')
      .replace(/<svg[\s\S]*?<\/svg>/gi, ' ')
      .replace(/<br\s*\/?>/gi, ' ')
      .replace(/<\/(p|li|tr|div|h[1-6])>/gi, ' ')
      .replace(/<[^>]+>/g, ' ')
  )
    .replace(/[\u00a0\u2000-\u200b\u202f\u3000]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function cleanZhName(value) {
  let name = cleanText(value)
    .replace(/^\[[^\]]+\]\s*/, '')
    .replace(/\s*\(/g, ' (')
    .replace(/\s+/g, ' ')
    .trim();
  return name || cleanText(value);
}

function baseUrl(url) {
  try {
    const parsed = new URL(url, 'https://mwstats.info');
    parsed.search = '';
    parsed.hash = '';
    return parsed.toString();
  } catch {
    return String(url).split('?')[0];
  }
}

function addLang(url) {
  const parsed = new URL(url, 'https://mwstats.info');
  parsed.searchParams.set('lang', LANG);
  return parsed.toString();
}

function extractTitle(html) {
  const match = html.match(/<div class="detail-view__name-card-title js-detail-title">\s*<h1>([\s\S]*?)<\/h1>/);
  return match ? cleanZhName(match[1]) : '';
}

function extractDescription(html) {
  const match = html.match(/<div class="detail-view__name-card-description">([\s\S]*?)<\/div>/);
  if (!match) return '';
  return [...match[1].matchAll(/<p>([\s\S]*?)<\/p>/g)]
    .map((item) => cleanText(item[1]))
    .filter(Boolean)
    .join('\n\n');
}

const LABEL_MAP = new Map([
  ['武器类型', 'Type'],
  ['类型', 'Type'],
  ['装备类型', 'Type'],
  ['武器品质', 'Rarity'],
  ['品质', 'Rarity'],
  ['稀有度', 'Rarity'],
  ['等级', 'Tier'],
  ['所属国家', 'Country'],
  ['国家', 'Country'],
  ['奖励', 'Bonus'],
  ['加成', 'Bonus'],
  ['日期', 'Date'],
  ['上线日期', 'Date'],
  ['上线时间', 'Date'],
  ['如何获得', 'How to obtain'],
  ['获取方式', 'How to obtain'],
  ['获取途径', 'How to obtain'],
  ['补偿', 'Compensation'],
  ['售价', 'Sell price'],
  ['价格', 'Buy price'],
  ['列装日期', 'Year'],
  ['年份', 'Year'],
  ['排水量', 'Displacement'],
  ['长度', 'Length'],
  ['宽度', 'Width'],
  ['子类别', 'Subcategory'],
  ['控制方式', 'Control type'],
  ['选择目标方式', 'Control type'],
  ['目标', 'Target'],
  ['目标类型', 'Target'],
  ['水下发射', 'Underwater launch'],
]);

function extractRows(html) {
  const rows = {};
  const rowRe = /<td[^>]*class="[^"]*characteristics-item-key[^"]*"[^>]*>([\s\S]*?)<\/td>\s*<td[^>]*class="[^"]*characteristics-item-value[^"]*"[^>]*>([\s\S]*?)<\/td>/g;
  let match;
  while ((match = rowRe.exec(html))) {
    const label = cleanText(match[1]);
    if (!label) continue;
    const canonical = LABEL_MAP.get(label) || label;
    if (rows[canonical]) continue;
    const rawValue = match[2];
    const tippy = [...rawValue.matchAll(/data-tippy-content="([^"]+)"/g)].map((m) => decodeEntities(m[1]));
    rows[canonical] = tippy.length ? [...new Set(tippy)].join(', ') : cleanText(rawValue);
  }
  return rows;
}

function extractProsCons(html) {
  const pros = [];
  const cons = [];
  const blocks = html.split('mws-advantages-disadvantages__list').slice(1);
  for (const block of blocks) {
    const label = cleanText((block.match(/mws-advantages-disadvantages__label">([\s\S]*?)<\/div>/) || [])[1] || '');
    const list = (block.match(/<ul class="mws-advantages-disadvantages__items">([\s\S]*?)<\/ul>/) || [])[1] || '';
    const items = [...list.matchAll(/<li>([\s\S]*?)<\/li>/g)].map((m) => cleanText(m[1])).filter(Boolean);
    if (/优点|优势|Advantages/i.test(label)) pros.push(...items);
    else if (/缺点|劣势|短板|Disadvantages/i.test(label)) cons.push(...items);
  }
  return { pros, cons };
}

function extractHistory(html) {
  const match = html.match(/<div class="mws-historical-info__text">([\s\S]*?)<\/div>/);
  if (!match) return { label: '', text: '' };
  const label = cleanText((html.match(/mws-historical-info__label">([\s\S]*?)<\/div>/) || [])[1] || '');
  const paragraphs = [...match[1].matchAll(/<p>([\s\S]*?)<\/p>/g)]
    .map((item) => cleanText(item[1]))
    .filter(Boolean);
  return { label, text: paragraphs.join('\n\n') };
}

function extractModules(html) {
  const titleIndex = html.indexOf('<div class="modules-title">');
  if (titleIndex < 0) return [];
  const cardsStart = html.indexOf('<div class="small-cards">', titleIndex);
  if (cardsStart < 0) return [];
  const nextWrapper = html.indexOf('<div class="detail-view-wrapper">', cardsStart);
  const segment = html.slice(cardsStart, nextWrapper > cardsStart ? nextWrapper : cardsStart + 120000);
  const chunks = segment.split('<div class="small-card">').slice(1);
  const modules = [];
  for (const chunk of chunks) {
    const href = (chunk.match(/href="(https:\/\/mwstats\.info\/modules\/[^"]+)"/) || [])[1];
    if (!href) continue;
    const linkText = cleanText((chunk.match(/ship-card__name">\s*<a[^>]*>([\s\S]*?)<\/a>/) || [])[1] || '');
    const alt = cleanText((chunk.match(/alt="([^"]+)"/) || [])[1] || '');
    const type = cleanText((chunk.match(/ship-card__type[^>]*>([\s\S]*?)<\/div>/) || [])[1] || '')
      .replace(/普通|强化|稀有|史诗|传说/g, '')
      .replace(/\s+/g, ' ')
      .trim();
    modules.push({
      url: baseUrl(decodeEntities(href)),
      name: linkText || alt,
      alt,
      type,
      count: Number((chunk.match(/small-card__count">(\d+)X/) || [])[1] || 0),
      locked: /small-card__locked/.test(chunk),
    });
  }
  return modules;
}

function parseChineseDetail(html) {
  const rows = extractRows(html);
  const obtain =
    rows['How to obtain'] && rows['How to obtain'] !== ''
      ? rows['How to obtain'].split(', ').filter(Boolean)
      : [];
  return {
    nameZh: extractTitle(html),
    descriptionZh: extractDescription(html),
    prosZh: extractProsCons(html).pros,
    consZh: extractProsCons(html).cons,
    historyZh: extractHistory(html),
    rows,
    obtain,
    modulesZh: extractModules(html),
    typeZh: rows.Type || '',
    rarityZh: rows.Rarity || '',
    countryZh: rows.Country || '',
    released: rows.Date || '',
    bonus: rows.Bonus || '',
    subcategory: rows.Subcategory || '',
    controlType: rows['Control type'] || '',
    target: rows.Target || '',
    underwaterLaunch: rows['Underwater launch'] || '',
  };
}

async function processQueue(items) {
  let cursor = 0;
  let done = 0;
  const startedAt = Date.now();
  const results = new Map();

  async function worker() {
    for (;;) {
      const index = cursor;
      cursor += 1;
      if (index >= items.length) return;
      const item = items[index];
      const cacheFile = path.join(CACHE_DIR, `${item.key.replace(/[^a-z0-9_-]/gi, '_')}.json`);
      try {
        if (!FORCE && fs.existsSync(cacheFile)) {
          results.set(item.key, JSON.parse(fs.readFileSync(cacheFile, 'utf8')));
        } else {
          const html = await fetchText(addLang(item.url));
          const parsed = parseChineseDetail(html);
          fs.writeFileSync(cacheFile, JSON.stringify(parsed));
          results.set(item.key, parsed);
        }
      } catch (error) {
        log(`FAILED ${item.name}: ${error.message}`);
        results.set(item.key, null);
      }
      done += 1;
      if (done % 20 === 0 || done === items.length) {
        const elapsed = ((Date.now() - startedAt) / 1000).toFixed(1);
        log(`中文详情: ${done}/${items.length} (${elapsed}s)`);
      }
    }
  }

  await Promise.all(Array.from({ length: Math.min(CONCURRENCY, items.length) }, () => worker()));
  return results;
}

function ensureLocalImage(item) {
  if (item.image) return;
  const id = String(item.id || item.slug || '').replace(/[^a-z0-9_-]/gi, '_');
  const candidates = item.kind === 'map'
    ? [`map-${id}.webp`]
    : [`${item.kind}-${id}.jpg`, `${item.kind}-${id}.webp`];
  for (const candidate of candidates) {
    if (fs.existsSync(path.join(IMG_DIR, candidate))) {
      item.image = `assets/img/${candidate}`;
      return;
    }
  }
}

function mergeChinese(catalog, zhByKey) {
  let matched = 0;
  for (const item of catalog.items) {
    ensureLocalImage(item);
    const zh = zhByKey.get(item.key);
    if (!zh) continue;
    matched += 1;

    item.nameEn = item.nameEn || item.name;
    item.nameZh = zh.nameZh || item.nameZh || '';
    item.descriptionZh = zh.descriptionZh || item.descriptionZh || '';
    item.descriptionEn = item.descriptionEn || item.description || '';

    if (zh.prosZh.length) item.prosZh = zh.prosZh;
    if (zh.consZh.length) item.consZh = zh.consZh;
    if (zh.historyZh.text) item.historyZh = zh.historyZh;

    item.typeZh = zh.typeZh || item.typeZh;
    item.countryZh = zh.countryZh || item.countryZh;
    item.rarityZh = zh.rarityZh || item.rarityZh;
    item.released = zh.released || item.released;
    item.bonus = zh.bonus || item.bonus;
    if (zh.obtain.length) item.obtain = zh.obtain;
    if (zh.subcategory) item.subcategory = zh.subcategory;
    if (zh.controlType) item.controlType = zh.controlType;
    if (zh.target) item.target = zh.target;
    if (zh.underwaterLaunch) item.underwaterLaunch = zh.underwaterLaunch;

    item.basicZh = zh.rows;
    item.characteristicsZh = {
      Year: zh.rows.Year || '',
      Displacement: zh.rows.Displacement || '',
      Length: zh.rows.Length || '',
      Width: zh.rows.Width || '',
    };

    if (Array.isArray(item.modules)) {
      const zhModules = new Map(zh.modulesZh.map((module) => [module.url, module]));
      item.modules = item.modules.map((module) => {
        const localized = zhModules.get(baseUrl(module.url));
        if (!localized) return module;
        return {
          ...module,
          nameZh: localized.name || module.nameZh || '',
          typeZh: localized.type || module.typeZh || '',
        };
      });
    }
  }

  catalog.meta.language = LANG;
  catalog.meta.title = '现代战舰本地图鉴';
  catalog.meta.zh = {
    language: LANG,
    source: 'https://mwstats.info/',
    localizedAt: new Date().toISOString(),
    note: '部分中文文本由 MW Stats 提供，页面标注为 AI 翻译的内容可能存在偏差。',
  };
  return matched;
}

async function main() {
  if (!fs.existsSync(CATALOG_PATH)) {
    throw new Error('public/data/catalog.json not found. Run npm run scrape first.');
  }
  const catalog = JSON.parse(fs.readFileSync(CATALOG_PATH, 'utf8'));
  const items = (catalog.items || []).filter((item) => item.url && item.kind !== 'map');
  const target = LIMIT ? items.slice(0, LIMIT) : items;
  log(`开始抓取 ${target.length} 条中文详情（lang=${LANG}）...`);
  const zhByKey = await processQueue(target);
  const matched = mergeChinese(catalog, zhByKey);
  fs.writeFileSync(CATALOG_PATH, JSON.stringify(catalog));
  fs.writeFileSync(path.join(DATA_DIR, 'meta.json'), JSON.stringify(catalog.meta, null, 2));
  log(`中文合并完成: ${matched}/${target.length} 条，catalog 共 ${catalog.items.length} 条。`);
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
