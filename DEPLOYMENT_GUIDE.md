# Deployment Guide: GitHub Pages, Render Docker Runners & Google Sheets

This guide walks you through deploying the **Hindustan University Lab Record Portal & Multi-Compiler (C & Python)** to **GitHub Pages**, and connecting it to your **Render Docker Runners** and **Google Sheets**.

---

## Part 1: Deploying the Portal to GitHub Pages

You have two simple options to host the frontend portal on GitHub Pages:

### Method A: Automated GitHub Actions (Recommended)
The repository includes `.github/workflows/deploy.yml`. When you push to GitHub, it automatically builds and deploys to GitHub Pages:

1. **Create a GitHub Repository**:
   - Go to [GitHub](https://github.com/new) and create a new repository (e.g., `hits-lab-portal`).
2. **Push your code to GitHub**:
   ```bash
   git init
   git add .
   git commit -m "Initial commit for C and Python Lab Portal"
   git branch -M main
   git remote add origin https://github.com/<YOUR-USERNAME>/<YOUR-REPO-NAME>.git
   git push -u origin main
   ```
3. **Enable GitHub Pages via Actions**:
   - In your GitHub repo, go to **Settings** > **Pages** (under Code and automation).
   - Under **Build and deployment** > **Source**, choose **GitHub Actions**.
   - Under the Actions tab, watch the `Deploy to GitHub Pages` workflow run.
   - Once completed, your live site URL will be displayed: `https://<YOUR-USERNAME>.github.io/<YOUR-REPO-NAME>/`.

---

### Method B: Direct Static Hosting (Zero-Build Option)
Because `index.html` is completely self-contained with CDN assets:
1. In your GitHub repo, go to **Settings** > **Pages**.
2. Under **Build and deployment** > **Source**, choose **Deploy from a branch**.
3. Under **Branch**, select `main` (or `master`) and directory `/ (root)`.
4. Click **Save**. Within 1–2 minutes, your portal will be live!

---

## Part 2: Deploying the C and Python Docker Runners on Render

Deploy the two isolated backend execution containers on [Render.com](https://render.com):

### 1. Deploy the C Runner
1. In Render Dashboard, click **New +** > **Web Service**.
2. Select your GitHub repository.
3. Configure the settings:
   - **Name**: `c-runner` (or any unique name)
   - **Language**: `Docker`
   - **Root Directory**: `c-runner`
   - **Instance Type**: `Free`
4. Under **Environment Variables**, add:
   - `PORT`: `3000`
   - `API_SECRET`: `MY_SECURE_LAB_KEY_123` (or your chosen secret)
5. Click **Create Web Service**.
6. Once deployed, copy your C runner URL:
   `https://c-runner-xxxx.onrender.com/execute`

### 2. Deploy the Python Runner
1. In Render Dashboard, click **New +** > **Web Service**.
2. Select your GitHub repository.
3. Configure the settings:
   - **Name**: `python-runner`
   - **Language**: `Docker`
   - **Root Directory**: `python-runner`
   - **Instance Type**: `Free`
4. Under **Environment Variables**, add:
   - `PORT`: `3000`
   - `API_SECRET`: `MY_SECURE_LAB_KEY_123` (matching the C runner secret)
5. Click **Create Web Service**.
6. Once deployed, copy your Python runner URL:
   `https://python-runner-xxxx.onrender.com/execute`

---

## Part 3: Deploying Google Apps Script for Live Google Sheets

1. Create a new Google Spreadsheet at [sheets.new](https://sheets.new).
2. Open **Extensions** > **Apps Script**.
3. Replace all contents of `Code.gs` with the code in `/apps_script/Code.gs`.
4. From the toolbar function dropdown, select `setupAllSheets` and click **Run** (grant permissions when prompted). This creates all 10 tracking tabs.
5. Click **Deploy** > **New deployment**:
   - Select type: **Web app**
   - Description: `HITS Lab Record Live Sync`
   - Execute as: **Me** (`your-email@gmail.com`)
   - Who has access: **Anyone** (Critical for browser `fetch` requests)
6. Click **Deploy** and copy the **Web app URL**:
   `https://script.google.com/macros/s/AKfycbx.../exec`

---

## Part 4: Connecting Render & Google Sheets to GitHub Pages

You do not need to edit code to connect them:

1. Open your live GitHub Pages portal.
2. In the top navigation bar, click the **<i class="fa-solid fa-server"></i> Cloud Runners** button.
3. Enter your endpoints:
   - **C Runner URL**: `https://c-runner-xxxx.onrender.com/execute`
   - **Python Runner URL**: `https://python-runner-xxxx.onrender.com/execute`
   - **Apps Script URL**: `https://script.google.com/macros/s/AKfycbx.../exec`
   - **Runner API Secret**: `MY_SECURE_LAB_KEY_123`
4. Click **Test C Runner** and **Test Python Runner** to verify live connection.
5. Click **Save Configuration**.

### Automatic Link Generation for Students:
Faculty can click **Generate & Copy Student Practice Link** in the Faculty dashboard:
- The generated URL automatically bundles the C runner, Python runner, and Google Sheets endpoints into the link.
- When students open the GitHub Pages link, their browser is immediately configured without needing to enter any URLs or keys!
