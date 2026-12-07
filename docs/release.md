# Configurator release gate

The configurator creates illustrative quotes and local demo orders. It does
not accept payment, promise inventory, or send an inquiry on your behalf.

- Run `node --test tests/*.test.mjs` and `node --check app.js && node --check quote.js`.
- Open a mobile-sized browser. Configure a bag, use **Get quotation**, and
  verify the paid options match the quotation. Download a PDF after disabling
  the network, then follow its design link and confirm the exact options.
- Repeat with a name in a script outside WinAnsi. The UTF-8 quotation keeps
  every character rather than silently damaging it in the PDF.
- Verify the quotation, cart, and size dialogs with Tab, Shift+Tab, and Escape:
  keyboard focus should stay in the open dialog and return to the opener.
- Run `npm ci`, `npx playwright install chromium` and `npm run test:browser`. The test blocks requests to the Three.js CDN and checks pricing, keyboard focus, PDF download and the restored design.
- A real commerce release separately requires server-side product pricing,
  inventory, a payment test environment, and consent/retention requirements.
