import { credentialsSchema, experienceSchema } from '../../src/resume/schema';
import { digest } from './crypto';
import { draftSchema } from './draft';

export async function prepareResume(
	bucket: R2Bucket,
	origin: string,
	input: {
		experience: unknown;
		credentials: unknown;
		pdfSha256: string;
		latexSha256: string;
	},
) {
	const experience = experienceSchema.parse(input.experience);
	const credentials = credentialsSchema.parse(input.credentials);
	const current = await bucket.head('current.json');
	const revision = crypto.randomUUID();
	const uploadToken = Array.from(
		crypto.getRandomValues(new Uint8Array(32)),
		(byte) => byte.toString(16).padStart(2, '0'),
	).join('');
	const draft = draftSchema.parse({
		revision,
		expiresAt: Date.now() + 15 * 60 * 1000,
		baseEtag: current?.etag ?? null,
		uploadTokenHash: await digest(uploadToken),
		pdfSha256: input.pdfSha256,
		latexSha256: input.latexSha256,
		experience,
		credentials,
	});

	await bucket.put(`drafts/${revision}.json`, JSON.stringify(draft));

	return {
		revision,
		expiresAt: new Date(draft.expiresAt).toISOString(),
		uploadUrl: `${origin}/api/resume/upload/${revision}`,
		uploadToken,
		mcpUpload: { tool: 'upload_resume_chunk', chunkBytes: 49152 },
		instruction:
			'Use upload_resume_chunk to send each exact file through MCP as standard base64 in consecutive 49152-byte chunks (final chunk may be smaller), with revision, uploadToken, kind (pdf or latex), totalBytes and zero-based chunkIndex. Wait for uploaded:true for both files, then call publish_resume. Alternatively PUT the exact PDF and LaTeX bytes to uploadUrl with Content-Type: application/pdf or application/x-tex and Authorization: Bearer <uploadToken>. Never put the token in a URL.',
	};
}
