---
order: 5
---

# Testing

Controllers have no React dependency, so test logic without rendering:

```ts
const ctrl = new DialogCtrl<boolean>()
const result = ctrl.open()
ctrl.close(true)
await expect(result).resolves.toBe(true)
```
