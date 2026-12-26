# crypto-card-fx-clauses

Advertised foreign-exchange fees on active crypto and stablecoin cards, placed side by side with the verbatim wording in each issuer's own cardholder agreement or official fee schedule.

Live site: https://firedintern.github.io/crypto-card-fx-clauses/

![Desktop preview](assets/preview-desktop.png)

## Why this exists

Marketing pages and comparison tables routinely quote a single headline FX number ("0% FX", "0.5% FX margin") while the actual cardholder terms stack a base foreign transaction fee with a tier add-on, reserve a higher legal ceiling, add a flat per-transaction surcharge, or layer a separate cross-border fee.

Every row in this dataset was verified directly against primary issuer documentation on **25 Dec 2026**.

## What's inside

- `index.html`, `styles.css`, `app.js` — Static GitHub Pages site styled with the `@firedintern` **Obsidian Rail** design system, including an interactive monthly/annual non-USD spend calculator, search, custody/gap filters, and sortable table.
- `data/cards.json` — Structured dataset of 10 active crypto cards with documented min/max FX percentages, verbatim quotes, caveats, and primary URLs.
- `sources.md` — Dated audit trail with document update timestamps and verbatim clauses so future fee changes can be diffed.
- `assets/og-card.png` — 1200×630 Open Graph preview card.

## Data schema (`data/cards.json`)

Each card object includes:
- `name`, `issuer_or_network`, `funding_model`, `custody_bucket`
- `advertised_fx`, `advertised_url`
- `terms_fx_min_pct`, `terms_fx_max_pct`, `flat_tx_fee_usd`
- `terms_quote`, `caveats`, `gap_flag`, `gap_badge`, `gap_note`
- `terms_url`, `terms_last_updated`, `checked_date`

## Verification date

Last verified: **2026-12-25** by [@firedintern](https://x.com/firedintern).
