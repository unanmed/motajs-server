import { IProjectInfo } from './types';

export class Project implements IProjectInfo {
    depsInstalled: boolean = false;
    serving: boolean = false;
    serverStatus?: ServerStatus;

    constructor(
        public readonly path: string,
        public readonly name: string
    ) {}

    async install(): Promise<DepsStatus> {
        const status = await window.api.installDeps(this.path);
        if (status.success) this.depsInstalled = true;
        return status;
    }

    async serve(): Promise<ServerStatus> {
        const status = await window.api.serve(this.path);
        if (status.success) {
            this.serverStatus = status;
            this.serving = true;
        }
        return status;
    }

    async stopServer(): Promise<void> {
        window.api.stopServer(this.path);
    }

    async close(): Promise<void> {
        this.stopServer();
    }

    async build(): Promise<BuildStatus> {
        const status = await window.api.build(this.path);
        return status;
    }
}
