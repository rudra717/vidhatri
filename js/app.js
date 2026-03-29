// ═══════════════════════════════════════════════════════
// OrgBrain Agent Builder — Main App
// Router, event wiring, and screen initialization
// ═══════════════════════════════════════════════════════

let currentChain = [];
let isRunning = false;

// ── Initialize ──
document.addEventListener('DOMContentLoaded', () => {
  initNav();
  initQueryScreen();
  initToolsScreen();
  initHistoryScreen();
  handleRoute();
  window.addEventListener('hashchange', handleRoute);
});

// ── Routing ──
function handleRoute() {
  const hash = window.location.hash.slice(1) || 'query';
  const screenMap = {
    query: 'screen-query',
    execution: 'screen-execution',
    tools: 'screen-tools',
    history: 'screen-history',
  };
  showScreen(screenMap[hash] || 'screen-query');

  if (hash === 'tools') refreshToolsGrid();
  if (hash === 'history') refreshHistory();
}

function navigateTo(screen) {
  window.location.hash = screen;
}

// ── Nav ──
function initNav() {
  $$('.nav-link').forEach(link => {
    link.addEventListener('click', (e) => {
      e.preventDefault();
      navigateTo(link.dataset.screen);
    });
  });
}

// ══════════════════════════════════════════════════
// SCREEN 1 — QUERY INTERFACE
// ══════════════════════════════════════════════════

function initQueryScreen() {
  const input = $('#query-input');
  const context = $('#query-context');
  const pillsContainer = $('#query-pills');
  const runBtn = $('#run-btn');

  // Debounced query decomposition (now uses async LLM router)
  let debounce;
  input.addEventListener('input', () => {
    clearTimeout(debounce);
    debounce = setTimeout(async () => {
      const query = input.value.trim();
      const userContext = context.value.trim();
      
      if (query.length > 5) {
        pillsContainer.innerHTML = '<span style="color:var(--text-white-3); font-size: 13px; display: flex; align-items: center; gap: 6px;"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><path d="M12 16v-4"/><path d="M12 8h.01"/></svg> AI routing...</span>';
        runBtn.disabled = true;
        
        currentChain = await decomposeQuery(query, userContext);
        
        renderQueryPills(pillsContainer, currentChain);
        runBtn.disabled = currentChain.length === 0;
      } else {
        currentChain = [];
        pillsContainer.innerHTML = '';
        runBtn.disabled = true;
      }
    }, 600);
  });

  // Run button
  runBtn.addEventListener('click', () => {
    const query = input.value.trim();
    const userContext = context.value.trim();
    if (!query || currentChain.length === 0 || isRunning) return;
    startExecution(query, currentChain, userContext);
  });

  // Suggested chips — now with data attributes for query + context
  $$('.query-chip').forEach(chip => {
    chip.addEventListener('click', () => {
      const queryText = chip.dataset.query || chip.textContent;
      const contextText = (chip.dataset.context || '').replace(/\\n/g, '\n');

      input.value = queryText;
      if (contextText) {
        context.value = contextText;
      }
      input.dispatchEvent(new Event('input'));
    });
  });

  // Enter key
  input.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && !isRunning && currentChain.length > 0) {
      runBtn.click();
    }
  });
}

// ══════════════════════════════════════════════════
// SCREEN 2 — LIVE EXECUTION
// ══════════════════════════════════════════════════

