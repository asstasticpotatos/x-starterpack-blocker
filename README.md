# X Starterpack Blocker

Chrome extension that adds a "Block starterpack" button to X/Twitter starterpack carousels and blocks every profile in the pack.

## Install (dev)
1. Open `chrome://extensions`
2. Enable **Developer mode**
3. Click **Load unpacked** and select this folder

## Usage
- Open a starterpack on `x.com` or `twitter.com`.
- Click **Block starterpack**.
- The extension blocks accounts sequentially with a short delay.

## Notes
- You must be logged in to X for blocking to work.
- The extension auto-detects the bearer token from X network requests and stores it.
- If blocking still fails with auth errors, open the extension options and update the bearer token manually.
