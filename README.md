# Flower Christmas Website

This mobile Christmas gift runs on Node.js. The front end uses HTML, CSS, Canvas, JavaScript and local Lucide icons. A small server handles the login and photograph. Music is deferred.

## 1. Open the right folder

This is the complete V1.2 package. Extract it into a new directory. No earlier ZIP or patch is required. Keep the ZIP private because it contains your local login and the encryption key for the photo.

In VS Code choose **File → Open Folder** and open just the folder that contains package.json, public, api and scripts. Select FlowerChristmas-Website itself. Keep the downloaded archive outside your repository. In the Explorer right-click a file and choose **Open Preview** for Markdown, or open this README and press Ctrl+Shift+V.

Install [Node.js 24](https://nodejs.org/en/download), [Git for Windows](https://git-scm.com/download/win) and [VS Code](https://code.visualstudio.com/). Reopen VS Code after installation. In **Terminal → New Terminal** run each command on its own line.

~~~powershell
node --version
npm --version
git --version
npm test
npm start
~~~

No external npm packages are required. If Windows PowerShell says npm.ps1 cannot run, use npm.cmd test and npm.cmd start or select Command Prompt in the terminal dropdown. If npm cannot find package.json, check your working folder with Get-Location and Get-ChildItem -Force.

Open [the local website](http://127.0.0.1:3000). Keep this terminal running. Stop it with Ctrl+C. **npm run dev** is an alias for npm start. Alternatively use **Run and Debug → Run Flower Christmas → F5** to start and open a browser. Use Shift+F5 to stop debugging. Only start one server at a time.

Your existing credentials and matching photo key are already configured in .env.local. Keep that file private. The check verifies the encrypted photo before serving the site. npm test uses a temporary server to check both failed and successful logins and authenticated photo access.

The server listens on your computer at 127.0.0.1. It serves files from public and handles POST /api/gift to check the credentials and issue an HTTP-only cookie. GET /api/gift requires that cookie before decrypting the photo. Double-clicking index.html or using Live Server skips this API. To change a login later edit GIFT_USER and GIFT_PASSWORD privately in .env.local, then restart. GIFT_SECRET must match lib/photo.bin. If you clone the project later, restore .env.local from your private backup.

## 2. View it on your phone

1. Run npm start on the laptop and confirm the site works locally.
2. Press Ctrl+Shift+P, type **Ports: Focus on Ports View** and open that command.
3. Select **Forward a Port**, enter **3000**, then sign in to GitHub if prompted.
4. Leave visibility **Private** for testing. Copy the HTTPS forwarded address and open it on the phone. Use the same GitHub account to pass the tunnel sign-in, then use the gift login.
5. Keep VS Code, the computer and the server running. Use the stop-forwarding control in Ports when finished. No router changes are needed. The phone's localhost means the phone itself.

If you need a different port, in PowerShell run `$env:PORT="3001"` and then `npm start`. Forward 3001 instead. Close this terminal to reset it. For the recipient, use the Vercel production URL so your laptop can be off.

## 3. Connect the existing GitHub repository once

Your [GitHub repository](https://github.com/adarshchoytun611/FlowerChristmas-Website) already exists. These steps are for its first commit while empty. The repository is public. Anyone can see the source, greeting and bouquet artwork. Consider changing its visibility to private before pushing if those are a surprise. Never drag the original folder or ZIP into GitHub's upload page.

Open a second terminal using the plus button in the Terminal panel. If Git is already set up here, use git status and git remote -v first. Skip init and remote add if already configured. If someone added a README or other commit online, clone the repository in a new folder and merge your files there. Avoid force-pushing.

~~~powershell
git init -b main
git remote add origin https://github.com/adarshchoytun611/FlowerChristmas-Website.git
git remote -v
git config user.name
git config user.email
~~~

If either identity entry is empty, set it for this repository. Replace the example values first. You can copy your GitHub private commit address from [Settings → Emails](https://github.com/settings/emails).

~~~powershell
git config user.name "Your name"
git config user.email "YOUR_GITHUB_COMMIT_EMAIL"
~~~

Stage the project and review it before committing.

~~~powershell
git add .
git status --short
git check-ignore .env.local .env.gift private.webp
~~~

The check-ignore command should print those three names. The staged list should contain lib/photo.bin and may include .env.example with blank values. It must exclude .env.local, .env.gift, private.webp, secrets and ZIP files. If a sensitive file is staged, stop and use git rm --cached -- followed by its filename. Keep the file on disk.

~~~powershell
git commit -m "Initial Christmas gift website with private photo and Vercel setup"
git push -u origin main
~~~

Complete the browser sign-in with the account that owns the repository. Refresh GitHub to check the files on main. The local folder keeps its name. GitHub should show package.json at the top level. **Publish to GitHub** creates a new repository and is unnecessary here.

## 4. Everyday Git in VS Code

| Visual Studio concept | VS Code equivalent |
| --- | --- |
| Solution Explorer | Explorer, Ctrl+Shift+E |
| Git Changes | Source Control, Ctrl+Shift+G |
| Compare changes | Click a changed file to open the diff |
| Stage | Hover over the file and click + |
| Unstage | Click − under Staged Changes to keep edits but remove them from the next commit |
| Commit | Type a short description and click Commit to save a local snapshot |
| Push | Source Control → … → Push sends local commits to GitHub |
| Pull | Source Control → … → Pull brings changes from GitHub |
| Sync Changes | Pull and push together |
| Switch branches | Click the branch name in the bottom-left status bar |

Before a new session, pull while the working tree is clean. Save edits, refresh the browser, run npm test, review the diff, stage only the files you want, commit and push. Discard Changes deletes local edits. For example, after editing the styles only, the terminal equivalent is as follows.

~~~powershell
git diff
git add public/style.css
git commit -m "Refine mobile login styling"
git push
~~~

For an optional feature branch use `git switch -c feature/bloom`, commit your edits, then `git push -u origin feature/bloom`. Open a pull request into main on GitHub. After merging, run `git switch main` and `git pull`.

## 5. Deploy on Vercel

My recommendation is to commit regularly to a private GitHub repository now. Test with port forwarding while you refine the design. Deploy a working version before the day you plan to share it so you can check the login, photo and animation on the hosted site. Keep the link to yourself until the final version is ready.

1. Run npm run build locally. This project checks the files and photo key without generating a dist folder.
2. Open [Vercel New Project](https://vercel.com/new), sign in with GitHub and grant access to FlowerChristmas-Website. Import the existing repository.
3. Keep the root as the repository root (./). Use Other for Framework Preset, Node.js 24.x, npm run build for Build Command and public for Output Directory. The included vercel.json defines build and output settings and includes lib/photo.bin with the function. Keep public as the output folder only. The project root must contain api and package.json.
4. Before deploying, open Environment Variables. Add each row below to Production using only the value after the first equals sign from your local .env.local. Configure Preview as well if you want branch previews to work. Keep the photo key and password private. If a preview does not need personal content, skip preview deployments or use a separate protected project. The build fails when required settings are missing.
5. Click Deploy. Open the production link in a private browser window. Check the login, both gift taps, bouquet, replay and Polaroid. To share with someone outside your account, make sure production deployment protection allows that person to access it.
6. By default, new pushes to the connected production branch update production. After changing environment variables, redeploy the affected environment. For a broken deployment, check the Vercel build logs and the /api/gift function logs without printing secrets.

| Name | Where the value comes from |
| --- | --- |
| GIFT_USER | Your username in .env.local |
| GIFT_PASSWORD | Your case-sensitive site password |
| GIFT_SECRET | The same 64-character hexadecimal key used to encrypt lib/photo.bin |

Do not upload the .env.local file to GitHub. Use only a dedicated gift password. The site protects access to your photo, but a signed-in visitor can still save it. Failed-login throttling is per running server instance.

## Reference links

[VS Code port forwarding](https://code.visualstudio.com/docs/debugtest/port-forwarding) · [VS Code source control](https://code.visualstudio.com/docs/sourcecontrol/quickstart) · [GitHub first push](https://docs.github.com/en/migrations/importing-source-code/using-the-command-line-to-import-source-code/adding-locally-hosted-code-to-github) · [Vercel Git deployments](https://vercel.com/docs/git) · [Vercel environment variables](https://vercel.com/docs/environment-variables)

Fonts and Lucide icon licences are included in public/assets.