async function startExecution(query, toolIds, userContext = '') {
  isRunning = true;
  navigateTo('execution');

  // Setup execution UI
  const feedbackWrap = $('#feedback-wrap');
  if (feedbackWrap) feedbackWrap.style.display = 'none';
  const statusBadge = $('#result-status');
  const queryEcho = $('#result-query-echo');
  const resultHeading = $('#result-heading');
  const resultBody = $('#result-body');
  const resultSources = $('#result-sources');
  const traceSteps = $('#trace-steps');
  const traceTiming = $('#trace-timing-val');

  // Reset
  statusBadge.className = 'result-status running';
  statusBadge.innerHTML = '<span class="status-dot"></span>Running';
  queryEcho.textContent = `"${query}"`;
  resultHeading.textContent = 'Processing...';
  resultBody.innerHTML = '<p style="color:var(--text-white-3);">Agents are executing your workflow...</p>';
  resultSources.innerHTML = '';
  traceTiming.textContent = '...';

  renderTraceSteps(traceSteps, toolIds);

  // Live timer
  const startTime = performance.now();
  const timerInterval = setInterval(() => {
    traceTiming.textContent = formatDuration(performance.now() - startTime);
  }, 100);

  // Wire engine events
  engine.clearListeners();

  engine.on('step-start', ({ toolId, stepNum }) => {
    updateTraceStep(stepNum - 1, 'running');
    resultHeading.textContent = `Running ${toolId}...`;
  });

  engine.on('step-complete', ({ toolId, stepNum, output, duration }) => {
    updateTraceStep(stepNum - 1, 'complete', { output, duration });
  });

  engine.on('step-retry', ({ toolId, stepNum, error }) => {
    updateTraceStep(stepNum - 1, 'retrying', { error });
  });

  engine.on('step-fail', ({ toolId, stepNum, error }) => {
    updateTraceStep(stepNum - 1, 'failed', { error });
  });

  engine.on('chain-complete', async ({ results, finalResult, totalTime, status }) => {
    clearInterval(timerInterval);
    traceTiming.textContent = formatDuration(totalTime);

    if (status === 'success') {
      statusBadge.className = 'result-status success';
      statusBadge.innerHTML = '<span class="status-dot"></span>Complete';

      // Generate heading from the last tool
      const lastTool = toolIds[toolIds.length - 1];
      const headingMap = {
        root_cause: 'Root cause identified',
        ticket_creator: 'Ticket created',
        fix_writer: 'Fix generated',
        email_drafter: 'Email drafted',
        slack_notifier: 'Message posted',
        summarizer: 'Summary complete',
        doc_search: 'Documents found',
        table_builder: 'Table generated',
        data_puller: 'Data retrieved',
        log_analyzer: 'Logs analyzed',
        web_fetcher: 'Content fetched',
        code_runner: 'Code executed',
        wiki_search: 'Research complete',
        sentiment_analyzer: 'Sentiment analyzed',
        json_formatter: 'JSON formatted',
        regex_tester: 'Pattern tested',
        text_translator: 'Translation complete',
        math_solver: 'Math solved',
      };
      resultHeading.textContent = headingMap[lastTool] || 'Workflow complete';

      // Stream the final result
      resultBody.innerHTML = '';
      await streamText(resultBody, finalResult, 8);

      // Show sources from results
      const sourceItems = [];
      results.forEach(r => {
        if (r.toolId === 'doc_search') sourceItems.push('📄 Knowledge Base');
        if (r.toolId === 'web_fetcher') sourceItems.push('🌐 Web Fetch');
        if (r.toolId === 'data_puller') sourceItems.push('📈 Analytics');
        if (r.toolId === 'log_analyzer') sourceItems.push('📋 Log Analysis');
        if (r.toolId === 'code_runner') sourceItems.push('⚡ Code Output');
      });
      if (sourceItems.length > 0) {
        resultSources.innerHTML = `
          <div class="result-sources-label">Sources</div>
          ${sourceItems.map(s => `<span class="source-tag">${s}</span>`).join('')}`;
      }
    } else {
      statusBadge.className = 'result-status failed';
      statusBadge.innerHTML = '<span class="status-dot"></span>Partially Failed';
      resultHeading.textContent = 'Workflow encountered an error';
      resultBody.innerHTML = '';
      await streamText(resultBody, finalResult, 8);
    }

    // Save to history
    saveRun({ query, tools: toolIds, status, totalTime, results, finalResult });

    // Auto-save as Custom Agent if unique tool chain
    const saveWrap = $('#save-agent-wrap');
    const saveBtn = $('#save-agent-btn');
    
    if (status === 'success' && toolIds.length >= 1) {
      const existingAgents = getCustomAgents();
      // Check if this exact chain already exists
      const isUnique = !existingAgents.some(agent => 
        agent.chain && agent.chain.length === toolIds.length && 
        agent.chain.every((val, index) => val === toolIds[index])
      );

      if (isUnique) {
        // Auto-save the agent
        let agentName = generateAgentName(query, toolIds);
        
        // Ensure name uniqueness to avoid overwriting different chains
        let idCount = 1;
        let finalName = agentName;
        while (existingAgents.some(a => a.name === finalName)) {
          finalName = `${agentName} v${++idCount}`;
        }

        saveCustomAgent({
          name: finalName,
          desc: `Workflow: ${query.substring(0, 80)}`,
          chain: toolIds,
          originalQuery: query,
        });

        // Show UI feedback that it was auto-saved
        if (saveWrap && saveBtn) {
          saveWrap.style.display = 'flex';
          saveBtn.className = 'save-agent-btn saved';
          saveBtn.textContent = `✅ Auto-saved Agent: ${finalName}`;
          saveBtn.onclick = null; // No action needed since it's already saved
        }
      } else {
        // Hide if not unique (already saved)
        if (saveWrap) saveWrap.style.display = 'none';
      }
    } else if (saveWrap) {
      saveWrap.style.display = 'none';
    }

    // Show Feedback Loop UI
    const feedbackWrap = $('#feedback-wrap');
    if (feedbackWrap) {
      feedbackWrap.style.display = 'block';
      $$('.feedback-btn').forEach(btn => {
        btn.classList.remove('selected');
        btn.onclick = () => {
          $$('.feedback-btn').forEach(b => b.classList.remove('selected'));
          btn.classList.add('selected');
          
          // Save feedback (in a real app this goes to DB/RLHF)
          const rating = btn.dataset.rating; // 'good' or 'bad'
          console.log(`[Feedback] User rated workflow '${query}' as ${rating}`);
          
          // Show thank you
          const msg = $('#feedback-msg');
          if (msg) {
            msg.textContent = 'Feedback recorded for RLHF model tuning. Thanks!';
            msg.style.display = 'block';
            setTimeout(() => { msg.style.display = 'none'; }, 3000);
          }
        };
      });
    }

    isRunning = false;
  });

  // Execute the chain with real context!
  await engine.executeChain(query, toolIds, userContext);
}

