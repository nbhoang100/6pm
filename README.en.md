<div align="center">

<img src="apps/mobile/assets/icon/icon.png" width="128" alt="SpendMate" />

# SpendMate

**Your money. Your rhythm. Your way.**

Personal Finance Companion for iPhone

![Version](https://img.shields.io/badge/Version-6.0.2-005548)
![Platform](https://img.shields.io/badge/Platform-iOS-black)
![License](https://img.shields.io/badge/License-Apache%202.0-orange)

[Tiếng Việt](README.md) · English

[Download IPA](https://github.com/nbhoang100/SpendMate/releases/latest) · [SideStore Source](https://github.com/nbhoang100/SpendMate/releases/latest/download/spendmate-source.json)

</div>

## About

SpendMate is a customized personal finance companion for iPhone, based on the open-source 6pm project.

## ✅ Big Update V2 — 6.0.2 (ready to release)

> **6.0.1 has been released. 6.0.2 is the correction release following Boss's approved fix list after testing 6.0.1 on a real iPhone.** `APP_VERSION` is now **6.0.2** — tagging `spendmate-v6.0.2` will trigger the GitHub Actions IPA build and release. The mandatory update mechanism is unchanged — installed 6.0.1 copies will show the forced update screen.

Current progress:

- ✅ **Opening flow completed:** real notification-permission request, orange-cat welcome screen, “What's your name?” step, fixed-bills “coming soon” step and Ready screen.
- ✅ **Item 1 Today completed:** orange-cat card, expense calendar with stacked photos, day details, monthly analysis, the + menu and the 8-category Add Expense sheet.
- ✅ **Item 3 Reports completed:** spending donut, daily average, top category, category search, per-category limits, Excel export and expense-only 6-month/full-year trends.
- ✅ **Item 4 Journal completed:** accent-insensitive transaction search, Spent / With photos filters, expenses grouped by day, List/Timeline day view, transaction details and full-size photo viewing.
- ✅ **Item 5 Settings completed:** SpendMate Pro card, 6 settings groups, Categories screen (add/edit/delete, 24 icons), Language, light/dark appearance with 10 theme previews, Privacy & security with CSV/Sheets export, update check and delete-all-data.
- 🔧 **6.0.2 fixes per the approved list:** welcome (bottom-pinned “Bắt đầu thôi” button, open-eyed smiling cat, time-of-day greeting from the real clock); Today (bigger slogan, open-eyed smiling cat, smooth collapse with no overlapping text, analysis card that rewords itself by the day's spend, QR sheet without the note field + two swipeable icon rows + 3 bank apps under the keypad, Add Expense with a large square photo card + long-press category reorder); Settings (synced Categories animation, compact Add Category sheet with all 24 icons + low Hủy/Lưu, new Spending analysis and QR payment screens, the 5 utilities grouped under Tiện ích SpendMate); Widget (real numbers in the 3 Today / This month / Quick styles, tapping opens the widget settings screen).
- ✅ **All six items are complete and merged into `spendmate` — 6.0.1 has been released; 6.0.2 is waiting for the `spendmate-v6.0.2` tag to trigger the build.**
- ⏳ Tagging `spendmate-v6.0.2` will build and release **6.0.2**. Installed 6.0.1 copies will then show the mandatory update screen.

These fixes will be included in 6.0.2 once the tag is created and the build finishes.

## Features

- Monthly transaction calendar.
- Income and expense diary.
- Search and transaction filters.
- Weekly, monthly and yearly reports.
- Budget planning and savings pots.
- Recurring bills and payment reminders.
- Numeric keypad and voice input.
- Up to three photos when recording a transaction.
- VietQR scanning.
- AI financial companion.
- Debt tracking.
- Data backup and restoration.
- In-app version checking.
- Eleven visual themes and ten languages.

## Version 5.0.5

- The recent-entries section sits in a fixed frame exactly three rows high and scrolls inside it; the calendar keeps its size and is no longer squeezed when there are many entries.
- Split expenses and wallet selection are gone from the whole app, including wallet management in Settings; the quick-add screen is simpler — only the category row and keypad remain, and every entry defaults to the main wallet.
- The four diary filter chips (All / Income / Expense / With photos) are now perfectly even: same height, padding and border, with selection changing only the background and text colour.
- The report period selector (Week/Month/Year) is square: the frame splits into three equal segments, the pill slides neatly inside it, with uniform corners and a fixed height.
- The income-choice screen now matches the paper-receipt style: all four choices in a single taped, torn-edge ticket, paper-toned chart tiles and a green check on selection.
- The day photo grid shows real photos: four small square tiles per row, captions (category and amount) below each photo, and tapping one opens a full-screen viewer to swipe through the day's photos.
- A new onboarding step asks for your name (step 2 of 4); the home title becomes “{name}’s spending”. Existing users are asked once on first launch and can change the name anytime in Settings.
- When a new version is out, the app shows a blocking full-screen update screen with only an “Update now” button and no “Later” option; it checks on every launch.

## Version 5.0.4

- The welcome overview card is fixed: nearly full-width, salary and electricity labels clearly outside the card, seven evenly waved bars with no towering green bar.
- The diary drops the grey panel: the search box and filter chips stand separately on warm paper, and the empty state has a receipt illustration, an invitation and a first-transaction button.
- The home screen becomes a single receipt: money in, money out, the next bill, what's left and a per-day limit; a white calendar on warm paper, today in amber, income/expense dots and a recent-entries section.
- Settings becomes receipt tickets on warm paper: each group is its own taped, torn-edge ticket with numbered headings, descriptive rows, savings-pot progress inline and a notification toggle right on the row.

## Version 5.0.3

- The welcome screen has a weekly overview card with a bar chart and floating salary and electricity labels.
- The "as it comes" screen is gone: irregular income goes straight to fixed bills, lasting until month end by default.
- The home screen is a warm paper receipt: receipt-style calendar and income/expense totals.
- The diary search field is its own bordered box, separate from the All/Income/Expense/With-photos filters.
- Reports are a receipt summary: paper slip, dashed rules and a barcode, keeping period switching and the category chart.
- The calendar shows up to 3 small photos in the corner of a day cell, a +N badge for more, and tapping it reveals all of the day's photos.
- The photo menu is receipt-styled; choosing Take photo opens the camera straight away, and the amount comes after the shot.

## Version 5.0.2

- A more compact calendar that shows photos by day and the selected day's totals. The camera button sits between the add-income and add-expense buttons.
- Reports show the amount spent over income, an income-vs-expense comparison bar and a category chart. Tap a category to see its expenses for the period.
- The diary shows photo thumbnails and daily net totals for confirmed transactions matching the filter.

## Version 5.0.1

- Select a day on the Today calendar to view its totals. Tap the selected day again to open the transaction from its photo.
- Use **With photos** in the diary to find transactions with attachments.
- Compare income and expenses by week, month or year in Reports.

See the [release notes](release-notes.md) for the full update.

## Version 3.0.0

Redesigned screens, batched calendar queries, cached image thumbnails, reduced off-screen animation work and improved navigation.

Actual performance depends on device and usage.

## Installation

Requires iOS 17 or later and a compatible sideloading tool.

Download the IPA from [GitHub Releases](https://github.com/nbhoang100/SpendMate/releases).

SideStore source:

    https://github.com/nbhoang100/SpendMate/releases/latest/download/spendmate-source.json

Release assets become available after successful publication.

Back up your data before updating.

## Development

Requires Node.js 24, pnpm 12 and compatible Xcode tools.

    pnpm install
    pnpm -r --if-present run typecheck
    pnpm -r --if-present run test

Built with Expo, React Native, TypeScript, Swift, SQLite, Reanimated and Skia.

[GitHub Actions](https://github.com/nbhoang100/SpendMate/actions/workflows/build-ipa.yml).

Current release branch: `spendmate`. Big Update V2 has been merged from `big-update-v2` into `spendmate`.

## Credits and license

Based on [6pm](https://github.com/at6pm/6pm) by [Odd Eggs Studio](https://oddeggs.studio).

SpendMate is an independent customized fork, not an official 6pm release.

Original copyright and attribution notices are retained.

[Apache License 2.0](LICENSE).
