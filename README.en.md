<div align="center">

<img src="apps/mobile/assets/icon/icon.png" width="128" alt="SpendMate" />

# SpendMate

**Manage spending. Your way.**

A personal expense-management app for iPhone

![Version](https://img.shields.io/badge/Version-6.0.5-005548)
![Platform](https://img.shields.io/badge/Platform-iOS-black)
![iOS](https://img.shields.io/badge/iOS-17%2B-blue)
![License](https://img.shields.io/badge/License-Apache%202.0-orange)
![Languages](https://img.shields.io/badge/Languages-10-green)

[English](#introduction) · [Tiếng Việt](README.md)

[Download IPA](https://github.com/nbhoang100/SpendMate/releases/latest) · [SideStore Source](https://github.com/nbhoang100/SpendMate/releases/latest/download/spendmate-source.json) · [Build Status](https://github.com/nbhoang100/SpendMate/actions)

</div>

---

## Introduction

SpendMate is a personal expense-management app for iPhone, built on the open-source
[6pm](https://github.com/at6pm/6pm) project by Odd Eggs Studio.

Unlike 6pm, SpendMate is **expenses only — no income**: no income entry, no income
statistics, every screen and report is about money spent. Your data stays on your device.

## Main features

### Onboarding

- Asks for real notification permission on the device (daily spending reminders and
  bill-due alerts).
- Welcome screen with the orange cat and a greeting that follows the real time of day
  (morning / afternoon / evening).
- Set your name (skippable) — the home screen reads "Spending of {name}".
- Fixed bills: coming soon, in a later version.
- A ready screen before entering the app.

### Today

- The orange-cat card "Spending with you" — tap the cat and it releases hearts;
  scroll up and it collapses into a slim bar.
- Monthly spending calendar; days with attached photos show stacked photos
  (up to 3 photos + "+N").
- Tap a day for details as a List or a Timeline (the Timeline shows photos + time).
- Spending-analysis card: the message changes with how much you spent today; thresholds
  and messages are editable in Settings → Spending analysis.
- Recent spending: the latest expenses of the month.
- The + menu: Scan QR, Take photo, Choose photo, Add expense.

### Reports

- Month total, daily average, top spending category.
- Monthly spending chart (6 months / full year) — expenses only.
- Set, edit and delete a limit per category; see spent vs. limit.
- Export reports to Excel.

### Journal

- Expenses grouped by day, with a daily total.
- Search transactions (with or without diacritics).
- Filters: Spent / With photo.
- Transaction details, attached photos shown large.

### Settings

- Expense categories: add / edit / delete, pick from 24 icons.
- Spending analysis: edit 2 thresholds and 3 messages for daily spending levels.
- QR payment: pick 3 bank apps to open after saving a QR payment.
- SpendMate Utilities: QR payment, Calendar settings, Appearance, Currency, Widget settings.
- Light / Dark appearance (applies immediately) + 10 theme previews.
- Language: 10 languages + Follow phone.
- Currency: VND (other currencies coming soon).
- Privacy & security: backup, carry history, export data.
- Check for updates, delete all data.
- SpendMate Pro, Fixed bills, Budget: coming soon, in a later version.

### QR payment

- Scan a VietQR code, enter the amount, pick a category and a bank app, save as an expense.
- Tapping Save opens the chosen bank app to pay; the expense only counts once
  payment is confirmed.

### Home-screen widget

- 3 styles: Today, This month, Quick — picked in Settings → Widget settings.
- Shows real data from the app; tapping the widget opens Widget settings.
- The Quick style shows today's remaining amount against the daily threshold + a
  spent progress bar.
- Live Activity and quick controls (scan QR, quick add) from the Lock Screen /
  Control Center (iOS 18).

### Languages

Tiếng Việt · English · 日本語 · 한국어 · 简体中文 · ไทย · Bahasa Indonesia · Español ·
Français · Deutsch — plus Follow phone.

## Install

Requires an iPhone running iOS 17 or later.

1. Go to [GitHub Releases](https://github.com/nbhoang100/SpendMate/releases).
2. Download the IPA file.
3. Install with SideStore.

### SideStore Source

    https://github.com/nbhoang100/SpendMate/releases/latest/download/spendmate-source.json

### Updates

The app checks for a new version every time it opens. When one is available, it shows
a blocking update screen (no skip button) — tap "Update now" to open the release page
and download the new version.

Back up your data before upgrading.

## Privacy

- Your financial data stays on your device.
- No bank passwords required.
- No direct money transfers — payments go through your own bank app.
- Backup and restore supported.

## Tech

| Part | Technology |
| --- | --- |
| Mobile | Expo, React Native |
| Languages | TypeScript, Swift |
| Animation | Reanimated, Skia |
| Database | SQLite |
| Native | SwiftUI, WidgetKit, ActivityKit, AppIntents |
| CI/CD | GitHub Actions |

## Project structure

| Directory | Contents |
| --- | --- |
| apps/mobile | The iPhone app |
| apps/api | Backend API |
| apps/web | The original project website |
| packages/domain | Business logic |
| packages/theme | Appearance |
| packages/i18n | Languages |
| design/prototype | Design prototypes |
| docs | Technical docs |

## Development

Requires Node.js 24 or later and pnpm 12.

    pnpm install
    pnpm -r run typecheck
    pnpm -r run test

Build the IPA with [GitHub Actions](https://github.com/nbhoang100/SpendMate/actions/workflows/build-ipa.yml):
push a `spendmate-v*` tag (e.g. `spendmate-v6.0.3`) to the `spendmate` branch and the
workflow builds and publishes the IPA. Current release branch: `spendmate`.

## Versions

- **6.0.5** (2026-12-11) — current release: fixes after testing 6.0.2 — lower welcome
  cluster, bigger demo chart; Today gold card more prominent, Recent list stretched
  toward the tab bar, Add Expense categories back to a 2-row grid; Settings animations
  synced and buttons no longer hidden behind the tab bar; widget previews show real
  data, only 3 styles remain.
- **6.0.2** (2026-12-11) — new welcome and Today screens, Spending
  analysis, QR payment, SpendMate Utilities, widget in 3 styles with real data.
- **6.0.1** (2026-12-11) — fixes after 6.0.0.
- **6.0.0** (2026-12-11) — Big Update V2: expenses only, fully redesigned interface.
- **5.0.5** — the release before Big Update V2.

See [release notes](release-notes.md) for other changes.

## Origin and license

SpendMate is a customized build based on [6pm](https://github.com/at6pm/6pm) by
[Odd Eggs Studio](https://oddeggs.studio).

It is not an official 6pm release.

Original author credits and copyright notices are kept.

[Apache License 2.0](LICENSE).

---

<div align="center">

**SpendMate**

Your money. Your rhythm. Your way.

</div>
