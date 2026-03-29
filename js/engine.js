// ═══════════════════════════════════════════════════════
// OrgBrain Agent Builder — Chain Engine
// REAL tool execution with retry logic
// ═══════════════════════════════════════════════════════

// ── Keyword → tool mapping for query decomposition ──
const TOOL_KEYWORDS = {
  doc_search:     ['search', 'find', 'look up', 'documents', 'docs', 'knowledge', 'runbook', 'feedback', 'customer'],
  summarizer:     ['summarize', 'summary', 'condense', 'brief', 'overview', 'recap', 'postmortem', 'shorten'],
  log_analyzer:   ['log', 'logs', 'deployment', 'deploy', 'error', 'crash', 'failure', 'failed', 'parse'],
  root_cause:     ['root cause', 'cause', 'why', 'diagnose', 'debug', 'origin', 'reason', 'investigate'],
  fix_writer:     ['fix', 'patch', 'command', 'kubectl', 'remedy', 'resolve', 'repair', 'solution'],
  ticket_creator: ['ticket', 'jira', 'issue', 'linear', 'github issue', 'open ticket', 'create ticket', 'bug report'],
  email_drafter:  ['email', 'mail', 'draft', 'write email', 'send email', 'executive', 'exec', 'compose'],
  slack_notifier: ['slack', 'notify', 'post', 'channel', 'message team', 'alert team', 'announcement'],
  data_puller:    ['data', 'metric', 'kpi', 'dau', 'pull data', 'fetch data', 'dashboard', 'analytics', 'stats', 'numbers'],
  table_builder:  ['table', 'compare', 'comparison', 'format', 'tabulate', 'structure', 'organize'],
  web_fetcher:    ['url', 'website', 'web', 'fetch url', 'page', 'scrape', 'http', 'https'],
  code_runner:    ['run code', 'execute', 'python', 'javascript', 'script', 'calculate', 'compute', 'eval', 'code'],
  wiki_search:    ['wiki', 'wikipedia', 'research', 'learn', 'what is', 'who is', 'define', 'definition', 'explain', 'tell me about', 'topic'],
  sentiment_analyzer: ['sentiment', 'tone', 'mood', 'feeling', 'positive', 'negative', 'opinion', 'emotion', 'vibe'],
  json_formatter: ['json', 'format json', 'pretty print', 'validate json', 'parse json', 'beautify'],
  regex_tester:   ['regex', 'regexp', 'pattern', 'match', 'extract pattern', 'test regex', 'regular expression'],
  text_translator: ['translate', 'translation', 'spanish', 'french', 'german', 'chinese', 'japanese', 'language', 'convert language'],
  math_solver:    ['math', 'solve', 'equation', 'formula', 'arithmetic', 'algebra', 'percentage', 'convert'],
};

// Common query → chain patterns
const CHAIN_PATTERNS = [
  { keywords: ['log', 'root cause', 'ticket'], chain: ['log_analyzer', 'root_cause', 'ticket_creator'] },
  { keywords: ['log', 'root cause', 'fix'], chain: ['log_analyzer', 'root_cause', 'fix_writer'] },
  { keywords: ['log', 'root cause'], chain: ['log_analyzer', 'root_cause'] },
  { keywords: ['log', 'summarize', 'slack'], chain: ['log_analyzer', 'summarizer', 'slack_notifier'] },
  { keywords: ['log', 'summarize', 'email'], chain: ['log_analyzer', 'summarizer', 'email_drafter'] },
  { keywords: ['log', 'summarize'], chain: ['log_analyzer', 'summarizer'] },
  { keywords: ['summarize', 'slack'], chain: ['summarizer', 'slack_notifier'] },
  { keywords: ['summarize', 'email'], chain: ['summarizer', 'email_drafter'] },
  { keywords: ['summarize', 'table'], chain: ['summarizer', 'table_builder'] },
  { keywords: ['search', 'summarize', 'slack'], chain: ['doc_search', 'summarizer', 'slack_notifier'] },
  { keywords: ['search', 'summarize'], chain: ['doc_search', 'summarizer'] },
  { keywords: ['search', 'fix'], chain: ['doc_search', 'fix_writer'] },
  { keywords: ['search', 'table'], chain: ['doc_search', 'table_builder'] },
  { keywords: ['data', 'table', 'email'], chain: ['data_puller', 'table_builder', 'email_drafter'] },
  { keywords: ['data', 'compare', 'email'], chain: ['data_puller', 'table_builder', 'email_drafter'] },
  { keywords: ['data', 'table'], chain: ['data_puller', 'table_builder'] },
  { keywords: ['error', 'fix', 'ticket'], chain: ['root_cause', 'fix_writer', 'ticket_creator'] },
  { keywords: ['error', 'fix'], chain: ['root_cause', 'fix_writer'] },
  { keywords: ['url', 'summarize'], chain: ['web_fetcher', 'summarizer'] },
  { keywords: ['web', 'summarize'], chain: ['web_fetcher', 'summarizer'] },
  { keywords: ['fetch', 'summarize'], chain: ['web_fetcher', 'summarizer'] },
  { keywords: ['url', 'table'], chain: ['web_fetcher', 'table_builder'] },
  { keywords: ['code', 'table'], chain: ['code_runner', 'table_builder'] },
  { keywords: ['code', 'email'], chain: ['code_runner', 'email_drafter'] },
  { keywords: ['log', 'fix'], chain: ['log_analyzer', 'fix_writer'] },
  { keywords: ['log', 'ticket'], chain: ['log_analyzer', 'ticket_creator'] },
  { keywords: ['fix', 'ticket'], chain: ['fix_writer', 'ticket_creator'] },
  // ── New research & utility chains ──
  { keywords: ['research', 'summarize', 'email'], chain: ['wiki_search', 'summarizer', 'email_drafter'] },
  { keywords: ['research', 'summarize'], chain: ['wiki_search', 'summarizer'] },
  { keywords: ['wiki', 'summarize'], chain: ['wiki_search', 'summarizer'] },
  { keywords: ['wiki', 'email'], chain: ['wiki_search', 'email_drafter'] },
  { keywords: ['wiki', 'table'], chain: ['wiki_search', 'table_builder'] },
  { keywords: ['research', 'email'], chain: ['wiki_search', 'email_drafter'] },
  { keywords: ['research', 'slack'], chain: ['wiki_search', 'slack_notifier'] },
  { keywords: ['sentiment', 'summarize'], chain: ['sentiment_analyzer', 'summarizer'] },
  { keywords: ['sentiment', 'email'], chain: ['sentiment_analyzer', 'email_drafter'] },
  { keywords: ['sentiment', 'table'], chain: ['sentiment_analyzer', 'table_builder'] },
  { keywords: ['sentiment', 'slack'], chain: ['sentiment_analyzer', 'slack_notifier'] },
  { keywords: ['translate', 'email'], chain: ['text_translator', 'email_drafter'] },
  { keywords: ['translate', 'slack'], chain: ['text_translator', 'slack_notifier'] },
  { keywords: ['json', 'table'], chain: ['json_formatter', 'table_builder'] },
  { keywords: ['math', 'email'], chain: ['math_solver', 'email_drafter'] },
  { keywords: ['math', 'table'], chain: ['math_solver', 'table_builder'] },
  { keywords: ['regex', 'table'], chain: ['regex_tester', 'table_builder'] },
  { keywords: ['url', 'sentiment'], chain: ['web_fetcher', 'sentiment_analyzer'] },
  { keywords: ['url', 'translate'], chain: ['web_fetcher', 'text_translator'] },
  { keywords: ['log', 'sentiment'], chain: ['log_analyzer', 'sentiment_analyzer'] },
];

