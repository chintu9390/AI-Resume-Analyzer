/* ResumeIQ - Optional BYO-Key AI Enhancement (Gemini / OpenAI) */
(function (global) {
  'use strict';

  const STORAGE_KEY = 'resumeiq_ai_config_v1';

  function loadConfig() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      return raw ? JSON.parse(raw) : { provider: 'gemini', apiKey: '', model: '' };
    } catch (_) {
      return { provider: 'gemini', apiKey: '', model: '' };
    }
  }

  function saveConfig(cfg) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(cfg));
    } catch (_) {}
  }

  function clearConfig() {
    try { localStorage.removeItem(STORAGE_KEY); } catch (_) {}
  }

  function isConfigured() {
    const c = loadConfig();
    return Boolean(c.apiKey && c.apiKey.trim().length >= 10);
  }

  async function callLLM(prompt) {
    const cfg = loadConfig();
    if (!cfg.apiKey) throw new Error('No API key configured.');

    if (cfg.provider === 'openai') {
      const model = cfg.model || 'gpt-4o-mini';
      const res = await fetch('https://api.openai.com/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${cfg.apiKey.trim()}`
        },
        body: JSON.stringify({
          model,
          temperature: 0.4,
          messages: [
            { role: 'system', content: 'You are an expert technical recruiter, career coach, and hiring manager. Respond with crisp, practical JSON only.' },
            { role: 'user', content: prompt }
          ]
        })
      });
      if (!res.ok) {
        const err = await res.text();
        throw new Error(`OpenAI API error (${res.status}): ${err.slice(0, 180)}`);
      }
      const data = await res.json();
      return data.choices?.[0]?.message?.content || '';
    }

    // Default: Google Gemini
    const model = cfg.model || 'gemini-2.5-flash';
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(cfg.apiKey.trim())}`;
    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [{ parts: [{ text: prompt }] }],
        generationConfig: { temperature: 0.4 }
      })
    });
    if (!res.ok) {
      const err = await res.text();
      throw new Error(`Gemini API error (${res.status}): ${err.slice(0, 180)}`);
    }
    const data = await res.json();
    return data.candidates?.[0]?.content?.parts?.[0]?.text || '';
  }

  function extractJson(text) {
    const fenced = text.match(/```(?:json)?\s*([\s\S]*?)```/i);
    const candidate = fenced ? fenced[1].trim() : text.trim();
    const start = candidate.indexOf('{');
    const end = candidate.lastIndexOf('}');
    if (start !== -1 && end > start) {
      return JSON.parse(candidate.slice(start, end + 1));
    }
    return JSON.parse(candidate);
  }

  async function generateTailoredInterviewPack(resume, comparison) {
    const jdBlock = comparison ? `Target Job: ${comparison.jd.title}\nMissing Required Skills: ${comparison.missingRequired.map(s => s.name).join(', ') || 'None'}\nJob Description Excerpt:\n${comparison.jd.rawText.slice(0, 1800)}` : 'No specific job description attached.';
    const prompt = `Generate 5 highly tailored, sharp interview questions strictly grounded in this candidate's resume and target role. Return ONLY valid JSON in the exact format:
{
  "questions": [
    {
      "category": "Technical" | "Projects & Experience" | "Behavioral (STAR)" | "Gap-Bridge" | "System Design",
      "difficulty": "Core" | "Intermediate" | "Senior",
      "skillTag": "short label",
      "question": "specific question quoting/referencing resume details",
      "focus": "what strong answers cover",
      "starHint": "concise coaching tip"
    }
  ]
}

Resume:
${resume.rawText.slice(0, 3200)}

${jdBlock}`;

    const raw = await callLLM(prompt);
    const parsed = extractJson(raw);
    if (!Array.isArray(parsed.questions)) throw new Error('Unexpected AI response format.');
    return parsed.questions.map((q, i) => ({ ...q, id: `ai-q-${Date.now()}-${i}`, aiGenerated: true }));
  }

  async function generateExecutiveCritique(resume, comparison) {
    const prompt = `Analyze this resume${comparison ? ` against the role "${comparison.jd.title}"` : ''}. Return ONLY valid JSON:
{
  "summary": "2-sentence executive assessment",
  "strengths": ["3 specific strengths referencing the resume"],
  "rewrites": [
    { "before": "weak or improvable bullet from resume", "after": "stronger quantified rewrite" }
  ],
  "quickWins": ["3 high-ROI actions before applying"]
}

Resume:
${resume.rawText.slice(0, 3200)}
${comparison ? `\nTarget JD:\n${comparison.jd.rawText.slice(0, 1600)}` : ''}`;

    const raw = await callLLM(prompt);
    return extractJson(raw);
  }

  global.ResumeIQ = global.ResumeIQ || {};
  global.ResumeIQ.aiEnhancer = {
    loadConfig,
    saveConfig,
    clearConfig,
    isConfigured,
    generateTailoredInterviewPack,
    generateExecutiveCritique
  };
})(window);
