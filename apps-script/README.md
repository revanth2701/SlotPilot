# Slots feed (Google Apps Script)

`slots-api.gs` connects the private slot-alerts Google Sheet to the website's **Recent Slots Availability** page (`/slots`).

- The spreadsheet stays private. The script runs as the sheet's owner.
- It reads only the **Alerts** tab (`SLOTS_TAB`), and never falls back to another tab.
- The website receives only the 12 slot columns named in the script's `COLUMNS` list. Other tabs and columns never leave the sheet.
- Copies are kept for 60 seconds, so many visitors at once read the sheet at most about once a minute.

## Set up (once, about 5 minutes)

1. Put the script in one of two places:
   - **A. Your sheet already has a script** (Extensions → Apps Script): click **+** next to **Files → Script**, name it `slots-api`, paste all of `slots-api.gs` and click **Save**. Your existing code is untouched: every name in this file starts with `slots`/`SLOTS_`, so nothing clashes.
     - Exception: a project can have only **one `doGet`**. Search your code for `doGet`; if it's there, use B.
   - **B. A separate project:** go to [script.google.com](https://script.google.com) → **New project**, paste the file and click **Save**.
     - This works because the script opens the spreadsheet by its ID (`SLOTS_SPREADSHEET_ID`).
2. Click **Deploy → New deployment**, click the gear icon and choose **Web app**:
   - **Execute as:** Me
   - **Who has access:** Anyone
3. Click **Deploy** and allow access when Google asks.
   - Google may show "Google hasn't verified this app". This is your own script, so click **Advanced → Go to … (unsafe)**.
   - Your existing triggers and deployments keep working as before.
4. Copy the **Web app URL** (it ends in `/exec`).
5. Put it on the website, either way:
   - in `src/slots/config.js` as `SLOTS_API_URL`, or
   - as the build setting `VITE_SLOTS_API_URL`.

The script reads only the **Alerts** tab. If that tab is ever renamed, change `SLOTS_TAB` to match. Until the URL is set, the page shows "Slot dates will appear here soon".

## Changing the script later

Click **Deploy → Manage deployments → pencil icon → Version: New version → Deploy**. This keeps the same URL, so the website doesn't need changing.
