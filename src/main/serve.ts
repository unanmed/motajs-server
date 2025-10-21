import { BrowserWindow, ipcMain } from 'electron';
import { ServerStatus } from './types';
import { clearLockedPorts, portNumbers, default as port } from 'get-port';
import { runPnpmCommand } from './command';
import { ChildProcess, exec } from 'child_process';
import open from 'open';
import treeKill from 'tree-kill';

interface ServerPortStatus {
    process: ChildProcess;
    vitePort: number;
    serverPort: number;
}

const serverStatus = new Map<string, ServerPortStatus>();

export function createServe(win: BrowserWindow): void {
    ipcMain.handle(
        'serve-tower',
        async (_, projectPath: string): Promise<ServerStatus> => {
            clearLockedPorts();
            // @ts-expect-error 类型错误
            const vitePort = await port.default({
                port: portNumbers(5173, 5273)
            });
            // @ts-expect-error 类型错误
            const serverPort = await port.default({
                port: portNumbers(3000, 3100)
            });

            await new Promise<void>(res => {
                runPnpmCommand(
                    projectPath,
                    ['dev', vitePort.toString(), serverPort.toString()],
                    win,
                    process => {
                        serverStatus.set(projectPath, {
                            process,
                            vitePort,
                            serverPort
                        });
                    },
                    data => {
                        if (data.includes('文档地址')) res();
                    }
                ).then(() => {
                    win.webContents.send('serve-end');
                });
            });

            // @ts-expect-error 类型错误
            open.default(`http://localhost:${vitePort}/`);
            // @ts-expect-error 类型错误
            open.default(`http://127.0.0.1:${serverPort}/_docs/index.html`);
            // @ts-expect-error 类型错误
            open.default(`http://127.0.0.1:${serverPort}/editor.html`);

            return { success: true, vitePort, serverPort };
        }
    );

    ipcMain.handle('stop-server', async (_, projectPath: string) => {
        const child = serverStatus.get(projectPath);
        if (!child) return;
        if (child.process.pid) {
            treeKill(child.process.pid);
        }
        await killPort(child.serverPort);
        await killPort(child.vitePort);
        serverStatus.delete(projectPath);
    });
}

export async function killServer(): Promise<void> {
    await Promise.all(
        serverStatus.values().map(async v => {
            await killPort(v.serverPort);
            await killPort(v.vitePort);
        })
    );
}

export function killPort(port: number): Promise<void> {
    return new Promise<void>(resolve => {
        const platform = process.platform;

        const cmd =
            platform === 'win32'
                ? `netstat -ano | findstr :${port}`
                : `lsof -ti :${port}`;

        exec(cmd, (err, stdout) => {
            if (err || !stdout) return resolve();

            const pids = stdout
                .toString()
                .split(/\r?\n/)
                .map(line => {
                    if (platform === 'win32') {
                        const parts = line.trim().split(/\s+/);
                        return parts[parts.length - 1]; // 最后一列 PID
                    }
                    return line.trim(); // lsof 直接输出 PID
                })
                .filter(v => !!parseInt(v));

            for (const pid of pids) {
                const num = parseInt(pid);
                if (!num) continue;
                treeKill(num);
            }
            resolve();
        });
    });
}
