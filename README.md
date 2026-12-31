# 夜燃 · 巅峰之路 2.0.1 | NIGHTBURN

由 ChatGPT / Codex 辅助制作的独立 HTML 街机赛车。欢迎来玩、反馈手感，或用源码创作自己的城市赛道。

An independent HTML arcade racer built with assistance from ChatGPT / Codex. Come race, share feedback, or use the source to create your own city courses.

22 条赛道、44 款座驾、19 关世界巡回、57 颗挑战星、5 场逆向对决。支持漂移、氮气、天气切换和摄影。游戏内界面为中文。

22 tracks, 44 cars, 19 tour stages, 57 challenge stars and five reverse-direction rival duels. Includes drifting, nitro, weather and photo mode. The in-game interface is Chinese.

[打开 HTML / Play HTML](Nightburn-2.0.1.html) · [下载 APK / Android APK](Nightburn-Apex-2.0.1.apk) · [欢迎页 / Welcome](index.html)

GitHub 仓库中的 HTML 链接可能显示源码。下载文件后在浏览器打开即可游玩，通过静态网站托管也可直接在线游玩。本包没有自动上传或部署工作流。

GitHub may show the HTML source. Download and open the file in a browser to play, or serve it on a static website. This package contains no automatic upload or deployment workflow.

![Long Beach gameplay](screenshots/long-beach.jpg)

## 运行与操作 / Playing

- HTML 已内嵌 Three.js、字体、图片和声音合成代码，无需 npm、服务器或额外素材下载。使用支持 WebGL 2 的现代浏览器，首次操作后启用声音。触屏建议横屏。
- APK 是 2.0.1 正式签名成品，包名 studio.nightburn.apextour，versionCode 为 3。需要 Android 8.0 及以上、OpenGL ES 3.0 和支持 WebGL 2 的系统 WebView。APK 已内置全部运行资源，没有声明联网、相机或存储权限。尚未做安卓真机测试。
- 电脑用 W/A/S/D 或方向键驾驶，空格漂移，Shift 氮气，C 切换视角，V 摄影，Esc 暂停。触屏支持自动或手动油门。进度保存在本机，在线、离线与 APK 的存档分别保存。

The HTML bundles all runtime assets and needs a modern WebGL 2 browser. Drive with WASD or arrows, Space to drift, Shift for nitro, C to change camera, V for photos and Esc to pause. Touch controls support automatic or manual acceleration. Saves are local and separate across browser origins and the Android app. The APK requires Android 8.0+, OpenGL ES 3.0 and a WebGL 2-capable WebView. Physical Android devices have not been tested.

## 文件范围 / Package contents

