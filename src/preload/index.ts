import { contextBridge, ipcRenderer } from 'electron';
import { electronAPI } from '@electron-toolkit/preload';

// Custom APIs for renderer
const api = {
    selectFolder: () => ipcRenderer.invoke('select-folder'),
    installDeps: (path: string) => ipcRenderer.invoke('install-deps', path),
    onStdout: (callback: (msg: string) => void) => {
        ipcRenderer.on('terminal-log', (_, msg) => callback(msg));
    },
    serve: (path: string) => ipcRenderer.invoke('serve-tower', path),
    stopServer: (path: string) => ipcRenderer.invoke('stop-server', path),
    open: (url: string) => ipcRenderer.invoke('open-url', url),
    build: (path: string) => ipcRenderer.invoke('build-tower', path),
    onceServeEnd: (cb: () => void) => ipcRenderer.once('serve-end', cb)
};

// Use `contextBridge` APIs to expose Electron APIs to
// renderer only if context isolation is enabled, otherwise
// just add to the DOM global.
if (process.contextIsolated) {
    try {
        contextBridge.exposeInMainWorld('electron', electronAPI);
        contextBridge.exposeInMainWorld('api', api);
    } catch (error) {
        console.error(error);
    }
} else {
    // @ts-ignore (define in dts)
    window.electron = electronAPI;
    // @ts-ignore (define in dts)
    window.api = api;
}
