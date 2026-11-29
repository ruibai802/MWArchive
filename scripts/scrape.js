#!/usr/bin/env node
/**
 * MW Stats local catalog builder.
 *
 * Scrapes public list/detail pages from mwstats.info, normalizes the embedded
 * data, downloads local preview images, and writes public/data/catalog.json.
 *
 * Usage:
 *   node scripts/scrape.js                 # incremental (keeps .cache)
 *   node scripts/scrape.js --fresh         # ignore parsed detail cache
 *   node scripts/scrape.js --no-images     # skip image downloads
 *   node scripts/scrape.js --only=ships    # ships or weapons
 *   node scripts/scrape.js --limit=5       # smoke test
 *
 * The script is deliberately dependency-free. It is polite: small concurrency,
 * retries with backoff, and it caches parsed records so re-runs are cheap.
 */

'use strict';

const fs = require('fs');
const path = require('path');
const ALIASES = require('./aliases');

const ROOT = path.resolve(__dirname, '..');
const PUBLIC = path.join(ROOT, 'public');
const DATA_DIR = path.join(PUBLIC, 'data');
const IMG_DIR = path.join(PUBLIC, 'assets', 'img');
const CACHE_DIR = path.join(ROOT, '.cache');
const LIST_CACHE = path.join(CACHE_DIR, 'lists');
const DETAIL_CACHE = path.join(CACHE_DIR, 'details');

const BASE = 'https://mwstats.info';
const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36';
const CONCURRENCY = 4;
const PAGE_SIZE = 9;

const args = process.argv.slice(2);
const FRESH = args.includes('--fresh');
const NO_IMAGES = args.includes('--no-images');
const BUILD_ONLY = args.includes('--build-only');
const ONLY = (args.find((a) => a.startsWith('--only=')) || '').split('=')[1];
const LIMIT = Number((args.find((a) => a.startsWith('--limit=')) || '').split('=')[1]) || 0;

const WEAPON_CATEGORIES = [
  'missile-battery',
  'cannon',
  'grenade-launcher',
  'torpedo',
  'autocannon',
  'air-defence',
];

const WEAPON_TYPE = {
  'missile-battery': { zh: '导弹', en: 'Missile battery', short: 'MB' },
  cannon: { zh: '舰炮', en: 'Cannon', short: 'CN' },
  'grenade-launcher': { zh: '榴弹发射器', en: 'Grenade launcher', short: 'GL' },
  torpedo: { zh: '鱼雷', en: 'Torpedo', short: 'TR' },
  autocannon: { zh: '自动炮', en: 'Autocannon', short: 'AC' },
  'air-defence': { zh: '防空', en: 'Air defence', short: 'AD' },
  'aircraft-weapon': { zh: '飞行器武器', en: 'Aircraft weapon', short: 'AW' },
};

const ALIAS_LOOKUP = new Map(
  Object.entries(ALIASES).map(([key, values]) => [key.toLowerCase(), values])
);
const COUNTRY_PREFIX = /^(uss|rf|cn|cns|fgs|hms|js|ijn|roks|ins|it|fs|hmnzs|hmas|usns|arc|bae|pns|rss|kri|tcg|htms|bap|arm|brp|hmcs|orp|hswms|hdms|knm|fns|sps|nns|mns|rks|ros|sls|bns|tts|rvs|vpns|abns)\s+/i;

function aliasKey(value) {
  return String(value)
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/\([^)]*\)/g, ' ')
    .replace(/[^a-z0-9\u4e00-\u9fff]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .replace(COUNTRY_PREFIX, '');
}

const ALIAS_ENTRIES = Object.entries(ALIASES).map(([key, values]) => {
  const norm = aliasKey(key);
  return {
    key,
    values,
    norm,
    tokens: norm.split(' ').filter(Boolean),
  };
});

