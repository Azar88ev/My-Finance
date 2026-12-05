# My Finance – Personal Finance PWA

A free, private, offline-first personal finance tracker designed for iPhone.

## Features

- **Dashboard** – Monthly income, expenses, available cash, outstanding debts, upcoming payments
- **Income** – Track salary and other sources
- **Expenses** – Categorized spending (Food, Groceries, Rent, Transport, Shopping, Family, etc.)
- **Debts** – Credit cards, loans, Tabby + Personal debts (I owe / Owed to me)
- **Savings** – Emergency fund + custom goals with progress
- **Reports** – Monthly overview and category breakdown
- **All data stays on your device** – No account, no server, completely free

## How to Use on iPhone

### Option 1 – Quick Test (Temporary)
1. Upload the folder to any free static host (Netlify Drop, GitHub Pages, Cloudflare Pages, etc.)
2. Open the link in Safari on your iPhone
3. Tap the Share button → **Add to Home Screen**
4. Open it from your Home Screen like a normal app

### Option 2 – GitHub Pages (Recommended & Free)
1. Create a new GitHub repository
2. Upload all files from this folder
3. Go to Settings → Pages → Deploy from main branch
4. Open the generated URL in Safari and “Add to Home Screen”

### Option 3 – Local (Computer only)
Open `index.html` in a browser (Chrome/Edge recommended for testing).  
Note: Some features work best when served over HTTPS or localhost.

## Icons
The `icons` folder is currently empty.  
For a complete PWA experience, add two PNG icons:
- `icon-192.png` (192×192)
- `icon-512.png` (512×512)

You can create them easily at https://favicon.io or any icon generator.

## Data Privacy
Everything is stored in your browser’s IndexedDB.  
No data leaves your phone unless you use the “Export Data” feature.

## Currency
Currently set to **AED**. You can change the currency display later if needed.
