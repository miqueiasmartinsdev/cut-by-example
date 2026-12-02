// Run the HTTP server locally for testing: PORT=8787 node src/http-local.mjs  -> POST http://localhost:8787/mcp
import http from 'node:http';
import {handle} from './http.mjs';
const port = Number(process.env.PORT || 8787);
http.createServer(async (req, res) => {
	let raw = ''; for await (const c of req) raw += c;
	try { await handle(req, res, raw ? JSON.parse(raw) : undefined); } catch (e) { res.statusCode = 500; res.end(String(e)); }
}).listen(port, () => console.log(`cbe library MCP on http://localhost:${port}/mcp`));
