/* ResumeIQ - Career Recommender, Learning Path Builder & Interview Studio Engine */
(function (global) {
  'use strict';

  const { JOB_ROLES, SKILLS_DB, SKILL_CATEGORIES } = global.ResumeIQ.data;

  const SKILL_LOOKUP = {};
  SKILLS_DB.forEach(s => { SKILL_LOOKUP[s.name] = s; });

  const CATEGORY_LOOKUP = {};
  SKILL_CATEGORIES.forEach(c => { CATEGORY_LOOKUP[c.id] = c; });

  // ---- 1. Career Recommendations ----
  function recommendJobs(resume) {
    const resSet = new Set(resume.skills.map(s => s.name));

    const scored = JOB_ROLES.map(role => {
      const matchedReq = role.required.filter(s => resSet.has(s));
      const missingReq = role.required.filter(s => !resSet.has(s));
      const matchedPref = role.preferred.filter(s => resSet.has(s));
      const missingPref = role.preferred.filter(s => !resSet.has(s));

      const reqRatio = role.required.length ? matchedReq.length / role.required.length : 0;
      const prefRatio = role.preferred.length ? matchedPref.length / role.preferred.length : 0;

      // Boost slightly when candidate has adjacent skills
      const adjacentBoost = missingReq.reduce((acc, m) => {
        const sk = SKILL_LOOKUP[m];
        const hasAdj = sk && (sk.adjacent || []).some(a => resSet.has(a));
        return acc + (hasAdj ? 0.035 : 0);
      }, 0);

      const score = Math.min(99, Math.round((reqRatio * 0.72 + prefRatio * 0.28 + Math.min(0.1, adjacentBoost)) * 100));

      const fitLabel = score >= 75 ? 'Top Fit' : score >= 55 ? 'Strong Option' : score >= 35 ? 'Pivot Target' : 'Long-Term Goal';

      // Build virtual JD text for seamless one-click comparison
      const syntheticJD = `${role.title} — ${role.track} Track\n\nAbout the Role\n${role.description}\n\nRequired Qualifications\n${role.required.map(s => `- Strong hands-on proficiency in ${s}.`).join('\n')}\n\nPreferred Qualifications\n${role.preferred.map(s => `- Experience with ${s} is a plus.`).join('\n')}`;

      return {
        ...role,
        score,
        fitLabel,
        matchedReq,
        missingReq,
        matchedPref,
        missingPref,
        estimatedHoursToClose: missingReq.reduce((sum, name) => sum + ((SKILL_LOOKUP[name]?.hours) || 20), 0),
        syntheticJD
      };
    });

    return scored.sort((a, b) => b.score - a.score);
  }

  // ---- 2. Personalized Learning Path ----
  function buildLearningPath(resume, comparison) {
    let targetGaps = [];
    let targetTitle = 'Career Growth Path';

    if (comparison && comparison.prioritizedGaps && comparison.prioritizedGaps.length) {
      targetGaps = comparison.prioritizedGaps;
      targetTitle = comparison.jd.title;
    } else {
      // Fall back to top recommended role missing skills
      const topRole = recommendJobs(resume)[0];
      if (topRole) {
        targetTitle = topRole.title;
        targetGaps = [
          ...topRole.missingReq.map(n => ({ ...(SKILL_LOOKUP[n] || { name: n, category: 'backend', hours: 20 }), tier: 'Critical Gap', transferable: [] })),
          ...topRole.missingPref.slice(0, 4).map(n => ({ ...(SKILL_LOOKUP[n] || { name: n, category: 'backend', hours: 18 }), tier: 'Preferred Bonus', transferable: [] }))
        ];
      }
    }

    const resSet = new Set(resume.skills.map(s => s.name));
    const items = targetGaps.slice(0, 9).map((gap, idx) => {
      const def = SKILL_LOOKUP[gap.name] || gap;
      const hours = def.hours || 20;
      const transferable = gap.transferable || (def.adjacent || []).filter(a => resSet.has(a));
      // Shorter ramp if transferable skill exists
      const adjustedHours = transferable.length ? Math.max(8, Math.round(hours * 0.7)) : hours;

      let phase = 2;
      if (gap.tier === 'Critical Gap' && (adjustedHours <= 22 || transferable.length > 0)) {
        phase = 1; // Quick win critical gap
      } else if (gap.tier === 'Critical Gap') {
        phase = 2; // Core deep gap
      } else {
        phase = 3; // Preferred / differentiating edge
      }

      return {
        id: `lp-${slug(gap.name)}`,
        skill: gap.name,
        category: def.category || 'backend',
        categoryLabel: (CATEGORY_LOOKUP[def.category]?.label) || 'Core Skill',
        tier: gap.tier || 'Preferred Bonus',
        phase,
        hours: adjustedHours,
        transferable,
        milestone: getMilestoneForSkill(gap.name, def.category),
        resource: def.resource || { title: `roadmap.sh Guide`, url: 'https://roadmap.sh/', type: 'Roadmap' },
        order: idx
      };
    });

    const phases = [
      {
        num: 1,
        title: 'Phase 1 · Quick Wins (Weeks 1–2)',
        subtitle: 'High-priority required gaps you can close fastest using your existing foundation.',
        items: items.filter(i => i.phase === 1)
      },
      {
        num: 2,
        title: 'Phase 2 · Core Skill Mastery (Weeks 3–5)',
        subtitle: 'Foundational required technologies that unlock full interview readiness.',
        items: items.filter(i => i.phase === 2)
      },
      {
        num: 3,
        title: 'Phase 3 · Differentiators & Portfolio (Weeks 6–8)',
        subtitle: 'Preferred bonus skills that elevate you above average applicants.',
        items: items.filter(i => i.phase === 3)
      }
    ].filter(p => p.items.length > 0);

    // If all landed in phase 2 or 3, normalize nicely
    const totalHours = items.reduce((a, i) => a + i.hours, 0);
    const capstone = buildCapstoneIdea(targetTitle, items.slice(0, 4).map(i => i.skill));

    return { targetTitle, phases, items, totalHours, capstone };
  }

  function getMilestoneForSkill(skill, category) {
    const custom = {
      'Kubernetes': 'Deploy a multi-replica app with Deployment, Service, ConfigMap, and readiness probes on kind/minikube.',
      'Terraform': 'Provision a VPC, compute instance, and S3/storage bucket using reusable Terraform modules.',
      'Docker': 'Write a multi-stage Dockerfile and docker-compose stack with health checks and minimal image size.',
      'AWS': 'Deploy a serverless API (Lambda + API Gateway + S3) with least-privilege IAM roles.',
      'LLMs & Generative AI': 'Build a mini RAG Q&A assistant using embeddings, vector search, chunking, and evaluation prompts.',
      'PyTorch': 'Train and evaluate a custom classifier in PyTorch with proper train/val loops and learning-rate scheduling.',
      'MLOps': 'Track experiments, version a model artifact, and expose an automated evaluation check in CI.',
      'GraphQL': 'Implement a typed GraphQL schema with queries, mutations, and DataLoader batching to prevent N+1 queries.',
      'Redis': 'Add read-through caching with TTL invalidation and measure p95 latency improvement before/after.',
      'System Design': 'Draft an architecture doc covering bottlenecks, caching, database sharding, and failure recovery.',
      'CI/CD': 'Create a GitHub Actions workflow that runs lint, tests, build, and staged preview deploys on every PR.',
      'ETL / Data Pipelines': 'Build a reproducible SQL/dbt pipeline transforming raw events into tested analytics marts.',
      'Monitoring & Logging': 'Instrument structured logs, Prometheus counters, and a Grafana latency/error alert dashboard.',
      'Security & Auth': 'Add OAuth2/JWT auth with refresh tokens, RBAC guards, and an OWASP Top 10 security review.',
      'Kafka': 'Build a producer/consumer event stream handling retries and dead-letter topics cleanly.',
      'Snowflake': 'Model a star schema warehouse table and optimize expensive analytical queries with clustering.',
      'Apache Spark': 'Process a large partitioned dataset in PySpark with joins, window functions, and parquet output.',
      'Tableau': 'Publish an executive KPI dashboard with cohort retention, drill-downs, and clear narrative callouts.',
      'Power BI': 'Build an interactive report using Power Query transforms and clean DAX measures for MoM trends.',
      'E2E Testing': 'Automate 5 critical user journeys with Playwright/Cypress running headlessly on every commit.',
      'Automated Testing': 'Reach 80%+ unit/integration coverage on business-critical modules using mocks and fixtures.',
      'Next.js': 'Build a hybrid SSR/SSG dashboard with streaming loading states and strong Core Web Vitals.',
      'TypeScript': 'Migrate a JS module to strict TypeScript with discriminated unions and runtime schema validation.',
      'Accessibility': 'Audit a key workflow for keyboard navigation, ARIA roles, focus states, and WCAG AA contrast.',
      'Communication': 'Write a crisp 1-page technical RFC or executive summary with trade-offs and measurable outcomes.'
    };
    if (custom[skill]) return custom[skill];
    if (category === 'data_ai') return `Complete a small reproducible notebook applying ${skill} to a real public dataset and share key findings.`;
    if (category === 'cloud_devops') return `Automate a hands-on ${skill} sandbox workflow and document architecture decisions in a README.`;
    if (category === 'design_product') return `Create a concise case study demonstrating ${skill} with clear problem framing and measured outcomes.`;
    return `Build and document a focused portfolio feature applying ${skill} end-to-end with tests.`;
  }

  function buildCapstoneIdea(targetTitle, skills) {
    if (!skills.length) {
      return 'Polish your strongest existing project with a crisp architecture diagram, live demo link, automated tests, and quantified before/after benchmarks.';
    }
    return `Build a single portfolio-ready project tailored for ${targetTitle} that combines ${skills.join(', ')} — include a short README architecture diagram, automated checks, and measurable results (latency, accuracy, or conversion impact).`;
  }

  // ---- 3. Resume-Grounded Interview Questions Generator ----
  function generateInterviewQuestions(resume, comparison) {
    const questions = [];
    let qid = 1;

    const add = (category, difficulty, skillTag, question, focus, starHint) => {
      questions.push({
        id: `q-${qid++}`,
        category,       // 'Technical' | 'Projects & Experience' | 'Behavioral (STAR)' | 'Gap-Bridge' | 'System Design'
        difficulty,     // 'Core' | 'Intermediate' | 'Senior'
        skillTag,
        question,
        focus,
        starHint
      });
    };

    const topSkills = resume.skills.filter(s => s.category !== 'soft_skills').slice(0, 6);
    const hasMetricBullets = resume.bullets.filter(b => b.hasMetric).slice(0, 3);
    const firstProj = resume.projectLines.find(l => l.length > 20 && l.length < 180);

    // A. Technical Deep-Dives tied to candidate's actual top skills
    const techBank = {
      'React': {
        q: 'You list React on your resume. Walk through a tricky re-rendering or state synchronization bug you debugged, and how you decided between local state, context, or an external store.',
        f: 'Reconciliation, memoization trade-offs (useMemo/useCallback), avoiding unnecessary renders, and React profiling.',
        d: 'Intermediate'
      },
      'Next.js': {
        q: 'How have you decided between SSR, SSG, ISR, and client-side rendering in Next.js, and how did that impact performance or SEO?',
        f: 'Caching semantics, Core Web Vitals (LCP/TTFB), hydration cost, and data freshness trade-offs.',
        d: 'Intermediate'
      },
      'TypeScript': {
        q: 'Where did TypeScript actually save your team from a production bug — and when do you prefer runtime validation (e.g., Zod) over static types alone?',
        f: 'Discriminated unions, generics, strict mode, API boundary validation.',
        d: 'Core'
      },
      'Node.js': {
        q: 'Explain how the Node.js event loop handles high-concurrency I/O. What happens if a CPU-heavy task runs on the main thread, and how would you mitigate it?',
        f: 'Event loop phases, non-blocking I/O, worker threads / queues, backpressure.',
        d: 'Intermediate'
      },
      'PostgreSQL': {
        q: 'Suppose a critical PostgreSQL query slows from 40ms to 2.5s as the table hits 50M rows. How do you diagnose and optimize it step by step?',
        f: 'EXPLAIN ANALYZE, composite/partial indexes, query plan regressions, pagination, VACUUM/statistics.',
        d: 'Senior'
      },
      'Redis': {
        q: 'How do you design your Redis caching strategy to avoid stale data, cache stampedes, and runaway memory usage?',
        f: 'Cache-aside vs write-through, TTL jitter, invalidation hooks, eviction policies (LRU/LFU).',
        d: 'Intermediate'
      },
      'REST APIs': {
        q: 'Walk through your approach to designing a resilient, versioned REST API — covering pagination, idempotency, rate limiting, and error contracts.',
        f: 'HTTP semantics, idempotency keys, cursor pagination, structured errors, observability.',
        d: 'Core'
      },
      'GraphQL': {
        q: 'What led you to use GraphQL over REST, and how did you handle N+1 query issues, authorization, and query complexity limits?',
        f: 'DataLoader batching, schema design, depth/cost limits, caching differences vs REST.',
        d: 'Intermediate'
      },
      'Python': {
        q: 'How do you write maintainable, performant Python at scale — covering typing, profiling bottlenecks, and handling concurrency (asyncio vs multiprocessing)?',
        f: 'GIL implications, generators/vectorization, profiling tools, type hints and testing.',
        d: 'Core'
      },
      'SQL': {
        q: 'Describe a complex SQL analysis you wrote using CTEs and window functions. How did you verify data accuracy and handle edge cases like duplicates or nulls?',
        f: 'Window functions (LAG/LEAD/RANK), JOIN fan-out traps, data validation checks.',
        d: 'Core'
      },
      'Docker': {
        q: 'How do you structure a production Dockerfile to keep images small, fast to build, and secure?',
        f: 'Multi-stage builds, layer caching, non-root users, secret hygiene, health checks.',
        d: 'Core'
      },
      'AWS': {
        q: 'Tell me about an AWS service architecture you shipped. How did you handle IAM least-privilege, cost optimization, and failure isolation?',
        f: 'VPC/IAM boundaries, S3/EC2/Lambda/ECS trade-offs, retry/DLQ patterns, cost visibility.',
        d: 'Senior'
      },
      'Machine Learning': {
        q: 'How do you diagnose whether a model is overfitting versus underfitting, and which metrics matter most when classes are heavily imbalanced?',
        f: 'Precision/recall/PR-AUC vs accuracy, cross-validation hygiene, data leakage checks.',
        d: 'Intermediate'
      },
      'Pandas': {
        q: 'When processing multi-million-row datasets in Pandas, what memory or speed pitfalls have you hit and how do you optimize them?',
        f: 'Vectorization over apply(), categorical dtypes, chunking, knowing when to switch to SQL/Polars/Spark.',
        d: 'Core'
      },
      'Scikit-learn': {
        q: 'Walk through how you prevent target leakage in a Scikit-learn Pipeline from feature scaling through hyperparameter tuning.',
        f: 'Pipeline + ColumnTransformer inside CV folds, temporal splits, reproducible seeds.',
        d: 'Intermediate'
      },
      'Statistics': {
        q: 'An A/B test shows a +4% lift with p = 0.03 after 5 days. What checks do you run before recommending a full rollout?',
        f: 'Sample ratio mismatch, novelty/peeking bias, statistical power, guardrail metrics, practical significance.',
        d: 'Intermediate'
      },
      'Tableau': {
        q: 'How do you design an executive Tableau/BI dashboard so stakeholders act on it in under 60 seconds rather than drowning in charts?',
        f: 'KPI hierarchy, query performance extracts, clear metric definitions, progressive disclosure.',
        d: 'Core'
      },
      'Power BI': {
        q: 'Explain the difference between calculated columns and DAX measures in Power BI, and how filter context affects performance.',
        f: 'Row vs filter context, star schema modeling, query folding in Power Query.',
        d: 'Intermediate'
      },
      'Figma': {
        q: 'How do you structure Figma components, variants, and design tokens so engineering handoff is unambiguous and scalable across teams?',
        f: 'Auto-layout, semantic tokens, component documentation, edge/empty/error states.',
        d: 'Core'
      },
      'UI/UX Design': {
        q: 'Walk through a workflow redesign where user research directly overturned your initial design assumption.',
        f: 'Discovery rigor, hypothesis testing, measurable UX outcomes (task time, activation, errors).',
        d: 'Intermediate'
      },
      'Design Systems': {
        q: 'How do you govern a design system so product squads move fast while keeping accessibility and consistency high?',
        f: 'Contribution workflow, versioning, Storybook parity, WCAG AA standards, adoption metrics.',
        d: 'Senior'
      },
      'User Research': {
        q: 'How do you avoid leading questions in usability tests, and how do you synthesize qualitative insights into prioritized product bets?',
        f: 'Task-based scripts, sample bias awareness, affinity mapping, pairing qual + quant data.',
        d: 'Core'
      }
    };

    for (const sk of topSkills.slice(0, 4)) {
      if (techBank[sk.name]) {
        add('Technical', techBank[sk.name].d, sk.name, techBank[sk.name].q, techBank[sk.name].f,
          'Structure: State the core principle → share a concrete example from your resume → explain one trade-off you evaluated.');
      } else {
        add('Technical', 'Intermediate', sk.name,
          `Your resume highlights ${sk.name} (${sk.inSections.join(', ')}). What is the most challenging real-world problem you solved using ${sk.name}, and what would you architect differently today?`,
          `Depth of hands-on mastery, edge cases, debugging workflow, and pragmatic trade-offs with ${sk.name}.`,
          'Reference exact scale, constraints, and measurable outcomes rather than listing textbook definitions.');
      }
    }

    // B. Resume-Specific Project & Experience Probes (directly quotes candidate bullets!)
    hasMetricBullets.slice(0, 2).forEach(b => {
      const snippet = b.text.length > 135 ? b.text.slice(0, 132) + '…' : b.text;
      add('Projects & Experience', 'Senior', 'Resume Metric',
        `In your resume you note: "${snippet}" — How did you measure the baseline, what alternatives did you reject, and what was your specific individual contribution?`,
        'Ownership clarity, experimental/measurement rigor, technical trade-offs, and honest reflection on constraints.',
        'Use "I" for decisions you owned and "we" for team execution. Share exact baseline → intervention → metric delta.');
    });

    if (firstProj) {
      const snippet = firstProj.replace(/^[•\-–—*]\s*/, '').slice(0, 130);
      add('Projects & Experience', 'Intermediate', 'Project Deep-Dive',
        `Regarding your project ("${snippet}"): what was the hardest architectural bottleneck or failure mode you encountered, and how would you scale it 10×?`,
        'End-to-end engineering judgment, failure handling, scalability awareness, and code quality.',
        'Draw a clear mental diagram: client → API/pipeline → storage → bottlenecks → what you would change first.');
    }

    // C. Behavioral (STAR) grounded in candidate profile
    add('Behavioral (STAR)', 'Core', 'Cross-functional Alignment',
      'Tell me about a time you disagreed with a product manager, designer, or senior peer on a technical or prioritization decision. How did you resolve it?',
      'Empathy, data-backed persuasion, disagree-and-commit maturity, and shared outcome focus.',
      'STAR: Situation (15%) · Task (15%) · Action you took with data/listening (50%) · Quantified Result + lesson (20%).');

    add('Behavioral (STAR)', 'Intermediate', 'Ownership & Incidents',
      'Describe a time something broke in production or a key deadline slipped because of an oversight. How did you respond and what systemic safeguard did you put in place afterward?',
      'Accountability without blame, calm triage, post-mortem thinking, and long-term prevention.',
      'Avoid blaming teammates; focus on fast communication, root-cause fix, and the guardrail you added.');

    if (resume.skills.some(s => s.name === 'Leadership & Mentoring') || resume.yearsExp >= 3) {
      add('Behavioral (STAR)', 'Senior', 'Mentorship & Influence',
        'Share a specific example of helping a junior teammate or peer level up technically. How did you adapt your feedback style?',
        'Coaching skill, psychological safety, elevating team standards beyond individual output.',
        'Highlight a concrete before/after change in that teammate’s autonomy or delivery quality.');
    }

    // D. Gap-Bridge Questions tailored to missing JD skills!
    if (comparison && comparison.missingRequired && comparison.missingRequired.length) {
      comparison.missingRequired.slice(0, 3).forEach(gap => {
        const bridge = gap.transferable && gap.transferable.length
          ? `using your existing ${gap.transferable.join(' / ')} background`
          : 'from first principles';
        add('Gap-Bridge', 'Intermediate', `Gap: ${gap.name}`,
          `This role calls for ${gap.name}, which isn't prominently featured on your resume. How would you ramp up quickly on ${gap.name} ${bridge}, and how would you apply it in your first 30 days?`,
          `Honest self-awareness, transferable conceptual mapping, and a concrete ramp-up plan rather than bluffing.`,
          `Bridge formula: Acknowledge gap honestly → connect to adjacent skill (${gap.transferable?.join(', ') || 'similar concepts'}) → describe a concrete 2-week learning step.`);
      });
    }

    // E. System Design / Role-Specific Scenario
    const targetTitle = comparison ? comparison.jd.title : (resume.skills.some(s => s.category === 'data_ai') ? 'Data / AI Role' : resume.skills.some(s => s.category === 'design_product') ? 'Product Design Role' : 'Software Engineering Role');
    if (/data|ml|ai|scientist|analyst/i.test(targetTitle)) {
      add('System Design', 'Senior', 'Architecture Scenario',
        `Design an end-to-end analytics or ML pipeline for ${targetTitle}: from raw event ingestion and data quality checks through model/metric serving, monitoring drift, and stakeholder alerting.`,
        'Data contracts, batch vs streaming trade-offs, evaluation hygiene, drift detection, and cost control.',
        'Clarify latency SLA, data volume, and business decision first before naming specific tools.');
    } else if (/design|ux|product/i.test(targetTitle)) {
      add('System Design', 'Senior', 'Product Critique',
        'Pick a SaaS workflow you use daily. Redesign its onboarding to double day-7 activation — define success metrics, research plan, key user states, and engineering trade-offs.',
        'First-principles UX thinking, measurable activation funnels, accessibility, and scope prioritization.',
        'Talk through empty states, error recovery, and how you would A/B test the smallest viable slice.');
    } else {
      add('System Design', 'Senior', 'System Design',
        `Design a scalable notification & activity feed service for ${targetTitle} supporting 1M daily active users with sub-200ms reads, retry safety, and user preference controls.`,
        'Read/write amplification, fan-out strategies, message queues, caching, idempotency, rate limits, and monitoring.',
        'Start with requirements & scale estimates → API & data model → high-level architecture → bottlenecks & failure modes.');
    }

    return questions;
  }

  // ---- 4. Live Practice Answer Rubric Checker ----
  function evaluatePracticeAnswer(answerText, questionObj) {
    const text = (answerText || '').trim();
    const words = text.split(/\s+/).filter(Boolean).length;
    if (words < 5) {
      return { score: 0, checks: [], feedback: 'Start drafting your answer above to get instant coaching feedback.' };
    }

    const lower = text.toLowerCase();
    const checks = [
      {
        label: 'Clear length (60–220 words)',
        pass: words >= 60 && words <= 260,
        hint: words < 60 ? `${words} words — add concrete detail.` : words > 260 ? `${words} words — tighten to ~90–120s spoken.` : `${words} words — great pacing.`
      },
      {
        label: 'Quantified impact / metric',
        pass: /\d+(?:\.\d+)?%|\$\d|\d+\s?(?:ms|sec|s|x|hrs?|hours?|days?|weeks?|users|requests|rows|k\+|m\+)|\bfrom\s+\d+\s+to\s+\d+\b/i.test(text),
        hint: 'Add a concrete number (%, ms, revenue, time saved, scale).'
      },
      {
        label: 'Personal ownership ("I ...")',
        pass: /\b(i\s+(?:built|led|designed|created|implemented|analyzed|drove|fixed|optimized|decided|proposed|owned|mentored|reduced|improved|migrated))\b/i.test(text),
        hint: 'Use active "I + verb" phrasing so your role is unmistakable.'
      },
      {
        label: 'Trade-offs or reflection',
        pass: /\b(trade-?off|instead of|alternative|because|latency|cost|scale|learned|differently|constraint|bottleneck|risk|however|decided to)\b/i.test(text),
        hint: 'Explain why you chose your approach over an alternative or what you learned.'
      }
    ];

    if (questionObj && questionObj.category === 'Behavioral (STAR)') {
      checks.push({
        label: 'Result / outcome signal',
        pass: /\b(result|outcome|impact|achieved|reduced|increased|improved|saved|launched|resolved|uplift)\b/i.test(lower),
        hint: 'Close with the measurable outcome and takeaway.'
      });
    }

    const passed = checks.filter(c => c.pass).length;
    const score = Math.round((passed / checks.length) * 100);
    const feedback = score >= 80
      ? 'Strong, interview-ready answer structure!'
      : score >= 50
      ? 'Good start — tighten the unchecked items below to stand out.'
      : 'Keep fleshing out specifics, ownership, and measurable impact.';

    return { score, checks, feedback, words };
  }

  function slug(s) {
    return (s || '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  }

  global.ResumeIQ = global.ResumeIQ || {};
  global.ResumeIQ.recommender = {
    recommendJobs,
    buildLearningPath,
    generateInterviewQuestions,
    evaluatePracticeAnswer
  };
})(window);
