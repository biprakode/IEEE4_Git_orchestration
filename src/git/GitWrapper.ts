import simpleGit , {SimpleGit , StatusResult , DiffResult} from "simple-git";
import * as path from "path";

export class GitWrapper {
    private git: SimpleGit;
    private repoPath: string;

    constructor(repoPath: string) {
        this.repoPath = repoPath;
        this.git = simpleGit(repoPath);
    }

    async init(): Promise<void> {
        const isRepo = await this.git.checkIsRepo();
        if (!isRepo) {
            await this.git.init();
            console.log('Initialized git repository');
        }
    }

    async getStatus(): Promise<StatusResult> {
        return await this.git.status();
    }

    async getDiff() : Promise<string> {
        return await this.git.diff();
    }

    async getStagedDiff(): Promise<string> {
        return await this.git.diff(['--cached']);
    }

    async stageFiles(files:string[]) : Promise<void> {
        await this.git.add(files);
    }

    async commit(message : string) : Promise<void> {
        await this.git.commit(message);
    }

    async getLastCommitHash() : Promise<string> {
        const log = await this.git.log({maxCount : 1})
        return log.latest?.hash || '';
    }

    async rollbackLastCommit(): Promise<void> {
        await this.git.reset(['--soft' , 'HEAD~1']);
    }
}