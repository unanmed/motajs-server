import { BrowserWindow } from 'electron';
import { join } from 'path';
import { DepsStatus } from './types';
import treeKill from 'tree-kill';
import { ChildProcess, fork } from 'child_process';

const processSet = new Set<ChildProcess>();

export function clearAllProcess(): void {
    processSet.forEach(v => {
        if (v.pid) {
            treeKill(v.pid);
        }
    });
}

export function execPnpm(cwd: string, command: string[]): ChildProcess {
    const isDev = process.env.NODE_ENV === 'development';
    const basePath = isDev
        ? join(process.cwd()) // 开发模式直接用 node_modules
        : join(process.resourcesPath, 'app.asar.unpacked');
    const pnpmBin = join(basePath, 'node_modules', 'pnpm/bin/pnpm.cjs');

    const child = fork(pnpmBin, command, {
        cwd: cwd,
        stdio: 'pipe',
        silent: true
    });

    processSet.add(child);

    return child;
}

export function runPnpmCommand(
    cwd: string,
    command: string[],
    win: BrowserWindow,
    created?: (process: ChildProcess) => void,
    stdout?: (data: string) => void
): Promise<DepsStatus> {
    return new Promise<DepsStatus>(resolve => {
        const child = execPnpm(cwd, command);

        if (!child.stdout || !child.stderr) return;

        created?.(child);

        // 捕获 stdout
        child.stdout.on('data', data => {
            stdout?.(data);
            const str: string = data.toString();
            win?.webContents.send('terminal-log', str);
        });

        // 捕获 stderr
        child.stderr.on('data', data => {
            win?.webContents.send(
                'terminal-log',
                '\x1b[31m' + data.toString() + '\x1b[0m'
            ); // 红色输出
        });

        child.on('exit', code => {
            if (code === 0) resolve({ success: true, code: 0 });
            else resolve({ success: false, code: code ?? 1 });
        });
    });
}
