#!/usr/bin/env node
// Local use: `node src/stdio.mjs` (Claude Code: claude mcp add cbe-library -- node <path>/src/stdio.mjs)
import {StdioServerTransport} from '@modelcontextprotocol/sdk/server/stdio.js';
import {buildServer} from './server.mjs';
await buildServer().connect(new StdioServerTransport());
