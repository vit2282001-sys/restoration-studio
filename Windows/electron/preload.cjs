'use strict';
const {contextBridge,ipcRenderer}=require('electron');
contextBridge.exposeInMainWorld('studioDownloads',{
 domestic:id=>ipcRenderer.invoke('studio-domestic-pdf',id)
});
