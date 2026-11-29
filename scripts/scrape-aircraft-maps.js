#!/usr/bin/env node
/**
 * Add aircraft and maps from MW Stats to the local catalog.
 *
 * Aircraft are scraped from the five aircraft categories and merged into the
 * existing catalog. Map entries come from the Chinese map list, including
 * preview and spawn-layout images.
 *
 * Usage:
 *   node scripts/scrape-aircraft-maps.js
 *   node scripts/scrape-aircraft-maps.js --no-images
 */

'use strict';

const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');
const DATA_DIR = path.join(ROOT, 'public', 'data');
const CATALOG_PATH = path.join(DATA_DIR, 'catalog.json');
const IMG_DIR = path.join(ROOT, 'public', 'assets', 'img');
const CACHE_DIR = path.join(ROOT, '.cache', 'aircraft');
const BASE = 'https://mwstats.info';
const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36';
const CONCURRENCY = 4;
const PAGE_SIZE = 9;
const NO_IMAGES = process.argv.includes('--no-images');
const FRESH = process.argv.includes('--fresh');

const AIRCRAFT_CATEGORIES = ['fighter', 'bomber', 'drone', 'helicopter', 'strike-fighter'];
const AIRCRAFT_TYPE = {
  fighter: '战斗机',
  bomber: '轰炸机',
  drone: '无人机',
  helicopter: '直升机',
  'strike-fighter': '攻击机',
};
const AIRCRAFT_TYPE_EN = {
  fighter: 'Fighter',
  bomber: 'Bomber',
  drone: 'Drone',
  helicopter: 'Helicopter',
  'strike-fighter': 'Strike fighter',
};
const RARITY_ZH = {
  Common: '普通',
  Enhanced: '强化',
  Rare: '稀有',
  Epic: '史诗',
  Legendary: '传说',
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

fs.mkdirSync(CACHE_DIR, { recursive: true });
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
  for (let attempt = 1; attempt <= attempts; attempt += 1) {
    try {
      const res = await fetch(url, {
        headers: { 'user-agent': UA, accept: 'text/html,application/xhtml+xml', 'accept-language': 'en-US,en;q=0.9' },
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
    .replace(/&(mdash|ndash|hellip|middot|times|deg|rsquo|lsquo|ldquo|rdquo);/g, (m) => ({
      '&mdash;': '—', '&ndash;': '–', '&hellip;': '…', '&middot;': '·', '&times;': '×',
      '&deg;': '°', '&rsquo;': '’', '&lsquo;': '‘', '&ldquo;': '“', '&rdquo;': '”',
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
  return JSON.parse(decodeEntities(match[1]));
}

function extractTitle(html) {
  const match = html.match(/<div class="detail-view__name-card-title js-detail-title">\s*<h1>([\s\S]*?)<\/h1>/);
  return match ? cleanText(match[1]) : '';
}

function extractDescription(html) {
  const match = html.match(/<div class="detail-view__name-card-description">([\s\S]*?)<\/div>/);
  if (!match) return '';
  return [...match[1].matchAll(/<p>([\s\S]*?)<\/p>/g)].map((p) => cleanText(p[1])).filter(Boolean).join('\n\n');
}

function extractRows(html) {
  const rows = {};
  const rowRe = /<td[^>]*class="[^"]*characteristics-item-key[^"]*"[^>]*>([\s\S]*?)<\/td>\s*<td[^>]*class="[^"]*characteristics-item-value[^"]*"[^>]*>([\s\S]*?)<\/td>/g;
  let match;
  while ((match = rowRe.exec(html))) {
    const key = cleanText(match[1]);
    if (!key) continue;
    const tippy = [...match[2].matchAll(/data-tippy-content="([^"]+)"/g)].map((m) => decodeEntities(m[1]));
    if (!rows[key]) rows[key] = tippy.length ? [...new Set(tippy)].join(', ') : cleanText(match[2]);
  }
  return rows;
}

function extractProsCons(html) {
  const pros = [];
  const cons = [];
  for (const block of html.split('mws-advantages-disadvantages__list').slice(1)) {
    const label = cleanText((block.match(/mws-advantages-disadvantages__label">([\s\S]*?)<\/div>/) || [])[1] || '');
    const list = (block.match(/<ul class="mws-advantages-disadvantages__items">([\s\S]*?)<\/ul>/) || [])[1] || '';
    const items = [...list.matchAll(/<li>([\s\S]*?)<\/li>/g)].map((m) => cleanText(m[1])).filter(Boolean);
    if (/Advantages|优点|优势/i.test(label)) pros.push(...items);
    else if (/Disadvantages|缺点|劣势|短板/i.test(label)) cons.push(...items);
  }
  return { pros, cons };
}

function extractHistory(html) {
  const match = html.match(/<div class="mws-historical-info__text">([\s\S]*?)<\/div>/);
  if (!match) return { label: '', text: '' };
  const label = cleanText((html.match(/mws-historical-info__label">([\s\S]*?)<\/div>/) || [])[1] || '');
  const paragraphs = [...match[1].matchAll(/<p>([\s\S]*?)<\/p>/g)].map((p) => cleanText(p[1])).filter(Boolean);
  return { label, text: paragraphs.join('\n\n') };
}

function extractModules(html) {
  const titleIndex = html.indexOf('<div class="modules-title">');
  if (titleIndex < 0) return [];
  const cardsStart = html.indexOf('<div class="small-cards">', titleIndex);
  if (cardsStart < 0) return [];
  const nextWrapper = html.indexOf('<div class="detail-view-wrapper">', cardsStart);
  const segment = html.slice(cardsStart, nextWrapper > cardsStart ? nextWrapper : cardsStart + 120000);
  const modules = [];
  for (const chunk of segment.split('<div class="small-card">').slice(1)) {
    const href = (chunk.match(/href="(https:\/\/mwstats\.info\/modules\/[^"]+)"/) || [])[1];
    if (!href) continue;
    const name = cleanText((chunk.match(/alt="([^"]+)"/) || [])[1] || '') ||
      cleanText((chunk.match(/ship-card__name">\s*<a[^>]*>([\s\S]*?)<\/a>/) || [])[1] || '');
    modules.push({
      name,
      url: decodeEntities(href).split('?')[0],
      category: (href.match(/\/modules\/([^/]+)\//) || [])[1] || '',
      count: Number((chunk.match(/small-card__count">(\d+)X/) || [])[1] || 0),
      locked: /small-card__locked/.test(chunk),
    });
  }
  return modules;
}

function normalizeStats(stats) {
  const result = {};
  if (!stats) return result;
  for (const [key, stat] of Object.entries(stats)) {
    if (!stat || !stat.max) continue;
    const maxText = stat.max.formatted == null ? '' : String(stat.max.formatted).replace(/\s+/g, ' ').trim();
    if (maxText === '' && stat.max.raw == null) continue;
    result[key] = {
      max: stat.max.raw,
      base: stat.base ? stat.base.raw : stat.max.raw,
      maxText,
      baseText: stat.base && stat.base.formatted != null ? String(stat.base.formatted).replace(/\s+/g, ' ').trim() : maxText,
      unit: stat.unit && stat.unit.raw ? String(stat.unit.raw) : '',
    };
  }
  return result;
}

function imageUrl(url, width) {
  if (!url) return '';
  return url.replace(/width=\d+%2Cformat=(?:auto|jpeg|webp)%2Cquality=\d+/i, `width=${width}%2Cformat=jpeg%2Cquality=82`);
}

function normalizeImage(url, width) {
  if (!url) return '';
  return url.includes('/cdn-cgi/image/') ? imageUrl(url, width) : url;
}

async function download(url, destination) {
  if (!url) return false;
  if (fs.existsSync(destination) && fs.statSync(destination).size > 500) return true;
  try {
    const res = await fetch(url, { headers: { 'user-agent': UA, accept: 'image/*' } });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const buffer = Buffer.from(await res.arrayBuffer());
    if (buffer.length < 400) throw new Error('tiny image');
    fs.writeFileSync(destination, buffer);
    return true;
  } catch (error) {
    log(`IMAGE FAILED ${url}: ${error.message}`);
    return false;
  }
}

async function getAircraftList(category, page) {
  const url = `${BASE}/aircraft/${category}${page > 1 ? `?page=${page}` : ''}`;
  const html = await fetchText(url);
  const context = extractContext(html, 'aircraft-list');
  if (!context || !context.list) throw new Error(`No aircraft list at ${url}`);
  return context.list;
}

async function discoverAircraft() {
  const all = [];
  for (const category of AIRCRAFT_CATEGORIES) {
    const first = await getAircraftList(category, 1);
    const pages = Math.ceil((first.total || 0) / PAGE_SIZE);
    log(`Aircraft/${category}: ${first.total} entries across ${pages} pages`);
    all.push(...first.items);
    for (let page = 2; page <= pages; page += 1) {
      const list = await getAircraftList(category, page);
      all.push(...list.items);
    }
  }
  return [...new Map(all.map((item) => [item.id, item])).values()];
}

function parseAircraft(html, listItem) {
  const context = extractContext(html, 'aircraft-statistics');
  if (!context) throw new Error('aircraft-statistics context missing');
  const rows = extractRows(html);
  const { pros, cons } = extractProsCons(html);
  const history = extractHistory(html);
  const category = listItem.typeSlug || '';
  return {
    id: listItem.id,
    key: `a-${listItem.id}`,
    kind: 'aircraft',
    name: listItem.name,
    nameEn: listItem.name,
    nameZh: '',
    url: listItem.url,
    slug: listItem.url.split('/').pop(),
    rarity: listItem.rarityTypeString || rows.Rarity || '',
    rarityOrder: listItem.rarityTypeInt || 0,
    tier: listItem.tierString || rows.Tier || '',
    type: AIRCRAFT_TYPE_EN[category] || listItem.typeString || 'Aircraft',
    typeZh: AIRCRAFT_TYPE[category] || listItem.typeString || '飞行器',
    typeSlug: category,
    country: rows.Country || '',
    countryZh: COUNTRY_ZH[rows.Country] || rows.Country || '',
    released: rows.Date || '',
    rarityZh: RARITY_ZH[listItem.rarityTypeString] || listItem.rarityTypeString || '',
    description: extractDescription(html),
    rows,
    history,
    pros,
    cons,
    modules: extractModules(html),
    stats: normalizeStats(context.stats),
    imageRemote: normalizeImage(listItem.image && (listItem.image.sizes['640'] || listItem.image.default), 640),
    isNew: Boolean(listItem.isNew),
    isAlpha: Boolean(listItem.isAlpha),
  };
}

async function processAircraft(items) {
  let cursor = 0;
  let done = 0;
  const results = new Array(items.length);
  const started = Date.now();
  async function worker() {
    for (;;) {
      const index = cursor;
      cursor += 1;
      if (index >= items.length) return;
      const item = items[index];
      const cacheFile = path.join(CACHE_DIR, `${item.id.replace(/[^a-z0-9_-]/gi, '_')}.json`);
      try {
        if (!FRESH && fs.existsSync(cacheFile)) {
          results[index] = JSON.parse(fs.readFileSync(cacheFile, 'utf8'));
        } else {
          const html = await fetchText(item.url);
          const parsed = parseAircraft(html, item);
          fs.writeFileSync(cacheFile, JSON.stringify(parsed));
          results[index] = parsed;
        }
      } catch (error) {
        log(`FAILED aircraft ${item.name}: ${error.message}`);
      }
      done += 1;
      if (done % 20 === 0 || done === items.length) {
        log(`aircraft: ${done}/${items.length} (${((Date.now() - started) / 1000).toFixed(1)}s)`);
      }
    }
  }
  await Promise.all(Array.from({ length: Math.min(CONCURRENCY, items.length) }, () => worker()));
  return results.filter(Boolean);
}

async function buildMaps() {
  const zhHtml = await fetchText(`${BASE}/maps?lang=zh-hans`);
  const zh = extractContext(zhHtml, 'map-list');
  const enHtml = await fetchText(`${BASE}/maps`);
  const en = extractContext(enHtml, 'map-list');
  if (!zh || !zh.maps || !en || !en.maps) throw new Error('Map list context missing');
  const enBySlug = new Map(en.maps.map((map) => [map.slug, map]));
  return zh.maps.map((map) => {
    const enMap = enBySlug.get(map.slug) || map;
    const main = map.responsive_image_url && map.responsive_image_url.webp && map.responsive_image_url.webp['1080'];
    return {
      key: `m-${map.slug}`,
      id: map.id,
      kind: 'map',
      name: enMap.name,
      nameEn: enMap.name,
      nameZh: map.name,
      url: enMap.url,
      slug: map.slug,
      type: 'Map',
      typeZh: '地图',
      typeSlug: 'map',
      rarity: '',
      tier: '',
      country: '',
      countryZh: '',
      released: map.suffix || '常驻',
      description: 'No official description is available. View the spawn layout images below.',
      descriptionZh: '该地图暂无官方描述。可查看下方常规重生点与航母重生点布局图。',
      imageRemote: main ? `${BASE}${main}` : '',
      mapImages: {
        main: main ? `${BASE}${main}` : '',
        normal: map.normal_spawns_url && map.normal_spawns_url.webp ? `${BASE}${map.normal_spawns_url.webp}` : '',
        cv: map.cv_spawns_url && map.cv_spawns_url.webp ? `${BASE}${map.cv_spawns_url.webp}` : '',
        base: map.base_image_url && map.base_image_url.webp ? `${BASE}${map.base_image_url.webp}` : '',
      },
      mapIndex: (map.index || 0) + 1,
      mapVersion: map.suffix || '',
      isNew: false,
      stats: {},
      modules: [],
      rows: {},
    };
  });
}

async function localizeImages(aircraft, maps) {
  const tasks = [];
  for (const item of aircraft) {
    if (!item.imageRemote) continue;
    const dest = path.join(IMG_DIR, `aircraft-${item.id.replace(/[^a-z0-9_-]/gi, '_')}.jpg`);
    tasks.push({
      url: item.imageRemote,
      dest,
      apply: () => { item.image = `assets/img/${path.basename(dest)}`; },
    });
  }
  for (const item of maps) {
    const slug = item.slug.replace(/[^a-z0-9_-]/gi, '_');
    const mainDest = path.join(IMG_DIR, `map-${slug}.webp`);
    if (item.mapImages.main) {
      tasks.push({
        url: item.mapImages.main,
        dest: mainDest,
        apply: () => {
          item.image = `assets/img/${path.basename(mainDest)}`;
          item.mapImages.mainLocal = item.image;
        },
      });
    }
    const normalDest = path.join(IMG_DIR, `map-${slug}-normal.webp`);
    if (item.mapImages.normal) {
      tasks.push({
        url: item.mapImages.normal,
        dest: normalDest,
        apply: () => { item.mapImages.normalLocal = `assets/img/${path.basename(normalDest)}`; },
      });
    }
    const cvDest = path.join(IMG_DIR, `map-${slug}-cv.webp`);
    if (item.mapImages.cv) {
      tasks.push({
        url: item.mapImages.cv,
        dest: cvDest,
        apply: () => { item.mapImages.cvLocal = `assets/img/${path.basename(cvDest)}`; },
      });
    }
    const baseDest = path.join(IMG_DIR, `map-${slug}-base.webp`);
    if (item.mapImages.base) {
      tasks.push({
        url: item.mapImages.base,
        dest: baseDest,
        apply: () => { item.mapImages.baseLocal = `assets/img/${path.basename(baseDest)}`; },
      });
    }
  }

  let cursor = 0;
  let count = 0;
  async function worker() {
    for (;;) {
      const index = cursor;
      cursor += 1;
      if (index >= tasks.length) return;
      const task = tasks[index];
      if (await download(task.url, task.dest)) {
        task.apply();
        count += 1;
      }
    }
  }
  await Promise.all(Array.from({ length: 8 }, () => worker()));
  log(`images: ${count}/${tasks.length} ready`);
}

function updateCounts(items) {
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
      AIRCRAFT_CATEGORIES.map((type) => [type, aircraft.filter((item) => item.typeSlug === type).length])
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

async function main() {
  if (!fs.existsSync(CATALOG_PATH)) throw new Error('catalog.json missing; run npm run scrape first.');
  const catalog = JSON.parse(fs.readFileSync(CATALOG_PATH, 'utf8'));
  const baseItems = (catalog.items || []).filter((item) => item.kind !== 'aircraft' && item.kind !== 'map');

  log('Discovering aircraft...');
  const list = await discoverAircraft();
  log(`Scraping ${list.length} aircraft detail pages...`);
  const aircraft = await processAircraft(list);

  log('Building map entries...');
  const maps = await buildMaps();

  if (!NO_IMAGES) await localizeImages(aircraft, maps);

  // Link aircraft weapon modules to the existing weapon catalog.
  const weaponByUrl = new Map();
  const weaponByName = new Map();
  for (const weapon of baseItems.filter((item) => item.kind === 'weapon')) {
    weaponByUrl.set(weapon.url.replace(/\/$/, ''), weapon);
    weaponByName.set(`${weapon.name.toLowerCase()}|${weapon.typeSlug}`, weapon);
  }
  for (const item of aircraft) {
    item.modules = (item.modules || []).map((module) => {
      const match = weaponByUrl.get(module.url.replace(/\/$/, '')) ||
        weaponByName.get(`${module.name.toLowerCase()}|${module.category}`);
      return {
        ...module,
        key: match ? match.key : null,
        typeZh: match ? match.typeZh : '',
        typeShort: match ? match.typeShort : '',
      };
    });
  }

  const items = [...baseItems, ...aircraft, ...maps];
  catalog.items = items;
  catalog.meta.counts = updateCounts(items);
  catalog.meta.generatedAt = new Date().toISOString();
  catalog.meta.features = { aircraft: true, maps: true };
  fs.writeFileSync(CATALOG_PATH, JSON.stringify(catalog));
  fs.writeFileSync(path.join(DATA_DIR, 'meta.json'), JSON.stringify(catalog.meta, null, 2));
  log(`Catalog updated: ${items.length} total (${aircraft.length} aircraft, ${maps.length} maps).`);
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
