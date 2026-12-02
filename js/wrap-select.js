// ============================================================================
// KOMPONEN DROPDOWN BERBALUT TEKS PENUH (TANPA PEMOTONGAN "...")
// Membolehkan guru melihat keseluruhan ayat SK & SP dalam paparan tertutup
// mahupun semasa senarai pilihan dibuka (Harian & RPH Seminggu).
// ============================================================================

(function () {
  const ENHANCED_MAP = new WeakMap();

  function formatOptionParts(opt) {
    if (!opt) return { code: '', desc: '' };
    const fullDesc = opt.getAttribute('data-desc') || opt.getAttribute('data-spdesc') || '';
    const skCodeAttr = opt.getAttribute('data-skcode') || '';
    const rawText = String(opt.textContent || '').trim();

    if (fullDesc) {
      // Untuk RPH Seminggu ("SK 3.4 | SP 3.4.1 — ...")
      if (/^SK\s+/i.test(rawText) && skCodeAttr && opt.value) {
        return { code: `SK ${skCodeAttr} • SP ${opt.value}`, desc: fullDesc };
      }
      if (opt.value) {
        return { code: opt.value, desc: fullDesc };
      }
      return { code: '', desc: fullDesc };
    }

    const m = rawText.match(/^([0-9]+(?:\.[0-9]+)*)\s*[—–-]\s*(.+)$/);
    if (m) {
      return { code: m[1], desc: m[2] };
    }
    return { code: '', desc: rawText };
  }

  function closeAllWrapDropdowns(exceptWrap = null) {
    document.querySelectorAll('.wrap-select-root[data-open="true"]').forEach(root => {
      if (root === exceptWrap) return;
      root.setAttribute('data-open', 'false');
      const menu = root.querySelector('.wrap-select-menu');
      const btn = root.querySelector('.wrap-select-trigger');
      if (menu) menu.classList.add('hidden');
      if (btn) btn.setAttribute('aria-expanded', 'false');
    });
  }

  function renderWrapSelectUI(sel) {
    const state = ENHANCED_MAP.get(sel);
    if (!state || state.isRendering) return;
    state.isRendering = true;

    try {
      const { triggerText, menu, trigger } = state;
      const isDisabled = Boolean(sel.disabled);
      trigger.disabled = isDisabled;
      trigger.classList.toggle('opacity-60', isDisabled);
      trigger.classList.toggle('cursor-not-allowed', isDisabled);

      const options = Array.from(sel.options || []);
      const selectedOpt = sel.selectedIndex >= 0 ? options[sel.selectedIndex] : options[0];

      if (selectedOpt) {
        const { code, desc } = formatOptionParts(selectedOpt);
        triggerText.innerHTML = code
          ? `<span class="inline-block px-1.5 py-0.5 mr-1.5 rounded bg-navy text-white dark:bg-tealbrand text-[10px] font-bold align-middle">${escapeHtml(code)}</span><span class="align-middle">${escapeHtml(desc)}</span>`
          : `<span>${escapeHtml(desc)}</span>`;
      } else {
        triggerText.innerHTML = '<span class="text-slate-400">Tiada pilihan</span>';
      }

      if (options.length === 0) {
        menu.innerHTML = '<div class="px-3 py-2.5 text-xs text-slate-400 italic">Tiada pilihan tersedia.</div>';
        return;
      }

      const frag = document.createDocumentFragment();
      options.forEach((opt, idx) => {
        const { code, desc } = formatOptionParts(opt);
        const isSelected = idx === sel.selectedIndex || (sel.value !== '' && opt.value === sel.value);
        const itemBtn = document.createElement('button');
        itemBtn.type = 'button';
        itemBtn.className = [
          'w-full text-left px-3 py-2 text-xs leading-relaxed whitespace-normal break-words flex items-start gap-2 transition-colors border-b border-slate-100 dark:border-slate-800 last:border-b-0',
          isSelected
            ? 'bg-tealbrand/12 dark:bg-tealbrand/25 text-navy dark:text-white font-semibold'
            : 'hover:bg-slate-50 dark:hover:bg-navy-800 text-slate-700 dark:text-slate-200'
        ].join(' ');

        const badgeHtml = code
          ? `<span class="shrink-0 mt-0.5 px-1.5 py-0.5 rounded text-[10px] font-bold ${isSelected ? 'bg-tealbrand text-white' : 'bg-slate-200/80 dark:bg-navy-700 text-navy dark:text-mintbrand'}">${escapeHtml(code)}</span>`
          : '';

        const checkHtml = isSelected
          ? `<span class="shrink-0 mt-0.5 text-tealbrand dark:text-mintbrand font-bold">✓</span>`
          : `<span class="shrink-0 w-3"></span>`;

        itemBtn.innerHTML = `${checkHtml}${badgeHtml}<span class="flex-1 min-w-0 whitespace-normal break-words">${escapeHtml(desc)}</span>`;

        itemBtn.addEventListener('click', (ev) => {
          ev.stopPropagation();
          if (sel.disabled) return;
          sel.selectedIndex = idx;
          sel.value = opt.value;
          closeAllWrapDropdowns();
          renderWrapSelectUI(sel);
          sel.dispatchEvent(new Event('change', { bubbles: true }));
        });

        frag.appendChild(itemBtn);
      });

      menu.innerHTML = '';
      menu.appendChild(frag);
    } finally {
      state.isRendering = false;
    }
  }

  function enhanceWrapSelect(selOrId) {
    const sel = typeof selOrId === 'string' ? document.getElementById(selOrId) : selOrId;
    if (!sel) return;
    if (ENHANCED_MAP.has(sel)) {
      renderWrapSelectUI(sel);
      return;
    }

    // Sembunyikan <select> asal secara visual tetapi kekalkan dalam DOM untuk keserasian 100%
    sel.classList.add('sr-only');
    sel.setAttribute('tabindex', '-1');
    sel.setAttribute('aria-hidden', 'true');

    const root = document.createElement('div');
    root.className = 'wrap-select-root relative w-full min-w-0';
    root.setAttribute('data-open', 'false');

    // Pindahkan kelas col-span-* ke root jika select berada terus di dalam CSS grid
    Array.from(sel.classList).forEach(cls => {
      if (/^(?:sm:|md:|lg:|xl:|2xl:)?col-span-/.test(cls)) {
        root.classList.add(cls);
        sel.classList.remove(cls);
      }
    });

    const trigger = document.createElement('button');
    trigger.type = 'button';
    trigger.id = `${sel.id}-wrap-btn`;
    trigger.setAttribute('aria-haspopup', 'listbox');
    trigger.setAttribute('aria-expanded', 'false');
    trigger.className = 'wrap-select-trigger w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-navy-900 px-3 py-2 text-xs text-left text-slate-800 dark:text-slate-100 hover:border-tealbrand focus:outline-none focus:ring-2 focus:ring-tealbrand flex items-start justify-between gap-2 transition-colors shadow-2xs';

    const triggerText = document.createElement('span');
    triggerText.className = 'flex-1 min-w-0 whitespace-normal break-words leading-relaxed';

    const chevron = document.createElement('span');
    chevron.className = 'shrink-0 mt-0.5 text-slate-500 dark:text-slate-400';
    chevron.innerHTML = `<svg class="w-4 h-4" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M19 9l-7 7-7-7"/></svg>`;

    trigger.appendChild(triggerText);
    trigger.appendChild(chevron);

    const menu = document.createElement('div');
    menu.id = `${sel.id}-wrap-menu`;
    menu.setAttribute('role', 'listbox');
    menu.className = 'wrap-select-menu hidden absolute left-0 right-0 mt-1.5 z-50 max-h-72 overflow-y-auto rounded-xl border border-tealbrand/40 dark:border-tealbrand/50 bg-white dark:bg-navy-900 shadow-2xl ring-1 ring-black/5';

    root.appendChild(trigger);
    root.appendChild(menu);
    sel.parentNode.insertBefore(root, sel.nextSibling);

    trigger.addEventListener('click', (ev) => {
      ev.stopPropagation();
      if (sel.disabled) return;
      const isOpen = root.getAttribute('data-open') === 'true';
      closeAllWrapDropdowns(isOpen ? null : root);
      const nextOpen = !isOpen;
      root.setAttribute('data-open', nextOpen ? 'true' : 'false');
      menu.classList.toggle('hidden', !nextOpen);
      trigger.setAttribute('aria-expanded', nextOpen ? 'true' : 'false');
      if (nextOpen) renderWrapSelectUI(sel);
    });

    // Segerakkan apabila pilihan atau atribut disabled pada <select> berubah
    const observer = new MutationObserver(() => renderWrapSelectUI(sel));
    observer.observe(sel, { childList: true, attributes: true, attributeFilter: ['disabled'] });

    // Pintas setter .value supaya perubahan melalui kod terus kemas kini UI
    const proto = HTMLSelectElement.prototype;
    const valDesc = Object.getOwnPropertyDescriptor(proto, 'value');
    if (valDesc && valDesc.set && valDesc.get) {
      Object.defineProperty(sel, 'value', {
        configurable: true,
        get() {
          return valDesc.get.call(this);
        },
        set(v) {
          valDesc.set.call(this, v);
          renderWrapSelectUI(this);
        }
      });
    }

    sel.addEventListener('change', () => renderWrapSelectUI(sel));

    ENHANCED_MAP.set(sel, { root, trigger, triggerText, menu, isRendering: false });
    renderWrapSelectUI(sel);
  }

  function enhanceAllWrapSelects() {
    ['input-guru', 'input-tingkatan', 'input-kelas', 'input-sk-1', 'input-sp-1', 'input-sk-2', 'input-sp-2'].forEach(enhanceWrapSelect);
    document.querySelectorAll('select[id^="w-sp-"], select[id^="w-sp2-"]').forEach(enhanceWrapSelect);
  }

  document.addEventListener('click', (ev) => {
    if (!ev.target.closest('.wrap-select-root')) {
      closeAllWrapDropdowns();
    }
  });

  document.addEventListener('keydown', (ev) => {
    if (ev.key === 'Escape') {
      closeAllWrapDropdowns();
    }
  });

  window.enhanceWrapSelect = enhanceWrapSelect;
  window.enhanceAllWrapSelects = enhanceAllWrapSelects;
  window.syncWrapSelectUI = renderWrapSelectUI;

  window.addEventListener('DOMContentLoaded', () => {
    enhanceAllWrapSelects();
    const weeklyContainer = document.getElementById('weekly-planner-container');
    if (weeklyContainer) {
      let pendingWeeklyEnhance = false;
      const wObs = new MutationObserver(() => {
        if (pendingWeeklyEnhance) return;
        pendingWeeklyEnhance = true;
        requestAnimationFrame(() => {
          pendingWeeklyEnhance = false;
          document.querySelectorAll('select[id^="w-sp-"], select[id^="w-sp2-"]').forEach(sel => {
            if (!ENHANCED_MAP.has(sel)) enhanceWrapSelect(sel);
          });
        });
      });
      // Hanya pantau childList terus pada weeklyContainer (tiada subtree untuk elak gelung tak terhingga!)
      wObs.observe(weeklyContainer, { childList: true });
    }
  });
})();
