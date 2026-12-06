// Vercel serverless function: every /api/* request (and /health) is rewritten here.
// The API is compiled to apps/api/dist during the Vercel build (see vercel.json).
export { default } from '../apps/api/dist/vercel.js';
