/* ResumeIQ — Fluid Spatial Bento & Focus Deck Controller */
(function () {
  'use strict';

  const { SAMPLE_RESUMES, SAMPLE_JDS, SKILL_CATEGORIES } = window.ResumeIQ.data;
  const { extractTextFromFile } = window.ResumeIQ.fileParser;
  const { analyzeResume, parseJobDescription, compareResumeWithJD } = window.ResumeIQ.analyzer;
  const { recommendJobs, buildLearningPath, generateInterviewQuestions, evaluatePracticeAnswer } = window.ResumeIQ.recommender;
  const { radialGauge, horizontalBars, skillDonut, scoreColor } = window.ResumeIQ.charts;
  const aiEnhancer = window.ResumeIQ.aiEnhancer;
  const exporter = window.ResumeIQ.exporter;

  const CAT_MAP = {};
  SKILL_CATEGORIES.forEach(c => { CAT_MAP[c.id] = c; });

  const KEYS = {
    theme: 'resumeiq_theme_v1',
    progress: 'resumeiq_lp_progress_v1',
    bookmarks: 'resumeiq_q_bookmarks_v1',
    answers: 'resumeiq_q_answers_v1',
    lastResume: 'resumeiq_last_resume_v1',
    lastJD: 'resumeiq_last_jd_v1'
  };

  const state = {
    activeView: 'overview',
    resume: null,
    jdText: '',
    jdTitle: '',
    jdCompany: '',
    uploadWarning: null,
    isScanning: false,
    pasteDrawerOpen: false,
    jdDrawerOpen: false,
    jdTableOpen: false,
    comparison: null,
    jobs: [],
    learningPath: null,
    questions: [],
    aiCritique: null,
    aiLoading: false,
    // Interactive focus selections
    skillsSubTab: 'cloud', // 'cloud' | 'audit' | 'bullets'
    skillCatFilter: 'all',
    selectedSkill: null,
    selectedGap: null,
    bulletFilter: 'all',
    jobTrackFilter: 'all',
    jobSearch: '',
    roadmapPhase: 'all',
    // Interview Studio
    interviewMode: 'deck', // 'deck' | 'list'
    deckIndex: 0,
    deckCoachOpen: false,
    qCategoryFilter: 'all',
    qBookmarkedOnly: false,
    expandedQ: new Set(),
    // Persisted
    lpProgress: loadJson(KEYS.progress, {}),
    qBookmarks: loadJson(KEYS.bookmarks, {}),
    qAnswers: loadJson(KEYS.answers, {})
  };

  // ---- Init ----
  function init() {
    applyTheme(localStorage.getItem(KEYS.theme) || 'light');
    bindGlobalChrome();
    bindSpotlightEffect();
    updateAiDot();

    const savedResume = loadJson(KEYS.lastResume, null);
    const savedJD = loadJson(KEYS.lastJD, null);

    if (savedResume?.text) loadResumeText(savedResume.text, savedResume.meta || {}, { silent: true });
    else loadResumeText(SAMPLE_RESUMES[0].text, { fileName: 'Aarav Mehta (Sample)', format: 'SAMPLE' }, { silent: true });

    if (savedJD?.text) applyJD(savedJD.text, savedJD.meta || {}, { silent: true });
    else applyJD(SAMPLE_JDS[0].text, { title: SAMPLE_JDS[0].title, company: SAMPLE_JDS[0].company }, { silent: true });

    renderAll();
    requestAnimationFrame(() => positionDockIndicator());
    window.addEventListener('resize', () => positionDockIndicator());
  }

  function loadJson(k, fb) { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : fb; } catch (_) { return fb; } }
  function saveJson(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (_) {} }
  function esc(s) { return String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }

  function toast(msg, type = 'default') {
    const stack = document.getElementById('toast-stack');
    const el = document.createElement('div');
    el.className = `toast ${type}`;
    el.textContent = msg;
    stack.appendChild(el);
    setTimeout(() => {
      el.style.opacity = '0';
      el.style.transform = 'translateY(8px)';
      el.style.transition = 'all 0.2s ease';
      setTimeout(() => el.remove(), 220);
    }, 2600);
  }

  // ---- Subtle Cursor Spotlight Glow on Bento Cards ----
  function bindSpotlightEffect() {
    document.addEventListener('pointermove', e => {
      const card = e.target.closest?.('.bento');
      if (!card) return;
      const rect = card.getBoundingClientRect();
      card.style.setProperty('--mx', `${e.clientX - rect.left}px`);
      card.style.setProperty('--my', `${e.clientY - rect.top}px`);
    }, { passive: true });
  }

  // ---- Celebratory Minimal Confetti Burst ----
  function fireConfetti(x, y) {
    const canvas = document.getElementById('fx-canvas');
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
    const colors = ['#5B4DF7', '#10B981', '#F59E0B', '#0EA5E9', '#EC4899'];
    const parts = Array.from({ length: 34 }, () => {
      const angle = Math.random() * Math.PI * 2;
      const speed = 3 + Math.random() * 6;
      return {
        x: x ?? canvas.width / 2,
        y: y ?? canvas.height * 0.4,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 3.5,
        size: 4 + Math.random() * 4,
        color: colors[Math.floor(Math.random() * colors.length)],
        life: 1
      };
    });
    const tick = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      let alive = false;
      for (const p of parts) {
        p.x += p.vx;
        p.y += p.vy;
        p.vy += 0.22;
        p.life -= 0.022;
        if (p.life > 0) {
          alive = true;
          ctx.globalAlpha = p.life;
          ctx.fillStyle = p.color;
          ctx.beginPath();
          ctx.roundRect(p.x, p.y, p.size, p.size, 2);
          ctx.fill();
        }
      }
      ctx.globalAlpha = 1;
      if (alive) requestAnimationFrame(tick);
      else ctx.clearRect(0, 0, canvas.width, canvas.height);
    };
    requestAnimationFrame(tick);
  }

  // ---- Smooth Count-Up Helper ----
  function animateCounters(root) {
    root.querySelectorAll('[data-count-to]').forEach(el => {
      const target = Number(el.dataset.countTo) || 0;
      const suffix = el.dataset.suffix || '';
      const start = performance.now();
      const dur = 540;
      const step = now => {
        const t = Math.min(1, (now - start) / dur);
        const eased = 1 - Math.pow(1 - t, 3);
        el.textContent = Math.round(target * eased) + suffix;
        if (t < 1) requestAnimationFrame(step);
      };
      requestAnimationFrame(step);
    });
  }

  // ---- Core Data Pipeline ----
  function loadResumeText(text, meta = {}, opts = {}) {
    if (!text || text.trim().length < 25) {
      toast('Add a few more lines of resume text first.', 'error');
      return;
    }
    state.resume = analyzeResume(text, meta);
    state.aiCritique = null;
    state.questions = [];
    state.selectedSkill = state.resume.skills[0]?.name || null;
    state.deckIndex = 0;
    state.deckCoachOpen = false;
    state.uploadWarning = opts.warning || null;
    saveJson(KEYS.lastResume, { text, meta });
    recomputeDerived();
    if (!opts.silent) toast(`${state.resume.skills.length} skills extracted · ATS ${state.resume.atsAudit.total}`, 'success');
    renderAll();
  }

  function applyJD(text, meta = {}, opts = {}) {
    if (!text || text.trim().length < 20) {
      toast('Paste a job description to match.', 'error');
      return;
    }
    const parsed = parseJobDescription(text, meta);
    state.jdText = text;
    state.jdTitle = parsed.title;
    state.jdCompany = parsed.company;
    state.jdDrawerOpen = false;
    saveJson(KEYS.lastJD, { text, meta: { title: parsed.title, company: parsed.company } });
    recomputeDerived();
    state.selectedGap = state.comparison?.prioritizedGaps[0]?.name || null;
    if (!opts.silent) toast(`Matched "${parsed.title}" · ${state.comparison?.overall ?? 0}%`, 'success');
    renderAll();
  }

  function recomputeDerived() {
    if (!state.resume) return;
    state.jobs = recommendJobs(state.resume);
    state.comparison = state.jdText ? compareResumeWithJD(state.resume, { text: state.jdText, title: state.jdTitle, company: state.jdCompany }) : null;
    state.learningPath = buildLearningPath(state.resume, state.comparison);
    const aiQs = state.questions.filter(q => q.aiGenerated);
    state.questions = [...aiQs, ...generateInterviewQuestions(state.resume, state.comparison)];
    if (!state.selectedSkill && state.resume.skills[0]) state.selectedSkill = state.resume.skills[0].name;
    if (!state.selectedGap && state.comparison?.prioritizedGaps[0]) state.selectedGap = state.comparison.prioritizedGaps[0].name;
  }

  // ---- Navigation & Sliding Indicator ----
  function switchView(viewId) {
    state.activeView = viewId;
    document.querySelectorAll('.dock-item, .mob-item').forEach(btn => {
      btn.classList.toggle('active', btn.dataset.view === viewId);
    });
    document.querySelectorAll('.view').forEach(sec => {
      sec.classList.toggle('active', sec.id === `view-${viewId}`);
    });
    positionDockIndicator();
    window.scrollTo({ top: 0, behavior: 'smooth' });
    const activeEl = document.getElementById(`view-${viewId}`);
    if (activeEl) animateCounters(activeEl);
  }

  function positionDockIndicator() {
    const dock = document.getElementById('nav-dock');
    const indicator = document.getElementById('nav-indicator');
    const active = dock?.querySelector('.dock-item.active');
    if (!dock || !indicator || !active) return;
    indicator.style.width = `${active.offsetWidth}px`;
    indicator.style.transform = `translateX(${active.offsetLeft - 5}px)`;
  }

  function updateChrome() {
    const badge = document.getElementById('dock-match-badge');
    if (badge) badge.textContent = state.comparison ? `${state.comparison.overall}%` : '';
  }

  function applyTheme(theme) {
    document.documentElement.setAttribute('data-theme', theme);
    localStorage.setItem(KEYS.theme, theme);
    const icon = document.getElementById('theme-icon');
    if (icon) {
      icon.innerHTML = theme === 'dark'
        ? '<circle cx="12" cy="12" r="5"/><line x1="12" y1="1" x2="12" y2="3"/><line x1="12" y1="21" x2="12" y2="23"/><line x1="4.22" y1="4.22" x2="5.64" y2="5.64"/><line x1="18.36" y1="18.36" x2="19.78" y2="19.78"/><line x1="1" y1="12" x2="3" y2="12"/><line x1="21" y1="12" x2="23" y2="12"/>'
        : '<path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/>';
    }
  }

  function updateAiDot() {
    const dot = document.getElementById('ai-status-dot');
    if (dot) dot.classList.toggle('live', aiEnhancer.isConfigured());
  }

  // ---- Command Palette (Ctrl+K) ----
  function getCommandItems() {
    const items = [
      { group: 'Navigate', label: 'Home & Upload', hint: 'View', run: () => switchView('overview') },
      { group: 'Navigate', label: 'Skill Profile & ATS', hint: 'View', run: () => switchView('skills') },
      { group: 'Navigate', label: 'JD Match & Skill Gaps', hint: 'View', run: () => switchView('compare') },
      { group: 'Navigate', label: 'Job Recommendations', hint: 'View', run: () => switchView('jobs') },
      { group: 'Navigate', label: 'Learning Path Roadmap', hint: 'View', run: () => switchView('roadmap') },
      { group: 'Navigate', label: 'Interview Focus Deck', hint: 'View', run: () => switchView('interview') },
      { group: 'Actions', label: 'Toggle Light / Dark Theme', hint: 'Theme', run: () => applyTheme(document.documentElement.getAttribute('data-theme') === 'dark' ? 'light' : 'dark') },
      { group: 'Actions', label: 'Export Markdown Report', hint: 'Download', run: () => { exporter.exportMarkdownReport(state); toast('Report exported', 'success'); } },
      { group: 'Actions', label: 'Export Interview Prep Sheet', hint: 'Download', run: () => { exporter.exportInterviewSheet(state.resume, state.questions, state.qAnswers); toast('Prep sheet exported', 'success'); } },
      { group: 'Actions', label: 'Open AI Settings (BYO Key)', hint: 'Config', run: () => openAiModal() },
      ...SAMPLE_RESUMES.map(s => ({ group: 'Sample Resumes', label: s.label, hint: 'Load', run: () => { loadResumeText(s.text, { fileName: s.label.split('—')[0].trim(), format: 'SAMPLE' }); switchView('overview'); } })),
      ...SAMPLE_JDS.map(j => ({ group: 'Sample JDs', label: j.title, hint: 'Match', run: () => { applyJD(j.text, { title: j.title, company: j.company }); switchView('compare'); } }))
    ];
    return items;
  }

  function openCmdPalette() {
    const modal = document.getElementById('cmd-modal');
    const input = document.getElementById('cmd-search');
    modal.classList.add('open');
    input.value = '';
    renderCmdList('');
    setTimeout(() => input.focus(), 30);
  }

  function renderCmdList(query) {
    const q = query.trim().toLowerCase();
    const list = document.getElementById('cmd-list');
    const matched = getCommandItems().filter(i => !q || i.label.toLowerCase().includes(q) || i.group.toLowerCase().includes(q));
    if (!matched.length) {
      list.innerHTML = `<div class="muted small" style="padding:18px;text-align:center;">No matching commands.</div>`;
      return;
    }
    const groups = [...new Set(matched.map(m => m.group))];
    list.innerHTML = groups.map(g => `
      <div class="cmd-group-label">${esc(g)}</div>
      ${matched.filter(m => m.group === g).map(m => {
        const idx = matched.indexOf(m);
        return `<button class="cmd-item" type="button" data-cmd-idx="${idx}"><span>${esc(m.label)}</span><span>${esc(m.hint)}</span></button>`;
      }).join('')}
    `).join('');
    list.querySelectorAll('[data-cmd-idx]').forEach(btn => {
      btn.addEventListener('click', () => {
        document.getElementById('cmd-modal').classList.remove('open');
        matched[Number(btn.dataset.cmdIdx)].run();
      });
    });
  }

  function openAiModal() {
    const cfg = aiEnhancer.loadConfig();
    document.getElementById('ai-provider').value = cfg.provider || 'gemini';
    document.getElementById('ai-model').value = cfg.model || '';
    document.getElementById('ai-key').value = cfg.apiKey || '';
    document.getElementById('ai-modal').classList.add('open');
  }

  function bindGlobalChrome() {
    document.getElementById('brand-home-btn').addEventListener('click', () => switchView('overview'));
    document.querySelectorAll('.dock-item, .mob-item').forEach(btn => {
      btn.addEventListener('click', () => switchView(btn.dataset.view));
    });
    document.getElementById('btn-toggle-theme').addEventListener('click', () => {
      applyTheme(document.documentElement.getAttribute('data-theme') === 'dark' ? 'light' : 'dark');
    });

    // Command palette
    const cmdModal = document.getElementById('cmd-modal');
    document.getElementById('btn-open-cmd').addEventListener('click', openCmdPalette);
    document.getElementById('cmd-search').addEventListener('input', e => renderCmdList(e.target.value));
    cmdModal.addEventListener('click', e => { if (e.target === cmdModal) cmdModal.classList.remove('open'); });

    // AI Modal
    const aiModal = document.getElementById('ai-modal');
    document.getElementById('btn-open-ai').addEventListener('click', openAiModal);
    document.getElementById('btn-close-ai').addEventListener('click', () => aiModal.classList.remove('open'));
    aiModal.addEventListener('click', e => { if (e.target === aiModal) aiModal.classList.remove('open'); });
    document.getElementById('btn-save-ai').addEventListener('click', () => {
      aiEnhancer.saveConfig({
        provider: document.getElementById('ai-provider').value,
        model: document.getElementById('ai-model').value.trim(),
        apiKey: document.getElementById('ai-key').value.trim()
      });
      updateAiDot();
      aiModal.classList.remove('open');
      toast(aiEnhancer.isConfigured() ? 'AI enhancement connected' : 'Using offline NLP engine', 'success');
      renderAll();
    });
    document.getElementById('btn-clear-ai').addEventListener('click', () => {
      aiEnhancer.clearConfig();
      document.getElementById('ai-key').value = '';
      updateAiDot();
      toast('API key cleared');
      renderAll();
    });

    // Export Modal
    const expModal = document.getElementById('export-modal');
    document.getElementById('btn-export-report').addEventListener('click', () => expModal.classList.add('open'));
    document.getElementById('btn-close-export').addEventListener('click', () => expModal.classList.remove('open'));
    expModal.addEventListener('click', e => { if (e.target === expModal) expModal.classList.remove('open'); });
    document.getElementById('exp-md').addEventListener('click', () => { exporter.exportMarkdownReport(state); expModal.classList.remove('open'); toast('Report downloaded', 'success'); });
    document.getElementById('exp-interview').addEventListener('click', () => { exporter.exportInterviewSheet(state.resume, state.questions, state.qAnswers); expModal.classList.remove('open'); toast('Prep sheet downloaded', 'success'); });
    document.getElementById('exp-json').addEventListener('click', () => { exporter.exportJson(state); expModal.classList.remove('open'); toast('JSON downloaded', 'success'); });
    document.getElementById('exp-print').addEventListener('click', () => { expModal.classList.remove('open'); window.print(); });

    // Global Keyboard Shortcuts
    document.addEventListener('keydown', e => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        openCmdPalette();
        return;
      }
      if (e.key === 'Escape') {
        document.querySelectorAll('.modal-overlay.open').forEach(m => m.classList.remove('open'));
        return;
      }
      // Focus Deck shortcuts when on Interview view and not typing
      const tag = document.activeElement?.tagName;
      if (state.activeView === 'interview' && state.interviewMode === 'deck' && tag !== 'INPUT' && tag !== 'TEXTAREA' && tag !== 'SELECT') {
        const deckList = getFilteredQuestions();
        if (!deckList.length) return;
        if (e.key === 'ArrowRight') {
          state.deckIndex = (state.deckIndex + 1) % deckList.length;
          state.deckCoachOpen = false;
          renderInterviewView();
        } else if (e.key === 'ArrowLeft') {
          state.deckIndex = (state.deckIndex - 1 + deckList.length) % deckList.length;
          state.deckCoachOpen = false;
          renderInterviewView();
        } else if (e.key === ' ') {
          e.preventDefault();
          state.deckCoachOpen = !state.deckCoachOpen;
          renderInterviewView();
        } else if (e.key.toLowerCase() === 'b') {
          const cur = deckList[state.deckIndex];
          if (cur) {
            state.qBookmarks[cur.id] = !state.qBookmarks[cur.id];
            saveJson(KEYS.bookmarks, state.qBookmarks);
            toast(state.qBookmarks[cur.id] ? 'Bookmarked question' : 'Removed bookmark');
            renderInterviewView();
          }
        }
      }
    });
  }

  function renderAll() {
    updateChrome();
    renderOverview();
    renderSkillsView();
    renderCompareView();
    renderJobsView();
    renderRoadmapView();
    renderInterviewView();
    positionDockIndicator();
  }

  // ---- VIEW 1: Calm, Modern Bento Home ----
  function renderOverview() {
    const el = document.getElementById('view-overview');
    const r = state.resume;
    const c = state.comparison;
    const topJob = state.jobs[0];
    const lp = state.learningPath;
    const lpDone = lp ? lp.items.filter(i => state.lpProgress[i.id]).length : 0;

    el.innerHTML = `
      <div class="hero-header stagger">
        <div class="eyebrow">
          <span class="pulse"></span>
          <span>${r ? `Active: ${esc(r.contact.name)} · ${r.skills.length} skills indexed` : 'Offline AI-ready · 100% private'}</span>
        </div>
        <h1 class="display-title">Turn any resume into a <span class="gradient-ink">career roadmap.</span></h1>
        <p class="hero-sub">Drop a file, match a role, pinpoint skill gaps, and rehearse tailored interview questions — all in one quiet, focused workspace.</p>
      </div>

      <div class="bento-grid-hero stagger">
        <div class="bento">
          <div class="dropzone ${state.isScanning ? 'scanning' : ''}" id="resume-dropzone" role="button" tabindex="0">
            <input type="file" id="resume-file-input" accept=".pdf,.docx,.txt,.md,.rtf" hidden />
            <div class="dz-orb">
              <svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" y1="3" x2="12" y2="15"/></svg>
            </div>
            <h3>${state.isScanning ? 'Scanning resume…' : 'Drop PDF, DOCX, or TXT resume'}</h3>
            <p>Parsed privately in your browser · Instant skill extraction</p>
          </div>

          ${state.uploadWarning ? `<div class="banner warn"><span>⚠️</span><div>${esc(state.uploadWarning)}</div></div>` : ''}

          <div class="inline-pills">
            <span class="small muted" style="font-weight:600;margin-right:2px;">Samples:</span>
            ${SAMPLE_RESUMES.map(s => `<button type="button" class="chip-btn ${r?.fileName?.includes(s.label.split('—')[0].trim()) ? 'active' : ''}" data-sample-res="${s.id}">${esc(s.label.split('—')[0].trim())}</button>`).join('')}
            <button type="button" class="chip-btn" id="btn-toggle-paste" style="margin-left:auto;">${state.pasteDrawerOpen ? 'Hide editor' : 'Paste text'}</button>
          </div>

          <div class="drawer-body ${state.pasteDrawerOpen ? 'open' : ''}" id="paste-drawer">
            <textarea id="resume-textarea" class="input" rows="7" placeholder="Paste your resume text here...">${r ? esc(r.rawText) : ''}</textarea>
            <div class="flex-between" style="margin-top:10px;">
              <span class="small muted">${r ? `${r.wordCount} words` : ''}</span>
              <button class="btn btn-primary btn-sm" id="btn-analyze-paste" type="button">Analyze text</button>
            </div>
          </div>
        </div>

        <div class="bento" style="display:flex;flex-direction:column;justify-content:space-between;">
          ${r ? `
            <div class="flex-between">
              <div>
                <div class="small muted" style="font-weight:650;text-transform:uppercase;letter-spacing:0.05em;">Resume Health</div>
                <h2 style="margin:4px 0 0;font-size:22px;letter-spacing:-0.025em;">${esc(r.contact.name)}</h2>
                <div class="small muted">${esc(r.seniority)} · ~${r.yearsExp} yrs · ${r.skills.length} skills</div>
              </div>
              <span class="tag good">Grade ${r.atsAudit.grade}</span>
            </div>

            <div style="display:flex;align-items:center;gap:22px;margin:22px 0;flex-wrap:wrap;">
              ${radialGauge(r.atsAudit.total, { size: 124, stroke: 10, sublabel: 'ATS Score' })}
              <div style="flex:1;min-width:140px;display:flex;flex-direction:column;gap:10px;">
                <div class="flex-between"><span class="small muted">Quantified bullets</span><strong class="mono">${r.atsAudit.metricCount}/${r.bullets.length}</strong></div>
                <div class="flex-between"><span class="small muted">Action verbs</span><strong class="mono">${r.atsAudit.verbCount}/${r.bullets.length}</strong></div>
                <div class="flex-between"><span class="small muted">Skill domains</span><strong class="mono">${r.categoryBreakdown.length}</strong></div>
              </div>
            </div>

            <div class="flex-row">
              <button class="btn btn-primary" data-goto="compare" style="flex:1;">Match a Job →</button>
              <button class="btn btn-ghost" data-goto="skills">Inspect</button>
            </div>
          ` : ''}
        </div>
      </div>

      ${r ? `
      <div class="bento-grid-3 mt-18 stagger">
        <div class="bento clickable" data-goto="compare">
          <div class="launch-top">
            <div class="launch-icon emerald">
              <svg viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round"><circle cx="12" cy="12" r="9"/><path d="m9 12 2 2 4-4"/></svg>
            </div>
            <span class="launch-arrow">↗</span>
          </div>
          <div class="launch-big" style="color:${c ? scoreColor(c.overall) : 'inherit'};" data-count-to="${c ? c.overall : 0}" data-suffix="%">${c ? c.overall + '%' : '—'}</div>
          <div class="launch-label">JD Match Score</div>
          <div class="launch-meta">${c ? `${c.missingRequired.length} critical gaps · ${esc(c.jd.title.split('(')[0].trim())}` : 'Compare against any role'}</div>
        </div>

        <div class="bento clickable" data-goto="jobs">
          <div class="launch-top">
            <div class="launch-icon violet">
              <svg viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round"><rect x="3" y="7" width="18" height="13" rx="2"/><path d="M16 7V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v2"/></svg>
            </div>
            <span class="launch-arrow">↗</span>
          </div>
          <div class="launch-big" data-count-to="${topJob ? topJob.score : 0}" data-suffix="%">${topJob ? topJob.score + '%' : '—'}</div>
          <div class="launch-label">Top Career Fit</div>
          <div class="launch-meta">${topJob ? `${esc(topJob.title)} · ${esc(topJob.salary)}` : '14 roles scored live'}</div>
        </div>

        <div class="bento clickable" data-goto="interview">
          <div class="launch-top">
            <div class="launch-icon amber">
              <svg viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg>
            </div>
            <span class="launch-arrow">↗</span>
          </div>
          <div class="launch-big" data-count-to="${state.questions.length}">${state.questions.length}</div>
          <div class="launch-label">Interview Deck</div>
          <div class="launch-meta">Roadmap: ${lpDone}/${lp?.items.length || 0} done · Press space to coach</div>
        </div>
      </div>` : ''}
    `;

    el.querySelectorAll('[data-goto]').forEach(node => node.addEventListener('click', () => switchView(node.dataset.goto)));

    const dz = el.querySelector('#resume-dropzone');
    const fi = el.querySelector('#resume-file-input');
    const handleFile = async file => {
      if (!file) return;
      state.isScanning = true;
      renderOverview();
      try {
        const res = await extractTextFromFile(file);
        await new Promise(ok => setTimeout(ok, 450)); // crisp perceived scan feedback
        state.isScanning = false;
        if (!res.text.trim()) {
          state.uploadWarning = res.warning || 'Could not read text from this file.';
          renderOverview();
          return;
        }
        loadResumeText(res.text, { fileName: res.fileName, format: res.format }, { warning: res.warning });
      } catch (err) {
        state.isScanning = false;
        toast(err.message || 'Upload failed', 'error');
        renderOverview();
      }
    };
    dz.addEventListener('click', () => fi.click());
    dz.addEventListener('dragover', e => { e.preventDefault(); dz.classList.add('dragover'); });
    dz.addEventListener('dragleave', () => dz.classList.remove('dragover'));
    dz.addEventListener('drop', e => { e.preventDefault(); dz.classList.remove('dragover'); handleFile(e.dataTransfer.files[0]); });
    fi.addEventListener('change', e => handleFile(e.target.files[0]));

    el.querySelectorAll('[data-sample-res]').forEach(btn => btn.addEventListener('click', () => {
      const s = SAMPLE_RESUMES.find(x => x.id === btn.dataset.sampleRes);
      if (s) loadResumeText(s.text, { fileName: s.label.split('—')[0].trim(), format: 'SAMPLE' });
    }));
    el.querySelector('#btn-toggle-paste').addEventListener('click', () => {
      state.pasteDrawerOpen = !state.pasteDrawerOpen;
      renderOverview();
    });
    const pasteBtn = el.querySelector('#btn-analyze-paste');
    if (pasteBtn) pasteBtn.addEventListener('click', () => {
      state.pasteDrawerOpen = false;
      loadResumeText(el.querySelector('#resume-textarea').value, { fileName: 'Pasted Resume', format: 'TEXT' });
    });
  }

  // ---- VIEW 2: Skill Cloud, Peek & Clean Tabs ----
  function renderSkillsView() {
    const el = document.getElementById('view-skills');
    const r = state.resume;
    if (!r) return;

    const visibleSkills = r.skills.filter(s => state.skillCatFilter === 'all' || s.category === state.skillCatFilter);
    const activeSkillObj = r.skillMap[state.selectedSkill] || visibleSkills[0];
    const filteredBullets = r.bullets.filter(b =>
      state.bulletFilter === 'all' ? true :
      state.bulletFilter === 'strong' ? (b.hasMetric && b.hasActionVerb) :
      !(b.hasMetric && b.hasActionVerb)
    );

    el.innerHTML = `
      <div class="view-head stagger">
        <div>
          <h1>Skill Profile</h1>
          <p>${r.skills.length} skills extracted across ${r.categoryBreakdown.length} domains · ATS Grade ${r.atsAudit.grade}</p>
        </div>
        <div class="seg-control">
          <button class="seg-btn ${state.skillsSubTab === 'cloud' ? 'active' : ''}" data-stab="cloud" type="button">Skill Cloud</button>
          <button class="seg-btn ${state.skillsSubTab === 'audit' ? 'active' : ''}" data-stab="audit" type="button">ATS Audit</button>
          <button class="seg-btn ${state.skillsSubTab === 'bullets' ? 'active' : ''}" data-stab="bullets" type="button">Bullet Polish</button>
        </div>
      </div>

      ${state.skillsSubTab === 'cloud' ? `
        <div class="bento stagger">
          <div class="inline-pills mb-20" style="margin-top:0;">
            <button class="chip-btn ${state.skillCatFilter === 'all' ? 'active' : ''}" data-scat="all">All (${r.skills.length})</button>
            ${r.categoryBreakdown.map(c => `<button class="chip-btn ${state.skillCatFilter === c.id ? 'active' : ''}" data-scat="${c.id}">${esc(c.label)} · ${c.count}</button>`).join('')}
          </div>

          <div class="skill-cloud">
            ${visibleSkills.map(s => {
              const cat = CAT_MAP[s.category] || { color: '#5B4DF7' };
              const sel = activeSkillObj?.name === s.name;
              return `<button type="button" class="s-pill ${sel ? 'selected' : ''}" data-skill-pick="${esc(s.name)}">
                <span class="s-dot" style="background:${cat.color};"></span>
                <span>${esc(s.name)}</span>
                <span class="s-conf">${s.confidence}%</span>
              </button>`;
            }).join('')}
          </div>

          ${activeSkillObj ? `
            <div class="peek-strip">
              <div class="flex-between">
                <div class="flex-row">
                  <strong style="font-size:16px;">${esc(activeSkillObj.name)}</strong>
                  <span class="tag mid">${esc(CAT_MAP[activeSkillObj.category]?.label || '')}</span>
                  <span class="tag neutral">${activeSkillObj.count}× mentioned</span>
                </div>
                <span class="mono" style="font-weight:750;color:${scoreColor(activeSkillObj.confidence)};">${activeSkillObj.confidence}% confidence</span>
              </div>
              <div class="small muted" style="margin-top:6px;">Detected in: <strong>${esc(activeSkillObj.inSections.join(', '))}</strong>${activeSkillObj.adjacent?.length ? ` · Adjacent skills: ${esc(activeSkillObj.adjacent.join(', '))}` : ''}</div>
            </div>
          ` : ''}
        </div>
      ` : state.skillsSubTab === 'audit' ? `
        <div class="bento-grid-2 stagger">
          <div class="bento" style="display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;">
            ${radialGauge(r.atsAudit.total, { size: 156, stroke: 12, sublabel: `Grade ${r.atsAudit.grade}` })}
            <h2 style="margin:18px 0 6px;font-size:21px;letter-spacing:-0.02em;">ATS Readiness Score</h2>
            <p class="muted small" style="max-width:300px;margin:0;">Calculated across contact links, section headings, skill clarity, quantified impact, tone, and length.</p>
          </div>
          <div class="bento">
            ${r.atsAudit.checks.map(ch => `
              <div class="audit-item">
                <div class="audit-badge ${ch.status}">${ch.status === 'pass' ? '✓' : ch.status === 'warn' ? '!' : '×'}</div>
                <div style="flex:1;">
                  <div class="flex-between"><strong style="font-size:13.5px;">${esc(ch.label)}</strong><span class="mono small muted">${ch.score}/${ch.max}</span></div>
                  <div class="small muted" style="margin-top:2px;">${esc(ch.detail)}</div>
                </div>
              </div>
            `).join('')}
          </div>
        </div>
      ` : `
        <div class="bento stagger">
          <div class="flex-between mb-14">
            <p class="bento-sub" style="margin:0;">Highlight bullets that combine strong action verbs with concrete numbers.</p>
            <div class="seg-control">
              <button class="seg-btn ${state.bulletFilter === 'all' ? 'active' : ''}" data-bfilt="all">All (${r.bullets.length})</button>
              <button class="seg-btn ${state.bulletFilter === 'weak' ? 'active' : ''}" data-bfilt="weak">Polish</button>
              <button class="seg-btn ${state.bulletFilter === 'strong' ? 'active' : ''}" data-bfilt="strong">Strong</button>
            </div>
          </div>
          ${filteredBullets.map(b => `
            <div class="bullet-row ${b.hasMetric && b.hasActionVerb ? 'strong' : 'weak'}">
              ${esc(b.text)}
              <div class="small muted" style="margin-top:5px;">
                ${b.hasActionVerb ? '✓ Action verb' : '○ Try stronger verb'} · ${b.hasMetric ? '✓ Quantified' : '○ Add metric (%, $, ms)'}
              </div>
            </div>
          `).join('') || `<p class="muted small">No bullets in this filter.</p>`}
        </div>
      `}
    `;

    el.querySelectorAll('[data-stab]').forEach(b => b.addEventListener('click', () => { state.skillsSubTab = b.dataset.stab; renderSkillsView(); }));
    el.querySelectorAll('[data-scat]').forEach(b => b.addEventListener('click', () => { state.skillCatFilter = b.dataset.scat; renderSkillsView(); }));
    el.querySelectorAll('[data-skill-pick]').forEach(b => b.addEventListener('click', () => { state.selectedSkill = b.dataset.skillPick; renderSkillsView(); }));
    el.querySelectorAll('[data-bfilt]').forEach(b => b.addEventListener('click', () => { state.bulletFilter = b.dataset.bfilt; renderSkillsView(); }));
  }

  // ---- VIEW 3: Focused JD Match & Interactive Gap Peek ----
  function renderCompareView() {
    const el = document.getElementById('view-compare');
    const r = state.resume;
    const c = state.comparison;
    if (!r) return;

    const activeGap = c?.prioritizedGaps.find(g => g.name === state.selectedGap) || c?.prioritizedGaps[0];
    const multiRows = SAMPLE_JDS.map(jd => {
      const m = compareResumeWithJD(r, { text: jd.text, title: jd.title, company: jd.company });
      return { ...jd, score: m.overall, miss: m.missingRequired.length };
    }).sort((a, b) => b.score - a.score);

    el.innerHTML = `
      <div class="view-head stagger">
        <div>
          <h1>Job Match</h1>
          <p>${c ? `${esc(c.jd.title)} · ${esc(c.jd.company)}` : 'Pick a preset or paste any job description'}</p>
        </div>
        <div class="flex-row">
          <button class="btn btn-ghost btn-sm" id="btn-toggle-jd-drawer" type="button">${state.jdDrawerOpen ? 'Close JD' : 'Paste / Edit JD'}</button>
          <button class="btn btn-primary btn-sm" data-goto="roadmap">Open Roadmap →</button>
        </div>
      </div>

      <div class="inline-pills mb-20 stagger" style="margin-top:0;">
        ${SAMPLE_JDS.map(jd => `<button class="chip-btn ${state.jdTitle === jd.title ? 'active' : ''}" data-sjd="${jd.id}">${esc(jd.title.split('(')[0].trim())}</button>`).join('')}
      </div>

      <div class="bento mb-20 drawer-body ${state.jdDrawerOpen ? 'open' : ''}">
        <textarea id="jd-textarea" class="input" rows="6" placeholder="Paste any job description...">${esc(state.jdText)}</textarea>
        <div class="flex-between" style="margin-top:12px;">
          <span class="small muted">Required &amp; Preferred sections are parsed automatically</span>
          <button class="btn btn-primary btn-sm" id="btn-run-jd" type="button">Compare now</button>
        </div>
      </div>

      ${c ? `
      <div class="bento-grid-hero stagger">
        <div class="bento" style="display:flex;flex-direction:column;justify-content:center;">
          <div style="display:flex;align-items:center;gap:26px;flex-wrap:wrap;">
            ${radialGauge(c.overall, { size: 152, stroke: 12, sublabel: 'Match' })}
            <div style="flex:1;min-width:200px;">
              <span class="tag ${c.verdict.tone}">${c.verdict.label}</span>
              <h2 style="margin:8px 0 6px;font-size:22px;letter-spacing:-0.025em;">${esc(c.jd.title)}</h2>
              <p class="muted small" style="margin:0 0 8px;">${esc(c.verdict.summary)}</p>
              <div class="small" style="font-weight:560;color:var(--text-2);">${esc(c.expNote)}</div>
            </div>
          </div>
          <div class="mt-24">
            ${horizontalBars([
              { label: 'Required skills', value: c.breakdown.required },
              { label: 'Keyword overlap (TF-IDF)', value: c.breakdown.keywords },
              { label: 'Preferred skills', value: c.breakdown.preferred },
              { label: 'Experience fit', value: c.breakdown.experience }
            ])}
          </div>
        </div>

        <div class="bento" style="display:flex;flex-direction:column;justify-content:center;">
          <h3 class="bento-title mb-14">Skill Coverage</h3>
          ${skillDonut(c.matchedRequired.length, c.missingRequired.length, c.matchedPreferred.length, c.missingPreferred.length)}
        </div>
      </div>

      <div class="bento mt-18 stagger">
        <div class="bento-grid-2">
          <div>
            <div class="small muted" style="font-weight:700;text-transform:uppercase;letter-spacing:0.05em;margin-bottom:10px;">You Have (${c.matchedRequired.length + c.matchedPreferred.length})</div>
            <div class="skill-cloud">
              ${c.matchedRequired.map(s => `<span class="s-pill matched">✓ ${esc(s.name)}</span>`).join('')}
              ${c.matchedPreferred.map(s => `<span class="s-pill matched" style="opacity:0.86;">+ ${esc(s.name)}</span>`).join('')}
            </div>
          </div>
          <div>
            <div class="small muted" style="font-weight:700;text-transform:uppercase;letter-spacing:0.05em;margin-bottom:10px;">Missing — tap to inspect (${c.prioritizedGaps.length})</div>
            <div class="skill-cloud">
              ${c.prioritizedGaps.length ? c.prioritizedGaps.map(g => `
                <button type="button" class="s-pill ${g.tier === 'Critical Gap' ? 'missing' : 'pref-miss'} ${activeGap?.name === g.name ? 'selected' : ''}" data-gap-pick="${esc(g.name)}">
                  ${g.tier === 'Critical Gap' ? '×' : '•'} ${esc(g.name)}
                </button>
              `).join('') : `<span class="tag good">Zero tracked skill gaps 🎉</span>`}
            </div>
          </div>
        </div>

        ${activeGap ? `
          <div class="peek-strip">
            <div class="flex-between">
              <div class="flex-row">
                <strong style="font-size:16px;">${esc(activeGap.name)}</strong>
                <span class="tag ${activeGap.tier === 'Critical Gap' ? 'low' : 'warn'}">${activeGap.tier}</span>
                <span class="tag neutral">~${activeGap.hours || 20} hrs</span>
              </div>
              ${activeGap.resource ? `<a href="${esc(activeGap.resource.url)}" target="_blank" rel="noopener">Start: ${esc(activeGap.resource.title)} ↗</a>` : ''}
            </div>
            ${activeGap.snippet ? `<div class="peek-quote">"${esc(activeGap.snippet)}"</div>` : ''}
            ${activeGap.transferable?.length ? `<div class="small muted">↗ Faster ramp using your existing <strong>${esc(activeGap.transferable.join(', '))}</strong> experience.</div>` : ''}
          </div>
        ` : ''}
      </div>

      <div class="mt-18 stagger" style="text-align:center;">
        <button class="chip-btn" id="btn-toggle-jd-table" type="button">${state.jdTableOpen ? 'Hide preset comparison' : 'Compare across all sample roles ↓'}</button>
      </div>
      <div class="bento mt-18 drawer-body ${state.jdTableOpen ? 'open' : ''}">
        <table class="clean-table">
          <thead><tr><th>Role</th><th>Match</th><th>Critical gaps</th><th></th></tr></thead>
          <tbody>
            ${multiRows.map(row => `
              <tr>
                <td><strong>${esc(row.title)}</strong> <span class="muted small">· ${esc(row.company)}</span></td>
                <td><span class="mono" style="font-weight:750;color:${scoreColor(row.score)};">${row.score}%</span></td>
                <td class="muted">${row.miss}</td>
                <td style="text-align:right;"><button class="btn btn-soft btn-sm" data-sjd="${row.id}">Switch</button></td>
              </tr>
            `).join('')}
          </tbody>
        </table>
      </div>
      ` : ''}
    `;

    el.querySelectorAll('[data-goto]').forEach(b => b.addEventListener('click', () => switchView(b.dataset.goto)));
    el.querySelector('#btn-toggle-jd-drawer').addEventListener('click', () => { state.jdDrawerOpen = !state.jdDrawerOpen; renderCompareView(); });
    el.querySelector('#btn-toggle-jd-table')?.addEventListener('click', () => { state.jdTableOpen = !state.jdTableOpen; renderCompareView(); });
    el.querySelector('#btn-run-jd')?.addEventListener('click', () => applyJD(el.querySelector('#jd-textarea').value));
    el.querySelectorAll('[data-sjd]').forEach(b => b.addEventListener('click', () => {
      const jd = SAMPLE_JDS.find(x => x.id === b.dataset.sjd);
      if (jd) applyJD(jd.text, { title: jd.title, company: jd.company });
    }));
    el.querySelectorAll('[data-gap-pick]').forEach(b => b.addEventListener('click', () => {
      state.selectedGap = b.dataset.gapPick;
      renderCompareView();
    }));
  }

  // ---- VIEW 4: Editorial 2-Column Job Recommendations ----
  function renderJobsView() {
    const el = document.getElementById('view-jobs');
    if (!state.resume) return;

    const tracks = ['all', ...new Set(state.jobs.map(j => j.track))];
    const q = state.jobSearch.toLowerCase();
    const filtered = state.jobs.filter(j =>
      (state.jobTrackFilter === 'all' || j.track === state.jobTrackFilter) &&
      (!q || j.title.toLowerCase().includes(q) || j.required.some(s => s.toLowerCase().includes(q)))
    );

    el.innerHTML = `
      <div class="view-head stagger">
        <div>
          <h1>Recommended Jobs</h1>
          <p>${state.jobs.length} career paths scored live against your profile</p>
        </div>
        <input id="job-search-input" class="input" style="max-width:240px;border-radius:var(--r-full);padding:8px 16px;" type="search" placeholder="Search role or skill..." value="${esc(state.jobSearch)}" />
      </div>

      <div class="inline-pills mb-20 stagger" style="margin-top:0;">
        ${tracks.map(t => `<button class="chip-btn ${state.jobTrackFilter === t ? 'active' : ''}" data-track="${esc(t)}">${t === 'all' ? 'All tracks' : esc(t)}</button>`).join('')}
      </div>

      <div class="bento-grid-2 stagger">
        ${filtered.map(job => {
          const color = scoreColor(job.score);
          const bg = job.score >= 75 ? 'var(--emerald-soft)' : job.score >= 55 ? 'var(--accent-soft)' : 'var(--amber-soft)';
          return `
            <article class="bento clickable" data-match-job="${job.id}">
              <div class="job-top">
                <div>
                  <h3 class="job-title">${esc(job.title)}</h3>
                  <div class="job-meta">${esc(job.track)} · ${esc(job.level)} · ${esc(job.salary)}</div>
                </div>
                <span class="job-ring" style="color:${color};background:${bg};">${job.score}%</span>
              </div>
              <div class="skill-cloud" style="margin-top:16px;gap:6px;">
                ${job.matchedReq.slice(0, 4).map(s => `<span class="s-pill matched" style="padding:4px 10px;font-size:12px;">✓ ${esc(s)}</span>`).join('')}
                ${job.missingReq.slice(0, 2).map(s => `<span class="s-pill missing" style="padding:4px 10px;font-size:12px;">× ${esc(s)}</span>`).join('')}
              </div>
              <div class="job-foot">
                <span class="small muted">${job.fitLabel}${job.estimatedHoursToClose ? ` · ~${job.estimatedHoursToClose}h to close` : ' · Ready'}</span>
                <span style="font-size:13px;font-weight:650;color:var(--accent-ink);">Match role →</span>
              </div>
            </article>
          `;
        }).join('')}
      </div>
    `;

    el.querySelectorAll('[data-track]').forEach(b => b.addEventListener('click', () => { state.jobTrackFilter = b.dataset.track; renderJobsView(); }));
    el.querySelector('#job-search-input').addEventListener('input', e => {
      state.jobSearch = e.target.value;
      renderJobsView();
      const inp = el.querySelector('#job-search-input');
      inp.focus();
      try { inp.setSelectionRange(inp.value.length, inp.value.length); } catch (_) {}
    });
    el.querySelectorAll('[data-match-job]').forEach(card => card.addEventListener('click', () => {
      const job = state.jobs.find(j => j.id === card.dataset.matchJob);
      if (job) {
        applyJD(job.syntheticJD, { title: job.title, company: `${job.track} Track` });
        switchView('compare');
      }
    }));
  }

  // ---- VIEW 5: Stepper Learning Roadmap with Confetti ----
  function renderRoadmapView() {
    const el = document.getElementById('view-roadmap');
    const lp = state.learningPath;
    if (!state.resume || !lp) return;

    const doneCount = lp.items.filter(i => state.lpProgress[i.id]).length;
    const pct = lp.items.length ? Math.round((doneCount / lp.items.length) * 100) : 100;
    const shownItems = lp.items.filter(i => state.roadmapPhase === 'all' || String(i.phase) === String(state.roadmapPhase));

    el.innerHTML = `
      <div class="view-head stagger">
        <div>
          <h1>Learning Roadmap</h1>
          <p>Built for <strong>${esc(lp.targetTitle)}</strong> · ~${lp.totalHours}h total path</p>
        </div>
        ${doneCount ? `<button class="btn btn-ghost btn-sm" id="btn-reset-lp" type="button">Reset</button>` : ''}
      </div>

      <div class="bento mb-20 stagger">
        <div class="flex-between mb-14">
          <div>
            <strong style="font-size:17px;">${doneCount} of ${lp.items.length} skills complete</strong>
            <div class="small muted">${pct === 100 ? 'All milestones checked off — you are ready to apply!' : 'Tap any square to check off milestones as you learn.'}</div>
          </div>
          <span class="mono" style="font-size:28px;font-weight:780;color:var(--accent);">${pct}%</span>
        </div>
        <div class="progress-track"><div class="progress-fill" style="width:${pct}%;"></div></div>
        <div class="inline-pills" style="margin-top:16px;">
          <button class="chip-btn ${state.roadmapPhase === 'all' ? 'active' : ''}" data-phase="all">All (${lp.items.length})</button>
          ${lp.phases.map(p => `<button class="chip-btn ${String(state.roadmapPhase) === String(p.num) ? 'active' : ''}" data-phase="${p.num}">Phase ${p.num} · ${p.items.length}</button>`).join('')}
        </div>
      </div>

      <div class="stagger">
        ${shownItems.map(item => {
          const done = Boolean(state.lpProgress[item.id]);
          return `
            <div class="lp-card ${done ? 'done' : ''}">
              <button type="button" class="lp-checkbox ${done ? 'checked' : ''}" data-lp-toggle="${item.id}" aria-label="Toggle ${esc(item.skill)}">
                ${done ? '✓' : ''}
              </button>
              <div style="flex:1;min-width:0;">
                <div class="flex-between">
                  <span class="lp-name">${esc(item.skill)}</span>
                  <div class="flex-row">
                    <span class="tag ${item.tier === 'Critical Gap' ? 'low' : 'warn'}">${item.tier === 'Critical Gap' ? 'Critical' : 'Bonus'}</span>
                    <span class="tag neutral">~${item.hours}h</span>
                  </div>
                </div>
                <p class="small" style="margin:6px 0 8px;color:var(--text-2);">${esc(item.milestone)}</p>
                <div class="flex-row small muted">
                  ${item.transferable.length ? `<span>↗ Bridge from ${esc(item.transferable.join(', '))}</span><span>·</span>` : ''}
                  <a href="${esc(item.resource.url)}" target="_blank" rel="noopener">${esc(item.resource.title)} ↗</a>
                </div>
              </div>
            </div>
          `;
        }).join('') || `<div class="banner good">Zero remaining gaps in this phase!</div>`}
      </div>

      <div class="bento mt-18 stagger">
        <div class="small muted" style="font-weight:700;text-transform:uppercase;letter-spacing:0.05em;margin-bottom:6px;">Portfolio Capstone Idea</div>
        <p style="margin:0;color:var(--text-2);">${esc(lp.capstone)}</p>
      </div>
    `;

    el.querySelectorAll('[data-phase]').forEach(b => b.addEventListener('click', () => { state.roadmapPhase = b.dataset.phase; renderRoadmapView(); }));
    el.querySelector('#btn-reset-lp')?.addEventListener('click', () => {
      state.lpProgress = {};
      saveJson(KEYS.progress, {});
      renderRoadmapView();
      toast('Roadmap progress reset');
    });
    el.querySelectorAll('[data-lp-toggle]').forEach(btn => btn.addEventListener('click', e => {
      const id = btn.dataset.lpToggle;
      const next = !state.lpProgress[id];
      state.lpProgress[id] = next;
      saveJson(KEYS.progress, state.lpProgress);
      if (next) {
        const rect = btn.getBoundingClientRect();
        fireConfetti(rect.left + 12, rect.top + 12);
        const nowDone = lp.items.filter(i => state.lpProgress[i.id]).length;
        toast(nowDone === lp.items.length ? '🎉 Roadmap 100% complete!' : 'Milestone checked off', 'success');
      }
      renderRoadmapView();
    }));
  }

  // ---- VIEW 6: Interview Studio — Focus Deck + List Toggle ----
  function getFilteredQuestions() {
    return state.questions.filter(q =>
      (state.qCategoryFilter === 'all' || q.category === state.qCategoryFilter) &&
      (!state.qBookmarkedOnly || state.qBookmarks[q.id])
    );
  }

  function renderInterviewView() {
    const el = document.getElementById('view-interview');
    if (!state.resume) return;

    const list = getFilteredQuestions();
    if (state.deckIndex >= list.length) state.deckIndex = 0;
    const cur = list[state.deckIndex];
    const cats = ['all', 'Technical', 'Projects & Experience', 'Behavioral (STAR)', 'Gap-Bridge', 'System Design'];
    const savedCount = Object.values(state.qBookmarks).filter(Boolean).length;

    el.innerHTML = `
      <div class="view-head stagger">
        <div>
          <h1>Interview Studio</h1>
          <p>${state.questions.length} resume-grounded questions · Use <kbd>←</kbd> <kbd>→</kbd> and <kbd>Space</kbd> in Focus Deck</p>
        </div>
        <div class="flex-row">
          ${aiEnhancer.isConfigured() ? `<button class="btn btn-soft btn-sm" id="btn-ai-qs" ${state.aiLoading ? 'disabled' : ''}>${state.aiLoading ? 'Generating…' : '✦ +5 AI Questions'}</button>` : ''}
          <div class="seg-control">
            <button class="seg-btn ${state.interviewMode === 'deck' ? 'active' : ''}" data-imode="deck">Focus Deck</button>
            <button class="seg-btn ${state.interviewMode === 'list' ? 'active' : ''}" data-imode="list">All List</button>
          </div>
        </div>
      </div>

      <div class="inline-pills mb-20 stagger" style="margin-top:0;">
        ${cats.map(cat => `<button class="chip-btn ${state.qCategoryFilter === cat ? 'active' : ''}" data-qcat="${esc(cat)}">${cat === 'all' ? 'All' : esc(cat.replace(' & Experience', ''))}</button>`).join('')}
        <button class="chip-btn ${state.qBookmarkedOnly ? 'active' : ''}" id="btn-saved-only" style="margin-left:auto;">★ Saved (${savedCount})</button>
      </div>

      ${!list.length ? `<div class="bento" style="text-align:center;padding:44px;">No questions match this filter.</div>` :
        state.interviewMode === 'deck' && cur ? renderDeckHtml(cur, list.length) : renderListHtml(list)
      }
    `;

    el.querySelectorAll('[data-imode]').forEach(b => b.addEventListener('click', () => { state.interviewMode = b.dataset.imode; renderInterviewView(); }));
    el.querySelectorAll('[data-qcat]').forEach(b => b.addEventListener('click', () => { state.qCategoryFilter = b.dataset.qcat; state.deckIndex = 0; state.deckCoachOpen = false; renderInterviewView(); }));
    el.querySelector('#btn-saved-only').addEventListener('click', () => { state.qBookmarkedOnly = !state.qBookmarkedOnly; state.deckIndex = 0; renderInterviewView(); });

    el.querySelector('#btn-ai-qs')?.addEventListener('click', async () => {
      state.aiLoading = true;
      renderInterviewView();
      try {
        const extra = await aiEnhancer.generateTailoredInterviewPack(state.resume, state.comparison);
        state.questions = [...extra, ...state.questions];
        state.deckIndex = 0;
        toast(`Added ${extra.length} AI questions`, 'success');
      } catch (err) {
        toast(err.message || 'AI failed', 'error');
      } finally {
        state.aiLoading = false;
        renderInterviewView();
      }
    });

    // Deck controls
    el.querySelector('#deck-prev')?.addEventListener('click', () => { state.deckIndex = (state.deckIndex - 1 + list.length) % list.length; state.deckCoachOpen = false; renderInterviewView(); });
    el.querySelector('#deck-next')?.addEventListener('click', () => { state.deckIndex = (state.deckIndex + 1) % list.length; state.deckCoachOpen = false; renderInterviewView(); });
    el.querySelector('#deck-coach-btn')?.addEventListener('click', () => { state.deckCoachOpen = !state.deckCoachOpen; renderInterviewView(); });

    el.querySelectorAll('[data-q-save]').forEach(b => b.addEventListener('click', () => {
      const id = b.dataset.qSave;
      state.qBookmarks[id] = !state.qBookmarks[id];
      saveJson(KEYS.bookmarks, state.qBookmarks);
      renderInterviewView();
    }));
    el.querySelectorAll('[data-q-copy]').forEach(b => b.addEventListener('click', async () => {
      const q = state.questions.find(x => x.id === b.dataset.qCopy);
      if (q) { try { await navigator.clipboard.writeText(q.question); toast('Copied question', 'success'); } catch (_) {} }
    }));
    el.querySelectorAll('[data-q-toggle]').forEach(b => b.addEventListener('click', () => {
      const id = b.dataset.qToggle;
      if (state.expandedQ.has(id)) state.expandedQ.delete(id); else state.expandedQ.add(id);
      renderInterviewView();
    }));
    el.querySelectorAll('.q-answer-box').forEach(ta => ta.addEventListener('input', e => {
      const qid = e.target.dataset.qId;
      state.qAnswers[qid] = e.target.value;
      saveJson(KEYS.answers, state.qAnswers);
      const q = state.questions.find(x => x.id === qid);
      const box = el.querySelector(`#rubric-${qid}`);
      if (box) box.innerHTML = renderRubricPills(evaluatePracticeAnswer(e.target.value, q));
    }));
  }

  function renderDeckHtml(cur, total) {
    const saved = Boolean(state.qBookmarks[cur.id]);
    const draft = state.qAnswers[cur.id] || '';
    const ev = evaluatePracticeAnswer(draft, cur);
    const pct = Math.round(((state.deckIndex + 1) / total) * 100);
    return `
      <div class="deck-stage stagger">
        <div class="deck-progress"><div class="deck-progress-fill" style="width:${pct}%;"></div></div>
        <div class="deck-card">
          <div class="flex-between">
            <div class="flex-row">
              ${cur.aiGenerated ? `<span class="tag mid">✦ AI</span>` : ''}
              <span class="tag ${cur.category === 'Gap-Bridge' ? 'warn' : cur.category === 'Behavioral (STAR)' ? 'good' : 'mid'}">${esc(cur.category)}</span>
              <span class="tag neutral">${esc(cur.difficulty)}</span>
              <span class="tag neutral">${esc(cur.skillTag)}</span>
            </div>
            <div class="flex-row">
              <button class="chip-btn ${saved ? 'active' : ''}" data-q-save="${cur.id}" type="button">${saved ? '★ Saved' : '☆ Save'}</button>
              <button class="chip-btn" data-q-copy="${cur.id}" type="button">Copy</button>
            </div>
          </div>

          <h2 class="deck-question">${esc(cur.question)}</h2>

          <div class="flex-row" style="margin-top:auto;">
            <button class="btn ${state.deckCoachOpen ? 'btn-soft' : 'btn-primary'}" id="deck-coach-btn" type="button">
              ${state.deckCoachOpen ? 'Hide Coach & Rubric' : 'Reveal Coach & Practice →'}
            </button>
          </div>

          ${state.deckCoachOpen ? `
            <div class="coach-panel">
              <div class="small"><strong>Strong answers cover:</strong> <span style="color:var(--text-2);">${esc(cur.focus)}</span></div>
              <div class="small" style="margin-top:6px;"><strong>Tip:</strong> <span style="color:var(--text-2);">${esc(cur.starHint)}</span></div>
              <label class="field-label" for="ans-${cur.id}">Draft your spoken answer</label>
              <textarea id="ans-${cur.id}" class="input q-answer-box" data-q-id="${cur.id}" rows="4" placeholder="Write key bullets or your full answer to get live rubric feedback...">${esc(draft)}</textarea>
              <div id="rubric-${cur.id}" style="margin-top:10px;">${renderRubricPills(ev)}</div>
            </div>
          ` : ''}
        </div>

        <div class="deck-controls">
          <button class="btn btn-ghost" id="deck-prev" type="button">← Previous</button>
          <span class="deck-counter">${state.deckIndex + 1} / ${total}</span>
          <button class="btn btn-dark" id="deck-next" type="button">Next →</button>
        </div>
      </div>
    `;
  }

  function renderListHtml(list) {
    return `<div class="stagger">${list.map(q => {
      const open = state.expandedQ.has(q.id);
      const saved = Boolean(state.qBookmarks[q.id]);
      const draft = state.qAnswers[q.id] || '';
      return `
        <article class="q-list-item">
          <div class="flex-between" style="margin-bottom:8px;">
            <div class="flex-row">
              <span class="tag mid">${esc(q.category)}</span>
              <span class="tag neutral">${esc(q.difficulty)}</span>
              <span class="tag neutral">${esc(q.skillTag)}</span>
            </div>
            <div class="flex-row">
              <button class="chip-btn ${saved ? 'active' : ''}" data-q-save="${q.id}" type="button">${saved ? '★' : '☆'}</button>
              <button class="chip-btn" data-q-toggle="${q.id}" type="button">${open ? 'Close' : 'Coach'}</button>
            </div>
          </div>
          <div style="font-size:15.5px;font-weight:650;">${esc(q.question)}</div>
          ${open ? `
            <div class="coach-panel">
              <div class="small"><strong>Focus:</strong> ${esc(q.focus)}</div>
              <div class="small" style="margin-top:4px;"><strong>Tip:</strong> ${esc(q.starHint)}</div>
              <textarea class="input q-answer-box" data-q-id="${q.id}" rows="3" style="margin-top:10px;" placeholder="Draft your answer...">${esc(draft)}</textarea>
              <div id="rubric-${q.id}" style="margin-top:8px;">${renderRubricPills(evaluatePracticeAnswer(draft, q))}</div>
            </div>
          ` : ''}
        </article>
      `;
    }).join('')}</div>`;
  }

  function renderRubricPills(ev) {
    if (!ev.checks.length) return `<span class="small muted">${esc(ev.feedback)}</span>`;
    return `
      <div class="flex-between" style="margin-bottom:8px;">
        <span class="small" style="font-weight:620;">${esc(ev.feedback)}</span>
        <span class="mono small" style="font-weight:750;color:${scoreColor(ev.score)};">${ev.score}% · ${ev.words}w</span>
      </div>
      <div class="flex-row" style="gap:6px;">
        ${ev.checks.map(ch => `<span class="rubric-pill ${ch.pass ? 'ok' : ''}">${ch.pass ? '✓' : '○'} ${esc(ch.label.split(' (')[0])}</span>`).join('')}
      </div>
    `;
  }

  document.addEventListener('DOMContentLoaded', init);
})();
