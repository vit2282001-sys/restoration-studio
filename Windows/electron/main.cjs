const { ipcMain, app, BrowserWindow, shell, Menu, dialog } = require('electron');
const path = require('node:path');
const fs = require('node:fs');

app.setPath("userData",path.join(app.getPath("appData"),"RestorationStudioPreview270"));
if(!app.requestSingleInstanceLock())app.exit(0);
const devResources = path.resolve(__dirname, '..', '..', 'Resources');
const RESOURCES = !app.isPackaged && fs.existsSync(path.join(devResources,"index.html")) ? devResources : path.join(app.getAppPath(), 'Resources');
let mainWindow;
const {pathToFileURL}=require('node:url');
const domesticPDF=require('./domestic-pdf.cjs');
ipcMain.handle('studio-domestic-pdf',(event,id)=>{
 if(event.senderFrame!==mainWindow?.webContents.mainFrame||
    event.senderFrame.url!==pathToFileURL(path.join(RESOURCES,'index.html')).href)throw Error('Недоступно');
 return domesticPDF(RESOURCES,id);
});
function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1440, height: 940, minWidth: 980, minHeight: 680,
    title: 'Restoration Studio', backgroundColor: '#f4f3ed',
    show: false,
    webPreferences: { preload:path.join(__dirname,'preload.cjs'), nodeIntegration: false, contextIsolation: true, sandbox: true, webSecurity: true }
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
    { label: 'Справка', submenu: [{ label: 'О Restoration Studio', click: () => dialog.showMessageBox(mainWindow, { type: 'info', title: 'Restoration Studio', message: 'Restoration Studio 2.7.0', detail: 'Локальное приложение для документации, поиска и научного справочника реставратора живописи.' }) }] }
  ]));
  createWindow();
  app.on('activate', () => { if (BrowserWindow.getAllWindows().length === 0) createWindow(); });
});
app.on('window-all-closed', () => { if (process.platform !== 'darwin') app.quit(); });
