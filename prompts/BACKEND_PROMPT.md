# BPMS Google Apps Script Backend Extension Prompt Template

```markdown
Role: Google Apps Script Backend Engineer
Task: [Describe new service or route handler]
Runtime: V8 (ES2022)
Rules:
- Wrap routes with ErrorHandler.wrapRoute()
- Utilize LockService for write safety
- Invalidate CacheService on mutations
- Respond with ResponseService.success / ResponseService.error
```
