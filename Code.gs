const CONFIG = {
  EVENT_NAME: 'Srinivasa Ramanujan Conference 2026',
  ROOT_FOLDER: 'Srinivasa Ramanujan Conference 2026 - Photo Portal',
  DAYS: ['Day 1', 'Day 2', 'Day 3', 'Other Day'],
  MAX_FILE_BYTES: 8 * 1024 * 1024,
  MAX_FILES_PER_UPLOAD: 20,
  ALLOWED_MIME: ['image/jpeg', 'image/png', 'image/webp'],
  SHEET_NAME: 'Photo Submissions'
};

function doGet(e) {
  if (e && e.parameter && e.parameter.action === 'gallery') {
    const day = String(e.parameter.day || '');
    const callback = String(e.parameter.callback || '');
    const payload = JSON.stringify({ ok: true, data: getPublicGallery(day) });
    if (callback && /^[A-Za-z_$][0-9A-Za-z_$\.]*$/.test(callback)) {
      return ContentService.createTextOutput(callback + '(' + payload + ');')
        .setMimeType(ContentService.MimeType.JAVASCRIPT);
    }
    return ContentService.createTextOutput(payload).setMimeType(ContentService.MimeType.JSON);
  }
  return HtmlService.createHtmlOutputFromFile('Index')
    .setTitle(CONFIG.EVENT_NAME + ' | Moments & Memories')
    .addMetaTag('viewport', 'width=device-width, initial-scale=1');
}

function setupPortal() {
  const props = PropertiesService.getScriptProperties();
  let rootId = props.getProperty('ROOT_FOLDER_ID');
  let root = rootId ? DriveApp.getFolderById(rootId) : DriveApp.createFolder(CONFIG.ROOT_FOLDER);
  props.setProperty('ROOT_FOLDER_ID', root.getId());

  CONFIG.DAYS.forEach(day => {
    ['PENDING', 'APPROVED', 'REJECTED'].forEach(status => {
      const folderName = day.replace(' ', '_') + '_' + status;
      const it = root.getFoldersByName(folderName);
      const folder = it.hasNext() ? it.next() : root.createFolder(folderName);
      props.setProperty(folderName + '_ID', folder.getId());
    });
  });

  let ssId = props.getProperty('SPREADSHEET_ID');
  let ss = ssId ? SpreadsheetApp.openById(ssId) : SpreadsheetApp.create(CONFIG.EVENT_NAME + ' - Photo Register');
  props.setProperty('SPREADSHEET_ID', ss.getId());
  let sh = ss.getSheetByName(CONFIG.SHEET_NAME) || ss.insertSheet(CONFIG.SHEET_NAME);
  if (sh.getLastRow() === 0) {
    sh.appendRow(['Photo ID', 'Day', 'Contributor', 'Category', 'File Name', 'Drive File ID', 'Uploaded At', 'Status']);
    sh.setFrozenRows(1);
  }
  return 'Setup complete. Root folder: ' + root.getUrl() + ' | Register: ' + ss.getUrl();
}

function setAdminPassword() {
  const password = 'CHANGE-THIS-TO-A-LONG-UNIQUE-PASSWORD';
  if (password.indexOf('CHANGE-THIS') === 0) throw new Error('Edit setAdminPassword() and enter your own strong password first.');
  PropertiesService.getScriptProperties().setProperty('ADMIN_PASSWORD_HASH', sha256_(password));
  return 'Admin password saved.';
}

function loginAdmin(password) {
  const saved = PropertiesService.getScriptProperties().getProperty('ADMIN_PASSWORD_HASH');
  if (!saved || sha256_(String(password || '')) !== saved) throw new Error('Incorrect password.');
  const token = Utilities.getUuid() + Utilities.getUuid();
  CacheService.getScriptCache().put('ADMIN_' + token, '1', 1800);
  return token;
}

function submitPhotos(payload) {
  if (!payload || payload.website) throw new Error('Submission rejected.');
  const day = String(payload.day || '');
  if (CONFIG.DAYS.indexOf(day) === -1) throw new Error('Select a valid conference day.');
  if (!Array.isArray(payload.files) || payload.files.length < 1 || payload.files.length > CONFIG.MAX_FILES_PER_UPLOAD) {
    throw new Error('Choose between 1 and ' + CONFIG.MAX_FILES_PER_UPLOAD + ' photos per upload.');
  }
  const props = PropertiesService.getScriptProperties();
  const folder = DriveApp.getFolderById(props.getProperty(day.replace(' ', '_') + '_PENDING_ID'));
  const sh = getSheet_();
  const contributor = String(payload.contributor || 'Guest').trim().slice(0, 80) || 'Guest';
  const category = String(payload.category || 'Other Moments').trim().slice(0, 60);
  const results = [];
  payload.files.forEach(item => {
    const mime = String(item.mimeType || '');
    if (CONFIG.ALLOWED_MIME.indexOf(mime) === -1) throw new Error('Only JPG, PNG and WEBP images are accepted.');
    const bytes = Utilities.base64Decode(String(item.data || ''));
    if (!bytes.length || bytes.length > CONFIG.MAX_FILE_BYTES) throw new Error('Each photo must be 8 MB or smaller.');
    const safeName = String(item.name || 'conference-photo').replace(/[^\w.\- ]/g, '_').slice(0, 100);
    const file = folder.createFile(Utilities.newBlob(bytes, mime, safeName));
    const id = Utilities.getUuid();
    sh.appendRow([id, day, contributor, category, safeName, file.getId(), new Date(), 'Pending']);
    results.push({id: id, name: safeName});
  });
  return {message: results.length + ' photo(s) submitted for ' + day + ' review.', photos: results};
}

