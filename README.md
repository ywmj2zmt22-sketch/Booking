# Group meal booking

A booking page for a group meal. It's hosted on GitHub Pages and saves bookings to a Google Sheet.

- `index.html`: the booking page guests use
- `Code.gs`: the Google Apps Script that saves bookings to your sheet

## 1. Set up the Google Sheet (about 5 minutes)

1. Create a new Google Sheet, for example *Meal bookings*.
2. Go to **Extensions → Apps Script**. Delete the starter code, paste in everything from `Code.gs`, and save.
3. Pick **setup** in the function list and click **Run**. Approve the permissions prompt. This adds a *Settings* tab and a *Bookings* tab to your sheet.
4. Click **Deploy → New deployment**, choose **Web app** as the type, and set:
   - Execute as: **Me**
   - Who has access: **Anyone**
5. Click **Deploy** and copy the **Web app URL** (it ends in `/exec`).

## 2. Connect the page

Open `index.html` and paste that URL into this line:

```js
const API_URL = 'PASTE_YOUR_WEB_APP_URL_HERE';
```

## 3. Publish on GitHub Pages

1. Create a new public repository and upload `index.html` (and this README if you like).
2. Go to **Settings → Pages**, and under *Build and deployment* choose **Deploy from a branch**, branch **main**, folder **/ (root)**.
3. After a minute or so the page will be live at `https://<your-username>.github.io/<repo-name>/`.

## Running the event

Everything is managed from the Google Sheet, with no code to edit:

- **Settings tab:** change the title, date, venue, book-by date and number of places, and set *Bookings open* to TRUE or FALSE. Menu options go one per cell along the Starters, Mains and Desserts rows. The page picks up changes within 30 seconds.
- **Bookings tab:** shows every booking, including dietary details and notes. The first N rows (N = number of places) are confirmed and the rest are the waiting list. To remove someone, delete their row.
- Guests can edit or remove their own booking, but only from the device and browser they booked on.

## Good to know

- **Privacy:** the public page shows only names and dish choices. Dietary details and notes are visible only in your sheet.
- **Code changes:** if you edit `Code.gs`, redeploy with **Deploy → Manage deployments → Edit → Version: New version**. That keeps the same URL.
- **Open endpoint:** the web app URL is open, so anyone who finds it could add entries. That's fine for a staff meal. Check the Bookings tab before you send final numbers.
