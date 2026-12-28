# Restaurant system: Phase 1 (backend)
Test: `node tests/test.js` (uses stubs, not live Google services).

## Deploy
1. Create a project at script.google.com. Add every `.gs` file from `backend/` and `database/`.
2. Run `setupDatabase` and approve access. The log shows the spreadsheet URL.
3. In the SETTINGS tab, replace the address, WhatsApp number (234...) and bank details. Check hours and prices: all seed values are samples.
4. Deploy > New deployment > Web app: execute as **Me**, access **Anyone**.
5. Open `<url>?action=getMenu` to check it.

Keep the spreadsheet private. Don't take real orders until staff tools (Phase 3) and bot protection are in place.
