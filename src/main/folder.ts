import { BrowserWindow, dialog, ipcMain } from 'electron';
import { pathExists, readFile } from 'fs-extra';
import { resolve } from 'path';

interface SelectedFolder {
    valid: boolean;
    path: string;
    name: string;
}

interface ProjectName {
    valid: boolean;
    name: string;
}

export function createFolder(win: BrowserWindow): void {
    ipcMain.handle('select-folder', async (): Promise<SelectedFolder> => {
        const result = await dialog.showOpenDialog(win, {
            properties: ['openDirectory'] // 只允许选文件夹
        });

        if (result.canceled || result.filePaths.length === 0) {
            return {
                valid: false,
                path: '',
                name: ''
            };
        }
        const folder = result.filePaths[0];
        const valid = await checkFolder(folder);
        if (!valid) {
            return {
                valid: false,
                path: folder,
                name: ''
            };
        }
        const name = await getName(folder);
        if (!name.valid) {
            return {
                valid: false,
                path: folder,
                name: ''
            };
        }
        return {
            valid: true,
            path: folder,
            name: name.name
        };
    });
}

async function checkFolder(folder: string): Promise<boolean> {
    const hasData = await pathExists(resolve(folder, 'public/project/data.js'));
    if (!hasData) return false;
    return true;
}

async function getName(folder: string): Promise<ProjectName> {
    const path = resolve(folder, 'public/project/data.js');
    const data = await readFile(path, 'utf-8');
    const json = data.split('\n').slice(1).join('\n');
    try {
        const parsed = JSON.parse(json);
        return { valid: true, name: parsed.firstData.name };
    } catch {
        return { valid: false, name: '' };
    }
}