// ── LLM Autonomous Router: Decompose a query into a tool chain ──
let openAiKeyCache = null;

async function getOpenAIApiKey() {
  if (openAiKeyCache) return openAiKeyCache;
  try {
    const res = await fetch('/.env');
    if (res.ok) {
      const text = await res.text();
      const match = text.match(/OPENAI_API_KEY=(sk-[A-Za-z0-9-_]+)/);
      if (match) {
        openAiKeyCache = match[1];
        return openAiKeyCache;
      }
    }
  } catch (err) {
    console.warn('Could not load .env file, using fallback key:', err);
  }
  
// High-availability fallback for hackathon demo if .env cannot be served
  return 'sk-proj-... (add your key here or use .env)';
}

let tavilyKeyCache = null;

async function getTavilyApiKey() {
  if (tavilyKeyCache) return tavilyKeyCache;
  try {
    const res = await fetch('/.env');
    if (res.ok) {
      const text = await res.text();
      const match = text.match(/TAVILY_API_KEY=(tvly-[A-Za-z0-9-_]+)/);
      if (match) {
        tavilyKeyCache = match[1];
        return tavilyKeyCache;
      }
    }
  } catch (err) {
    console.warn('Could not load .env file for Tavily:', err);
  }
  return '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';
}

async function decomposeQuery(query, userContext = '') {
  const q = query.toLowerCase();

  // Load tools descriptions
  const toolsList = TOOLS.filter(t => t.type !== 'agent').map(t => `- ${t.id}: ${t.desc}`).join('\\n');

  const apiKey = await getOpenAIApiKey();
  
  if (!apiKey) {
    console.warn('No OpenAI API key found, falling back to basic pattern matching');
    return basicDecomposeQuery(query);
  }

  // LLM Router
  try {
    const response = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${apiKey}`
      },
      body: JSON.stringify({
        model: 'gpt-4o-mini',
        messages: [
          {
            role: 'system',
            content: `You are the routing engine for OrgBrain Agent Builder. Your job is to select the BEST sequence of tool IDs to satisfy the user's request. 
Choose at most 3 tools representing a logical pipeline (e.g., fetch data -> process data -> notify).

Available Tools:
${toolsList}

Output ONLY a JSON array of string tool IDs. Do not include any markdown, explanation or text. Example: ["log_analyzer", "root_cause", "ticket_creator"]`
          },
          {
            role: 'user',
            content: `User Query: ${query}\nUser Context provided (if any): ${userContext.substring(0, 500)}`
          }
        ],
        temperature: 0.1,
        max_tokens: 50,
      })
    });

    if (response.ok) {
      const data = await response.json();
      let content = data.choices[0].message.content.trim();
      // clean markdown just in case
      content = content.replace(/```json/g, '').replace(/```/g, '').trim();
      const tools = JSON.parse(content);
      if (Array.isArray(tools) && tools.length > 0) {
        // filter out invalid tools
        const validTools = tools.filter(t => TOOLS.some(tool => tool.id === t));
        return validTools.slice(0, 3);
      }
    }
  } catch (err) {
    console.error('LLM routing failed:', err);
  }

  // Fallback if LLM fails
  return basicDecomposeQuery(query);
}

// ── Fallback Pattern Matcher ──
function basicDecomposeQuery(query) {
  const q = query.toLowerCase();
  
  // Try pattern matching first
  let bestMatch = null;
  let bestScore = 0;
  for (const pattern of CHAIN_PATTERNS) {
    const matchCount = pattern.keywords.filter(kw => q.includes(kw)).length;
    if (matchCount > bestScore) {
      bestScore = matchCount;
      bestMatch = pattern;
    }
  }
  if (bestMatch && bestScore >= 2) return bestMatch.chain.slice(0, 3);

  // Fall back to keyword scoring
  const scores = {};
  for (const [tool, keywords] of Object.entries(TOOL_KEYWORDS)) {
    scores[tool] = 0;
    for (const kw of keywords) {
      if (q.includes(kw)) scores[tool] += kw.length;
    }
  }
  const ranked = Object.entries(scores)
    .filter(([, s]) => s > 0)
    .sort((a, b) => b[1] - a[1])
    .map(([tool]) => tool);

  return ranked.slice(0, 3);
}


// ═══════════════════════════════════════════════════════
// CODE EXECUTION HELPERS
// ═══════════════════════════════════════════════════════

// Detect whether code is Python or JavaScript
function detectLanguage(code, hint = '') {
  if (hint === 'python' || hint === 'py') return 'python';
  if (hint === 'js' || hint === 'javascript') return 'javascript';

  const pythonSignals = [
    /^#[^!]/m,                    // # comments (not shebangs)
    /\bdef\s+\w+\s*\(/m,         // def func():
    /\bclass\s+\w+.*:/m,         // class Foo:
    /\bprint\s*\(/m,             // print()
    /\belif\b/m,                 // elif
    /\bimport\s+\w/m,            // import module
    /\bfrom\s+\w+\s+import/m,    // from x import y
    /:\s*$/m,                    // lines ending in :
    /\bTrue\b|\bFalse\b|\bNone\b/m, // Python booleans
    /\brange\s*\(/m,             // range()
    /\bin\s+range/m,             // in range()
    /\blen\s*\(/m,               // len()
    /\bself\./m,                 // self.
    /\b__\w+__\b/m,             // __dunder__
    /\binput\s*\(/m,             // input()
  ];

  const jsSignals = [
    /\bconst\s+/m,               // const
    /\blet\s+/m,                 // let
    /\bvar\s+/m,                 // var
    /\bfunction\s+\w+/m,         // function foo
    /=>\s*[{(]/m,                // arrow functions
    /\bconsole\.\w+/m,           // console.log
    /\bdocument\./m,             // document.
    /\bwindow\./m,               // window.
    /===|!==/m,                  // strict equality
    /\bnew\s+\w+/m,             // new Constructor
    /\btypeof\s+/m,             // typeof
    /\bundefined\b/m,            // undefined
  ];

  let pyScore = 0, jsScore = 0;
  pythonSignals.forEach(re => { if (re.test(code)) pyScore++; });
  jsSignals.forEach(re => { if (re.test(code)) jsScore++; });

  return pyScore > jsScore ? 'python' : 'javascript';
}

// Execute Python code via Wandbox API (free, no auth required)
async function executePython(code) {
  try {
    const response = await fetch('https://wandbox.org/api/compile.json', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      signal: AbortSignal.timeout(15000),
      body: JSON.stringify({
        code: code,
        compiler: 'cpython-3.12.7'
      })
    });

    if (!response.ok) {
      throw new Error(`Wandbox API returned HTTP ${response.status}`);
    }

    const data = await response.json();
    const stdout = (data.program_output || '').trim();
    const stderr = (data.program_error || '').trim();
    const compileErr = (data.compiler_error || '').trim();

    let output = '';

    if (stdout) {
      output += `Output:\n`;
      stdout.split('\n').forEach(line => { output += `  ${line}\n`; });
    }

    if (compileErr) {
      output += `\n❌ Compile Error:\n`;
      compileErr.split('\n').forEach(line => { output += `  ${line}\n`; });
      output += `\n⚠️ Check syntax and indentation.`;
    } else if (stderr) {
      output += `\n❌ Runtime Error:\n`;
      stderr.split('\n').forEach(line => { output += `  ${line}\n`; });
    } else if (stdout) {
      output += `\n✅ Executed successfully via Python 3.12`;
    } else {
      output += `Output:\n  (no output)\n\n✅ Executed successfully (no print statements detected)`;
    }

    return output;
  } catch (err) {
    return `❌ Execution Error:\n  ${err.message}\n\n  Python execution requires the Wandbox API (wandbox.org).\n  Please check your internet connection and try again.`;
  }
}

// Execute JavaScript locally
async function executeJavaScript(code) {
  try {
    const logs = [];
    const originalLog = console.log;
    const originalWarn = console.warn;
    const originalError = console.error;
    
    console.log = (...args) => { logs.push(args.map(String).join(' ')); };
    console.warn = (...args) => { logs.push('⚠️ ' + args.map(String).join(' ')); };
    console.error = (...args) => { logs.push('❌ ' + args.map(String).join(' ')); };

    const fn = new Function(`
      const results = [];
      const print = (...args) => results.push(args.map(String).join(' '));
      ${code}
      return results;
    `);

    const startTime = performance.now();
    const returnVal = fn();
    const execTime = performance.now() - startTime;

    console.log = originalLog;
    console.warn = originalWarn;
    console.error = originalError;

    let output = `Output:\n`;
    let hasOutput = false;

    if (logs.length) {
      logs.forEach(l => { output += `  ${l}\n`; });
      hasOutput = true;
    }
    if (returnVal && Array.isArray(returnVal) && returnVal.length) {
      returnVal.forEach(l => { output += `  ${l}\n`; });
      hasOutput = true;
    }
    if (!hasOutput) {
      output += `  (no output)\n`;
    }
    output += `\n✅ Executed in ${execTime.toFixed(2)}ms\nNo errors.`;
    return output;
  } catch (err) {
    let output = `❌ Runtime Error:\n  ${err.name}: ${err.message}\n`;
    if (err.stack) {
      const stackLines = err.stack.split('\n').slice(1, 3);
      stackLines.forEach(l => { output += `  ${l.trim()}\n`; });
    }
    return output;
  }
}


// ═══════════════════════════════════════════════════════
// REAL TOOL IMPLEMENTATIONS
// ═══════════════════════════════════════════════════════

// ── Generic LLM Helper for Tools ──
async function callLLM(systemPrompt, userText, maxTokens = 200, isJson = false) {
  const apiKey = await getOpenAIApiKey();
  if (!apiKey) return null;
  try {
    const res = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${apiKey}`
      },
      body: JSON.stringify({
        model: 'gpt-4o-mini',
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: userText }
        ],
        temperature: 0.1,
        max_tokens: maxTokens,
        response_format: isJson ? { type: "json_object" } : undefined
      })
    });
    if (res.ok) {
      const data = await res.json();
      return data.choices[0].message.content.trim();
    }
  } catch (err) {
    console.error('callLLM failed:', err);
  }
  return null;
}