function aliasesFor(item) {
  const byName = ALIAS_LOOKUP.get(item.name.toLowerCase());
  const byId = ALIAS_LOOKUP.get(item.id.toLowerCase());
  if (byName && byName.length) return byName;
  if (byId && byId.length) return byId;
  const name = aliasKey(item.name);
  const padded = ` ${name} `;
  const words = name.split(' ');
  let best = null;
  for (const entry of ALIAS_ENTRIES) {
    if (entry.norm.length < 3) continue;
    if (entry.kinds && entry.kinds.size && !entry.kinds.has(item.kind)) continue;
    // Prefer a whole phrase: "Bismarck" matches "FGS Bismarck (H-41V)",
    // but "Meteor" must not match "Meteorit-M".
    if (padded.includes(` ${entry.norm} `)) return entry.values;
    // Variants often append a letter block to a numeric designation: HHQ-9B.
    if (/\d$/.test(entry.norm) && padded.includes(` ${entry.norm}`)) return entry.values;
    if (!entry.tokens.length) continue;
    if (entry.tokens.some((token) => token.length < 2)) continue;
    if (!entry.tokens.some((token) => /[a-z]/.test(token))) continue;
    if (!entry.tokens.every((token) => words.includes(token))) continue;
    const score = entry.tokens.length * 100 + entry.norm.length;
    if (!best || score > best.score) best = { values: entry.values, score };
  }
  return best ? best.values : [];
}


const SHIP_TYPE = {
  battleship: '战列舰',
  destroyer: '驱逐舰',
  cruiser: '巡洋舰',
  carrier: '航空母舰',
  submarine: '潜艇',
  frigate: '护卫舰',
  corvette: '轻型护卫舰',
  ekranoplan: '地效飞行器',
  'assault-carrier': '两栖攻击舰',
  'assault-landing-ship': '船坞登陆舰',
  hovercraft: '气垫船',
  'sky-carrier': '空中航母',
};

const RARITY = {
  Common: { zh: '普通', order: 1 },
  Enhanced: { zh: '强化', order: 2 },
  Rare: { zh: '稀有', order: 3 },
  Epic: { zh: '史诗', order: 4 },
  Legendary: { zh: '传说', order: 5 },
};

const COUNTRY_ZH = {
  USA: '美国',
  Russia: '俄罗斯',
  China: '中国',
  Japan: '日本',
  France: '法国',
  'South Korea': '韩国',
  'United Kingdom': '英国',
  Italy: '意大利',
  Germany: '德国',
  'Pan Spatial': '泛空间',
  India: '印度',
  Indonesia: '印度尼西亚',
  Spain: '西班牙',
  Brazil: '巴西',
  Thailand: '泰国',
  Türkiye: '土耳其',
  Turkey: '土耳其',
  Peru: '秘鲁',
  Mexico: '墨西哥',
  DPRK: '朝鲜',
  Australia: '澳大利亚',
  Philippines: '菲律宾',
};

fs.mkdirSync(LIST_CACHE, { recursive: true });
fs.mkdirSync(DETAIL_CACHE, { recursive: true });
fs.mkdirSync(DATA_DIR, { recursive: true });
fs.mkdirSync(IMG_DIR, { recursive: true });

