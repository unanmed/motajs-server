export interface DepsStatus {
    success: boolean;
    code: number;
}

export interface ServerStatus {
    success: boolean;
    vitePort: number;
    serverPort: number;
}

export interface BuildStatus {
    success: boolean;
}
