# Slots feed (Google Apps Script)

`slots-api.gs` connects the private slot-alerts Google Sheet to the website's **Recent Slots Availability** page (`/slots`).

- The spreadsheet stays private. The script runs as the sheet's owner.
- The website receives only the 12 slot columns named in the script's `COLUMNS` list. Any other column or tab never leaves the sheet.
- Copies are kept for 60 seconds, so many visitors at once read the sheet at most about once a minute.

## Set up (once, about 5 minutes)

1. Open the slots spreadsheet, then **Extensions → Apps Script**.
2. Delete the sample code, paste all of `slots-api.gs`, and click **Save**.
   - If the slot alerts aren't on the first tab, put the tab's name in `SHEET_NAME`.
3. Click **Deploy → New deployment**, click the gear icon and choose **Web app**:
   - **Execute as:** Me
   - **Who has access:** Anyone
4. Click **Deploy** and allow access when Google asks.
   - Google may show "Google hasn't verified this app". This is your own script, so click **Advanced → Go to … (unsafe)**.
5. Copy the **Web app URL** (it ends in `/exec`).
6. Put it on the website, either way:
   - in `src/slots/config.js` as `SLOTS_API_URL`, or
   - as the build setting `VITE_SLOTS_API_URL`.

Until the URL is set, the page shows "Slot dates will appear here soon".

## Changing the script later

Click **Deploy → Manage deployments → pencil icon → Version: New version → Deploy**. This keeps the same URL, so the website doesn't need changing.
