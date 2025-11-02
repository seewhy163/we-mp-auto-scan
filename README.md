# we-mp-auto-scan
解决 we-mp-rss 80 小时限制问题，原理是通过 `adb` 同时驱动两台安卓设备，从 WERSS API 生成微信登录二维码，在展示设备上打开二维码，并在扫码设备上完成扫码流程。

## 功能特性
- 扫码设备与展示设备的端到端自动化流程
- 可配置的坐标和延时，可选择是否点击公众号入口
- 严格控制时序：每条 `adb` 命令随机等待 3–6 秒，扫码页停留 15 秒，点击公众号后再等待 5 秒，确认后等待 20 秒再退出
- 预置 PM2 配置，支持每天凌晨 2 点定时执行

## 环境要求
- 一台保持常开并禁用睡眠/休眠的电脑
- Node.js 18 及以上版本（依赖原生 `fetch`）与 npm
- `adb` 已加入系统 `PATH`
- 两台已开启开发者选项与 USB 调试的安卓设备，不设置密码：
  - **扫码设备**：执行微信扫码动作，摄像头需要正对展示设备屏幕
  - **展示设备**：在浏览器中展示二维码

## 快速上手
1. 安装依赖：
   ```bash
   npm install
   ```
2. 复制环境变量模板并填写实际信息：
   ```bash
   cp .env.example .env
   # 编辑 .env
   ```
3. 构建一次，确认 TypeScript 输出正常：
   ```bash
   npm run build
   ```

## 配置说明
所有行为均由环境变量控制，默认值对应规格中的坐标与节奏。

| 变量 | 说明 | 默认值 |
| --- | --- | --- |
| `WERS_API_URL` | WERSS 系统基础地址（需包含协议） | — |
| `WERS_USERNAME` / `WERS_PASSWORD` | 登录接口的用户名与密码 | — |
| `SCAN_DEVICE_ID` | 扫码设备的安卓序列号（参考 `adb devices`） | — |
| `DISPLAY_DEVICE_ID` | 展示设备的安卓序列号 | — |
| `PLUS_BUTTON_X` / `PLUS_BUTTON_Y` | 微信 “+” 按钮坐标 | `1004` / `104` |
| `PUBLIC_ACCOUNT_BUTTON_X` / `PUBLIC_ACCOUNT_BUTTON_Y` | 公众号选择按钮坐标 | `534` / `845` |
| `ENABLE_PUBLIC_ACCOUNT_SELECTION` | 是否点击公众号按钮（`true`/`false`） | `true` |
| `SCAN_BUTTON_X` / `SCAN_BUTTON_Y` | 微信扫码入口按钮坐标 | `904` / `584` |
| `CONFIRM_BUTTON_X` / `CONFIRM_BUTTON_Y` | 确认按钮坐标 | `534` / `1653` |
| `QR_POLL_INTERVAL_MS` | 轮询二维码图片的时间间隔（毫秒） | `1000` |
| `QR_POLL_MAX_ATTEMPTS` | 轮询最大尝试次数 | `60` |

> 提示：如解锁手势不同，可自行修改 `src/index.ts` 中的滑动指令。

## 流程概览
1. 唤醒并解锁扫码设备，先强制停止微信确保干净状态，再重新启动微信并点击 “+” 坐标。
2. 调用 WERSS 登录接口，获取二维码信息，轮询二维码图片地址（404 视为图片尚未生成，最多尝试 60 次）。
3. 唤醒并解锁展示设备，在浏览器中打开二维码图片 URL。
4. 回到扫码设备，点击扫码入口，等待 15 秒，若开启公众号选择则点击相应坐标并再等待 5 秒，随后点击确认按钮，等待 20 秒，最后关闭微信。

脚本会在每条 `adb` 指令之间随机等待 3–6 秒，以模拟人工操作并给设备充足响应时间。

## 手动运行
开发调试阶段可直接使用 TypeScript 入口：
```bash
npm start
```

也可执行编译后的 JavaScript：
```bash
npm run build
node dist/index.js
```

## 使用 PM2 定时执行
项目自带 PM2 配置文件，可在每天凌晨 02:00 运行一次流程。

```bash
npm run build
pm2 start ecosystem.config.js
```

该进程（`we-mp-auto-scan`）配置了 `cron: "0 2 * * *"` 且 `autorestart: false`，因此每天只执行一次，流程结束后退出。日志与状态可通过以下命令查看：

```bash
pm2 status we-mp-auto-scan
pm2 logs we-mp-auto-scan
```

## 开发命令
- `npm run build`：编译 TypeScript 到 `dist/`
- `npm start`：使用 `ts-node` 直接运行入口脚本

可根据自身需求在 `src/index.ts` 中扩展容错、重试或其他设备操作逻辑。

## 常见问题（FAQ）
- **屏幕分辨率不同导致坐标不准怎么办？**
  先用 `adb exec-out screencap -p > screen.png` 抓取屏幕，再借助图形标尺或设计软件读取目标元素到左上角的像素距离，把结果填入 `.env`。
- **只有一个公众号时需要点击“公众号选择”吗？**
  如果流程中不会出现公众号选择页，可将 `ENABLE_PUBLIC_ACCOUNT_SELECTION=false`，脚本会跳过该步骤并直接在等待 15 秒后执行确认。
