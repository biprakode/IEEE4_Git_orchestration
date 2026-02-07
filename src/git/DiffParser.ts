import * as Diff from 'diff'

export interface FileDiff {
    filename : string;
    linesAdded : number;
    linesRemoved : number;
    chunks : DiffChunk[];
}

export interface DiffChunk {
    oldStart : number;
    oldLines : number;
    newStart : number;
    newLines : number;
    content : string;
}

export class DiffParser {
    static parse(diffOutput : string) : FileDiff[] {
        const fileDiffs: FileDiff[] = [];

        const fileRegex = /diff --git a\/(.*?) b\/(.*?)\n/g;
        const matches = diffOutput.split(fileRegex);

        for(let i = 1; i < matches.length; i+=3) {
            const filename = matches[i+1];
            const content = matches[i+2];
            const diff = this.parseFileDiff(filename , content);
            fileDiffs.push(diff);
        }
        return fileDiffs;
    }

    private static parseFileDiff(filename : string , content : string): FileDiff {
        const chunks: DiffChunk[] = [];
        let linesAdded = 0;
        let linesRemoved = 0;

        const lines = content.split("\n");
        let currentChunk: DiffChunk | null = null;

        const hunkHeaderRegex = /^@@ -(\d+),?(\d+)? \+(\d+),?(\d+)? @@/;
        for (const line of lines) {
            const hunkMatch = line.match(hunkHeaderRegex);
            if(hunkMatch){
                if (currentChunk) chunks.push(currentChunk); // if current chuck exists push to chunks
                currentChunk = {
                    oldStart: parseInt(hunkMatch[1], 10),
                    oldLines: parseInt(hunkMatch[2] || '1', 10),
                    newStart: parseInt(hunkMatch[3], 10),
                    newLines: parseInt(hunkMatch[4] || '1', 10),
                    content: line + '\n' // including header
                };
            } else if(currentChunk) {
                currentChunk.content += line + '\n';
                if (line.startsWith('+') && !line.startsWith('+++')) {
                    linesAdded++;
                } else if (line.startsWith('-') && !line.startsWith('---')) {
                    linesRemoved++;
                }
            }
        }
        if (currentChunk) chunks.push(currentChunk);
        return {filename , linesAdded , linesRemoved , chunks};
    }

    static getTotalLinesChanged(diffs : FileDiff[]) : number {
        return diffs.reduce((total , diff) =>
        total + diff.linesAdded + diff.linesRemoved , 0);
    };
}