| 路径 / Path | 内容 / Contents |
| --- | --- |
| Nightburn-2.0.1.html | 已交付的单文件 HTML，含手机触控适配 / Delivered standalone HTML with touch adaptation |
| Nightburn-Apex-2.0.1.apk | 已交付的签名 APK / Delivered signed APK |
| game/*.js、template.html、night.css | 游戏逻辑、物理、车模、场景、界面和声音 / Game source |
| game/assets/ | 25 张内置图片，含 22 条赛道预览、车库车型图集、菜单封面和云光照图 / 25 bundled images |
| game/vendor/ | Three.js、字体及其许可证 / Bundled libraries, font and licenses |
| game/BakeWeather.java | 云光照贴图生成源码，常规构建直接用现有图片 / Optional cloud-map generator |
| java/GameActivity.java | Android WebView 容器、生命周期与文件导出 / Native Android wrapper |
| res/、AndroidManifest.xml | Android 图标、主题、清单 / Android resources and manifest |
| web/ | 移动布局、多指操作适配与 Android 接口 / Touch layout and native integration |
| build.cjs | 构建带触控适配的单文件 HTML / Standalone HTML build |
| game/build.cjs | 构建基础电脑版 HTML / Base desktop HTML build |
| build-web.cjs | 将游戏打包为 Android 使用的本地网页资源 / Android web-resource build |
| build.ps1 | 编译、对齐以及可选签名 Android APK / Android build with optional signing |
| tests/ | 物理、触控、升级、性能及 HTML 冒烟检查 / Optional regression checks |
| screenshots/、index.html | 三张游戏实机图与双语欢迎页 / Three gameplay images and bilingual welcome page |
| LICENSE、THIRD_PARTY_NOTICES.md | MIT 许可和第三方声明 / License and attribution |
| FILES.txt、FILES.json、SHA256SUMS.txt | 逐文件目录与校验值 / File inventory and checksums |

逐文件清单见 FILES.txt。账号凭据、设备授权码、签名私钥、加密口令、Git 历史、临时构建目录、其他项目与聊天记录均不在本包中。

See FILES.txt for every included path. Account credentials, device codes, private signing keys, encrypted passwords, Git history, temporary builds, unrelated projects and chat logs are excluded.

## HTML 构建 / HTML build

需要 Node.js 18 或以上。源码和资源已内置，无需安装 npm 依赖。在项目根目录运行以下命令。

Requires Node.js 18 or newer, with no npm dependencies for the build. Run from the project root.

```sh
node build.cjs
```

输出根目录 Nightburn-2.0.1.html，同时在 game/ 生成基础桌面版 HTML。仅文件名与构建路径做了发布整理，生成的主 HTML 应与本包成品 SHA-256 一致。

This writes Nightburn-2.0.1.html at the root and a base desktop HTML in game/. The root output is expected to match the bundled HTML checksum exactly.

## Android 构建 / Android build

使用 Windows、PowerShell 7.2+、Node.js、JDK 17、Android SDK Platform 35 和 Build Tools 35.0.0。将 node、java、javac、jar、keytool 加入 PATH，将 ANDROID_HOME 指向 SDK。无需 Gradle，也无需 npm 下载。

Use Windows, PowerShell 7.2+, Node.js, JDK 17, Android SDK Platform 35 and Build Tools 35.0.0. Put node, java, javac, jar and keytool on PATH and set ANDROID_HOME to the SDK. No Gradle or npm download is needed.

先构建未签名包即可验证工程，不需要任何签名密钥。

```powershell
./build.ps1 -Unsigned
```

默认输出在项目同级 Nightburn-2.0.1-build/。未签名包仅用于构建检查，安装需要签名。运行不带 -Unsigned 的命令会在项目同级 Nightburn-2.0.1-signing-private/ 创建本机自己的签名身份，私钥和 Windows DPAPI 保护的口令均放在该目录。

```powershell
./build.ps1
```

The unsigned build is for verification and must be signed before installation. A normal build creates the builder's own signing identity in the sibling Nightburn-2.0.1-signing-private/ directory. The released APK's original private key is excluded. A new signing identity cannot update an installed APK signed by the original author. Use a separate application ID for an independently distributed fork, or account for the existing installation and its saves before replacing it. The signed APK is not expected to be byte-identical across independent builds.

原始发布私钥未附带。新密钥签出的 APK 无法直接覆盖原签名安装版。独立发行的 Fork 可改用自己的应用包名。独立构建的签名 APK 不要求与原始安装包逐字节相同。

## 验证与测试 / Verification

本发布整理已核对 HTML 重建结果、Android 本地资源、编译后的代码和打包文件。详细结果见 VERIFICATION.md。

游戏物理测试无需额外依赖。

```sh
node tests/tour-balance.cjs
```

浏览器测试需自行安装 Playwright 和 Chrome。环境变量 PLAYWRIGHT_PATH 可指定 Playwright 模块路径，CHROME_PATH 可指定 Chrome 可执行文件。然后运行以下命令验证根目录 HTML。

```sh
node tests/html-smoke.cjs
```

Other checks in tests/ are optional. Android web checks take the generated www/index.html path plus viewport width and height. Device performance and actual Android installation require physical-device testing.

## 开源许可 / License

原创项目贡献采用 MIT 许可，第三方代码和数据保留各自的许可证。详见 THIRD_PARTY_NOTICES.md。车辆和赛道为非官方、简化的艺术化造型，没有厂商授权声明。路面没有真实高差模拟。

Original contributions are MIT licensed. Third-party code and data retain their notices. Cars and tracks are simplified, unofficial interpretations, with no manufacturer endorsement. Road elevation is not simulated.
