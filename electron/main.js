const { app, BrowserWindow, ipcMain, dialog, Menu } = require('electron');
const path = require('path');
const fs = require('fs');
const { fsrs, createEmptyCard, Rating } = require('ts-fsrs');

const scheduler = fsrs({ enable_fuzz: false, enable_short_term: false });

const ALLOWED_CONTENT_FILES = new Set([
  'a1_units.json',
  'practice_pack.json',
  'grammar_guide.json',
  'writing_rules.json',
  'level_test.json',
  'story_club.json'
]);

const ALLOWED_LOCALES = new Set(['en', 'pt', 'es', 'fr', 'de']);
const MAX_IMPORT_BYTES = 5 * 1024 * 1024; // 5 MB safety cap

function detectSystemLocale() {
  const raw = String(app.getLocale() || 'en').toLowerCase().split(/[-_]/)[0];
  return ALLOWED_LOCALES.has(raw) ? raw : 'en';
}

function stateFilePath() {
  return path.join(app.getPath('userData'), 'journey-progress.json');
}

function defaultState() {
  return {
    version: 1,
    createdAt: new Date().toISOString(),
    uiLang: detectSystemLocale(),
    level: 'A1',
    levelHistory: [],
    days: {},
    completedUnits: {},
    listeningAnswers: {},
    fillAnswers: {},
    storyAnswers: {},
    mistakes: {},
    fsrsCards: {},
    customCards: [],
    writingDrafts: {},
    speakingNotes: {},
    dailyChecklist: {}
  };
}

function sanitizeState(raw) {
  const base = defaultState();
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return base;
  const level = ['A1', 'A2', 'B1'].includes(raw.level) ? raw.level : 'A1';
  const uiLang = ALLOWED_LOCALES.has(raw.uiLang) ? raw.uiLang : detectSystemLocale();
  const obj = (v) => (v && typeof v === 'object' && !Array.isArray(v) ? v : {});
  const arr = (v) => (Array.isArray(v) ? v : []);
  return {
    version: 1,
    createdAt: typeof raw.createdAt === 'string' ? raw.createdAt : base.createdAt,
    uiLang,
    level,
    levelHistory: arr(raw.levelHistory).slice(-50),
    days: obj(raw.days),
    completedUnits: obj(raw.completedUnits),
    listeningAnswers: obj(raw.listeningAnswers),
    fillAnswers: obj(raw.fillAnswers),
    storyAnswers: obj(raw.storyAnswers),
    mistakes: obj(raw.mistakes),
    fsrsCards: obj(raw.fsrsCards),
    customCards: arr(raw.customCards).slice(0, 5000),
    writingDrafts: obj(raw.writingDrafts),
    speakingNotes: obj(raw.speakingNotes),
    dailyChecklist: obj(raw.dailyChecklist)
  };
}

function readState() {
  const file = stateFilePath();
  if (!fs.existsSync(file)) return defaultState();
  try {
    const raw = fs.readFileSync(file, 'utf-8');
    return sanitizeState(JSON.parse(raw));
  } catch {
    return defaultState();
  }
}

function writeState(nextState) {
  const clean = sanitizeState(nextState);
  const dir = app.getPath('userData');
  fs.mkdirSync(dir, { recursive: true });
  const file = stateFilePath();
  const weekday = new Date().getDay();
  const backup = path.join(dir, `backup-day-${weekday}.json`);

  if (fs.existsSync(file)) {
    let shouldBackup = true;
    if (fs.existsSync(backup)) {
      const mtime = fs.statSync(backup).mtime;
      if (mtime.toDateString() === new Date().toDateString()) shouldBackup = false;
    }
    if (shouldBackup) {
      fs.copyFileSync(file, backup);
    }
  }

  const tmp = file + '.tmp';
  fs.writeFileSync(tmp, JSON.stringify(clean, null, 2), 'utf-8');
  fs.renameSync(tmp, file);
  return true;
}

function createWindow() {
  const win = new BrowserWindow({
    width: 1240,
    height: 820,
    minWidth: 920,
    minHeight: 640,
    title: 'English Journey',
    backgroundColor: '#f5f6fa',
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true
    }
  });

  // Prevent any unexpected navigation or popup windows
  win.webContents.setWindowOpenHandler(() => ({ action: 'deny' }));
  win.webContents.on('will-navigate', (event, url) => {
    if (!url.startsWith('file://')) {
      event.preventDefault();
    }
  });

  win.loadFile(path.join(__dirname, '..', 'src', 'index.html'));
}

