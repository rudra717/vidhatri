// ═══════════════════════════════════════════════════════
// OrgBrain Agent Builder — UI Helpers
// DOM rendering, animations, and live step updates
// ═══════════════════════════════════════════════════════

// ── Utility ──
const $ = (sel, ctx = document) => ctx.querySelector(sel);
const $$ = (sel, ctx = document) => [...ctx.querySelectorAll(sel)];

function el(tag, attrs = {}, ...children) {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (k === 'className') e.className = v;
    else if (k === 'innerHTML') e.innerHTML = v;
    else if (k.startsWith('on')) e.addEventListener(k.slice(2).toLowerCase(), v);
    else e.setAttribute(k, v);
  }
  children.forEach(c => {
    if (typeof c === 'string') e.appendChild(document.createTextNode(c));
    else if (c) e.appendChild(c);
  });
  return e;
}

// ── Screen switching ──
function showScreen(screenId) {
  $$('.screen').forEach(s => s.classList.remove('active'));
  const target = $(`#${screenId}`);
  if (target) target.classList.add('active');

  // Update nav links
  $$('.nav-link').forEach(link => {
    link.classList.toggle('active', link.dataset.screen === screenId);
  });
}

// ── Render Query Pills ──
let pillTimeout;
function renderQueryPills(container, toolIds) {
  container.innerHTML = '';
  if (!toolIds.length) return;

  toolIds.forEach((toolId, i) => {
    if (i > 0) {
      const arrow = el('span', { className: 'query-arrow' }, '→');
      arrow.style.animationDelay = `${i * 0.12}s`;
      container.appendChild(arrow);
    }
    const pill = el('span', { className: 'query-pill' });
    pill.innerHTML = `<span class="pill-dot"></span>${toolId}`;
    pill.style.animationDelay = `${i * 0.12}s`;
    container.appendChild(pill);
  });
}

// ── Render Tools Grid ──
function renderToolsGrid(container, tools, filter = 'all', search = '') {
  container.innerHTML = '';

  let filtered = tools;
  if (filter !== 'all') {
    filtered = tools.filter(t => t.type === filter);
  }
  if (search) {
    const s = search.toLowerCase();
    filtered = filtered.filter(t =>
      t.name.toLowerCase().includes(s) ||
      t.desc.toLowerCase().includes(s)
    );
  }

  if (filtered.length === 0) {
    container.innerHTML = `
      <div class="empty-state" style="grid-column: 1/-1;">
        <div class="empty-state-icon">🔍</div>
        <h3>No tools found</h3>
        <p>Try a different search or filter.</p>
      </div>`;
    return;
  }

  filtered.forEach(tool => {
    const card = el('div', { className: 'tool-card' });

    // Build chain display for agent cards
    let chainHtml = '';
    if (tool.type === 'agent' && tool.chain) {
      chainHtml = `<div class="tool-card-chain">`;
      tool.chain.forEach((t, i) => {
        if (i > 0) chainHtml += `<span class="tool-card-chain-arrow">→</span>`;
        chainHtml += `<span class="tool-card-chain-pill">${t}</span>`;
      });
      chainHtml += `</div>`;
    }

    // Run button for agent cards
    let runBtnHtml = '';
    if (tool.type === 'agent' && tool.chain) {
      runBtnHtml = `<button class="tool-card-run-btn" data-agent-id="${tool.id}">Run ▶</button>`;
    }

    card.innerHTML = `
      <div class="tool-card-icon ${getToolIconClass(tool.type)}">
        ${getToolIcon(tool.id)}
      </div>
      <div class="tool-card-name">${tool.name}</div>
      <div class="tool-card-desc">${tool.desc}</div>
      ${chainHtml}
      ${runBtnHtml}
      <span class="tool-card-badge ${getToolBadgeClass(tool.type)}">${getToolBadgeLabel(tool.type)}</span>
    `;
    container.appendChild(card);
  });
}

// ── Render Trace Panel ──
function renderTraceSteps(container, toolIds) {
  container.innerHTML = '<div class="trace-line"></div>';

  toolIds.forEach((toolId, i) => {
    const step = el('div', { className: 'trace-step pending', id: `trace-step-${i}` });
    step.innerHTML = `
      <div class="trace-step-icon"><span style="font-size:10px;">○</span></div>
      <div class="trace-step-info">
        <div class="trace-step-name">${toolId}</div>
        <div class="trace-step-desc">Step ${i + 1} of ${toolIds.length}</div>
        <div class="trace-step-status">Waiting...</div>
      </div>
    `;
    container.appendChild(step);
  });
}

