# Person A: Git Wrapper & File Monitoring System

## Role: Git Operations & Change Detection Specialist

Your responsibility is to create the foundation layer that monitors code changes, manages git operations, and triggers the documentation pipeline at the right moments.

---

## Core Responsibilities

1. **File Change Detection**: Monitor when developers write code
2. **Git Status Parsing**: Understand what changed and how
3. **Line Counting**: Track when X lines threshold is reached
4. **Safe Git Operations**: Execute commits without losing work
5. **Lock Mechanism**: Prevent conflicts during auto-commit

---

## Tech Stack for Your Module

```json
{
  "dependencies": {
    "simple-git": "^3.20.0",      // Git operations
    "chokidar": "^3.5.3",          // File watching
    "diff": "^5.1.0",              // Diff parsing
    "lockfile": "^1.0.4",          // Prevent concurrent commits
    "minimatch": "^9.0.3"          // File pattern matching
  },
  "devDependencies": {
    "typescript": "^5.0.0",
    "@types/node": "^20.0.0",
    "jest": "^29.0.0"
  }
}
```

---

## 10-Day Roadmap

### **Day 1-2: Git Wrapper Foundation**

#### Learning Phase (Day 1 Morning)
**Resources:**
1. **simple-git documentation**
   - https://github.com/steveukx/git-js
   - Focus on: status, diff, add, commit
   - Time: 2 hours

2. **Git Internals**
   - https://git-scm.com/book/en/v2/Git-Internals-Plumbing-and-Porcelain
   - Understand: staging area, HEAD, working directory
   - Time: 1 hour

**Practice:**
```bash
# Clone example repo
git clone https://github.com/simple-git/simple-git
cd simple-git

# Play with simple-git in Node REPL
node
> const git = require('simple-git')();
> await git.status();
> await git.diff(['HEAD']);
```

#### Implementation (Day 1 Afternoon - Day 2)

**File Structure:**
```
src/
├── git/
│   ├── GitWrapper.ts           # Main git operations class
│   ├── StatusParser.ts         # Parse git status output
│   ├── DiffParser.ts           # Parse git diff output
│   ├── CommitBuilder.ts        # Build commit messages
│   └── types.ts                # TypeScript interfaces
└── __tests__/
    └── git/
        ├── GitWrapper.test.ts
        └── StatusParser.test.ts
```

**Task 1.1: Create GitWrapper Class**

```typescript
// src/git/GitWrapper.ts
import simpleGit, { SimpleGit, StatusResult, DiffResult } from 'simple-git';
import * as path from 'path';

export class GitWrapper {
  private git: SimpleGit;
  private repoPath: string;

  constructor(repoPath: string) {
    this.repoPath = repoPath;
    this.git = simpleGit(repoPath);
  }

  /**
   * Initialize git repository if not already initialized
   */
  async init(): Promise<void> {
    const isRepo = await this.git.checkIsRepo();
    if (!isRepo) {
      await this.git.init();
      console.log('Initialized git repository');
    }
  }

  /**
   * Get current git status
   */
  async getStatus(): Promise<StatusResult> {
    return await this.git.status();
  }

  /**
   * Get diff of unstaged changes
   */
  async getDiff(): Promise<string> {
    return await this.git.diff();
  }

  /**
   * Get diff of staged changes
   */
  async getStagedDiff(): Promise<string> {
    return await this.git.diff(['--cached']);
  }

  /**
   * Stage specific files
   */
  async stageFiles(files: string[]): Promise<void> {
    await this.git.add(files);
  }

  /**
   * Create a commit
   */
  async commit(message: string): Promise<void> {
    await this.git.commit(message);
  }

  /**
   * Get last commit hash
   */
  async getLastCommitHash(): Promise<string> {
    const log = await this.git.log({ maxCount: 1 });
    return log.latest?.hash || '';
  }

  /**
   * Rollback last commit (keep changes)
   */
  async rollbackLastCommit(): Promise<void> {
    await this.git.reset(['--soft', 'HEAD~1']);
  }
}
```

**Task 1.2: Create StatusParser**

