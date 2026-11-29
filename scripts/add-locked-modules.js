#!/usr/bin/env node
/**
 * Add ship-exclusive / locked modules that are not present in the normal
 * weapon list. These modules exist in ship cards but are missing from the
 * catalog, so their detail pages and local links cannot resolve.
 *
 * Usage: node scripts/add-locked-modules.js
 */

'use strict';

const fs = require('fs');
const path = require('path');
const { parseWeaponDetail, extractTitle } = require('./scrape');

const ROOT = path.resolve(__dirname, '..');
const CATALOG_PATH = path.join(ROOT, 'public', 'data', 'catalog.json');
const IMAGE_DIR = path.join(ROOT, 'public', 'assets', 'img');
const CACHE_DIR = path.join(ROOT, '.cache', 'locked-pages');
const IMAGE_CACHE = path.join(ROOT, '.cache', 'locked-images');
const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36';
const CONCURRENCY = 6;
const WEAPON_CATEGORIES = new Set(['missile-battery', 'cannon', 'grenade-launcher', 'torpedo', 'autocannon', 'air-defence', 'aircraft-weapon']);
const RARITY = {
  Common: { zh: '普通', order: 1 },
  Enhanced: { zh: '强化', order: 2 },
  Rare: { zh: '稀有', order: 3 },
  Epic: { zh: '史诗', order: 4 },
  Legendary: { zh: '传说', order: 5 },
};

fs.mkdirSync(CACHE_DIR, { recursive: true });
fs.mkdirSync(IMAGE_CACHE, { recursive: true });
fs.mkdirSync(IMAGE_DIR, { recursive: true });

function log(...parts) {
  console.log(`[${new Date().toISOString().slice(11, 19)}]`, ...parts);
}

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function baseUrl(value) {
  const url = new URL(value, 'https://mwstats.info');
  url.search = '';
  url.hash = '';
  return url.toString();
}

function slugOf(value) {
  return baseUrl(value).split('/').filter(Boolean).pop();
}

async function fetchText(url, attempts = 4) {
  let last;
  for (let attempt = 1; attempt <= attempts; attempt += 1) {
    try {
      const response = await fetch(url, {
        headers: { 'user-agent': UA, accept: 'text/html,application/xhtml+xml', 'accept-language': 'zh-CN,zh;q=0.9' },
        signal: AbortSignal.timeout(30000),
      });
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      return await response.text();
    } catch (error) {
      last = error;
      if (attempt < attempts) await sleep(400 * attempt * attempt);
    }
  }
  throw new Error(`${url}: ${last && last.message}`);
}

async function downloadImage(url, slug) {
  if (!url) return '';
  const file = path.join(IMAGE_CACHE, `${slug}.bin`);
  const local = path.join(IMAGE_DIR, `weapon-locked-${slug}.webp`);
  if (fs.existsSync(local)) return `assets/img/weapon-locked-${slug}.webp`;
  let buffer;
  if (fs.existsSync(file)) {
    buffer = fs.readFileSync(file);
  } else {
    try {
      const response = await fetch(url, {
        headers: { 'user-agent': UA, accept: 'image/avif,image/webp,image/jpeg,image/*' },
        signal: AbortSignal.timeout(30000),
      });
      if (!response.ok) return '';
      buffer = Buffer.from(await response.arrayBuffer());
      fs.writeFileSync(file, buffer);
    } catch {
      return '';
    }
  }
  fs.writeFileSync(local, buffer);
  return `assets/img/weapon-locked-${slug}.webp`;
}

function recalcCounts(items) {
  const byKind = { ship: 0, weapon: 0, aircraft: 0, map: 0 };
  const byWeaponType = {};
  const byAircraftType = {};
  const byRarity = {};
  const byTierMap = {};
  for (const item of items) {
    byKind[item.kind] = (byKind[item.kind] || 0) + 1;
    if (item.kind === 'weapon') byWeaponType[item.typeSlug] = (byWeaponType[item.typeSlug] || 0) + 1;
    if (item.kind === 'aircraft') byAircraftType[item.typeSlug] = (byAircraftType[item.typeSlug] || 0) + 1;
    if (item.rarity) byRarity[item.rarity] = (byRarity[item.rarity] || 0) + 1;
    if (item.tier) byTierMap[item.tier] = (byTierMap[item.tier] || 0) + 1;
  }
  return {
    total: items.length,
    ships: byKind.ship,
    weapons: byKind.weapon,
    aircraft: byKind.aircraft,
    maps: byKind.map,
    byKind,
    byWeaponType,
    byAircraftType,
    byRarity,
    byTier: ['III', 'II', 'I'].filter((tier) => byTierMap[tier]).map((tier) => ({ tier, count: byTierMap[tier] })),
  };
}

