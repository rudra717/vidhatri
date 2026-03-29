// ═══════════════════════════════════════════════════════
// OrgBrain Agent Builder — Tool Registry
// ═══════════════════════════════════════════════════════

const TOOL_ICONS = {
  doc_search: `<svg viewBox="0 0 24 24"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.35-4.35"/></svg>`,
  summarizer: `<svg viewBox="0 0 24 24"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14,2 14,8 20,8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/></svg>`,
  log_analyzer: `<svg viewBox="0 0 24 24"><path d="M10.29 3.86 1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>`,
  root_cause: `<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg>`,
  fix_writer: `<svg viewBox="0 0 24 24"><polyline points="16 18 22 12 16 6"/><polyline points="8 6 2 12 8 18"/></svg>`,
  ticket_creator: `<svg viewBox="0 0 24 24"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>`,
  email_drafter: `<svg viewBox="0 0 24 24"><path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z"/><polyline points="22,6 12,13 2,6"/></svg>`,
  slack_notifier: `<svg viewBox="0 0 24 24"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg>`,
  data_puller: `<svg viewBox="0 0 24 24"><polyline points="22 12 18 12 15 21 9 3 6 12 2 12"/></svg>`,
  table_builder: `<svg viewBox="0 0 24 24"><rect x="3" y="3" width="18" height="18" rx="2" ry="2"/><line x1="3" y1="9" x2="21" y2="9"/><line x1="9" y1="21" x2="9" y2="9"/></svg>`,
  web_fetcher: `<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="10"/><line x1="2" y1="12" x2="22" y2="12"/><path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"/></svg>`,
  code_runner: `<svg viewBox="0 0 24 24"><polygon points="5 3 19 12 5 21 5 3"/></svg>`,
  wiki_search: `<svg viewBox="0 0 24 24"><path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z"/><path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z"/></svg>`,
  sentiment_analyzer: `<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="10"/><path d="M8 14s1.5 2 4 2 4-2 4-2"/><line x1="9" y1="9" x2="9.01" y2="9"/><line x1="15" y1="9" x2="15.01" y2="9"/></svg>`,
  json_formatter: `<svg viewBox="0 0 24 24"><path d="M8 3H5a2 2 0 0 0-2 2v3m18 0V5a2 2 0 0 0-2-2h-3m0 18h3a2 2 0 0 0 2-2v-3M3 16v3a2 2 0 0 0 2 2h3"/><path d="M12 8v4l2 2"/></svg>`,
  regex_tester: `<svg viewBox="0 0 24 24"><path d="M17 3a2.828 2.828 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5L17 3z"/></svg>`,
  text_translator: `<svg viewBox="0 0 24 24"><path d="M5 8l6 10"/><path d="M4 14h6"/><path d="M2 5h12"/><path d="M7 2v3"/><path d="M22 22l-5-10-5 10"/><path d="M14 18h6"/></svg>`,
  math_solver: `<svg viewBox="0 0 24 24"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>`,
};

