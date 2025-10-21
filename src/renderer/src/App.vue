<template>
    <ConfigProvider
        :theme="{
            algorithm: theme.darkAlgorithm
        }"
    >
        <div class="main">
            <div class="main-left">
                <div class="left-select">
                    <Button
                        class="select"
                        type="primary"
                        size="large"
                        @click="selectFolder"
                        >选择文件夹</Button
                    >
                    <Divider dashed />
                </div>
                <div v-if="empty" class="left-project">
                    暂无打开的项目，点击选择文件夹打开项目吧！
                </div>
                <div v-else class="left-project">
                    <div
                        v-for="(proj, i) of manager.list"
                        :key="proj.path"
                        :selected="selected === i"
                        class="project-item"
                    >
                        <span class="item-name">{{ proj.name }}</span>
                        <span class="item-path">{{ proj.path }}</span>
                    </div>
                </div>
            </div>
            <Divider class="main-divider" dashed type="vertical" />
            <div class="main-right">
                <div v-if="empty" class="unselected">请先选择项目</div>
                <div v-else class="right-info">
                    <div class="info-container">
                        <div class="right-line">
                            <div class="right-item right-col">
                                项目名称：{{ project.name }}
                            </div>
                            <div class="right-item right-col">
                                项目路径：{{ project.path }}
                            </div>
                        </div>
                        <div class="right-line">
                            <div class="right-item right-col">
                                游戏地址：
                                <span class="url" @click="openVite">{{
                                    viteURL
                                }}</span>
                            </div>
                            <div class="right-item right-col">
                                编辑器地址：
                                <span class="url" @click="openServer">{{
                                    serverURL
                                }}</span>
                            </div>
                        </div>
                        <div class="right-line">
                            <div class="right-item right-col">
                                {{ depsHint }}
                            </div>
                            <div class="right-item right-col">
                                {{ serverHint }}
                            </div>
                        </div>
                        <div class="right-item hint">
                            ❗
                            先安装依赖，再启动服务。依赖安装会耗费一定的时间，
                            不过安装一次之后就不需要再次耗费长时间安装了。
                        </div>
                        <div class="right-item hint">
                            ❗ 魔塔造完之后再构建，构建完成的 dist
                            即为打包结果，届时可以使用 2.x
                            的启动服务启动。构建会耗费大量时间。
                            更新或发塔时直接上传 dist.zip 即可。
                        </div>
                    </div>
                    <div class="buttons right-item">
                        <Button class="util-button" @click="installDeps"
                            >检查/安装依赖</Button
                        >
                        <Button class="util-button" @click="serve"
                            >启动服务器</Button
                        >
                        <Button
                            class="util-button"
                            type="primary"
                            @click="build"
                            >构建魔塔</Button
                        >
                        <Button class="util-button" danger @click="stopServer"
                            >关闭服务器</Button
                        >
                        <Button class="util-button" danger @click="closeProject"
                            >关闭项目</Button
                        >
                    </div>
                </div>
                <div ref="terminalContainer" class="terminal"></div>
            </div>
        </div>
    </ConfigProvider>
</template>

<script lang="ts" setup>
import { Button, ConfigProvider, Divider, message } from 'ant-design-vue';
import { theme } from 'ant-design-vue';
import { ProjectManager } from './project/manager';
import { computed, onMounted, onUnmounted, ref, watch } from 'vue';
import { Terminal } from '@xterm/xterm';

const manager = new ProjectManager();
let terminal = new Terminal({ fontFamily: 'Consolas' });

const terminalContainer = ref<HTMLDivElement>();
const selected = ref(0);
const viteURL = ref('未启动服务');
const serverURL = ref('未启动服务');
const depsHint = ref('⚠️ 未检查依赖');
const serverHint = ref('⚠️ 未启动服务');

const empty = computed(() => manager.list.length === 0);
const project = computed(() => manager.list[selected.value]);

const selectFolder = (): void => {
    manager.selectFolder();
};

// eslint-disable-next-line no-undef
const installDeps = async (): Promise<DepsStatus> => {
    terminal.clear();
    depsHint.value = '❗ 依赖安装中';
    const status = await project.value.install();
    if (status.success) {
        depsHint.value = '✅ 依赖已安装';
    } else {
        depsHint.value = '❌ 依赖安装失败';
    }
    return status;
};

const serve = async (): Promise<void> => {
    serverHint.value = '❗ 服务启动中';
    if (!project.value.depsInstalled) {
        terminal.clear();
        const status = await installDeps();
        if (!status.success) return;
    }
    terminal.clear();
    const status = await project.value.serve();
    if (status.success) {
        serverHint.value = '✅ 服务已启动';
        viteURL.value = `http://localhost:${status.vitePort}/`;
        serverURL.value = `http://127.0.0.1:${status.serverPort}/editor.html`;
    } else {
        depsHint.value = '❌ 服务启动失败';
    }
    window.api.onceServeEnd(() => {
        terminal.clear();
        serverHint.value = '⚠️ 未启动服务';
        viteURL.value = '未启动服务';
        serverURL.value = '未启动服务';
        terminal.write(`服务已成功关闭！\r\n`);
    });
};

