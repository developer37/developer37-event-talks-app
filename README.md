# BigQuery Release Hub

> A sleek, real-time dashboard for tracking Google BigQuery release notes — with a built-in tweet composer to share updates instantly on X / Twitter.

![Python](https://img.shields.io/badge/Python-3.10+-3776AB?style=flat-square&logo=python&logoColor=white)
![Flask](https://img.shields.io/badge/Flask-3.0.3-000000?style=flat-square&logo=flask&logoColor=white)
![License](https://img.shields.io/badge/License-MIT-green?style=flat-square)

---

## ✨ Features

- 🔄 **Live Feed** — Fetches BigQuery release notes directly from Google's official Atom XML feed on demand
- 🗂️ **Category Filtering** — Filter updates by Features, Changed, Deprecated, Bug Fixes, and General
- 🔍 **Real-time Search** — Instant keyword search across dates, categories, and content
- 🃏 **Card-based UI** — Scrollable list of release notes with shimmer loading skeletons
- 📄 **Rich Detail View** — Full HTML-rendered content panel with a link to the original docs
- 🐦 **Tweet Composer** — Pre-filled tweet drafts with proper Twitter character counting (URLs = 23 chars)
- 🔔 **Toast Notifications** — Slide-in success/error feedback toasts
- 📱 **Responsive** — Two-column desktop layout, stacks vertically on mobile

---

## 🖼️ App Layout

```
┌────────────────────────────────────────────────────┐
│  HEADER: BigQuery Release Hub  |  Refresh Feed     │
├──────────────────────┬─────────────────────────────┤
│  FEED PANEL (45%)    │  DETAIL PANEL (55%)         │
│                      │                             │
│  [Search Bar]        │  Category Badge | Date      │
│  [Filter Pills]      │  Release Title              │
│                      │  [Original Notes ↗]         │
│  ┌──────────────┐    │                             │
│  │ Release Card │    │  Rich HTML Content Body     │
│  └──────────────┘    │  (scrollable)               │
│  ┌──────────────┐    │  ─────────────────────────  │
│  │ Release Card │    │  TWEET COMPOSER             │
│  └──────────────┘    │  [Textarea]  142 / 280      │
│        ...           │  [Share on X / Twitter →]   │
└──────────────────────┴─────────────────────────────┘
```

---

## 🏗️ Project Structure

```
bq-releases-notes/
├── app.py                  # Flask server — routes and XML feed parser
├── requirements.txt        # Python dependencies
├── .gitignore
├── templates/
│   └── index.html          # Single-page HTML shell (Jinja2)
└── static/
    ├── css/
    │   └── style.css       # Full dark-mode design system
    └── js/
        └── app.js          # Client-side state management & UI logic
```

---

## 🚀 Getting Started

### Prerequisites

- Python 3.10 or higher
- `pip`

### Installation

```bash
# 1. Clone the repository
git clone https://github.com/developer37/developer37-event-talks-app.git
cd developer37-event-talks-app

# 2. Create and activate a virtual environment
python -m venv venv

# On Windows
venv\Scripts\activate

# On macOS / Linux
source venv/bin/activate

# 3. Install dependencies
pip install -r requirements.txt
```

### Running the App

```bash
python app.py
```

The app will start on **http://localhost:5000**. Open it in your browser and the release notes will load automatically.

---

## ⚙️ How It Works

### Data Flow

```
Browser (page load)
    │
    └─► GET /api/releases
            │
            └─► Flask fetches Google's Atom XML feed
                    │
                    └─► ElementTree parses XML structure
                            │
                            └─► BeautifulSoup parses HTML inside each <entry>
                                    │
                                    └─► Splits content on <h3> category tags
                                            │
                                            └─► Returns structured JSON to browser
                                                    │
                                                    └─► JS renders cards + enables search/filter/tweet
```

### API Endpoints

| Method | Endpoint | Description |
|---|---|---|
| `GET` | `/` | Serves the app HTML shell |
| `GET` | `/api/releases` | Returns all parsed release notes as JSON |

### Example API Response

```json
{
  "success": true,
  "count": 247,
  "updates": [
    {
      "id": "a3f9e2b1...",
      "date": "June 10, 2025",
      "updated": "2025-06-10T00:00:00+00:00",
      "link": "https://cloud.google.com/bigquery/docs/release-notes",
      "category": "Feature",
      "content": "<p>BigQuery now supports...</p>",
      "raw_text": "BigQuery now supports..."
    }
  ]
}
```

---

## 🐦 Tweet Composer

When you click a release card, the Tweet Composer is automatically pre-filled with:

```
📢 BigQuery Feature: BigQuery now supports X...
Original notes: https://cloud.google.com/bigquery/...
#BigQuery #GCP
```

- URLs are counted as **23 characters** regardless of length (following Twitter's official spec)
- The character counter turns **amber** at 250 chars and **red** at 280+ (disabling the button)
- You can freely edit the text before posting
- Clicking **Share on X / Twitter** opens a pre-filled Twitter Web Intent in a new tab — no API key required

---

## 🛠️ Tech Stack

| Layer | Technology |
|---|---|
| **Server** | Python · Flask 3.0 |
| **Feed Parsing** | `requests` · `xml.etree.ElementTree` · `BeautifulSoup4` |
| **Frontend** | Vanilla HTML5 · Vanilla CSS · Vanilla JavaScript (ES6+) |
| **Fonts** | Google Fonts — Inter · Plus Jakarta Sans |
| **Design** | Galactic Slate dark theme · Neon Cyan (`#00e5ff`) accent |

---

## 📡 Data Source

This app reads from Google Cloud's official public feed:

```
https://docs.cloud.google.com/feeds/bigquery-release-notes.xml
```

No API key or authentication required. The feed is refreshed on every click of the **Refresh Feed** button.

---

## 📄 License

This project is licensed under the [MIT License](LICENSE).

---

## 🙋 Author

**developer37** · [github.com/developer37](https://github.com/developer37)
