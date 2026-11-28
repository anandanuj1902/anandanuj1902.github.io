# Anuj Anand — Portfolio Website

Starter portfolio built with clean, zero-dependency HTML, CSS, and JavaScript, pre-populated with verified competitive programming statistics from **Codeforces (`__anuj`)** and **LeetCode (`coleworld223`)**.

Live site: **https://anandanuj1902.github.io/**

## Project Structure

```text
portfolio-anuj/
├── index.html              # Semantic page structure & Open Graph metadata
├── styles.css              # Dark/light theme tokens, responsive grid, charts
├── app.js                  # Interactive SVG rating chart, histogram, tabs, live CF sync
├── data/
│   ├── config.js           # EDIT THIS: bio, links (LinkedIn/Email/Resume), projects, experience
│   └── stats.js            # Auto-generated Codeforces & LeetCode stats snapshot
├── scripts/
│   └── sync-stats.ps1      # One-command updater to refresh data/stats.js from live APIs
└── assets/
    └── favicon.svg         # Site icon
```

## How to Extend Later

1. **Add social links, email, or resume**: Open `data/config.js` and fill in `profile.links.linkedin`, `profile.links.email`, or `profile.links.resume`. Empty strings stay hidden automatically.
2. **Add new projects**: Append an object to `projects` in `data/config.js`.
3. **Add internships or work experience**: Add an entry to `experience` in `data/config.js` — the Experience section and nav link appear automatically.
4. **Refresh Codeforces & LeetCode stats**:
   ```powershell
   powershell -ExecutionPolicy Bypass -File .\scripts\sync-stats.ps1
   ```
5. **Preview locally**: Double-click `index.html` in File Explorer (no build step or local server required).
6. **Publish updates**:
   ```powershell
   git add .
   git commit -m "Update portfolio"
   git push
   ```
   GitHub Pages updates automatically within ~30–60 seconds.
