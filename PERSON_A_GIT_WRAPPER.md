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

#### Task 5.1: Create LockManager

```typescript
// src/git/LockManager.ts
import Lockfile from 'lockfile';
import * as path from 'path';
import * as fs from 'fs';

export class LockManager {
  private lockPath: string;
  private isLocked: boolean = false;

  constructor(repoPath: string) {
    this.lockPath = path.join(repoPath, '.gitdocs', 'commit.lock');
    
    // Ensure .gitdocs directory exists
    const dir = path.dirname(this.lockPath);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
  }

  /**
   * Acquire lock before committing
   */
  async acquire(timeoutMs: number = 5000): Promise<boolean> {
    return new Promise((resolve, reject) => {
      Lockfile.lock(this.lockPath, { wait: timeoutMs }, (err) => {
        if (err) {
          reject(new Error('Failed to acquire lock: ' + err.message));
        } else {
          this.isLocked = true;
          resolve(true);
        }
      });
    });
  }

  /**
   * Release lock after committing
   */
  async release(): Promise<void> {
    return new Promise((resolve, reject) => {
      if (!this.isLocked) {
        resolve();
        return;
      }

      Lockfile.unlock(this.lockPath, (err) => {
        if (err) {
          reject(new Error('Failed to release lock: ' + err.message));
        } else {
          this.isLocked = false;
          resolve();
        }
      });
    });
  }

  /**
   * Check if lock is currently held
   */
  async isLockHeld(): Promise<boolean> {
    return new Promise((resolve) => {
      Lockfile.check(this.lockPath, (err, isLocked) => {
        resolve(isLocked || false);
      });
    });
  }
}
```

**Task 5.2: Create SafeCommitter**

```typescript
// src/git/SafeCommitter.ts
import { GitWrapper } from './GitWrapper';
import { LockManager } from './LockManager';
import { StatusParser, ParsedStatus } from './StatusParser';
import * as fs from 'fs/promises';
import * as path from 'path';

export interface CommitResult {
  success: boolean;
  commitHash?: string;
  filesCommitted: string[];
  error?: string;
}

export class SafeCommitter {
  private gitWrapper: GitWrapper;
  private lockManager: LockManager;
  private backupPath: string;

  constructor(gitWrapper: GitWrapper, repoPath: string) {
    this.gitWrapper = gitWrapper;
    this.lockManager = new LockManager(repoPath);
    this.backupPath = path.join(repoPath, '.gitdocs', 'backups');
  }

  /**
   * Safely commit changes with locking and backup
   */
  async commit(message: string, files?: string[]): Promise<CommitResult> {
    try {
      // Step 1: Acquire lock
      await this.lockManager.acquire();
      
      // Step 2: Backup current state
      await this.createBackup();
      
      // Step 3: Get files to commit
      const status = await this.gitWrapper.getStatus();
      const parsed = StatusParser.parse(status);
      const filesToCommit = files || this.getAllChangedFiles(parsed);
      
      if (filesToCommit.length === 0) {
        return {
          success: false,
          filesCommitted: [],
          error: 'No files to commit'
        };
      }
      
      // Step 4: Stage files
      await this.gitWrapper.stageFiles(filesToCommit);
      
      // Step 5: Create commit
      await this.gitWrapper.commit(message);
      
      // Step 6: Get commit hash
      const commitHash = await this.gitWrapper.getLastCommitHash();
      
      return {
        success: true,
        commitHash,
        filesCommitted: filesToCommit
      };
      
    } catch (error) {
      // Rollback on error
      await this.rollback();
      
      return {
        success: false,
        filesCommitted: [],
        error: (error as Error).message
      };
      
    } finally {
      // Always release lock
      await this.lockManager.release();
    }
  }

  /**
   * Create backup of current working directory
   */
  private async createBackup(): Promise<void> {
    const timestamp = Date.now();
    const backupDir = path.join(this.backupPath, `backup-${timestamp}`);
    
    // Implementation: Copy current working directory
    // This is a simplified version - in production, use proper backup strategy
    await fs.mkdir(backupDir, { recursive: true });
    
    // Store backup metadata
    const metadata = {
      timestamp,
      createdAt: new Date().toISOString()
    };
    
    await fs.writeFile(
      path.join(backupDir, 'metadata.json'),
      JSON.stringify(metadata, null, 2)
    );
  }

  /**
   * Rollback to previous state
   */
  private async rollback(): Promise<void> {
    await this.gitWrapper.rollbackLastCommit();
    console.log('Rolled back last commit due to error');
  }

  private getAllChangedFiles(status: ParsedStatus): string[] {
    return [
      ...status.modified,
      ...status.created,
      ...status.deleted,
      ...status.renamed.map(r => r.to)
    ];
  }
}
```

