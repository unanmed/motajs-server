import { BrowserWindow, ipcMain } from 'electron';
import { runPnpmCommand } from './command';
import { BuildStatus } from './types';

export function createBuild(win: BrowserWindow): void {
    ipcMain.handle(
        'build-tower',
        async (_, path: string): Promise<BuildStatus> => {
            const status = await runPnpmCommand(path, ['build:game'], win);

            return { success: status.success };
        }
    );
}
