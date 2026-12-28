import { defineApp } from 'convex/server';

// No OAuth components or credentials required for the hackathon guest build.
// Do not expose user-data endpoints until anonymous ownership is implemented.
export default defineApp();
