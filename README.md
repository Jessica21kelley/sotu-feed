# State of The Union – automatic state news feed

How it works:

1. **Google Sheet (the newsroom).** A script inside the sheet checks Google News for all 50 states plus National every 30 minutes and adds new stories to the **Queue** tab. You tick **Approved** and write a short summary. Only approved stories go live.
2. **GitHub (the printing press).** About every 30 minutes, GitHub reads your approved stories, builds one feed file per state, and hosts them for free.
3. **Squarespace (the front page).** Each state page has a small Code Block that shows that state's feed in your existing format, with stories in date order, oldest first.

Setup takes about 30 minutes, one time only. You don't need to write any code.

---

## Part 1 – Google Sheet (about 10 minutes)

1. Go to sheets.google.com and create a blank spreadsheet. Name it **State of The U – News**.
2. Open **Extensions → Apps Script**. Delete the sample code, paste in everything from `google-sheet/Collector.gs`, and press **Save**.
3. In the function menu at the top (next to **Debug**), choose **setup** and press **Run**.
4. Google asks for permission. Choose your account. If it says *"Google hasn't verified this app,"* that's normal for a script you wrote yourself: click **Advanced → Go to (project name)**, then **Allow**.
5. Go back to the sheet. You'll see a **Queue** tab filling with stories and an **Approved** tab that is empty for now.
6. **Bring in the California starter stories:** select the **Queue** tab and choose **File → Import → Upload**, then pick `google-sheet/starter-stories.csv`. For **Import location**, choose **Append to current sheet**. Untick **Convert text to numbers, dates, and formulas**, then click **Import data**. You can add your existing stories for other states the same way, or type them in.
7. **Publish the Approved tab** so GitHub can read it: choose **File → Share → Publish to web**. In the first dropdown, choose **Approved**. In the second, choose **Comma-separated values (.csv)**. Click **Publish** and copy the link. You'll need it in Part 2.

> Only the Approved tab becomes public, and it holds only stories you've already chosen to put on your site. The Queue stays private.

## Part 2 – GitHub (about 10 minutes)

1. Create a free account at github.com.
2. Click **+ → New repository**. Name it **sotu-feed**, choose **Public** (required for free hosting), and click **Create repository**.
3. Click **uploading an existing file**. Drag in everything from this folder: `sotu-feed.js`, `index.html`, `README.md`, and the `scripts` and `google-sheet` folders. Click **Commit changes**.
4. **Add the schedule file.** It sits in a hidden folder, so create it by hand:
   **Add file → Create new file**. For the name, type exactly `.github/workflows/update-feed.yml` (the slashes create the folders). Paste in the contents of that file from this download and click **Commit changes**.
   *(On a Mac, you can instead press Cmd + Shift + . in Finder to show hidden folders and drag `.github` in with the rest.)*
5. **Turn on hosting:** go to **Settings → Pages**. Under **Source**, choose **GitHub Actions**.
6. **Connect your sheet:** go to **Settings → Secrets and variables → Actions → Variables tab → New repository variable**.
   Name: `SHEET_CSV_URL` · Value: the link from Part 1, step 7. Click **Add variable**.
7. **First run:** open the **Actions** tab. Click **Update news feed**, then **Run workflow → Run workflow**. After about a minute, a green check means it worked.
8. Visit `https://YOUR-GITHUB-NAME.github.io/sotu-feed/` to see a preview page with a menu for every state. California should show the six starter stories.

## Part 3 – Squarespace (a few minutes per page)

Your plan must allow JavaScript in Code Blocks: Core or higher, or Business or Commerce on older plans.

On each state page:

1. Click **Edit**, delete the stories you typed by hand (they're in the sheet now), and add a **Code** block where they were.
2. Paste the following, replacing `YOUR-GITHUB-NAME` with your GitHub username and `california` with the page's state:

```html
<div class="sotu-feed" data-state="california"></div>
<script src="https://YOUR-GITHUB-NAME.github.io/sotu-feed/sotu-feed.js" defer></script>
```

3. Make sure **Display Source** is off, then click **Save**.

State names are lowercase with dashes: `new-york`, `north-carolina`, `west-virginia`. Your National page uses `national`.
The feed won't appear in the Squarespace editor. Check the live page, or preview it while logged out.

---

## Your daily routine

1. Open the sheet and look at the newest rows in **Queue**. Use **Data → Create a filter** to sort or filter by state.
2. For each story you want on the site, write a 1–3 sentence **Summary**, add an **Event Reported** date if there is one (written as `2026-12-07`), and tick **Approved**.
3. That's it. Within about 30 minutes, the story appears on that state's page.

To take a story down, untick **Approved**. To post one immediately, go to GitHub's **Actions** tab and choose **Run workflow**.

## Good to know

- **Tuning what gets collected:** at the top of `Collector.gs`, `TOPIC` sets the search words and `MAX_PER_STATE` limits how many stories each check adds. You can also choose **State of The U → Check for news now** from the sheet's menu.
- **Google News links:** READ MORE links from the collector go through news.google.com and redirect to the original article. If you'd rather link directly to the outlet, paste the article's own address into the Link column before approving.
- **Keep GitHub awake:** GitHub pauses schedules on repositories with no activity for 60 days. If the feed stops updating, open **Actions** and turn the workflow back on, or make any small edit to the repository every month or two.
- **Rows that get skipped:** a row with no date, no link starting with `http`, or a state name that isn't on the list is left out. The run log in **Actions** says how many rows were skipped.
