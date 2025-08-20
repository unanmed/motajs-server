export interface IProjectInfo {
    readonly path: string;
    readonly name: string;
    readonly depsInstalled: boolean;
    readonly serving: boolean;
    readonly serverStatus?: ServerStatus;

    install(): Promise<DepsStatus>;

    serve(): Promise<ServerStatus>;

    stopServer(): Promise<void>;

    close(): Promise<void>;

    build(): Promise<BuildStatus>;
}
