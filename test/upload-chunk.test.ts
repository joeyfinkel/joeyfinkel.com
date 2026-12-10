import { env } from 'cloudflare:workers';
import { expect, it } from 'vitest';
import { experience } from '../src/routes/-home/utils/experience';
import { digest } from '../worker/resume/crypto';
import { prepareResume } from '../worker/resume/prepare';
import { publishResume } from '../worker/resume/publish';
import { uploadResumeChunk } from '../worker/resume/upload-chunk';

async function stagedChunks() {
	const bytes = new Uint8Array(60000).fill(32);
	bytes.set(new TextEncoder().encode('\\documentclass{article}'));
	const draft = await prepareResume(env.RESUMES, 'https://joeyfinkel.com', {
		experience,
		credentials: [],
		pdfSha256: await digest('unused'),
		latexSha256: await digest(bytes),
	});
	const chunks = [0, 1].map((chunkIndex) => ({
		revision: draft.revision,
		uploadToken: draft.uploadToken,
		kind: 'latex' as const,
		totalBytes: bytes.length,
		chunkIndex,
		dataBase64: btoa(
			String.fromCharCode(
				...bytes.subarray(chunkIndex * 49152, (chunkIndex + 1) * 49152),
			),
		),
	}));

	const [first, second] = chunks;

	if (!first || !second) {
		throw new Error('Expected two test chunks');
	}

	return { bytes, draft, chunks: [first, second] as const };
}

it('requires the draft token, exact chunk sizes and unexpired drafts before storing bytes', async () => {
	const { draft, chunks } = await stagedChunks();
	const chunk = chunks[0];

	await expect(
		uploadResumeChunk(env.RESUMES, { ...chunk, uploadToken: '0'.repeat(64) }),
	).rejects.toThrow('Invalid upload token');
	await expect(
		uploadResumeChunk(env.RESUMES, { ...chunk, dataBase64: 'YQ==' }),
	).rejects.toThrow('exact expected bytes');
	await expect(
		uploadResumeChunk(env.RESUMES, { ...chunk, totalBytes: 512 * 1024 + 1 }),
	).rejects.toThrow('Invalid upload size');
	await expect(
		uploadResumeChunk(env.RESUMES, { ...chunk, chunkIndex: 2 }),
	).rejects.toThrow('Invalid upload size');
	await expect(
		uploadResumeChunk(env.RESUMES, { ...chunk, dataBase64: '!!!!' }),
	).rejects.toThrow();

	const key = `drafts/${draft.revision}.json`;
	const metadata = await env.RESUMES.get(key);
	await env.RESUMES.put(
		key,
		JSON.stringify({
			...(await metadata?.json<Record<string, unknown>>()),
			expiresAt: 0,
		}),
	);

	await expect(uploadResumeChunk(env.RESUMES, chunk)).rejects.toThrow(
		'expired',
	);
	expect(
		(await env.RESUMES.list({ prefix: `drafts/${draft.revision}/` })).objects,
	).toHaveLength(0);
});

it('handles missing and repeated chunks, rejects replacements, and removes successful staging bytes', async () => {
	const { bytes, draft, chunks } = await stagedChunks();

	await expect(uploadResumeChunk(env.RESUMES, chunks[1])).rejects.toThrow(
		'Missing chunk 0',
	);
	await expect(publishResume(env.RESUMES, draft.revision)).rejects.toThrow(
		'Upload the matching PDF',
	);
	await uploadResumeChunk(env.RESUMES, chunks[0]);
	await expect(
		uploadResumeChunk(env.RESUMES, chunks[0]),
	).resolves.toMatchObject({ uploaded: false });
	await expect(
		uploadResumeChunk(env.RESUMES, {
			...chunks[0],
			dataBase64: btoa('x'.repeat(49152)),
		}),
	).rejects.toThrow('different bytes');
	await expect(
		uploadResumeChunk(env.RESUMES, chunks[1]),
	).resolves.toMatchObject({ uploaded: true });
	await expect(
		uploadResumeChunk(env.RESUMES, chunks[1]),
	).resolves.toMatchObject({ uploaded: true });
	await expect(
		uploadResumeChunk(env.RESUMES, {
			...chunks[1],
			dataBase64: btoa('x'.repeat(bytes.length - 49152)),
		}),
	).rejects.toThrow('File already uploaded with different bytes');

	const stored = await env.RESUMES.get(`latex/${draft.revision}.tex`);

	expect(stored).not.toBeNull();

	if (!stored) {
		throw new Error('Uploaded source missing');
	}

	expect(new Uint8Array(await stored.arrayBuffer())).toEqual(bytes);
	expect(
		(await env.RESUMES.list({ prefix: `drafts/${draft.revision}/` })).objects,
	).toHaveLength(0);
});

it('validates the assembled checksum and format before accepting a file', async () => {
	const { draft, chunks } = await stagedChunks();
	await uploadResumeChunk(env.RESUMES, {
		...chunks[0],
		dataBase64: btoa('x'.repeat(49152)),
	});

	await expect(uploadResumeChunk(env.RESUMES, chunks[1])).rejects.toThrow(
		'checksum',
	);
	expect(await env.RESUMES.head(`latex/${draft.revision}.tex`)).toBeNull();

	const invalid = new TextEncoder().encode('not a PDF');
	const invalidDraft = await prepareResume(
		env.RESUMES,
		'https://joeyfinkel.com',
		{
			experience,
			credentials: [],
			pdfSha256: await digest(invalid),
			latexSha256: await digest('unused'),
		},
	);

	await expect(
		uploadResumeChunk(env.RESUMES, {
			revision: invalidDraft.revision,
			uploadToken: invalidDraft.uploadToken,
			kind: 'pdf',
			totalBytes: invalid.length,
			chunkIndex: 0,
			dataBase64: btoa('not a PDF'),
		}),
	).rejects.toThrow('readable, unencrypted PDF');
	expect(
		await env.RESUMES.head(`pdfs/${invalidDraft.revision}.pdf`),
	).toBeNull();
});