function getPublicGallery(day) {
  if (CONFIG.DAYS.indexOf(String(day)) === -1) throw new Error('Invalid conference day.');
  const rows = getSheet_().getDataRange().getValues();
  if (rows.length < 2) return [];
  return rows.slice(1).filter(r => r[1] === day && r[7] === 'Approved').map(r => ({
    id: String(r[0]), day: String(r[1]), contributor: String(r[2]), category: String(r[3]),
    name: String(r[4]), fileId: String(r[5]),
    imageUrl: 'https://drive.google.com/thumbnail?id=' + encodeURIComponent(String(r[5])) + '&sz=w1200',
    viewUrl: 'https://drive.google.com/uc?export=view&id=' + encodeURIComponent(String(r[5]))
  })).reverse();
}

function getAdminPhotos(token, day, status) {
  requireAdmin_(token);
  const rows = getSheet_().getDataRange().getValues();
  if (rows.length < 2) return [];
  return rows.slice(1).filter(r => (!day || r[1] === day) && (!status || r[7] === status)).map(r => ({
    id: String(r[0]), day: String(r[1]), contributor: String(r[2]), category: String(r[3]),
    name: String(r[4]), fileId: String(r[5]), uploadedAt: r[6] ? new Date(r[6]).toLocaleString() : '',
    status: String(r[7]),
    imageUrl: 'https://drive.google.com/thumbnail?id=' + encodeURIComponent(String(r[5])) + '&sz=w600'
  })).reverse();
}

function reviewPhoto(token, photoId, decision) {
  requireAdmin_(token);
  if (['Approved', 'Rejected'].indexOf(decision) === -1) throw new Error('Invalid review decision.');
  const sh = getSheet_(), values = sh.getDataRange().getValues();
  for (let i = 1; i < values.length; i++) {
    if (String(values[i][0]) === String(photoId)) {
      const day = String(values[i][1]), file = DriveApp.getFileById(String(values[i][5]));
      const props = PropertiesService.getScriptProperties();
      const prefix = day.replace(' ', '_');
      const target = DriveApp.getFolderById(props.getProperty(prefix + '_' + decision.toUpperCase() + '_ID'));
      target.addFile(file);
      const source = DriveApp.getFolderById(props.getProperty(prefix + '_PENDING_ID'));
      source.removeFile(file);
      if (decision === 'Approved') file.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);
      sh.getRange(i + 1, 8).setValue(decision);
      return decision + ': ' + String(values[i][4]);
    }
  }
  throw new Error('Photo not found.');
}

function changePhotoDay(token, photoId, newDay) {
  requireAdmin_(token);
  newDay = String(newDay || '');
  if (CONFIG.DAYS.indexOf(newDay) === -1) throw new Error('Invalid conference day.');
  const sh = getSheet_(), values = sh.getDataRange().getValues();
  const props = PropertiesService.getScriptProperties();
  for (let i = 1; i < values.length; i++) {
    if (String(values[i][0]) !== String(photoId)) continue;
    const oldDay = String(values[i][1]);
    if (oldDay === newDay) return 'No change needed.';
    const status = String(values[i][7]);
    const file = DriveApp.getFileById(String(values[i][5]));
    const suffix = status.toUpperCase();
    const sourceId = props.getProperty(oldDay.replace(' ', '_') + '_' + suffix + '_ID');
    const targetId = props.getProperty(newDay.replace(' ', '_') + '_' + suffix + '_ID');
    if (!sourceId || !targetId) throw new Error('Day folders are not configured. Run setupPortal() in Apps Script.');
    DriveApp.getFolderById(targetId).addFile(file);
    DriveApp.getFolderById(sourceId).removeFile(file);
    sh.getRange(i + 1, 2).setValue(newDay);
    return 'Photo moved to ' + newDay + '.';
  }
  throw new Error('Photo not found.');
}

