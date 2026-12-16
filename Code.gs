/**
 * 王大胆买手 — Google 表格后端 (Apps Script)
 *
 * 1) 把下面的 PASSWORD 改成你的密码
 * 2) 运行一次 setup（授权）
 * 3) 部署 → 新部署 → 类型：网页应用；执行身份：我；访问权限：所有人
 * 4) 把网页应用地址粘贴到 index.html 的 API_URL
 * 修改代码后：部署 → 管理部署 → ✏️ → 版本：新版本 → 部署（地址不变）
 */
const PASSWORD = 'CHANGE-ME';
const SHEET_NAME = 'records';
const COLS = ['id','type','title','date','place','note','createdAt','updatedAt'];

function setup() { sheet_(); }

function sheet_() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sh = ss.getSheetByName(SHEET_NAME);
  if (!sh) sh = ss.insertSheet(SHEET_NAME);
  if (sh.getLastRow() === 0) {
    sh.getRange(1, 1, 1, COLS.length).setValues([COLS]).setFontWeight('bold');
    sh.setFrozenRows(1);
    sh.getRange(1, 1, sh.getMaxRows(), COLS.length).setNumberFormat('@');
  }
  return sh;
}
function out_(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }
function authOk_(k) { return PASSWORD && PASSWORD !== 'CHANGE-ME' && String(k || '') === PASSWORD; }

function readAll_() {
  const sh = sheet_(), n = sh.getLastRow() - 1;
  if (n <= 0) return [];
  return sh.getRange(2, 1, n, COLS.length).getDisplayValues().filter(r => r[0]).map(r => {
    const o = {}; COLS.forEach((c, i) => o[c] = r[i]);
    o.createdAt = Number(o.createdAt) || 0; o.updatedAt = Number(o.updatedAt) || 0;
    return o;
  });
}
function findRow_(sh, id) {
  const n = sh.getLastRow() - 1; if (n <= 0) return -1;
  const ids = sh.getRange(2, 1, n, 1).getDisplayValues();
  for (let i = 0; i < ids.length; i++) if (ids[i][0] === id) return i + 2;
  return -1;
}

function doGet(e) {
  const p = (e && e.parameter) || {};
  if (!authOk_(p.key)) return out_({ ok: false, error: 'auth' });
  return out_({ ok: true, records: readAll_() });
}

function doPost(e) {
  let b; try { b = JSON.parse(e.postData.contents); } catch (err) { return out_({ ok: false, error: 'bad_request' }); }
  if (!authOk_(b.key)) return out_({ ok: false, error: 'auth' });
  const lock = LockService.getScriptLock(); lock.waitLock(15000);
  try {
    const sh = sheet_();
    if (b.action === 'save' && b.record && b.record.id) {
      const row = COLS.map(c => { const v = b.record[c]; return v == null ? '' : String(v).slice(0, 5000); });
      let r = findRow_(sh, String(b.record.id));
      if (r < 0) r = sh.getLastRow() + 1;
      sh.getRange(r, 1, 1, COLS.length).setNumberFormat('@').setValues([row]);
      return out_({ ok: true });
    }
    if (b.action === 'delete' && b.id) {
      const r = findRow_(sh, String(b.id)); if (r > 0) sh.deleteRow(r);
      return out_({ ok: true });
    }
    return out_({ ok: false, error: 'unknown_action' });
  } finally { lock.releaseLock(); }
}

/* ===== 每日自动备份（只需运行一次 setupBackup） =====
 * 每天凌晨 3 点（首尔时间）把 records 表复制成一个新的 Google 表格，
 * 放进 Google 云端硬盘的「王大胆买手 备份」文件夹，保留最近 30 份。
 */
const BACKUP_FOLDER = '王大胆买手 备份';
const BACKUP_KEEP = 30;

function backupDaily() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const src = ss.getSheetByName(SHEET_NAME);
  if (!src) return;
  const it = DriveApp.getFoldersByName(BACKUP_FOLDER);
  const folder = it.hasNext() ? it.next() : DriveApp.createFolder(BACKUP_FOLDER);
  const name = '王大胆买手 备份 ' + Utilities.formatDate(new Date(), 'Asia/Seoul', 'yyyy-MM-dd');
  if (folder.getFilesByName(name).hasNext()) return;           // 今天已经备份过
  const data = src.getDataRange().getDisplayValues();
  const copy = SpreadsheetApp.create(name);
  const sh = copy.getSheets()[0].setName(SHEET_NAME);
  if (data.length && data[0].length) {
    sh.getRange(1, 1, data.length, data[0].length).setNumberFormat('@').setValues(data);
  }
  DriveApp.getFileById(copy.getId()).moveTo(folder);
  // 只保留最近 BACKUP_KEEP 份，旧的放进回收站
  const files = [];
  const fi = folder.getFiles();
  while (fi.hasNext()) files.push(fi.next());
  files.sort((a, b) => b.getDateCreated() - a.getDateCreated());
  files.slice(BACKUP_KEEP).forEach(f => f.setTrashed(true));
}

function setupBackup() {
  ScriptApp.getProjectTriggers()
    .filter(t => t.getHandlerFunction() === 'backupDaily')
    .forEach(t => ScriptApp.deleteTrigger(t));
  ScriptApp.newTrigger('backupDaily').timeBased().everyDays(1).atHour(3).inTimezone('Asia/Seoul').create();
  backupDaily();   // 立刻做第一份备份
}
