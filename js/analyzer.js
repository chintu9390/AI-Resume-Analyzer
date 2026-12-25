/* ResumeIQ - Resume Parser, Skill Extractor, ATS Auditor & JD Matcher */
(function (global) {
  'use strict';

  const { SKILLS_DB, SKILL_CATEGORIES, STRONG_ACTION_VERBS, WEAK_PHRASES, STOPWORDS } = global.ResumeIQ.data;

  // Build safe regex matchers once
  const AMBIGUOUS_CASE_SENSITIVE = new Set(['R', 'Go', 'ts', 'js', 'tf', 'sh', 'ai', 'ml', 'ui', 'ux', 'py']);

  function escapeRegExp(str) {
    return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  }

  function buildTermRegex(term) {
    const escaped = escapeRegExp(term);
    // Use lookarounds that treat letters/digits/underscore as word chars, keeping +, #, . safe
    const prefix = '(?<![A-Za-z0-9_])';
    const suffix = '(?![A-Za-z0-9_])';
    const flags = AMBIGUOUS_CASE_SENSITIVE.has(term) ? 'g' : 'gi';
    return new RegExp(`${prefix}${escaped}${suffix}`, flags);
  }

  // Special safe patterns for single/short tokens to eliminate English false positives
  const COMPILED_SKILLS = SKILLS_DB.map(skill => {
    const terms = [skill.name, ...(skill.aliases || [])];
    const matchers = terms.map(t => {
      if (t === 'R') {
        return /(?<![A-Za-z0-9])R(?=\s*[,/|);:]|\s+programming|\s+studio|\s+and\s+(?:Python|SQL|Tableau))/g;
      }
      if (t === 'Go') {
        return /(?<![A-Za-z0-9])(?:Go|Golang)(?=\s*[,/|);:]|\s+(?:microservices|backend|API|APIs|automation|services|lang|developer|engineer)|(?:\s+and\s+(?:Python|Java|Rust|Node|Docker|Kubernetes)))/g;
      }
      if (t === 'sh' || t === 'ts' || t === 'js' || t === 'tf' || t === 'py') {
        return buildTermRegex(t.toUpperCase());
      }
      return buildTermRegex(t);
    });
    return { ...skill, matchers };
  });

  const SECTION_HEADERS = [
    { key: 'summary', regex: /^(?:professional\s+)?(?:summary|profile|about(?:\s+me)?|objective|executive\s+summary|overview)\s*:?$/i },
    { key: 'skills', regex: /^(?:technical\s+|core\s+|key\s+|relevant\s+)?(?:skills|competencies|technologies|tech\s+stack|tools(?:\s*&\s*technologies)?|expertise|skills\s*&\s*tools)\s*:?$/i },
    { key: 'experience', regex: /^(?:work\s+|professional\s+|relevant\s+)?(?:experience|employment(?:\s+history)?|career\s+history|work\s+history)\s*:?$/i },
    { key: 'projects', regex: /^(?:key\s+|selected\s+|personal\s+|open\s+source\s+|academic\s+)?(?:projects|portfolio|side\s+projects)\s*:?$/i },
    { key: 'education', regex: /^(?:education|academic(?:\s+background)?|qualifications)\s*:?$/i },
    { key: 'certifications', regex: /^(?:certifications?|licenses?(?:\s*&\s*certifications?)?|awards|honors|publications)\s*:?$/i }
  ];

  function analyzeResume(rawText, meta = {}) {
    const text = (rawText || '').replace(/\r\n/g, '\n').replace(/\r/g, '\n').trim();
    const lines = text.split('\n').map(l => l.trim()).filter(Boolean);
    const words = text.split(/\s+/).filter(Boolean);
    const sections = segmentSections(lines);
    const contact = extractContact(text, lines);
    const yearsExp = estimateYearsExperience(text, sections.experience.join('\n'));
    const seniority = inferSeniority(yearsExp, text);
    const skills = extractSkills(text, sections);
    const bullets = extractBullets(sections.experience.concat(sections.projects));
    const experienceHighlights = extractBullets(sections.experience);
    const projectLines = sections.projects.filter(l => l.length > 10);
    const education = sections.education.filter(l => l.length > 6);
    const atsAudit = computeAtsAudit({ text, lines, words, contact, sections, skills, bullets, yearsExp });

    const skillMap = {};
    skills.forEach(s => { skillMap[s.name] = s; });

    const categoryBreakdown = SKILL_CATEGORIES.map(cat => {
      const items = skills.filter(s => s.category === cat.id);
      return { ...cat, count: items.length, items };
    }).filter(c => c.count > 0).sort((a, b) => b.count - a.count);

    return {
      id: 'res-' + Date.now(),
      fileName: meta.fileName || 'Pasted Resume',
      format: meta.format || 'TEXT',
      rawText: text,
      wordCount: words.length,
      lineCount: lines.length,
      contact,
      yearsExp,
      seniority,
      sections,
      skills,
      skillMap,
      categoryBreakdown,
      bullets,
      experienceHighlights,
      projectLines,
      education,
      atsAudit,
      analyzedAt: new Date().toISOString()
    };
  }

  function segmentSections(lines) {
    const sections = {
      header: [],
      summary: [],
      skills: [],
      experience: [],
      projects: [],
      education: [],
      certifications: []
    };
    let current = 'header';
    for (const line of lines) {
      const cleaned = line.replace(/[:|_\-=*#]+$/g, '').replace(/^#+\s*/, '').trim();
      const matchedHeader = SECTION_HEADERS.find(h => cleaned.length <= 42 && h.regex.test(cleaned));
      if (matchedHeader) {
        current = matchedHeader.key;
        continue;
      }
      sections[current].push(line);
    }
    return sections;
  }

  function extractContact(text, lines) {
    const emailMatch = text.match(/[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/);
    const phoneMatch = text.match(/(?:\+?\d{1,3}[\s.-]?)?(?:\(\d{2,4}\)|\d{2,4})[\s.-]?\d{3,5}[\s.-]?\d{4}/);
    const linkedinMatch = text.match(/(?:https?:\/\/)?(?:www\.)?linkedin\.com\/in\/[A-Za-z0-9_-]+/i);
    const githubMatch = text.match(/(?:https?:\/\/)?(?:www\.)?github\.com\/[A-Za-z0-9_-]+/i);
    const urlMatches = text.match(/\b(?:https?:\/\/)?[A-Za-z0-9-]+\.(?:dev|io|design|me|com|co)\b(?:\/[^\s|,]*)?/gi) || [];
    const portfolio = urlMatches.find(u => !/linkedin|github|gmail|yahoo|outlook|email/i.test(u)) || null;

    // Infer candidate name from first non-contact short line
    let name = 'Candidate';
    for (let i = 0; i < Math.min(4, lines.length); i++) {
      const l = lines[i].replace(/^#+\s*/, '').trim();
      if (l.includes('@') || l.includes('http') || l.length > 48 || /\d{5}/.test(l)) continue;
      if (/^(resume|curriculum vitae|cv)$/i.test(l)) continue;
      const parts = l.split(/\s+/);
      if (parts.length >= 2 && parts.length <= 4 && parts.every(p => /^[A-Za-z.'-]+$/.test(p))) {
        name = parts.map(p => p.charAt(0).toUpperCase() + p.slice(1).toLowerCase()).join(' ');
        break;
      }
    }

    // Location guess from second line
    let location = null;
    if (lines[1] && lines[1].includes('|')) {
      const firstSeg = lines[1].split('|')[0].trim();
      if (firstSeg.length < 36 && !firstSeg.includes('@') && !/\d{4}/.test(firstSeg)) {
        location = firstSeg;
      }
    }

    return {
      name,
      email: emailMatch ? emailMatch[0] : null,
      phone: phoneMatch ? phoneMatch[0].trim() : null,
      linkedin: linkedinMatch ? linkedinMatch[0] : null,
      github: githubMatch ? githubMatch[0] : null,
      portfolio,
      location
    };
  }

  function estimateYearsExperience(fullText, expText) {
    // 1. Explicit mention like "3.5+ years of experience"
    const expRegex = /(\d+(?:\.\d+)?)\s*\+?\s*(?:years?|yrs?)\s+(?:of\s+)?(?:professional\s+|relevant\s+|industry\s+|hands-on\s+)?experience/i;
    const explicit = fullText.match(expRegex);
    let maxYears = explicit ? parseFloat(explicit[1]) : 0;

    // 2. Date ranges inside experience section (e.g., 2022 – Present, 2021 - 2024)
    const source = expText || fullText;
    const currentYear = new Date().getFullYear();
    const ranges = source.match(/(?:jan|feb|mar|apr|may|jun|jul|aug|sep|sept|oct|nov|dec)?\.?\s*(20\d{2}|19\d{2})\s*(?:[-–—to]{1,3})\s*(?:present|current|now|(?:jan|feb|mar|apr|may|jun|jul|aug|sep|sept|oct|nov|dec)?\.?\s*(20\d{2}|19\d{2}))/gi) || [];
    if (ranges.length) {
      let minStart = currentYear + 1;
      let maxEnd = 0;
      for (const r of ranges) {
        const years = r.match(/(20\d{2}|19\d{2})/g);
        if (!years) continue;
        const start = parseInt(years[0], 10);
        const isPresent = /present|current|now/i.test(r);
        const end = isPresent ? currentYear : parseInt(years[1] || years[0], 10);
        if (start >= 1985 && start <= currentYear && start < minStart) minStart = start;
        if (end >= start && end <= currentYear + 1 && end > maxEnd) maxEnd = end;
      }
      if (minStart <= currentYear && maxEnd >= minStart) {
        const span = Math.max(0.5, Math.min(35, maxEnd - minStart + 0.5));
        if (span > maxYears && span <= 25) {
          // Prefer explicit if within 1 year, otherwise date span
          maxYears = explicit ? Math.max(maxYears, span) : span;
        }
      }
    }

    return Math.round(maxYears * 10) / 10;
  }

  function inferSeniority(years, text) {
    const t = text.toLowerCase();
    if (/\b(principal|staff engineer|architect|director|vp\b|head of)\b/.test(t) || years >= 8) {
      return 'Staff / Lead';
    }
    if (/\b(senior|sr\.|tech lead|lead developer)\b/.test(t) || years >= 5) {
      return 'Senior';
    }
    if (years >= 2 || /\b(software engineer ii|mid-level)\b/.test(t)) {
      return 'Mid-Level';
    }
    if (/\b(intern|internship|student|graduate|fresher|entry)\b/.test(t) || years < 1.5) {
      return 'Entry / Early Career';
    }
    return 'Mid-Level';
  }

  function extractSkills(fullText, sections) {
    const found = [];
    const expText = sections.experience.join(' ');
    const projText = sections.projects.join(' ');
    const skillText = sections.skills.join(' ');
    const sumText = sections.summary.join(' ');

    for (const skill of COMPILED_SKILLS) {
      let count = 0;
      const matchedTerms = new Set();

      for (const re of skill.matchers) {
        re.lastIndex = 0;
        const matches = fullText.match(re);
        if (matches && matches.length) {
          count += matches.length;
          matches.forEach(m => matchedTerms.add(m.trim()));
        }
      }

      if (count > 0) {
        const inSections = [];
        if (testAny(skill.matchers, sumText)) inSections.push('Summary');
        if (testAny(skill.matchers, skillText)) inSections.push('Skills');
        if (testAny(skill.matchers, expText)) inSections.push('Experience');
        if (testAny(skill.matchers, projText)) inSections.push('Projects');

        // Confidence boosted if mentioned in Experience/Projects + multiple times
        let confidence = 55 + Math.min(25, count * 8);
        if (inSections.includes('Experience')) confidence += 14;
        if (inSections.includes('Projects')) confidence += 6;
        if (inSections.includes('Skills')) confidence += 4;
        confidence = Math.min(99, confidence);

        found.push({
          name: skill.name,
          category: skill.category,
          weight: skill.weight,
          hours: skill.hours,
          adjacent: skill.adjacent || [],
          resource: skill.resource,
          count,
          confidence,
          inSections: inSections.length ? inSections : ['Body'],
          matchedTerms: Array.from(matchedTerms).slice(0, 3)
        });
      }
    }

    return found.sort((a, b) => (b.confidence * b.weight) - (a.confidence * a.weight) || b.count - a.count);
  }

  function testAny(matchers, text) {
    if (!text) return false;
    return matchers.some(re => {
      re.lastIndex = 0;
      return re.test(text);
    });
  }

  function extractBullets(lines) {
    const bullets = [];
    for (const line of lines) {
      const cleaned = line.replace(/^[•\-–—*●▪▸\u2022\d]+[.)]?\s*/, '').trim();
      const isBullet = /^[•\-–—*●▪▸\u2022]/.test(line) || (cleaned.length >= 42 && !/\|.*20\d{2}/.test(cleaned));
      if (isBullet && cleaned.length >= 25 && cleaned.length <= 360) {
        const firstWord = (cleaned.split(/\s+/)[0] || '').toLowerCase().replace(/[^a-z]/g, '');
        const hasActionVerb = STRONG_ACTION_VERBS.includes(firstWord);
        const hasMetric = /\d+(?:\.\d+)?%|\$\s?\d|\d+\s?(?:x|X|ms|sec|hrs?|hours?|days?|weeks?|months?|M\+?|K\+?|k\+?|\+)\b|\b\d{2,}\s*(?:users|customers|requests|rows|features|interviews|developers|engineers|clients|squads|components|experiments|tickets|stars)\b/i.test(cleaned);
        bullets.push({ text: cleaned, hasActionVerb, firstWord, hasMetric });
      }
    }
    return bullets;
  }

  function computeAtsAudit({ text, words, contact, sections, skills, bullets, yearsExp }) {
    const checks = [];

    // 1. Contact Completeness (15 pts)
    let contactScore = 0;
    const contactMissing = [];
    if (contact.email) contactScore += 5; else contactMissing.push('email address');
    if (contact.phone) contactScore += 4; else contactMissing.push('phone number');
    if (contact.linkedin) contactScore += 3; else contactMissing.push('LinkedIn profile');
    if (contact.github || contact.portfolio) contactScore += 3; else contactMissing.push('GitHub/portfolio link');
    checks.push({
      label: 'Contact & Profiles',
      score: contactScore,
      max: 15,
      status: contactScore >= 12 ? 'pass' : contactScore >= 8 ? 'warn' : 'fail',
      detail: contactMissing.length ? `Missing: ${contactMissing.join(', ')}.` : 'All essential contact details and links detected.'
    });

    // 2. Section Structure (20 pts)
    let structScore = 0;
    const missingSecs = [];
    if (sections.summary.length) structScore += 4; else missingSecs.push('Summary');
    if (sections.skills.length) structScore += 5; else missingSecs.push('Skills');
    if (sections.experience.length) structScore += 7; else missingSecs.push('Experience');
    if (sections.education.length) structScore += 4; else missingSecs.push('Education');
    checks.push({
      label: 'ATS Section Headings',
      score: structScore,
      max: 20,
      status: structScore >= 17 ? 'pass' : structScore >= 12 ? 'warn' : 'fail',
      detail: missingSecs.length ? `Add clear headings for: ${missingSecs.join(', ')}.` : 'Standard ATS-friendly sections found.'
    });

    // 3. Skill Density & Clarity (20 pts)
    const skillCount = skills.length;
    const skillScore = Math.min(20, Math.round(skillCount * 1.1));
    checks.push({
      label: 'Recognizable Skills',
      score: skillScore,
      max: 20,
      status: skillScore >= 15 ? 'pass' : skillScore >= 9 ? 'warn' : 'fail',
      detail: `${skillCount} standardized skills detected across ${new Set(skills.map(s => s.category)).size} categories.${skillCount < 10 ? ' Consider naming core tools/frameworks explicitly.' : ''}`
    });

    // 4. Quantified Impact (20 pts)
    const metricCount = bullets.filter(b => b.hasMetric).length;
    const metricRatio = bullets.length ? metricCount / bullets.length : 0;
    const impactScore = bullets.length ? Math.min(20, Math.round(metricRatio * 28)) : 4;
    checks.push({
      label: 'Quantified Achievements',
      score: impactScore,
      max: 20,
      status: impactScore >= 14 ? 'pass' : impactScore >= 8 ? 'warn' : 'fail',
      detail: `${metricCount} of ${bullets.length || 0} bullet points include measurable metrics (%, $, latency, users, etc.).`
    });

    // 5. Action Verbs & Conciseness (15 pts)
    const verbCount = bullets.filter(b => b.hasActionVerb).length;
    const verbRatio = bullets.length ? verbCount / bullets.length : 0;
    const lowerText = text.toLowerCase();
    const weakHits = WEAK_PHRASES.filter(p => lowerText.includes(p));
    let verbScore = bullets.length ? Math.min(15, Math.round(verbRatio * 18)) : 5;
    verbScore = Math.max(0, verbScore - weakHits.length * 3);
    checks.push({
      label: 'Action Verbs & Tone',
      score: verbScore,
      max: 15,
      status: verbScore >= 11 ? 'pass' : verbScore >= 7 ? 'warn' : 'fail',
      detail: weakHits.length
        ? `Avoid cliché/passive phrasing: "${weakHits.slice(0, 3).join('", "')}". ${verbCount}/${bullets.length} bullets start with strong verbs.`
        : `${verbCount} of ${bullets.length || 0} bullets open with strong action verbs and no weak clichés detected.`
    });

    // 6. Optimal Length (10 pts)
    const wc = words.length;
    let lenScore = 10;
    let lenDetail = `${wc} words — right in the ideal 1–2 page ATS sweet spot.`;
    if (wc < 200) {
      lenScore = 4;
      lenDetail = `${wc} words — quite short. Aim for 350–750 words with measurable impact bullets.`;
    } else if (wc < 300) {
      lenScore = 7;
      lenDetail = `${wc} words — slightly brief. Expanding project/experience details may strengthen keyword coverage.`;
    } else if (wc > 1050) {
      lenScore = 6;
      lenDetail = `${wc} words — quite long. Trim older or less relevant bullets to keep scannability high.`;
    }
    checks.push({
      label: 'Length & Readability',
      score: lenScore,
      max: 10,
      status: lenScore >= 9 ? 'pass' : lenScore >= 6 ? 'warn' : 'fail',
      detail: lenDetail
    });

    const total = checks.reduce((acc, c) => acc + c.score, 0);
    const grade = total >= 88 ? 'A' : total >= 76 ? 'B+' : total >= 65 ? 'B' : total >= 50 ? 'C' : 'D';
    const weakBullets = bullets.filter(b => !b.hasMetric || !b.hasActionVerb).slice(0, 4);

    return { total, grade, checks, weakHits, weakBullets, yearsExp, metricCount, verbCount };
  }

  // ---- Job Description Parsing & Comparison ----
  function parseJobDescription(jdText, meta = {}) {
    const text = (jdText || '').replace(/\r\n/g, '\n').trim();
    const lines = text.split('\n').map(l => l.trim()).filter(Boolean);

    // Infer title
    const title = meta.title || (lines[0] ? lines[0].replace(/[—–\-|].*$/, '').trim().slice(0, 64) : 'Target Role');
    const company = meta.company || (lines[0] && /[—–\-|]/.test(lines[0]) ? lines[0].split(/[—–\-|]/).slice(1).join(' ').trim().slice(0, 40) : 'Custom JD');

    // Split Required vs Preferred segments
    let mode = 'required';
    const requiredLines = [];
    const preferredLines = [];

    for (const line of lines) {
      if (/^(?:preferred|nice[\s-]to[\s-]have|bonus|desired|optional|plus|good to have)\b/i.test(line)) {
        mode = 'preferred';
        continue;
      }
      if (/^(?:required|requirements|must[\s-]have|qualifications|what you['’]ll bring|minimum qualifications|core skills|about the role|what you['’]ll do)\b/i.test(line)) {
        mode = 'required';
        continue;
      }
      if (mode === 'preferred') preferredLines.push(line);
      else requiredLines.push(line);
    }

    const reqText = requiredLines.join('\n');
    const prefText = preferredLines.join('\n');

    const requiredSkills = [];
    const preferredSkills = [];
    const contextSnippets = {};

    for (const skill of COMPILED_SKILLS) {
      const inReq = testAny(skill.matchers, reqText);
      const inPref = testAny(skill.matchers, prefText);
      if (inReq || inPref) {
        const snippet = findContextSnippet(lines, skill.matchers);
        contextSnippets[skill.name] = snippet;
        const entry = {
          name: skill.name,
          category: skill.category,
          weight: skill.weight,
          hours: skill.hours,
          adjacent: skill.adjacent || [],
          resource: skill.resource,
          snippet
        };
        if (inReq) requiredSkills.push({ ...entry, priority: 'required' });
        else preferredSkills.push({ ...entry, priority: 'preferred' });
      }
    }

    const expMatch = text.match(/(\d+)\s*\+?\s*(?:years?|yrs?)/i);
    const minYears = expMatch ? parseInt(expMatch[1], 10) : 0;

    return {
      id: meta.id || 'jd-' + Date.now(),
      title,
      company,
      rawText: text,
      minYears,
      requiredSkills,
      preferredSkills,
      allSkills: [...requiredSkills, ...preferredSkills],
      contextSnippets
    };
  }

  function findContextSnippet(lines, matchers) {
    for (const line of lines) {
      if (testAny(matchers, line)) {
        const cleaned = line.replace(/^[•\-–—*]\s*/, '').trim();
        return cleaned.length > 150 ? cleaned.slice(0, 147) + '…' : cleaned;
      }
    }
    return '';
  }

  function tokenize(text) {
    return (text || '')
      .toLowerCase()
      .replace(/[^a-z0-9+#.\s-]/g, ' ')
      .split(/\s+/)
      .filter(w => w.length >= 2 && !STOPWORDS.has(w) && !/^\d+$/.test(w));
  }

  function cosineSimilarity(textA, textB) {
    const tokA = tokenize(textA);
    const tokB = tokenize(textB);
    if (!tokA.length || !tokB.length) return 0;

    const freqA = new Map();
    const freqB = new Map();
    tokA.forEach(t => freqA.set(t, (freqA.get(t) || 0) + 1));
    tokB.forEach(t => freqB.set(t, (freqB.get(t) || 0) + 1));

    const vocab = new Set([...freqA.keys(), ...freqB.keys()]);
    let dot = 0, magA = 0, magB = 0;

    for (const term of vocab) {
      const tfA = freqA.has(term) ? 1 + Math.log(freqA.get(term)) : 0;
      const tfB = freqB.has(term) ? 1 + Math.log(freqB.get(term)) : 0;
      // Gentle IDF weighting: terms in only 1 doc get lower overlap weight; technical-looking tokens boosted
      const boost = /[+#.]/.test(term) ? 1.4 : 1.0;
      const wA = tfA * boost;
      const wB = tfB * boost;
      dot += wA * wB;
      magA += wA * wA;
      magB += wB * wB;
    }

    if (!magA || !magB) return 0;
    return dot / (Math.sqrt(magA) * Math.sqrt(magB));
  }

  function compareResumeWithJD(resume, jdInput) {
    const jd = jdInput.requiredSkills ? jdInput : parseJobDescription(jdInput.text || jdInput, jdInput);
    const resumeSkillNames = new Set(resume.skills.map(s => s.name));

    const matchedRequired = [];
    const missingRequired = [];
    const matchedPreferred = [];
    const missingPreferred = [];

    for (const s of jd.requiredSkills) {
      if (resumeSkillNames.has(s.name)) {
        matchedRequired.push({ ...s, resumeEvidence: resume.skillMap[s.name] });
      } else {
        const transferable = findTransferableMatches(s, resumeSkillNames);
        missingRequired.push({ ...s, transferable });
      }
    }

    for (const s of jd.preferredSkills) {
      if (resumeSkillNames.has(s.name)) {
        matchedPreferred.push({ ...s, resumeEvidence: resume.skillMap[s.name] });
      } else {
        const transferable = findTransferableMatches(s, resumeSkillNames);
        missingPreferred.push({ ...s, transferable });
      }
    }

    // Weighted scores
    const reqTotalW = jd.requiredSkills.reduce((a, s) => a + s.weight, 0) || 1;
    const reqMatchW = matchedRequired.reduce((a, s) => a + s.weight, 0);
    const reqScore = jd.requiredSkills.length ? Math.round((reqMatchW / reqTotalW) * 100) : 70;

    const prefTotalW = jd.preferredSkills.reduce((a, s) => a + s.weight, 0) || 1;
    const prefMatchW = matchedPreferred.reduce((a, s) => a + s.weight, 0);
    const prefScore = jd.preferredSkills.length ? Math.round((prefMatchW / prefTotalW) * 100) : reqScore;

    // Soft skills alignment
    const softJD = jd.allSkills.filter(s => s.category === 'soft_skills');
    const softMatched = softJD.filter(s => resumeSkillNames.has(s.name));
    const softScore = softJD.length ? Math.round((softMatched.length / softJD.length) * 100) : 80;

    // Keyword / semantic overlap via TF cosine similarity (scaled intuitively 0-100)
    const rawCosine = cosineSimilarity(resume.rawText, jd.rawText);
    const keywordScore = Math.min(100, Math.round(Math.pow(rawCosine, 0.72) * 115));

    // Experience alignment
    let expScore = 92;
    let expNote = `Your experience (~${resume.yearsExp} yrs) fits comfortably.`;
    if (jd.minYears > 0) {
      if (resume.yearsExp >= jd.minYears) {
        expScore = 100;
        expNote = `Meets target: ~${resume.yearsExp} yrs vs. ${jd.minYears}+ yrs required.`;
      } else {
        const gap = jd.minYears - resume.yearsExp;
        expScore = Math.max(35, Math.round(100 - gap * 20));
        expNote = `Slightly below: ~${resume.yearsExp} yrs vs. ${jd.minYears}+ yrs requested (${gap.toFixed(1)} yr gap).`;
      }
    }

    // Overall weighted match score
    const overall = Math.round(
      reqScore * 0.45 +
      prefScore * 0.15 +
      keywordScore * 0.20 +
      expScore * 0.12 +
      softScore * 0.08
    );

    const verdict = overall >= 80
      ? { label: 'Strong Match', tone: 'good', summary: 'You meet most core requirements. Focus on tailoring impact metrics and rehearsing deep-dive probes.' }
      : overall >= 62
      ? { label: 'Competitive Match', tone: 'mid', summary: 'Solid foundation with a few targeted skill gaps. Address critical gaps on your resume and prep bridge stories.' }
      : { label: 'Growth Stretch', tone: 'low', summary: 'Notable skill gaps exist for this exact role. Follow the learning roadmap or target closer recommended roles first.' };

    // Sort missing by weight & required status
    const prioritizedGaps = [
      ...missingRequired.map(g => ({ ...g, tier: 'Critical Gap' })),
      ...missingPreferred.map(g => ({ ...g, tier: 'Preferred Bonus' }))
    ].sort((a, b) => (a.tier === 'Critical Gap' ? -1 : 1) - (b.tier === 'Critical Gap' ? -1 : 1) || b.weight - a.weight);

    // Extra strengths on resume not listed in JD
    const jdSkillNames = new Set(jd.allSkills.map(s => s.name));
    const bonusStrengths = resume.skills
      .filter(s => !jdSkillNames.has(s.name) && s.category !== 'soft_skills')
      .slice(0, 8);

    // Keywords in JD missing from resume (non-skill domain words)
    const missingKeywords = extractMissingDomainKeywords(resume.rawText, jd.rawText);

    return {
      jd,
      overall,
      verdict,
      breakdown: {
        required: reqScore,
        preferred: prefScore,
        keywords: keywordScore,
        experience: expScore,
        softSkills: softScore
      },
      expNote,
      matchedRequired,
      missingRequired,
      matchedPreferred,
      missingPreferred,
      prioritizedGaps,
      bonusStrengths,
      missingKeywords,
      rawCosine: Math.round(rawCosine * 100)
    };
  }

  function findTransferableMatches(skill, resumeSkillNames) {
    return (skill.adjacent || []).filter(adj => resumeSkillNames.has(adj));
  }

  function extractMissingDomainKeywords(resumeText, jdText) {
    const resSet = new Set(tokenize(resumeText));
    const jdFreq = new Map();
    for (const tok of tokenize(jdText)) {
      if (tok.length < 4 || resSet.has(tok)) continue;
      if (/^(https?|www|com|present|india|years|senior|junior|engineer|developer|designer|analyst)$/.test(tok)) continue;
      jdFreq.set(tok, (jdFreq.get(tok) || 0) + 1);
    }
    return Array.from(jdFreq.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 10)
      .map(([word]) => word);
  }

  global.ResumeIQ = global.ResumeIQ || {};
  global.ResumeIQ.analyzer = {
    analyzeResume,
    parseJobDescription,
    compareResumeWithJD,
    cosineSimilarity
  };
})(window);