app.whenReady().then(() => {
  if (process.platform === 'darwin') {
    Menu.setApplicationMenu(Menu.buildFromTemplate([
      {
        label: app.name,
        submenu: [{ role: 'about' }, { type: 'separator' }, { role: 'quit' }]
      },
      {
        label: 'Edit',
        submenu: [{ role: 'undo' }, { role: 'redo' }, { type: 'separator' }, { role: 'cut' }, { role: 'copy' }, { role: 'paste' }, { role: 'selectAll' }]
      },
      {
        label: 'View',
        submenu: [{ role: 'reload' }, { type: 'separator' }, { role: 'resetZoom' }, { role: 'zoomIn' }, { role: 'zoomOut' }]
      }
    ]));
  } else {
    Menu.setApplicationMenu(null);
  }

  ipcMain.handle('journey:loadState', () => readState());
  ipcMain.handle('journey:saveState', (_evt, state) => writeState(state));

  ipcMain.handle('journey:fsrsRate', (_evt, { cardData, grade }) => {
    const now = new Date();
    const card = cardData
      ? { ...cardData, due: new Date(cardData.due), last_review: cardData.last_review ? new Date(cardData.last_review) : undefined }
      : createEmptyCard(now);
    const ratings = [Rating.Again, Rating.Hard, Rating.Good, Rating.Easy];
    const r = ratings[Math.max(0, Math.min(3, Number(grade) || 0))];
    const result = scheduler.next(card, now, r).card;
    const dueDate = result.due.toISOString().slice(0, 10);
    return { card: result, dueDate };
  });

  ipcMain.handle('journey:exportProgress', async (_evt, state) => {
    const { canceled, filePath } = await dialog.showSaveDialog({
      title: 'Export English Journey Progress',
      defaultPath: `english-journey-backup-${new Date().toISOString().slice(0, 10)}.json`,
      filters: [{ name: 'JSON', extensions: ['json'] }]
    });
    if (canceled || !filePath) return { ok: false, canceled: true };
    fs.writeFileSync(filePath, JSON.stringify(sanitizeState(state), null, 2), 'utf-8');
    return { ok: true, filePath };
  });

  ipcMain.handle('journey:importProgress', async () => {
    const { canceled, filePaths } = await dialog.showOpenDialog({
      title: 'Import English Journey Progress',
      properties: ['openFile'],
      filters: [{ name: 'JSON', extensions: ['json'] }]
    });
    if (canceled || !filePaths.length) return { ok: false, canceled: true };
    try {
      const stat = fs.statSync(filePaths[0]);
      if (stat.size > MAX_IMPORT_BYTES) {
        return { ok: false, error: 'Backup file exceeds 5 MB limit.' };
      }
      const parsed = JSON.parse(fs.readFileSync(filePaths[0], 'utf-8'));
      if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) {
        throw new Error('Invalid JSON structure.');
      }
      const clean = sanitizeState(parsed);
      writeState(clean);
      return { ok: true, state: clean };
    } catch (err) {
      return { ok: false, error: err.message };
    }
  });

  ipcMain.handle('journey:loadContent', (_evt, filename) => {
    const safe = path.basename(String(filename || ''));
    if (!ALLOWED_CONTENT_FILES.has(safe)) {
      throw new Error(`Disallowed content file: ${safe}`);
    }
    const full = path.join(__dirname, '..', 'content', safe);
    return JSON.parse(fs.readFileSync(full, 'utf-8'));
  });

  ipcMain.handle('journey:loadLocale', (_evt, code) => {
    const safe = ALLOWED_LOCALES.has(code) ? code : 'en';
    const full = path.join(__dirname, '..', 'content', 'i18n', `${safe}.json`);
    return JSON.parse(fs.readFileSync(full, 'utf-8'));
  });

  ipcMain.handle('journey:appInfo', () => ({
    version: app.getVersion(),
    platform: process.platform,
    systemLocale: detectSystemLocale(),
    dataPath: stateFilePath()
  }));

  createWindow();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});