```typescript
// src/git/StatusParser.ts
import { StatusResult } from 'simple-git';

export interface ParsedStatus {
  modified: string[];
  created: string[];
  deleted: string[];
  renamed: Array<{ from: string; to: string }>;
  totalChangedFiles: number;
}

export class StatusParser {
  /**
   * Parse git status into structured format
   */
  static parse(status: StatusResult): ParsedStatus {
    return {
      modified: status.modified,
      created: status.created,
      deleted: status.deleted,
      renamed: status.renamed.map(r => ({
        from: r.from,
        to: r.to
      })),
      totalChangedFiles: status.modified.length + 
                        status.created.length + 
                        status.deleted.length
    };
  }

  /**
   * Filter status by file patterns (e.g., only .ts files)
   */
  static filterByPattern(status: ParsedStatus, pattern: string): ParsedStatus {
    // Implementation: use minimatch to filter files
    const minimatch = require('minimatch');
    
    return {
      modified: status.modified.filter(f => minimatch(f, pattern)),
      created: status.created.filter(f => minimatch(f, pattern)),
      deleted: status.deleted.filter(f => minimatch(f, pattern)),
      renamed: status.renamed.filter(r => minimatch(r.to, pattern)),
      totalChangedFiles: 0 // recalculate
    };
  }
}
```

**Task 1.3: Create DiffParser**

```typescript
// src/git/DiffParser.ts
import * as Diff from 'diff';

export interface FileDiff {
  filename: string;
  linesAdded: number;
  linesRemoved: number;
  chunks: DiffChunk[];
}

export interface DiffChunk {
  oldStart: number;
  oldLines: number;
  newStart: number;
  newLines: number;
  content: string;
}

export class DiffParser {
  /**
   * Parse git diff output into structured format
   */
  static parse(diffOutput: string): FileDiff[] {
    const fileDiffs: FileDiff[] = [];
    
    // Split by file
    const fileRegex = /diff --git a\/(.*?) b\/(.*?)\n/g;
    const matches = diffOutput.split(fileRegex);
    
    for (let i = 1; i < matches.length; i += 3) {
      const filename = matches[i + 1];
      const content = matches[i + 2];
      
      const diff = this.parseFileDiff(filename, content);
      fileDiffs.push(diff);
    }
    
    return fileDiffs;
  }

  private static parseFileDiff(filename: string, content: string): FileDiff {
    const chunks: DiffChunk[] = [];
    let linesAdded = 0;
    let linesRemoved = 0;
    
    const lines = content.split('\n');
    
    for (const line of lines) {
      if (line.startsWith('+') && !line.startsWith('+++')) {
        linesAdded++;
      } else if (line.startsWith('-') && !line.startsWith('---')) {
        linesRemoved++;
      }
    }
    
    return {
      filename,
      linesAdded,
      linesRemoved,
      chunks
    };
  }

  /**
   * Calculate total lines changed across all files
   */
  static getTotalLinesChanged(diffs: FileDiff[]): number {
    return diffs.reduce((total, diff) => 
      total + diff.linesAdded + diff.linesRemoved, 0
    );
  }
}
```

**Deliverable Day 2:**
- ✅ GitWrapper class with basic operations
- ✅ StatusParser that structures git status
- ✅ DiffParser that counts lines changed
- ✅ Unit tests for each class

---

### **Day 3-4: File Watching & Threshold Detection**

#### Learning Phase
**Resources:**
1. **Chokidar documentation**
   - https://github.com/paulmillr/chokidar
   - Focus on: watching patterns, ignoring files
   - Time: 1 hour

2. **Debouncing file changes**
   - https://lodash.com/docs/4.17.15#debounce
   - Prevent triggering on every keystroke

#### Implementation

**Task 3.1: Create FileWatcher**