const stopServer = async (): Promise<void> => {
    serverHint.value = '⚠️ 服务关闭中';
    viteURL.value = '服务关闭中';
    serverURL.value = '服务关闭中';
    await project.value.stopServer();
    serverHint.value = '⚠️ 未启动服务';
    viteURL.value = '未启动服务';
    serverURL.value = '未启动服务';
    terminal.clear();
    terminal.write(`服务已成功关闭！\r\n`);
};

const closeProject = (): void => {
    manager.removeProject(project.value.path);
};

const openVite = (): void => {
    if (viteURL.value.startsWith('http') && project.value.serving) {
        window.api.open(viteURL.value);
    }
};

const openServer = (): void => {
    if (serverURL.value.startsWith('http') && project.value.serving) {
        window.api.open(serverURL.value);
    }
};

const build = async (): Promise<void> => {
    await stopServer();
    if (!project.value.depsInstalled) {
        terminal.clear();
        const status = await installDeps();
        if (!status.success) return;
    }
    terminal.clear();
    message.info('已启动构建，请耐心等待！');
    const status = await project.value.build();

    if (status.success) {
        message.success('构建成功！');
    } else {
        message.error('构建失败！');
    }
};

watch(project, project => {
    if (project.depsInstalled) {
        depsHint.value = '✅ 依赖已安装';
    } else {
        depsHint.value = '⚠️ 未检查依赖';
    }
    if (project.serving) {
        serverHint.value = '✅ 服务已启动';
    } else {
        serverHint.value = '⚠️ 服务未启动';
    }
    if (project.serverStatus) {
        serverURL.value = `http://127.0.0.1:${project.serverStatus.serverPort}/editor.html`;
        viteURL.value = `http://localhost:${project.serverStatus.vitePort}/`;
    }
});

onMounted(() => {
    if (!terminalContainer.value) return;
    terminal.open(terminalContainer.value);
    window.api.onStdout(msg => {
        const parsed = msg.replace(/([^\r])\n/g, '$1\r\n');
        terminal.write(parsed);
    });
});

onUnmounted(() => {
    abort.abort();
});

const abort = new AbortController();

window.addEventListener(
    'beforeunload',
    () => {
        Promise.all(manager.list.map(v => v.close()));
    },
    { signal: abort.signal }
);
</script>

<style scoped>
.main {
    display: flex;
    flex-direction: row;
    width: 100%;
    height: 100%;
    user-select: none;
    color: white;
}

.main-left {
    width: 20%;
    display: flex;
    flex-direction: column;
    justify-content: space-between;
    align-items: center;
    margin: 24px 0 24px 8px;
    /* height: 100%; */
}

.main-right {
    width: 80%;
    max-width: 80%;
    display: flex;
    margin: 12px;
    flex-direction: column;
    /* height: 100%; */
    justify-content: space-between;
}

.main-divider {
    height: 100%;
}

.left-select {
    width: 100%;
    display: flex;
    flex-direction: column;
    align-items: center;
}

.select {
    width: 120px;
    color: white;
}

.left-project {
    width: 100%;
    height: 100%;
    display: flex;
    color: white;
    font-size: 18px;
    flex-direction: column;
    align-items: center;
    overflow: auto;
}

.project-item {
    width: 80%;
    height: 48px;
    display: flex;
    flex-direction: row;
    align-items: center;
    border-radius: 12px;
    cursor: pointer;
    transition: all 0.2s linear;
}

.project-item:hover {
    background-color: #333;
}

.project-item[selected='true'] {
    background-color: #444;
}

.item-name {
    font-size: 18px;
    color: white;
    margin: 0 24px 0 16px;
}

.item-path {
    font-size: 14px;
    color: #aaa;
    text-overflow: ellipsis;
    text-wrap: nowrap;
    white-space: nowrap;
    width: 100%;
    overflow: hidden;
}

.unselected {
    font-size: 32px;
    color: white;
    justify-self: center;
    align-self: center;
}

.right-info {
    height: 100%;
    display: flex;
    flex-direction: column;
    justify-content: space-between;
    user-select: text;
}

.url {
    color: cyan;
    cursor: pointer;
}

.right-item {
    margin: 12px 0;
    font-size: 16px;
}

.info-container {
    width: 100%;
}

.right-line {
    display: flex;
    width: 100%;
    flex-direction: row;
    flex-wrap: wrap;
}

.right-col {
    width: 50%;
}

.buttons {
    display: flex;
    flex-direction: row;
    justify-content: space-around;
    align-items: center;
    flex-wrap: wrap;
}

.terminal {
    height: 416px;
    min-width: 720px;
    width: calc(100% - 24px);
    padding: 12px;
    background-color: black;
}

.hint {
    color: yellow;
}
</style>
