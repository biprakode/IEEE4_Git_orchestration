# Git Documentation Tool - Project Overview

## Project Vision
An intelligent git wrapper that automatically creates detailed documentation and commits code in manageable chunks, maintaining context across the entire development workflow.

## Core Problems We're Solving
1. **Context Loss**: Large uncommitted changes lose coherent narrative
2. **Poor Documentation**: Developers skip writing detailed commit messages
3. **README Bloat**: Documentation grows too large for LLM context windows
4. **Manual Overhead**: Developers forced to write documentation manually

## Solution Architecture

```
Developer writes code
       ↓
Every X lines of code (configurable threshold)
       ↓
System triggers auto-documentation pipeline:
  1. Parse git status (what changed)
  2. Extract code context
  3. Load previous README context (chunked/summarized)
  4. Generate documentation via LLM
  5. Update README incrementally
  6. Create git commit with detailed message
  7. Update context cache for next iteration
```

## Tech Stack

### Backend Core
- **Language**: Node.js + TypeScript
- **Git Operations**: simple-git
- **AI Integration**: OpenAI API / Anthropic Claude API
- **Database**: MongoDB (for context caching, workflow history)
- **File Watching**: chokidar (monitor code changes)
- **Queue System**: Bull (for processing documentation jobs)

### Key Components

#### 1. Git Wrapper Layer (Person A)
- Monitor file changes
- Parse git status and diffs
- Trigger auto-commit at X lines threshold
- Execute git operations safely

#### 2. LLM Integration & Context Management (Person B)
- Manage LLM API calls
- Handle context window limitations
- Implement progressive summarization
- Cache and retrieve documentation context

#### 3. Documentation Generator (Person C)
- Generate commit messages
- Update README incrementally
- Create workflow documentation
- Format and structure docs

#### 4. API & Orchestration (Person D)
- REST/WebSocket API for frontend
- Orchestrate the complete pipeline
- Handle errors and rollbacks
- Provide real-time status updates

## Data Flow

```
Code Change Detection
       ↓
Git Status Parser → Changed Files + Diff
       ↓
Context Extractor → Recent Code + Previous Context
       ↓
Context Manager → Chunk/Summarize if needed
       ↓
LLM Prompt Builder → Structured prompt
       ↓
LLM API → Documentation + Commit Message
       ↓
Documentation Writer → Update README
       ↓
Git Committer → Create commit
       ↓
Context Cache Update → Store for next iteration
```

## Context Window Strategy (Critical)

### The Problem
- README grows with every commit
- LLM context windows have limits (8K-200K tokens)
- Need full context for coherent documentation

### The Solution: Progressive Summarization
```
Iteration 1: Lines 0-50
  → Generate: Initial README (500 tokens)
  → Store: Full context

Iteration 2: Lines 51-100
  → Input: Previous README + new code
  → Generate: Updated README (800 tokens)
  → Store: Full context

Iteration 3: Lines 101-150
  → Input: Summarized previous context (500 tokens) + new code
  → Generate: Updated README
  → Store: Summary of iterations 1-2 + full iteration 3

Iteration N: When README > 50% of context limit
  → Trigger: Create hierarchical summary
  → Keep: Recent iterations in full, summarize older ones
  → Archive: Full history in separate files
```

## File Structure

```
project-root/
├── .gitdocs/                    # Our tool's metadata
│   ├── config.json              # User configuration
│   ├── context-cache/           # Cached summaries
│   │   ├── commit-abc123.json
│   │   └── summary-chunks.json
│   ├── workflow-history/        # Complete workflow logs
│   │   └── session-2024-02-06.json
│   └── prompts/                 # Custom prompt templates
│       └── default.json
├── README.md                    # Auto-generated, living doc
├── WORKFLOW.md                  # Detailed development workflow
└── docs/                        # Archived documentation
    └── archive-2024-02.md
```

## Configuration Example

