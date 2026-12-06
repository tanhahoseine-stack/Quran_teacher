# Changelog

## 1.1.0

- **Verse counting**: every entry shows its verse count (Madinah Mushaf page table); surah recitation counts the exact verses. New frontmatter property `قرآن_آیات`.
- **Daily recitation rank** (narration from Imam al-Baqir (a.s.), al-Kafi 2/612): 10 verses (not among the heedless), 50 (ذاکرین), 100 (قانتین), 200 (خاشعین), 300 (فائزین), 500 (مجتهدین), 1000 (قنطار). Rank card with progress to the next rank and days per rank; rank preview while logging; rank written to the daily note and to the new frontmatter property `قرآن_رتبه`. The card can be hidden in the settings.
- **Tabs**: the end-of-day report moved into the logging card as a second tab next to *Log recitation* (which still contains *Continue khatm* and *Surah reading*). Values typed in a tab are kept when switching. The tab appears when the end-of-day questions are enabled.
- **Quick-log sidebar**: new right-sidebar view with only the logging card and the end-of-day tab. Ribbon icon (pencil) and command "باز کردن ثبت سریع تلاوت در سایدبار".
