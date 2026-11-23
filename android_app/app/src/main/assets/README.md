# 🐔 CoopOS Standalone Mobile App (Zero-Server Architecture)

An independent, lightweight mobile web application that connects **directly to Neon Cloud PostgreSQL via HTTPS**.

### 🌟 Key Highlights
- **Zero Server Deployment:** No Django server, no PythonAnywhere, no Node backend needed!
- **Direct Neon Cloud HTTPS Connection:** All SQL queries and CRUD operations run directly against Neon PostgreSQL using its native HTTPS `/sql` endpoint.
- **Full CRUD for Commercial Poultry:**
  - **Batch Dashboard:** Live birds alive in shed, placed, dead, sold, and Net P&L.
  - **Sales Data:** Dispatch records, totals, live weight (Kg) and rate calculations, cash vs UPI, and delete.
  - **Expense Data:** Category chips (Feed, Starter, Finisher, Vaccines, Medicines, Sawdust, Labour), notes, amounts, and delete.
  - **Quick Entry:** Big touch-friendly entry forms for sales and expenses with auto-calculating totals.
  - **Customer Quick-Add:** Inline customer creator for farm-gate buyers.
- **Installable PWA:** Can be installed directly to home screens on Android and iPhone ("Add to Home Screen").

---

### 🚀 How to Run It

#### Method 1: Local / Wi-Fi (Instant 1-Click)
Double-click `start_mobile.bat`. It will:
1. Show your phone's link (e.g. `http://192.168.1.x:3000/`).
2. Open the mobile app on your laptop.
3. Open the link on your phone (connected to the same Wi-Fi) and tap **"Add to Home Screen"**.

#### Method 2: Double Click directly
You can even open `index.html` directly in your browser without any server at all!

#### Method 3: 100% Free Cloud Static Hosting (Open Anywhere, No Wi-Fi Needed)
Because this is a pure static frontend, you can host it for free forever:
1. **GitHub Pages:** Upload `standalone_mobile_app` folder to a GitHub repository and turn on GitHub Pages.
2. **Netlify Drop:** Drag and drop the `standalone_mobile_app` folder onto [app.netlify.com/drop](https://app.netlify.com/drop).
3. **Vercel:** Run `vercel deploy` or import repo.
You will get a public HTTPS link (e.g. `https://mycoop.vercel.app`) that you can open from anywhere in the world on mobile data (4G/5G).