```json
{
  "autoCommit": {
    "enabled": true,
    "triggerThreshold": 50,
    "unit": "lines"
  },
  "llm": {
    "provider": "openai",
    "model": "gpt-4-turbo",
    "temperature": 0.3,
    "maxTokens": 2000
  },
  "documentation": {
    "style": "technical",
    "verbosity": "detailed",
    "includeCodeSnippets": true,
    "maxReadmeSize": 100000
  },
  "context": {
    "summarizationThreshold": 50000,
    "keepRecentIterations": 5
  }
}
```

## API Design

### RESTful Endpoints
```
POST   /api/init              Initialize repo for auto-documentation
POST   /api/commit            Manually trigger documentation + commit
GET    /api/status            Get current documentation status
GET    /api/history           Get workflow history
POST   /api/config            Update configuration
GET    /api/context/summary   Get current context summary
POST   /api/rollback          Undo last auto-commit
```

### WebSocket Events
```
connect                        Client connects
status:changed                 Documentation status update
commit:processing              Starting commit process
commit:completed               Commit successful
error:occurred                 Error during processing
```

## Success Metrics

### Technical Goals
- ✅ Process 50-line code changes in < 10 seconds
- ✅ Generate coherent documentation across 1000+ commits
- ✅ Keep context size under LLM limits indefinitely
- ✅ Zero data loss (all context recoverable)
- ✅ Graceful handling of API failures

### User Experience Goals
- ✅ Transparent: User knows when auto-commit happens
- ✅ Override: User can edit before commit
- ✅ Pauseable: Can disable during complex work
- ✅ Resumable: Picks up context after pause
- ✅ Reversible: Can undo auto-commits

## Timeline: 10 Days

### Phase 1 (Days 1-3): Foundation
- Git wrapper with file watching
- Basic LLM integration
- Simple documentation generation

### Phase 2 (Days 4-6): Context Management
- Progressive summarization
- Context caching
- API implementation

### Phase 3 (Days 7-8): Polish
- Error handling
- Configuration system
- Testing with real projects

### Phase 4 (Days 9-10): Integration
- End-to-end testing
- Documentation
- Demo preparation

## Team Collaboration Points

### Daily Standups
- Git wrapper status (Person A)
- LLM integration progress (Person B)
- Doc generation quality (Person C)
- API stability (Person D)

### Integration Checkpoints
- **Day 3**: Person A → Person B (git changes to LLM)
- **Day 4**: Person B → Person C (context to doc generation)
- **Day 6**: Person C → Person D (docs to API responses)
- **Day 7**: Full pipeline integration test

## Risk Mitigation

### LLM API Failures
- **Solution**: Retry logic with exponential backoff
- **Fallback**: Queue failed requests, process when API recovers
- **Cache**: Store partial results

### Context Window Overflow
- **Solution**: Aggressive summarization at 50% threshold
- **Fallback**: Split README into multiple files
- **Archive**: Move old context to separate storage

### Git Conflicts
- **Solution**: Lock mechanism during auto-commit
- **Fallback**: Abort auto-commit if conflicts detected
- **Recovery**: Manual resolution with preserved context

### File System Errors
- **Solution**: Atomic writes with temp files
- **Fallback**: Rollback to last known good state
- **Backup**: Keep last N states in .gitdocs/

## Next Steps

Each developer should:
1. Read their individual task breakdown (PERSON_X.md)
2. Set up local development environment
3. Review integration points with other team members
4. Start with "Day 1" tasks in their roadmap

## Questions to Resolve

1. **Threshold tuning**: Should X lines be configurable per file type?
2. **Branch handling**: Auto-commit on feature branches or main only?
3. **Merge handling**: How to consolidate docs during merges?
4. **Team collaboration**: How to handle multiple devs on same repo?
5. **LLM provider**: OpenAI vs Anthropic vs local models?

---

**Project Repository Structure**: See individual developer roadmaps for detailed file organization and responsibilities.
