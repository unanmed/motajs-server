import { message } from 'ant-design-vue';
import { shallowReactive } from 'vue';
import { IProjectInfo } from './types';
import { Project } from './project';

export class ProjectManager {
    readonly list: IProjectInfo[] = shallowReactive([]);

    async selectFolder(): Promise<void> {
        const folder = await window.api.selectFolder();
        if (!folder.valid) {
            message.error('请选择正确的项目文件夹！');
            return;
        }
        this.addProject(folder);
    }

    addProject(info: SelectedFolder): void {
        this.list.push(new Project(info.path, info.name));
    }

    removeProject(path: string): void {
        const index = this.list.findIndex(v => v.path === path);
        if (index !== -1) {
            this.list[index].close();
            this.list.splice(index);
        }
    }
}
