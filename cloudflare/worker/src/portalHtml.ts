export function renderPortalHtml(meta: {
  version: number;
  updatedAt: string;
  buildCount: number;
}): string {
  return `<!doctype html>
<html lang="zh-CN">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>SC2 Coach · 三族战术与运营练习 — sc2.macmeng.com</title>
  <style>
    :root {
      --bg: #060a13;
      --bg-elev: #0c1324;
      --bg-card: #111b31;
      --border: #1e2d4d;
      --border-glow: rgba(34, 211, 238, 0.35);
      --gold: #eab308;
      --gold-soft: rgba(234, 179, 8, 0.16);
      --cyan: #22d3ee;
      --cyan-soft: rgba(34, 211, 238, 0.14);
      --emerald: #34d399;
      --emerald-soft: rgba(52, 211, 153, 0.15);
      --rose: #fb7185;
      --rose-soft: rgba(251, 113, 133, 0.15);
      --purple: #c084fc;
      --purple-soft: rgba(192, 132, 252, 0.16);
      --text: #e2e8f0;
      --muted: #94a3b8;
    }
    * { box-sizing: border-box; }
    html, body {
      margin: 0;
      padding: 0;
      background: radial-gradient(circle at 18% 0%, #0e1c38 0%, var(--bg) 52%);
      color: var(--text);
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", "PingFang SC", "Microsoft YaHei", sans-serif;
      line-height: 1.55;
      min-height: 100vh;
    }
    .container {
      max-width: 1280px;
      margin: 0 auto;
      padding: 20px 18px 64px;
    }
    /* Header */
    .hero {
      background: linear-gradient(135deg, rgba(17, 27, 49, 0.94), rgba(10, 22, 42, 0.92));
      border: 1px solid var(--border);
      border-top: 2px solid var(--gold);
      border-radius: 16px;
      padding: 22px 24px;
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      justify-content: space-between;
      gap: 16px;
      box-shadow: 0 18px 42px rgba(0, 0, 0, 0.45);
    }
    .hero-left { display: flex; align-items: center; gap: 14px; }
    .emblem {
      width: 50px; height: 50px; border-radius: 14px;
      background: linear-gradient(135deg, #f59e0b, #22d3ee);
      display: grid; place-items: center;
      font-weight: 900; font-size: 20px; color: #060a13;
      box-shadow: 0 0 24px rgba(234, 179, 8, 0.35);
      flex-shrink: 0;
    }
    .hero h1 {
      margin: 0; font-size: 22px; font-weight: 800; letter-spacing: 0.4px; color: #fff;
      display: flex; flex-wrap: wrap; align-items: center; gap: 10px;
    }
    .badge-patch {
      font-size: 11px; font-family: ui-monospace, SFMono-Regular, Consolas, monospace;
      padding: 3px 8px; border-radius: 999px;
      background: var(--gold-soft); border: 1px solid rgba(234, 179, 8, 0.5); color: #fde047;
    }
    .hero p { margin: 4px 0 0; font-size: 13px; color: var(--muted); }
    .hero-meta {
      display: flex; flex-wrap: wrap; gap: 10px; align-items: center; font-size: 12px;
    }
    .stat-pill {
      background: rgba(6, 10, 19, 0.72);
      border: 1px solid var(--border);
      padding: 6px 12px; border-radius: 10px;
      color: var(--cyan); font-family: ui-monospace, SFMono-Regular, Consolas, monospace;
    }
    .api-link {
      text-decoration: none; color: #cbd5e1;
      background: rgba(30, 45, 77, 0.55); border: 1px solid var(--border);
      padding: 6px 12px; border-radius: 10px; transition: .15s;
    }
    .api-link:hover { border-color: var(--cyan); color: #fff; }

    /* Main Tabs */
    .tabs {
      display: flex; flex-wrap: wrap; gap: 8px;
      margin: 18px 0 20px;
      background: rgba(12, 19, 36, 0.85);
      border: 1px solid var(--border);
      padding: 7px; border-radius: 14px;
      position: sticky; top: 10px; z-index: 20;
      backdrop-filter: blur(12px);
    }
    .tab-btn {
      flex: 1 1 170px;
      border: 1px solid transparent;
      background: transparent;
      color: var(--muted);
      padding: 10px 14px; border-radius: 10px;
      font-size: 14px; font-weight: 700; cursor: pointer;
      transition: .16s;
    }
    .tab-btn:hover { color: #fff; background: rgba(255,255,255,0.04); }
    .tab-btn.active {
      background: linear-gradient(135deg, rgba(234, 179, 8, 0.2), rgba(34, 211, 238, 0.16));
      border-color: rgba(234, 179, 8, 0.6);
      color: #fef08a;
      box-shadow: 0 4px 16px rgba(234, 179, 8, 0.14);
    }

    /* Sub-controls & filters */
    .filter-bar {
      display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between;
      gap: 12px; margin-bottom: 16px;
    }
    .pill-group { display: flex; flex-wrap: wrap; gap: 6px; }
    .pill-btn {
      border: 1px solid var(--border); background: var(--bg-elev);
      color: var(--muted); padding: 7px 14px; border-radius: 999px;
      font-size: 13px; font-weight: 700; cursor: pointer; transition: .15s;
    }
    .pill-btn:hover { border-color: var(--cyan); color: #fff; }
    .pill-btn.active {
      background: var(--cyan-soft); border-color: var(--cyan); color: #a5f3fc;
    }
    .search-input {
      background: var(--bg-elev); border: 1px solid var(--border);
      color: #fff; padding: 8px 14px; border-radius: 10px;
      font-size: 13px; min-width: 240px; outline: none;
    }
    .search-input:focus { border-color: var(--gold); }

    /* Cards & Grids */
    .grid-4 { display: grid; grid-template-columns: repeat(auto-fit, minmax(250px, 1fr)); gap: 12px; }
    .grid-2 { display: grid; grid-template-columns: repeat(auto-fit, minmax(360px, 1fr)); gap: 14px; }
    .card {
      background: var(--bg-card);
      border: 1px solid var(--border);
      border-radius: 14px;
      padding: 16px;
    }
    .card-title { font-size: 15px; font-weight: 800; color: #fff; margin: 0 0 6px; }
    .tag {
      display: inline-block; font-size: 11px; font-weight: 700;
      padding: 2px 8px; border-radius: 6px; margin-bottom: 6px;
      font-family: ui-monospace, SFMono-Regular, Consolas, monospace;
    }
    .tag-gold { background: var(--gold-soft); color: #fde047; border: 1px solid rgba(234,179,8,.45); }
    .tag-cyan { background: var(--cyan-soft); color: #67e8f9; border: 1px solid rgba(34,211,238,.45); }
    .tag-emerald { background: var(--emerald-soft); color: #6ee7b7; border: 1px solid rgba(52,211,153,.45); }
    .tag-rose { background: var(--rose-soft); color: #fda4af; border: 1px solid rgba(251,113,133,.45); }
    .tag-purple { background: var(--purple-soft); color: #d8b4fe; border: 1px solid rgba(192,132,252,.45); }

    /* Tables */
    .table-wrap {
      overflow-x: auto;
      background: var(--bg-card);
      border: 1px solid var(--border);
      border-radius: 14px;
    }
    table { width: 100%; border-collapse: collapse; font-size: 13px; }
    th {
      text-align: left; padding: 12px 14px;
      background: rgba(6, 10, 19, 0.85); color: var(--cyan);
      font-weight: 700; border-bottom: 1px solid var(--border); white-space: nowrap;
    }
    td {
      padding: 11px 14px; border-bottom: 1px solid rgba(30, 45, 77, 0.65);
      vertical-align: top; color: #dbeafe;
    }
    tr:last-child td { border-bottom: none; }
    tr:hover td { background: rgba(34, 211, 238, 0.04); }
    .mono { font-family: ui-monospace, SFMono-Regular, Consolas, monospace; font-weight: 700; }
    .text-gold { color: #fde047; }
    .text-cyan { color: #67e8f9; }
    .text-emerald { color: #6ee7b7; }
    .text-rose { color: #fda4af; }
    .text-muted { color: var(--muted); font-size: 12.5px; }

    /* Builds Layout */
    .builds-layout {
      display: grid; grid-template-columns: 340px 1fr; gap: 16px; align-items: start;
    }
    @media (max-width: 920px) {
      .builds-layout { grid-template-columns: 1fr; }
    }
    .build-list {
      display: flex; flex-direction: column; gap: 8px;
      max-height: 760px; overflow-y: auto; padding-right: 4px;
    }
    .build-item {
      text-align: left; width: 100%; cursor: pointer;
      background: var(--bg-elev); border: 1px solid var(--border);
      border-radius: 12px; padding: 12px; color: var(--text); transition: .15s;
    }
    .build-item:hover { border-color: var(--cyan); }
    .build-item.active {
      background: linear-gradient(135deg, rgba(234,179,8,.16), rgba(17,27,49,.95));
      border-color: var(--gold);
    }
    .step-row {
      display: grid; grid-template-columns: 64px 58px 66px 1fr; gap: 10px;
      padding: 10px 12px; border-radius: 10px;
      background: rgba(6, 10, 19, 0.6); border: 1px solid rgba(30, 45, 77, 0.7);
      margin-bottom: 8px; align-items: start;
    }
    .step-row.critical { border-color: rgba(234, 179, 8, 0.6); background: rgba(234, 179, 8, 0.06); }
    @media (max-width: 640px) {
      .step-row { grid-template-columns: 56px 52px 1fr; }
      .step-cat { display: none; }
    }

    /* Counter chips */
    .chips { display: flex; flex-wrap: wrap; gap: 5px; margin-top: 4px; }
    .chip {
      font-size: 12px; padding: 2px 8px; border-radius: 6px; font-weight: 600;
    }
    .chip-hard { background: var(--emerald-soft); color: #6ee7b7; border: 1px solid rgba(52,211,153,.4); }
    .chip-soft { background: var(--cyan-soft); color: #67e8f9; border: 1px solid rgba(34,211,238,.35); }
    .chip-avoid { background: var(--rose-soft); color: #fda4af; border: 1px solid rgba(251,113,133,.4); }

    .section-title {
      font-size: 16px; font-weight: 800; color: #fff;
      margin: 22px 0 12px; display: flex; align-items: center; gap: 8px;
    }
    .section-title::before {
      content: ""; width: 4px; height: 18px; border-radius: 4px; background: var(--gold);
    }
    .hidden { display: none !important; }
    footer {
      margin-top: 42px; padding-top: 18px; border-top: 1px solid var(--border);
      display: flex; flex-wrap: wrap; justify-content: space-between; gap: 10px;
      font-size: 12px; color: var(--muted);
    }
  </style>
</head>
<body>
  <div class="container">
    <!-- Hero -->
    <header class="hero">
      <div class="hero-left">
        <div class="emblem">SC</div>
        <div>
          <h1>
            SC2 Coach · 三族战术与运营练习
            <span class="badge-patch">Patch 5.0.15 · 2026 Meta</span>
          </h1>
          <p>神族 · 人族 · 虫族　按对局查看农民、建筑和军队人口目标，桌面端同步练习。</p>
        </div>
      </div>
      <div class="hero-meta">
        <span class="stat-pill" id="cloud-stat">KV 云端 v${meta.version} · ${meta.buildCount} 套战术</span>
        <a class="api-link" href="/api/v2/bundle" target="_blank">JSON API (/api/v2/bundle)</a>
        <a class="api-link" href="/api/guide" target="_blank">数据接口 (/api/guide)</a>
      </div>
    </header>

    <!-- Primary Tabs -->
    <nav class="tabs">
      <button class="tab-btn" data-tab="macro">📊 神族运营基准</button>
      <button class="tab-btn" data-tab="drills">🏋️ 基本功与人机训练</button>
      <button class="tab-btn" data-tab="cheese">🚨 反狗招急救手册</button>
      <button class="tab-btn active" data-tab="builds">⚔️ 云端实战战术 (<span id="tab-build-count">${meta.buildCount}</span>套)</button>
      <button class="tab-btn" data-tab="counters">🛡️ 兵种克制表</button>
      <button class="tab-btn" data-tab="buildings">🏛️ 建筑与侦查密码</button>
    </nav>

    <!-- TAB 1: 2026 MACRO BENCHMARKS -->
    <section id="panel-macro" class="hidden"></section>

    <!-- TAB 2: MACRO FUNDAMENTALS & VS-AI DRILLS -->
    <section id="panel-drills" class="hidden"></section>

    <!-- TAB 3: ANTI-CHEESE PLAYBOOK -->
    <section id="panel-cheese" class="hidden"></section>

    <!-- TAB 4: CLOUD BUILDS -->
    <section id="panel-builds"></section>

    <!-- TAB 5: UNIT COUNTERS -->
    <section id="panel-counters" class="hidden"></section>

    <!-- TAB 6: BUILDING TRAITS -->
    <section id="panel-buildings" class="hidden"></section>

    <footer>
      <span>SC2 Coach 云端主站 · 部署于 Cloudflare Workers + KV (sc2.macmeng.com)</span>
      <span>Windows 与 macOS 桌面教练启动自动同步本站点战术库 · 更新时间：<span id="footer-updated">${meta.updatedAt}</span></span>
    </footer>
  </div>

  <script>
    const state = {
      tab: 'builds',
      macroMatchup: 'PvT',
      cheeseRace: 'ALL',
      cheeseSearch: '',
      buildFilter: 'ALL',
      buildSearch: '',
      selectedBuildId: '',
      counterRace: 'Terran',
      counterSearch: '',
      buildingRace: 'Terran',
      buildingSearch: '',
      guide: null,
      bundle: null,
    };

    const CAT_LABELS = {
      build: ['建筑', 'tag-cyan'],
      worker: ['农民', 'tag-emerald'],
      scout: ['侦查', 'tag-gold'],
      upgrade: ['升级', 'tag-purple'],
      timing: ['关键点', 'tag-rose'],
      macro: ['运营', 'tag-emerald'],
    };

    function fmtTime(sec) {
      const s = Math.max(0, Math.floor(sec || 0));
      return String(Math.floor(s / 60)).padStart(2, '0') + ':' + String(s % 60).padStart(2, '0');
    }

    function esc(str) {
      return String(str ?? '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;');
    }

    async function init() {
      const [guideRes, bundleRes] = await Promise.all([
        fetch('/api/guide').then(r => r.json()),
        fetch('/api/v2/bundle').then(r => r.ok ? r.json() : fetch('/api/bundle').then(v => v.json())),
      ]);
      state.guide = guideRes;
      state.bundle = bundleRes;
      if (bundleRes.builds && bundleRes.builds.length) {
        state.selectedBuildId = bundleRes.builds[0].id;
      }
      document.getElementById('cloud-stat').textContent =
        'KV 云端 v' + bundleRes.version + ' · ' + bundleRes.buildCount + ' 套战术';
      document.getElementById('tab-build-count').textContent = bundleRes.buildCount;
      document.getElementById('footer-updated').textContent =
        new Date(bundleRes.updatedAt).toLocaleString();

      renderAll();
    }

    function renderAll() {
      renderMacro();
      renderDrills();
      renderCheese();
      renderBuilds();
      renderCounters();
      renderBuildings();
    }

    function renderDrills() {
      const el = document.getElementById('panel-drills');
      if (!state.guide) return;
      const { macroCycleSteps = [], controlGroupGuides = [], aiDrillStages = [] } = state.guide;

      el.innerHTML = \`
        <div class="section-title">神族 15 秒核心运营闭环（练到条件反射，打仗家里也不乱）</div>
        <div class="grid-4">
          \${macroCycleSteps.map(s => \`
            <div class="card" style="border-top:2px solid var(--cyan)">
              <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px">
                <span class="tag tag-cyan" style="margin:0">\${esc(s.step)}</span>
                <span class="tag tag-gold" style="margin:0">\${esc(s.hotkey)}</span>
              </div>
              <h3 class="card-title">\${esc(s.title)}</h3>
              <p style="margin:0 0 8px;font-size:13px;color:#dbeafe">\${esc(s.action)}</p>
              <div style="padding:7px 9px;border-radius:8px;background:rgba(234,179,8,0.08);border:1px solid rgba(234,179,8,0.3);font-size:12px;color:#fef08a">
                \${esc(s.rule)}
              </div>
            </div>
          \`).join('')}
        </div>

        <div class="section-title" style="margin-top:26px">5 阶段打电脑（AI）基本功进阶打卡流程</div>
        <div class="grid-2">
          \${aiDrillStages.map(d => \`
            <div class="card" style="display:flex;flex-direction:column;justify-content:space-between;gap:10px">
              <div>
                <div style="display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:6px;margin-bottom:8px">
                  <span class="tag tag-gold" style="margin:0">\${esc(d.stage)}</span>
                  <span class="tag tag-emerald" style="margin:0">\${esc(d.opponent)} · \${esc(d.duration)}</span>
                </div>
                <h3 class="card-title" style="font-size:16px">\${esc(d.title)}</h3>
                <div style="margin:8px 0;padding:10px 12px;border-radius:10px;background:rgba(6,10,19,0.65);border:1px solid var(--border)">
                  <div style="font-size:12px;font-weight:700;color:#6ee7b7;margin-bottom:4px">✅ 验收及格线（打卡标准）：</div>
                  <ul style="margin:0;padding-left:18px;font-size:12.5px;color:#e2e8f0">
                    \${d.passCriteria.map(c => \`<li style="margin-bottom:3px">\${esc(c)}</li>\`).join('')}
                  </ul>
                </div>
                <p class="text-muted" style="margin:0;font-size:12.5px"><strong style="color:#67e8f9">训练方法：</strong>\${esc(d.method)}</p>
              </div>
              \${d.coachBuildId ? \`
                <div>
                  <button class="pill-btn active" onclick="jumpToBuild('\${esc(d.coachBuildId)}')">
                    🎯 查看配套桌面教练语音打卡流程 →
                  </button>
                </div>
              \` : ''}
            </div>
          \`).join('')}
        </div>

        <div class="section-title" style="margin-top:26px">神族实战编队与快捷键规范（彻底戒掉 F2 全选坏习惯）</div>
        <div class="table-wrap">
          <table>
            <thead>
              <tr>
                <th style="width:140px">按键 / 编队</th>
                <th style="width:320px">推荐绑定目标</th>
                <th>为什么这样绑（实战收益）</th>
              </tr>
            </thead>
            <tbody>
              \${controlGroupGuides.map(g => \`
                <tr>
                  <td class="mono text-gold" style="font-size:14px">\${esc(g.key)}</td>
                  <td><strong>\${esc(g.target)}</strong></td>
                  <td style="color:#cbd5e1">\${esc(g.why)}</td>
                </tr>
              \`).join('')}
            </tbody>
          </table>
        </div>
      \`;
    }

    function renderCheese() {
      const el = document.getElementById('panel-cheese');
      if (!state.guide) return;
      const all = state.guide.antiCheeseGuides || [];
      const q = state.cheeseSearch.trim().toLowerCase();
      const list = all.filter(c => {
        if (state.cheeseRace !== 'ALL' && c.race !== state.cheeseRace) return false;
        if (q && !(c.name + ' ' + c.en + ' ' + c.scoutSignal + ' ' + c.first10Sec.join(' ') + ' ' + c.followUp).toLowerCase().includes(q)) return false;
        return true;
      });

      const counts = {
        ALL: all.length,
        Terran: all.filter(c => c.race === 'Terran').length,
        Protoss: all.filter(c => c.race === 'Protoss').length,
        Zerg: all.filter(c => c.race === 'Zerg').length,
      };

      el.innerHTML = \`
        <div class="card" style="margin-bottom:14px;border-left:3px solid var(--rose);background:rgba(136,19,55,0.14)">
          <div style="font-weight:800;color:#fda4af;margin-bottom:4px">🚨 反狗招核心心态口诀：早侦查、不贪矿、立电池、守住即赢！</div>
          <div style="font-size:13px;color:#fecdd3">对方放狗招（拍地堡、拍光炮、野兵营、12D、卡二矿）本质是牺牲自己经济赌你慌乱失误。只要 1:15–1:30 探路发现异常，果断取消或延后二矿、按下面「前 10 秒黄金急救」稳住阵脚，守住第一波基本直接锁定胜局！</div>
        </div>

        <div class="filter-bar">
          <div class="pill-group">
            \${[
              ['ALL', '全部狗招 (' + counts.ALL + ')'],
              ['Terran', '防人族狗招：地堡/死神/BE卡矿 (' + counts.Terran + ')'],
              ['Protoss', '防神族狗招：光炮/野BG/野虚空 (' + counts.Protoss + ')'],
              ['Zerg', '防虫族狗招：孵化场卡矿/12D/毒爆虫洞 (' + counts.Zerg + ')'],
            ].map(([val, label]) => \`
              <button class="pill-btn \${state.cheeseRace === val ? 'active' : ''}" onclick="setCheeseRace('\${val}')">\${label}</button>
            \`).join('')}
          </div>
          <input class="search-input" placeholder="秒搜狗招（如：地堡、光炮、卡矿、死神、12D、虫洞）..." value="\${esc(state.cheeseSearch)}" oninput="setCheeseSearch(this.value)" />
        </div>

        <div class="grid-2">
          \${list.map(c => \`
            <div class="card" style="border-color:rgba(251,113,133,0.38)">
              <div style="display:flex;justify-content:space-between;align-items:start;gap:8px;margin-bottom:6px">
                <div>
                  <div style="font-size:16px;font-weight:800;color:#fff">\${esc(c.name)}</div>
                  <div class="mono text-muted" style="font-size:11.5px">\${esc(c.en)}</div>
                </div>
                <span class="tag \${c.race === 'Terran' ? 'tag-cyan' : c.race === 'Zerg' ? 'tag-purple' : 'tag-gold'}" style="margin:0">\${esc(c.race)}</span>
              </div>
              <div class="mono text-rose" style="font-size:12px;margin-bottom:8px">⏱️ 高发时间：\${esc(c.dangerTime)}</div>

              <div style="padding:8px 10px;border-radius:8px;background:rgba(234,179,8,0.08);border:1px solid rgba(234,179,8,0.3);font-size:12.5px;color:#fef08a;margin-bottom:8px">
                <strong>👁️ 最早侦查信号：</strong>\${esc(c.scoutSignal)}
              </div>

              <div style="padding:9px 11px;border-radius:8px;background:rgba(16,185,129,0.09);border:1px solid rgba(52,211,153,0.32);font-size:12.5px;color:#d1fae5;margin-bottom:8px">
                <div style="font-weight:800;color:#6ee7b7;margin-bottom:4px">⚡ 前 10 秒黄金急救操作：</div>
                <ol style="margin:0;padding-left:18px">
                  \${c.first10Sec.map(step => \`<li style="margin-bottom:4px">\${esc(step)}</li>\`).join('')}
                </ol>
              </div>

              <div style="font-size:12.5px;color:#bae6fd;margin-bottom:8px">
                <strong>🔄 守住后反打转型：</strong>\${esc(c.followUp)}
              </div>

              <div style="padding:7px 9px;border-radius:8px;background:rgba(136,19,55,0.22);border:1px solid rgba(251,113,133,0.35);font-size:12px;color:#fecdd3">
                \${esc(c.fatalMistake)}
              </div>
            </div>
          \`).join('')}
        </div>
      \`;
    }

    function renderMacro() {
      const el = document.getElementById('panel-macro');
      if (!state.guide) return;
      const { patchNotes, macroBenchmarks } = state.guide;
      const active = macroBenchmarks.find(m => m.matchup === state.macroMatchup) || macroBenchmarks[0];

      el.innerHTML = \`
        <div class="section-title">2025–2026 版本核心机制变化（决定当前神族打法）</div>
        <div class="grid-4">
          \${patchNotes.map(p => \`
            <div class="card">
              <span class="tag tag-gold">\${esc(p.tag)}</span>
              <h3 class="card-title">\${esc(p.title)}</h3>
              <p class="text-muted" style="margin:0 0 8px">\${esc(p.detail)}</p>
              <p style="margin:0;font-size:12.5px;color:#a5f3fc">\${esc(p.impact)}</p>
            </div>
          \`).join('')}
        </div>

        <div class="section-title" style="margin-top:26px">分对抗运营基准（2矿 / 3矿 / 4矿 · 农民 · 兵力 · 攻防）</div>
        <div class="filter-bar">
          <div class="pill-group">
            \${['PvT', 'PvZ', 'PvP'].map(m => \`
              <button class="pill-btn \${state.macroMatchup === m ? 'active' : ''}" onclick="setMacroMatchup('\${m}')">
                \${m === 'PvT' ? 'PvT (神打人)' : m === 'PvZ' ? 'PvZ (神打虫)' : 'PvP (神内战)'}
              </button>
            \`).join('')}
          </div>
          <span class="text-muted">\${esc(active.title)}</span>
        </div>

        <div class="card" style="margin-bottom:14px;border-left:3px solid var(--cyan)">
          <p style="margin:0;font-size:13.5px;color:#e0f2fe">\${esc(active.summary)}</p>
        </div>

        <div class="grid-4" style="margin-bottom:14px">
          <div class="card">
            <span class="tag tag-cyan">2 矿标准时间 (Natural)</span>
            <div style="font-size:14px;font-weight:700;color:#fff">\${esc(active.expansions.natural)}</div>
          </div>
          <div class="card">
            <span class="tag tag-gold">3 矿标准时间 (3rd Base)</span>
            <div style="font-size:14px;font-weight:700;color:#fde047">\${esc(active.expansions.third)}</div>
          </div>
          <div class="card">
            <span class="tag tag-emerald">4 矿标准时间 (4th Base)</span>
            <div style="font-size:14px;font-weight:700;color:#6ee7b7">\${esc(active.expansions.fourth)}</div>
          </div>
          <div class="card">
            <span class="tag tag-purple">攻防升级优先级</span>
            <div style="font-size:12.5px;color:#e9d5ff">\${esc(active.upgradePriority)}</div>
          </div>
        </div>

        <div class="grid-4" style="margin-bottom:16px">
          <div class="card" style="padding:12px 14px">
            <div class="text-muted">4:00 农民达标线</div>
            <div class="mono text-cyan" style="font-size:15px;margin-top:4px">\${esc(active.workerTargets.min4)}</div>
          </div>
          <div class="card" style="padding:12px 14px">
            <div class="text-muted">5:00 农民达标线</div>
            <div class="mono text-gold" style="font-size:15px;margin-top:4px">\${esc(active.workerTargets.min5)}</div>
          </div>
          <div class="card" style="padding:12px 14px">
            <div class="text-muted">6:00 农民达标线</div>
            <div class="mono text-emerald" style="font-size:15px;margin-top:4px">\${esc(active.workerTargets.min6)}</div>
          </div>
          <div class="card" style="padding:12px 14px">
            <div class="text-muted">大后期满采目标</div>
            <div class="mono" style="font-size:15px;margin-top:4px;color:#fff">\${esc(active.workerTargets.lateGame)}</div>
          </div>
        </div>

        <div class="table-wrap" style="margin-bottom:16px">
          <table>
            <thead>
              <tr>
                <th>时间点</th>
                <th>矿数进度</th>
                <th>农民标准</th>
                <th>部队人口 / 构成</th>
                <th>产兵建筑基准</th>
                <th>攻防与核心科技</th>
                <th>该阶段核心关注点</th>
              </tr>
            </thead>
            <tbody>
              \${active.timeline.map(r => \`
                <tr>
                  <td class="mono text-gold">\${esc(r.time)}</td>
                  <td><strong>\${esc(r.bases)}</strong></td>
                  <td class="mono text-emerald">\${esc(r.probes)}</td>
                  <td class="text-cyan">\${esc(r.armySupply)}</td>
                  <td>\${esc(r.production)}</td>
                  <td>\${esc(r.upgrades)}</td>
                  <td style="color:#f8fafc">\${esc(r.focus)}</td>
                </tr>
              \`).join('')}
            </tbody>
          </table>
        </div>

        <div class="card" style="border-color:rgba(251,113,133,0.45);background:rgba(136,19,55,0.14)">
          <div class="card-title text-rose">⚠️ \${active.matchup} 天梯最常见运营翻车点</div>
          <ul style="margin:6px 0 0;padding-left:20px;font-size:13px;color:#fecdd3">
            \${active.commonMistakes.map(m => \`<li style="margin-bottom:4px">\${esc(m)}</li>\`).join('')}
          </ul>
        </div>
      \`;
    }

    function renderBuilds() {
      const el = document.getElementById('panel-builds');
      if (!state.bundle) return;
      const all = state.bundle.builds || [];
      const q = state.buildSearch.trim().toLowerCase();
      const filtered = all.filter(b => {
        if (state.buildFilter !== 'ALL' && b.matchup !== state.buildFilter) return false;
        if (q && !(b.name + ' ' + b.summary + ' ' + b.coreGoal).toLowerCase().includes(q)) return false;
        return true;
      });
      const current = filtered.find(b => b.id === state.selectedBuildId) || filtered[0];
      if (current) state.selectedBuildId = current.id;

      const filters = ['ALL', 'PvT','PvZ','PvP','TvP','TvT','TvZ','ZvP','ZvT','ZvZ','Custom'];
      const counts = Object.fromEntries(filters.map(m => [m, m === 'ALL' ? all.length : all.filter(b => b.matchup === m).length]));
      const columns = current && ({T:['SCV','基地','兵营'],Z:['工蜂','孵化场','虫后']}[current.race] || ['农民','基地','BG']);

      el.innerHTML = \`
        <div class="filter-bar">
          <div class="pill-group">
            \${filters.map(m => \`
              <button class="pill-btn \${state.buildFilter === m ? 'active' : ''}" onclick="setBuildFilter('\${m}')">
                \${m === 'ALL' ? '全部战术' : m === 'Custom' ? '基础训练' : m} (\${counts[m]})
              </button>
            \`).join('')}
          </div>
          <input class="search-input" placeholder="搜索战术（如：先知、坦克、空投、蟑螂、飞龙）..." value="\${esc(state.buildSearch)}" oninput="setBuildSearch(this.value)" />
        </div>

        <div class="builds-layout">
          <div class="build-list">
            \${filtered.map(b => \`
              <button class="build-item \${current && b.id === current.id ? 'active' : ''}" data-id="\${esc(b.id)}" onclick="selectBuild(this.dataset.id)">
                <div style="display:flex;align-items:center;justify-content:space-between;gap:6px;margin-bottom:4px">
                  <span class="tag tag-cyan" style="margin:0">\${esc(b.matchup)}</span>
                  <span class="tag tag-gold" style="margin:0">\${esc(b.difficulty || '标准天梯')}</span>
                </div>
                <div style="font-weight:700;font-size:13.5px;color:#fff;margin-bottom:4px">\${esc(b.name)}</div>
                <div class="text-muted" style="font-size:12px">\${esc(b.coreGoal)}</div>
              </button>
            \`).join('')}
          </div>

          <div>
            \${current ? \`
              <div class="card" style="margin-bottom:14px">
                <div style="display:flex;flex-wrap:wrap;align-items:center;gap:8px;margin-bottom:8px">
                  <span class="tag tag-cyan" style="margin:0">\${esc(current.matchup)}</span>
                  <span class="tag tag-gold" style="margin:0">\${esc(current.difficulty || '标准天梯')}</span>
                  <span class="text-muted">共 \${current.steps.length} 个精确节点</span>
                </div>
                <h2 style="margin:0 0 8px;font-size:19px;color:#fff">\${esc(current.name)}</h2>
                <p style="margin:0 0 10px;font-size:13.5px;color:#cbd5e1">\${esc(current.summary)}</p>
                <div style="padding:10px 12px;border-radius:10px;background:rgba(234,179,8,0.1);border:1px solid rgba(234,179,8,0.35);font-size:13px;color:#fef08a">
                  <strong>🎯 核心目标：</strong>\${esc(current.coreGoal)}
                </div>
              </div>

              \${current.practiceTargets?.length ? \`
                <div class="card" style="margin-bottom:14px;overflow:auto">
                  <div class="card-title">运营练习 · 按游戏时间自查</div>
                  <table><thead><tr><th>时间</th>\${columns.map(c => '<th>'+c+'</th>').join('')}<th>军队人口</th><th>建筑与兵力</th></tr></thead>
                  <tbody>\${current.practiceTargets.map(t => \`<tr><td class="mono text-cyan">\${fmtTime(t.timeSec)}</td><td>\${t.workers}</td><td>\${t.bases}</td><td>\${t.production}</td><td>\${t.armySupply}</td><td>\${esc(t.buildings)}<br>\${esc(t.army)}</td></tr>\`).join('')}</tbody></table>
                </div>
              \` : ''}

              <div class="card" style="margin-bottom:14px">
                <div class="card-title" style="margin-bottom:10px">⏱️ 完整战术时间轴流程</div>
                \${[...current.steps].sort((a,b) => a.timeSec - b.timeSec).map(s => {
                  const meta = CAT_LABELS[s.category] || ['节点', 'tag-cyan'];
                  return \`
                    <div class="step-row \${s.critical ? 'critical' : ''}">
                      <div class="mono text-gold">\${fmtTime(s.timeSec)}</div>
                      <div class="mono text-cyan">\${s.supply} 人口</div>
                      <div class="step-cat"><span class="tag \${meta[1]}" style="margin:0">\${meta[0]}</span></div>
                      <div>
                        <div style="font-weight:700;color:#fff;font-size:13.5px">\${esc(s.title)}</div>
                        <div class="text-muted" style="margin-top:2px">\${esc(s.detail)}</div>
                      </div>
                    </div>
                  \`;
                }).join('')}
              </div>

              <div class="grid-2">
                <div class="card" style="border-color:rgba(251,113,133,0.4)">
                  <div class="card-title text-rose">🚨 敌方进攻时间点与侦查预警</div>
                  \${(current.enemyThreats || []).length ? current.enemyThreats.map(t => \`
                    <div style="padding:9px 10px;border-radius:9px;background:rgba(136,19,55,0.18);border:1px solid rgba(251,113,133,0.3);margin-top:8px;font-size:12.5px">
                      <div style="display:flex;justify-content:space-between;font-weight:700;color:#fda4af">
                        <span>\${esc(t.title)}</span>
                        <span class="mono">\${fmtTime(t.timeSec)}</span>
                      </div>
                      <div style="color:#cbd5e1;margin-top:3px"><strong>特征：</strong>\${esc(t.scoutClue)}</div>
                      <div style="color:#6ee7b7;margin-top:2px"><strong>应对：</strong>\${esc(t.response)}</div>
                    </div>
                  \`).join('') : '<div class="text-muted">暂无特殊预警</div>'}
                </div>

                <div class="card">
                  <div class="card-title text-emerald">🔁 补农循环 & 关键升级防遗忘</div>
                  <div style="margin-top:8px">
                    \${(current.macroLoops || []).map(l => \`
                      <div style="padding:7px 10px;border-radius:8px;background:rgba(16,185,129,0.1);border:1px solid rgba(52,211,153,0.3);margin-bottom:6px;font-size:12.5px;display:flex;justify-content:space-between">
                        <span style="color:#a7f3d0;font-weight:700">\${esc(l.name)}</span>
                        <span class="mono text-muted">\${fmtTime(l.startSec)}–\${fmtTime(l.endSec)} · 每\${l.intervalSec}s</span>
                      </div>
                    \`).join('')}
                  </div>
                  <div style="margin-top:10px;padding-top:10px;border-top:1px solid var(--border)">
                    \${(current.keyUpgrades || []).map(u => \`
                      <div style="display:flex;justify-content:space-between;font-size:12.5px;padding:4px 0">
                        <span style="color:#e9d5ff">✨ \${esc(u.name)}</span>
                        <span class="mono text-gold">目标 \${fmtTime(u.targetSec)}</span>
                      </div>
                    \`).join('')}
                  </div>
                </div>
              </div>
            \` : '<div class="card">未匹配到战术</div>'}
          </div>
        </div>
      \`;
    }

    function renderCounters() {
      const el = document.getElementById('panel-counters');
      if (!state.guide) return;
      const q = state.counterSearch.trim().toLowerCase();
      const list = state.guide.unitCounters.filter(u => {
        if (state.counterRace !== 'ALL' && u.race !== state.counterRace) return false;
        if (q && !(u.unit + ' ' + u.en + ' ' + u.role + ' ' + u.hardCounters.join(' ') + ' ' + u.tip).toLowerCase().includes(q)) return false;
        return true;
      });

      el.innerHTML = \`
        <div class="filter-bar">
          <div class="pill-group">
            \${[
              ['Terran', 'vs 人族 (Terran)'],
              ['Zerg', 'vs 虫族 (Zerg)'],
              ['Protoss', 'vs 神族内战 (Protoss)'],
              ['ALL', '全部兵种'],
            ].map(([val, label]) => \`
              <button class="pill-btn \${state.counterRace === val ? 'active' : ''}" onclick="setCounterRace('\${val}')">\${label}</button>
            \`).join('')}
          </div>
          <input class="search-input" placeholder="秒查克制（如：坦克、鬼兵、潜伏者、飞龙、自爆球）..." value="\${esc(state.counterSearch)}" oninput="setCounterSearch(this.value)" />
        </div>

        <div class="grid-2">
          \${list.map(u => \`
            <div class="card">
              <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:6px">
                <div>
                  <span style="font-size:16px;font-weight:800;color:#fff">\${esc(u.unit)}</span>
                  <span class="mono text-muted" style="margin-left:6px">\${esc(u.en)}</span>
                </div>
                <span class="tag \${u.race === 'Terran' ? 'tag-cyan' : u.race === 'Zerg' ? 'tag-purple' : 'tag-gold'}" style="margin:0">\${esc(u.race)}</span>
              </div>
              <div class="text-muted" style="margin-bottom:10px">\${esc(u.role)}</div>

              <div style="margin-bottom:8px">
                <div style="font-size:11.5px;color:#6ee7b7;font-weight:700">✅ 神族最佳克星 (Hard Counter)</div>
                <div class="chips">\${u.hardCounters.map(c => \`<span class="chip chip-hard">\${esc(c)}</span>\`).join('')}</div>
              </div>

              <div style="margin-bottom:8px">
                <div style="font-size:11.5px;color:#67e8f9;font-weight:700">🔷 过渡 / 协同应对</div>
                <div class="chips">\${u.softCounters.map(c => \`<span class="chip chip-soft">\${esc(c)}</span>\`).join('')}</div>
              </div>

              <div style="margin-bottom:10px">
                <div style="font-size:11.5px;color:#fda4af;font-weight:700">❌ 切忌出的兵种 / 陷阱</div>
                <div class="chips">\${u.avoid.map(c => \`<span class="chip chip-avoid">\${esc(c)}</span>\`).join('')}</div>
              </div>

              <div style="padding:8px 10px;border-radius:8px;background:rgba(6,10,19,0.65);border:1px solid var(--border);font-size:12.5px;color:#e2e8f0">
                💡 <strong>实战要点：</strong>\${esc(u.tip)}
              </div>
            </div>
          \`).join('')}
        </div>
      \`;
    }

    function renderBuildings() {
      const el = document.getElementById('panel-buildings');
      if (!state.guide) return;
      const q = state.buildingSearch.trim().toLowerCase();
      const list = state.guide.buildingGuides.filter(b => {
        if (state.buildingRace !== 'ALL' && b.race !== state.buildingRace) return false;
        if (q && !(b.name + ' ' + b.en + ' ' + b.mechanic + ' ' + b.scoutTell + ' ' + b.protossAction).toLowerCase().includes(q)) return false;
        return true;
      });

      el.innerHTML = \`
        <div class="filter-bar">
          <div class="pill-group">
            \${[
              ['Terran', '人族建筑与挂件 (Terran)'],
              ['Zerg', '虫族建筑与科技 (Zerg)'],
              ['Protoss', '神族建筑与2026机制 (Protoss)'],
              ['ALL', '全部建筑'],
            ].map(([val, label]) => \`
              <button class="pill-btn \${state.buildingRace === val ? 'active' : ''}" onclick="setBuildingRace('\${val}')">\${label}</button>
            \`).join('')}
          </div>
          <input class="search-input" placeholder="搜建筑或侦查特征（如：挂件、螺旋塔、虫洞、隐刀塔）..." value="\${esc(state.buildingSearch)}" oninput="setBuildingSearch(this.value)" />
        </div>

        <div class="grid-2">
          \${list.map(b => \`
            <div class="card">
              <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:8px">
                <div>
                  <div style="font-size:15.5px;font-weight:800;color:#fff">\${esc(b.name)}</div>
                  <div class="mono text-muted" style="font-size:11.5px">\${esc(b.en)}</div>
                </div>
                <span class="tag \${b.race === 'Terran' ? 'tag-cyan' : b.race === 'Zerg' ? 'tag-purple' : 'tag-gold'}" style="margin:0">\${esc(b.race)}</span>
              </div>
              <div style="margin-bottom:8px;font-size:13px;color:#cbd5e1">
                <strong style="color:#67e8f9">⚙️ 建筑特性：</strong>\${esc(b.mechanic)}
              </div>
              <div style="margin-bottom:8px;padding:8px 10px;border-radius:8px;background:rgba(234,179,8,0.08);border:1px solid rgba(234,179,8,0.3);font-size:12.5px;color:#fef08a">
                <strong>👁️ 侦查密码：</strong>\${esc(b.scoutTell)}
              </div>
              <div style="padding:8px 10px;border-radius:8px;background:rgba(16,185,129,0.09);border:1px solid rgba(52,211,153,0.32);font-size:12.5px;color:#a7f3d0">
                <strong>🛡️ 神族应对：</strong>\${esc(b.protossAction)}
              </div>
            </div>
          \`).join('')}
        </div>
      \`;
    }

    // Event handlers exposed to window
    function switchTab(next) {
      state.tab = next;
      document.querySelectorAll('.tab-btn').forEach(b => b.classList.toggle('active', b.dataset.tab === next));
      ['macro', 'drills', 'cheese', 'builds', 'counters', 'buildings'].forEach(id => {
        document.getElementById('panel-' + id).classList.toggle('hidden', id !== next);
      });
    }

    window.setMacroMatchup = m => { state.macroMatchup = m; renderMacro(); };
    window.setCheeseRace = r => { state.cheeseRace = r; renderCheese(); };
    window.setCheeseSearch = v => { state.cheeseSearch = v; renderCheese(); };
    window.setBuildFilter = m => { state.buildFilter = m; renderBuilds(); };
    window.setBuildSearch = v => { state.buildSearch = v; renderBuilds(); };
    window.selectBuild = id => { state.selectedBuildId = id; renderBuilds(); };
    window.jumpToBuild = id => {
      state.buildFilter = 'ALL';
      state.selectedBuildId = id;
      renderBuilds();
      switchTab('builds');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    };
    window.setCounterRace = r => { state.counterRace = r; renderCounters(); };
    window.setCounterSearch = v => { state.counterSearch = v; renderCounters(); };
    window.setBuildingRace = r => { state.buildingRace = r; renderBuildings(); };
    window.setBuildingSearch = v => { state.buildingSearch = v; renderBuildings(); };

    document.querySelectorAll('.tab-btn').forEach(btn => {
      btn.addEventListener('click', () => switchTab(btn.dataset.tab));
    });

    init().catch(err => {
      document.getElementById('panel-builds').innerHTML =
        '<div class="card text-rose">加载云端数据失败：' + esc(err.message) + '</div>';
    });
  </script>
</body>
</html>`;
}
