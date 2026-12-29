<p align="center">
  <a href="https://github.com/DuckCIT/AllReacts-for-Facebook-Stories"><img src="icons/icon128.png" width="90" height="90" alt="AllReacts"></a>
</p>

<p align="center">
  Reply to Facebook Stories with <strong>1,715 emoji</strong> and keep your favorite reactions close at hand.
</p>

<p align="center">
  <a href="#installation"><img src="screenshot/chrome.svg" width="104" alt="Install on Chrome"></a>
  <a href="https://addons.mozilla.org/firefox/addon/allreacts-for-facebook-stories/"><img src="screenshot/firefox.svg" width="104" alt="Get the Firefox add-on"></a>
  <a href="#installation"><img src="screenshot/edge.svg" width="104" alt="Install on Edge"></a>
</p>

<h2 align="center">AllReacts for Facebook Stories</h2>

<p align="center"><strong>v2.1.0</strong> · Updated Stories toolbar, smoother emoji scrolling and release reminders</p>
<p align="center">
  <a href="docs/v2.1.0.md">Release notes</a> &nbsp;·&nbsp;
  <a href="CHANGELOG.md">Changelog</a> &nbsp;·&nbsp;
  <a href="README.vi.md">Tiếng Việt</a>
</p>

## Installation

**Chrome and Edge** · Use a current Chromium browser (Chrome 120 or later).

1. Download the **AllReacts-vX.Y.Z.zip** asset from [GitHub Releases](https://github.com/DuckCIT/AllReacts-for-Facebook-Stories/releases/latest). Extract the files to a permanent folder.
2. Open `chrome://extensions/` or `edge://extensions/` and turn on **Developer mode**.
3. Choose **Load unpacked**, select the folder containing `manifest.json`, then refresh Facebook.

**Already installed from GitHub?** Back up your folder and replace its contents in place. Keep the same path, click **Reload** on the extensions page and refresh Facebook. Check the version in the popup. Older builds may miss the first update reminder.

**Firefox** · Version 2.1.0 targets Firefox desktop 140 or later. Install from [Firefox Add-ons](https://addons.mozilla.org/firefox/addon/allreacts-for-facebook-stories/). Firefox handles signed updates through Mozilla. Check **Updates** in the popup for the latest published version.

## 💬 React to a Story

Hover over **+** beside the standard reactions, or click it to keep the picker open. Search by name, browse the categories or pick a recent emoji. Press **Esc** to close the picker.

<p align="center">
  <img src="screenshot/shot-1.png" width="360" alt="Emoji picker showing the Smileys and People category with search and category shortcuts">
</p>

The animation starts when you select an emoji. After Facebook confirms the reply, AllReacts adds it to the current Story’s sent reactions. If confirmation fails, check the Story before trying again.

## ⚙️ Settings and updates

Open AllReacts from your browser toolbar. **Hide seen status** is off by default. Refresh Facebook after changing it. This setting attempts to cancel a known view request. Facebook may change how views are recorded, and replies still identify you.

<p align="center">
  <img src="screenshot/shot-2.png" width="344" alt="AllReacts popup with the default seen-status setting and Updates button">
</p>

AllReacts checks for releases at startup, on installation and roughly every six hours while the browser runs. Look for **NEW** or open **Updates** to check manually. GitHub ZIP installations still require you to replace the files.

## Privacy and storage

Recent reactions stay in extension storage on this device. On upgrade, AllReacts imports up to 30 emoji values from the previous local history. The browser can sync the seen-status preference.

Selecting an emoji sends a reply to Facebook using your active session, account and Story identifiers. Update checks request public version information from GitHub on Chromium or Mozilla on Firefox. They do not include your Facebook session.

## Project

[Report a problem](https://github.com/DuckCIT/AllReacts-for-Facebook-Stories/issues) with your browser version, extension version and a redacted screenshot. Keep session data and private messages out of reports.

[Release guide](docs/RELEASING.md) · [MIT license](LICENSE) · [Third-party notices](THIRD_PARTY_NOTICES.md)

<p align="center">Made with ❤️ by <a href="https://github.com/DuckCIT">Nguyễn Trọng Đức</a> &nbsp;·&nbsp; <a href="https://duckcit.netlify.app">Contact</a> &nbsp;·&nbsp; <a href="https://buymeacoffee.com/duckcitvn">Support this project</a></p>