function approveAll(token, day) {
  requireAdmin_(token);
  day = String(day || '');
  if (day && CONFIG.DAYS.indexOf(day) === -1) throw new Error('Invalid conference day.');
  const sh = getSheet_(), values = sh.getDataRange().getValues();
  const props = PropertiesService.getScriptProperties();
  let count = 0;
  for (let i = 1; i < values.length; i++) {
    if (String(values[i][7]) !== 'Pending' || (day && String(values[i][1]) !== day)) continue;
    const photoDay = String(values[i][1]);
    const file = DriveApp.getFileById(String(values[i][5]));
    const prefix = photoDay.replace(' ', '_');
    const sourceId = props.getProperty(prefix + '_PENDING_ID');
    const targetId = props.getProperty(prefix + '_APPROVED_ID');
    if (!sourceId || !targetId) throw new Error('Day folders are not configured. Run setupPortal() in Apps Script.');
    DriveApp.getFolderById(targetId).addFile(file);
    DriveApp.getFolderById(sourceId).removeFile(file);
    file.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);
    sh.getRange(i + 1, 8).setValue('Approved');
    count++;
  }
  return {count: count, message: count + ' pending photo(s) approved' + (day ? ' for ' + day : ' across all days') + '.'};
}

function deletePhoto(token, photoId) {
  requireAdmin_(token);
  const sh = getSheet_(), values = sh.getDataRange().getValues();
  for (let i = 1; i < values.length; i++) {
    if (String(values[i][0]) === String(photoId)) {
      DriveApp.getFileById(String(values[i][5])).setTrashed(true);
      sh.getRange(i + 1, 8).setValue('Deleted');
      return 'Photo deleted.';
    }
  }
  throw new Error('Photo not found.');
}

function getSheet_() {
  const id = PropertiesService.getScriptProperties().getProperty('SPREADSHEET_ID');
  if (!id) throw new Error('Run setupPortal() first.');
  return SpreadsheetApp.openById(id).getSheetByName(CONFIG.SHEET_NAME);
}
function requireAdmin_(token) {
  if (!token || CacheService.getScriptCache().get('ADMIN_' + token) !== '1') throw new Error('Admin session expired. Please sign in again.');
}
function sha256_(value) {
  return Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, value)
    .map(b => ('0' + ((b + 256) % 256).toString(16)).slice(-2)).join('');
}


// HTTP API adapter for Vercel-hosted frontend.
// Deploy this Apps Script as a Web App (execute as owner; access Anyone).
function doPost(e) {
  try {
    const body = JSON.parse((e && e.postData && e.postData.contents) || '{}');
    const action = String(body.action || '');
    let result;
    switch (action) {
      case 'submitPhotos':
        result = submitPhotos(body.payload || {});
        break;
      case 'loginAdmin':
        result = { token: loginAdmin(body.password || '') };
        break;
      case 'getAdminPhotos':
        result = getAdminPhotos(body.token, body.day || '', body.status || '');
        break;
      case 'reviewPhoto':
        result = reviewPhoto(body.token, body.photoId, body.decision);
        break;
      case 'deletePhoto':
        result = deletePhoto(body.token, body.photoId);
        break;
      default:
        throw new Error('Unknown API action.');
    }
    return ContentService.createTextOutput(JSON.stringify({ ok: true, data: result }))
      .setMimeType(ContentService.MimeType.JSON);
  } catch (err) {
    return ContentService.createTextOutput(JSON.stringify({ ok: false, error: String(err && err.message || err) }))
      .setMimeType(ContentService.MimeType.JSON);
  }
}


// JSON API for a separate Vercel-hosted frontend.
// Deploy this Apps Script as a Web App: execute as owner, access Anyone.
function doPost(e) {
  try {
    const body = JSON.parse((e && e.postData && e.postData.contents) || '{}');
    let result;
    switch (String(body.action || '')) {
      case 'submitPhotos': result = submitPhotos(body.payload || {}); break;
      case 'loginAdmin': result = { token: loginAdmin(body.password || '') }; break;
      case 'getAdminPhotos': result = getAdminPhotos(body.token, body.day || '', body.status || ''); break;
      case 'reviewPhoto': result = reviewPhoto(body.token, body.photoId, body.decision); break;\n      case 'changePhotoDay': result = changePhotoDay(body.token, body.photoId, body.day); break;\n      case 'approveAll': result = approveAll(body.token, body.day); break;
      case 'deletePhoto': result = deletePhoto(body.token, body.photoId); break;
      default: throw new Error('Unknown API action.');
    }
    return ContentService.createTextOutput(JSON.stringify({ok:true,data:result})).setMimeType(ContentService.MimeType.JSON);
  } catch (err) {
    return ContentService.createTextOutput(JSON.stringify({ok:false,error:String(err && err.message || err)})).setMimeType(ContentService.MimeType.JSON);
  }
}
