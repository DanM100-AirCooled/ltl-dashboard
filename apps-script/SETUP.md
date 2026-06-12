# Deploying the secure Apps Script API

The dashboard calls your Google Apps Script web app for data. Until you deploy
this updated script, the old script returns ALL rows to anyone and the dashboard
falls back to filtering in the browser (works, but not truly secure).

## Steps (about 3 minutes)

1. Open the LTL Google Sheet → **Extensions → Apps Script**
   (or go to https://script.google.com and open the project that owns the
   existing `/exec` URL).
2. Replace the entire contents of `Code.gs` with the `Code.gs` in this folder.
3. Click **Deploy → Manage deployments**, click the pencil ✏ on the existing
   deployment, set **Version: New version**, and click **Deploy**.
   - Keep "Execute as: **Me**" and "Who has access: **Anyone**".
   - Editing the existing deployment keeps the same `/exec` URL, so the
     dashboard needs no changes.
4. Test in a browser — this should now show `{"ok":false,...}` instead of data:
   `https://script.google.com/macros/s/AKfycbxQbvbLbGwDs7Az2RCR5jysSks9_xbEKi6fjHJ435P-kda3j3TTsf1TA7EuepubK9U9cA/exec`

## Lock the sheet down (the important part)

Once the new script is deployed, make the spreadsheet private:
**Share → General access → Restricted.** The script still works (it runs as
you), but the public CSV link stops working, so the dashboard API becomes the
ONLY way to reach the data — and it requires a valid login and only returns
that customer's rows, with margin/franchiseCost stripped.

⚠ Before restricting: if anything else reads this sheet via its public link
(other dashboards, scripts, Zapier, etc.), those will break — check first.

## Changing the password

Run `hashFor('NewPassword')` in the Apps Script editor (View → Logs for the
result), paste the hash into `PASS_HASH` in Code.gs, redeploy, and put the same
hash in `passHash` in both `index.html` and `ltl-dashboard.html`.
