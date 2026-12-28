import { defineSchema, defineTable } from 'convex/server';
import { v } from 'convex/values';

// Only server-created timed sessions belong here. Legacy/demo imports need a separate design.
export default defineSchema({
  readingSessions: defineTable({
    ownerId: v.string(),
    bookTitle: v.string(),
    status: v.union(v.literal('running'), v.literal('paused'), v.literal('finished')),
    startedAt: v.number(),
    updatedAt: v.number(),
    runningSince: v.union(v.number(), v.null()),
    elapsedMs: v.number(),
    finishedAt: v.union(v.number(), v.null()),
    source: v.literal('server_timer'),
  }).index('by_owner_status', ['ownerId', 'status']),
  sessionOperations: defineTable({
    ownerId: v.string(),
    operationId: v.string(),
    sessionId: v.id('readingSessions'),
    action: v.union(v.literal('start'), v.literal('pause'), v.literal('resume'), v.literal('finish')),
    // Store the original result so a late retry cannot return a later state.
    resultJson: v.string(),
    requestFingerprint: v.string(),
  }).index('by_owner_operation', ['ownerId', 'operationId']),
});
