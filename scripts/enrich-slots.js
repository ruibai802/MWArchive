#!/usr/bin/env node
/**
 * Preserve every ship equipment slot (as opposed to the deduplicated module
 * list used by the normal detail view) and attach aircraft/helicopter
 * sub-weapons for the share card.
 *
 * Usage: node scripts/enrich-slots.js
 */

'use strict';

const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');
const CATALOG_PATH = path.join(ROOT, 'public', 'data', 'catalog.json');
const CACHE_DIR = path.join(ROOT, '.cache', 'slots');
const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36';
const CONCURRENCY = 4;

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
        headers: { 'user-agent': UA, accept: 'text/html,application/xhtml+xml', 'accept-language': 'zh-CN,zh;q=0.9' },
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
  parsed.searchParams.set('lang', 'zh-hans');
  return parsed.toString();
}

function extractModuleSlots(html) {
  const titleIndex = html.indexOf('<div class="modules-title">');
  if (titleIndex < 0) return [];
  const cardsStart = html.indexOf('<div class="small-cards">', titleIndex);
  if (cardsStart < 0) return [];
  const nextWrapper = html.indexOf('<div class="detail-view-wrapper">', cardsStart);
  const segment = html.slice(cardsStart, nextWrapper > cardsStart ? nextWrapper : cardsStart + 160000);
  const slots = [];
  for (const chunk of segment.split('<div class="small-card">').slice(1)) {
    const hrefMatch = chunk.match(/href="(https:\/\/mwstats\.info\/(?:modules|aircraft)\/[^"]+)"/);
    if (!hrefMatch) continue;
    const href = decodeEntities(hrefMatch[1]);
    const name =
      cleanText((chunk.match(/alt="([^"]+)"/) || [])[1] || '') ||
      cleanText((chunk.match(/ship-card__name">\s*<a[^>]*>([\s\S]*?)<\/a>/) || [])[1] || '');
    const type = cleanText((chunk.match(/ship-card__type[^>]*>([\s\S]*?)<\/div>/) || [])[1] || '')
      .replace(/普通|强化|稀有|史诗|传说/g, '')
      .replace(/\s+/g, ' ')
      .trim();
    const count = Number((chunk.match(/small-card__count">(\d+)X/) || [])[1] || 1);
    const locked = /small-card__locked/.test(chunk);
    slots.push({
      slot: slots.length + 1,
      name,
      typeZh: type,
      count,
      locked,
      url: baseUrl(href),
      category: (href.match(/\/(?:modules|aircraft)\/([^/]+)\//) || [])[1] || '',
    });
  }
  return slots;
}

async function main() {
  const catalog = JSON.parse(fs.readFileSync(CATALOG_PATH, 'utf8'));
  const ships = catalog.items.filter((item) => item.kind === 'ship' && item.url);
  const aircraft = catalog.items.filter((item) => item.kind === 'aircraft');
  const aircraftByUrl = new Map();
  for (const item of aircraft) aircraftByUrl.set(baseUrl(item.url), item);
  const weapons = catalog.items.filter((item) => item.kind === 'weapon');
  const weaponByUrl = new Map();
  for (const item of weapons) weaponByUrl.set(baseUrl(item.url), item);
  const normalizeModuleName = (value) => String(value || '')
    .replace(/^\[[^\]]+\]\s*/, '')
    .replace(/[\s\-_.,，。:：/\\'"“”‘’()（）\[\]]/g, '')
    .toLowerCase();
  const weaponByName = new Map();
  const aircraftByName = new Map();
  for (const item of weapons) {
    if (item.name) weaponByName.set(normalizeModuleName(item.name), item);
    if (item.nameZh) weaponByName.set(normalizeModuleName(item.nameZh), item);
  }
  for (const item of aircraft) {
    if (item.name) aircraftByName.set(normalizeModuleName(item.name), item);
    if (item.nameZh) aircraftByName.set(normalizeModuleName(item.nameZh), item);
  }
  const linkModule = (module) => {
    const linked = weaponByUrl.get(baseUrl(module.url)) || aircraftByUrl.get(baseUrl(module.url))
      || weaponByName.get(normalizeModuleName(module.nameZh || module.name))
      || aircraftByName.get(normalizeModuleName(module.nameZh || module.name));
    if (!linked) return module;
    return {
      ...module,
      key: linked.key,
      nameZh: linked.nameZh || linked.name || module.name,
      nameEn: linked.name || module.name,
      typeZh: linked.typeZh || module.typeZh || '',
      typeShort: linked.typeShort || module.typeShort || '',
      category: linked.typeSlug || module.category || '',
    };
  };

  // Aircraft already keep their full slot list in `modules`; add a numbered copy.
  for (const item of aircraft) {
    item.moduleSlots = (item.modules || []).map((module, index) => ({
      ...linkModule(module),
      slot: index + 1,
    }));
  }

  let cursor = 0;
  let done = 0;
  let failed = 0;
  const started = Date.now();

  async function worker() {
    for (;;) {
      const index = cursor;
      cursor += 1;
      if (index >= ships.length) return;
      const ship = ships[index];
      const cacheFile = path.join(CACHE_DIR, `${ship.key.replace(/[^a-z0-9_-]/gi, '_')}.json`);
      try {
        let slots;
        if (fs.existsSync(cacheFile)) {
          slots = JSON.parse(fs.readFileSync(cacheFile, 'utf8'));
        } else {
          const html = await fetchText(addLang(ship.url));
          slots = extractModuleSlots(html);
          fs.writeFileSync(cacheFile, JSON.stringify(slots));
        }
        // Attach local catalog keys, then aircraft sub-loadouts.
        for (const slot of slots) {
          Object.assign(slot, linkModule(slot));
          const linked = aircraftByUrl.get(slot.url);
          if (linked) {
            slot.subModules = (linked.modules || []).map((module, subIndex) => ({
              slot: subIndex + 1,
              name: module.nameZh || module.name,
              nameEn: module.name,
              type: module.typeZh || '',
              category: module.category || '',
              count: module.count || 1,
              locked: Boolean(module.locked),
            }));
          }
        }
        ship.moduleSlots = slots;
        ship.slotStats = {
          total: slots.length,
          locked: slots.filter((slot) => slot.locked).length,
          replaceable: slots.filter((slot) => !slot.locked).length,
          pending: 0,
        };
      } catch (error) {
        failed += 1;
        log(`FAILED ${ship.name}: ${error.message}`);
      }
      done += 1;
      if (done % 20 === 0 || done === ships.length) {
        log(`slots: ${done}/${ships.length} (${((Date.now() - started) / 1000).toFixed(1)}s)`);
      }
    }
  }

  await Promise.all(Array.from({ length: Math.min(CONCURRENCY, ships.length) }, () => worker()));
  fs.writeFileSync(CATALOG_PATH, JSON.stringify(catalog));
  log(`done: ${ships.length - failed}/${ships.length} ships, ${aircraft.length} aircraft`);
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
