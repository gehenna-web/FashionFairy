# Fashion Fairy

React front end, Django back end, one Vercel project.

## What is inside
- Home page with a 3D gown on a dress form, fairy wings and fairy dust. Visitors tap a fabric to dress it, and it greets them with a different fabric each day.
- 37 ready-made clothes, 18 fabrics (by the yard), 14 kinds of beads and 4 accessory packs, with a shopping bag.
- A ring of clothes that turns in 3D on the home page.
- "Sew for me": choose a style and a fabric (or bring your own), give measurements, place the order.
- Order tracking with an order code and phone number.
- "Customer care" button that opens the owner's WhatsApp chat.
- Owner area at `/admin/`: confirm orders, change prices, upload photos, set the WhatsApp number.

## Put it on Vercel

### 1. Upload the code to GitHub
Unzip, create a new empty repository, then in a terminal inside the `FashionFairy` folder:

    git init
    git add .
    git commit -m "Fashion Fairy"
    git branch -M main
    git remote add origin https://github.com/YOUR-NAME/fashion-fairy.git
    git push -u origin main

GitHub Desktop works too. `manage.py` must be at the top level of the repository.

### 2. Import into Vercel
In Vercel choose **Add New > Project** and pick the repository. Before pressing Deploy, open **Environment Variables** and add:

| Name | Value |
|---|---|
| `SECRET_KEY` | a long random sentence |
| `ADMIN_USERNAME` | the owner's login name |
| `ADMIN_PASSWORD` | a strong password |
| `WHATSAPP_NUMBER` | for example `2348012345678` (234, then the number without the first 0) |

### 3. Add the database
In the Vercel project open **Storage**, create a **Neon (Postgres)** database and connect it to this project.
Use a **new** database, not one that another website already uses.
Vercel adds `DATABASE_URL` for you. If you press Deploy before this step the build stops with a reminder; add the database and press **Redeploy**.

### 4. Redeploy and open the site
The build creates the tables, sample items and the owner account.

- Shop: `https://your-project.vercel.app`
- Owner: `https://your-project.vercel.app/admin/`

If visitors are asked to log in to Vercel: **Settings > Deployment Protection**, turn off **Vercel Authentication**, and share the short project address.

If you add your own domain, set `ALLOWED_HOSTS` to `.vercel.app,yourdomain.com,www.yourdomain.com`.

## Before you share the link
1. In `/admin/` open **Shop settings**: check the WhatsApp number, add the pickup address and set the delivery fee.
2. The products, styles, prices and stock are **samples**. Change them to your real ones.
3. Replace the sample pictures with photos of your own stock. To add many at once: **Products > Add many photos** (the file name becomes the item name).
4. Tap "Customer care" on your phone and make sure it opens the right chat.

## About the sample pictures
- **Clothes and sewing styles** are real photographs from the [Clothing Dataset](https://github.com/alexeygrigorev/clothing-dataset-small), released under CC0 (free to use, including for business). The backgrounds were removed.
- **Fabrics, beads and accessories** are computer-made pictures, not photographs.
- None of them shows your actual stock, so replace them before taking real orders.

## How the owner handles orders
1. Open **Orders**. New ones say "Waiting for confirmation".
2. Tick the order, choose **1. Confirm order** and press Go. Stock is reduced now.
3. For sewing orders, open the order to see the style, fabric and measurements, then use **2. Start sewing**.
4. Use **3. Mark ready**, **4. Mark on the way** and **5. Mark delivered** as you go. Customers see each step on "My order".
5. **Message customer** opens a WhatsApp chat with that customer.

The website does not send the owner a notification by itself. After ordering, the customer gets a button that sends the order to your WhatsApp, but check the Orders page every day too. Payment is arranged directly with the customer; no card payment is built in.

## Run it on your computer
Needs Python 3.12 or newer.

    python -m venv .venv
    .venv\Scripts\activate          (Mac/Linux: source .venv/bin/activate)
    pip install -r requirements.txt
    python manage.py migrate
    python manage.py seed
    python manage.py createsuperuser
    python manage.py runserver

Open http://127.0.0.1:8000. If you ran an older copy and want the new samples: `python manage.py seed --reset` (works only before any order exists). Tests: `python manage.py test shop`.

## Changing the design (needs Node 20 or newer)
    cd frontend
    npm install
    npm run dev      (preview, while runserver is also running)
    npm run build    (do this before pushing your changes)

The logo files are in the `logo` folder.