function updateTraceStep(stepIndex, state, data = {}) {
  const step = $(`#trace-step-${stepIndex}`);
  if (!step) return;

  step.className = `trace-step ${state}`;

  const icon = $('.trace-step-icon', step);
  const statusEl = $('.trace-step-status', step);

  switch (state) {
    case 'running':
      icon.innerHTML = '<div class="spinner"></div>';
      statusEl.textContent = 'Executing...';
      break;
    case 'complete':
      icon.innerHTML = '✓';
      statusEl.textContent = `Completed${data.duration ? ' in ' + formatDuration(data.duration) : ''}`;
      // Add output preview
      if (data.output) {
        const existing = $('.trace-step-output', step);
        if (existing) existing.remove();
        const preview = el('div', { className: 'trace-step-output' });
        preview.textContent = data.output.substring(0, 120) + (data.output.length > 120 ? '...' : '');
        preview.addEventListener('click', () => preview.classList.toggle('expanded'));
        $('.trace-step-info', step).appendChild(preview);
      }
      break;
    case 'retrying':
      icon.innerHTML = '↻';
      statusEl.textContent = data.error || 'Retrying...';
      break;
    case 'failed':
      icon.innerHTML = '✗';
      statusEl.textContent = data.error || 'Failed';
      break;
  }
}

// ── Streaming text effect ──
function streamText(container, text, speed = 15) {
  return new Promise(resolve => {
    container.classList.add('streaming');
    let i = 0;
    const interval = setInterval(() => {
      if (i < text.length) {
        // Handle newlines by converting to <br> or <p>
        container.innerHTML = formatOutput(text.substring(0, i + 1));
        i++;
      } else {
        clearInterval(interval);
        container.classList.remove('streaming');
        resolve();
      }
    }, speed);
  });
}

function formatOutput(text) {
  return text
    .replace(/\n\n/g, '</p><p>')
    .replace(/\n/g, '<br>')
    .replace(/`([^`]+)`/g, '<code style="background:rgba(255,255,255,0.06);padding:1px 5px;border-radius:3px;font-family:var(--mono);font-size:12px;">$1</code>')
    .replace(/^/, '<p>') + '</p>';
}

// ── Render History Table ──
function renderHistoryTable(container) {
  const history = getHistory();

  if (history.length === 0) {
    container.innerHTML = `
      <div class="empty-state">
        <div class="empty-state-icon">📋</div>
        <h3>No runs yet</h3>
        <p>Run a workflow from the query screen to see results here.</p>
      </div>`;
    return;
  }

  const countEl = $('.history-count');
  if (countEl) countEl.textContent = `${history.length} run${history.length === 1 ? '' : 's'}`;

  let html = `
    <table class="history-table">
      <thead>
        <tr>
          <th>Query</th>
          <th>Tools Used</th>
          <th>Status</th>
          <th>Duration</th>
          <th>Time</th>
        </tr>
      </thead>
      <tbody>`;

  history.forEach((run, idx) => {
    const tools = (run.tools || []).map(t => `<span class="hist-tool-pill">${t}</span>`).join('');
    const statusClass = run.status === 'success' ? 'success' : 'failed';

    html += `
      <tr data-idx="${idx}" onclick="toggleHistoryDrawer(${idx})">
        <td><span class="hist-query">${escapeHtml(run.query)}</span></td>
        <td><div class="hist-tools">${tools}</div></td>
        <td><span class="hist-status ${statusClass}">${run.status}</span></td>
        <td><span class="hist-duration">${formatDuration(run.duration || 0)}</span></td>
        <td><span class="hist-time">${formatTimestamp(run.timestamp)}</span></td>
      </tr>
      <tr class="hist-drawer" id="drawer-${idx}">
        <td colspan="5">
          <div class="hist-drawer-content">
            <div class="hist-drawer-section">
              <h4>Agent Trace</h4>
              <div class="hist-drawer-trace">
                ${(run.results || []).map(r =>
                  `<div style="margin-bottom:8px;">
                    <span style="color:${r.status === 'complete' ? 'var(--green-light)' : 'var(--red-light)'};">${r.status === 'complete' ? '✓' : '✗'}</span>
                    <strong style="font-family:var(--mono);font-size:12px;">${r.toolId}</strong>
                    <span style="color:var(--text-white-4);font-size:11px;margin-left:4px;">${r.status}</span>
                  </div>`
                ).join('')}
              </div>
            </div>
            <div class="hist-drawer-section">
              <h4>Final Output</h4>
              <div class="hist-drawer-output">${escapeHtml(run.finalResult || 'No output').replace(/\n/g, '<br>')}</div>
            </div>
          </div>
        </td>
      </tr>`;
  });

  html += '</tbody></table>';
  container.innerHTML = html;
}

function toggleHistoryDrawer(idx) {
  const drawer = $(`#drawer-${idx}`);
  if (drawer) drawer.classList.toggle('open');
}

function escapeHtml(text) {
  const div = document.createElement('div');
  div.textContent = text;
  return div.innerHTML;
}