```typescript
// src/watcher/FileWatcher.ts
import chokidar from 'chokidar';
import { EventEmitter } from 'events';
import * as path from 'path';

export interface WatcherConfig {
  repoPath: string;
  ignorePatterns: string[];
  debounceMs: number;
}

export class FileWatcher extends EventEmitter {
  private watcher: chokidar.FSWatcher | null = null;
  private config: WatcherConfig;
  private debounceTimer: NodeJS.Timeout | null = null;

  constructor(config: WatcherConfig) {
    super();
    this.config = config;
  }

  /**
   * Start watching for file changes
   */
  start(): void {
    this.watcher = chokidar.watch(this.config.repoPath, {
      ignored: [
        ...this.config.ignorePatterns,
        '**/node_modules/**',
        '**/.git/**',
        '**/.gitdocs/**'
      ],
      persistent: true,
      ignoreInitial: true
    });

    this.watcher
      .on('change', (filepath) => this.onFileChange(filepath))
      .on('add', (filepath) => this.onFileAdd(filepath))
      .on('unlink', (filepath) => this.onFileDelete(filepath));

    console.log(`Watching ${this.config.repoPath} for changes...`);
  }

  /**
   * Stop watching
   */
  async stop(): Promise<void> {
    if (this.watcher) {
      await this.watcher.close();
      this.watcher = null;
    }
  }

  private onFileChange(filepath: string): void {
    this.debounceEmit('file:changed', filepath);
  }

  private onFileAdd(filepath: string): void {
    this.debounceEmit('file:added', filepath);
  }

  private onFileDelete(filepath: string): void {
    this.debounceEmit('file:deleted', filepath);
  }

  /**
   * Debounce events to avoid triggering on every keystroke
   */
  private debounceEmit(event: string, filepath: string): void {
    if (this.debounceTimer) {
      clearTimeout(this.debounceTimer);
    }

    this.debounceTimer = setTimeout(() => {
      this.emit(event, filepath);
      this.emit('change', filepath); // Generic change event
    }, this.config.debounceMs);
  }
}
```

**Task 3.2: Create ThresholdDetector**

```typescript
// src/watcher/ThresholdDetector.ts
import { GitWrapper } from '../git/GitWrapper';
import { DiffParser } from '../git/DiffParser';
import { EventEmitter } from 'events';

export interface ThresholdConfig {
  triggerLines: number;
  checkIntervalMs: number;
}

export class ThresholdDetector extends EventEmitter {
  private gitWrapper: GitWrapper;
  private config: ThresholdConfig;
  private currentLineCount: number = 0;
  private checkInterval: NodeJS.Timeout | null = null;

  constructor(gitWrapper: GitWrapper, config: ThresholdConfig) {
    super();
    this.gitWrapper = gitWrapper;
    this.config = config;
  }

  /**
   * Start monitoring line count
   */
  start(): void {
    this.checkInterval = setInterval(
      () => this.checkThreshold(),
      this.config.checkIntervalMs
    );
  }

  /**
   * Stop monitoring
   */
  stop(): void {
    if (this.checkInterval) {
      clearInterval(this.checkInterval);
      this.checkInterval = null;
    }
  }

  /**
   * Check if threshold has been reached
   */
  private async checkThreshold(): Promise<void> {
    try {
      const diff = await this.gitWrapper.getDiff();
      const parsedDiffs = DiffParser.parse(diff);
      const totalLines = DiffParser.getTotalLinesChanged(parsedDiffs);

      this.currentLineCount = totalLines;

      if (totalLines >= this.config.triggerLines) {
        this.emit('threshold:reached', {
          linesChanged: totalLines,
          threshold: this.config.triggerLines,
          diffs: parsedDiffs
        });
        
        // Reset counter after triggering
        this.currentLineCount = 0;
      }

      // Emit current status for UI
      this.emit('status:update', {
        currentLines: totalLines,
        threshold: this.config.triggerLines,
        percentage: (totalLines / this.config.triggerLines) * 100
      });
    } catch (error) {
      this.emit('error', error);
    }
  }

  /**
   * Get current line count
   */
  getCurrentLineCount(): number {
    return this.currentLineCount;
  }

  /**
   * Manually trigger threshold check
   */
  async triggerCheck(): Promise<void> {
    await this.checkThreshold();
  }
}
```

**Task 3.3: Integration Test**

```typescript
// src/__tests__/integration/watcher-threshold.test.ts
import { GitWrapper } from '../../git/GitWrapper';
import { FileWatcher } from '../../watcher/FileWatcher';
import { ThresholdDetector } from '../../watcher/ThresholdDetector';
import * as fs from 'fs/promises';
import * as path from 'path';

describe('File Watching and Threshold Detection', () => {
  let testRepoPath: string;
  let gitWrapper: GitWrapper;
  let fileWatcher: FileWatcher;
  let thresholdDetector: ThresholdDetector;

  beforeEach(async () => {
    // Create test repo
    testRepoPath = path.join(__dirname, 'test-repo');
    await fs.mkdir(testRepoPath, { recursive: true });
    
    gitWrapper = new GitWrapper(testRepoPath);
    await gitWrapper.init();
    
    fileWatcher = new FileWatcher({
      repoPath: testRepoPath,
      ignorePatterns: [],
      debounceMs: 100
    });
    
    thresholdDetector = new ThresholdDetector(gitWrapper, {
      triggerLines: 50,
      checkIntervalMs: 1000
    });
  });

  it('should detect when 50 lines are changed', async () => {
    const thresholdReached = new Promise((resolve) => {
      thresholdDetector.on('threshold:reached', resolve);
    });

    thresholdDetector.start();

    // Write 50 lines of code
    const testFile = path.join(testRepoPath, 'test.js');
    const content = Array(50).fill('console.log("test");').join('\n');
    await fs.writeFile(testFile, content);

    const result = await thresholdReached;
    expect(result).toBeDefined();
    
    thresholdDetector.stop();
  });
});
```

