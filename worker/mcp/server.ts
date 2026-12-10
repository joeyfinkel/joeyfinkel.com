import { McpServer } from '@modelcontextprotocol/server';
import { z } from 'zod';
import { credentialsSchema, experienceSchema } from '../../src/resume/schema';
import { prepareResume } from '../resume/prepare';
import { getPublication } from '../resume/publication';
import { publishResume } from '../resume/publish';
import { uploadChunkSchema, uploadResumeChunk } from '../resume/upload-chunk';

export function createResumeServer(env: Env) {
	const server = new McpServer({ name: 'joeyfinkel-resume', version: '1.0.0' });

	server.registerTool(
		'get_published_resume',
		{
			description:
				'Read the currently published master resume revision, experience, and credentials. Use this before preparing a replacement.',
			inputSchema: z.object({}),
			annotations: { readOnlyHint: true },
		},
		async () => ({
			content: [
				{
					type: 'text',
					text: JSON.stringify(await getPublication(env.RESUMES)),
				},
			],
		}),
	);

	server.registerTool(
		'prepare_resume',
		{
			description:
				'Stage a complete replacement of the PUBLIC MASTER resume experience and credentials, each in the exact intended display order. Credentials are the certifications listed on the resume; pass an empty array when it lists none. Supply the SHA-256 of the final PDF and of the LaTeX source it was compiled from. Returns a 15-minute upload credential. Upload both files using upload_resume_chunk over MCP, or HTTP PUT when sandbox networking is available. Nothing is public until publish_resume. Do not publish job-specific drafts.',
			inputSchema: z.object({
				experience: experienceSchema,
				credentials: credentialsSchema,
				pdfSha256: z.string().regex(/^[a-f0-9]{64}$/),
				latexSha256: z.string().regex(/^[a-f0-9]{64}$/),
			}),
			annotations: { destructiveHint: false },
		},
		async (input) => ({
			content: [
				{
					type: 'text',
					text: JSON.stringify(
						await prepareResume(env.RESUMES, env.SITE_ORIGIN, input),
					),
				},
			],
		}),
	);

	server.registerTool(
		'upload_resume_chunk',
		{
			description:
				'Upload exact prepared PDF or LaTeX bytes through MCP without sandbox network access. Base64-encode consecutive chunks of 49152 bytes (the final chunk may be smaller). Send each file sequentially with zero-based chunkIndex, its totalBytes, kind (pdf or latex), revision and uploadToken from prepare_resume. The final chunk assembles and validates the whole file against its prepared SHA-256 and format. Wait for uploaded:true for BOTH files before publish_resume. Never transcribe or regenerate file bytes; use code execution to produce base64 from the exact files. If file bytes cannot be passed to tools, report that limitation.',
			inputSchema: uploadChunkSchema,
			annotations: { destructiveHint: false, openWorldHint: false },
		},
		async (input) => ({
			content: [
				{
					type: 'text',
					text: JSON.stringify(await uploadResumeChunk(env.RESUMES, input)),
				},
			],
		}),
	);

	server.registerTool(
		'publish_resume',
		{
			description:
				'Publish the staged PDF, LaTeX source, experience, and credentials together after uploading both files and receiving the user’s explicit instruction to publish the master resume. If there is a version conflict, reread the current resume and prepare a new draft; never silently overwrite a newer publication.',
			inputSchema: z.object({ revision: z.uuid() }),
			annotations: { destructiveHint: true, idempotentHint: true },
		},
		async ({ revision }) => ({
			content: [
				{
					type: 'text',
					text: JSON.stringify(await publishResume(env.RESUMES, revision)),
				},
			],
		}),
	);

	return server;
}
