# 王大胆买手

韩国进货（₩）→ 中国卖出（¥）的记账网页应用：库存、销售、利润、未收款、费用（机票·住宿·运费）。

- 前端：`index.html`（GitHub Pages）
- 后端：Google 表格 + Apps Script（`Code.gs`），密码保护
- 可添加到手机主屏幕，离线也能打开

## 设置
1. 新建 Google 表格（例：`王大胆买手 DB`）→ 扩展程序 → Apps Script。
2. 粘贴 `Code.gs` 全部内容，把 `PASSWORD = 'CHANGE-ME'` 改成密码。
3. 选择函数 `setup` → 运行 → 授权（高级 → 转至… → 允许）。
4. 部署 → 新部署 → 类型：网页应用；执行身份：我；访问权限：所有人 → 复制网页应用地址。
5. `index.html` 中 `const API_URL = "PASTE_APPS_SCRIPT_URL_HERE";` 换成该地址。
6. GitHub：Settings → Pages → Branch `main` / root → Save。

修改 `Code.gs` 后：部署 → 管理部署 → ✏️ → 版本：新版本 → 部署（地址不变）。

## 表格结构（`records`）
`id, type(item/sale/cost), title, date, place, note(JSON), createdAt, updatedAt`
