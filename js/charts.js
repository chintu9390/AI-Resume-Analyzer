/* ResumeIQ - Crisp Inline SVG Visualizations */
(function (global) {
  'use strict';

  function scoreColor(val) {
    if (val >= 80) return '#059669'; // Emerald
    if (val >= 60) return '#4F46E5'; // Indigo
    if (val >= 45) return '#D97706'; // Amber
    return '#E11D48'; // Rose
  }

  function radialGauge(value, opts = {}) {
    const size = opts.size || 136;
    const stroke = opts.stroke || 11;
    const v = Math.max(0, Math.min(100, Math.round(value || 0)));
    const r = (size - stroke) / 2;
    const circ = 2 * Math.PI * r;
    const offset = circ * (1 - v / 100);
    const color = opts.color || scoreColor(v);
    const label = opts.label || '';
    const sublabel = opts.sublabel || '';

    return `
      <div class="radial-gauge" style="width:${size}px;height:${size}px;">
        <svg viewBox="0 0 ${size} ${size}" width="${size}" height="${size}" aria-label="${label || 'Score'} ${v}%">
          <circle cx="${size / 2}" cy="${size / 2}" r="${r}"
            fill="none" stroke="var(--track)" stroke-width="${stroke}" />
          <circle cx="${size / 2}" cy="${size / 2}" r="${r}"
            fill="none" stroke="${color}" stroke-width="${stroke}"
            stroke-linecap="round"
            stroke-dasharray="${circ.toFixed(2)}"
            stroke-dashoffset="${offset.toFixed(2)}"
            transform="rotate(-90 ${size / 2} ${size / 2})"
            class="gauge-arc" />
        </svg>
        <div class="radial-gauge-center">
          <span class="radial-gauge-val" style="color:${color};">${v}${opts.suffix !== undefined ? opts.suffix : '%'}</span>
          ${sublabel ? `<span class="radial-gauge-sub">${escapeHtml(sublabel)}</span>` : ''}
        </div>
      </div>
    `;
  }

  function horizontalBars(items) {
    // items: [{ label, value, max, color, note }]
    return `
      <div class="hbar-list">
        ${items.map(it => {
          const max = it.max || 100;
          const pct = Math.max(0, Math.min(100, Math.round((it.value / max) * 100)));
          const color = it.color || scoreColor(pct);
          return `
            <div class="hbar-row">
              <div class="hbar-head">
                <span class="hbar-label">${escapeHtml(it.label)}</span>
                <span class="hbar-val">${it.displayValue !== undefined ? escapeHtml(it.displayValue) : pct + '%'}</span>
              </div>
              <div class="hbar-track">
                <div class="hbar-fill" style="width:${pct}%;background:${color};"></div>
              </div>
              ${it.note ? `<div class="hbar-note">${escapeHtml(it.note)}</div>` : ''}
            </div>
          `;
        }).join('')}
      </div>
    `;
  }

  function skillDonut(matched, missing, preferredMatched, preferredMissing) {
    const total = Math.max(1, matched + missing + preferredMatched + preferredMissing);
    const segments = [
      { label: 'Required matched', val: matched, color: '#059669' },
      { label: 'Preferred matched', val: preferredMatched, color: '#4F46E5' },
      { label: 'Required missing', val: missing, color: '#E11D48' },
      { label: 'Preferred missing', val: preferredMissing, color: '#F59E0B' }
    ];
    const size = 148;
    const stroke = 18;
    const r = (size - stroke) / 2;
    const circ = 2 * Math.PI * r;
    let cum = 0;

    const arcs = segments.map(seg => {
      if (!seg.val) return '';
      const frac = seg.val / total;
      const dash = frac * circ;
      const gap = Math.max(0, circ - dash);
      const rot = (cum / total) * 360 - 90;
      cum += seg.val;
      return `<circle cx="${size / 2}" cy="${size / 2}" r="${r}" fill="none" stroke="${seg.color}" stroke-width="${stroke}" stroke-dasharray="${dash.toFixed(2)} ${gap.toFixed(2)}" transform="rotate(${rot.toFixed(2)} ${size / 2} ${size / 2})" />`;
    }).join('');

    const covered = matched + preferredMatched;
    return `
      <div class="donut-wrap">
        <div class="donut-svg-box">
          <svg viewBox="0 0 ${size} ${size}" width="${size}" height="${size}">
            <circle cx="${size / 2}" cy="${size / 2}" r="${r}" fill="none" stroke="var(--track)" stroke-width="${stroke}" />
            ${arcs}
          </svg>
          <div class="radial-gauge-center">
            <span class="radial-gauge-val">${covered}/${total === 1 && !covered ? 0 : matched + missing + preferredMatched + preferredMissing}</span>
            <span class="radial-gauge-sub">JD Skills</span>
          </div>
        </div>
        <div class="donut-legend">
          ${segments.map(s => `
            <div class="donut-legend-row">
              <span class="dot" style="background:${s.color};"></span>
              <span class="legend-label">${s.label}</span>
              <span class="legend-count">${s.val}</span>
            </div>
          `).join('')}
        </div>
      </div>
    `;
  }

  function escapeHtml(s) {
    return String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  global.ResumeIQ = global.ResumeIQ || {};
  global.ResumeIQ.charts = { scoreColor, radialGauge, horizontalBars, skillDonut };
})(window);
