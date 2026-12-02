// Smoke test: node test-client.mjs [http://localhost:8787/mcp]
import {Client} from '@modelcontextprotocol/sdk/client/index.js';
import {StdioClientTransport} from '@modelcontextprotocol/sdk/client/stdio.js';
import {StreamableHTTPClientTransport} from '@modelcontextprotocol/sdk/client/streamableHttp.js';
const url = process.argv[2];
const transport = url ? new StreamableHTTPClientTransport(new URL(url), {requestInit: {headers: {Authorization: `Bearer ${process.env.CBE_LIBRARY_TOKEN}`}}})
	: new StdioClientTransport({command: 'node', args: [new URL('./src/stdio.mjs', import.meta.url).pathname.replace(/^\/(\w:)/, '$1')], env: process.env});
const c = new Client({name: 'test', version: '0'}); await c.connect(transport);
console.log('tools:', (await c.listTools()).tools.map((t) => t.name).join(', '));
const show = (r) => r.content.map((x) => (x.type === 'text' ? x.text.slice(0, 300) : `[${x.type} ${x.mimeType} ${x.data.length}b64]`)).join('\n');
console.log(show(await c.callTool({name: 'list_styles', arguments: {}})));
console.log(show(await c.callTool({name: 'get_video', arguments: {video_id: 'kallaway/aula-trecho'}})).slice(0, 500));
console.log(show(await c.callTool({name: 'find_scenes', arguments: {style: 'kallaway', scene_type: 'listicle'}})));
console.log(show(await c.callTool({name: 'view_frames', arguments: {video_id: 'kallaway/aula-trecho', from_s: 10, to_s: 25, limit: 3}})));
console.log(show(await c.callTool({name: 'get_sound_events', arguments: {style: 'kallaway', limit: 3}})));
console.log(show(await c.callTool({name: 'view_sound', arguments: {video_id: 'kallaway/aula-trecho', idx: 0}})));
console.log(show(await c.callTool({name: 'get_transcript', arguments: {video_id: 'kallaway/aula-trecho', to_s: 8}})));
await c.close();
