# BigQuery Release Notes Hub & Twitter Publisher

A beautiful, modern, and highly responsive web application built with **Python Flask**, **Vanilla HTML5**, **CSS3 (Custom Glassmorphism)**, and **JavaScript**.

It fetches the official Google BigQuery release notes RSS/Atom feed live, categorizes the updates (Features, Issues, Changes, Breaking Changes, Announcements), renders them in an interactive grid, and allows you to select one or multiple updates to draft and publish tweets on X (formerly Twitter) using X Web Intents.

## Features

- **Live Parsing**: Parses the live Atom feed from Google (`https://docs.cloud.google.com/feeds/bigquery-release-notes.xml`) in Python, splitting combined daily updates into individual, discrete entries.
- **Vibrant & Modern Aesthetic**: A high-end dark glassmorphic UI utilizing HSL color variables, typography from Google Fonts, custom SVG iconography, and glowing ambient background orbs.
- **Refresh State**: A spin-animated refresh button that refetches the feed on-demand and shows a shimmering skeleton card loader during loading.
- **Granular Filters**: Filter release notes instantly by category (Features, Issues, Changes, Breaking, Announcements) or search query.
- **Tweet Composer Modal**:
  - Automatically compiles a structured tweet draft containing category emojis, titles, dates, truncated summaries, and resource links.
  - Interactive tweet preview card mimicking X's user interface.
  - Live character counter (280 standard limit) with an SVG progress ring and warning indicators for long drafts.
- **Multi-Selection (Bulk Tweeting)**: Select multiple release note cards to compose a compiled thread/summary tweet of all selected updates in one go.
- **Clipboard Integration**: Copy drafted tweets to your clipboard with a visual toast feedback notification.

## Getting Started

### Prerequisites

- Python 3.x (with the launcher `py` or `python` command)
- Active internet connection (to fetch the feed from Google)

### Run the Application

The Flask server is already running in your workspace on port `5000`. If you need to run it again, execute:

```bash
# Using Python launcher on Windows
py app.py
```

Then, open your web browser and navigate to:
```
http://127.0.0.1:5000
```

## Project Directory

- `app.py`: Backend Flask server containing XML parsing logic and API routes.
- `templates/index.html`: Main UI template structure.
- `static/css/styles.css`: Complete styling and transitions (glassmorphism, typography, layout, animations).
- `static/js/app.js`: Frontend logic for fetching, filters, selection states, and Tweet compilation.
- `requirements.txt`: Python package dependencies.
