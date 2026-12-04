# Put Game Day online for free (GitHub + Vercel, from a Mac)

Time needed: about 15 minutes. You don't need Terminal or any coding tools, only a web browser. Google Chrome works best for uploading folders.

You'll end up with a free address like `https://game-day-yourname.vercel.app` that works on any phone, tablet or classroom computer.

## Step 1: Unzip the project

1. Double-click `game-day-app.zip` in Downloads.
2. A folder called `game-day` appears. Open it. You should see `package.json`, `README.md`, `src`, `public` and a few other files.

## Step 2: Put the project on GitHub

1. Go to https://github.com/signup and create a free account (or log in).
2. Click the **+** in the top-right corner, then **New repository**.
3. Repository name: `game-day`. Choose **Public** or **Private** (both work with Vercel).
4. Leave "Add a README" unticked. Click **Create repository**.
5. On the next page, click the link **uploading an existing file**.
6. In Finder, open the `game-day` folder, press **Cmd + A** to select everything inside it, and drag it all into the browser window.
   - Drag what's *inside* the folder, not the `game-day` folder itself, so `package.json` ends up at the top level.
   - Finder hides `.gitignore`. That's fine, it isn't needed for this.
7. Wait until every file has finished uploading, then click **Commit changes** at the bottom.
8. Check the repository page: `package.json` should be in the list at the top level, next to the `src` and `public` folders.

## Step 3: Deploy on Vercel

1. Go to https://vercel.com/signup and choose **Continue with GitHub**. Pick the free **Hobby** plan when asked.
2. Allow Vercel to access your GitHub account. You can allow only the `game-day` repository.
3. In Vercel, click **Add New…** then **Project**.
4. Find `game-day` in the list and click **Import**.
5. Vercel detects **Next.js** by itself. Don't change any settings. Click **Deploy**.
6. Wait 1 to 3 minutes. When you see the celebration screen, click **Continue to Dashboard**.
7. Your free address is shown under **Domains**, for example `game-day-abc123.vercel.app`. Click it to open your live site.

## Step 4: Choose a nicer free address (optional)

1. In your Vercel project, open **Settings**, then **Domains**.
2. Click **Edit** next to the `.vercel.app` address and type a new name, for example `gameday-classroom.vercel.app`. It must not already be taken.
3. Click **Save**. The new address works within a minute.

## Step 5: Open it on your phone and classroom computer

- Send yourself the link (Zalo, Messenger, email), or type it into the browser.
- On iPhone: open it in Safari, tap **Share**, then **Add to Home Screen** for an app-style icon.
- On the classroom computer: open the link in Chrome or Edge and press **F11** for full screen on the projector.

## Updating the site later

Any change you upload to the GitHub repository goes live automatically:

1. Open the repository on GitHub, click **Add file** then **Upload files**.
2. Drag in the changed files, keeping the same folder structure, and click **Commit changes**.
3. Vercel rebuilds the site in a minute or two.

To switch on AI for "Create from Lesson / Course", add `ANTHROPIC_API_KEY` (or `OPENAI_API_KEY`) in Vercel under **Settings, then Environment Variables**, then redeploy. Without a key, the built-in generator is used.

## If something goes wrong

- **"No Next.js version detected" or the build can't find package.json**: the files were uploaded inside a `game-day` subfolder. In Vercel go to **Settings, then Build and Deployment, then Root Directory**, set it to `game-day`, save, and redeploy. Or re-upload the files so `package.json` is at the top level.
- **The build failed**: open the failed deployment in Vercel and click **Build Logs**. Copy the red error lines and ask for help with them.

## Before you charge teachers money

- Vercel's free Hobby plan is for personal, non-commercial use only. It's fine for testing and showing the site to people. Once you start taking payments, move to Vercel's Pro plan or another host that allows commercial use on its free tier.
- Accounts, payments and the AI generator are still mock versions (see README.md). Teachers' data is saved only in their own browser until you connect a real database.
- Add a privacy policy and terms page, since the site asks for teachers' email addresses.
