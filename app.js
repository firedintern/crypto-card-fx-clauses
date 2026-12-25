(() => {
  const state = {
    cards: [],
    mode: "monthly", // "monthly" | "annual"
    monthlySpend: 2000,
    filter: "all", // "all" | "gap" | "self-custodial" | "custodial"
    search: "",
    sort: "max-desc"
  };

  const els = {
    modeBtns: document.querySelectorAll(".mode-btn"),
    spendInput: document.getElementById("spend-input"),
    spendSlider: document.getElementById("spend-slider"),
    spendSuffix: document.getElementById("spend-suffix"),
    spendEquiv: document.getElementById("spend-equiv"),
    presetBtns: document.querySelectorAll(".preset-btn"),
    statMinCost: document.getElementById("stat-min-cost"),
    statMaxCost: document.getElementById("stat-max-cost"),
    statMaxSub: document.getElementById("stat-max-sub"),
    statGapDelta: document.getElementById("stat-gap-delta"),
    statGapSub: document.getElementById("stat-gap-sub"),
    filterBtns: document.querySelectorAll(".filter-btn"),
    searchInput: document.getElementById("search-input"),
    sortSelect: document.getElementById("sort-select"),
    tbody: document.getElementById("fx-tbody"),
    countAll: document.getElementById("count-all"),
    countGap: document.getElementById("count-gap"),
    countSelf: document.getElementById("count-self"),
    countCust: document.getElementById("count-cust")
  };

  function fmtUsd(n) {
    return "$" + Math.round(n).toLocaleString("en-US");
  }

  function fmtUsdExact(n) {
    if (Math.abs(n - Math.round(n)) < 0.005) return "$" + Math.round(n).toLocaleString("en-US");
    return "$" + n.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  }

  function fmtPct(p) {
    return p.toFixed(2) + "%";
  }

  function esc(str) {
    return String(str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function getAnnualSpend() {
    return state.monthlySpend * 12;
  }

  function syncSpendControls() {
    const annual = getAnnualSpend();
    if (state.mode === "monthly") {
      els.spendSlider.min = "200";
      els.spendSlider.max = "10000";
      els.spendSlider.step = "100";
      els.spendSlider.value = String(Math.min(10000, Math.max(200, Math.round(state.monthlySpend))));
      els.spendInput.value = String(Math.round(state.monthlySpend));
      els.spendSuffix.textContent = "/ mo";
      els.spendEquiv.innerHTML = "= <strong>" + fmtUsd(annual) + " / yr</strong> non-USD card spend";
    } else {
      els.spendSlider.min = "2400";
      els.spendSlider.max = "120000";
      els.spendSlider.step = "1200";
      els.spendSlider.value = String(Math.min(120000, Math.max(2400, Math.round(annual))));
      els.spendInput.value = String(Math.round(annual));
      els.spendSuffix.textContent = "/ yr";
      els.spendEquiv.innerHTML = "= <strong>" + fmtUsd(state.monthlySpend) + " / mo</strong> non-USD card spend";
    }

    els.presetBtns.forEach(btn => {
      const m = Number(btn.dataset.monthly);
      btn.classList.toggle("active", Math.round(state.monthlySpend) === m);
    });
  }

  function updateSummaryStats() {
    const annual = getAnnualSpend();
    const minFee = Math.min(...state.cards.map(c => c.terms_fx_min_pct));
    // Highest active flat rate vs highest legal ceiling
    const highestFlat = state.cards.reduce((best, c) => {
      if (c.terms_fx_min_pct === c.terms_fx_max_pct && c.terms_fx_max_pct > best.terms_fx_max_pct) return c;
      return best;
    }, { name: "", terms_fx_max_pct: 0 });
    const highestCeiling = state.cards.reduce((best, c) => (c.terms_fx_max_pct > best.terms_fx_max_pct ? c : best), state.cards[0]);

    els.statMinCost.textContent = fmtUsd(annual * (minFee / 100)) + " / yr";
    els.statMaxCost.textContent = fmtUsd(annual * (highestFlat.terms_fx_max_pct / 100)) + " / yr";
    els.statMaxSub.textContent = highestFlat.name + " (" + fmtPct(highestFlat.terms_fx_max_pct) + " flat) · up to " + fmtUsd(annual * (highestCeiling.terms_fx_max_pct / 100)) + " at " + highestCeiling.name + " 3% ceiling";

    const etherfi = state.cards.find(c => c.id === "etherfi-cash");
    if (etherfi) {
      const headlineCost = annual * (etherfi.advertised_fx_pct_headline / 100);
      const termsMaxCost = annual * (etherfi.terms_fx_max_pct / 100);
      const delta = termsMaxCost - headlineCost;
      els.statGapDelta.textContent = "+" + fmtUsd(delta) + " / yr";
      els.statGapSub.textContent = "ether.fi Core: " + fmtUsd(headlineCost) + " at 0.50% vs " + fmtUsd(termsMaxCost) + " at 1.50% terms max";
    }
  }

  function getFilteredSorted() {
    const q = state.search.trim().toLowerCase();
    const annual = getAnnualSpend();

    const filtered = state.cards.filter(c => {
      if (state.filter === "gap" && !c.gap_flag) return false;
      if (state.filter === "self-custodial" && c.custody_bucket !== "self-custodial") return false;
      if (state.filter === "custodial" && c.custody_bucket !== "custodial") return false;
      if (!q) return true;
      const hay = [
        c.name,
        c.issuer_or_network,
        c.funding_model,
        c.advertised_fx,
        c.terms_quote,
        c.caveats,
        c.gap_badge || "",
        c.gap_note || ""
      ].join(" ").toLowerCase();
      return hay.includes(q);
    });

    filtered.sort((a, b) => {
      if (state.sort === "max-desc") {
        return (b.terms_fx_max_pct - a.terms_fx_max_pct) || (b.terms_fx_min_pct - a.terms_fx_min_pct) || a.name.localeCompare(b.name);
      }
      if (state.sort === "min-asc") {
        return (a.terms_fx_min_pct - b.terms_fx_min_pct) || (a.terms_fx_max_pct - b.terms_fx_max_pct) || a.name.localeCompare(b.name);
      }
      if (state.sort === "cost-desc") {
        const ca = annual * (a.terms_fx_max_pct / 100);
        const cb = annual * (b.terms_fx_max_pct / 100);
        return (cb - ca) || a.name.localeCompare(b.name);
      }
      return a.name.localeCompare(b.name);
    });

    return filtered;
  }

  function renderTable() {
    const rows = getFilteredSorted();
    const annual = getAnnualSpend();

    if (!rows.length) {
      els.tbody.innerHTML = '<tr><td colspan="5" class="empty-state">No cards match the current filter or search query.</td></tr>';
      return;
    }

    els.tbody.innerHTML = rows.map(c => {
      const rateStr = c.terms_fx_min_pct === c.terms_fx_max_pct
        ? fmtPct(c.terms_fx_min_pct)
        : fmtPct(c.terms_fx_min_pct) + " – " + fmtPct(c.terms_fx_max_pct);

      const rateClass = c.terms_fx_max_pct === 0
        ? "terms-rate zero"
        : (c.gap_flag ? "terms-rate copper" : "terms-rate");

      const minCost = annual * (c.terms_fx_min_pct / 100);
      const maxCost = annual * (c.terms_fx_max_pct / 100);
      const costStr = c.terms_fx_min_pct === c.terms_fx_max_pct
        ? fmtUsdExact(maxCost) + " / yr"
        : fmtUsdExact(minCost) + " – " + fmtUsdExact(maxCost) + " / yr";

      let deltaHtml = "";
      if (c.advertised_fx_pct_headline !== null && c.terms_fx_max_pct > c.advertised_fx_pct_headline) {
        const advCost = annual * (c.advertised_fx_pct_headline / 100);
        const diff = maxCost - advCost;
        deltaHtml = '<div class="cost-delta">+' + fmtUsdExact(diff) + "/yr vs " + fmtPct(c.advertised_fx_pct_headline) + " headline</div>";
      } else if (c.terms_fx_max_pct > c.terms_fx_min_pct) {
        deltaHtml = '<div class="cost-delta">±' + fmtUsdExact(maxCost - minCost) + "/yr range spread</div>";
      }

      const flatChip = c.flat_tx_fee_usd
        ? '<div class="flat-chip">+ $' + c.flat_tx_fee_usd.toFixed(2) + " / tx flat</div>"
        : "";

      const costSub = c.flat_tx_fee_usd
        ? '<div class="cost-sub">% fee only (+ $' + c.flat_tx_fee_usd.toFixed(2) + "/tx &amp; 0.5% top-up)</div>"
        : '<div class="cost-sub">at ' + fmtUsd(annual) + "/yr non-USD</div>";

      const badgeHtml = c.gap_flag
        ? '<span class="badge gap">' + esc(c.gap_badge || "FEE GAP") + "</span>"
        : '<span class="badge aligned">TERMS ALIGNED</span>';

      return (
        '<tr class="' + (c.gap_flag ? "has-gap" : "") + '">' +
          '<td>' +
            '<div class="card-name">' + esc(c.name) + '</div>' +
            '<div class="card-net">' + esc(c.issuer_or_network) + '</div>' +
            '<div class="card-model">' + esc(c.funding_model) + '</div>' +
            '<div class="badge-row">' + badgeHtml + '</div>' +
          '</td>' +
          '<td data-label="Advertised FX">' +
            '<div class="adv-text">' + esc(c.advertised_fx) + '</div>' +
            '<a class="adv-link" href="' + esc(c.advertised_url) + '" target="_blank" rel="noopener noreferrer">Advertised page ↗</a>' +
          '</td>' +
          '<td data-label="Documented Terms FX">' +
            '<div class="' + rateClass + '">' + rateStr + '</div>' +
            flatChip +
          '</td>' +
          '<td data-label="Annual FX Cost">' +
            '<div class="cost-main">' + costStr + '</div>' +
            costSub +
            deltaHtml +
          '</td>' +
          '<td data-label="Verbatim Legal Clause &amp; Caveats">' +
            '<blockquote class="quote-block">“' + esc(c.terms_quote) + '”</blockquote>' +
            '<div class="caveat-text">' + esc(c.caveats) + '</div>' +
            (c.gap_flag && c.gap_note ? '<div class="gap-note">Gap: ' + esc(c.gap_note) + '</div>' : '') +
            '<div class="src-meta">' +
              '<a href="' + esc(c.terms_url) + '" target="_blank" rel="noopener noreferrer">Primary terms ↗</a>' +
              '<span>Doc updated: ' + esc(c.terms_last_updated) + '</span>' +
              '<span>Checked: ' + esc(c.checked_date) + '</span>' +
            '</div>' +
          '</td>' +
        '</tr>'
      );
    }).join("");
  }

  function updateCounts() {
    els.countAll.textContent = String(state.cards.length);
    els.countGap.textContent = String(state.cards.filter(c => c.gap_flag).length);
    els.countSelf.textContent = String(state.cards.filter(c => c.custody_bucket === "self-custodial").length);
    els.countCust.textContent = String(state.cards.filter(c => c.custody_bucket === "custodial").length);
  }

  function renderAll() {
    syncSpendControls();
    updateSummaryStats();
    renderTable();
  }

  function bindEvents() {
    els.modeBtns.forEach(btn => {
      btn.addEventListener("click", () => {
        state.mode = btn.dataset.mode;
        els.modeBtns.forEach(b => b.classList.toggle("active", b === btn));
        renderAll();
      });
    });

    els.spendSlider.addEventListener("input", () => {
      const val = Number(els.spendSlider.value) || 0;
      state.monthlySpend = state.mode === "monthly" ? val : val / 12;
      renderAll();
    });

    els.spendInput.addEventListener("input", () => {
      const raw = Number(els.spendInput.value);
      if (Number.isNaN(raw) || raw < 0) return;
      const clamped = Math.min(state.mode === "monthly" ? 100000 : 1200000, raw);
      state.monthlySpend = state.mode === "monthly" ? clamped : clamped / 12;
      updateSummaryStats();
      renderTable();
      const annual = getAnnualSpend();
      if (state.mode === "monthly") {
        els.spendEquiv.innerHTML = "= <strong>" + fmtUsd(annual) + " / yr</strong> non-USD card spend";
        els.spendSlider.value = String(Math.min(10000, Math.max(200, Math.round(state.monthlySpend))));
      } else {
        els.spendEquiv.innerHTML = "= <strong>" + fmtUsd(state.monthlySpend) + " / mo</strong> non-USD card spend";
        els.spendSlider.value = String(Math.min(120000, Math.max(2400, Math.round(annual))));
      }
      els.presetBtns.forEach(btn => btn.classList.toggle("active", Math.round(state.monthlySpend) === Number(btn.dataset.monthly)));
    });

    els.presetBtns.forEach(btn => {
      btn.addEventListener("click", () => {
        state.monthlySpend = Number(btn.dataset.monthly);
        renderAll();
      });
    });

    els.filterBtns.forEach(btn => {
      btn.addEventListener("click", () => {
        state.filter = btn.dataset.filter;
        els.filterBtns.forEach(b => b.classList.toggle("active", b === btn));
        renderTable();
      });
    });

    els.searchInput.addEventListener("input", () => {
      state.search = els.searchInput.value;
      renderTable();
    });

    els.sortSelect.addEventListener("change", () => {
      state.sort = els.sortSelect.value;
      renderTable();
    });
  }

  async function init() {
    try {
      const res = await fetch("./data/cards.json");
      if (!res.ok) throw new Error("HTTP " + res.status);
      const data = await res.json();
      state.cards = data.cards || [];
    } catch {
      state.cards = (window.__CARDS_DATA__ && window.__CARDS_DATA__.cards) || [];
    }
    updateCounts();
    bindEvents();
    renderAll();
  }

  init();
})();
