import {StatusResult} from "simple-git";
import {stat} from "node:fs";

export interface ParsedStatus {
    modified : string[];
    created : string[];
    deleted : string[];
    renamed : Array<{from : string ; to: string}>;
    totalChangedFiles : number;
}

export class StatusParser {
    static parse(status : StatusResult) : ParsedStatus {
        return {
            modified : status.modified,
            created : status.created,
            deleted : status.deleted,
            renamed : status.renamed.map(
                r => ({
                    from : r.from,
                    to:r.to
                })
            ),
            totalChangedFiles : status.modified.length + status.created.length + status.deleted.length,
        };
    }

    static filterByPattern(status: ParsedStatus, pattern: string) {
        const minimatch = require("minimatch");

        const modified = status.modified.filter(r => minimatch(r, pattern));
        const created = status.created.filter(r => minimatch(r, pattern));
        const deleted = status.deleted.filter(r => minimatch(r, pattern));
        const renamed = status.renamed.filter(r => minimatch(r.to, pattern));
        const totalChangedFiles = modified.length + created.length + deleted.length + renamed.length;

        return {
            modified,
            created,
            deleted,
            renamed,
            totalChangedFiles
        };
    }
}