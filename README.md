# ⚡ FastResults

A lightweight, **100% browser-rendered, mobile-first** test app for checking exam results directly in your browser—with **zero servers, zero databases, zero caching, and zero data storage**.

### 🌐 Live App
👉 **[https://project-gmc-result-finder.studentcouncil26gmchtrl.workers.dev/](https://project-gmc-result-finder.studentcouncil26gmchtrl.workers.dev/)**

---

## ✨ Features

- **📱 Mobile-First Phone UI**: Tactile Soft UI built for phones with safe-area support, PWA home-screen install (`manifest.json`), and responsive desktop scaling.
- **🔒 Zero Data Storage**: No backend server, no database, no cache, no `localStorage`, no `sessionStorage`, no cookies, and no analytics. Every lookup is 100% live and cleared when you hit **Clear** or close the tab.
- **🔢 Batch Range & Custom List Lookup**: Check a contiguous `Start → End` roll range or paste a custom list of roll numbers directly in your browser with configurable **Parallel Requests** (`1–5`), **Delay**, **Skip Not Found**, live progress bar, and **Stop** button.
- **📥 Client-Side CSV & Styled Excel (`.xlsx`) Export**: Export results directly from your browser as `.csv` or a styled `.xlsx` workbook (navy headers, color-coded `PASS`/`FAIL` cells, formatted columns) with zero external libraries or servers.
- **🔎 In-Memory Search, Filter & Sort**: Filter retrieved records by roll/name/college, `All / PASS / FAIL` pills, sort by marks or status, and tap any record to view its full subject & marks-in-words breakdown.
- **☁️ Cloudflare Pages Free Tier Ready**: 100% static HTML, CSS, and vanilla JS (~50 KB total + 3.8 KB icon). Uses **0 Cloudflare Worker invocations** and takes advantage of Cloudflare's **unlimited static bandwidth and requests**.
- **🗂️ Multi-Term Switcher**: Automatically shows tappable term pills when multiple exam terms are available.
- **🌓 Auto Light & Dark Mode**: Matches your phone's system theme with a one-tap toggle.
- **🖨️ Print / Save PDF**: Clean print layout for saving results as PDF directly from your browser.

---

## 📸 Screenshots

| ☀️ Search Result | 🔢 Batch Range | 🌙 Settings (Dark) |
| :---: | :---: | :---: |
| <img src="screenshots/mobile_light.png" alt="Search Result" width="260"> | <img src="screenshots/mobile_batch.png" alt="Batch Range" width="260"> | <img src="screenshots/mobile_dark.png" alt="Settings Dark Mode" width="260"> |

---

## 📁 Project Structure

```text
project_gmc_result_finder/
├── index.html          # Mobile-first single-page app
├── style.css           # Soft UI stylesheet (Light, Dark & Print modes)
├── app.js              # Pure client-side fetch, range worker & .xlsx/.csv exporter
├── manifest.json       # PWA manifest for mobile "Add to Home Screen"
├── _headers            # Cloudflare Pages caching & privacy headers
├── icon.png            # Optimized 3.8 KB app icon
├── screenshots/        # Clean mobile UI screenshots (Light & Dark)
└── README.md
```

---

## ☁️ Deploy on Cloudflare Pages (Free Tier)

1. Open **Cloudflare Dashboard** → **Workers & Pages** → **Create** → **Pages** → **Connect to Git**.
2. Select this repository and set:
   - **Framework preset:** `None`
   - **Build command:** *(leave empty)*
   - **Build output directory:** `/`
3. Click **Save and Deploy**.

---

## 💻 Local Preview

```bash
python3 -m http.server 8000
```

Then open `http://127.0.0.1:8000/`.

---

## 📄 License

See [LICENSE](LICENSE) for details.