**Deliverable Day 4:**
- ✅ FileWatcher monitoring code changes
- ✅ ThresholdDetector triggering at X lines
- ✅ Integration tests proving it works
- ✅ Events emitted for other modules to consume

---

### **Day 5-6: Safe Commit Operations & Locking**

#### Task 5.1: Create LockManager (`src/git/LockManager.ts`)

Uses the `lockfile` npm package. Manages a file-based lock at `.gitdocs/commit.lock` to prevent concurrent auto-commits.

**Constructor:** `constructor(repoPath: string)`
- Computes lock path as `<repoPath>/.gitdocs/commit.lock`
- Creates the `.gitdocs/` directory if it doesn't exist (sync `fs.mkdirSync` with `recursive: true`)
- Tracks internal `isLocked` boolean state

**Methods:**

`async acquire(timeoutMs: number = 5000): Promise<boolean>`
- Wraps `Lockfile.lock()` in a Promise. Passes `{ wait: timeoutMs }` so it retries until timeout.
- On success: sets `isLocked = true`, resolves `true`
- On failure: rejects with descriptive error

`async release(): Promise<void>`
- No-ops if `isLocked` is false
- Wraps `Lockfile.unlock()` in a Promise, sets `isLocked = false` on success

`async isLockHeld(): Promise<boolean>`
- Wraps `Lockfile.check()` in a Promise, returns the boolean result (defaults to `false` on error)

---

#### Task 5.2: Create SafeCommitter (`src/git/SafeCommitter.ts`)

Wraps GitWrapper with lock-acquire/release, backup, and rollback around every commit.

**Interface `CommitResult`:**
```typescript
{ success: boolean; commitHash?: string; filesCommitted: string[]; error?: string }
```

**Constructor:** `constructor(gitWrapper: GitWrapper, repoPath: string)`
- Stores references to GitWrapper, creates LockManager, sets backup path to `.gitdocs/backups/`

**Methods:**

`async commit(message: string, files?: string[]): Promise<CommitResult>`
- Workflow: acquire lock -> createBackup -> getStatus -> determine files (use `files` param or all changed) -> stageFiles -> commit -> getLastCommit hash -> return success result
- On error: calls `rollback()`, returns failure result
- Finally: always releases lock
- Returns early with error if no files to commit

`private async createBackup(): Promise<void>`
- Creates timestamped directory under `.gitdocs/backups/backup-<Date.now()>/`
- Writes a `metadata.json` with timestamp and ISO date string

`private async rollback(): Promise<void>`
- Calls `gitWrapper.rollbackLastCommit()` (soft reset HEAD~1)

`private getAllChangedFiles(status: ParsedStatus): string[]`
- Concatenates modified, created, deleted, and renamed.to arrays from ParsedStatus

**Deliverable Day 6:**
- Lock mechanism preventing concurrent commits
- Backup metadata before each commit
- Rollback capability on errors
- Safe commit wrapper that handles failures gracefully

---

### **Day 7-8: Integration with Other Modules**

#### Task 7.1: Create GitService (`src/git/GitService.ts`)

Main orchestrator. Extends EventEmitter. Wires together FileWatcher, ThresholdDetector, and SafeCommitter.

**Interface `GitServiceConfig`:**
```typescript
{ repoPath: string; thresholdLines: number; watchDebounceMs: number; ignorePatterns: string[] }
```

**Constructor:** `constructor(config: GitServiceConfig)`
- Instantiates GitWrapper, FileWatcher (with config's ignorePatterns and debounceMs), ThresholdDetector (with config's thresholdLines, hardcoded 2000ms check interval), SafeCommitter
- Calls `setupEventHandlers()`

