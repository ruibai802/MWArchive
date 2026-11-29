/* ==========================================================================
   Warship Armory — local Modern Warships database
   Vanilla ES2020. No build step, no runtime dependencies.
   ========================================================================== */

(() => {
  'use strict';

  const $ = (selector, root = document) => root.querySelector(selector);
  const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];

  const PAGE_SIZE = 36;
  const FAV_KEY = 'warshiparmory:favorites';
  const THEME_KEY = 'warshiparmory:theme';

  const RARITY_CLASS = {
    Common: 'rarity-common',
    Enhanced: 'rarity-enhanced',
    Rare: 'rarity-rare',
    Epic: 'rarity-epic',
    Legendary: 'rarity-legendary',
  };

  const RARITY_ZH = {
    Common: '普通',
    Enhanced: '强化',
    Rare: '稀有',
    Epic: '史诗',
    Legendary: '传说',
  };

  const COUNTRY_CODE = {
    USA: 'US',
    Russia: 'RU',
    China: 'CN',
    Japan: 'JP',
    France: 'FR',
    'South Korea': 'KR',
    'United Kingdom': 'UK',
    Italy: 'IT',
    Germany: 'DE',
    'Pan Spatial': 'PS',
    India: 'IN',
    Indonesia: 'ID',
    Spain: 'ES',
    Brazil: 'BR',
    Thailand: 'TH',
    Türkiye: 'TR',
    Turkey: 'TR',
    Peru: 'PE',
    Mexico: 'MX',
    DPRK: 'KP',
    Australia: 'AU',
    Philippines: 'PH',
  };

  const OBTAIN_ZH = {
    'Shop (Dollars)': '商店（美元）',
    'Shop (Gold)': '商店（金币）',
    'Battle Pass': '战斗通行证',
    Shop: '商店',
    Market: '市场',
    'Event Pass': '活动通行证',
    Gacha: '抽卡',
    'Loot box': '战利品箱',
    'Advent calendar': '降临节日历',
    Bundle: '礼包',
    'Time Limited Event': '限时活动',
    'Ranked Store': '排位商店',
    'Community Goal': '社区目标',
    Leaderboard: '排行榜',
  };

  const OBTAIN_LABEL = {
    '军火商店': '黄金 / 美金（军火商店）',
    '市场': '市场',
    '战斗通行证': '战斗通行证',
    '活动通行证': '活动通行证',
    '抽奖': '抽奖',
    '战利品箱': '战利品箱',
    '礼包': '礼包',
    '排位商店': '排位商店',
    '社区目标': '社区目标',
    '圣诞倒数日历': '圣诞倒数日历',
    '排行榜': '排行榜',
  };

  const UNIT_ZH = {
    knots: '节',
    km: '千米',
    m: '米',
    s: '秒',
    '%': '%',
    tons: '吨',
  };

  const VALUE_ZH = {
    Yes: '是',
    No: '否',
    High: '高空',
    Medium: '中空',
    Low: '低空',
    Surface: '水面',
    Air: '空中',
    Underwater: '水下',
    Manual: '手动',
    Automatic: '自动',
    Burst: '连发',
    Single: '单发',
  };

  const HISTORY_ZH = {
    Fictional: '虚构',
    虚构: '虚构',
    真实: '真实',
    'Concept/Prototype': '概念 / 原型',
    '概念/原型': '概念 / 原型',
    Historical: '历史',
    历史: '历史',
    Project: '计划',
    Blueprint: '图纸',
    图纸: '图纸',
  };

  const KIND_LABEL = {
    ship: '舰船',
    weapon: '武器',
    aircraft: '飞行器',
    map: '地图',
  };

  const SHIP_TYPE_ORDER = [
    'battleship', 'destroyer', 'cruiser', 'carrier', 'submarine', 'frigate',
    'corvette', 'assault-carrier', 'assault-landing-ship', 'hovercraft',
    'ekranoplan', 'sky-carrier',
  ];

  const WEAPON_TYPE_ORDER = [
    'missile-battery', 'cannon', 'grenade-launcher', 'torpedo', 'autocannon', 'air-defence', 'aircraft-weapon',
  ];

  const AIRCRAFT_TYPE_ORDER = ['fighter', 'bomber', 'drone', 'helicopter', 'strike-fighter'];
  const AIRCRAFT_TYPE_LABEL = {
    fighter: '战斗机',
    bomber: '轰炸机',
    drone: '无人机',
    helicopter: '直升机',
    'strike-fighter': '战斗攻击机 / 战轰',
  };

  const SEARCH_LEVEL_LABEL = {
    exact: '精确匹配',
    prefix: '前缀 / 编号',
    contains: '包含 / 别名',
    fuzzy: '近似 / 语义',
  };

  // Query-side synonym expansion keeps search forgiving without touching the
  // identity of the underlying MW Stats records.
  const SEARCH_SYNONYMS = {
    '垂发': ['垂直发射系统', 'vls', 'mk41', 'mk-41'],
    '垂发系统': ['垂发', '垂直发射系统', 'vls'],
    'vls': ['垂发', '垂直发射系统', 'mk41'],
    '垂直发射': ['垂发', '垂直发射系统', 'vls'],
    '垂直发射系统': ['垂发', 'vls', 'mk41'],
    '标准6': ['标准-6', 'sm-6', 'sm6', 'rim-174', 'rim174'],
    '标准-6': ['标准6', 'sm-6', 'sm6', 'rim-174'],
    'sm6': ['标准6', '标准-6', 'sm-6', 'rim-174'],
    'sm-6': ['标准6', '标准-6', 'sm6', 'rim-174'],
    '伯克': ['阿利伯克', '阿利·伯克', 'arleigh burke', 'boke'],
    '阿利伯克': ['伯克', '阿利·伯克', 'arleigh burke'],
    '阿利·伯克': ['伯克', '阿利伯克', 'arleigh burke'],
    'boke': ['伯克', '阿利伯克', 'arleigh burke'],
    'chuifa': ['垂发', '垂直发射系统', 'vls'],
    'biaozhun6': ['标准6', '标准-6', 'sm-6', 'sm6'],
    'mk41': ['mk-41', 'mark 41', '垂直发射系统'],
    'mk-41': ['mk41', 'mark 41', '垂直发射系统'],
  };


  const RARITY_COLOR = {
    Common: '#9ca9aa',
    Enhanced: '#71d195',
    Rare: '#62afe8',
    Epic: '#f0b45c',
    Legendary: '#bb8df2',
  };

  const WEAPON_TYPE_LABEL = {
    'missile-battery': '导弹',
    cannon: '舰炮',
    'grenade-launcher': '榴弹发射器',
    torpedo: '鱼雷',
    autocannon: '自动炮',
    'air-defence': '防空',
    'aircraft-weapon': '飞行器武器',
  };

  const SHIP_STAT_LABELS = {
    health: ['耐久', 'HEALTH'],
    speed: ['航速', 'SPEED'],
    maneuveringAbility: ['机动性', 'MANEUVERING'],
    stealth: ['隐身值', 'STEALTH'],
    stealthRate: ['隐身率', 'STEALTH RATE'],
    surfaceVisibility: ['水面被发现', 'SURFACE VISIBILITY'],
    aerialVisibility: ['空中被发现', 'AERIAL VISIBILITY'],
    underwaterVisibility: ['水下被发现', 'UNDERWATER VISIBILITY'],
    movementPenalty: ['机动惩罚', 'MOVEMENT PENALTY'],
    totalDpm: ['总 DPM', 'TOTAL DPM'],
    totalDpmSurface: ['对舰 DPM', 'SURFACE DPM'],
    totalDpmAir: ['对空 DPM', 'AIR DPM'],
    totalDpmUnderwater: ['反潜 DPM', 'UNDERWATER DPM'],
    viewRange: ['视野', 'VIEW RANGE'],
    reconData: ['侦察间隔', 'RECON DATA'],
    oxygenCapacity: ['氧气容量', 'OXYGEN CAPACITY'],
    carrierDeckResources: ['航母资源点', 'CARRIER DECK RESOURCES'],
    consumableAmmoReserve: ['弹药储备', 'AMMO RESERVE'],
    consumableEngineBoost: ['引擎增压', 'ENGINE BOOST'],
    consumableDamageControl: ['损管', 'DAMAGE CONTROL'],
    consumableOxygenReserve: ['氧气储备', 'OXYGEN RESERVE'],
    consumableCountermeasures: ['干扰弹', 'COUNTERMEASURES'],
    consumableElectronicWarfare: ['电子战', 'ELECTRONIC WARFARE'],
    consumableTorpedoCountermeasures: ['反鱼雷', 'TORPEDO COUNTERMEASURES'],
    consumableSmoke: ['烟雾弹', 'SMOKE'],
  };

  const WEAPON_STAT_LABELS = {
    dpm: ['最大 DPM', 'MAX DPM'],
    projectileDamage: ['单发伤害', 'DAMAGE PER SHOT'],
    projectileDamageWithCriticalDamage: ['暴击伤害', 'CRITICAL DAMAGE'],
    burstDamage: ['爆发伤害', 'BURST DAMAGE'],
    totalDamage: ['总伤害', 'TOTAL DAMAGE'],
    weaponFireRange: ['最大射程', 'RANGE'],
    weaponMinFireRange: ['最小射程', 'MIN RANGE'],
    weaponReload: ['装填时间', 'RELOAD'],
    weaponFireRate: ['射速', 'FIRE RATE'],
    ammoCount: ['备弹量', 'AMMO COUNT'],
    weaponClipSize: ['弹匣容量', 'CLIP SIZE'],
    weaponLaunchCount: ['齐射数量', 'SHOTS IN VOLLEY'],
    weaponFireCount: ['每发弹丸', 'PROJECTILES PER SHOT'],
    weaponLaunchDelayMax: ['齐射间隔', 'LAUNCH DELAY'],
    weaponPreparingToFireDelayMax: ['开火准备', 'PREPARE DELAY'],
    burstLength: ['爆发时长', 'BURST LENGTH'],
    attackLength: ['攻击节拍', 'ATTACK LENGTH'],
    accuracy: ['精度', 'ACCURACY'],
    projectileSpread: ['弹丸散布', 'DISPERSION'],
    recoil: ['后坐力', 'RECOIL'],
    criticalDamageChance: ['暴击率', 'CRIT CHANCE'],
    bulletGuidance: ['制导', 'GUIDANCE'],
    projectileSpeed: ['最大弹速', 'MAX SPEED'],
    projectileStartSpeed: ['初速', 'START SPEED'],
    projectileAcceleration: ['加速度', 'ACCELERATION'],
    projectileHealth: ['弹丸生命', 'PROJECTILE HEALTH'],
    projectileRicochet: ['跳弹', 'RICOCHET'],
    susceptibleToCountermeasures: ['易受干扰', 'SUSCEPTIBLE TO CM'],
    lockTimeMax: ['锁定时间', 'LOCK-ON TIME'],
    flightAltitude: ['飞行高度', 'FLIGHT ALTITUDE'],
    firingType: ['射击模式', 'FIRING TYPE'],
    hasAoeDamage: ['范围伤害', 'AREA DAMAGE'],
    aoeDamage: ['范围伤害值', 'AOE DAMAGE'],
    aoeDamageRadius: ['范围半径', 'AOE RADIUS'],
  };

  const AIRCRAFT_STAT_LABELS = {
    health: ['耐久', 'HEALTH'],
    stealth: ['隐身值', 'STEALTH'],
    cooldown: ['冷却', 'COOLDOWN'],
    speedMax: ['最大速度', 'MAX SPEED'],
    speedMin: ['最小速度', 'MIN SPEED'],
    speedAfterburner: ['加力速度', 'AFTERBURNER'],
    totalDpm: ['总 DPM', 'TOTAL DPM'],
    viewRange: ['视野', 'VIEW RANGE'],
    stealthRate: ['隐身率', 'STEALTH RATE'],
    totalDamage: ['总伤害', 'TOTAL DAMAGE'],
    totalDpmAir: ['对空 DPM', 'AIR DPM'],
    totalDamageAir: ['对空伤害', 'AIR DAMAGE'],
    squadronSize: ['编队规模', 'SQUADRON SIZE'],
    aviationReserve: ['航空储备', 'AVIATION RESERVE'],
    totalDpmSurface: ['对舰 DPM', 'SURFACE DPM'],
    totalDamageSurface: ['对舰伤害', 'SURFACE DAMAGE'],
    totalDpmUnderwater: ['反潜 DPM', 'UNDERWATER DPM'],
    totalDamageUnderwater: ['反潜伤害', 'UNDERWATER DAMAGE'],
    aerialVisibility: ['空中被发现', 'AERIAL VISIBILITY'],
    surfaceVisibility: ['水面被发现', 'SURFACE VISIBILITY'],
    underwaterVisibility: ['水下被发现', 'UNDERWATER VISIBILITY'],
    totalBurstDamage: ['总爆发伤害', 'TOTAL BURST'],
    burstDamageBaseAir: ['对空爆发', 'AIR BURST'],
    burstDamageBaseSurface: ['对舰爆发', 'SURFACE BURST'],
    burstDamageBaseUnderwater: ['反潜爆发', 'UNDERWATER BURST'],
    maneuveringAbility: ['机动性', 'MANEUVERING'],
  };

  const SHIP_STAT_GROUPS = [
    {
      title: '机动与生存',
      label: 'MOBILITY / SURVIVABILITY',
      keys: ['health', 'speed', 'maneuveringAbility', 'stealth', 'stealthRate', 'surfaceVisibility', 'aerialVisibility', 'underwaterVisibility', 'movementPenalty'],
    },
    {
      title: '火力投射',
      label: 'FIREPOWER',
      keys: ['totalDpm', 'totalDpmSurface', 'totalDpmAir', 'totalDpmUnderwater'],
    },
    {
      title: '侦察与特殊系统',
      label: 'RECON / SPECIAL',
      keys: ['viewRange', 'reconData', 'oxygenCapacity', 'carrierDeckResources'],
    },
    {
      title: '消耗品储备',
      label: 'CONSUMABLES',
      keys: ['consumableAmmoReserve', 'consumableEngineBoost', 'consumableDamageControl', 'consumableOxygenReserve', 'consumableCountermeasures', 'consumableElectronicWarfare', 'consumableTorpedoCountermeasures', 'consumableSmoke'],
    },
  ];

  const AIRCRAFT_STAT_GROUPS = [
    {
      title: '飞行性能',
      label: 'FLIGHT PERFORMANCE',
      keys: ['health', 'speedMax', 'speedMin', 'speedAfterburner', 'maneuveringAbility', 'cooldown'],
    },
    {
      title: '火力投射',
      label: 'FIREPOWER',
      keys: ['totalDpm', 'totalDamage', 'totalDpmAir', 'totalDamageAir', 'totalDpmSurface', 'totalDamageSurface', 'totalDpmUnderwater', 'totalDamageUnderwater', 'totalBurstDamage', 'burstDamageBaseAir', 'burstDamageBaseSurface', 'burstDamageBaseUnderwater'],
    },
    {
      title: '侦察与生存',
      label: 'RECON / SURVIVABILITY',
      keys: ['stealth', 'stealthRate', 'surfaceVisibility', 'aerialVisibility', 'underwaterVisibility', 'viewRange', 'squadronSize', 'aviationReserve'],
    },
  ];

  const WEAPON_STAT_GROUPS = [
    {
      title: '伤害与射程',
      label: 'DAMAGE / RANGE',
      keys: ['dpm', 'projectileDamage', 'projectileDamageWithCriticalDamage', 'burstDamage', 'totalDamage', 'weaponFireRange', 'weaponMinFireRange', 'weaponReload', 'weaponFireRate', 'ammoCount', 'weaponClipSize', 'weaponLaunchCount', 'weaponFireCount', 'weaponLaunchDelayMax', 'weaponPreparingToFireDelayMax', 'burstLength', 'attackLength'],
    },
    {
      title: '精度与弹道',
      label: 'ACCURACY / BALLISTICS',
      keys: ['accuracy', 'projectileSpread', 'recoil', 'criticalDamageChance', 'bulletGuidance', 'projectileSpeed', 'projectileStartSpeed', 'projectileAcceleration', 'projectileHealth', 'projectileRicochet', 'susceptibleToCountermeasures', 'lockTimeMax', 'flightAltitude', 'firingType'],
    },
    {
      title: '范围伤害',
      label: 'AREA EFFECT',
      keys: ['hasAoeDamage', 'aoeDamage', 'aoeDamageRadius'],
    },
  ];

  const state = {
    catalog: null,
    items: [],
    filtered: [],
    q: '',
    kind: 'all',
    type: '',
    tier: '',
    rarity: '',
    country: '',
    obtain: '',
    subcategory: '',
    target: '',
    control: '',
    newOnly: false,
    sort: 'default',
    searchLevel: '',
    favOnly: false,
    limit: PAGE_SIZE,
    favorites: new Set(),
    compare: [],
    compareMode: 'max',
    compareLoadouts: {},
    detailKey: null,
    detailStack: [],
    previousFocus: null,
    toastTimer: null,
  };

  const els = {
    html: document.documentElement,
    searchForm: $('#searchForm'),
    searchInput: $('#searchInput'),
    searchClear: $('#searchClear'),
    quickRow: $('.quick-row'),
    tabs: $$('.view-tab'),
    typeFilter: $('#typeFilter'),
    tierFilter: $('#tierFilter'),
    rarityFilter: $('#rarityFilter'),
    countryFilter: $('#countryFilter'),
    obtainFilter: $('#obtainFilter'),
    subcategoryFilter: $('#subcategoryFilter'),
    targetFilter: $('#targetFilter'),
    controlFilter: $('#controlFilter'),
    newOnlyFilter: $('#newOnlyFilter'),
    sortFilter: $('#sortFilter'),
    resetFilters: $('#resetFilters'),
    resultCount: $('#resultCount'),
    resultChips: $('#resultChips'),
    favHint: $('#favHint'),
    favToggle: $('#favToggle'),
    themeToggle: $('#themeToggle'),
    syncButton: $('#syncButton'),
    loading: $('#catalogLoading'),
    grid: $('#grid'),
    empty: $('#emptyState'),
    emptyHint: $('#emptyHint'),
    emptyReset: $('#emptyReset'),
    loadMore: $('#loadMore'),
    remainingCount: $('#remainingCount'),
    detailRoot: $('#detailRoot'),
    shareRoot: $('#shareRoot'),
    compareRoot: $('#compareRoot'),
    compareTray: $('#compareTray'),
    compareCount: $('#compareCount'),
    compareChips: $('#compareChips'),
    toast: $('#toast'),
    statShips: $('#statShips'),
    statWeapons: $('#statWeapons'),
    statAircraft: $('#statAircraft'),
    statMaps: $('#statMaps'),
    statTotal: $('#statTotal'),
    statDate: $('#statDate'),
    metaDate: $('#metaDate'),
    metaEntries: $('#metaEntries'),
  };

  /* ------------------------------------------------------------------------
     Utilities
     ------------------------------------------------------------------------ */

  function escapeHtml(value) {
    return String(value == null ? '' : value)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function escapeRegExp(value) {
    return String(value).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  }

  function normalize(value) {
    return String(value == null ? '' : value)
      .normalize('NFKD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase()
      .replace(/[·•/\\_,;:+()[\]{}'"!?&@#%^*=<>\-–—，。、；：！？（）【】《》]/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
  }

  function compact(value) {
    return normalize(value).replace(/\s+/g, '');
  }

  function formatDate(iso) {
    if (!iso) return '—';
    const date = new Date(iso);
    if (Number.isNaN(date.getTime())) return '—';
    return new Intl.DateTimeFormat('zh-CN', {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    }).format(date).replace(/\//g, '.');
  }

  function rarityClass(rarity) {
    return RARITY_CLASS[rarity] || 'rarity-common';
  }

  function countryCode(country) {
    return COUNTRY_CODE[country] || String(country || '--').slice(0, 2).toUpperCase();
  }

  function obtainZh(values) {
    if (!Array.isArray(values) || !values.length) return '';
    return values.map((value) => {
      if (OBTAIN_ZH[value]) return OBTAIN_ZH[value];
      if (value.startsWith('Time Limited Event')) return `限时活动${value.includes(':') ? ' · ' + value.split(':').slice(1).join(':').trim() : ''}`;
      return value;
    }).join(' / ');
  }

  function safeSourceUrl(url) {
    return typeof url === 'string' && url.startsWith('https://mwstats.info/') ? url : 'https://mwstats.info/';
  }

  function localizedSourceUrl(url) {
    try {
      const parsed = new URL(url);
      parsed.searchParams.set('lang', 'zh-hans');
      return parsed.toString();
    } catch {
      return 'https://mwstats.info/?lang=zh-hans';
    }
  }

  function displayName(item) {
    return item.nameZh || item.name;
  }

  function englishName(item) {
    return item.nameEn || item.name;
  }

  function itemDescription(item) {
    return item.descriptionZh || item.description || '';
  }

  function itemPros(item) {
    return Array.isArray(item.prosZh) && item.prosZh.length ? item.prosZh : (item.pros || []);
  }

  function itemCons(item) {
    return Array.isArray(item.consZh) && item.consZh.length ? item.consZh : (item.cons || []);
  }

  function itemHistory(item) {
    return item.historyZh && item.historyZh.text ? item.historyZh : (item.history || { label: '', text: '' });
  }

  function statUnit(stat) {
    if (!stat || !stat.unit) return '';
    const unit = UNIT_ZH[stat.unit] || stat.unit;
    return unit === '%' ? '%' : ` ${unit}`;
  }

  function statValue(stat, field = 'maxText') {
    if (!stat) return '';
    let value = stat[field];
    if (value == null || value === '' || value === '–') return '';
    if (VALUE_ZH[value]) value = VALUE_ZH[value];
    return `${value}${statUnit(stat)}`;
  }

  function statNumberForSort(stat) {
    if (!stat) return 0;
    return typeof stat.max === 'number' ? stat.max : 0;
  }

  function highlight(text, query) {
    const safe = escapeHtml(text);
    const terms = String(query || '').trim().split(/\s+/).filter(Boolean);
    if (!terms.length) return safe;
    let result = safe;
    for (const term of terms) {
      const escaped = escapeHtml(term);
      const regex = new RegExp(escapeRegExp(escaped), 'gi');
      result = result.replace(regex, (match) => `<mark>${match}</mark>`);
    }
    return result;
  }

  let syncPollTimer = null;
  let syncWasRunning = false;

  function applySyncState(data) {
    if (!els.syncButton) return;
    const label = $('.icon-button-label', els.syncButton) || els.syncButton;
    const running = Boolean(data.running);
    els.syncButton.classList.toggle('is-syncing', running);
    els.syncButton.disabled = running;
    els.syncButton.setAttribute('aria-busy', String(running));
    if (running) {
      const percent = data.progress && data.progress.total
        ? Math.min(99, Math.round((data.progress.current / data.progress.total) * 100))
        : null;
      label.textContent = percent == null ? '同步中' : `同步 ${percent}%`;
      els.syncButton.title = [data.stage, data.message].filter(Boolean).join(' · ');
    } else {
      label.textContent = '同步';
      els.syncButton.title = '一键同步 MW Stats 数据';
    }

    if (syncWasRunning && !running) {
      clearTimeout(syncPollTimer);
      syncPollTimer = null;
      if (data.ok) {
        toast('同步完成，正在刷新数据…');
        setTimeout(() => window.location.reload(), 1100);
      } else {
        toast('同步失败：' + (data.error || data.message || '未知错误'));
      }
    }
    syncWasRunning = running;
  }

  async function pollSyncStatus() {
    try {
      const response = await fetch('/api/sync/status', { cache: 'no-store' });
      if (!response.ok) return;
      const data = await response.json();
      applySyncState(data);
      if (data.running) {
        clearTimeout(syncPollTimer);
        syncPollTimer = setTimeout(pollSyncStatus, 1500);
      }
    } catch {
      /* static hosting: no sync API */
    }
  }

  async function beginSync() {
    if (!els.syncButton || els.syncButton.disabled) return;
    els.syncButton.disabled = true;
    els.syncButton.classList.add('is-syncing');
    const label = $('.icon-button-label', els.syncButton);
    if (label) label.textContent = '启动中';
    try {
      const response = await fetch('/api/sync', { method: 'POST', cache: 'no-store' });
      const data = await response.json();
      applySyncState(data);
      if (data.running) {
        toast('同步已开始。首次同步可能需要数分钟，完成后会自动刷新。');
        clearTimeout(syncPollTimer);
        syncPollTimer = setTimeout(pollSyncStatus, 1200);
      } else if (!response.ok) {
        els.syncButton.disabled = false;
        els.syncButton.classList.remove('is-syncing');
        if (label) label.textContent = '同步';
        toast(data.error || '同步任务已在运行');
      }
    } catch {
      els.syncButton.disabled = false;
      els.syncButton.classList.remove('is-syncing');
      if (label) label.textContent = '同步';
      toast('无法启动同步：请通过 start.bat / npm start 打开本地服务器。');
    }
  }

  function toast(message) {
    if (!els.toast) return;
    els.toast.textContent = message;
    els.toast.classList.add('is-visible');
    clearTimeout(state.toastTimer);
    state.toastTimer = setTimeout(() => els.toast.classList.remove('is-visible'), 1800);
  }

  function readFavorites() {
    try {
      const parsed = JSON.parse(localStorage.getItem(FAV_KEY) || localStorage.getItem('mwarchive:favorites') || '[]');
      return new Set(Array.isArray(parsed) ? parsed : []);
    } catch {
      return new Set();
    }
  }

  function saveFavorites() {
    try {
      localStorage.setItem(FAV_KEY, JSON.stringify([...state.favorites]));
    } catch {
      /* storage can be unavailable in private contexts */
    }
  }

  /* ------------------------------------------------------------------------
     Data preparation
     ------------------------------------------------------------------------ */

  function prepareItems(items) {
    return items.map((item, index) => {
      const title = displayName(item);
      const english = englishName(item);
      const aliases = Array.isArray(item.aliases) ? item.aliases : [];
      const tierLabel = item.tier ? `${item.tier} 级` : '';
      const searchTerms = [...new Set([title, english, item.name, item.nameZh, ...aliases].filter(Boolean))];
      const terms = searchTerms.map((term) => ({ norm: normalize(term), compact: compact(term) }));
      const haystack = normalize([
        ...searchTerms,
        KIND_LABEL[item.kind],
        item.country,
        item.countryZh,
        item.type,
        item.typeZh,
        item.typeShort,
        item.subcategory,
        item.controlType,
        item.target,
        tierLabel,
        item.tier ? `T${item.tier}` : '',
        item.rarity,
        item.rarityZh,
        ...(item.obtain || []),
        ...(item.obtain || []).map((value) => OBTAIN_LABEL[value] || value),
        ...(item.obtain || []).flatMap((value) => value === '军火商店' ? ['黄金', '美金', '黄金美金', 'Gold', 'Dollars'] : []),
      ].filter(Boolean).join(' '));
      return {
        ...item,
        _index: index,
        _name: normalize(title),
        _nameEn: normalize(english),
        _compactName: compact(title),
        _compactNameEn: compact(english),
        _searchTerms: terms,
        _aliases: aliases.map((alias) => ({ norm: normalize(alias), compact: compact(alias) })),
        _pinyin: compact(item.searchPinyin || ''),
        _pinyinInitials: compact(item.searchPinyinInitials || ''),
        _haystack: haystack,
      };
    });
  }

  function queryVariants(rawQuery) {
    const base = normalize(rawQuery);
    if (!base) return [];
    const values = new Set([base, compact(base)]);
    const add = (value) => {
      const norm = normalize(value);
      if (norm) {
        values.add(norm);
        values.add(compact(norm));
      }
    };
    for (const [key, expansions] of Object.entries(SEARCH_SYNONYMS)) {
      const normKey = normalize(key);
      if (base === normKey || base.includes(normKey) || compact(base).includes(compact(normKey))) {
        for (const expansion of expansions) add(expansion);
      }
    }
    const pinyinQuery = compact(base);
    const pinyinAliases = { boke: '伯克', chuifa: '垂发', biaozhun6: '标准6' };
    if (pinyinAliases[pinyinQuery]) add(pinyinAliases[pinyinQuery]);
    return [...values].filter(Boolean);
  }

  function editDistance(a, b, limit = 2) {
    a = String(a || '');
    b = String(b || '');
    if (Math.abs(a.length - b.length) > limit) return limit + 1;
    const rows = Array.from({ length: a.length + 1 }, (_, index) => index);
    for (let j = 1; j <= b.length; j += 1) {
      let previous = rows[0];
      rows[0] = j;
      for (let i = 1; i <= a.length; i += 1) {
        const old = rows[i];
        rows[i] = Math.min(
          rows[i] + 1,
          rows[i - 1] + 1,
          previous + (a[i - 1] === b[j - 1] ? 0 : 1)
        );
        previous = old;
      }
    }
    return rows[a.length];
  }

  function searchCatalog(items, rawQuery) {
    const variants = queryVariants(rawQuery);
    if (!variants.length) return { items: [], level: '' };
    const normalVariants = [...new Set(variants.map((value) => normalize(value)).filter(Boolean))];
    const compactVariants = [...new Set(variants.map((value) => compact(value)).filter(Boolean))];
    const baseNormal = normalize(rawQuery);
    const baseCompact = compact(rawQuery);
    const exact = [];
    const prefix = [];
    const contains = [];
    const fuzzy = [];

    for (const item of items) {
      let exactRank = 0;
      let prefixRank = Infinity;
      let containsRank = Infinity;
      const terms = item._searchTerms || [];
      for (const term of terms) {
        if (normalVariants.includes(term.norm) || compactVariants.includes(term.compact)) {
          exactRank = Math.max(exactRank, term.norm.length);
          continue;
        }
        if ((baseNormal && term.norm.startsWith(baseNormal)) || (baseCompact && term.compact.startsWith(baseCompact))) {
          prefixRank = Math.min(prefixRank, term.norm.length || 999);
        }
        if (normalVariants.some((value) => term.norm.includes(value)) || compactVariants.some((value) => term.compact.includes(value))) {
          containsRank = Math.min(containsRank, Math.max(1, term.norm.indexOf(normalVariants[0]) + 1));
        }
      }
      if (item._pinyin || item._pinyinInitials) {
        if (compactVariants.some((value) => item._pinyin === value || item._pinyinInitials === value)) {
          // A pinyin spelling alone is a very strong alias-level match.
          exactRank = Math.max(exactRank, 8);
        } else if ((baseCompact && item._pinyin.startsWith(baseCompact)) || (baseCompact && item._pinyinInitials.startsWith(baseCompact))) {
          prefixRank = Math.min(prefixRank, 30);
        } else if (compactVariants.some((value) => item._pinyin.includes(value) || item._pinyinInitials.includes(value))) {
          containsRank = Math.min(containsRank, 30);
        }
      }
      if (exactRank) {
        exact.push({ item, rank: exactRank });
        continue;
      }
      if (prefixRank < Infinity) {
        prefix.push({ item, rank: prefixRank });
        continue;
      }
      if (containsRank < Infinity) {
        contains.push({ item, rank: containsRank });
        continue;
      }
      if (normalVariants.length) {
        let distance = 99;
        const allTerms = [...terms.map((term) => term.compact), item._pinyin, item._pinyinInitials].filter(Boolean);
        for (const value of compactVariants) {
          if (value.length < 2) continue;
          const limit = value.length <= 4 ? 1 : 2;
          for (const term of allTerms) {
            const d = editDistance(value, term, limit);
            if (d < distance && d <= limit) distance = d;
          }
        }
        if (distance < 99) fuzzy.push({ item, rank: distance });
      }
    }

    const pick = (rows) => rows.sort((a, b) => a.rank - b.rank || a.item._index - b.item._index).map((row) => row.item);
    if (exact.length) return { items: pick(exact), level: 'exact' };
    if (prefix.length) return { items: pick(prefix), level: 'prefix' };
    if (contains.length) return { items: pick(contains), level: 'contains' };
    if (fuzzy.length) return { items: pick(fuzzy).slice(0, 80), level: 'fuzzy' };
    return { items: [], level: '' };
  }


  /* ------------------------------------------------------------------------
     Filters and URL state
     ------------------------------------------------------------------------ */

  function parseStateFromUrl() {
    const params = new URLSearchParams(window.location.search);
    const kind = params.get('kind');
    state.kind = ['ship', 'weapon', 'aircraft', 'map'].includes(kind) ? kind : 'all';
    state.q = params.get('q') || '';
    state.type = params.get('type') || '';
    state.tier = ['I', 'II', 'III'].includes(params.get('tier')) ? params.get('tier') : '';
    state.rarity = RARITY_ZH[params.get('rarity')] ? params.get('rarity') : '';
    state.country = params.get('country') || '';
    state.obtain = params.get('obtain') || '';
    state.subcategory = params.get('subcategory') || '';
    state.target = params.get('target') || '';
    state.control = params.get('control') || '';
    state.newOnly = params.get('new') === '1';
    state.sort = ['default', 'name', 'rarity', 'tier'].includes(params.get('sort')) ? params.get('sort') : 'default';
    state.favOnly = params.get('fav') === '1';

    if (state.kind === 'map') {
      state.tier = '';
      state.rarity = '';
      state.country = '';
      state.type = '';
    }

    els.searchInput.value = state.q;
    els.tierFilter.value = state.tier;
    els.rarityFilter.value = state.rarity;
    els.sortFilter.value = state.sort;
    els.searchClear.hidden = !state.q;

    for (const tab of els.tabs) {
      const active = tab.dataset.kind === state.kind;
      tab.classList.toggle('is-active', active);
      tab.setAttribute('aria-selected', String(active));
    }

    els.favToggle.setAttribute('aria-pressed', String(state.favOnly));
    els.favHint.hidden = !state.favOnly;
  }

  function buildSearchParams() {
    const params = new URLSearchParams(window.location.search);
    const values = {
      q: state.q.trim(),
      kind: state.kind === 'all' ? '' : state.kind,
      type: state.type,
      tier: state.tier,
      rarity: state.rarity,
      country: state.country,
      obtain: state.obtain,
      subcategory: state.subcategory,
      target: state.target,
      control: state.control,
      new: state.newOnly ? '1' : '',
      sort: state.sort === 'default' ? '' : state.sort,
      fav: state.favOnly ? '1' : '',
    };
    for (const [key, value] of Object.entries(values)) {
      if (value) params.set(key, value);
      else params.delete(key);
    }
    return params;
  }

  function replaceUrl(extra = {}) {
    const params = buildSearchParams();
    for (const [key, value] of Object.entries(extra)) {
      if (value) params.set(key, value);
      else params.delete(key);
    }
    const query = params.toString();
    const next = `${window.location.pathname}${query ? `?${query}` : ''}`;
    window.history.replaceState({}, '', next);
  }

  function currentItemParam() {
    return new URLSearchParams(window.location.search).get('item');
  }

  function updateUrlForItem(key) {
    replaceUrl({ item: key || '' });
  }

  function resetAll() {
    state.q = '';
    state.kind = 'all';
    state.type = '';
    state.tier = '';
    state.rarity = '';
    state.country = '';
    state.obtain = '';
    state.subcategory = '';
    state.target = '';
    state.control = '';
    state.newOnly = false;
    state.sort = 'default';
    state.searchLevel = '';
    state.favOnly = false;
    state.limit = PAGE_SIZE;

    els.searchInput.value = '';
    els.searchClear.hidden = true;
    els.tierFilter.value = '';
    els.rarityFilter.value = '';
    els.sortFilter.value = '';
    if (els.obtainFilter) els.obtainFilter.value = '';
    if (els.subcategoryFilter) els.subcategoryFilter.value = '';
    if (els.targetFilter) els.targetFilter.value = '';
    if (els.controlFilter) els.controlFilter.value = '';
    if (els.newOnlyFilter) els.newOnlyFilter.checked = false;
    els.favToggle.setAttribute('aria-pressed', 'false');
    els.favHint.hidden = true;
    for (const tab of els.tabs) {
      const active = tab.dataset.kind === 'all';
      tab.classList.toggle('is-active', active);
      tab.setAttribute('aria-selected', String(active));
    }
    syncFilterOptions();
    replaceUrl({ item: '' });
    applyFilters({ scroll: false });
  }

  function syncFilterOptions() {
    const visibleItems = state.kind === 'all'
      ? state.items
      : state.items.filter((item) => item.kind === state.kind);

    // Type groups for the selected tab
    const typeOptions = [];
    if (state.kind === 'all' || state.kind === 'ship') {
      const shipTypes = [...new Map(visibleItems
        .filter((item) => item.kind === 'ship')
        .map((item) => [`ship:${item.typeSlug}`, item])).values()]
        .sort((a, b) => {
          const ai = SHIP_TYPE_ORDER.indexOf(a.typeSlug);
          const bi = SHIP_TYPE_ORDER.indexOf(b.typeSlug);
          return (ai < 0 ? 99 : ai) - (bi < 0 ? 99 : bi);
        });
      if (shipTypes.length) {
        typeOptions.push({
          label: '舰船类型',
          options: shipTypes.map((item) => ({ value: `ship:${item.typeSlug}`, label: item.typeZh || item.type })),
        });
      }
    }
    if (state.kind === 'all' || state.kind === 'weapon') {
      const weaponTypes = [...new Map(visibleItems
        .filter((item) => item.kind === 'weapon')
        .map((item) => [`weapon:${item.typeSlug}`, item])).values()]
        .sort((a, b) => WEAPON_TYPE_ORDER.indexOf(a.typeSlug) - WEAPON_TYPE_ORDER.indexOf(b.typeSlug));
      if (weaponTypes.length) {
        typeOptions.push({
          label: '武器类型',
          options: weaponTypes.map((item) => ({
            value: `weapon:${item.typeSlug}`,
            label: WEAPON_TYPE_LABEL[item.typeSlug] || item.typeZh,
          })),
        });
      }
    }
    if (state.kind === 'all' || state.kind === 'aircraft') {
      const aircraftTypes = [...new Map(visibleItems
        .filter((item) => item.kind === 'aircraft')
        .map((item) => [`aircraft:${item.typeSlug}`, item])).values()]
        .sort((a, b) => AIRCRAFT_TYPE_ORDER.indexOf(a.typeSlug) - AIRCRAFT_TYPE_ORDER.indexOf(b.typeSlug));
      if (aircraftTypes.length) {
        typeOptions.push({
          label: '飞行器类型',
          options: aircraftTypes.map((item) => ({
            value: `aircraft:${item.typeSlug}`,
            label: AIRCRAFT_TYPE_LABEL[item.typeSlug] || item.typeZh,
          })),
        });
      }
    }

    const typeSelect = els.typeFilter;
    typeSelect.innerHTML = '<option value="">全部类型</option>';
    for (const group of typeOptions) {
      const optgroup = document.createElement('optgroup');
      optgroup.label = group.label;
      for (const option of group.options) {
        const opt = document.createElement('option');
        opt.value = option.value;
        opt.textContent = option.label;
        optgroup.appendChild(opt);
      }
      typeSelect.appendChild(optgroup);
    }
    const validTypes = typeOptions.flatMap((group) => group.options.map((option) => option.value));
    if (state.type && !validTypes.includes(state.type)) state.type = '';
    typeSelect.value = state.type;

    // Countries
    const countries = new Map();
    for (const item of visibleItems) {
      if (!item.country) continue;
      const current = countries.get(item.country) || { count: 0, item };
      current.count += 1;
      countries.set(item.country, current);
    }
    const sortedCountries = [...countries.entries()].sort((a, b) => b[1].count - a[1].count || a[0].localeCompare(b[0]));
    const countrySelect = els.countryFilter;
    countrySelect.innerHTML = '<option value="">全部国家</option>';
    for (const [country, data] of sortedCountries) {
      const opt = document.createElement('option');
      opt.value = country;
      opt.textContent = `${countryCode(country)} · ${data.item.countryZh || country} (${data.count})`;
      countrySelect.appendChild(opt);
    }
    if (state.country && !countries.has(state.country)) state.country = '';
    countrySelect.value = state.country;

    // Acquisition source
    const obtains = new Map();
    for (const item of visibleItems) {
      for (const value of item.obtain || []) {
        obtains.set(value, (obtains.get(value) || 0) + 1);
      }
    }
    const obtainSelect = els.obtainFilter;
    obtainSelect.innerHTML = '<option value="">全部来源</option>';
    [...obtains.entries()]
      .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
      .forEach(([value, count]) => {
        const opt = document.createElement('option');
        opt.value = value;
        opt.textContent = `${OBTAIN_LABEL[value] || value} (${count})`;
        obtainSelect.appendChild(opt);
      });
    obtainSelect.disabled = obtains.size === 0;
    if (state.obtain && !obtains.has(state.obtain)) state.obtain = '';
    obtainSelect.value = state.obtain;

    // Weapon-specific facets
    const weaponItems = visibleItems.filter((item) => item.kind === 'weapon');
    const makeFacet = (select, allLabel, key) => {
      const values = new Map();
      for (const item of weaponItems) {
        const value = item[key];
        if (!value) continue;
        values.set(value, (values.get(value) || 0) + 1);
      }
      select.innerHTML = `<option value="">${allLabel}</option>`;
      [...values.entries()]
        .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0], 'zh-CN'))
        .forEach(([value, count]) => {
          const opt = document.createElement('option');
          opt.value = value;
          opt.textContent = `${value} (${count})`;
          select.appendChild(opt);
        });
      select.disabled = values.size === 0;
      if (state[key] && !values.has(state[key])) state[key] = '';
      select.value = state[key];
    };
    makeFacet(els.subcategoryFilter, '全部子类别', 'subcategory');
    makeFacet(els.targetFilter, '全部目标', 'target');
    makeFacet(els.controlFilter, '全部控制', 'control');
    if (!weaponItems.length) state.newOnly = state.newOnly && visibleItems.some((item) => item.isNew);
    els.newOnlyFilter.checked = state.newOnly;
  }

  function applyFilters({ scroll = false } = {}) {
    if (!state.catalog) return;
    state.limit = PAGE_SIZE;
    const query = state.q.trim();

    let items = state.items;
    if (state.kind !== 'all') items = items.filter((item) => item.kind === state.kind);
    if (state.type) {
      const [kind, typeSlug] = state.type.split(':');
      items = items.filter((item) => item.kind === kind && item.typeSlug === typeSlug);
    }
    if (state.tier) items = items.filter((item) => item.tier === state.tier);
    if (state.rarity) items = items.filter((item) => item.rarity === state.rarity);
    if (state.country) items = items.filter((item) => item.country === state.country);
    if (state.obtain) items = items.filter((item) => (item.obtain || []).includes(state.obtain));
    if (state.subcategory) items = items.filter((item) => item.subcategory === state.subcategory);
    if (state.target) items = items.filter((item) => (item.target || '').includes(state.target));
    if (state.control) items = items.filter((item) => item.controlType === state.control);
    if (state.newOnly) items = items.filter((item) => item.isNew);
    if (state.favOnly) items = items.filter((item) => state.favorites.has(item.key));

    if (query) {
      const result = searchCatalog(items, query);
      items = result.items;
      state.searchLevel = result.level;
    } else {
      state.searchLevel = '';
    }

    if (state.sort === 'name') {
      items = [...items].sort((a, b) => displayName(a).localeCompare(displayName(b), 'zh-CN'));
    } else if (state.sort === 'rarity') {
      items = [...items].sort((a, b) => (b.rarityOrder || 0) - (a.rarityOrder || 0) || displayName(a).localeCompare(displayName(b), 'zh-CN'));
    } else if (state.sort === 'tier') {
      const tierOrder = { III: 3, II: 2, I: 1 };
      items = [...items].sort((a, b) => (tierOrder[b.tier] || 0) - (tierOrder[a.tier] || 0) || displayName(a).localeCompare(displayName(b), 'zh-CN'));
    }

    state.filtered = items;
    renderResults();
    renderChips();
    updateCounts();

    if (scroll) {
      document.getElementById('explorer').scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }

  function updateCounts() {
    const total = state.filtered.length;
    const ships = state.filtered.filter((item) => item.kind === 'ship').length;
    const weapons = state.filtered.filter((item) => item.kind === 'weapon').length;
    const aircraft = state.filtered.filter((item) => item.kind === 'aircraft').length;
    const maps = state.filtered.filter((item) => item.kind === 'map').length;
    const queryLabel = state.q.trim()
      ? `“${escapeHtml(state.q.trim())}”${state.searchLevel ? ` · ${SEARCH_LEVEL_LABEL[state.searchLevel]}` : ''} · `
      : '';
    els.resultCount.innerHTML = `${queryLabel}<strong>${total}</strong> 条结果 <span class="count-sep">/</span> 舰船 ${ships} · 武器 ${weapons} · 飞行器 ${aircraft} · 地图 ${maps}`;
    els.favHint.hidden = !state.favOnly;
    if (state.favOnly) {
      els.favHint.innerHTML = `<svg><use href="#i-star"></use></svg> 仅显示收藏（${state.favorites.size}）`;
    }
  }

  function renderChips() {
    const chips = [];
    if (state.kind !== 'all') chips.push({ key: 'kind', label: KIND_LABEL[state.kind] || state.kind });
    if (state.type) {
      const [kind, slug] = state.type.split(':');
      const found = state.items.find((item) => item.kind === kind && item.typeSlug === slug);
      const label = found
        ? (found.typeZh || found.type)
        : (kind === 'aircraft' ? (AIRCRAFT_TYPE_LABEL[slug] || slug) : (kind === 'ship' ? slug : (WEAPON_TYPE_LABEL[slug] || slug)));
      chips.push({ key: 'type', label });
    }
    if (state.tier) chips.push({ key: 'tier', label: `${state.tier} 级` });
    if (state.rarity) chips.push({ key: 'rarity', label: RARITY_ZH[state.rarity] || state.rarity });
    if (state.country) {
      const item = state.items.find((entry) => entry.country === state.country);
      chips.push({ key: 'country', label: item ? `${countryCode(state.country)} · ${item.countryZh}` : state.country });
    }
    if (state.obtain) chips.push({ key: 'obtain', label: OBTAIN_LABEL[state.obtain] || state.obtain });
    if (state.subcategory) chips.push({ key: 'subcategory', label: state.subcategory });
    if (state.target) chips.push({ key: 'target', label: state.target });
    if (state.control) chips.push({ key: 'control', label: state.control });
    if (state.newOnly) chips.push({ key: 'newOnly', label: '只看新品' });
    if (state.favOnly) chips.push({ key: 'fav', label: '只看收藏' });

    els.resultChips.innerHTML = chips.map((chip) => `
      <span class="result-chip">${escapeHtml(chip.label)}
        <button type="button" data-clear-chip="${chip.key}" aria-label="移除筛选：${escapeHtml(chip.label)}">
          <svg><use href="#i-close"></use></svg>
        </button>
      </span>
    `).join('');
  }

  /* ------------------------------------------------------------------------
     Card rendering
     ------------------------------------------------------------------------ */

  function cardMiniStats(item) {
    if (item.kind === 'ship') {
      return [
        ['耐久', statValue(item.stats.health)],
        ['航速', statValue(item.stats.speed)],
        ['总DPM', statValue(item.stats.totalDpm)],
        ['视野', statValue(item.stats.viewRange)],
      ];
    }
    if (item.kind === 'aircraft') {
      return [
        ['耐久', statValue(item.stats.health)],
        ['最大速度', statValue(item.stats.speedMax)],
        ['总DPM', statValue(item.stats.totalDpm)],
        ['冷却', statValue(item.stats.cooldown)],
      ];
    }
    if (item.kind === 'map') {
      return [
        ['版本', item.mapVersion || '常驻'],
        ['常规点', '有'],
        ['航母点', '有'],
        ['序号', '#' + (item.mapIndex || '—')],
      ];
    }
    return [
      ['射程', statValue(item.stats.weaponFireRange)],
      ['单发', statValue(item.stats.projectileDamage)],
      ['最大DPM', statValue(item.stats.dpm)],
      ['装填', statValue(item.stats.weaponReload)],
    ];
  }

  function cardHtml(item, index) {
    const image = item.image || item.imageRemote || '';
    const code = countryCode(item.country);
    const fav = state.favorites.has(item.key);
    const title = displayName(item);
    const english = englishName(item);
    const showEnglish = normalize(english) !== normalize(title);
    const typeLabel = item.typeZh || (item.kind === 'weapon' ? WEAPON_TYPE_LABEL[item.typeSlug] : '') || item.type;
    const kindLabel = KIND_LABEL[item.kind] || item.kind;
    const kindClass = item.kind === 'weapon' ? ' is-weapon' : item.kind === 'aircraft' ? ' is-aircraft' : item.kind === 'map' ? ' is-map' : '';
    const placeholder = item.kind === 'ship' ? '舰' : item.kind === 'aircraft' ? '机' : item.kind === 'map' ? '图' : '武';
    const rarity = item.rarity
      ? `<span class="rarity-badge">${escapeHtml(item.rarityZh || RARITY_ZH[item.rarity] || item.rarity)}</span>`
      : '';
    const tier = item.tier ? `<span class="tier-badge">${escapeHtml(item.tier)} 级</span>` : '';
    const country = item.country
      ? `<span class="country"><b class="country-code">${escapeHtml(code)}</b>${escapeHtml(item.countryZh || item.country)}</span>`
      : '';
    const mini = cardMiniStats(item).map(([label, value]) => `
      <div class="mini-stat"><span>${escapeHtml(label)}</span><b>${escapeHtml(value || '—')}</b></div>
    `).join('');
    return `
      <article class="card card--${item.kind} ${rarityClass(item.rarity)}" data-key="${escapeHtml(item.key)}" tabindex="0" style="--i:${index % 12}" aria-label="${escapeHtml(title)}，${escapeHtml(typeLabel)}">
        <div class="card-media">
          <div class="card-media-placeholder" aria-hidden="true">${placeholder}</div>
          ${image ? `<img class="card-image" src="${escapeHtml(image)}" alt="${escapeHtml(title)}" loading="${index < 6 ? 'eager' : 'lazy'}" decoding="async">` : ''}
          <div class="card-top">
            ${rarity}
            ${item.isNew ? '<span class="new-badge">新</span>' : ''}
            ${tier}
            <button class="fav-button${fav ? ' is-fav' : ''}" type="button" data-fav="${escapeHtml(item.key)}" aria-label="${fav ? '取消收藏' : '收藏'} ${escapeHtml(title)}" aria-pressed="${fav}">
              <svg><use href="#i-star"></use></svg>
            </button>
          </div>
        </div>
        <div class="card-body">
          <div class="card-meta">
            <span class="kind-chip${kindClass}">${kindLabel}</span>
            <span>${escapeHtml(typeLabel)}</span>
            ${country}
          </div>
          <h3 class="card-title">${highlight(title, state.q)}${showEnglish ? `<span class="card-title-en">${escapeHtml(english)}</span>` : ''}</h3>
          <p class="card-desc">${escapeHtml(itemDescription(item) || '暂无档案描述。')}</p>
          <div class="mini-stats">${mini}</div>
        </div>
        <div class="card-footer">
          <span>MWSTATS // ${kindLabel}</span>
          <span class="card-footer-actions">
            ${['ship', 'weapon', 'aircraft'].includes(item.kind) ? `<button class="card-compare${state.compare.includes(item.key) ? ' is-selected' : ''}" type="button" data-compare="${escapeHtml(item.key)}" aria-pressed="${state.compare.includes(item.key)}"><svg><use href="#i-compare"></use></svg>${state.compare.includes(item.key) ? '已选' : '对比'}</button>` : ''}
            <span class="card-link">查看数据 <svg><use href="#i-arrow"></use></svg></span>
          </span>
        </div>
      </article>
    `;
  }

  function renderResults() {
    const visible = state.filtered.slice(0, state.limit);
    els.grid.innerHTML = visible.map((item, index) => cardHtml(item, index)).join('');
    els.loading.hidden = true;
    els.empty.hidden = state.filtered.length !== 0;

    if (!state.filtered.length) {
      let hint = '换一个名称，或者减少筛选条件再试一次。';
      if (state.favOnly) hint = '收藏夹还是空的。点击卡片右上角的星标，就能把常用条目收进来。';
      else if (state.q.trim()) hint = `没有匹配“${state.q.trim()}”的条目。试试英文名、 hull number，或清除筛选。`;
      els.emptyHint.textContent = hint;
    }

    const remaining = state.filtered.length - visible.length;
    els.loadMore.hidden = remaining <= 0;
    els.remainingCount.textContent = remaining > 0 ? `+${remaining}` : '';
  }

  function renderGridOnly() {
    const visible = state.filtered.slice(0, state.limit);
    els.grid.innerHTML = visible.map((item, index) => cardHtml(item, index)).join('');
    const remaining = state.filtered.length - visible.length;
    els.loadMore.hidden = remaining <= 0;
    els.remainingCount.textContent = remaining > 0 ? `+${remaining}` : '';
  }

  /* ------------------------------------------------------------------------
     Detail panel
     ------------------------------------------------------------------------ */

  function quickFacts(item) {
    if (item.kind === 'ship') {
      return [
        ['耐久', statValue(item.stats.health)],
        ['最大航速', statValue(item.stats.speed)],
        ['总 DPM', statValue(item.stats.totalDpm)],
        ['视野', statValue(item.stats.viewRange)],
      ];
    }
    if (item.kind === 'aircraft') {
      return [
        ['耐久', statValue(item.stats.health)],
        ['最大速度', statValue(item.stats.speedMax)],
        ['总 DPM', statValue(item.stats.totalDpm)],
        ['冷却', statValue(item.stats.cooldown)],
      ];
    }
    if (item.kind === 'map') {
      const shots = [item.mapImages && item.mapImages.main, item.mapImages && item.mapImages.normal, item.mapImages && item.mapImages.cv].filter(Boolean).length;
      return [
        ['版本', item.mapVersion || '常驻'],
        ['常规重生点', '有'],
        ['航母重生点', '有'],
        ['布局图', shots + ' 张'],
      ];
    }
    return [
      ['最大 DPM', statValue(item.stats.dpm)],
      ['单发伤害', statValue(item.stats.projectileDamage)],
      ['最大射程', statValue(item.stats.weaponFireRange)],
      ['装填时间', statValue(item.stats.weaponReload)],
    ];
  }

  function metaRows(item) {
    const rows = [];
    rows.push(['类型', `${item.typeZh || item.type || '—'}${item.type && item.typeZh !== item.type ? ` / ${item.type}` : ''}`]);
    if (item.rarity) rows.push(['稀有度', `${item.rarityZh || RARITY_ZH[item.rarity] || item.rarity} / ${item.rarity}`]);
    if (item.tier) rows.push(['等级', `${item.tier} 级`]);
    if (item.country) rows.push(['国家 / 阵营', `${item.countryZh || item.country} / ${item.country}`]);

    if (item.kind === 'ship') {
      if (item.bonus) rows.push(['加成', item.bonus]);
      if (item.released) rows.push(['上线时间', item.released]);
      if (item.obtain && item.obtain.length) rows.push(['获取方式', obtainZh(item.obtain)]);
      const characteristicMap = {
        Year: '年份',
        Displacement: '排水量',
        Length: '长度',
        Width: '宽度',
      };
      const chars = item.characteristicsZh || item.characteristics || {};
      for (const [key, label] of Object.entries(characteristicMap)) {
        if (chars[key]) rows.push([label, chars[key]]);
      }
    } else if (item.kind === 'aircraft') {
      if (item.released) rows.push(['上线时间', item.released]);
      if (item.obtain && item.obtain.length) rows.push(['获取方式', obtainZh(item.obtain)]);
      if (item.stats && item.stats.aviationReserve) rows.push(['航空储备', statValue(item.stats.aviationReserve)]);
      if (item.stats && item.stats.squadronSize) rows.push(['编队规模', statValue(item.stats.squadronSize)]);
    } else if (item.kind === 'map') {
      rows.push(['地图版本', item.mapVersion || '常驻']);
      rows.push(['地图序号', '#' + (item.mapIndex || '—')]);
      rows.push(['常规重生点', item.mapImages && item.mapImages.normal ? '有' : '无']);
      rows.push(['航母重生点', item.mapImages && item.mapImages.cv ? '有' : '无']);
    } else {
      if (item.subcategory) rows.push(['子类别', item.subcategory]);
      if (item.controlType) rows.push(['控制方式', item.controlType]);
      if (item.target) rows.push(['目标类型', item.target]);
      const underwater = item.underwaterLaunch || (item.characteristicsZh && item.characteristicsZh['Underwater launch']) || (item.characteristics && item.characteristics['Underwater launch']);
      if (underwater) rows.push(['水下发射', underwater]);
      if (item.released) rows.push(['上线时间', item.released]);
      if (item.obtain && item.obtain.length) rows.push(['获取方式', obtainZh(item.obtain)]);
    }
    return rows;
  }

  function statTable(group, item) {
    const rows = [];
    for (const key of group.keys) {
      const stat = item.stats && item.stats[key];
      if (!stat) continue;
      const maxText = statValue(stat, 'maxText');
      const baseText = statValue(stat, 'baseText') || '—';
      if (!maxText) continue;
      if (key === 'hasAoeDamage' && maxText !== '是') continue;
      const labelMap = item.kind === 'ship' ? SHIP_STAT_LABELS : item.kind === 'aircraft' ? AIRCRAFT_STAT_LABELS : WEAPON_STAT_LABELS;
      const labels = labelMap[key] || [key, key.toUpperCase()];
      rows.push(`
        <div class="stat-row">
          <div class="stat-name">${escapeHtml(labels[0])}<small>${escapeHtml(labels[1])}</small></div>
          <div class="stat-base">${escapeHtml(baseText)}</div>
          <div class="stat-max">${escapeHtml(maxText)}</div>
        </div>
      `);
    }
    if (!rows.length) return '';
    return `
      <div class="stat-group">
        <div class="stat-group-head">${escapeHtml(group.title)} <span>${escapeHtml(group.label)}</span></div>
        <div class="stat-table">
          <div class="stat-row">
            <div class="stat-head">参数</div>
            <div class="stat-head">基础</div>
            <div class="stat-head">满配</div>
          </div>
          ${rows.join('')}
        </div>
      </div>
    `;
  }

  function modulesSection(item) {
    if (!['ship', 'aircraft'].includes(item.kind)) return '';
    const source = Array.isArray(item.moduleSlots) && item.moduleSlots.length
      ? item.moduleSlots
      : (Array.isArray(item.modules) ? item.modules : []);
    if (!source.length) return '';
    const modules = [...source].sort((a, b) => {
      if (a.slot && b.slot) return a.slot - b.slot;
      const ai = WEAPON_TYPE_ORDER.indexOf(a.category);
      const bi = WEAPON_TYPE_ORDER.indexOf(b.category);
      return (ai < 0 ? 99 : ai) - (bi < 0 ? 99 : bi) || (a.nameZh || a.name).localeCompare(b.nameZh || b.name, 'zh-CN');
    });
    const cards = modules.map((module, index) => {
      const clickable = Boolean(module.key);
      const marker = module.slot ? String(module.slot).padStart(2, '0') : (module.typeShort || 'SYS');
      const inner = `
          <span class="module-marker">${escapeHtml(marker)}</span>
          <span class="module-card-text">
            <span class="module-card-name">${escapeHtml(module.nameZh || module.name)}</span>
            <span class="module-card-meta">
              <span>${escapeHtml(module.typeZh || '')}</span>
              <span>×${module.count || 1}</span>
              ${module.locked ? '<span class="module-lock"><svg><use href="#i-lock"></use></svg>锁定</span>' : ''}
              ${clickable ? '' : '<span>本站搜索</span>'}
            </span>
          </span>
      `;
      return clickable
        ? `<button type="button" class="module-card" data-module-key="${escapeHtml(module.key)}" title="${escapeHtml(module.nameZh || module.name)}">${inner}</button>`
        : `<a class="module-card module-card--search" href="index.html?q=${encodeURIComponent(module.nameZh || module.name)}" title="在本站搜索 ${escapeHtml(module.nameZh || module.name)}">${inner}</a>`;
    }).join('');
    return `
      <section class="detail-section">
        <div class="detail-section-head">
          <h3>可安装模块</h3>
          <span class="section-label">${modules.length} 个武器位 / 点击查看本站武器数据</span>
        </div>
        <div class="module-grid">${cards}</div>
      </section>
    `;
  }

  function equippedSection(item) {
    if (item.kind !== 'weapon') return '';
    const groups = [
      { label: '舰船', suffix: '艘', items: (item.equippedOn || []).filter((entry) => entry.locked) },
      { label: '飞行器', suffix: '架', items: (item.equippedOnAircraft || []).filter((entry) => entry.locked) },
    ].filter((group) => group.items.length);
    if (!groups.length) return '';
    return `
      <section class="detail-section">
        <div class="detail-section-head">
          <h3>锁定装配</h3>
          <span class="section-label">仅显示锁定槽位</span>
        </div>
        ${groups.map((group) => `
          <div class="equipped-group">
            <div class="equipped-group-head">${group.label}<span>${group.items.length} ${group.suffix}</span></div>
            <div class="equipped-grid">
              ${group.items.map((entry) => `
                <button type="button" class="equipped-card" data-equipped-key="${escapeHtml(entry.key)}">
                  <span class="equipped-card-name">${escapeHtml(entry.nameZh || entry.name)}</span>
                  <span class="equipped-card-meta">
                    <span>槽位 ${entry.slots.join(' / ')}</span>
                    <span>×${entry.count || 1}</span>
                    <span class="is-locked">锁定</span>
                  </span>
                </button>
              `).join('')}
            </div>
          </div>
        `).join('')}
      </section>
    `;
  }

  function prosConsSection(item) {
    const pros = itemPros(item);
    const cons = itemCons(item);
    if (!pros.length && !cons.length) return '';
    const column = (title, items, type) => {
      if (!items.length) return '';
      return `
        <div class="pc-column is-${type}">
          <h4>${title}</h4>
          <ul class="pc-list">${items.map((entry) => `<li>${escapeHtml(entry)}</li>`).join('')}</ul>
        </div>
      `;
    };
    return `
      <section class="detail-section">
        <div class="detail-section-head">
          <h3>优势与短板</h3>
          <span class="section-label">MW STATS 中文备注</span>
        </div>
        <div class="pros-cons">
          ${column('优势', pros, 'pro')}
          ${column('短板', cons, 'con')}
        </div>
      </section>
    `;
  }

  function historySection(item) {
    const history = itemHistory(item);
    if (!history || !history.text) return '';
    const label = history.label || '档案';
    const labelZh = HISTORY_ZH[label] || label;
    return `
      <section class="detail-section">
        <div class="detail-section-head">
          <h3>历史与设计背景</h3>
          <span class="section-label">${escapeHtml(labelZh)}${labelZh !== label ? ` / ${escapeHtml(label)}` : ''}</span>
        </div>
        <div class="history-box">
          <span class="history-label">${escapeHtml(labelZh)}${labelZh !== label ? ` · ${escapeHtml(label)}` : ''}</span>
          <p>${escapeHtml(history.text)}</p>
        </div>
      </section>
    `;
  }

  function mapGallerySection(item) {
    if (item.kind !== 'map') return '';
    const images = item.mapImages || {};
    const base = images.baseLocal || images.mainLocal || images.main;
    const normal = images.normalLocal || images.normal;
    const cv = images.cvLocal || images.cv;
    return `
      <section class="detail-section">
        <div class="detail-section-head">
          <h3>地图与出生点</h3>
          <span class="section-label">SPAWN OVERLAY / 点击图层开关</span>
        </div>
        <div class="map-stage">
          <img class="map-stage-base" src="${escapeHtml(base)}" alt="${escapeHtml(displayName(item))} 地图底图" loading="lazy" decoding="async">
          ${normal ? `<img class="map-stage-layer" data-map-layer-img="normal" src="${escapeHtml(normal)}" alt="常规重生点图层" loading="lazy" decoding="async">` : ''}
          ${cv ? `<img class="map-stage-layer" data-map-layer-img="cv" src="${escapeHtml(cv)}" alt="航母重生点图层" loading="lazy" decoding="async">` : ''}
        </div>
        <div class="map-layer-bar">
          <div class="map-layer-buttons">
            <button type="button" class="map-layer-toggle" data-map-layer="normal" aria-pressed="true">
              <i class="map-layer-dot map-layer-dot--normal"></i> 常规重生点
            </button>
            <button type="button" class="map-layer-toggle" data-map-layer="cv" aria-pressed="true">
              <i class="map-layer-dot map-layer-dot--cv"></i> 航母重生点
            </button>
          </div>
          <a class="map-open-link" href="${escapeHtml(base)}" target="_blank" rel="noreferrer">查看原图 <svg><use href="#i-external"></use></svg></a>
        </div>
        <p class="map-note">出生点图层已直接叠加在地图底图上，可分别开关常规 / 航母重生点。</p>
      </section>
    `;
  }

  function detailHtml(item) {
    const isShip = item.kind === 'ship';
    const isAircraft = item.kind === 'aircraft';
    const isMap = item.kind === 'map';
    const image = item.image || item.imageRemote || '';
    const title = displayName(item);
    const english = englishName(item);
    const showEnglish = normalize(english) !== normalize(title);
    const kicker = isShip ? '舰船档案 / SHIP' : isAircraft ? '飞行器档案 / AIRCRAFT' : isMap ? '地图档案 / MAP' : '武器档案 / WEAPON';
    const typeLabel = item.typeZh || (isShip ? item.type : isMap ? '地图' : isAircraft ? (AIRCRAFT_TYPE_LABEL[item.typeSlug] || item.type) : (WEAPON_TYPE_LABEL[item.typeSlug] || item.type));
    const facts = quickFacts(item).map(([label, value]) => `
      <div class="quick-fact">
        <dt>${escapeHtml(label)}</dt>
        <dd>${escapeHtml(value || '—')}</dd>
      </div>
    `).join('');
    const meta = metaRows(item).map(([key, value]) => `
      <div class="meta-item">
        <dt>${escapeHtml(key)}</dt>
        <dd>${key === '国家 / 阵营' ? `<b class="country-code">${escapeHtml(countryCode(item.country))}</b> ` : ''}${escapeHtml(value)}</dd>
      </div>
    `).join('');
    const groups = isShip ? SHIP_STAT_GROUPS : isAircraft ? AIRCRAFT_STAT_GROUPS : isMap ? [] : WEAPON_STAT_GROUPS;
    const statGroups = groups
      .map((group) => statTable(group, item))
      .filter(Boolean)
      .join('');
    const sourceUrl = localizedSourceUrl(safeSourceUrl(item.url));
    const back = state.detailStack.length
      ? `<button type="button" class="detail-back" data-detail-back><svg><use href="#i-arrow"></use></svg> 返回</button>`
      : '';

    return `
      <div class="detail-overlay" data-detail-overlay>
        <aside class="detail-panel" role="dialog" aria-modal="true" aria-labelledby="detailTitle">
          <div class="detail-topbar">
            <div class="detail-breadcrumb">MW // <b>${KIND_LABEL[item.kind] || '档案'}</b> / ${escapeHtml(typeLabel)}</div>
            ${back}
            <div class="detail-actions">
              ${['ship', 'weapon', 'aircraft'].includes(item.kind) ? `<button class="icon-button${state.compare.includes(item.key) ? ' is-fav' : ''}" type="button" data-compare-detail="${escapeHtml(item.key)}" aria-pressed="${state.compare.includes(item.key)}"><svg><use href="#i-compare"></use></svg><span class="icon-button-label">${state.compare.includes(item.key) ? '已选' : '对比'}</span></button>` : ''}
              <button class="icon-button" type="button" data-share="${escapeHtml(item.key)}" title="生成分享数据图">
                <svg><use href="#i-share"></use></svg><span class="icon-button-label">数据图</span>
              </button>
              <button class="icon-button${state.favorites.has(item.key) ? ' is-fav' : ''}" type="button" data-detail-fav="${escapeHtml(item.key)}" aria-pressed="${state.favorites.has(item.key)}">
                <svg><use href="#i-star"></use></svg><span class="icon-button-label">${state.favorites.has(item.key) ? '已收藏' : '收藏'}</span>
              </button>
              <a class="icon-button detail-source-icon" href="${escapeHtml(sourceUrl)}" target="_blank" rel="noreferrer" title="在 MW Stats 查看原页">
                <svg><use href="#i-external"></use></svg>
              </a>
              <button class="detail-close" type="button" data-detail-close aria-label="关闭详情">
                <svg><use href="#i-close"></use></svg>
              </button>
            </div>
          </div>

          <div class="detail-hero${isMap ? ' detail-hero--map' : ''}">
            ${image ? `<img class="detail-hero-image" src="${escapeHtml(image)}" alt="${escapeHtml(title)}" decoding="async">` : ''}
            <div class="detail-heading">
              <div class="detail-badges ${rarityClass(item.rarity)}">
                ${item.rarity ? `<span class="rarity-badge">${escapeHtml(item.rarityZh || RARITY_ZH[item.rarity] || item.rarity)}</span>` : ''}
                ${item.isNew ? '<span class="new-badge">新</span>' : ''}
                ${item.tier ? `<span class="tier-badge">${escapeHtml(item.tier)} 级</span>` : ''}
                <span class="detail-kicker">${kicker}</span>
              </div>
              <h2 class="detail-title" id="detailTitle">${escapeHtml(title)}</h2>
              <p class="detail-subtitle">
                ${showEnglish ? `<span>${escapeHtml(english)}</span>` : ''}
                <span>${escapeHtml(typeLabel || '')}</span>
                ${item.country ? `<span>${escapeHtml(countryCode(item.country))} · ${escapeHtml(item.countryZh || item.country)}</span>` : ''}
                ${item.released ? `<span>${escapeHtml(item.released)}</span>` : ''}
              </p>
            </div>
          </div>

          <div class="detail-content">
            <dl class="quick-facts">${facts}</dl>

            <section class="detail-section" style="border-top:0;padding-top:4px">
              <div class="detail-section-head">
                <h3>档案描述</h3>
                <span class="section-label">MW STATS 中文译文</span>
              </div>
              <p class="detail-desc">${escapeHtml(itemDescription(item) || '暂无档案描述。')}</p>
            </section>

            <section class="detail-section">
              <div class="detail-section-head">
                <h3>识别参数</h3>
                <span class="section-label">IDENTIFICATION</span>
              </div>
              <dl class="meta-grid">${meta}</dl>
            </section>

            ${statGroups ? `
              <section class="detail-section">
                <div class="detail-section-head">
                  <h3>战斗数据</h3>
                  <span class="section-label">基础 / 满配 · 源自 MW Stats</span>
                </div>
                <div class="stat-groups">${statGroups}</div>
              </section>
            ` : ''}

            ${modulesSection(item)}
            ${equippedSection(item)}
            ${mapGallerySection(item)}
            ${prosConsSection(item)}
            ${historySection(item)}

            <a class="source-link" href="${escapeHtml(sourceUrl)}" target="_blank" rel="noreferrer">
              <span>在 MW Stats 查看原始页面（中文版）<br><small>${escapeHtml(sourceUrl.replace('https://mwstats.info', ''))}</small></span>
              <svg><use href="#i-external"></use></svg>
            </a>
          </div>
        </aside>
      </div>
    `;
  }

  /* ------------------------------------------------------------------------
     Share card (canvas -> PNG)
     ------------------------------------------------------------------------ */

  const SHARE_W = 1200;
  const SHARE_H = 1600;
  const SHARE_BG = '#071018';
  const SHARE_PANEL = '#0b1720';
  const SHARE_LINE = 'rgba(133, 196, 201, 0.18)';
  const SHARE_TEXT = '#e7f0f0';
  const SHARE_MUTED = '#8ba3a7';
  const SHARE_FAINT = '#587077';
  const SHARE_ACCENT = '#67e8e2';
  const SHARE_GOLD = '#e9b45d';
  const SHARE_FONT = '"Microsoft YaHei", "PingFang SC", "Segoe UI", sans-serif';
  const SHARE_MONO = '"Cascadia Mono", Consolas, monospace';

  function roundRectPath(ctx, x, y, w, h, r) {
    const radius = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + radius, y);
    ctx.arcTo(x + w, y, x + w, y + h, radius);
    ctx.arcTo(x + w, y + h, x, y + h, radius);
    ctx.arcTo(x, y + h, x, y, radius);
    ctx.arcTo(x, y, x + w, y, radius);
    ctx.closePath();
  }

  function loadCanvasImage(src) {
    return new Promise((resolve) => {
      if (!src) return resolve(null);
      const image = new Image();
      image.decoding = 'async';
      image.onload = () => resolve(image);
      image.onerror = () => resolve(null);
      image.src = src;
    });
  }

  function drawCover(ctx, image, x, y, w, h) {
    const scale = Math.max(w / image.width, h / image.height);
    const dw = image.width * scale;
    const dh = image.height * scale;
    ctx.drawImage(image, x + (w - dw) / 2, y + (h - dh) / 2, dw, dh);
  }

  function drawContain(ctx, image, x, y, w, h, background = '#061018') {
    ctx.fillStyle = background;
    ctx.fillRect(x, y, w, h);
    const scale = Math.min(w / image.width, h / image.height);
    const dw = image.width * scale;
    const dh = image.height * scale;
    ctx.drawImage(image, x + (w - dw) / 2, y + (h - dh) / 2, dw, dh);
  }

  function fitFont(ctx, text, maxWidth, startSize, minSize, weight = '700') {
    let size = startSize;
    while (size > minSize) {
      ctx.font = `${weight} ${size}px ${SHARE_FONT}`;
      if (ctx.measureText(text).width <= maxWidth) break;
      size -= 2;
    }
    return size;
  }

  function drawWrappedText(ctx, text, x, y, maxWidth, lineHeight, maxLines, color) {
    const chars = Array.from(String(text || ''));
    const lines = [];
    let line = '';
    for (const char of chars) {
      const next = line + char;
      if (ctx.measureText(next).width > maxWidth && line) {
        lines.push(line);
        line = char;
        if (lines.length >= maxLines) break;
      } else {
        line = next;
      }
    }
    if (line && lines.length < maxLines) lines.push(line);
    if (lines.length === maxLines && chars.length > lines.join('').length) {
      let last = lines[lines.length - 1];
      while (last.length > 1 && ctx.measureText(`${last}…`).width > maxWidth) last = last.slice(0, -1);
      lines[lines.length - 1] = `${last}…`;
    }
    ctx.fillStyle = color;
    lines.forEach((entry, index) => ctx.fillText(entry, x, y + index * lineHeight));
    return lines.length;
  }

  function wrapAllText(ctx, text, maxWidth) {
    const chars = Array.from(String(text || '').replace(/\s+/g, ' ').trim());
    const lines = [];
    let line = '';
    for (const char of chars) {
      const next = line + char;
      if (ctx.measureText(next).width > maxWidth && line) {
        lines.push(line);
        line = char;
      } else {
        line = next;
      }
    }
    if (line) lines.push(line);
    return lines;
  }

  function drawFittedDescription(ctx, text, x, y, maxWidth, maxHeight, color) {
    let chosenSize = 8;
    let chosenLines = [];
    let chosenLineHeight = 13;
    for (let size = 17; size >= 8; size -= 1) {
      const lineHeight = Math.max(12, Math.round(size * 1.55));
      ctx.font = `${size}px ${SHARE_FONT}`;
      const lines = wrapAllText(ctx, text, maxWidth);
      if (lines.length * lineHeight <= maxHeight || size === 8) {
        chosenSize = size;
        chosenLines = lines;
        chosenLineHeight = lineHeight;
        break;
      }
    }
    ctx.fillStyle = color;
    ctx.font = `${chosenSize}px ${SHARE_FONT}`;
    chosenLines.forEach((line, index) => ctx.fillText(line, x, y + index * chosenLineHeight));
    return chosenLines.length;
  }

  function sharePalette(item) {
    return RARITY_COLOR[item.rarity] || SHARE_ACCENT;
  }

  function shareStats(item) {
    const s = item.stats || {};
    if (item.kind === 'ship') {
      return [
        ['耐久', statValue(s.health)],
        ['最大航速', statValue(s.speed)],
        ['总 DPM', statValue(s.totalDpm)],
        ['视野', statValue(s.viewRange)],
        ['隐身值', statValue(s.stealth)],
        ['机动性', statValue(s.maneuveringAbility)],
      ];
    }
    if (item.kind === 'aircraft') {
      return [
        ['耐久', statValue(s.health)],
        ['最大速度', statValue(s.speedMax)],
        ['总 DPM', statValue(s.totalDpm)],
        ['冷却', statValue(s.cooldown)],
        ['视野', statValue(s.viewRange)],
        ['隐身值', statValue(s.stealth)],
      ];
    }
    if (item.kind === 'map') {
      const shots = [item.mapImages && item.mapImages.main, item.mapImages && item.mapImages.normal, item.mapImages && item.mapImages.cv].filter(Boolean).length;
      return [
        ['地图版本', item.mapVersion || '常驻'],
        ['地图序号', '#' + (item.mapIndex || '—')],
        ['常规重生点', item.mapImages && item.mapImages.normal ? '有' : '无'],
        ['航母重生点', item.mapImages && item.mapImages.cv ? '有' : '无'],
        ['布局图', shots + ' 张'],
        ['类型', '对战地图'],
      ];
    }
    return [
      ['最大 DPM', statValue(s.dpm)],
      ['单发伤害', statValue(s.projectileDamage)],
      ['最大射程', statValue(s.weaponFireRange)],
      ['装填时间', statValue(s.weaponReload)],
      ['备弹量', statValue(s.ammoCount)],
      ['弹速', statValue(s.projectileSpeed)],
    ];
  }

  function shareLoadout(item) {
    if (!['ship', 'aircraft'].includes(item.kind)) return null;
    const modules = Array.isArray(item.modules) ? item.modules : [];
    return {
      title: '武器配置 / LOADOUT',
      items: modules.slice(0, 6).map((module) => ({
        name: module.nameZh || module.name,
        type: module.typeZh || '',
        count: module.count || 1,
        locked: Boolean(module.locked),
      })),
      extra: Math.max(0, modules.length - 6),
    };
  }

  function truncateCanvasText(ctx, text, maxWidth) {
    let value = String(text || '');
    if (ctx.measureText(value).width <= maxWidth) return value;
    while (value.length > 1 && ctx.measureText(`${value}…`).width > maxWidth) value = value.slice(0, -1);
    return `${value}…`;
  }

  function shareInfoRows(item) {
    if (item.kind === 'weapon') {
      return [
        ['武器类型', item.typeZh || item.type],
        ['控制方式', item.controlType || '—'],
        ['目标类型', item.target || '—'],
        ['获取方式', obtainZh(item.obtain) || '—'],
      ];
    }
    if (item.kind === 'map') {
      return [
        ['地图版本', item.mapVersion || '常驻'],
        ['常规重生点', item.mapImages && item.mapImages.normal ? '有' : '无'],
        ['航母重生点', item.mapImages && item.mapImages.cv ? '有' : '无'],
        ['地图序号', '#' + (item.mapIndex || '—')],
      ];
    }
    return [];
  }

  const SUB_TYPE_ZH = {
    cannon: '机炮',
    autocannon: '机炮',
    'missile-battery': '导弹',
    'grenade-launcher': '火箭弹',
    torpedo: '鱼雷',
    'air-defence': '防空',
  };

  const SLOT_TYPE_ZH = {
    'missile-battery': '导弹',
    cannon: '主炮',
    autocannon: '自卫炮',
    'grenade-launcher': '火箭炮',
    torpedo: '鱼雷',
    'air-defence': '防空设备',
    helicopter: '直升机',
    aircraft: '飞行器',
  };

  function statRange(stat) {
    if (!stat) return { base: '', max: '', unit: '' };
    const base = statValue(stat, 'baseText').replace(/\s*[^\d.%–\-]+$/g, '').trim();
    const max = statValue(stat, 'maxText').replace(/\s*[^\d.%–\-]+$/g, '').trim();
    const unit = stat.unit ? (UNIT_ZH[stat.unit] || stat.unit) : '';
    return { base, max, unit };
  }

  function statInline(stat) {
    if (!stat) return '—';
    const { base, max, unit } = statRange(stat);
    if (!max) return '—';
    const value = base && base !== max ? `${base} → ${max}` : max;
    const suffix = unit === '%'
      ? (value.endsWith('%') ? '' : '%')
      : (unit ? ` ${unit}` : '');
    return `${value}${suffix}`;
  }

  function shareCore(item) {
    const s = item.stats || {};
    if (item.kind === 'ship') {
      return [
        { label: '耐久', stat: s.health },
        { label: '速度', stat: s.speed },
        { label: '机动性', stat: s.maneuveringAbility },
        { label: '视野', stat: s.viewRange },
      ];
    }
    if (item.kind === 'aircraft') {
      return [
        { label: '耐久', stat: s.health },
        { label: '最大速度', stat: s.speedMax },
        { label: '总 DPM', stat: s.totalDpm },
        { label: '冷却', stat: s.cooldown },
      ];
    }
    if (item.kind === 'map') {
      const shots = [item.mapImages && item.mapImages.main, item.mapImages && item.mapImages.normal, item.mapImages && item.mapImages.cv].filter(Boolean).length;
      return [
        { label: '地图版本', text: item.mapVersion || '常驻' },
        { label: '地图序号', text: '#' + (item.mapIndex || '—') },
        { label: '重生点图层', text: (item.mapImages && item.mapImages.normal ? 1 : 0) + (item.mapImages && item.mapImages.cv ? 1 : 0) + ' 层' },
        { label: '布局图', text: shots + ' 张' },
      ];
    }
    return [
      { label: '最大 DPM', stat: s.dpm },
      { label: '单发伤害', stat: s.projectileDamage },
      { label: '最大射程', stat: s.weaponFireRange },
      { label: '装填时间', stat: s.weaponReload },
    ];
  }

  function shareSecondary(item) {
    const s = item.stats || {};
    const chars = item.characteristicsZh || item.characteristics || {};
    if (item.kind === 'ship') {
      return [
        ['总 DPM', statInline(s.totalDpm)],
        ['对舰 DPM', statInline(s.totalDpmSurface)],
        ['对空 DPM', statInline(s.totalDpmAir)],
        ['反潜 DPM', statInline(s.totalDpmUnderwater)],
        ['隐身', statInline(s.stealth)],
        ['水面可见', statInline(s.surfaceVisibility)],
        ['空中可见', statInline(s.aerialVisibility)],
        ['水下可见', statInline(s.underwaterVisibility)],
        ['移动惩罚', statInline(s.movementPenalty)],
        ['质量', chars.Displacement || '—'],
        ['长度', chars.Length || '—'],
        ['宽度', chars.Width || '—'],
      ];
    }
    if (item.kind === 'aircraft') {
      return [
        ['总伤害', statInline(s.totalDamage)],
        ['对空伤害', statInline(s.totalDamageAir)],
        ['对舰伤害', statInline(s.totalDamageSurface)],
        ['反潜伤害', statInline(s.totalDamageUnderwater)],
        ['隐身', statInline(s.stealth)],
        ['隐身率', statInline(s.stealthRate)],
        ['水面可见', statInline(s.surfaceVisibility)],
        ['空中可见', statInline(s.aerialVisibility)],
        ['水下可见', statInline(s.underwaterVisibility)],
        ['编队规模', statInline(s.squadronSize)],
        ['航空储备', statInline(s.aviationReserve)],
        ['机动性', statInline(s.maneuveringAbility)],
      ];
    }
    if (item.kind === 'map') {
      return [
        ['地图类型', '对战地图'],
        ['常规重生点', item.mapImages && item.mapImages.normal ? '有' : '无'],
        ['航母重生点', item.mapImages && item.mapImages.cv ? '有' : '无'],
        ['地图版本', item.mapVersion || '常驻'],
      ];
    }
    return [
      ['爆发伤害', statInline(s.burstDamage)],
      ['总伤害', statInline(s.totalDamage)],
      ['备弹量', statInline(s.ammoCount)],
      ['弹匣容量', statInline(s.weaponClipSize)],
      ['弹速', statInline(s.projectileSpeed)],
      ['弹丸散布', statInline(s.projectileSpread)],
      ['锁定时间', statInline(s.lockTimeMax)],
      ['弹丸生命', statInline(s.projectileHealth)],
      ['暴击概率', statInline(s.criticalDamageChance)],
      ['范围伤害', statInline(s.aoeDamage)],
      ['攻击节拍', statInline(s.attackLength)],
      ['射击模式', s.firingType ? statValue(s.firingType) : '—'],
    ];
  }

  function shareSlotList(item) {
    if (!['ship', 'aircraft'].includes(item.kind)) return [];
    const slots = Array.isArray(item.moduleSlots) && item.moduleSlots.length
      ? item.moduleSlots
      : (item.modules || []);
    return slots.map((slot, index) => ({
      ...slot,
      slot: slot.slot || index + 1,
      typeZh: slot.typeZh || SLOT_TYPE_ZH[slot.category] || '模块',
    }));
  }

  function shareDescription(item) {
    const text = itemDescription(item) || '暂无档案描述。';
    return text.replace(/\s+/g, ' ').trim();
  }

  const SHARE_PALETTES = {
    Common: { paper: '#eceaed', card: '#fbfafc', accent: '#687274', deep: '#2d3335', muted: '#6d7072', faint: '#969a9c' },
    Enhanced: { paper: '#e7efe5', card: '#fafcf7', accent: '#3f805c', deep: '#1d3a2b', muted: '#5d7063', faint: '#8f9c92' },
    Rare: { paper: '#e3ecf6', card: '#f9fbff', accent: '#3f70a8', deep: '#1c3552', muted: '#5f6f82', faint: '#93a3b5' },
    Epic: { paper: '#f2e7d1', card: '#fcf8ef', accent: '#a56b19', deep: '#4b2f0d', muted: '#75634a', faint: '#a39478' },
    Legendary: { paper: '#e9e3f2', card: '#faf8fd', accent: '#7752a6', deep: '#2b1d3d', muted: '#6e6578', faint: '#988da6' },
    Map: { paper: '#e6eef0', card: '#f8fbfc', accent: '#3d7075', deep: '#1b3437', muted: '#5f7072', faint: '#8fa1a3' },
  };

  function hexToRgba(hex, alpha) {
    const value = hex.replace('#', '');
    const r = parseInt(value.slice(0, 2), 16);
    const g = parseInt(value.slice(2, 4), 16);
    const b = parseInt(value.slice(4, 6), 16);
    return `rgba(${r}, ${g}, ${b}, ${alpha})`;
  }

  function readableOn(hex) {
    const value = hex.replace('#', '');
    const r = parseInt(value.slice(0, 2), 16);
    const g = parseInt(value.slice(2, 4), 16);
    const b = parseInt(value.slice(4, 6), 16);
    return (r * 299 + g * 587 + b * 114) / 1000 > 150 ? '#171321' : '#fff';
  }

  async function renderShareCard(item) {
    const W = SHARE_W;
    const slots = shareSlotList(item);
    const infoRows = shareInfoRows(item);
    const core = shareCore(item);
    const secondary = shareSecondary(item);
    const loadoutRows = [];
    for (let index = 0; index < slots.length; index += 2) {
      const pair = slots.slice(index, index + 2);
      const nested = Math.max(...pair.map((slot) => (slot.subModules ? slot.subModules.length : 0)));
      loadoutRows.push({ pair, height: 82 + nested * 23 });
    }
    const loadoutStart = 1320;
    const loadoutHeight = slots.length
      ? 60 + loadoutRows.reduce((sum, row) => sum + row.height, 0) + 16
      : (infoRows.length ? 186 : 120);
    const acquisitionStart = loadoutStart + loadoutHeight + 16;
    const equippedGroups = item.kind === 'weapon'
      ? [
          { label: '舰船', suffix: '艘', items: (item.equippedOn || []).filter((entry) => entry.locked) },
          { label: '飞行器', suffix: '架', items: (item.equippedOnAircraft || []).filter((entry) => entry.locked) },
        ].filter((group) => group.items.length)
      : [];
    const equippedRows = equippedGroups.reduce((sum, group) => sum + Math.ceil(group.items.length / 2), 0);
    const equippedHeight = equippedGroups.length ? 34 + equippedGroups.length * 20 + equippedRows * 24 + (equippedGroups.length - 1) * 8 : 0;
    const H = Math.max(1680, acquisitionStart + 220 + equippedHeight);

    const canvas = document.createElement('canvas');
    canvas.width = W;
    canvas.height = H;
    const ctx = canvas.getContext('2d');
    const image = await loadCanvasImage(item.image || item.imageRemote || '');
    const title = englishName(item);
    const chinese = item.nameZh || item.name;
    const palette = item.kind === 'map' ? SHARE_PALETTES.Map : (SHARE_PALETTES[item.rarity] || SHARE_PALETTES.Common);
    const rarityColor = palette.accent;
    const snapshot = formatDate(state.catalog && state.catalog.meta && state.catalog.meta.generatedAt);
    const tierWash = { I: 0.035, II: 0.065, III: 0.1 }[item.tier] || 0.045;

    const paper = palette.paper;
    const white = palette.card;
    const ink = '#1b1722';
    const muted = palette.muted;
    const faint = palette.faint;
    const purple = palette.accent;
    const deep = palette.deep;
    const line = hexToRgba(ink, 0.14);
    const grid = hexToRgba(palette.accent, 0.075);

    const paperGradient = ctx.createLinearGradient(0, 0, 0, H);
    paperGradient.addColorStop(0, paper);
    paperGradient.addColorStop(0.55, paper);
    paperGradient.addColorStop(1, white);
    ctx.fillStyle = paperGradient;
    ctx.fillRect(0, 0, W, H);
    const glow = ctx.createRadialGradient(W * 0.84, 80, 10, W * 0.84, 80, W * 0.7);
    glow.addColorStop(0, hexToRgba(palette.accent, tierWash));
    glow.addColorStop(1, hexToRgba(palette.accent, 0));
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = purple;
    ctx.fillRect(0, 0, W, 4);
    ctx.save();
    ctx.globalAlpha = 0.045;
    ctx.fillStyle = palette.accent;
    ctx.font = `700 300px ${SHARE_FONT}`;
    ctx.fillText(item.tier || '—', W - 330, 360);
    ctx.restore();
    ctx.strokeStyle = grid;
    ctx.lineWidth = 1;
    for (let x = 0; x <= W; x += 40) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, H);
      ctx.stroke();
    }
    for (let y = 0; y <= H; y += 40) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(W, y);
      ctx.stroke();
    }

    // Header
    ctx.fillStyle = purple;
    ctx.fillRect(64, 42, 30, 30);
    ctx.fillStyle = '#fff';
    ctx.font = `700 18px ${SHARE_FONT}`;
    ctx.fillText('M', 73, 64);
    ctx.fillStyle = ink;
    ctx.font = `700 20px ${SHARE_FONT}`;
    ctx.fillText('WARSHIP / ARMORY', 108, 64);
    ctx.fillStyle = muted;
    ctx.font = `10px ${SHARE_MONO}`;
    ctx.fillText('MODERN WARSHIPS / 现代战舰图鉴', 108, 80);
    ctx.textAlign = 'right';
    ctx.fillStyle = faint;
    ctx.fillText('ARCHIVE SYSTEM / LOCAL', W - 64, 52);
    ctx.fillStyle = purple;
    ctx.fillText('SHARE DOSSIER', W - 64, 68);
    ctx.textAlign = 'left';
    ctx.strokeStyle = line;
    ctx.beginPath();
    ctx.moveTo(64, 96);
    ctx.lineTo(W - 64, 96);
    ctx.stroke();

    // Dossier strip
    ctx.fillStyle = deep;
    ctx.fillRect(64, 112, W - 128, 34);
    ctx.fillStyle = '#fff';
    ctx.font = `600 11px ${SHARE_MONO}`;
    ctx.fillText(item.kind === 'ship' ? 'PLATFORM DOSSIER / 舰船档案' : item.kind === 'aircraft' ? 'AIRCRAFT DOSSIER / 飞行器档案' : item.kind === 'map' ? 'MAP DOSSIER / 地图档案' : 'WEAPON DOSSIER / 武器档案', 78, 134);
    ctx.fillStyle = rarityColor;
    ctx.fillRect(W - 64 - 210, 112, 120, 34);
    ctx.fillStyle = readableOn(rarityColor);
    ctx.textAlign = 'center';
    ctx.font = `700 12px ${SHARE_MONO}`;
    ctx.fillText(item.rarityZh || '档案', W - 64 - 150, 134);
    ctx.textAlign = 'left';
    ctx.fillStyle = 'rgba(255,255,255,.2)';
    for (let i = 0; i < 4; i += 1) {
      ctx.save();
      ctx.translate(W - 64 - 80 + i * 18, 129);
      ctx.rotate(-Math.PI / 4);
      ctx.fillRect(0, 0, 10, 10);
      ctx.restore();
    }

    // Title
    const titleY = 216;
    const titleSize = fitFont(ctx, title, W - 430, 64, 38, '700');
    ctx.fillStyle = ink;
    ctx.font = `700 ${titleSize}px ${SHARE_FONT}`;
    ctx.fillText(title, 64, titleY, W - 430);
    if (normalize(chinese) !== normalize(title)) {
      ctx.fillStyle = muted;
      ctx.font = `500 26px ${SHARE_FONT}`;
      ctx.fillText(chinese, 64, titleY + 40);
    }
    ctx.fillStyle = faint;
    ctx.font = `12px ${SHARE_MONO}`;
    ctx.fillText([item.typeZh || item.type, item.countryZh || item.country, item.released].filter(Boolean).join('  /  '), 64, titleY + 70);
    const slotStats = item.slotStats;
    if (slotStats) {
      ctx.fillStyle = muted;
      ctx.font = `12px ${SHARE_FONT}`;
      ctx.fillText(`锁定槽位 ${slotStats.locked}  /  可替换 ${slotStats.replaceable}  /  待核实 ${slotStats.pending}`, 64, titleY + 92);
    }

    // Country + quality at right
    const sideX = W - 300;
    ctx.strokeStyle = line;
    ctx.fillStyle = white;
    ctx.fillRect(sideX, 150, 236, 104);
    ctx.fillStyle = purple;
    ctx.fillRect(sideX, 150, 4, 104);
    ctx.fillStyle = ink;
    ctx.font = `700 16px ${SHARE_FONT}`;
    ctx.fillText(item.countryZh || item.country || '—', sideX + 22, 180);
    ctx.fillStyle = faint;
    ctx.font = `10px ${SHARE_MONO}`;
    ctx.fillText(countryCode(item.country) + ' / ' + (item.country || '—'), sideX + 22, 198);
    ctx.fillStyle = rarityColor;
    ctx.fillRect(sideX + 16, 212, 204, 28);
    ctx.fillStyle = readableOn(rarityColor);
    ctx.font = `700 13px ${SHARE_MONO}`;
    ctx.fillText(`${item.tier || '—'}   ${item.rarityZh || item.rarity || ''}`, sideX + 28, 231);

    // Overview image (smaller, top-left)
    const imgX = 64;
    const imgY = 330;
    const imgW = 620;
    const imgH = 430;
    ctx.fillStyle = white;
    ctx.fillRect(imgX, imgY, imgW, imgH);
    ctx.save();
    ctx.beginPath();
    ctx.rect(imgX, imgY, imgW, imgH);
    ctx.clip();
    if (image) drawCover(ctx, image, imgX, imgY, imgW, imgH);
    else {
      ctx.fillStyle = hexToRgba(palette.accent, 0.18);
      ctx.fillRect(imgX, imgY, imgW, imgH);
    }
    ctx.fillStyle = deep;
    ctx.fillRect(imgX, imgY + imgH - 28, 220, 28);
    ctx.fillStyle = '#fff';
    ctx.font = `600 9px ${SHARE_MONO}`;
    ctx.fillText('ASSET / VISUAL REFERENCE', imgX + 14, imgY + imgH - 10);
    ctx.restore();
    ctx.strokeStyle = hexToRgba(ink, 0.22);
    ctx.strokeRect(imgX, imgY, imgW, imgH);

    // Overview text
    const overX = 728;
    const overW = W - overX - 64;
    ctx.fillStyle = purple;
    ctx.font = `700 18px ${SHARE_FONT}`;
    ctx.fillText('01', overX, imgY + 8);
    ctx.fillStyle = ink;
    ctx.font = `600 18px ${SHARE_FONT}`;
    ctx.fillText('平台概要', overX + 34, imgY + 8);
    ctx.fillStyle = faint;
    ctx.font = `9px ${SHARE_MONO}`;
    ctx.fillText('PROFILE OVERVIEW', overX + 34, imgY + 23);

    ctx.fillStyle = muted;
    ctx.font = `17px ${SHARE_FONT}`;
    drawFittedDescription(ctx, shareDescription(item), overX, imgY + 60, overW, 188, muted);

    const specTop = imgY + 285;
    const specs = item.kind === 'weapon'
      ? [
          ['武器类型', item.typeZh || item.type || '—'],
          ['控制方式', item.controlType || '—'],
          ['目标类型', item.target || '—'],
        ]
      : item.kind === 'map'
        ? [
            ['地图版本', item.mapVersion || '常驻'],
            ['地图序号', '#' + (item.mapIndex || '—')],
            ['图层数量', (item.mapImages && item.mapImages.normal ? 1 : 0) + (item.mapImages && item.mapImages.cv ? 1 : 0) + ' 层'],
          ]
        : [
            ['质量', (item.characteristicsZh && item.characteristicsZh.Displacement) || '—'],
            ['长度', (item.characteristicsZh && item.characteristicsZh.Length) || '—'],
            ['宽度', (item.characteristicsZh && item.characteristicsZh.Width) || '—'],
          ];
    ctx.strokeStyle = line;
    ctx.beginPath();
    ctx.moveTo(overX, specTop - 30);
    ctx.lineTo(overX + overW, specTop - 30);
    ctx.stroke();
    specs.forEach(([label, value], index) => {
      const y = specTop + index * 44;
      ctx.fillStyle = faint;
      ctx.font = `11px ${SHARE_FONT}`;
      ctx.fillText(label, overX, y);
      ctx.fillStyle = ink;
      ctx.font = `600 19px ${SHARE_FONT}`;
      ctx.textAlign = 'right';
      ctx.fillText(value, overX + overW, y);
      ctx.textAlign = 'left';
    });

    // Core stats
    const coreY = 830;
    ctx.fillStyle = purple;
    ctx.font = `700 18px ${SHARE_FONT}`;
    ctx.fillText('02', 64, coreY);
    ctx.fillStyle = ink;
    ctx.fillText('核心性能', 98, coreY);
    ctx.fillStyle = faint;
    ctx.font = `9px ${SHARE_MONO}`;
    ctx.fillText('CORE PERFORMANCE / BASE → UPGRADED', 98, coreY + 15);

    const cardW = (W - 128 - 3 * 12) / 4;
    core.forEach((entry, index) => {
      const x = 64 + index * (cardW + 12);
      const y = coreY + 44;
      ctx.fillStyle = white;
      ctx.fillRect(x, y, cardW, 132);
      ctx.fillStyle = purple;
      ctx.fillRect(x, y, cardW, 3);
      ctx.fillStyle = faint;
      ctx.font = `600 11px ${SHARE_FONT}`;
      ctx.fillText(entry.label, x + 14, y + 25);
      if (entry.stat) {
        const range = statRange(entry.stat);
        const base = range.base;
        const max = range.max || '—';
        const value = base && base !== max ? `${base} → ${max}` : max;
        const size = fitFont(ctx, value, cardW - 28, 23, 13, '600');
        ctx.fillStyle = ink;
        ctx.font = `600 ${size}px ${SHARE_FONT}`;
        ctx.fillText(value, x + 14, y + 73, cardW - 28);
        ctx.fillStyle = faint;
        ctx.font = `10px ${SHARE_MONO}`;
        ctx.fillText(range.unit || '', x + 14, y + 92);
      } else {
        ctx.fillStyle = ink;
        ctx.font = `600 22px ${SHARE_FONT}`;
        ctx.fillText(entry.text || '—', x + 14, y + 80, cardW - 28);
      }
    });

    // Secondary stats
    const secondY = coreY + 206;
    const secW = (W - 128 - 3 * 14) / 4;
    secondary.forEach(([label, value], index) => {
      const col = index % 4;
      const row = Math.floor(index / 4);
      const x = 64 + col * (secW + 14);
      const y = secondY + row * 70;
      ctx.fillStyle = faint;
      ctx.font = `10px ${SHARE_FONT}`;
      ctx.fillText(label, x, y);
      const size = fitFont(ctx, value, secW - 4, 16, 10, '600');
      ctx.fillStyle = ink;
      ctx.font = `600 ${size}px ${SHARE_FONT}`;
      ctx.fillText(value, x, y + 22, secW - 4);
      ctx.strokeStyle = hexToRgba(ink, 0.08);
      ctx.beginPath();
      ctx.moveTo(x, y + 34);
      ctx.lineTo(x + secW - 14, y + 34);
      ctx.stroke();
    });

    // Loadout
    const loadoutY = loadoutStart;
    ctx.fillStyle = purple;
    ctx.font = `700 18px ${SHARE_FONT}`;
    ctx.fillText('03', 64, loadoutY);
    ctx.fillStyle = ink;
    ctx.fillText(slots.length ? '装备配置' : '档案参数', 98, loadoutY);
    ctx.fillStyle = faint;
    ctx.font = `9px ${SHARE_MONO}`;
    ctx.fillText(slots.length ? 'LOADOUT / EACH SLOT RETAINS ITS QUANTITY' : 'RECORD / SYSTEM INFORMATION', 98, loadoutY + 15);
    ctx.textAlign = 'right';
    ctx.fillStyle = purple;
    ctx.fillText('● 可替换', W - 150, loadoutY + 4);
    ctx.fillStyle = '#a56b19';
    ctx.fillText('● 锁定', W - 64, loadoutY + 4);
    ctx.textAlign = 'left';

    if (slots.length) {
      const colW = (W - 128 - 24) / 2;
      let y = loadoutY + 34;
      loadoutRows.forEach(({ pair, height }) => {
        pair.forEach((slot, col) => {
          const x = 64 + col * (colW + 24);
          ctx.fillStyle = white;
          ctx.strokeStyle = line;
          ctx.fillRect(x, y, colW, height - 10);
          ctx.strokeRect(x, y, colW, height - 10);
          ctx.fillStyle = purple;
          ctx.font = `700 16px ${SHARE_MONO}`;
          ctx.fillText(String(slot.slot).padStart(2, '0'), x + 12, y + 25);
          ctx.fillStyle = ink;
          ctx.font = `600 17px ${SHARE_FONT}`;
          ctx.fillText(truncateCanvasText(ctx, slot.name, colW - 110), x + 44, y + 25);
          ctx.textAlign = 'right';
          ctx.fillStyle = ink;
          ctx.font = `700 15px ${SHARE_MONO}`;
          ctx.fillText(`×${slot.count || 1}`, x + colW - 12, y + 25);
          ctx.textAlign = 'left';
          ctx.fillStyle = hexToRgba(palette.accent, 0.14);
          ctx.fillRect(x + 44, y + 34, 54, 17);
          ctx.fillStyle = deep;
          ctx.font = `600 9px ${SHARE_FONT}`;
          ctx.fillText(slot.typeZh || '模块', x + 50, y + 46);
          ctx.fillStyle = slot.locked ? '#a56b19' : '#2b6a67';
          ctx.font = `600 9px ${SHARE_FONT}`;
          ctx.fillText(slot.locked ? '锁定装备' : '可替换装备', x + 106, y + 46);
          if (slot.subModules && slot.subModules.length) {
            slot.subModules.forEach((sub, subIndex) => {
              const sy = y + 64 + subIndex * 23;
              ctx.fillStyle = muted;
              ctx.font = `11px ${SHARE_FONT}`;
              const type = sub.type || SUB_TYPE_ZH[sub.category] || '武器';
              ctx.fillText(`· ${type}  ${sub.name}  ×${sub.count || 1}`, x + 44, sy);
              ctx.fillStyle = sub.locked ? '#a56b19' : '#2b6a67';
              ctx.font = `9px ${SHARE_FONT}`;
              ctx.textAlign = 'right';
              ctx.fillText(sub.locked ? '锁定' : '可替换', x + colW - 12, sy);
              ctx.textAlign = 'left';
            });
          }
        });
        y += height;
      });
    } else if (infoRows.length) {
      const colW = (W - 128 - 24) / 2;
      infoRows.forEach(([label, value], index) => {
        const col = index % 2;
        const row = Math.floor(index / 2);
        const x = 64 + col * (colW + 24);
        const y = loadoutY + 38 + row * 58;
        ctx.fillStyle = faint;
        ctx.font = `10px ${SHARE_FONT}`;
        ctx.fillText(label, x, y);
        ctx.fillStyle = ink;
        ctx.font = `600 16px ${SHARE_FONT}`;
        ctx.fillText(value || '—', x, y + 23);
        ctx.strokeStyle = hexToRgba(ink, 0.1);
        ctx.beginPath();
        ctx.moveTo(x, y + 34);
        ctx.lineTo(x + colW, y + 34);
        ctx.stroke();
      });
    }

    // Acquisition
    const acqY = acquisitionStart;
    ctx.fillStyle = purple;
    ctx.font = `700 18px ${SHARE_FONT}`;
    ctx.fillText('04', 64, acqY);
    ctx.fillStyle = ink;
    ctx.fillText('获取方式', 98, acqY);
    ctx.fillStyle = faint;
    ctx.font = `9px ${SHARE_MONO}`;
    ctx.fillText('ACQUISITION', 98, acqY + 15);
    ctx.fillStyle = ink;
    ctx.font = `600 24px ${SHARE_FONT}`;
    ctx.fillText(obtainZh(item.obtain) || '—', 64, acqY + 54);
    ctx.fillStyle = faint;
    ctx.font = `10px ${SHARE_FONT}`;
    ctx.fillText('活动与售卖渠道可能随版本调整，以游戏内开放情况为准。', 64, acqY + 76);

    if (equippedGroups.length) {
      const equippedTop = acqY + 100;
      ctx.fillStyle = purple;
      ctx.font = `700 18px ${SHARE_FONT}`;
      ctx.fillText('05', 64, equippedTop);
      ctx.fillStyle = ink;
      ctx.fillText('锁定装配', 98, equippedTop);
      ctx.fillStyle = faint;
      ctx.font = `9px ${SHARE_MONO}`;
      ctx.fillText('LOCKED MOUNTS / SHIP + AIRCRAFT', 98, equippedTop + 15);
      const equippedColW = (W - 128 - 24) / 2;
      let cursorY = equippedTop + 38;
      equippedGroups.forEach((group) => {
        ctx.fillStyle = muted;
        ctx.font = `600 9px ${SHARE_MONO}`;
        ctx.fillText(`${group.label} / ${group.items.length} ${group.suffix}`, 64, cursorY);
        cursorY += 20;
        group.items.forEach((entry, index) => {
          const col = index % 2;
          const row = Math.floor(index / 2);
          const x = 64 + col * (equippedColW + 24);
          const y = cursorY + row * 24;
          ctx.fillStyle = ink;
          ctx.font = `600 13px ${SHARE_FONT}`;
          ctx.fillText(truncateCanvasText(ctx, entry.nameZh || entry.name, equippedColW - 46), x, y);
          ctx.textAlign = 'right';
          ctx.fillStyle = faint;
          ctx.font = `10px ${SHARE_MONO}`;
          ctx.fillText(`×${entry.count || 1}`, x + equippedColW, y);
          ctx.textAlign = 'left';
        });
        cursorY += Math.ceil(group.items.length / 2) * 24 + 8;
      });
    }

    // Source footer
    const footerTop = H - 126;
    ctx.strokeStyle = line;
    ctx.beginPath();
    ctx.moveTo(64, footerTop);
    ctx.lineTo(W - 64, footerTop);
    ctx.stroke();
    ctx.fillStyle = muted;
    ctx.font = `10px ${SHARE_FONT}`;
    ctx.fillText('部分资料来源：MW Stats 中文版 / 游戏内描述', 64, footerTop + 25);
    ctx.fillStyle = faint;
    ctx.fillText(`MW Stats 中文版 · mwstats.info/?lang=zh-hans  ·  资料更新 ${snapshot}  ·  仅供游戏内参考`, 64, footerTop + 44);
    ctx.textAlign = 'right';
    ctx.fillStyle = ink;
    ctx.font = `700 13px ${SHARE_FONT}`;
    ctx.fillText('WARSHIP / ARMORY', W - 64, footerTop + 30);
    ctx.fillStyle = faint;
    ctx.font = `9px ${SHARE_MONO}`;
    ctx.fillText('LOCAL DATABASE', W - 64, footerTop + 46);
    ctx.textAlign = 'left';

    return new Promise((resolve, reject) => {
      canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error('Canvas export failed'))), 'image/png');
    });
  }

  function closeShare() {
    const overlay = $('.share-overlay', els.shareRoot);
    if (!overlay) return;
    const preview = $('.share-preview img', els.shareRoot);
    if (preview && preview.src.startsWith('blob:')) URL.revokeObjectURL(preview.src);
    els.shareRoot.innerHTML = '';
  }

  async function openShare(itemKey) {
    const item = state.items.find((entry) => entry.key === itemKey);
    if (!item) return;
    closeShare();
    els.shareRoot.innerHTML = `
      <div class="share-overlay" data-share-overlay>
        <div class="share-modal" role="dialog" aria-modal="true" aria-labelledby="shareTitle">
          <div class="share-head">
            <div>
              <h2 id="shareTitle">分享数据图</h2>
              <span>PNG · 全部满级数据 / 全部武器槽位 / 数据来源</span>
            </div>
            <button class="share-close" type="button" data-share-close aria-label="关闭分享图">
              <svg><use href="#i-close"></use></svg>
            </button>
          </div>
          <div class="share-preview">
            <div class="share-loading">正在生成数据图…</div>
          </div>
          <div class="share-actions">
            <a class="button-primary" data-share-download hidden>
              <svg><use href="#i-download"></use></svg> 下载 PNG
            </a>
            <button class="button-ghost" type="button" data-share-copy hidden>
              <svg><use href="#i-copy"></use></svg> 复制图片
            </button>
            <button class="button-ghost" type="button" data-share-link>
              <svg><use href="#i-share"></use></svg> 复制页面链接
            </button>
          </div>
          <p class="share-fineprint">数据图由当前浏览器本地生成，不会上传。数据与图片版权归 MW Stats 与游戏权利方所有。</p>
        </div>
      </div>
    `;

    try {
      const blob = await renderShareCard(item);
      const url = URL.createObjectURL(blob);
      const preview = $('.share-preview', els.shareRoot);
      if (preview) preview.innerHTML = `<img src="${url}" alt="${escapeHtml(displayName(item))} 数据图">`;
      const download = $('[data-share-download]', els.shareRoot);
      if (download) {
        download.href = url;
        download.download = `${String(displayName(item)).replace(/[\\/:*?"<>|]/g, '_')}-WarshipArmory.png`;
        download.hidden = false;
      }
      const copy = $('[data-share-copy]', els.shareRoot);
      if (copy) {
        copy.hidden = false;
        copy.addEventListener('click', async () => {
          try {
            if (!navigator.clipboard || !window.ClipboardItem) throw new Error('unsupported');
            await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })]);
            toast('图片已复制到剪贴板');
          } catch {
            toast('当前浏览器不支持复制图片，请下载 PNG');
          }
        });
      }
      requestAnimationFrame(() => $('[data-share-close]', els.shareRoot)?.focus({ preventScroll: true }));
    } catch (error) {
      console.error(error);
      const preview = $('.share-preview', els.shareRoot);
      if (preview) preview.innerHTML = '<p class="share-loading">数据图生成失败，请稍后重试。</p>';
    }
  }

  function compareTypeName(item) {
    return item.typeZh || WEAPON_TYPE_LABEL[item.typeSlug] || item.type;
  }

  function compareKindName(item) {
    return item.kind === 'ship' ? '舰船' : item.kind === 'aircraft' ? '飞行器' : '武器';
  }

  function renderCompareTray() {
    if (!els.compareTray) return;
    const items = state.compare
      .map((key) => state.items.find((item) => item.key === key))
      .filter(Boolean);
    els.compareTray.hidden = items.length === 0;
    if (els.compareCount) els.compareCount.textContent = `${items.length} / 4`;
    if (els.compareChips) {
      els.compareChips.innerHTML = items.map((item) => `
        <span class="compare-chip" title="${escapeHtml(displayName(item))}">
          ${escapeHtml(displayName(item))}
          <button type="button" data-compare-remove="${escapeHtml(item.key)}" aria-label="移除 ${escapeHtml(displayName(item))}">
            <svg><use href="#i-close"></use></svg>
          </button>
        </span>
      `).join('');
    }
  }

  function syncCompareButtons() {
    for (const button of $$('[data-compare]')) {
      const selected = state.compare.includes(button.dataset.compare);
      button.classList.toggle('is-selected', selected);
      button.setAttribute('aria-pressed', String(selected));
      button.innerHTML = `<svg><use href="#i-compare"></use></svg>${selected ? '已选' : '对比'}`;
    }
    for (const button of $$('[data-compare-detail]')) {
      const selected = state.compare.includes(button.dataset.compareDetail);
      button.classList.toggle('is-fav', selected);
      button.setAttribute('aria-pressed', String(selected));
      const label = button.querySelector('.icon-button-label');
      if (label) label.textContent = selected ? '已选' : '对比';
    }
  }

  function toggleCompare(key) {
    const item = state.items.find((entry) => entry.key === key);
    if (!item) return;
    if (!['ship', 'weapon', 'aircraft'].includes(item.kind)) {
      toast('地图暂不支持对比');
      return;
    }
    if (state.compare.includes(key)) {
      state.compare = state.compare.filter((entry) => entry !== key);
      delete state.compareLoadouts[key];
      syncCompareButtons();
      renderCompareTray();
      return;
    }
    if (state.compare.length >= 4) {
      toast('最多同时对比 4 个条目');
      return;
    }
    const first = state.items.find((entry) => entry.key === state.compare[0]);
    if (first && first.kind !== item.kind) {
      toast('只能对比同一种类（舰船 / 武器 / 飞行器）');
      return;
    }
    if (first && item.kind === 'weapon' && first.typeSlug !== item.typeSlug) {
      toast(`只能对比同类型武器：${compareTypeName(first)}`);
      return;
    }
    state.compare.push(key);
    syncCompareButtons();
    renderCompareTray();
  }

  function compareLabelMap(kind) {
    return kind === 'ship' ? SHIP_STAT_LABELS : kind === 'aircraft' ? AIRCRAFT_STAT_LABELS : WEAPON_STAT_LABELS;
  }

  function compareStatText(stat, mode) {
    if (!stat) return '—';
    const field = mode === 'base' ? 'baseText' : 'maxText';
    let text = stat[field] || stat.maxText || stat.baseText;
    if (!text) return '—';
    const unit = stat.unit ? (UNIT_ZH[stat.unit] || stat.unit) : '';
    if (unit && !String(text).includes(unit)) {
      text = unit === '%' ? `${text}%` : `${text} ${unit}`;
    }
    return String(text);
  }

  function compareRows(items, mode) {
    const labels = compareLabelMap(items[0].kind);
    const keys = [...new Set(items.flatMap((item) => Object.keys(item.stats || {})))];
    const ordered = [
      ...Object.keys(labels).filter((key) => keys.includes(key)),
      ...keys.filter((key) => !Object.prototype.hasOwnProperty.call(labels, key)),
    ];
    return ordered
      .filter((key) => items.some((item) => item.stats && item.stats[key]))
      .map((key) => ({
        key,
        label: (labels[key] && labels[key][0]) || key,
        values: items.map((item) => compareStatText(item.stats && item.stats[key], mode)),
      }));
  }

  function compareSlotCandidates(slot) {
    if (slot.category === 'helicopter' || slot.category === 'aircraft') {
      return state.items.filter((item) => item.kind === 'aircraft' && (slot.category === 'aircraft' || item.typeSlug === 'helicopter'));
    }
    return state.items.filter((item) => item.kind === 'weapon' && item.typeSlug === slot.category);
  }

  function compareSelectedSlot(item, slot) {
    const override = state.compareLoadouts[item.key] && state.compareLoadouts[item.key][slot.slot];
    return override ? state.items.find((entry) => entry.key === override) : null;
  }

  function compareLoadoutPanel(item) {
    const slots = item.moduleSlots || item.modules || [];
    if (!slots.length) return '';
    return `
      <div class="compare-loadout-col">
        <div class="compare-loadout-title">
          <strong>${escapeHtml(displayName(item))}</strong>
          <span>${slots.length} 个武器位</span>
        </div>
        ${slots.map((slot) => {
          const selected = compareSelectedSlot(item, slot);
          const selectedName = selected ? displayName(selected) : (slot.nameZh || slot.name);
          const currentKey = selected ? selected.key : '';
          const candidates = compareSlotCandidates(slot);
          if (slot.locked) {
            return `
              <div class="compare-slot is-locked">
                <span class="compare-slot-index">${String(slot.slot).padStart(2, '0')}</span>
                <span class="compare-slot-name">${escapeHtml(selectedName)} ×${slot.count || 1}</span>
                <span class="compare-slot-lock">锁定</span>
              </div>
            `;
          }
          return `
            <label class="compare-slot">
              <span class="compare-slot-index">${String(slot.slot).padStart(2, '0')}</span>
              <select data-compare-ship="${escapeHtml(item.key)}" data-compare-slot="${slot.slot}">
                <option value="">原装：${escapeHtml(slot.nameZh || slot.name)} ×${slot.count || 1}</option>
                ${candidates.filter((candidate) => candidate.key !== slot.key).map((candidate) => `
                  <option value="${escapeHtml(candidate.key)}"${candidate.key === currentKey ? ' selected' : ''}>${escapeHtml(displayName(candidate))} · ${escapeHtml(candidate.typeZh || '')} ${escapeHtml(candidate.tier || '')}级</option>
                `).join('')}
              </select>
            </label>
          `;
        }).join('')}
      </div>
    `;
  }

  function closeCompare() {
    els.compareRoot.innerHTML = '';
  }

  function openCompare() {
    const items = state.compare
      .map((key) => state.items.find((item) => item.key === key))
      .filter(Boolean);
    if (items.length < 2) {
      toast('至少选择 2 个同种类条目才能对比');
      return;
    }
    const previousScroll = $('.compare-modal', els.compareRoot)?.scrollTop || 0;
    const mode = state.compareMode;
    const rows = compareRows(items, mode);
    const kind = items[0].kind;
    const headCells = items.map((item) => `
      <div class="compare-cell head">
        <div class="compare-item-head">
          ${item.image ? `<img src="${escapeHtml(item.image)}" alt="${escapeHtml(displayName(item))}" loading="lazy">` : ''}
          <strong>${escapeHtml(displayName(item))}</strong>
          <small>${escapeHtml(compareTypeName(item))} · ${escapeHtml(item.rarityZh || '')} · ${escapeHtml(item.tier || '—')} 级</small>
        </div>
      </div>
    `).join('');
    const body = rows.map((row) => `
      <div class="compare-cell label">${escapeHtml(row.label)}</div>
      ${row.values.map((value) => `<div class="compare-cell value">${escapeHtml(value)}</div>`).join('')}
    `).join('');
    els.compareRoot.innerHTML = `
      <div class="compare-overlay" data-compare-overlay>
        <div class="compare-modal" role="dialog" aria-modal="true" aria-labelledby="compareTitle">
          <div class="compare-head">
            <div>
              <h2 id="compareTitle">${compareKindName(items[0])}对比</h2>
              <span>${kind === 'weapon' ? '同类型' : '同种类'}最多 4 项 · 数据来自 MW Stats 中文版</span>
            </div>
            <div class="compare-mode" role="group" aria-label="升级状态">
              <button type="button" class="${mode === 'max' ? 'is-active' : ''}" data-compare-mode="max">满级</button>
              <button type="button" class="${mode === 'base' ? 'is-active' : ''}" data-compare-mode="base">0 升级</button>
            </div>
            <button class="compare-close" type="button" data-compare-close aria-label="关闭对比">
              <svg><use href="#i-close"></use></svg>
            </button>
          </div>
          <div class="compare-grid" style="--compare-cols:${items.length}">
            <div class="compare-cell head">项目</div>
            ${headCells}
            ${body}
          </div>
          ${kind === 'weapon' ? '' : `
            <div class="compare-loadout-wrap">
              <div class="compare-loadout-head">
                <h3>武器配置</h3>
                <span>可替换槽位可以直接换成同类武器，再对比配置</span>
              </div>
              <div class="compare-loadout-grid" style="--compare-cols:${items.length}">
                ${items.map(compareLoadoutPanel).join('')}
              </div>
            </div>
          `}
        </div>
      </div>
    `;
    const modal = $('.compare-modal', els.compareRoot);
    if (modal) {
      modal.scrollTop = previousScroll;
      modal.scrollLeft = 0;
    }
  }

  function openDetail(key, { stack = false, scroll = true } = {}) {
    const item = state.items.find((entry) => entry.key === key);
    if (!item) return;

    if (stack && state.detailKey) state.detailStack.push(state.detailKey);
    else if (!stack) state.detailStack = [];
    state.detailKey = key;

    els.detailRoot.innerHTML = detailHtml(item);
    document.body.classList.add('no-scroll');
    if (!state.previousFocus) state.previousFocus = document.activeElement;
    updateUrlForItem(key);

    if (scroll) {
      const panel = $('.detail-panel', els.detailRoot);
      if (panel) panel.scrollTop = 0;
    }
    requestAnimationFrame(() => {
      const close = $('[data-detail-close]', els.detailRoot);
      if (close) close.focus({ preventScroll: true });
    });
  }

  function hideDetail({ restoreFocus = true } = {}) {
    if (!els.detailRoot.innerHTML) return;
    els.detailRoot.innerHTML = '';
    document.body.classList.remove('no-scroll');
    state.detailKey = null;
    state.detailStack = [];
    updateUrlForItem('');
    if (restoreFocus && state.previousFocus && typeof state.previousFocus.focus === 'function') {
      state.previousFocus.focus({ preventScroll: true });
    }
    state.previousFocus = null;
  }

  function closeDetail() {
    hideDetail();
  }

  function backDetail() {
    if (!state.detailStack.length) return;
    const previous = state.detailStack.pop();
    const item = state.items.find((entry) => entry.key === previous);
    if (!item) return;
    state.detailKey = previous;
    els.detailRoot.innerHTML = detailHtml(item);
    const panel = $('.detail-panel', els.detailRoot);
    if (panel) panel.scrollTop = 0;
    updateUrlForItem(previous);
    requestAnimationFrame(() => {
      const close = $('[data-detail-close]', els.detailRoot);
      if (close) close.focus({ preventScroll: true });
    });
  }

  function toggleFavorite(key) {
    if (!key) return;
    if (state.favorites.has(key)) {
      state.favorites.delete(key);
      toast('已取消收藏');
    } else {
      state.favorites.add(key);
      toast('已加入收藏');
    }
    saveFavorites();

    const item = state.items.find((entry) => entry.key === key);
    for (const button of $$('[data-fav]').filter((element) => element.dataset.fav === key)) {
      const fav = state.favorites.has(key);
      button.classList.toggle('is-fav', fav);
      button.setAttribute('aria-pressed', String(fav));
      button.setAttribute('aria-label', `${fav ? '取消收藏' : '收藏'} ${item ? displayName(item) : ''}`);
    }

    const detailFav = $('[data-detail-fav]', els.detailRoot);
    if (detailFav && detailFav.dataset.detailFav === key) {
      const fav = state.favorites.has(key);
      detailFav.classList.toggle('is-fav', fav);
      detailFav.setAttribute('aria-pressed', String(fav));
      detailFav.innerHTML = `<svg><use href="#i-star"></use></svg><span class="icon-button-label">${fav ? '已收藏' : '收藏'}</span>`;
    }

    if (state.favOnly) {
      els.favHint.innerHTML = `<svg><use href="#i-star"></use></svg> 仅显示收藏（${state.favorites.size}）`;
      applyFilters();
    }
  }

  /* ------------------------------------------------------------------------
     Events
     ------------------------------------------------------------------------ */

  let searchTimer = null;

  function scheduleSearch() {
    clearTimeout(searchTimer);
    searchTimer = setTimeout(() => {
      state.q = els.searchInput.value;
      els.searchClear.hidden = !state.q;
      state.limit = PAGE_SIZE;
      replaceUrl();
      applyFilters();
    }, 110);
  }

  function runQuickSearch(value) {
    state.q = value;
    els.searchInput.value = value;
    els.searchClear.hidden = false;
    state.limit = PAGE_SIZE;
    replaceUrl();
    applyFilters({ scroll: true });
  }

  function bindEvents() {
    els.searchInput.addEventListener('input', scheduleSearch);

    els.searchForm.addEventListener('submit', (event) => {
      event.preventDefault();
      clearTimeout(searchTimer);
      state.q = els.searchInput.value;
      state.limit = PAGE_SIZE;
      replaceUrl();
      applyFilters({ scroll: true });
    });

    els.searchClear.addEventListener('click', () => {
      state.q = '';
      els.searchInput.value = '';
      els.searchClear.hidden = true;
      state.limit = PAGE_SIZE;
      replaceUrl();
      applyFilters();
      els.searchInput.focus();
    });

    document.addEventListener('keydown', (event) => {
      const tag = (event.target.tagName || '').toLowerCase();
      const typing = tag === 'input' || tag === 'textarea' || tag === 'select' || event.target.isContentEditable;
      if (event.key === '/' && !typing && !state.detailKey) {
        event.preventDefault();
        els.searchInput.focus();
        els.searchInput.select();
      }
      if (event.key === 'Escape') {
        if (els.compareRoot && els.compareRoot.innerHTML) {
          event.preventDefault();
          closeCompare();
          return;
        }
        if ($('.share-overlay', els.shareRoot)) {
          event.preventDefault();
          closeShare();
          return;
        }
        if (state.detailKey) {
          event.preventDefault();
          closeDetail();
        } else if (document.activeElement === els.searchInput && els.searchInput.value) {
          els.searchInput.value = '';
          state.q = '';
          els.searchClear.hidden = true;
          applyFilters();
        }
      }
    });

    els.quickRow.addEventListener('click', (event) => {
      const button = event.target.closest('[data-q]');
      if (button) runQuickSearch(button.dataset.q);
    });

    for (const tab of els.tabs) {
      tab.addEventListener('click', () => {
        state.kind = tab.dataset.kind;
        state.type = '';
        if (state.kind === 'map') {
          state.tier = '';
          state.rarity = '';
          state.country = '';
          state.obtain = '';
          state.subcategory = '';
          state.target = '';
          state.control = '';
          state.newOnly = false;
          els.tierFilter.value = '';
          els.rarityFilter.value = '';
          if (els.newOnlyFilter) els.newOnlyFilter.checked = false;
        }
        state.limit = PAGE_SIZE;
        for (const other of els.tabs) {
          const active = other === tab;
          other.classList.toggle('is-active', active);
          other.setAttribute('aria-selected', String(active));
        }
        syncFilterOptions();
        replaceUrl();
        applyFilters();
      });
    }

    els.typeFilter.addEventListener('change', () => {
      state.type = els.typeFilter.value;
      state.limit = PAGE_SIZE;
      replaceUrl();
      applyFilters();
    });
    els.tierFilter.addEventListener('change', () => {
      state.tier = els.tierFilter.value;
      state.limit = PAGE_SIZE;
      replaceUrl();
      applyFilters();
    });
    els.rarityFilter.addEventListener('change', () => {
      state.rarity = els.rarityFilter.value;
      state.limit = PAGE_SIZE;
      replaceUrl();
      applyFilters();
    });
    els.countryFilter.addEventListener('change', () => {
      state.country = els.countryFilter.value;
      state.limit = PAGE_SIZE;
      replaceUrl();
      applyFilters();
    });
    els.obtainFilter.addEventListener('change', () => {
      state.obtain = els.obtainFilter.value;
      state.limit = PAGE_SIZE;
      replaceUrl();
      applyFilters();
    });
    els.subcategoryFilter.addEventListener('change', () => {
      state.subcategory = els.subcategoryFilter.value;
      state.limit = PAGE_SIZE;
      replaceUrl();
      applyFilters();
    });
    els.targetFilter.addEventListener('change', () => {
      state.target = els.targetFilter.value;
      state.limit = PAGE_SIZE;
      replaceUrl();
      applyFilters();
    });
    els.controlFilter.addEventListener('change', () => {
      state.control = els.controlFilter.value;
      state.limit = PAGE_SIZE;
      replaceUrl();
      applyFilters();
    });
    els.newOnlyFilter.addEventListener('change', () => {
      state.newOnly = els.newOnlyFilter.checked;
      state.limit = PAGE_SIZE;
      replaceUrl();
      applyFilters();
    });
    els.sortFilter.addEventListener('change', () => {
      state.sort = els.sortFilter.value;
      state.limit = PAGE_SIZE;
      replaceUrl();
      applyFilters();
    });

    els.resetFilters.addEventListener('click', resetAll);
    els.emptyReset.addEventListener('click', resetAll);

    els.resultChips.addEventListener('click', (event) => {
      const button = event.target.closest('[data-clear-chip]');
      if (!button) return;
      const key = button.dataset.clearChip;
      if (key === 'kind') {
        state.kind = 'all';
        for (const tab of els.tabs) {
          const active = tab.dataset.kind === 'all';
          tab.classList.toggle('is-active', active);
          tab.setAttribute('aria-selected', String(active));
        }
      }
      if (key === 'type') state.type = '';
      if (key === 'tier') state.tier = '';
      if (key === 'rarity') state.rarity = '';
      if (key === 'country') state.country = '';
      if (key === 'obtain') state.obtain = '';
      if (key === 'subcategory') state.subcategory = '';
      if (key === 'target') state.target = '';
      if (key === 'control') state.control = '';
      if (key === 'newOnly') state.newOnly = false;
      if (key === 'fav') state.favOnly = false;
      syncFilterOptions();
      els.tierFilter.value = state.tier;
      els.rarityFilter.value = state.rarity;
      els.favToggle.setAttribute('aria-pressed', String(state.favOnly));
      els.favHint.hidden = !state.favOnly;
      if (els.newOnlyFilter) els.newOnlyFilter.checked = state.newOnly;
      state.limit = PAGE_SIZE;
      replaceUrl();
      applyFilters();
    });

    els.empty.addEventListener('click', (event) => {
      const button = event.target.closest('[data-q]');
      if (button) runQuickSearch(button.dataset.q);
    });

    els.loadMore.addEventListener('click', () => {
      state.limit += PAGE_SIZE;
      renderGridOnly();
    });

    els.favToggle.addEventListener('click', () => {
      state.favOnly = !state.favOnly;
      els.favToggle.setAttribute('aria-pressed', String(state.favOnly));
      els.favHint.hidden = !state.favOnly;
      state.limit = PAGE_SIZE;
      replaceUrl();
      applyFilters();
    });

    els.syncButton.addEventListener('click', beginSync);

    els.themeToggle.addEventListener('click', () => {
      const next = els.html.dataset.theme === 'light' ? 'dark' : 'light';
      els.html.dataset.theme = next;
      try {
        localStorage.setItem(THEME_KEY, next);
      } catch {
        /* ignore */
      }
    });

    // Card grid: favorite buttons, open details, keyboard activation.
    els.grid.addEventListener('click', (event) => {
      const compareButton = event.target.closest('[data-compare]');
      if (compareButton) {
        event.stopPropagation();
        toggleCompare(compareButton.dataset.compare);
        return;
      }
      const favButton = event.target.closest('[data-fav]');
      if (favButton) {
        event.stopPropagation();
        toggleFavorite(favButton.dataset.fav);
        return;
      }
      const card = event.target.closest('.card');
      if (card) openDetail(card.dataset.key);
    });
    els.grid.addEventListener('keydown', (event) => {
      if (event.key !== 'Enter' && event.key !== ' ') return;
      const card = event.target.closest('.card');
      if (!card || event.target.closest('[data-fav]')) return;
      event.preventDefault();
      openDetail(card.dataset.key);
    });

    // Detail interactions (delegated because the panel is re-rendered).
    els.detailRoot.addEventListener('click', (event) => {
      if (event.target.matches('[data-detail-overlay]')) {
        closeDetail();
        return;
      }
      if (event.target.closest('[data-detail-close]')) {
        closeDetail();
        return;
      }
      if (event.target.closest('[data-detail-back]')) {
        backDetail();
        return;
      }
      const compareButton = event.target.closest('[data-compare-detail]');
      if (compareButton) {
        toggleCompare(compareButton.dataset.compareDetail);
        return;
      }
      const layerToggle = event.target.closest('[data-map-layer]');
      if (layerToggle) {
        const key = layerToggle.dataset.mapLayer;
        const next = layerToggle.getAttribute('aria-pressed') !== 'true';
        layerToggle.setAttribute('aria-pressed', String(next));
        const layer = $(`[data-map-layer-img="${key}"]`, els.detailRoot);
        if (layer) layer.classList.toggle('is-off', !next);
        return;
      }
      const shareButton = event.target.closest('[data-share]');
      if (shareButton) {
        openShare(shareButton.dataset.share);
        return;
      }
      const favButton = event.target.closest('[data-detail-fav]');
      if (favButton) {
        toggleFavorite(favButton.dataset.detailFav);
        return;
      }
      const equippedButton = event.target.closest('[data-equipped-key]');
      if (equippedButton) {
        openDetail(equippedButton.dataset.equippedKey, { stack: true });
        return;
      }
      const moduleButton = event.target.closest('[data-module-key]');
      if (moduleButton) {
        openDetail(moduleButton.dataset.moduleKey, { stack: true });
      }
    });

    els.compareTray.addEventListener('click', (event) => {
      const remove = event.target.closest('[data-compare-remove]');
      if (remove) {
        toggleCompare(remove.dataset.compareRemove);
        return;
      }
      if (event.target.closest('#compareOpen')) {
        openCompare();
        return;
      }
      if (event.target.closest('#compareClear')) {
        state.compare = [];
        syncCompareButtons();
        renderCompareTray();
      }
    });

    els.compareRoot.addEventListener('click', (event) => {
      const modeButton = event.target.closest('[data-compare-mode]');
      if (modeButton) {
        state.compareMode = modeButton.dataset.compareMode;
        openCompare();
        return;
      }
      if (event.target.matches('[data-compare-overlay]') || event.target.closest('[data-compare-close]')) {
        closeCompare();
      }
    });

    els.compareRoot.addEventListener('change', (event) => {
      const select = event.target.closest('[data-compare-ship]');
      if (!select) return;
      const key = select.dataset.compareShip;
      const slot = Number(select.dataset.compareSlot);
      if (!state.compareLoadouts[key]) state.compareLoadouts[key] = {};
      if (select.value) state.compareLoadouts[key][slot] = select.value;
      else delete state.compareLoadouts[key][slot];
      openCompare();
    });

    els.shareRoot.addEventListener('click', (event) => {
      if (event.target.matches('[data-share-overlay]') || event.target.closest('[data-share-close]')) {
        closeShare();
        return;
      }
      if (event.target.closest('[data-share-link]')) {
        navigator.clipboard.writeText(location.href).then(
          () => toast('页面链接已复制'),
          () => toast('复制失败，请手动复制地址栏链接')
        );
      }
    });

    els.detailRoot.addEventListener('keydown', (event) => {
      if (event.key !== 'Tab') return;
      const panel = $('.detail-panel', els.detailRoot);
      if (!panel) return;
      const focusables = $$('a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])', panel)
        .filter((element) => element.offsetParent !== null);
      if (!focusables.length) return;
      const first = focusables[0];
      const last = focusables[focusables.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    });

    document.addEventListener('error', (event) => {
      if (event.target && event.target.tagName === 'IMG') {
        event.target.style.visibility = 'hidden';
      }
    }, true);

    window.addEventListener('popstate', () => {
      const item = currentItemParam();
      if (item && state.items.some((entry) => entry.key === item)) {
        openDetail(item, { stack: false, scroll: false });
      } else if (state.detailKey) {
        hideDetail({ restoreFocus: false });
      }
    });
  }

  /* ------------------------------------------------------------------------
     Boot
     ------------------------------------------------------------------------ */

  async function boot() {
    state.favorites = readFavorites();
    parseStateFromUrl();
    bindEvents();
    pollSyncStatus();

    try {
      const response = await fetch('data/catalog.json', { cache: 'no-store' });
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      state.catalog = await response.json();
    } catch (error) {
      els.loading.hidden = true;
      els.resultCount.textContent = '数据库加载失败';
      els.grid.innerHTML = '';
      els.empty.hidden = false;
      els.emptyHint.innerHTML = location.protocol === 'file:'
        ? '浏览器不允许本地文件直接读取 JSON。请在项目目录运行 <code>npm start</code>，然后访问 http://127.0.0.1:4317。'
        : '请确认 public/data/catalog.json 存在，或运行 <code>npm run scrape</code> 重新生成数据。';
      els.empty.querySelector('h3').textContent = '无法载入本地数据';
      els.empty.querySelector('.empty-glyph').textContent = 'ERR';
      console.error(error);
      return;
    }

    state.items = prepareItems(state.catalog.items || []);
    const meta = state.catalog.meta || {};
    const counts = meta.counts || {};

    if (els.statShips) els.statShips.textContent = counts.ships ?? state.items.filter((item) => item.kind === 'ship').length;
    if (els.statWeapons) els.statWeapons.textContent = counts.weapons ?? state.items.filter((item) => item.kind === 'weapon').length;
    if (els.statAircraft) els.statAircraft.textContent = counts.aircraft ?? state.items.filter((item) => item.kind === 'aircraft').length;
    if (els.statMaps) els.statMaps.textContent = counts.maps ?? state.items.filter((item) => item.kind === 'map').length;
    if (els.statTotal) els.statTotal.textContent = counts.total ?? state.items.length;
    if (els.statDate) els.statDate.textContent = formatDate(meta.generatedAt);
    if (els.metaDate) els.metaDate.textContent = formatDate(meta.generatedAt);
    if (els.metaEntries) els.metaEntries.textContent = `${state.items.length} 条（${counts.ships || 0} 舰船 / ${counts.weapons || 0} 武器 / ${counts.aircraft || 0} 飞行器 / ${counts.maps || 0} 地图）`;

    syncFilterOptions();
    applyFilters();
    renderCompareTray();

    const deepLink = currentItemParam();
    if (deepLink && state.items.some((item) => item.key === deepLink)) {
      openDetail(deepLink, { scroll: false });
    }
  }

  document.addEventListener('DOMContentLoaded', boot);
})();