**Deliverable Day 6:**
- ✅ Lock mechanism preventing concurrent commits
- ✅ Backup system before each commit
- ✅ Rollback capability on errors
- ✅ Safe commit wrapper that handles failures gracefully

---

### **Day 7-8: Integration with Other Modules**

#### Task 7.1: Create GitService (Main orchestrator)

```typescript
// src/git/GitService.ts
import { EventEmitter } from 'events';
import { GitWrapper } from './GitWrapper';
import { FileWatcher } from '../watcher/FileWatcher';
import { ThresholdDetector } from '../watcher/ThresholdDetector';
import { SafeCommitter } from './SafeCommitter';
import { DiffParser, FileDiff } from './DiffParser';

export interface GitServiceConfig {
  repoPath: string;
  thresholdLines: number;
  watchDebounceMs: number;
  ignorePatterns: string[];
}

export class GitService extends EventEmitter {
  private gitWrapper: GitWrapper;
  private fileWatcher: FileWatcher;
  private thresholdDetector: ThresholdDetector;
  private safeCommitter: SafeCommitter;
  private config: GitServiceConfig;

  constructor(config: GitServiceConfig) {
    super();
    this.config = config;
    
    this.gitWrapper = new GitWrapper(config.repoPath);
    
    this.fileWatcher = new FileWatcher({
      repoPath: config.repoPath,
      ignorePatterns: config.ignorePatterns,
      debounceMs: config.watchDebounceMs
    });
    
    this.thresholdDetector = new ThresholdDetector(this.gitWrapper, {
      triggerLines: config.thresholdLines,
      checkIntervalMs: 2000
    });
    
    this.safeCommitter = new SafeCommitter(this.gitWrapper, config.repoPath);
    
    this.setupEventHandlers();
  }

  /**
   * Initialize and start monitoring
   */
  async start(): Promise<void> {
    await this.gitWrapper.init();
    this.fileWatcher.start();
    this.thresholdDetector.start();
    
    console.log(`GitService started for ${this.config.repoPath}`);
  }

  /**
   * Stop monitoring
   */
  async stop(): Promise<void> {
    await this.fileWatcher.stop();
    this.thresholdDetector.stop();
    
    console.log('GitService stopped');
  }

  /**
   * Setup event handlers for internal communication
   */
  private setupEventHandlers(): void {
    // When files change, trigger threshold check
    this.fileWatcher.on('change', async () => {
      await this.thresholdDetector.triggerCheck();
    });

    // When threshold reached, emit event for documentation pipeline
    this.thresholdDetector.on('threshold:reached', async (data) => {
      console.log(`Threshold reached: ${data.linesChanged} lines changed`);
      
      // Get current diff
      const diff = await this.gitWrapper.getDiff();
      const parsedDiff = DiffParser.parse(diff);
      
      // Emit event for LLM module to handle
      this.emit('documentation:needed', {
        diffs: parsedDiff,
        totalLines: data.linesChanged
      });
    });

    // Progress updates
    this.thresholdDetector.on('status:update', (status) => {
      this.emit('progress:update', status);
    });

    // Errors
    this.thresholdDetector.on('error', (error) => {
      this.emit('error', error);
    });
  }

  /**
   * Manually trigger commit (called by Person D after docs are generated)
   */
  async executeCommit(message: string, files?: string[]): Promise<void> {
    const result = await this.safeCommitter.commit(message, files);
    
    if (result.success) {
      this.emit('commit:success', result);
    } else {
      this.emit('commit:error', result.error);
    }
  }

  /**
   * Get current status
   */
  async getStatus(): Promise<any> {
    const status = await this.gitWrapper.getStatus();
    const diff = await this.gitWrapper.getDiff();
    const parsedDiff = DiffParser.parse(diff);
    
    return {
      status,
      totalLinesChanged: DiffParser.getTotalLinesChanged(parsedDiff),
      currentThreshold: this.config.thresholdLines,
      files: parsedDiff
    };
  }
}
```

**Task 7.2: Create Integration Points**