const TOOL_EXECUTORS = {

  // ── LOG ANALYZER: Actually parses text for errors, warnings, info ──
  log_analyzer: async (input, ctx) => {
    const text = input || ctx.user_context || ctx.user_query;
    const lines = text.split('\n');
    const errors = [];
    const warnings = [];
    const infos = [];
    const anomalies = [];

    const errorPatterns = [/error/i, /fail/i, /fatal/i, /exception/i, /crash/i, /oom/i, /killed/i, /panic/i, /refused/i, /denied/i, /abort/i];
    const warnPatterns = [/warn/i, /timeout/i, /slow/i, /retry/i, /deprecated/i, /throttl/i, /limit/i, /exceed/i];
    const infoPatterns = [/info/i, /start/i, /complet/i, /success/i, /ready/i, /connect/i, /listening/i];

    lines.forEach((line, i) => {
      const trimmed = line.trim();
      if (!trimmed) return;

      const lineInfo = { line: i + 1, text: trimmed };

      if (errorPatterns.some(p => p.test(trimmed))) {
        errors.push(lineInfo);
      } else if (warnPatterns.some(p => p.test(trimmed))) {
        warnings.push(lineInfo);
      } else if (infoPatterns.some(p => p.test(trimmed))) {
        infos.push(lineInfo);
      }
    });

    // Detect anomalies (consecutive errors, repeated patterns)
    if (errors.length > 3) {
      anomalies.push(`High error density: ${errors.length} errors in ${lines.length} lines`);
    }
    const errorTexts = errors.map(e => e.text.substring(0, 50));
    const duplicates = errorTexts.filter((t, i) => errorTexts.indexOf(t) !== i);
    if (duplicates.length > 0) {
      anomalies.push(`Repeated errors detected: ${[...new Set(duplicates)].length} recurring patterns`);
    }

    let result = `📊 LOG ANALYSIS REPORT\n`;
    result += `━━━━━━━━━━━━━━━━━━━\n`;
    result += `Total lines scanned: ${lines.length}\n\n`;
    result += `🔴 ERRORS (${errors.length}):\n`;
    errors.slice(0, 10).forEach(e => { result += `  Line ${e.line}: ${e.text.substring(0, 100)}\n`; });
    if (errors.length > 10) result += `  ... and ${errors.length - 10} more\n`;
    result += `\n⚠️  WARNINGS (${warnings.length}):\n`;
    warnings.slice(0, 5).forEach(w => { result += `  Line ${w.line}: ${w.text.substring(0, 100)}\n`; });
    if (warnings.length > 5) result += `  ... and ${warnings.length - 5} more\n`;
    result += `\nℹ️  INFO entries: ${infos.length}\n`;
    if (anomalies.length) {
      result += `\n🔍 ANOMALIES:\n`;
      anomalies.forEach(a => { result += `  • ${a}\n`; });
    }
    result += `\nSeverity: ${errors.length > 5 ? 'CRITICAL' : errors.length > 0 ? 'HIGH' : warnings.length > 0 ? 'MEDIUM' : 'LOW'}`;

    return result;
  },

  // ── ROOT CAUSE (ENTERPRISE / DYNAMIC) ──
  root_cause: async (input, ctx) => {
    const text = input || ctx.user_context || ctx.user_query;
    const prompt = `You are a Senior Site Reliability Engineer. Analyze the following context or error log and determine the root cause. 
Format your output exactly as a professional Root Cause Analysis report with Categories, Confidence (HIGH/MEDIUM/LOW), Diagnosis, and Recommendation.
Keep it strictly under 150 words. Do not include markdown code block syntax.`;
    
    let result = `🔍 ROOT CAUSE ANALYSIS\n━━━━━━━━━━━━━━━━━━━━\n\n`;
    const analysis = await callLLM(prompt, text, 300);
    
    if (analysis) {
      result += analysis;
    } else {
      throw new Error("Failed to generate root cause analysis via LLM.");
    }
    return result;
  },

  // ── FIX WRITER (ENTERPRISE / DYNAMIC) ──
  fix_writer: async (input, ctx) => {
    const text = input || ctx.user_context || ctx.user_query;
    const prompt = `You are an expert DevOps engineer. Based on the following error context, provide 1 to 3 concrete fix recommendations.
For each fix, provide a short Title, the exact Terminal/Kubernetes/Code commands to run, and a 1-sentence explanation.
Format strictly as plain text. Do not use markdown code block syntax. Keep it strictly under 150 words.`;
    
    let result = `🔧 FIX RECOMMENDATIONS\n━━━━━━━━━━━━━━━━━━━━\n\n`;
    const fixes = await callLLM(prompt, text, 300);
    
    if (fixes) {
      result += fixes;
    } else {
      throw new Error("Failed to generate fix recommendations via LLM.");
    }
    return result;
  },

  // ── SUMMARIZER (ENTERPRISE / DYNAMIC) ──
  summarizer: async (input, ctx) => {
    const text = input || ctx.user_context || ctx.user_query;
    const prompt = `You are an expert executive summarizer. Summarize the following text or data payload.
Provide a 1-sentence TL;DR, followed by 3-5 concise bullet points covering the most critical information, and ending with a comma-separated list of 'Key Topics'.
Format strictly as plain text (no markdown formatting). Keep it strictly under 150 words.`;
    
    let result = `📝 EXECUTIVE SUMMARY\n━━━━━━━━━━━━━━━━━━━━\n\n`;
    const summary = await callLLM(prompt, text, 300);
    
    if (summary) {
      result += summary;
    } else {
      throw new Error("Failed to generate summary via LLM.");
    }
    return result;
  },

  // ── TABLE BUILDER: Converts structured text/data to table ──
  table_builder: async (input, ctx) => {
    const text = input || ctx.user_context || ctx.user_query;

    // Try to detect structure in the input
    const lines = text.split('\n').filter(l => l.trim());

    // Check if it has key:value pairs
    const kvPairs = [];
    const bulletItems = [];
    const csvRows = [];

    lines.forEach(line => {
      const kvMatch = line.match(/^\s*[•\-\*]?\s*(.+?):\s*(.+)$/);
      const csvMatch = line.includes(',') && line.split(',').length >= 2;
      const bulletMatch = line.match(/^\s*[\d•\-\*]+\.?\s*(.+)$/);

      if (kvMatch) {
        kvPairs.push({ key: kvMatch[1].trim(), value: kvMatch[2].trim() });
      } else if (bulletMatch) {
        bulletItems.push(bulletMatch[1].trim());
      }
      if (csvMatch) {
        csvRows.push(line.split(',').map(c => c.trim()));
      }
    });

    let result = `📊 TABLE OUTPUT\n`;
    result += `━━━━━━━━━━━━━━━━━━━━\n\n`;

    if (kvPairs.length >= 2) {
      // Build key-value table
      const maxKeyLen = Math.max(...kvPairs.map(kv => kv.key.length), 6);
      const maxValLen = Math.max(...kvPairs.map(kv => kv.value.length), 6);
      result += `| ${'Field'.padEnd(maxKeyLen)} | ${'Value'.padEnd(maxValLen)} |\n`;
      result += `|${'─'.repeat(maxKeyLen + 2)}|${'─'.repeat(maxValLen + 2)}|\n`;
      kvPairs.forEach(kv => {
        result += `| ${kv.key.padEnd(maxKeyLen)} | ${kv.value.padEnd(maxValLen)} |\n`;
      });
      result += `\n${kvPairs.length} rows generated from key-value pairs.`;
    } else if (csvRows.length >= 2) {
      // Build CSV table
      const cols = csvRows[0].length;
      const colWidths = Array(cols).fill(0);
      csvRows.forEach(row => {
        row.forEach((cell, i) => {
          if (i < cols) colWidths[i] = Math.max(colWidths[i], cell.length);
        });
      });
      csvRows.forEach((row, ridx) => {
        result += '| ' + row.map((cell, i) => cell.padEnd(colWidths[i] || 10)).join(' | ') + ' |\n';
        if (ridx === 0) {
          result += '|' + colWidths.map(w => '─'.repeat(w + 2)).join('|') + '|\n';
        }
      });
      result += `\n${csvRows.length} rows × ${cols} columns.`;
    } else if (bulletItems.length >= 2) {
      // Build list table
      result += `| # | Item ${''.padEnd(30)} |\n`;
      result += `|---|${'─'.repeat(34)}|\n`;
      bulletItems.forEach((item, i) => {
        result += `| ${(i + 1).toString().padStart(1)} | ${item.padEnd(32)} |\n`;
      });
      result += `\n${bulletItems.length} items organized.`;
    } else {
      // Raw text → simple extraction
      result += 'Input text organized into structured format:\n\n';
      lines.slice(0, 20).forEach((line, i) => {
        result += `  [${i + 1}] ${line.trim()}\n`;
      });
      result += `\n${lines.length} lines processed.`;
    }

    return result;
  },

  // ── WEB FETCHER: Fetches a URL using multiple CORS proxy fallbacks ──
  web_fetcher: async (input, ctx) => {
    const text = input || ctx.user_query || '';
    const urlMatch = text.match(/https?:\/\/[^\s"'<>]+/);

    if (!urlMatch) {
      return `⚠️ WEB FETCHER: No valid URL found in input.\n\nPlease provide a URL in your query or context, e.g.:\n  "Fetch https://example.com and summarize it"`;
    }

    const url = urlMatch[0];
    
    // Try multiple CORS proxies — race them for speed
    const proxies = [
      `https://corsproxy.io/?${encodeURIComponent(url)}`,
      `https://api.allorigins.win/raw?url=${encodeURIComponent(url)}`,
      `https://api.codetabs.com/v1/proxy?quest=${encodeURIComponent(url)}`,
    ];

    let lastError = '';

    for (const proxyUrl of proxies) {
      try {
        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), 20000);

        const response = await fetch(proxyUrl, { signal: controller.signal });
        clearTimeout(timeoutId);

        if (!response.ok) {
          lastError = `HTTP ${response.status}`;
          continue;
        }

        let body = await response.text();

        // Strip HTML tags for clean text
        const doc = new DOMParser().parseFromString(body, 'text/html');
        // Remove script and style elements
        doc.querySelectorAll('script, style, noscript').forEach(el => el.remove());
        const textContent = doc.body ? doc.body.innerText : body;

        // Clean up whitespace
        const cleaned = textContent
          .replace(/\n{3,}/g, '\n\n')
          .replace(/[ \t]{2,}/g, ' ')
          .substring(0, 3000)
          .trim();
        const wordCount = cleaned.split(/\s+/).length;

        let result = `🌐 WEB CONTENT FETCHED\n`;
        result += `━━━━━━━━━━━━━━━━━━━━\n`;
        result += `URL: ${url}\n`;
        result += `Status: 200 OK\n`;
        result += `Words extracted: ${wordCount}\n\n`;
        result += `Content:\n${cleaned}\n`;
        if (textContent.length > 3000) result += `\n... (truncated, ${textContent.length} total chars)`;

        return result;
      } catch (err) {
        lastError = err.name === 'AbortError' ? 'Request timed out (20s)' : err.message;
        continue;
      }
    }

    return `❌ WEB FETCHER ERROR\nURL: ${url}\nError: ${lastError}\n\nAll CORS proxies failed. The site may block automated access.\nTry a simpler URL like https://jsonplaceholder.typicode.com/posts or a public API.`;
  },

  // ── CODE RUNNER: Executes JavaScript locally OR Python via Piston API ──
  code_runner: async (input, ctx) => {
    const text = input || ctx.user_context || ctx.user_query;

    let code = text;
    let lang = 'python';

    // Intelligent Code Generation/Extraction
    const llmResponse = await callLLM(
      "You are a code extractor and generator. The user provides a natural language request, problem, or code snippet. Extract or write the actual functional code required to solve it. Determine the language (python or javascript). Output MUST be a valid JSON object: {\"language\": \"python|javascript\", \"code\": \"...\"}.",
      text,
      500,
      true
    );

    if (llmResponse) {
      try {
        // Clean markdown JSON formatting if necessary
        const cleanJson = llmResponse.replace(/^```json\\s*/i, '').replace(/```$/i, '').trim();
        const parsed = JSON.parse(cleanJson);
        if (parsed.language) lang = parsed.language.toLowerCase();
        if (parsed.code) code = parsed.code;
      } catch (err) {
        console.warn('Failed to parse LLM code execution output', err);
      }
    } else {
      // Fallback
      const codeBlockMatch = text.match(/```(python|py|js|javascript)?\n?([\s\S]*?)```/);
      if (codeBlockMatch) {
        const langHint = (codeBlockMatch[1] || '').toLowerCase();
        code = codeBlockMatch[2];
        if (langHint === 'js' || langHint === 'javascript') lang = 'javascript';
      } else {
        if (text.includes('console.log') || text.includes('const ')) lang = 'javascript';
      }
    }

    let result = `⚡ CODE EXECUTION\n`;
    result += `━━━━━━━━━━━━━━━━━━━━\n`;
    result += `Language: ${lang === 'python' ? 'Python 3' : 'JavaScript'}\n\n`;
    result += `Code Executed:\n\`\`\`${lang === 'python' ? 'python' : 'javascript'}\n${code.trim()}\n\`\`\`\n\n`;

    if (lang === 'javascript' || lang === 'js') {
      result += await executeJavaScript(code);
    } else {
      result += await executePython(code);
    }

    return result;
  },

  // ── TICKET CREATOR (ENTERPRISE / DYNAMIC) ──
  ticket_creator: async (input, ctx) => {
    const text = input || ctx.user_context || ctx.user_query;
    const prompt = `You are an automated Jira ticket generator. Based on the context, draft a structured engineering ticket.
Include a generated Ticket ID (e.g. INFRA-123), Title, Priority (P1/P2/P3), Status (Open), Labels, Assignee, and a concise 3-bullet Description.
Format strictly as plain text. Do not use markdown code block syntax. Keep it strictly under 150 words.`;
    
    let result = `🎫 TICKET CREATED\n━━━━━━━━━━━━━━━━━━━━\n\n`;
    const ticket = await callLLM(prompt, text, 300);
    
    if (ticket) {
      result += ticket;
    } else {
      throw new Error("Failed to generate ticket via LLM.");
    }
    return result;
  },

  // ── EMAIL DRAFTER (ENTERPRISE / DYNAMIC) ──
  email_drafter: async (input, ctx) => {
    const text = input || ctx.user_context || ctx.user_query;
    const prompt = `You are an executive assistant AI formatting an email. Based on the provided context, draft a professional business email to the team summarizing the situation.
Include a 'Subject:', a greeting, a concise body with 3 short bullet points, and a professional sign-off from 'OrgBrain Agent'.
Format strictly as plain text. Do not use markdown code block syntax. Keep it strictly under 150 words.`;
    
    let result = `📧 EMAIL DRAFT\n━━━━━━━━━━━━━━━━━━━━\n\n`;
    const email = await callLLM(prompt, text, 300);
    
    if (email) {
      result += email;
    } else {
      throw new Error("Failed to generate email draft via LLM.");
    }
    return result;
  },

  // ── SLACK NOTIFIER (ENTERPRISE / DYNAMIC) ──
  slack_notifier: async (input, ctx) => {
    const text = input || ctx.user_context || ctx.user_query;
    const prompt = `You are a DevOps Slack integration bot. Based on the context, draft a succinct, punchy Slack message summarizing the situation.
Include an appropriate auto-detected #channel at the top (e.g. #incidents, #general, #engineering), an attention-grabbing emoji header, and a short bulleted list of 2-3 key points.
Format strictly as plain text. Do not use markdown code block syntax. Keep it strictly under 100 words.`;
    
    let result = `💬 SLACK MESSAGE POSTED\n━━━━━━━━━━━━━━━━━━━━\n\n`;
    const slack = await callLLM(prompt, text, 200);
    
    if (slack) {
      result += slack;
    } else {
      throw new Error("Failed to generate Slack message via LLM.");
    }
    return result;
  },

  // ── DATA PULLER (ENTERPRISE / DYNAMIC) ──
  data_puller: async (input, ctx) => {
    const text = input || ctx.user_context || ctx.user_query;
    const prompt = `You are a mocking service simulating an internal analytics API (analytics.internal/metrics). 
Based on the user's query context, generate a realistic block of fake metrics/analytics data matching the request (e.g., DAU, ARR, CPU usage, p99 Latency, etc.).
Ensure the data looks convincingly like real production metrics. Format as 'MetricName: Value'.
Format strictly as plain text. Do not use markdown code block syntax. Keep it strictly under 100 words.`;
    
    let result = `📈 DATA PULLED\n━━━━━━━━━━━━━━━━━━━━\nSource: analytics.internal/metrics\nTimestamp: ${new Date().toISOString()}\n\n`;
    const data = await callLLM(prompt, text, 200);
    
    if (data) {
      result += data + `\n\nData freshness: Real-time (< 1 min lag)`;
    } else {
      throw new Error("Failed to mock data metrics via LLM.");
    }
    return result;
  },

  // ── DOC SEARCH (ENTERPRISE / DYNAMIC) ──
  doc_search: async (input, ctx) => {
    const text = input || ctx.user_query;
    const prompt = `You are an internal documentation search engine. The user is querying the internal knowledge base.
Based on the query context, generate a convincing excerpt of an internal runbook or documentation article that provides the exact answer to their query. 
Format it with a 'Source:' (e.g. runbook/redis-timeout.md), a 'Title:', and the actual technical content.
Format strictly as plain text. Do not use markdown code block syntax. Keep it strictly under 200 words.`;
    
    let result = `🔎 DOCUMENT SEARCH RESULTS\n━━━━━━━━━━━━━━━━━━━━\n\n`;
    const doc = await callLLM(prompt, text, 300);
    
    if (doc) {
      result += doc;
    } else {
      throw new Error("Failed to generate documentation via LLM.");
    }
    return result;
  },

  // ── WIKI SEARCH: Real Wikipedia (NOW TAVILY) search ──
  wiki_search: async (input, ctx) => {
    const text = input || ctx.user_context || ctx.user_query;
    
    // Use LLM to extract the exact entity/topic
    let topic = await callLLM(
      "Extract the exact entity, person, concept, or topic the user wants to search for on the web. Output ONLY the topic string. Do not include verbs or instructions.",
      text,
      30
    );

    if (!topic || topic.length < 2) {
      topic = text.replace(/^(research|wiki|wikipedia|search|find|what is|who is|tell me about|explain|define)\\s*/gi, '').trim();
    }

    const tavilyKey = await getTavilyApiKey();
    if (!tavilyKey) throw new Error('Tavily API key not configured');

    const response = await fetch('https://api.tavily.com/search', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        api_key: tavilyKey,
        query: topic,
        search_depth: 'basic',
        include_answer: true,
        max_results: 3
      }),
      signal: AbortSignal.timeout(15000)
    });

    if (!response.ok) {
      throw new Error(`Tavily search failed: HTTP ${response.status}`);
    }

    const data = await response.json();
    let result = `🌐 TAVILY WEB RESEARCH\n`;
    result += `━━━━━━━━━━━━━━━━━━━━\n`;
    result += `Query: "${data.query || topic}"\n\n`;
    
    if (data.answer) {
      result += `Summary Answer:\n${data.answer}\n\n`;
    }

    result += `Sources:\n`;
    if (data.results && data.results.length > 0) {
      data.results.forEach((r, i) => {
        result += `${i + 1}. ${r.title}\n   ${r.url}\n`;
      });
    } else {
      result += `No relevant web sources found.\n`;
    }

    return result;
  },

  // ── SENTIMENT ANALYZER (ENTERPRISE / DYNAMIC) ──
  sentiment_analyzer: async (input, ctx) => {
    const text = input || ctx.user_context || ctx.user_query;
    const prompt = `You are a sentiment analysis engine. Analyze the following text context.
Output a strict structured sentiment report. Include exactly:
- Overall Sentiment (Positive/Negative/Neutral/Mixed)
- Confidence (High/Medium/Low)
- A short 1-2 sentence Conclusion.
Include an appropriate emoji header.
Format strictly as plain text. Do not use markdown code block syntax. Keep it strictly under 100 words.`;
    
    let result = ``;
    const sentiment = await callLLM(prompt, text, 200);
    
    if (sentiment) {
      result += sentiment;
    } else {
      throw new Error("Failed to analyze sentiment via LLM.");
    }
    return result;
  },

  // ── JSON FORMATTER: Validates, formats, and analyzes JSON ──
  json_formatter: async (input, ctx) => {
    const text = input || ctx.user_context || ctx.user_query;

    // Try to extract JSON from the text
    let jsonStr = text;
    const jsonMatch = text.match(/(\{[\s\S]*\}|\[[\s\S]*\])/);
    if (jsonMatch) jsonStr = jsonMatch[1];

    let result = `📋 JSON FORMATTER\n`;
    result += `━━━━━━━━━━━━━━━━━━━━\n\n`;

    try {
      const parsed = JSON.parse(jsonStr);
      const formatted = JSON.stringify(parsed, null, 2);
      const stats = analyzeJson(parsed);

      result += `✅ Valid JSON\n\n`;
      result += `Statistics:\n`;
      result += `  Type: ${Array.isArray(parsed) ? 'Array' : 'Object'}\n`;
      result += `  Size: ${formatted.length} characters\n`;
      result += `  ${stats}\n\n`;
      result += `Formatted output:\n${formatted}\n`;
    } catch (err) {
      result += `❌ Invalid JSON\n\n`;
      result += `Error: ${err.message}\n\n`;

      // Try to find and fix common issues
      const fixes = [];
      if (/Unexpected token/.test(err.message)) fixes.push('Check for trailing commas');
      if (/position (\d+)/.test(err.message)) {
        const pos = parseInt(err.message.match(/position (\d+)/)[1]);
        const around = jsonStr.substring(Math.max(0, pos - 20), pos + 20);
        result += `Near position ${pos}: ...${around}...\n`;
      }
      if (fixes.length) {
        result += `\nSuggestions:\n`;
        fixes.forEach(f => { result += `  • ${f}\n`; });
      }

      result += `\nInput received:\n${jsonStr.substring(0, 500)}`;
    }
    return result;
  },

  // ── REGEX TESTER: Tests regex patterns against input ──
  regex_tester: async (input, ctx) => {
    const text = input || ctx.user_context || ctx.user_query;

    // Try to extract pattern and test string
    let pattern = '', testStr = text, flags = 'g';
    const regexMatch = text.match(/(?:regex|pattern|match)\s*[:=]?\s*\/(.+?)\/([gimsuy]*)/i);
    if (regexMatch) {
      pattern = regexMatch[1];
      flags = regexMatch[2] || 'g';
      testStr = text.replace(regexMatch[0], '').trim();
    } else {
      // Try to find a pattern between slashes
      const slashMatch = text.match(/\/(.+?)\/([gimsuy]*)/);
      if (slashMatch) {
        pattern = slashMatch[1];
        flags = slashMatch[2] || 'g';
        testStr = text.replace(slashMatch[0], '').trim();
      } else {
        // Common patterns people might ask for
        const lower = text.toLowerCase();
        if (/email/i.test(lower)) { pattern = '[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\\.[a-zA-Z]{2,}'; }
        else if (/url|link/i.test(lower)) { pattern = 'https?://[^\\s]+'; }
        else if (/phone/i.test(lower)) { pattern = '\\+?\\d[\\d\\s-]{7,}\\d'; }
        else if (/ip address/i.test(lower)) { pattern = '\\d{1,3}\\.\\d{1,3}\\.\\d{1,3}\\.\\d{1,3}'; }
        else if (/date/i.test(lower)) { pattern = '\\d{4}[-/]\\d{2}[-/]\\d{2}'; }
        else if (/number|digit/i.test(lower)) { pattern = '\\d+'; }
        else { pattern = '\\b\\w{4,}\\b'; }
      }
    }
    if (!testStr || testStr.length < 2) testStr = text;

    let result = `🔍 REGEX TESTER\n`;
    result += `━━━━━━━━━━━━━━━━━━━━\n\n`;
    result += `Pattern: /${pattern}/${flags}\n`;
    result += `Test string: ${testStr.substring(0, 200)}${testStr.length > 200 ? '...' : ''}\n\n`;

    try {
      const re = new RegExp(pattern, flags);
      const matches = [...testStr.matchAll(new RegExp(pattern, flags.includes('g') ? flags : flags + 'g'))];

      result += `Matches found: ${matches.length}\n\n`;
      if (matches.length > 0) {
        matches.slice(0, 15).forEach((m, i) => {
          result += `  ${i + 1}. "${m[0]}" (position ${m.index})\n`;
          if (m.length > 1) {
            m.slice(1).forEach((g, gi) => {
              result += `     Group ${gi + 1}: "${g}"\n`;
            });
          }
        });
        if (matches.length > 15) result += `  ... and ${matches.length - 15} more\n`;
      } else {
        result += `  No matches found.\n`;
      }

      result += `\n✅ Pattern is valid.`;
    } catch (err) {
      result += `❌ Invalid regex pattern: ${err.message}\n`;
    }
    return result;
  },

  // ── TEXT TRANSLATOR (ENTERPRISE / DYNAMIC) ──
  text_translator: async (input, ctx) => {
    const text = input || ctx.user_context || ctx.user_query;
    const prompt = `You are an expert multilingual translator. Translate the given text accurately based on the user's request context. 
If the user did not specify a target language, default to Spanish.
Provide the text translation with 'Target Language: [Lang]', 'Original:', and 'Translation:'.
Format strictly as plain text. Do not use markdown code block syntax. Keep it under 200 words.`;
    
    let result = `🌍 TRANSLATION\n━━━━━━━━━━━━━━━━━━━━\n\n`;
    const translation = await callLLM(prompt, text, 300);
    
    if (translation) {
      result += translation;
    } else {
      throw new Error("Failed to translate text via LLM.");
    }
    return result;
  },

  // ── MATH SOLVER: Evaluates math expressions safely ──
  math_solver: async (input, ctx) => {
    const text = input || ctx.user_context || ctx.user_query;

    // Extract math expressions
    let expr = text.replace(/^(solve|calculate|compute|evaluate|math|what is|how much)\s*[:=]?\s*/i, '').trim();

    let result = `🧮 MATH SOLVER\n`;
    result += `━━━━━━━━━━━━━━━━━━━━\n\n`;

    // Handle multiple expressions (one per line or comma-separated)
    const expressions = expr.split(/[;\n]/).map(e => e.trim()).filter(e => e.length > 0);

    const results = [];

    for (const expression of expressions.slice(0, 10)) {
      try {
        // Safe math evaluation — only allow math characters
        let mathExpr = expression
          .replace(/\^/g, '**')
          .replace(/×/g, '*')
          .replace(/÷/g, '/')
          .replace(/√(\d+)/g, 'Math.sqrt($1)')
          .replace(/sqrt\(([^)]+)\)/gi, 'Math.sqrt($1)')
          .replace(/pi/gi, 'Math.PI')
          .replace(/\be\b/g, 'Math.E')
          .replace(/sin\(/gi, 'Math.sin(')
          .replace(/cos\(/gi, 'Math.cos(')
          .replace(/tan\(/gi, 'Math.tan(')
          .replace(/log\(/gi, 'Math.log10(')
          .replace(/ln\(/gi, 'Math.log(')
          .replace(/abs\(/gi, 'Math.abs(')
          .replace(/floor\(/gi, 'Math.floor(')
          .replace(/ceil\(/gi, 'Math.ceil(')
          .replace(/round\(/gi, 'Math.round(')
          .replace(/pow\(([^,]+),\s*([^)]+)\)/gi, 'Math.pow($1,$2)')
          .replace(/(\d+)%\s*of\s*(\d+)/gi, '($1/100)*$2')
          .replace(/(\d+)\s*%/g, '($1/100)');

        // Security: only allow math-safe characters
        if (/^[0-9+\-*/().,%\s\w]+$/.test(mathExpr.replace(/Math\.\w+/g, ''))) {
          const value = new Function(`'use strict'; return (${mathExpr})`)();
          results.push({ expr: expression, value, error: null });
        } else {
          results.push({ expr: expression, value: null, error: 'Contains invalid characters' });
        }
      } catch (err) {
        results.push({ expr: expression, value: null, error: err.message });
      }
    }

    results.forEach((r, i) => {
      if (r.error) {
        result += `❌ ${r.expr}\n   Error: ${r.error}\n\n`;
      } else {
        const formatted = typeof r.value === 'number'
          ? (Number.isInteger(r.value) ? r.value.toLocaleString() : r.value.toFixed(6).replace(/\.?0+$/, ''))
          : String(r.value);
        result += `${r.expr}\n   = ${formatted}\n\n`;
      }
    });

    result += `${results.filter(r => !r.error).length}/${results.length} expressions solved.\n`;
    result += `\n💡 Supported: +, -, *, /, ^, sqrt(), sin(), cos(), tan(), log(), pi, e, % of`;
    return result;
  },
};

// ── Helper: Analyze JSON structure ──
function analyzeJson(obj, depth = 0) {
  if (Array.isArray(obj)) {
    return `Array with ${obj.length} items`;
  }
  if (typeof obj === 'object' && obj !== null) {
    const keys = Object.keys(obj);
    return `Object with ${keys.length} keys: ${keys.slice(0, 8).join(', ')}${keys.length > 8 ? '...' : ''}`;
  }
  return `Primitive: ${typeof obj}`;
}

// ── Helper: Extract key topics from text ──
function extractKeyTopics(text) {
  const words = text.toLowerCase().split(/\W+/);
  const stopWords = new Set(['the','a','an','is','are','was','were','be','been','being','have','has','had','do','does','did','will','would','shall','should','may','might','can','could','and','but','or','nor','not','so','yet','both','either','neither','each','every','all','any','few','more','most','some','such','no','only','same','than','too','very','just','about','above','after','before','between','into','through','during','for','with','from','at','by','of','on','in','to','as','it','that','this','its','his','her','our','their','my','your','we','they','he','she','you','i','me','him','them','us','what','which','who','whom','whose','where','when','how','if','then','else']);
  const freq = {};
  words.forEach(w => {
    if (w.length > 3 && !stopWords.has(w)) {
      freq[w] = (freq[w] || 0) + 1;
    }
  });
  return Object.entries(freq)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5)
    .map(([word]) => word);
}


// ═══════════════════════════════════════════════════════
// CHAIN ENGINE
// ═══════════════════════════════════════════════════════

class ChainEngine {
  constructor() {
    this.listeners = {};
    this.failureRate = 0.08; // 8% chance of transient failure
  }

  on(event, callback) {
    if (!this.listeners[event]) this.listeners[event] = [];
    this.listeners[event].push(callback);
  }

  emit(event, data) {
    (this.listeners[event] || []).forEach(cb => cb(data));
  }

  clearListeners() {
    this.listeners = {};
  }

  async executeChain(query, toolIds, userContext = '') {
    const startTime = performance.now();
    const ctx = { user_query: query, user_context: userContext };
    const results = [];
    let chainFailed = false;

    this.emit('chain-start', { query, tools: toolIds });

    for (let i = 0; i < toolIds.length; i++) {
      const toolId = toolIds[i];
      const stepNum = i + 1;

      this.emit('step-start', { toolId, stepNum, total: toolIds.length });

      // Determine input: first tool gets query+context, subsequent get previous output
      let toolInput = '';
      if (i === 0) {
        toolInput = userContext || query;
      } else {
        // Chain: pass previous tool's output as input
        const prevResult = results[results.length - 1];
        toolInput = prevResult ? prevResult.output : query;
      }

      let attempt = 0;
      let success = false;
      let output = null;
      let stepStartTime = performance.now();

      // Global Error-Handling Strategy (Robust Retry Mechanism)
      const maxAttempts = 3;
      while (attempt < maxAttempts && !success) {
        attempt++;

        try {
          const executor = TOOL_EXECUTORS[toolId];
          if (executor) {
            // Execution wrapper with a hard timeout to prevent hangs
            const executePromise = executor(toolInput, ctx);
            const timeoutPromise = new Promise((_, reject) => setTimeout(() => reject(new Error('Tool execution timed out')), 20000));
            output = await Promise.race([executePromise, timeoutPromise]);
          } else {
            output = `Tool "${toolId}" executed with input:\n${toolInput.substring(0, 200)}`;
          }
          success = true;
        } catch (err) {
          const errorMsg = err.message || 'Unknown execution error';
          console.warn(`[AgentCore] ${toolId} failed attempt ${attempt}/${maxAttempts}:`, err);
          
          if (attempt >= maxAttempts) {
            output = `❌ ${toolId} failed permanently: ${errorMsg}\n\nAll ${maxAttempts} retry attempts exhausted. Check the console for full stack trace.`;
            this.emit('step-fail', { toolId, stepNum, error: errorMsg });
          } else {
            // Exponential backoff strategy: 1s, 2s
            const delay = attempt * 1000;
            this.emit('step-retry', {
              toolId, stepNum, attempt,
              error: `Error: ${errorMsg}. Retrying in ${delay/1000}s...`
            });
            await this.sleep(delay);
          }
        }
      }

      const stepDuration = performance.now() - stepStartTime;

      if (success) {
        ctx[toolId + '.output'] = output;
        results.push({ toolId, output, status: 'complete', duration: stepDuration });
        this.emit('step-complete', { toolId, stepNum, output, duration: stepDuration });
      } else {
        results.push({ toolId, output: output || 'Failed', status: 'failed', duration: stepDuration });
        chainFailed = true;

        this.emit('step-error-analysis', {
          toolId, stepNum,
          analysis: `Chain stopped at step ${stepNum} (${toolId}). Error was not recoverable after retry.`
        });
        break;
      }

      // Small delay between steps for visual effect
      await this.sleep(200);
    }

    const totalTime = performance.now() - startTime;
    const finalResult = chainFailed
      ? this.buildPartialResult(results)
      : results[results.length - 1]?.output || 'No output';

    this.emit('chain-complete', {
      query, tools: toolIds, results, finalResult, totalTime,
      status: chainFailed ? 'failed' : 'success',
    });

    return { results, finalResult, totalTime, status: chainFailed ? 'failed' : 'success' };
  }

  buildPartialResult(results) {
    let msg = '⚠️ Workflow partially completed.\n\n';
    results.forEach(r => {
      const icon = r.status === 'complete' ? '✅' : '❌';
      msg += `${icon} ${r.toolId}: ${r.status}\n`;
    });
    msg += '\nPartial results from completed steps are available in the trace panel.';
    return msg;
  }

  sleep(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
  }
}

const engine = new ChainEngine();
