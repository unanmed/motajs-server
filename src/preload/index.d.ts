import { ElectronAPI } from '@electron-toolkit/preload';

declare global {
    interface SelectedFolder {
        valid: boolean;
        path: string;
        name: string;
    }

    interface DepsStatus {
        success: boolean;
        code: number;
    }

    interface ServerStatus {
        success: boolean;
        vitePort: number;
        serverPort: number;
    }

    interface BuildStatus {
        success: boolean;
    }

    interface Window {
        electron: ElectronAPI;
        api: {
            selectFolder: () => Promise<SelectedFolder>;
            installDeps: (path: string) => Promise<DepsStatus>;
            onStdout: (callback: (msg: string) => void) => void;
            serve: (path: string) => Promise<ServerStatus>;
            stopServer: (path: string) => void;
            open: (url: string) => void;
            build: (path: string) => Promise<BuildStatus>;
            onceServeEnd: (cb: () => void) => void;
        };
    }
}
