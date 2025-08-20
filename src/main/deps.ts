import { BrowserWindow, ipcMain } from 'electron';
import { runPnpmCommand } from './command';
import { DepsStatus } from './types';

export function createDeps(win: BrowserWindow): void {
    ipcMain.handle(
        'install-deps',
        (_, projectPath: string): Promise<DepsStatus> => {
            return runPnpmCommand(projectPath, ['install'], win);
        }
    );
}
