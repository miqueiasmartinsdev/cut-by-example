// Vercel function: https://<your-app>.vercel.app/api/mcp
import {handle} from '../src/http.mjs';
export const config = {maxDuration: 60};
export default async function handler(req, res) { await handle(req, res, req.body); }
