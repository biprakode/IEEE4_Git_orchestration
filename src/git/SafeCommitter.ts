import {GitWrapper} from "./GitWrapper";
import {LockManager} from "./LockManager";
import {StatusParser} from "./StatusParser";
import * as path from "node:path";

export interface CommitResult {
    success : boolean;
    commitHash? : string;
    filesComitted : string[];
    error? : string;
}

export class SafeCommitterError {
    private gitWrapper : GitWrapper;
    private repoPath : string;
    private lockManager : LockManager;
    private backupPath: string;

    constructor(git : GitWrapper , repo : string) {
        this.gitWrapper = git;
        this.repoPath = repo;
        this.lockManager = new LockManager(repo);
        this.backupPath = path.join(repo , '.gitdocs' , 'backups');
    }

    async commit(message : string , files? : string[]) : Promise<CommitResult> {
        await this.lockManager.acquire();
        await this.createBackup();

        const status = await this.gitWrapper.getStatus();
        const parsed = StatusParser.parse(status);
        const filesToCommit = files || this.getAllStagedFiles(parsed);

        if(filesToCommit.length == 0) {
            return {
                success:false,
                filesComitted : [],
                error : "No files to commit";
            }
        }

        await this.gitWrapper.stageFiles(filesToCommit);


    }

}