**Methods:**

`async start(): Promise<void>`
- Calls `gitWrapper.init()`, then `fileWatcher.start()`, then `thresholdDetector.start()`

`async stop(): Promise<void>`
- Calls `fileWatcher.stop()` and `thresholdDetector.stop()`

`private setupEventHandlers(): void`
- `fileWatcher 'change'` -> triggers `thresholdDetector.triggerCheck()`
- `thresholdDetector 'thresholdReached'` -> gets fresh diff, parses it, emits `'documentation:needed'` with `{ diffs: FileDiff[], totalLines: number }`
- `thresholdDetector 'status-update'` -> re-emits as `'progress:update'`
- `thresholdDetector 'error'` -> re-emits as `'error'`

`async executeCommit(message: string, files?: string[]): Promise<void>`
- Called by Person D's orchestrator after docs are generated
- Delegates to `safeCommitter.commit()`, emits `'commit:success'` or `'commit:error'`

`async getStatus(): Promise<{ status, totalLinesChanged, currentThreshold, files }>`
- Returns git status, parsed diffs, total lines changed, and current threshold config

---

#### Task 7.2: Create EventBridge (`src/integration/EventBridge.ts`)

Singleton EventEmitter for cross-module communication between Persons A/B/C/D.

`static getInstance(): EventBridge`
- Standard singleton pattern with private constructor

**Typed emit/on helpers:**

`emitDocumentationNeeded(data) / onDocumentationNeeded(handler)` -> event `'git:documentation-needed'`
- Person A emits when threshold triggers, Person B listens

`emitDocumentationReady(data) / onDocumentationReady(handler)` -> event `'docs:ready'`
- Person C emits when docs are generated, Person A listens to trigger commit

**Deliverable Day 8:**
- GitService orchestrating all git operations
- Event-driven architecture for module communication
- Integration points clearly defined
- Ready to connect with Person B, C, D modules

---

### **Day 9: Testing & Documentation**

#### Task 9.1: Write Comprehensive Tests

File: `src/__tests__/git/GitService.integration.test.ts`

Tests to write:
- **Full workflow**: create temp repo, write N lines to a file, verify `thresholdReached` event fires
- **Concurrent commit safety**: attempt two simultaneous `safeCommitter.commit()` calls, verify only one succeeds and the other waits/fails gracefully
- **Rollback on failure**: mock `gitWrapper.commit()` to throw, verify `rollbackLastCommit()` is called and CommitResult has `success: false`

#### Task 9.2: Write Module Documentation

Create `docs/GIT_MODULE.md` covering:
- GitService event flow diagram (fileChange -> threshold -> documentation:needed -> commit)
- Configuration options reference (thresholdLines, watchDebounceMs, ignorePatterns)
- API reference for other modules (which events to listen to, which methods to call)

**Deliverable Day 9:**
- Test coverage > 80%
- Integration tests passing
- Documentation complete

---

### **Day 10: Demo Preparation & Buffer**

- Create demo repository with sample code
- Test with real-world scenarios (write 50+ lines, verify auto-trigger)
- Fix any bugs found during integration
- Help other team members with git-related issues

---

## Integration Points with Other Developers

### With Person B (LLM Integration)
**You emit:** `'documentation:needed'` event with `{ diffs: FileDiff[], totalLines: number }`
**You receive:** Nothing directly (Person B works independently)

### With Person C (Doc Generator)
**You emit:** Nothing directly
**You receive:** Nothing directly (Person C works independently)

### With Person D (API/Orchestrator)
**You emit:** All events to EventBridge
**You receive:** `'execute:commit'` command from Person D
**You provide:** GitService instance to Person D's orchestrator

---

## Key Files You're Responsible For

```
src/
├── git/
│   ├── GitWrapper.ts          - Git operations
│   ├── StatusParser.ts        - Parse status
│   ├── DiffParser.ts          - Parse diffs
│   ├── LockManager.ts         - Locking
│   ├── SafeCommitter.ts       - Safe commits
│   └── GitService.ts          - Main orchestrator
├── watcher/
│   ├── FileWatcher.ts         - File monitoring
│   └── ThresholdDetector.ts   - Line counting
└── integration/
    └── EventBridge.ts         - Cross-module events
```
