// @ts-ignore
import chokidar from 'chokidar';
import {EventEmitter} from 'events';
import * as path from 'path';

export interface  WatcherConfig {
    repoPath: string;
    ignorePatterns: string[];
    debounceMS : number;
}

export class FileWatcher extends EventEmitter {
    private watcher : chokidar.FSWatcher | null = null;
    private config : WatcherConfig;
    private debounceTimer : NodeJS.Timeout | null = null;

    constructor(config : WatcherConfig) {
        super();
        this.config = config;
    }

    start() : void {
        this.watcher = chokidar.watch(this.config.repoPath , {
            ignored : [
                ...this.config.ignorePatterns,
                '**/node_modules/**',
                '**/.git/**',
                '**/.gitdocs/**'
            ],
            persistent: true,
            ignoreInitial: true
        });
        this.watcher
            .on('change' , (filepath: string) => this.onFileChange(filepath))
            .on('add' , (filepath: string) => this.onFileAdd(filepath))
            .on('unlink' , (filepath: string) => this.onFileDelete(filepath));

        console.log(`Watching ${this.config.repoPath} for changes`);
    }

    async stop() : Promise<void> {
        if (this.watcher) {
            await this.watcher.close();
            this.watcher = null;
            console.log(`Chokidar is dead on ${this.config.repoPath}`);
        }
    }

    private onFileChange(filepath: string) {
        this.debounceEmit('file:changed', filepath);
    }

    private onFileAdd(filepath: string) {
        this.debounceEmit('file:added', filepath);

    }

    private onFileDelete(filepath: string) {
        this.debounceEmit('file:deleted', filepath);
    }

    private debounceEmit(event : string , filepath : string) {
        if(this.debounceTimer) {
            clearTimeout(this.debounceTimer);
        }
        this.debounceTimer = setTimeout(() => {
            this.emit(event , filepath);
            this.emit('change' , filepath);
        } , this.config.debounceMS);
    }
}