const TOOLS = [
  { id: 'doc_search',     name: 'doc_search',     type: 'built-in',  desc: 'Find the most relevant documents for a query from the org\'s knowledge base. Returns top-5 chunks with source.' },
  { id: 'summarizer',     name: 'summarizer',     type: 'built-in',  desc: 'Condense any long text — logs, docs, tickets, emails — into a 3–5 sentence structured brief.' },
  { id: 'log_analyzer',   name: 'log_analyzer',   type: 'built-in',  desc: 'Parse raw log text. Extract errors, warnings, and anomalies. Return structured severity list.' },
  { id: 'root_cause',     name: 'root_cause',     type: 'built-in',  desc: 'Given an error or anomaly description, reason across context to identify the likely origin.' },
  { id: 'fix_writer',     name: 'fix_writer',     type: 'built-in',  desc: 'Turn a root cause description into a concrete fix: kubectl command, SQL query, config patch, or bash script.' },
  { id: 'ticket_creator', name: 'ticket_creator', type: 'connector', desc: 'Format and POST a structured ticket to Jira, Linear, or GitHub Issues from a plain text issue summary.' },
  { id: 'email_drafter',  name: 'email_drafter',  type: 'connector', desc: 'Write a ready-to-send email from a brief intent description. Supports formal, casual, and follow-up tones.' },
  { id: 'slack_notifier', name: 'slack_notifier', type: 'connector', desc: 'Post a formatted message to a Slack channel. Supports plain text, bullet summaries, and code blocks.' },
  { id: 'data_puller',    name: 'data_puller',    type: 'connector', desc: 'Fetch the latest value of a metric, KPI, or dataset from a connected data source (SQL, REST API, CSV).' },
  { id: 'table_builder',  name: 'table_builder',  type: 'built-in',  desc: 'Convert unstructured text or JSON into a clean markdown or HTML comparison table.' },
  { id: 'web_fetcher',    name: 'web_fetcher',    type: 'built-in',  desc: 'Retrieve and clean the text content from a public URL. Useful for pulling in external context.' },
  { id: 'code_runner',    name: 'code_runner',    type: 'advanced',  desc: 'Execute a sandboxed Python or JS snippet. Returns stdout, result value, and error if any.' },
  { id: 'wiki_search',    name: 'wiki_search',    type: 'research',  desc: 'Search Wikipedia for any topic. Returns article summaries, descriptions, and source links.' },
  { id: 'sentiment_analyzer', name: 'sentiment_analyzer', type: 'research', desc: 'Analyze text for positive, negative, or neutral sentiment. Returns score breakdown with keyword evidence.' },
  { id: 'json_formatter', name: 'json_formatter', type: 'advanced',  desc: 'Validate, pretty-print, and analyze JSON data. Detects structural issues and formats output cleanly.' },
  { id: 'regex_tester',   name: 'regex_tester',   type: 'advanced',  desc: 'Test regex patterns against input text. Shows all matches with positions and captured groups.' },
  { id: 'text_translator', name: 'text_translator', type: 'research', desc: 'Translate text between 15+ languages via MyMemory API. Supports Spanish, French, German, Chinese, and more.' },
  { id: 'math_solver',    name: 'math_solver',    type: 'advanced',  desc: 'Evaluate math expressions: arithmetic, trig, percentages, and more. Supports batch solving.' },
];

// Custom tools storage
function getCustomTools() {
  try {
    return JSON.parse(localStorage.getItem('orgbrain_custom_tools') || '[]');
  } catch { return []; }
}

function saveCustomTool(tool) {
  const customs = getCustomTools();
  customs.push({ ...tool, id: tool.name.toLowerCase().replace(/\s+/g, '_'), type: 'custom' });
  localStorage.setItem('orgbrain_custom_tools', JSON.stringify(customs));
}

// ── Custom Agents (saved workflows) ──
function getCustomAgents() {
  try {
    return JSON.parse(localStorage.getItem('orgbrain_custom_agents') || '[]');
  } catch { return []; }
}

function saveCustomAgent(agent) {
  const agents = getCustomAgents();
  const id = agent.name.toLowerCase().replace(/\s+/g, '_');
  // Don't save duplicates
  const existing = agents.findIndex(a => a.id === id);
  if (existing >= 0) {
    agents[existing] = { ...agent, id, type: 'agent' };
  } else {
    agents.push({ ...agent, id, type: 'agent' });
  }
  localStorage.setItem('orgbrain_custom_agents', JSON.stringify(agents));
}

function deleteCustomAgent(agentId) {
  const agents = getCustomAgents().filter(a => a.id !== agentId);
  localStorage.setItem('orgbrain_custom_agents', JSON.stringify(agents));
}

function getAllTools() {
  return [...TOOLS, ...getCustomTools(), ...getCustomAgents()];
}

function getToolIcon(toolId) {
  return TOOL_ICONS[toolId] || `<svg viewBox="0 0 24 24"><rect x="3" y="3" width="18" height="18" rx="2"/><line x1="8" y1="12" x2="16" y2="12"/></svg>`;
}

function getToolBadgeClass(type) {
  const map = { 'built-in': 'badge-builtin', 'connector': 'badge-connector', 'custom': 'badge-custom', 'advanced': 'badge-custom', 'agent': 'badge-agent', 'research': 'badge-research' };
  return map[type] || 'badge-builtin';
}

function getToolBadgeLabel(type) {
  const map = { 'built-in': 'Built-in', 'connector': 'Connector', 'custom': 'Custom', 'advanced': 'Advanced', 'agent': 'Agent', 'research': 'Research' };
  return map[type] || type;
}

function getToolIconClass(type) {
  if (type === 'connector') return 'connector';
  if (type === 'custom' || type === 'advanced') return 'custom';
  if (type === 'agent') return 'agent';
  if (type === 'research') return 'research';
  return 'built-in';
}
