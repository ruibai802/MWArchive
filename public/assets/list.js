(() => {
  'use strict';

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

  const TYPE_LABEL = {
    'aircraft:strike-fighter': '战斗攻击机 / 战轰',
    'aircraft:fighter': '战斗机 / 拦截机',
    'aircraft:bomber': '轰炸机',
    'aircraft:drone': '无人机',
    'aircraft:helicopter': '直升机',
  };

  const KIND_LABEL = {
    weapon: '武器',
    ship: '舰船',
    aircraft: '飞行器',
  };

  const $ = (selector) => document.querySelector(selector);
  const sourceSelect = $('#sourceSelect');
  const kindSelect = $('#kindSelect');
  const typeSelect = $('#typeSelect');
  const tierSelect = $('#tierSelect');
  const sortSelect = $('#sortSelect');
  const output = $('#listOutput');
  const summary = $('#listSummary');
  const copyButton = $('#copyList');
  const downloadButton = $('#downloadList');

  let catalog = null;
  let currentNames = [];

  function normalize(value) {
    return String(value || '').trim();
  }

  function escapeHtml(value) {
    return String(value || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function sourceLabel(value) {
    return OBTAIN_LABEL[value] || value;
  }

  function updateUrl() {
    const params = new URLSearchParams();
    if (sourceSelect.value) params.set('source', sourceSelect.value);
    if (kindSelect.value && kindSelect.value !== 'weapon') params.set('kind', kindSelect.value);
    if (typeSelect.value) params.set('type', typeSelect.value);
    if (tierSelect.value) params.set('tier', tierSelect.value);
    if (sortSelect.value && sortSelect.value !== 'name') params.set('sort', sortSelect.value);
    const query = params.toString();
    window.history.replaceState({}, '', `${window.location.pathname}${query ? `?${query}` : ''}`);
  }

  function buildTypes(kind) {
    const items = catalog.items.filter((item) => item.kind !== 'map' && (kind === 'all' || item.kind === kind));
    const groups = new Map();
    for (const item of items) {
      if (!item.typeSlug) continue;
      const value = `${item.kind}:${item.typeSlug}`;
      if (!groups.has(value)) groups.set(value, { value, label: TYPE_LABEL[value] || item.typeZh || item.typeSlug, kind: item.kind, count: 0 });
      groups.get(value).count += 1;
    }
    typeSelect.innerHTML = '<option value="">全部种类</option>';
    const byKind = new Map();
    for (const entry of groups.values()) {
      if (!byKind.has(entry.kind)) byKind.set(entry.kind, []);
      byKind.get(entry.kind).push(entry);
    }
    for (const [groupKind, entries] of byKind) {
      const target = kind === 'all' ? document.createElement('optgroup') : typeSelect;
      if (kind === 'all') target.label = KIND_LABEL[groupKind] || groupKind;
      entries
        .sort((a, b) => b.count - a.count || a.label.localeCompare(b.label, 'zh-CN'))
        .forEach((entry) => {
          const option = document.createElement('option');
          option.value = entry.value;
          option.textContent = `${entry.label} (${entry.count})`;
          target.appendChild(option);
        });
      if (kind === 'all') typeSelect.appendChild(target);
    }
    const valid = [...typeSelect.options].some((option) => option.value === typeSelect.value);
    if (!valid) typeSelect.value = '';
    typeSelect.disabled = groups.size === 0;
  }

  function buildSources(items) {
    const counts = new Map();
    for (const item of items) {
      for (const value of item.obtain || []) counts.set(value, (counts.get(value) || 0) + 1);
    }
    sourceSelect.innerHTML = '<option value="">选择来源</option>';
    [...counts.entries()]
      .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0], 'zh-CN'))
      .forEach(([value, count]) => {
        const option = document.createElement('option');
        option.value = value;
        option.textContent = `${sourceLabel(value)} (${count})`;
        sourceSelect.appendChild(option);
      });
  }

  function render() {
    if (!catalog) return;
    const source = sourceSelect.value;
    const kind = kindSelect.value;
    const type = typeSelect.value;
    const tier = tierSelect.value;
    const sort = sortSelect.value;
    const allItems = catalog.items.filter((item) => item.kind !== 'map');
    let items = allItems.filter((item) => {
      if (kind !== 'all' && item.kind !== kind) return false;
      if (type && `${item.kind}:${item.typeSlug}` !== type) return false;
      if (tier && item.tier !== tier) return false;
      if (!source) return false;
      return (item.obtain || []).includes(source);
    });

    if (sort === 'rarity') {
      items = [...items].sort((a, b) => (b.rarityOrder || 0) - (a.rarityOrder || 0) || (a.nameZh || a.name).localeCompare(b.nameZh || b.name, 'zh-CN'));
    } else if (sort === 'tier') {
      const order = { III: 3, II: 2, I: 1 };
      items = [...items].sort((a, b) => (order[b.tier] || 0) - (order[a.tier] || 0) || (a.nameZh || a.name).localeCompare(b.nameZh || b.name, 'zh-CN'));
    } else {
      items = [...items].sort((a, b) => (a.nameZh || a.name).localeCompare(b.nameZh || b.name, 'zh-CN'));
    }

    currentNames = items.map((item) => item.nameZh || item.name);
    output.textContent = currentNames.length ? currentNames.join('\n') : '没有符合条件的条目。';
    output.classList.toggle('empty', currentNames.length === 0);
    const kindText = kind === 'all' ? '全部类型' : KIND_LABEL[kind];
    const typeLabel = typeSelect.selectedOptions[0]?.textContent?.replace(/\s*\(\d+\)$/, '') || '';
    const tierText = tier ? ` · ${tier} 级` : '';
    summary.textContent = source
      ? `${sourceLabel(source)} · ${kindText}${typeLabel ? ` · ${typeLabel}` : ''}${tierText} · ${items.length} 条`
      : '请选择一个获取来源';
    copyButton.disabled = !currentNames.length;
    downloadButton.disabled = !currentNames.length;
    updateUrl();
  }

  async function copyText() {
    if (!currentNames.length) return;
    const text = currentNames.join('\n');
    try {
      await navigator.clipboard.writeText(text);
      summary.textContent = `已复制 ${currentNames.length} 条名称`;
    } catch {
      const area = document.createElement('textarea');
      area.value = text;
      area.style.position = 'fixed';
      area.style.opacity = '0';
      document.body.appendChild(area);
      area.select();
      document.execCommand('copy');
      area.remove();
      summary.textContent = `已复制 ${currentNames.length} 条名称`;
    }
  }

  function downloadText() {
    if (!currentNames.length) return;
    const blob = new Blob([currentNames.join('\n')], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `MW-Archive-${sourceSelect.value || 'list'}.txt`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  async function boot() {
    copyButton.disabled = true;
    downloadButton.disabled = true;
    try {
      const response = await fetch('data/catalog.json', { cache: 'no-store' });
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      catalog = await response.json();
    } catch (error) {
      output.textContent = '无法加载本地数据。请通过“一键启动.vbs”打开本地服务器后再访问。';
      output.classList.add('empty');
      summary.textContent = '数据库加载失败';
      console.error(error);
      return;
    }

    const params = new URLSearchParams(window.location.search);
    const allItems = catalog.items.filter((item) => item.kind !== 'map');
    buildSources(allItems);
    const requestedKind = params.get('kind');
    if (['weapon', 'ship', 'aircraft', 'all'].includes(requestedKind)) kindSelect.value = requestedKind;
    buildTypes(kindSelect.value);
    const requestedType = params.get('type');
    if (requestedType && [...typeSelect.options].some((option) => option.value === requestedType)) typeSelect.value = requestedType;
    const requestedSort = params.get('sort');
    if (['name', 'rarity', 'tier'].includes(requestedSort)) sortSelect.value = requestedSort;
    const requestedTier = params.get('tier');
    if (['I', 'II', 'III'].includes(requestedTier)) tierSelect.value = requestedTier;
    const sourceAliases = { '黄金美金': '军火商店', '黄金': '军火商店', '美金': '军火商店' };
    const requestedSource = sourceAliases[params.get('source')] || params.get('source');
    sourceSelect.value = requestedSource && [...sourceSelect.options].some((option) => option.value === requestedSource)
      ? requestedSource
      : '军火商店';
    render();
  }

  sourceSelect.addEventListener('change', render);
  kindSelect.addEventListener('change', () => {
    buildTypes(kindSelect.value);
    render();
  });
  typeSelect.addEventListener('change', render);
  tierSelect.addEventListener('change', render);
  sortSelect.addEventListener('change', render);
  copyButton.addEventListener('click', copyText);
  downloadButton.addEventListener('click', downloadText);
  boot();
})();
