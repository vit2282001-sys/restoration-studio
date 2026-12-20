const { app, BrowserWindow, shell, Menu, dialog } = require('electron');
const path = require('node:path');
const fs = require('node:fs');

const devResources = path.resolve(__dirname, '..', '..', 'Resources');
const RESOURCES = fs.existsSync(devResources) ? devResources : path.join(app.getAppPath(), 'Resources');
let mainWindow;
function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1440, height: 940, minWidth: 980, minHeight: 680,
    title: 'Restoration Studio', backgroundColor: '#f4f3ed',
    show: false,
    webPreferences: { nodeIntegration: false, contextIsolation: true, sandbox: true, webSecurity: true }
  });
  mainWindow.once('ready-to-show', () => mainWindow.show());
  mainWindow.loadFile(path.join(RESOURCES, 'index.html'));
  mainWindow.webContents.setWindowOpenHandler(({ url }) => {
    if (/^https?:\/\//i.test(url)) shell.openExternal(url);
    return { action: 'deny' };
  });
  mainWindow.webContents.on('will-navigate', (event, url) => {
    if (!url.startsWith('file:') && !url.startsWith('blob:')) event.preventDefault();
  });
  mainWindow.on('closed', () => { mainWindow = null; });
}

app.whenReady().then(() => {
  Menu.setApplicationMenu(Menu.buildFromTemplate([
    { label: 'Файл', submenu: [{ label: 'Перезапустить окно', accelerator: 'Ctrl+R', click: () => mainWindow?.reload() }, { type: 'separator' }, { role: 'quit', label: 'Выход' }] },
    { label: 'Вид', submenu: [{ role: 'resetZoom', label: 'Обычный масштаб' }, { role: 'zoomIn', label: 'Увеличить' }, { role: 'zoomOut', label: 'Уменьшить' }, { type: 'separator' }, { role: 'togglefullscreen', label: 'На весь экран' }] },
    { label: 'Справка', submenu: [{ label: 'О Restoration Studio', click: () => dialog.showMessageBox(mainWindow, { type: 'info', title: 'Restoration Studio', message: 'Restoration Studio 2.5.0', detail: 'Локальное приложение для документации, поиска и научного справочника реставратора живописи.' }) }] }
  ]));
  createWindow();
  app.on('activate', () => { if (BrowserWindow.getAllWindows().length === 0) createWindow(); });
});
app.on('window-all-closed', () => { if (process.platform !== 'darwin') app.quit(); });
