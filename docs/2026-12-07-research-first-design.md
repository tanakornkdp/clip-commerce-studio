# Research first workflow

Date: 2026-12-07

## Intent

Owner records videos outside the system. The system first helps compare search interest and real affiliate offers, then saves product selections and accepts the finished video later.

## Flow

Google Trends data → time series graph → affiliate product offers from TikTok Shop and Shopee (Lazada when available) → compare price, commission percentage, estimated commission and product details → select → create video externally → upload and associate video with offer → future review and publishing integration.

## Data integrity

No fabricated demand, sales, or commission values. Google Trends 0–100 is a relative index. Commission estimate equals listed price times imported rate and is not a payout promise. Every offer retains its source and import date. The app labels account and API access status explicitly.

## Access path

CSV import from official source exports is available now. Automatic Google Trends calls require API alpha access. Shopee and TikTok Shop affiliate access require the user's account credentials and API grants. Their adapters can be added after access is confirmed; scraping and browser automation are not assumed to be permitted interfaces.

## Current implementation limits

Single-device browser storage, no shared backend, no account auth, no automatic platform sync, no native product tagging, no live publishing. Video upload stores a browser-local copy only.
