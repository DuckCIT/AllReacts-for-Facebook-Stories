# Preparing a release

## Prepare on a separate branch

1. Update `manifest.json`, `data/version.json` and its changelog URL to the same version. Keep the existing feed path on `main` for older installations.
2. Write English release notes and upgrade steps in `docs/vX.Y.Z.md`. Put the Vietnamese translation in `docs/vX.Y.Z.vi.md`. Keep the two README files in sync. Record the changes in [CHANGELOG.md](../CHANGELOG.md).
3. From the repository root run the checks below with Node 22, Python 3.12 and Playwright. Substitute the new version in the package command.

```sh
node --test tests/updates.cjs
python tools/package.py v2.1.0
npm install --no-save --package-lock=false playwright-core@1.55.0
npx playwright-core install chromium --no-shell
node tests/browser.cjs
```

The browser test uses a temporary profile and a simulated Facebook page with stubbed replies. The extension still reads the real public GitHub version feed. Set `CHROMIUM_PATH` to a Chromium executable if necessary. Extract the ZIP into an empty directory and pass that path to `node tests/browser.cjs` to test the packaged build.

Check a consenting test account before a public release. Verify delivery, a repeated emoji, a narrow window, Story navigation, and the optional seen setting. Check the artwork terms in [THIRD_PARTY_NOTICES.md](../THIRD_PARTY_NOTICES.md).

## Publish only after approval

1. Review the branch diff, release notes, ZIP and checksum. Keep `main` unchanged during review.
2. Tag the approved commit with `vX.Y.Z` and push that tag. The workflow builds a **draft** GitHub Release with a ZIP and a SHA-256 file. If Actions is unavailable, create the draft manually using the same tag and the files in `dist/`.
3. Review the draft and publish it. Check the download and checksum from the public release page.
4. Merge the approved changes into `main` only once the download is live. Updating `main/data/version.json` activates the notification channel. Check that the raw version file and tag agree.
5. Verify with an older installation. Look for the badge, open the popup, follow the link and upgrade in place. Consider a separate announcement for v2.0.1 users, whose one-time notification flag may suppress future alerts.

## Recovery

If a release must be withdrawn, restore the previous version feed on `main` and mark the affected release clearly. Devices may keep the prior badge until the next successful check. Publish fixes with a higher version number so previously notified users can receive another alert.
