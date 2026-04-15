# AGENTS.md — src/gateway/

## `TaskManager.defineTask` runs at module load time

The `TaskManager.defineTask(GATEWAY_TASK, handler)` call is at the top level of `GatewaySync.ts`, not inside a function. It executes when the module is first imported. `_layout.tsx` imports `registerGatewayTask` from this file, which triggers the definition. This ordering is required by `expo-task-manager`.

## `registerGatewayTask` is non-fatal

`_layout.tsx` wraps the call in `try/catch`. Background fetch registration can fail on devices that don't support background fetch (e.g., older Android). The app continues working — only background sync is disabled.

## The `provider` variable is declared but unused

```ts
const provider = new ethers.JsonRpcProvider(RPC_URL);
```

This line runs but `provider` is never used to call any method. This is the prototype stub. When implementing real broadcast, you'd use `provider.broadcastTransaction(rawSignedTx)`.

## `flushPendingToGateway` is called by `useMesh`, not directly by screens

`useMesh` subscribes to `NetInfo.addEventListener`. On any `isConnected = true` event, it calls `flushPendingToGateway()`. Screens don't call it directly. If you want to expose a manual flush button, wire it to `flushPendingToGateway` from the screen.

## Both paths mark `forwarded = 1` before attempting broadcast

The packet is marked forwarded in `relay_buffer` before the decrypt/broadcast attempt. If broadcast fails, the packet stays at `GATEWAY_RECEIVED` status (not `QUEUED_LOCAL` or `IN_MESH`). It will not be retried on the next sync cycle. This is intentional — it prevents infinite retry loops at the cost of potentially losing packets if broadcast fails.

## Status progression through gateway sync

```
QUEUED_LOCAL → (relay) → IN_MESH → (gateway receives) → GATEWAY_RECEIVED → (decrypt+broadcast) → BROADCAST
```

The transition from `QUEUED_LOCAL` to `IN_MESH` is **not** done in GatewaySync — that must be done elsewhere (currently it is not wired up; transactions stay at `QUEUED_LOCAL` until gateway picks them up and moves them to `GATEWAY_RECEIVED`).