function buildEquippedIndex(items) {
  const weapons = new Map(items.filter((item) => item.kind === 'weapon').map((item) => [item.key, item]));
  for (const weapon of weapons.values()) {
    weapon.equippedOn = [];
    weapon.equippedOnAircraft = [];
  }
  const addMount = (list, owner, slot) => {
    if (!slot.locked) return;
    let entry = list.find((row) => row.key === owner.key);
    if (!entry) {
      entry = { key: owner.key, name: owner.name, nameZh: owner.nameZh || owner.name, slots: [], count: 0, locked: true };
      list.push(entry);
    }
    entry.slots.push(slot.slot);
    entry.count += slot.count || 1;
  };
  for (const ship of items.filter((item) => item.kind === 'ship')) {
    for (const slot of ship.moduleSlots || []) {
      const weapon = weapons.get(slot.key);
      if (weapon) addMount(weapon.equippedOn, ship, slot);
    }
  }
  for (const aircraft of items.filter((item) => item.kind === 'aircraft')) {
    for (const slot of aircraft.moduleSlots || []) {
      const weapon = weapons.get(slot.key);
      if (weapon) addMount(weapon.equippedOnAircraft, aircraft, slot);
    }
  }
  for (const weapon of weapons.values()) {
    weapon.equippedOn.sort((a, b) => (a.nameZh || a.name).localeCompare(b.nameZh || b.name, 'zh-CN'));
    weapon.equippedOnAircraft.sort((a, b) => (a.nameZh || a.name).localeCompare(b.nameZh || b.name, 'zh-CN'));
    weapon.equippedOnCount = weapon.equippedOn.length;
    weapon.equippedOnAircraftCount = weapon.equippedOnAircraft.length;
  }
}

async function main() {
  const catalog = JSON.parse(fs.readFileSync(CATALOG_PATH, 'utf8'));
  const wanted = new Map();
  for (const item of catalog.items.filter((entry) => ['ship', 'aircraft'].includes(entry.kind))) {
    for (const slot of item.moduleSlots || []) {
      if (slot.key) continue;
      const category = (slot.category || (slot.url.match(/\/(?:modules|aircraft)\/([^/]+)\//) || [])[1] || '');
      if (!WEAPON_CATEGORIES.has(category)) continue;
      wanted.set(baseUrl(slot.url), { url: baseUrl(slot.url), category });
    }
  }

  const existingByUrl = new Map(catalog.items.map((item) => [baseUrl(item.url), item]));
  const missing = [...wanted.values()].filter((row) => !existingByUrl.has(row.url));
  log(`Missing locked weapon modules: ${missing.length} (${wanted.size} unique URLs)`);

  let cursor = 0;
  let done = 0;
  let added = 0;
  let failed = 0;
  const started = Date.now();

  async function worker() {
    for (;;) {
      const index = cursor;
      cursor += 1;
      if (index >= missing.length) return;
      const row = missing[index];
      const slug = slugOf(row.url);
      const cacheFile = path.join(CACHE_DIR, `${slug}.html`);
      try {
        let html;
        if (fs.existsSync(cacheFile)) html = fs.readFileSync(cacheFile, 'utf8');
        else {
          html = await fetchText(`${row.url}?lang=zh-hans`);
          fs.writeFileSync(cacheFile, html);
        }
        const listItem = {
          id: slug,
          name: extractTitle(html),
          url: row.url,
          typeSlug: row.category,
          image: null,
          variant: false,
          isNew: false,
          isAlpha: false,
        };
        const item = parseWeaponDetail(html, listItem);
        item.id = `locked-${slug}`;
        item.key = `w-locked-${slug}`;
        item.slug = slug;
        item.name = extractTitle(html) || item.name;
        item.nameZh = item.name;
        item.nameEn = item.name;
        item.descriptionZh = item.description || '';
        item.descriptionEn = '';
        item.historyZh = item.history && item.history.text ? item.history.text : '';
        item.rarityOrder = (RARITY[item.rarity] || {}).order || 0;
        item.rarityZh = (RARITY[item.rarity] || {}).zh || item.rarity || '';
        item.tierLabel = item.tier ? `T${item.tier}` : '';
        item.summary = `${item.typeZh || '武器'} · ${item.rarityZh || ''} · ${item.tier || ''} 级`;
        item.aliases = [];
        item.searchTerms = [item.name, item.nameZh, item.type, item.typeZh, item.rarity, item.rarityZh, item.country, item.countryZh].filter(Boolean);
        item.localImage = await downloadImage(item.imageRemote, slug);
        item.image = item.localImage || '';
        catalog.items.push(item);
        if (existingByUrl) existingByUrl.set(row.url, item);
        added += 1;
      } catch (error) {
        failed += 1;
        log(`FAILED ${row.url}: ${error.message}`);
      }
      done += 1;
      if (done % 20 === 0 || done === missing.length) {
        log(`locked: ${done}/${missing.length} (${((Date.now() - started) / 1000).toFixed(1)}s) added=${added} failed=${failed}`);
      }
    }
  }

  await Promise.all(Array.from({ length: Math.min(CONCURRENCY, missing.length) }, () => worker()));

  // Link every slot to either an existing or newly added item.
  const byUrl = new Map(catalog.items.map((item) => [baseUrl(item.url), item]));
  for (const item of catalog.items.filter((entry) => ['ship', 'aircraft'].includes(entry.kind))) {
    for (const slot of item.moduleSlots || []) {
      if (!slot.key) {
        const linked = byUrl.get(baseUrl(slot.url));
        if (linked) {
          slot.key = linked.key;
          slot.nameZh = linked.nameZh || linked.name;
          slot.typeZh = linked.typeZh || slot.typeZh;
        }
      }
    }
  }

  buildEquippedIndex(catalog.items);
  catalog.meta.counts = recalcCounts(catalog.items);
  catalog.meta.generatedAt = new Date().toISOString();
  fs.writeFileSync(CATALOG_PATH, JSON.stringify(catalog));
  log(`Done: added ${added}, failed ${failed}, total ${catalog.items.length}; linked weapons with equippedOn`);
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
