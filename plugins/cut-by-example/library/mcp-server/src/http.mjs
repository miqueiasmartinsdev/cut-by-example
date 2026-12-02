// Stateless Streamable HTTP handler with bearer-token auth (used by Vercel and by http-local.mjs).
import {StreamableHTTPServerTransport} from '@modelcontextprotocol/sdk/server/streamableHttp.js';
import {buildServer} from './server.mjs';

export async function handle(req, res, body) {
	const token = process.env.CBE_LIBRARY_TOKEN;
	if (!token || req.headers.authorization !== `Bearer ${token}`) { res.statusCode = 401; res.setHeader('Content-Type', 'application/json'); res.end('{"error":"unauthorized"}'); return; }
	if (req.method !== 'POST') { res.statusCode = 405; res.end(); return; }
	const server = buildServer();
	const transport = new StreamableHTTPServerTransport({sessionIdGenerator: undefined, enableJsonResponse: true});
	res.on('close', () => { transport.close(); server.close(); });
	await server.connect(transport);
	await transport.handleRequest(req, res, body);
}
