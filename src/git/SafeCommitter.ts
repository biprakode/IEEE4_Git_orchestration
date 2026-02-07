import {GitWrapper} from "./GitWrapper";
import {LockManager} from "./LockManager";
import {StatusParser} from "./StatusParser";
import * as path from "node:path";
import * as fs from "fs";

export interface CommitResult {
    success : boolean;
    commitHash? : string;
    filesCommitted : string[];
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
        try {
            await this.lockManager.acquire();
            await this.createBackup();

            const status = await this.gitWrapper.getStatus();
            const parsed = StatusParser.parse(status);
            const filesToCommit = files || this.getAllStagedFiles(parsed);

            if(filesToCommit.length == 0) {
                return {
                    success:false,
                    filesCommitted : [],
                    error : "No files to commit";
                }
            }

            await this.gitWrapper.stageFiles(filesToCommit);
            await this.gitWrapper.commit(message);

            const commitHash = await this.gitWrapper.getLastCommitHash();

            return {
                success : true,
                commitHash : commitHash,
                filesCommitted : files,
            }
        }catch (error) {
            await this.rollback();
            return {
                success: false,
                filesCommitted: [],
                error: (error as Error).message
            };
        } finally {
            await this.lockManager.release();
        }
    }

    private async createBackup() : Promise<void>  {
        const timestamp = Date.now();
        const backupDir = path.join(this.backupPath, `backup-${timestamp}`);

        fs.mkdir(this.backupPath, {recursive: true});
        const metadata = {
            timestamp,
            createdAt: new Date().toISOString()
        };

        fs.writeFile(
            path.join(backupDir, 'metadata.json'),
            JSON.stringify(metadata, null, 2)
        );
    }

}