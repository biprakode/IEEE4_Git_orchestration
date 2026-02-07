import {GitWrapper} from "../git/GitWrapper";
import {EventEmitter} from "events";
import {DiffParser} from "../git/DiffParser";


export interface ThresholdConfig {
    triggerLines : number;
    checkIntervalMs : number;
}

export class ThresholdDetector extends EventEmitter {
    private gitWrapper: GitWrapper;
    private config: ThresholdConfig;
    private currentLineCount : number = 0;
    private checkInterval : NodeJS.Timeout | null = null;

    constructor(gitWrapper: GitWrapper, config: ThresholdConfig) {
        super();
        this.gitWrapper = gitWrapper;
        this.config = config;
    }

    start() {
        this.checkInterval = setInterval(() =>
            this.checkThreshold() , this.config.checkIntervalMs);
        console.log("Started ThresholdDetector");
    }

    stop() {
        if(this.checkInterval) {
            clearTimeout(this.checkInterval);
            this.checkInterval = null;
        }
        console.log("ThresholdDetector stopped");
    }

    private async checkThreshold (): Promise<void> {
        try {
            const diff = await this.gitWrapper.getDiff();
            const parsedDiff = DiffParser.parse(diff);
            const totalLines = DiffParser.getTotalLinesChanged(parsedDiff);

            this.currentLineCount = totalLines;

            if(totalLines >= this.config.triggerLines) {
                this.emit('thresholdReached', {
                    linesChanged: totalLines,
                    threshold: this.config.triggerLines,
                    diffs: parsedDiff
                });
                this.currentLineCount = 0;
            }
            //status update for UI
            this.emit('status-update' , {
                currentLines : this.currentLineCount,
                threshold : this.config.triggerLines,
                percentage : (totalLines*100/this.config.triggerLines),
            });
        } catch(err) {
            this.emit('error', err);
        }
    }

    getCurrentLineCount() {
        return this.currentLineCount;
    }

    async triggerCheck() : Promise<void> {
        await this.checkThreshold();
    }
}