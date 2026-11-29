#!/usr/bin/env node
'use strict';

const fs = require('fs');
const path = require('path');
const { pinyin } = require('pinyin-pro');

const catalogPath = path.join(__dirname, '..', 'public', 'data', 'catalog.json');
const catalog = JSON.parse(fs.readFileSync(catalogPath, 'utf8'));

function compact(value) {
  return String(value || '').toLowerCase().replace(/[^a-z0-9\u3400-\u9fff]+/g, '');
}

for (const item of catalog.items) {
  const chinese = [item.nameZh, item.name, ...(item.aliases || [])].filter(Boolean).join(' ');
  let full = '';
  let initials = '';
  try {
    full = pinyin(chinese, { toneType: 'none', type: 'array' }).join('').toLowerCase();
    initials = pinyin(chinese, { toneType: 'none', type: 'array', pattern: 'first' }).join('').toLowerCase();
  } catch {
    full = '';
    initials = '';
  }
  item.searchPinyin = compact(full);
  item.searchPinyinInitials = compact(initials);
}

fs.writeFileSync(catalogPath, JSON.stringify(catalog));
console.log(`Added pinyin search fields to ${catalog.items.length} items.`);