function log(...parts) {
  console.log(`[${new Date().toISOString().slice(11, 19)}]`, ...parts);
}

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function fetchText(url, attempts = 4) {
  let lastError;
  for (let i = 1; i <= attempts; i += 1) {
    try {
      const res = await fetch(url, {
        headers: {
          'user-agent': UA,
          accept: 'text/html,application/xhtml+xml',
          'accept-language': 'en-US,en;q=0.9',
        },
        redirect: 'follow',
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      return await res.text();
    } catch (error) {
      lastError = error;
      if (i < attempts) await sleep(600 * i * i);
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

function extractContext(html, tag) {
  const match = html.match(new RegExp(`<${tag}\\s+v-bind:context="([^"]*)"`));
  if (!match) return null;
  try {
    return JSON.parse(decodeEntities(match[1]));
  } catch (error) {
    throw new Error(`Cannot parse context for <${tag}>: ${error.message}`);
  }
}

function extractListContext(html) {
  return (
    extractContext(html, 'ship-list') ||
    extractContext(html, 'subsystem-list') ||
    extractContext(html, 'uuv-list') ||
    null
  );
}

function stripSvgAndTags(html) {
  return cleanText(html);
}

function extractTitle(html) {
  const match = html.match(/<div class="detail-view__name-card-title js-detail-title">\s*<h1>([\s\S]*?)<\/h1>/);
  return match ? cleanText(match[1]) : '';
}

function extractDescription(html) {
  const match = html.match(/<div class="detail-view__name-card-description">([\s\S]*?)<\/div>/);
  if (!match) return '';
  const paragraphs = [...match[1].matchAll(/<p>([\s\S]*?)<\/p>/g)].map((p) => cleanText(p[1]));
  return paragraphs.filter(Boolean).join('\n\n');
}

function extractImage(html) {
  const match = html.match(/<div class="detail-view__name-card-image">[\s\S]*?<img[\s\S]*?src="([^"]+)"/);
  if (match) return decodeEntities(match[1]);
  const og = html.match(/<meta[^>]+property="og:image"[^>]+content="([^"]+)"/);
  return og ? decodeEntities(og[1]) : '';
}

function tableSegment(html, heading) {
  const headingIndex = html.indexOf(`<h2>${heading}</h2>`);
  if (headingIndex < 0) return '';
  const start = html.indexOf('<table', headingIndex);
  const end = html.indexOf('</table>', start);
  if (start < 0 || end < 0) return '';
  return html.slice(start, end);
}

function parseTable(segment) {
  const rows = [];
  const rowRe = /<td[^>]*class="[^"]*characteristics-item-key[^"]*"[^>]*>([\s\S]*?)<\/td>\s*<td[^>]*class="[^"]*characteristics-item-value[^"]*"[^>]*>([\s\S]*?)<\/td>/g;
  let match;
  while ((match = rowRe.exec(segment))) {
    const key = stripSvgAndTags(match[1]);
    if (!key) continue;
    const rawValue = match[2];
    const obtain = [...rawValue.matchAll(/data-tippy-content="([^"]+)"/g)].map((m) => decodeEntities(m[1]));
    const value = obtain.length ? [...new Set(obtain)].join(', ') : stripSvgAndTags(rawValue);
    rows.push({ key, value });
  }
  return rows;
}

function toObject(rows) {
  const object = {};
  for (const row of rows) object[row.key] = row.value;
  return object;
}

function extractProsCons(html) {
  const pros = [];
  const cons = [];
  const blocks = html.split('mws-advantages-disadvantages__list').slice(1);
  for (const block of blocks) {
    const label = (block.match(/mws-advantages-disadvantages__label">([\s\S]*?)<\/div>/) || [])[1] || '';
    const list = (block.match(/<ul class="mws-advantages-disadvantages__items">([\s\S]*?)<\/ul>/) || [])[1] || '';
    const items = [...list.matchAll(/<li>([\s\S]*?)<\/li>/g)].map((m) => cleanText(m[1])).filter(Boolean);
    if (/Advantages/i.test(label)) pros.push(...items);
    else if (/Disadvantages/i.test(label)) cons.push(...items);
  }
  return { pros, cons };
}

function extractHistory(html) {
  const match = html.match(/<div class="mws-historical-info__text">([\s\S]*?)<\/div>/);
  if (!match) return { label: '', text: '' };
  const label = cleanText((html.match(/mws-historical-info__label">([\s\S]*?)<\/div>/) || [])[1] || '');
  const paragraphs = [...match[1].matchAll(/<p>([\s\S]*?)<\/p>/g)].map((p) => cleanText(p[1]));
  return { label, text: paragraphs.filter(Boolean).join('\n\n') };
}

function normalizeStats(stats) {
  const normalized = {};
  if (!stats || typeof stats !== 'object') return normalized;
  for (const [key, stat] of Object.entries(stats)) {
    if (!stat || typeof stat !== 'object' || !stat.max) continue;
    const maxText = stat.max.formatted == null ? '' : String(stat.max.formatted);
    const baseText = stat.base && stat.base.formatted != null ? String(stat.base.formatted) : maxText;
    if (maxText === '' && (stat.max.raw === null || stat.max.raw === undefined)) continue;
    normalized[key] = {
      max: stat.max.raw,
      base: stat.base ? stat.base.raw : stat.max.raw,
      maxText: maxText.replace(/\s+/g, ' ').trim(),
      baseText: baseText.replace(/\s+/g, ' ').trim(),
      unit: stat.unit && stat.unit.raw ? String(stat.unit.raw) : '',
    };
  }
  return normalized;
}

function extractModules(html) {
  const modulesTitle = html.indexOf('<h2>Modules</h2>');
  if (modulesTitle < 0) return [];
  const cardsStart = html.indexOf('<div class="small-cards">', modulesTitle);
  if (cardsStart < 0) return [];
  const nextWrapper = html.indexOf('<div class="detail-view-wrapper">', cardsStart);
  const segment = html.slice(cardsStart, nextWrapper > cardsStart ? nextWrapper : cardsStart + 120000);
  const chunks = segment.split('<div class="small-card">').slice(1);
  const modules = [];
  for (const chunk of chunks) {
    const href = (chunk.match(/href="(https:\/\/mwstats\.info\/modules\/[^"]+)"/) || [])[1];
    if (!href) continue;
    const category = (href.match(/\/modules\/([^/]+)\//) || [])[1] || '';
    const name =
      cleanText((chunk.match(/alt="([^"]+)"/) || [])[1] || '') ||
      cleanText((chunk.match(/ship-card__name">\s*<a[^>]*>([\s\S]*?)<\/a>/) || [])[1] || '');
    const count = Number((chunk.match(/small-card__count">(\d+)X/) || [])[1] || 0);
    const locked = /small-card__locked/.test(chunk);
    modules.push({
      name,
      url: decodeEntities(href),
      category,
      count,
      locked,
    });
  }
  return modules;
}

function normalizeImageUrl(url, width) {
  if (!url) return '';
  if (url.includes('/cdn-cgi/image/')) {
    return url.replace(/width=\d+%2Cformat=(?:auto|jpeg|webp)%2Cquality=\d+/i, `width=${width}%2Cformat=jpeg%2Cquality=82`);
  }
  return url;
}

function parseShipDetail(html, listItem) {
  const context = extractContext(html, 'ship-statistics');
  if (!context) throw new Error('ship-statistics context missing');
  const basicRows = parseTable(tableSegment(html, 'Basic information'));
  const characteristicRows = parseTable(tableSegment(html, 'Characteristics'));
  const { pros, cons } = extractProsCons(html);
  const history = extractHistory(html);
  const basic = toObject(basicRows);

  return {
    id: listItem.id,
    kind: 'ship',
    name: listItem.name || extractTitle(html),
    url: listItem.url,
    slug: listItem.url.split('/').pop(),
    rarity: listItem.rarityTypeString || basic.Rarity || '',
    rarityOrder: listItem.rarityTypeInt || 0,
    tier: listItem.tierString || basic.Tier || '',
    type: listItem.unitTypeString || basic.Type || '',
    typeSlug: listItem.unitTypeSlug || '',
    typeZh: SHIP_TYPE[listItem.unitTypeSlug] || basic.Type || '舰船',
    country: basic.Country || '',
    countryZh: COUNTRY_ZH[basic.Country] || basic.Country || '',
    bonus: basic.Bonus || '',
    released: basic.Date || '',
    obtain: basic['How to obtain'] ? basic['How to obtain'].split(', ').filter(Boolean) : [],
    description: extractDescription(html),
    basic,
    characteristics: toObject(characteristicRows),
    history,
    pros,
    cons,
    modules: extractModules(html),
    stats: normalizeStats(context.stats),
    imageRemote: normalizeImageUrl(listItem.image && (listItem.image.sizes['640'] || listItem.image.default), 640),
    isNew: Boolean(listItem.isNew),
    isAlpha: Boolean(listItem.isAlpha),
  };
}

function parseWeaponDetail(html, listItem) {
  const context = extractContext(html, 'subsystem-statistics');
  if (!context) throw new Error('subsystem-statistics context missing');
  const characteristicRows = parseTable(tableSegment(html, 'Characteristics'));
  const characteristics = toObject(characteristicRows);
  const history = extractHistory(html);
  const weaponStats = Array.isArray(context.weapons) && context.weapons.length ? context.weapons[0] : {};
  const category = listItem.typeSlug || (listItem.url.match(/\/modules\/([^/]+)\//) || [])[1] || '';
  const typeInfo = WEAPON_TYPE[category] || { zh: listItem.typeString || '武器', en: 'Module', short: 'M' };

  return {
    id: listItem.id,
    kind: 'weapon',
    name: listItem.name || extractTitle(html),
    url: listItem.url,
    slug: listItem.url.split('/').pop(),
    rarity: listItem.rarityTypeString || characteristics.Rarity || '',
    rarityOrder: listItem.rarityTypeInt || 0,
    tier: listItem.tierString || characteristics.Tier || '',
    type: typeInfo.en,
    typeZh: typeInfo.zh,
    typeSlug: category,
    typeShort: typeInfo.short,
    subcategory: characteristics.Subcategory || '',
    controlType: characteristics['Control type'] || '',
    target: characteristics.Target || '',
    country: characteristics.Country || '',
    countryZh: COUNTRY_ZH[characteristics.Country] || characteristics.Country || '',
    released: characteristics.Date || '',
    obtain: characteristics['How to obtain'] ? characteristics['How to obtain'].split(', ').filter(Boolean) : [],
    description: extractDescription(html),
    characteristics,
    history,
    stats: normalizeStats(weaponStats),
    imageRemote: normalizeImageUrl(listItem.image && (listItem.image.sizes['720'] || listItem.image.default) || extractImage(html), 520),
    variant: Boolean(listItem.variant),
    isNew: Boolean(listItem.isNew),
    isAlpha: Boolean(listItem.isAlpha),
  };
}

async function getListPage(url, cacheName) {
  const cachePath = path.join(LIST_CACHE, `${cacheName}.html`);
  if (!FRESH && fs.existsSync(cachePath)) {
    const html = fs.readFileSync(cachePath, 'utf8');
    const context = extractListContext(html);
    if (context && context.list) return context.list;
  }
  const html = await fetchText(url);
  fs.writeFileSync(cachePath, html);
  const context = extractListContext(html);
  if (!context || !context.list) throw new Error(`No list context at ${url}`);
  return context.list;
}

async function discoverShips() {
  const first = await getListPage(`${BASE}/ships`, 'ships-1');
  const total = first.total || 0;
  const pages = Math.ceil(total / PAGE_SIZE);
  const items = [...first.items];
  log(`Ships: ${total} entries across ${pages} pages`);
  for (let page = 2; page <= pages; page += 1) {
    const list = await getListPage(`${BASE}/ships?page=${page}`, `ships-${page}`);
    items.push(...list.items);
  }
  const unique = new Map(items.map((item) => [item.id, item]));
  return [...unique.values()];
}

function extraModulesFromShips(ships) {
  const map = new Map();
  for (const ship of ships) {
    for (const module of ship.modules || []) {
      if (!module.url || map.has(module.url)) continue;
      const id = module.url.split('/').pop();
      map.set(module.url, {
        id,
        name: module.name,
        url: module.url,
        typeSlug: module.category,
        typeString: (WEAPON_TYPE[module.category] || {}).en || 'Module',
        rarityTypeString: '',
        tierString: '',
        image: null,
        isNew: false,
        isAlpha: false,
        variant: true,
      });
    }
  }
  return [...map.values()];
}

function readCachedDetails(kind) {
  return fs.readdirSync(DETAIL_CACHE)
    .filter((name) => name.startsWith(kind + '-') && name.endsWith('.json'))
    .map((name) => {
      try {
        return JSON.parse(fs.readFileSync(path.join(DETAIL_CACHE, name), 'utf8'));
      } catch {
        return null;
      }
    })
    .filter(Boolean);
}

async function discoverWeapons() {
  const all = [];
  for (const category of WEAPON_CATEGORIES) {
    const first = await getListPage(`${BASE}/modules/${category}`, `modules-${category}-1`);
    const total = first.total || 0;
    const pages = Math.ceil(total / PAGE_SIZE);
    log(`Weapons/${category}: ${total} entries across ${pages} pages`);
    all.push(...first.items);
    for (let page = 2; page <= pages; page += 1) {
      const list = await getListPage(`${BASE}/modules/${category}?page=${page}`, `modules-${category}-${page}`);
      all.push(...list.items);
    }
  }
  const unique = new Map(all.map((item) => [`${item.typeSlug || ''}:${item.id}`, item]));
  return [...unique.values()];
}

async function processQueue(items, kind, parser) {
  const results = new Array(items.length);
  let cursor = 0;
  let done = 0;
  const startedAt = Date.now();

  async function worker() {
    for (;;) {
      const index = cursor;
      cursor += 1;
      if (index >= items.length) return;
      const item = items[index];
      const cacheFile = path.join(DETAIL_CACHE, `${kind}-${item.id.replace(/[^a-z0-9_-]/gi, '_')}.json`);
      try {
        if (!FRESH && fs.existsSync(cacheFile)) {
          results[index] = JSON.parse(fs.readFileSync(cacheFile, 'utf8'));
        } else {
          const html = await fetchText(item.url);
          const parsed = parser(html, item);
          parsed.scrapedAt = new Date().toISOString();
          fs.writeFileSync(cacheFile, JSON.stringify(parsed));
          results[index] = parsed;
        }
      } catch (error) {
        log(`FAILED ${kind} ${item.name}: ${error.message}`);
        results[index] = null;
      }
      done += 1;
      if (done % 10 === 0 || done === items.length) {
        const elapsed = ((Date.now() - startedAt) / 1000).toFixed(1);
        log(`${kind}: ${done}/${items.length} (${elapsed}s)`);
      }
    }
  }

  await Promise.all(Array.from({ length: Math.min(CONCURRENCY, items.length) }, () => worker()));
  return results.filter(Boolean);
}

async function downloadImage(url, destination) {
  if (!url) return false;
  if (fs.existsSync(destination) && fs.statSync(destination).size > 1000) return true;
  let lastError;
  for (let attempt = 1; attempt <= 3; attempt += 1) {
    try {
      const res = await fetch(url, {
        headers: {
          'user-agent': UA,
          accept: 'image/avif,image/webp,image/jpeg,image/*',
          referer: `${BASE}/ships`,
        },
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const buffer = Buffer.from(await res.arrayBuffer());
      if (buffer.length < 500) throw new Error(`tiny image (${buffer.length}b)`);
      fs.writeFileSync(destination, buffer);
      return true;
    } catch (error) {
      lastError = error;
      if (attempt < 3) await sleep(400 * attempt);
    }
  }
  log(`IMAGE FAILED ${url}: ${lastError && lastError.message}`);
  return false;
}

async function localizeImages(items) {
  let downloaded = 0;
  let cursor = 0;
  async function worker() {
    for (;;) {
      const index = cursor;
      cursor += 1;
      if (index >= items.length) return;
      const item = items[index];
      if (!item.imageRemote) continue;
      const destination = path.join(IMG_DIR, `${item.kind}-${item.id.replace(/[^a-z0-9_-]/gi, '_')}.jpg`);
      if (await downloadImage(item.imageRemote, destination)) {
        item.image = `assets/img/${path.basename(destination)}`;
        downloaded += 1;
        if (downloaded % 25 === 0) log(`images: ${downloaded}/${items.length}`);
      }
    }
  }
  await Promise.all(Array.from({ length: 6 }, () => worker()));
  log(`images ready: ${downloaded}/${items.length}`);
}

function makeSummary(item) {
  const s = item.stats || {};
  const text = (key, field = 'maxText') => (s[key] ? s[key][field] : '');
  if (item.kind === 'ship') {
    return {
      health: text('health'),
      speed: text('speed'),
      dpm: text('totalDpm'),
      range: text('viewRange'),
    };
  }
  return {
    range: text('weaponFireRange'),
    damage: text('projectileDamage'),
    dpm: text('dpm'),
    reload: text('weaponReload'),
    ammo: text('ammoCount'),
  };
}

function sortForBrowse(a, b) {
  return (
    Number(b.isNew) - Number(a.isNew) ||
    (b.rarityOrder || 0) - (a.rarityOrder || 0) ||
    (b.tier || '').localeCompare(a.tier || '') ||
    a.name.localeCompare(b.name)
  );
}

function calculateCounts(items) {
  const ships = items.filter((item) => item.kind === 'ship');
  const weapons = items.filter((item) => item.kind === 'weapon');
  const aircraft = items.filter((item) => item.kind === 'aircraft');
  const maps = items.filter((item) => item.kind === 'map');
  return {
    total: items.length,
    ships: ships.length,
    weapons: weapons.length,
    aircraft: aircraft.length,
    maps: maps.length,
    byKind: {
      ship: ships.length,
      weapon: weapons.length,
      aircraft: aircraft.length,
      map: maps.length,
    },
    byWeaponType: Object.fromEntries(
      ['missile-battery', 'cannon', 'grenade-launcher', 'torpedo', 'autocannon', 'air-defence'].map((type) => [
        type, weapons.filter((item) => item.typeSlug === type).length,
      ])
    ),
    byAircraftType: Object.fromEntries(
      ['fighter', 'bomber', 'drone', 'helicopter', 'strike-fighter'].map((type) => [
        type, aircraft.filter((item) => item.typeSlug === type).length,
      ])
    ),
    byRarity: Object.fromEntries(
      ['Common', 'Enhanced', 'Rare', 'Epic', 'Legendary'].map((rarity) => [
        rarity, items.filter((item) => item.rarity === rarity).length,
      ])
    ),
    byTier: ['I', 'II', 'III'].map((tier) => ({
      tier, count: items.filter((item) => item.tier === tier).length,
    })),
  };
}

function buildCatalog(ships, allWeapons) {
  // Ship-specific variants often mirror a listed module. Prefer the listed
  // record, but remap the variant URL so the ship's module button still works.
  const weaponSig = (item) => `${item.name.toLowerCase()}|${item.typeSlug}`;
  const listedBySig = new Map();
  for (const item of allWeapons) {
    if (!item.variant) listedBySig.set(weaponSig(item), item);
  }
  const keptBySig = new Map();
  const weapons = [];
  const moduleByUrl = new Map();
  for (const item of allWeapons) {
    const sig = weaponSig(item);
    let keep = item;
    if (item.variant && listedBySig.has(sig)) keep = listedBySig.get(sig);
    if (keptBySig.has(sig)) keep = keptBySig.get(sig);
    if (!keptBySig.has(sig)) {
      keptBySig.set(sig, keep);
      weapons.push(keep);
    }
    moduleByUrl.set(item.url.replace(/\/$/, ''), keep);
  }

  const items = [...ships, ...weapons];
  const moduleByName = new Map();
  for (const weapon of weapons) moduleByName.set(`${weapon.name.toLowerCase()}|${weapon.typeSlug}`, weapon);
  for (const item of items) {
    item.key = `${item.kind === 'ship' ? 's' : 'w'}-${item.id}`;
  }

  for (const ship of ships) {
    const merged = new Map();
    for (const module of ship.modules || []) {
      const existing = merged.get(module.url);
      if (existing) {
        existing.count += module.count;
        existing.slots += 1;
        existing.locked = existing.locked && module.locked;
      } else {
        merged.set(module.url, { ...module, slots: 1 });
      }
    }
    ship.modules = [...merged.values()].map((module) => {
      const match = moduleByUrl.get(module.url.replace(/\/$/, '')) || moduleByName.get(`${module.name.toLowerCase()}|${module.category}`);
      return {
        ...module,
        key: match ? match.key : (module.key || null),
        typeZh: match ? match.typeZh : (WEAPON_TYPE[module.category] || {}).zh || '',
        typeShort: match ? match.typeShort : (WEAPON_TYPE[module.category] || {}).short || '',
      };
    });
  }

  for (const entry of ALIAS_ENTRIES) {
    entry.kinds = new Set();
    for (const candidate of items) {
      if (candidate.name.toLowerCase() === entry.key.toLowerCase() || candidate.id.toLowerCase() === entry.key.toLowerCase()) {
        entry.kinds.add(candidate.kind);
      }
    }
  }

  for (const item of items) {
    item.summary = makeSummary(item);
    item.aliases = aliasesFor(item);
    item.rarityZh = (RARITY[item.rarity] || {}).zh || item.rarity;
    item.tierLabel = item.tier ? `T${item.tier}` : '';
    item.searchTerms = [
      item.name,
      item.country,
      item.countryZh,
      item.type,
      item.typeZh,
      item.tierLabel,
      item.rarity,
      item.rarityZh,
      ...(item.aliases || []),
    ].filter(Boolean);
    delete item.scrapedAt;
  }

  items.sort(sortForBrowse);

  const counts = calculateCounts(items);

  return {
    meta: {
      title: 'MW Stats 本地图鉴',
      source: 'https://mwstats.info/',
      generatedAt: new Date().toISOString(),
      counts,
      note: 'Data belongs to MW Stats and Modern Warships. For personal, non-commercial reference only.',
    },
    items,
  };
}

async function main() {
  log(`Starting${FRESH ? ' (fresh)' : ''}${BUILD_ONLY ? ' build-only' : ''}${ONLY ? ` only=${ONLY}` : ''}${NO_IMAGES ? ' no-images' : ''}`);
  let shipItems = [];
  let weaponItems = [];
  let preservedExtras = [];
  let existingMeta = null;
  const existingImages = new Map();

  if (BUILD_ONLY) {
    const catalogPath = path.join(DATA_DIR, 'catalog.json');
    const existing = fs.existsSync(catalogPath) ? JSON.parse(fs.readFileSync(catalogPath, 'utf8')) : null;
    if (existing) {
      preservedExtras = (existing.items || []).filter((item) => item.kind !== 'ship' && item.kind !== 'weapon');
      existingMeta = existing.meta || null;
      for (const item of existing.items || []) if (item.image) existingImages.set(item.key, item.image);
    }
    shipItems = readCachedDetails('ship');
    weaponItems = readCachedDetails('weapon');
    if (!shipItems.length && !weaponItems.length && existing) {
      shipItems = (existing.items || []).filter((item) => item.kind === 'ship');
      weaponItems = (existing.items || []).filter((item) => item.kind === 'weapon');
      log('No scraped cache found; rebuilt from the existing catalog.json.');
    }
    if (!shipItems.length && !weaponItems.length) {
      throw new Error('No detail cache and no existing catalog.json. Run "npm run scrape" first.');
    }
    log(`Loaded cache: ${shipItems.length} ships, ${weaponItems.length} weapons`);
  } else {
    if (ONLY !== 'weapons') {
      const ships = await discoverShips();
      log(`Scraping ${ships.length} ship detail pages...`);
      shipItems = await processQueue(LIMIT ? ships.slice(0, LIMIT) : ships, 'ship', parseShipDetail);
    }

    if (ONLY !== 'ships') {
      const listed = await discoverWeapons();
      const extras = ONLY === 'weapons' ? [] : extraModulesFromShips(shipItems);
      const merged = new Map();
      for (const item of listed) merged.set(item.url, item);
      for (const item of extras) if (!merged.has(item.url)) merged.set(item.url, item);
      const weapons = [...merged.values()];
      log(`Scraping ${weapons.length} weapon detail pages (${listed.length} listed + ${extras.length} ship-specific)...`);
      weaponItems = await processQueue(LIMIT ? weapons.slice(0, LIMIT) : weapons, 'weapon', parseWeaponDetail);
    }

    if (!NO_IMAGES) {
      log('Downloading local preview images...');
      await localizeImages([...shipItems, ...weaponItems]);
    }
  }

  const catalog = buildCatalog(shipItems, weaponItems);
  for (const item of catalog.items) {
    if (!item.image && existingImages.has(item.key)) item.image = existingImages.get(item.key);
  }
  if (preservedExtras.length) {
    catalog.items.push(...preservedExtras);
    catalog.items.sort(sortForBrowse);
    catalog.meta.counts = calculateCounts(catalog.items);
  }
  if (existingMeta) {
    catalog.meta = {
      ...existingMeta,
      ...catalog.meta,
      counts: calculateCounts(catalog.items),
      language: existingMeta.language,
      zh: existingMeta.zh,
      features: existingMeta.features || catalog.meta.features,
    };
  }
  fs.writeFileSync(path.join(DATA_DIR, 'catalog.json'), JSON.stringify(catalog));
  fs.writeFileSync(path.join(DATA_DIR, 'meta.json'), JSON.stringify(catalog.meta, null, 2));
  log(`Wrote catalog.json (${(fs.statSync(path.join(DATA_DIR, 'catalog.json')).size / 1024 / 1024).toFixed(2)} MB)`);
  log(`Done: ${catalog.meta.counts.ships} ships, ${catalog.meta.counts.weapons} weapons.`);
}

if (require.main === module) {
  main().catch((error) => {
    console.error(error);
    process.exitCode = 1;
  });
}

module.exports = { parseWeaponDetail, extractTitle, extractImage, normalizeStats };
