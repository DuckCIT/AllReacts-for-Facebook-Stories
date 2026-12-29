# AllReacts for Facebook Stories

<img src="icons/icon128.png" width="68" alt="AllReacts">

Pick from **1,715 Facebook emoji** when replying to a Story. Search by name, browse categories or reuse a recent reaction. The emoji art ships in the extension.

[Download the latest release](https://github.com/DuckCIT/AllReacts-for-Facebook-Stories/releases/latest) · [Hướng dẫn tiếng Việt](#cập-nhật-trên-chrome-và-edge) · [Changes](CHANGELOG.md) · [Report a problem](https://github.com/DuckCIT/AllReacts-for-Facebook-Stories/issues)

<img src="screenshot/shot-1.png" width="340" alt="AllReacts emoji search and categories"> <img src="screenshot/shot-2.png" width="325" alt="AllReacts settings and updates">

## Install or upgrade on Chrome and Edge

Use a current Chromium browser (Chrome 120 or later). The [Firefox listing](https://addons.mozilla.org/firefox/addon/allreacts-for-facebook-stories/) is separate.

1. Download the **AllReacts-vX.Y.Z.zip** asset from [Releases](https://github.com/DuckCIT/AllReacts-for-Facebook-Stories/releases/latest). Extract it to a permanent folder.
2. **Upgrading an existing installation?** Back up the old folder and replace its contents with the extracted files. Keep the same folder path. The file `manifest.json` must be directly inside it. Leave the existing extension installed.
3. Open `chrome://extensions/` or `edge://extensions/` and enable **Developer mode**. Choose **Reload** for an existing installation or **Load unpacked** for a new one.
4. Refresh Facebook and check the version in the AllReacts popup. If the browser asks about new permissions, review them before enabling the extension.

## Cập nhật trên Chrome và Edge

1. Tải **AllReacts-vX.Y.Z.zip** trong mục **Assets** của [bản mới nhất](https://github.com/DuckCIT/AllReacts-for-Facebook-Stories/releases/latest). Giải nén trước khi cài.
2. Nếu đang dùng bản cũ, sao lưu thư mục rồi thay các tệp bên trong đúng thư mục đã cài. Giữ nguyên đường dẫn và không gỡ tiện ích. Kiểm tra `manifest.json` nằm ngay trong thư mục đó.
3. Mở `chrome://extensions/` hoặc `edge://extensions/`, bật **Chế độ dành cho nhà phát triển** và chọn **Tải lại**. Nếu cài lần đầu, chọn **Tải tiện ích đã giải nén**.
4. Tải lại Facebook và mở popup để kiểm tra phiên bản. Nếu có yêu cầu cấp quyền mới, hãy đọc kỹ trước khi bật lại tiện ích.

Từ v2.1.0, nút **Updates** cho phép kiểm tra bản mới. Khi thấy **NEW**, mở popup để xem hướng dẫn. Bạn vẫn cần tự thay tệp và tải lại tiện ích.

## Using AllReacts

- Open a Story and hover over **+** or click it to pin the picker. Select an emoji to send it. Press **Esc** to dismiss the picker.
- An animation starts on selection. The footer adds a temporary icon only after a successful response. If delivery is uncertain, check the Story before trying again.
- **Hide seen status** is optional and off by default. Refresh Facebook after changing it. It attempts to cancel a known seen request. Facebook can change how views are recorded, and replying still identifies you.

## Updates and data

The extension checks the version file on GitHub at startup, installation and roughly every six hours while the browser runs. The popup can refresh a stale check or check on demand. A toolbar badge and a popup link remain available if desktop notifications are disabled. Unpacked installations require manual updates.

The browser stores your preference in extension sync storage and up to 30 recent emoji locally. On upgrade, the picker imports recent emoji values from the previous Facebook origin storage. Story replies use your existing Facebook session. Update checks fetch a public version file without sending Facebook session data. No remote scripts are loaded for updates.

## Project

Maintained by [Nguyễn Trọng Đức](https://github.com/DuckCIT) · [Contact](https://duckcit.netlify.app) · [Support](https://buymeacoffee.com/duckcitvn)

[Release guide](docs/RELEASING.md) · [MIT license](LICENSE) · [Third-party artwork and icons](THIRD_PARTY_NOTICES.md)

AllReacts is an independent project. Facebook can change its interface or reply API at any time. When reporting a bug, include the browser and extension versions and a redacted screenshot. Keep cookies, tokens and private messages out of reports.
