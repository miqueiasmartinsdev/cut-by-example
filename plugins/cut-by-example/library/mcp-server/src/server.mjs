// Cut by Example library — MCP tools for agents. Same server for stdio (local) and HTTP (Vercel).
import {McpServer} from '@modelcontextprotocol/sdk/server/mcp.js';
import {z} from 'zod';
import {makeStore} from './store.mjs';

const t = (s) => `${Math.floor(s / 60)}:${(s % 60).toFixed(2).padStart(5, '0')}`;
const text = (s) => ({type: 'text', text: s});
const img = (buf, mime = 'image/jpeg') => ({type: 'image', data: buf.toString('base64'), mimeType: mime});
const ok = (content) => ({content});

export function buildServer() {
	const db = makeStore();
	const server = new McpServer({name: 'cut-by-example-library', version: '0.1.0'}, {
		instructions: 'Reference library of edited videos grouped by style. Typical flow: list_styles -> get_style (rules + scene table) -> ' +
			'find_scenes / view_frames to SEE real examples of a scene type -> get_transcript to connect visuals with speech -> ' +
			'get_sound_events / view_sound for the sound design -> get_media_url to download a video or audio clip for ffmpeg. ' +
			'When you identify scene types while studying, save them with label_shots so the library gets smarter.',
	});

	server.tool('list_styles', 'List the editing styles in the library with how many reference videos each has.', {}, async () => {
		const [styles, videos] = await Promise.all([db.rows('cbe_styles'), db.rows('cbe_videos')]);
		return ok([text(styles.map((s) => `- ${s.id} (${s.mode}) — ${videos.filter((v) => v.style_id === s.id).length} videos${s.creator ? ' — creator: ' + s.creator : ''}\n  ${s.description || ''}`).join('\n') || 'Library is empty.')]);
	});

	server.tool('get_style', 'Get a style: its rules (style.md), scene table (scenes.md), tokens (style.json) and its reference videos with rhythm stats.', {style: z.string()}, async ({style}) => {
		const [s] = await db.rows('cbe_styles', {id: style});
		if (!s) return ok([text(`Style "${style}" not found. Use list_styles.`)]);
		const vids = await db.rows('cbe_videos', {style_id: style});
		const vl = vids.map((v) => `- ${v.id}: "${v.title}" ${Math.round(v.duration_s)}s ${v.width}x${v.height} | shots ${v.stats?.shots} | median shot ${v.stats?.median_shot_s}s | ${v.stats?.cuts_per_minute} cuts/min | ${v.source_url || ''}`).join('\n');
		return ok([text(`# ${s.name}\nmode: ${s.mode} | creator: ${s.creator || '-'}\n\n## Reference videos\n${vl || '(none)'}\n\n## style.json\n${JSON.stringify(s.style_json || {}, null, 1)}\n\n${s.style_md || ''}\n\n${s.scenes_md || ''}`)]);
	});

	server.tool('get_video', 'Shot list of one reference video (time, duration, scene type, notes) plus stats, palette and sound summary.', {video_id: z.string()}, async ({video_id}) => {
		const [v] = await db.rows('cbe_videos', {id: video_id});
		if (!v) return ok([text('Video not found.')]);
		const shots = (await db.rows('cbe_shots', {video_id})).sort((a, b) => a.idx - b.idx);
		const ev = await db.rows('cbe_sound_events', {video_id});
		const kinds = ev.reduce((m, e) => ((m[e.kind] = (m[e.kind] || 0) + 1), m), {});
		const lines = shots.map((s) => `#${s.idx} ${t(s.start_s)}–${t(s.end_s)} (${s.dur_s.toFixed(2)}s) ${s.scene_type ? '[' + s.scene_type + '] ' : ''}${s.notes || ''}`);
		return ok([text(`${v.title} — ${v.id}\n${Math.round(v.duration_s)}s ${v.width}x${v.height}@${v.fps} | source: ${v.source_url || '-'}\nstats: ${JSON.stringify(v.stats)}\npalette: ${(v.measures?.palette || []).slice(0, 6).map((p) => p.hex).join(' ')}\nsound events: ${ev.length} ${JSON.stringify(kinds)}\nmedia: video=${v.video_path || '-'} music=${v.audio_path || '-'} (use get_media_url)\n\nShots:\n${lines.join('\n')}`)]);
	});

	server.tool('view_frames', 'See frames of a reference video as images (with timestamps). Optionally restrict to a time window.', {
		video_id: z.string(), from_s: z.number().optional(), to_s: z.number().optional(), limit: z.number().int().min(1).max(24).default(12),
	}, async ({video_id, from_s, to_s, limit}) => {
		let fr = (await db.rows('cbe_frames', {video_id})).filter((f) => (from_s === undefined || f.t_s >= from_s) && (to_s === undefined || f.t_s <= to_s)).sort((a, b) => a.t_s - b.t_s);
		if (fr.length > limit) { const step = fr.length / limit; fr = Array.from({length: limit}, (_, i) => fr[Math.floor(i * step)]); }
		const out = [];
		for (const f of fr) { out.push(text(`${video_id} @ ${t(f.t_s)} (shot #${f.shot_idx})`)); out.push(img(await db.bytes(f.path))); }
		return ok(out.length ? out : [text('No frames in that range.')]);
	});

	server.tool('find_scenes', 'Find example shots of a scene type (or matching words in notes) across a style\'s reference videos, returned as images.', {
		style: z.string(), scene_type: z.string().optional(), query: z.string().optional(), limit: z.number().int().min(1).max(16).default(8),
	}, async ({style, scene_type, query, limit}) => {
		const vids = await db.rows('cbe_videos', {style_id: style}); const out = []; let hits = [];
		for (const v of vids) hits = hits.concat((await db.rows('cbe_shots', {video_id: v.id})).filter((s) => s.frame_path && (!scene_type || (s.scene_type || '').toLowerCase() === scene_type.toLowerCase()) && (!query || `${s.notes || ''} ${s.scene_type || ''}`.toLowerCase().includes(query.toLowerCase()))));
		if (!hits.length) return ok([text(scene_type ? `No shots labeled "${scene_type}" yet. Look at frames with view_frames and label them with label_shots.` : 'No shots found.')]);
		for (const s of hits.slice(0, limit)) { out.push(text(`${s.video_id} #${s.idx} ${t(s.start_s)} (${s.dur_s.toFixed(2)}s) [${s.scene_type || '?'}] ${s.notes || ''}`)); out.push(img(await db.bytes(s.frame_path))); }
		return ok(out);
	});

	server.tool('get_transcript', 'Transcript of a reference video with timestamps (segments), optionally inside a time window, or word-level timings.', {
		video_id: z.string(), from_s: z.number().optional(), to_s: z.number().optional(), words: z.boolean().default(false),
	}, async ({video_id, from_s, to_s, words}) => {
		const [tr] = await db.rows('cbe_transcripts', {video_id});
		if (!tr) return ok([text('No transcript for this video.')]);
		const inside = (x) => (from_s === undefined || x.start >= from_s) && (to_s === undefined || x.start <= to_s);
		const list = words ? (tr.words || []).filter(inside).map((w) => `${w.start.toFixed(2)} ${w.text}`) : (tr.segments || []).filter(inside).map((s) => `[${t(s.start)}] ${s.text}`);
		return ok([text(`language: ${tr.language}\n` + list.join('\n'))]);
	});

	server.tool('get_sound_events', 'Sound-design events of a video or a whole style: time, duration, kind (whoosh, pop, tick, impact...), features and a prompt to recreate it with a sound-generation API.', {
		video_id: z.string().optional(), style: z.string().optional(), kind: z.string().optional(), limit: z.number().int().max(300).default(80),
	}, async ({video_id, style, kind, limit}) => {
		let ids = video_id ? [video_id] : (await db.rows('cbe_videos', {style_id: style})).map((v) => v.id);
		let ev = [];
		for (const id of ids) ev = ev.concat(await db.rows('cbe_sound_events', {video_id: id}));
		ev = ev.filter((e) => !kind || e.kind === kind).sort((a, b) => a.video_id.localeCompare(b.video_id) || a.t_s - b.t_s);
		const kinds = ev.reduce((m, e) => ((m[e.kind] = (m[e.kind] || 0) + 1), m), {});
		return ok([text(`${ev.length} events ${JSON.stringify(kinds)}\n` + ev.slice(0, limit).map((e) => `${e.video_id} #${e.idx} @${t(e.t_s)} ${e.kind} ${e.dur_s.toFixed(2)}s | ${e.prompt}`).join('\n'))]);
	});

	server.tool('view_sound', 'Look at one sound event: its spectrogram image, features and a download URL for the audio clip.', {video_id: z.string(), idx: z.number().int()}, async ({video_id, idx}) => {
		const [e] = (await db.rows('cbe_sound_events', {video_id})).filter((x) => x.idx === idx);
		if (!e) return ok([text('Event not found.')]);
		const out = [text(`${e.kind} @${t(e.t_s)} ${e.dur_s}s\nfeatures: ${JSON.stringify(e.features)}\nprompt: ${e.prompt}\nclip: ${e.clip_path ? await db.url(e.clip_path) : '-'}`)];
		if (e.spectrogram_path) out.push(img(await db.bytes(e.spectrogram_path), 'image/png'));
		return ok(out);
	});

	server.tool('get_media_url', 'Temporary download URL for a library file (video, music stem, sound clip, frame). Download it locally to analyse with ffmpeg.', {path: z.string()}, async ({path}) => ok([text(await db.url(path))]));

	server.tool('label_shots', 'Save scene types and notes for shots after studying them, so other agents can search them with find_scenes.', {
		video_id: z.string(), labels: z.array(z.object({idx: z.number().int(), scene_type: z.string(), notes: z.string().optional()})),
	}, async ({video_id, labels}) => {
		for (const l of labels) await db.update('cbe_shots', {video_id, idx: l.idx}, {scene_type: l.scene_type, ...(l.notes ? {notes: l.notes} : {})});
		return ok([text(`${labels.length} shots labeled.`)]);
	});

	return server;
}