// Generate a suggested name from the query/tools
function generateAgentName(query, toolIds) {
  const actionMap = {
    log_analyzer: 'Log',
    root_cause: 'Diagnosis',
    fix_writer: 'Fix',
    ticket_creator: 'Ticketer',
    email_drafter: 'Email',
    slack_notifier: 'Notifier',
    summarizer: 'Summary',
    doc_search: 'Search',
    table_builder: 'Table',
    data_puller: 'Data',
    web_fetcher: 'Web',
    code_runner: 'Code',
    wiki_search: 'Research',
    sentiment_analyzer: 'Sentiment',
    json_formatter: 'JSON',
    regex_tester: 'Regex',
    text_translator: 'Translate',
    math_solver: 'Math',
  };
  const parts = toolIds.map(t => actionMap[t] || t).slice(0, 3);
  return parts.join(' → ') + ' Agent';
}

// ══════════════════════════════════════════════════
// SCREEN 3 — TOOLS LIBRARY
// ══════════════════════════════════════════════════

let currentFilter = 'all';
let currentSearch = '';

function initToolsScreen() {
  $$('.filter-tab').forEach(tab => {
    tab.addEventListener('click', () => {
      currentFilter = tab.dataset.filter;
      $$('.filter-tab').forEach(t => t.classList.remove('active'));
      tab.classList.add('active');
      refreshToolsGrid();
    });
  });

  const search = $('#tools-search');
  if (search) {
    search.addEventListener('input', () => {
      currentSearch = search.value;
      refreshToolsGrid();
    });
  }

  const registerBtn = $('#register-btn');
  if (registerBtn) {
    registerBtn.addEventListener('click', () => {
      $('#modal-overlay').classList.add('active');
    });
  }

  const modalCancel = $('#modal-cancel');
  if (modalCancel) {
    modalCancel.addEventListener('click', () => {
      $('#modal-overlay').classList.remove('active');
    });
  }

  const overlay = $('#modal-overlay');
  if (overlay) {
    overlay.addEventListener('click', (e) => {
      if (e.target === overlay) overlay.classList.remove('active');
    });
  }

  const modalSubmit = $('#modal-submit');
  if (modalSubmit) {
    modalSubmit.addEventListener('click', () => {
      const name = $('#tool-name-input').value.trim();
      const desc = $('#tool-desc-input').value.trim();
      const endpoint = $('#tool-endpoint-input').value.trim();

      if (name && desc) {
        saveCustomTool({ name, desc, endpoint });
        $('#modal-overlay').classList.remove('active');
        $('#tool-name-input').value = '';
        $('#tool-desc-input').value = '';
        $('#tool-endpoint-input').value = '';
        refreshToolsGrid();
      }
    });
  }
}

function refreshToolsGrid() {
  const grid = $('#tools-grid');
  if (grid) {
    renderToolsGrid(grid, getAllTools(), currentFilter, currentSearch);
    // Wire up "Run" buttons on agent cards
    grid.querySelectorAll('.tool-card-run-btn').forEach(btn => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const agentId = btn.dataset.agentId;
        const agents = getCustomAgents();
        const agent = agents.find(a => a.id === agentId);
        if (agent && agent.chain) {
          // Navigate to query screen with pre-filled chain
          const input = $('#query-input');
          const context = $('#query-context');
          if (input) input.value = agent.originalQuery || agent.desc;
          if (context) context.value = '';
          currentChain = agent.chain;
          const pillsContainer = $('#query-pills');
          if (pillsContainer) renderQueryPills(pillsContainer, currentChain);
          const runBtn = $('#run-btn');
          if (runBtn) runBtn.disabled = false;
          navigateTo('query');
        }
      });
    });
  }
}

// ══════════════════════════════════════════════════
// SCREEN 4 — RUN HISTORY
// ══════════════════════════════════════════════════

function initHistoryScreen() {
  refreshHistory();
}

function refreshHistory() {
  const container = $('#history-content');
  if (container) renderHistoryTable(container);
}

window.toggleHistoryDrawer = toggleHistoryDrawer;