```typescript
// src/integration/EventBridge.ts
/**
 * Central event bridge for cross-module communication
 */
import { EventEmitter } from 'events';

export class EventBridge extends EventEmitter {
  private static instance: EventBridge;

  private constructor() {
    super();
  }

  static getInstance(): EventBridge {
    if (!EventBridge.instance) {
      EventBridge.instance = new EventBridge();
    }
    return EventBridge.instance;
  }

  /**
   * Person A emits when documentation is needed
   */
  emitDocumentationNeeded(data: any): void {
    this.emit('git:documentation-needed', data);
  }

  /**
   * Person B listens for documentation needs
   */
  onDocumentationNeeded(handler: (data: any) => void): void {
    this.on('git:documentation-needed', handler);
  }

  /**
   * Person C emits when documentation is ready
   */
  emitDocumentationReady(data: any): void {
    this.emit('docs:ready', data);
  }

  /**
   * Person A listens for ready docs to commit
   */
  onDocumentationReady(handler: (data: any) => void): void {
    this.on('docs:ready', handler);
  }
}
```

**Deliverable Day 8:**
- ✅ GitService orchestrating all git operations
- ✅ Event-driven architecture for module communication
- ✅ Integration points clearly defined
- ✅ Ready to connect with Person B, C, D modules

---

### **Day 9: Testing & Documentation**

#### Task 9.1: Write Comprehensive Tests

```typescript
// src/__tests__/git/GitService.integration.test.ts
describe('GitService Integration', () => {
  it('should detect changes and trigger at threshold', async () => {
    // Test full workflow
  });

  it('should handle concurrent commits safely', async () => {
    // Test locking mechanism
  });

  it('should rollback on commit failure', async () => {
    // Test error handling
  });
});
```

#### Task 9.2: Write Documentation

Create `docs/GIT_MODULE.md`:
- How GitService works
- Event flow diagram
- Configuration options
- API reference for other modules

**Deliverable Day 9:**
- ✅ Test coverage > 80%
- ✅ Integration tests passing
- ✅ Documentation complete

---

### **Day 10: Demo Preparation & Buffer**

- Create demo repository with sample code
- Test with real-world scenarios
- Fix any bugs found during integration
- Help other team members with git-related issues

---

## Integration Points with Other Developers

### With Person B (LLM Integration)
**You emit:** `'documentation:needed'` event with diff data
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
│   ├── GitWrapper.ts          ✅ Git operations
│   ├── StatusParser.ts        ✅ Parse status
│   ├── DiffParser.ts          ✅ Parse diffs
│   ├── LockManager.ts         ✅ Locking
│   ├── SafeCommitter.ts       ✅ Safe commits
│   ├── GitService.ts          ✅ Main orchestrator
│   └── types.ts               ✅ TypeScript types
├── watcher/
│   ├── FileWatcher.ts         ✅ File monitoring
│   └── ThresholdDetector.ts   ✅ Line counting
└── integration/
    └── EventBridge.ts         ✅ Cross-module events
```

---

## Testing Strategy

### Unit Tests
- Test each class in isolation
- Mock git operations
- Test edge cases (empty repos, conflicts, etc.)

### Integration Tests
- Test full workflow: file change → threshold → event emission
- Test locking with concurrent operations
- Test rollback on failures

### Manual Testing
- Run on real repository
- Write 50+ lines of code and verify trigger
- Test with different file types

---

## Common Issues & Solutions

### Issue: File watcher not triggering
**Solution:** Check ignore patterns, ensure files aren't in node_modules or .git

### Issue: Lock not releasing
**Solution:** Add try-finally blocks, implement lock timeout

### Issue: Diff parsing fails on binary files
**Solution:** Filter out binary files in StatusParser

### Issue: Threshold triggers too often
**Solution:** Increase debounce time, adjust threshold

---

## Resources

### Documentation
1. simple-git: https://github.com/steveukx/git-js
2. chokidar: https://github.com/paulmillr/chokidar
3. Git Internals: https://git-scm.com/book/en/v2/Git-Internals-Plumbing-and-Porcelain

### Video Tutorials
1. "Git Internals" - YouTube playlist
2. "Node.js File System" - Traversy Media

### Code Examples
1. https://github.com/microsoft/vscode (VSCode's git integration)
2. https://github.com/desktop/desktop (GitHub Desktop git operations)

---

## Success Criteria

- ✅ File changes detected within 1 second
- ✅ Threshold triggers accurately at X lines
- ✅ Zero data loss (all changes preserved)
- ✅ Lock prevents concurrent commits
- ✅ Rollback works on any error
- ✅ Events emitted for other modules

---

## Questions? Blockers?

**Daily standup questions:**
1. Is file watching working reliably?
2. Is threshold detection accurate?
3. Are events being emitted properly?
4. Any issues with git operations?

**Integration checkpoint (Day 7):**
- Meet with Person B to test event passing
- Meet with Person D to integrate GitService into API

Good luck! You're building the foundation that everything else relies on. 🚀
