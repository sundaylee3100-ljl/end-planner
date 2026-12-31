# 临终规划师

[打开免费工具](https://sundaylee3100-ljl.github.io/end-planner/) · [试读家庭沟通手册](https://sundaylee3100-ljl.github.io/end-planner/sample.pdf) · [家庭手册与机构咨询](https://sundaylee3100-ljl.github.io/end-planner/#guide)

从最容易说清楚的一件事开始。遇事先联系谁？家里的重要文件放在哪里？哪些照片希望家人留一份？

## 给使用者

1. 任选一个主题开始，或先打开隔离的示例。示例修改不会覆盖个人草稿。
2. 分次记录家人联系卡、资产线索、数字遗产、信件、照护意愿和告别安排。时间胶囊只是开启提示，不会定时发信。
3. 在「预览与打印」里检查家属版。默认只有联系卡，额外勾选的主题会包含该主题全部记录。可使用系统打印、另存为 PDF，也可单独打印信件。
4. 在「数据管理」下载备份。导入旧版 JSON 或加密文件后，确认替换前请先保留当前版本。

本工具仅供记录和家庭沟通。正式遗嘱、医疗指示、捐献登记及本地具体安排请向相应专业人士或机构确认。

## 隐私与限制

- 不注册、不上传规划，不使用分析脚本。静态网站托管方仍会收到正常的网页请求。打开邮件草稿或站外页面由用户主动触发，规划内容不会带入。
- 当前浏览器的 `localStorage` 以明文保存草稿，沿用键 `endLifePlanner`，同源网页可能共享存储。请用私人设备，避免写入密码、证件号、卡号或密钥。清理站点数据、隐私模式结束或更换设备都可能造成记录丢失。
- 旧版身份证字段只保留在本机记录与备份，可在资产主题移除，不出现在打印稿中。未能识别的旧记录不会被自动覆盖。
- 加密仅针对下载的 JSON。使用浏览器 Web Crypto 的 PBKDF2-SHA-256（600,000 次）、随机 16 字节盐和 AES-256-GCM（随机 12 字节 IV）。请独立保管高强度口令，丢失无法重置。另见 [MDN Web Crypto](https://developer.mozilla.org/en-US/docs/Web/API/SubtleCrypto/deriveKey)。
- 共用设备请特别注意已下载的明文文件、打印队列和副本。加密功能应通过 HTTPS 或 localhost 使用。

## 开发与发布

无运行时依赖。从仓库根目录运行以下命令，访问 http://127.0.0.1:8143/ 即可。单元测试使用 Node.js 22 或更新版本。

```sh
python -m http.server 8143 --bind 127.0.0.1 --directory end-planner
node --test test/planner.test.js
```

| 位置                                  | 作用                                         |
| ------------------------------------- | -------------------------------------------- |
| `end-planner/index.html`、`style.css` | 页面、窄屏与打印样式                         |
| `end-planner/planner.js`              | 数据模型、迁移、选择性预览及加密备份         |
| `end-planner/app.js`                  | 本地交互、隔离示例、打印与存储冲突处理       |
| `end-planner/offers.js`               | 公开联系邮箱、家庭版参考价、可选站外商品地址 |
| `end-planner/sample.pdf`              | 仅供公开试读的两页样张                       |

`master` 中的 `end-planner/` 是发布源，GitHub Pages 读取 `gh-pages` 根目录。发布时将该目录的内容原样同步到发布分支，保留两边历史。不要将仓库根目录、私人备份、完整商品、支付凭据或客户资料放入站点。旧的单文件版本见 `gh-pages` 历史提交 `79f072d`。

站点以免费个人工具为主。咨询入口仅预填邮件主题和咨询文案，站内不收款。只有在外部商品已上架、交付与售后均确认后，才在 `offers.js` 填写商品的公开 HTTPS 地址。空值保持咨询模式。遵守 [GitHub Pages 使用限制](https://docs.github.com/en/pages/getting-started-with-github-pages/github-pages-limits)。
