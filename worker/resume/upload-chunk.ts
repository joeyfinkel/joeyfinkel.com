import { z } from 'zod';
import { digest, secretsMatch } from './crypto';
import { getDraft } from './draft';
import { ResumeError } from './error';
import { uploadResume } from './upload';

export const uploadChunkSize = 48 * 1024;

export const uploadChunkSchema = z.object({
	revision: z.uuid(),
	uploadToken: z.string().length(64),
	kind: z.enum(['pdf', 'latex']),
	totalBytes: z
		.number()
		.int()
		.positive()
		.max(2 * 1024 * 1024),
	chunkIndex: z.number().int().min(0).max(42),
	dataBase64: z
		.string()
		.min(4)
		.max(65536)
		.regex(/^(?:[A-Za-z0-9+/]{4})*(?:[A-Za-z0-9+/]{2}==|[A-Za-z0-9+/]{3}=)?$/),
});

export async function uploadResumeChunk(
	bucket: R2Bucket,
	input: z.infer<typeof uploadChunkSchema>,
) {
	const { revision, uploadToken, kind, totalBytes, chunkIndex, dataBase64 } =
		uploadChunkSchema.parse(input);
	const draft = await getDraft(bucket, revision);

	if (!(await secretsMatch(await digest(uploadToken), draft.uploadTokenHash))) {
		throw new ResumeError('Invalid upload token', 401);
	}

	const limit = kind === 'pdf' ? 2 * 1024 * 1024 : 512 * 1024;
	const chunkCount = Math.ceil(totalBytes / uploadChunkSize);

	if (totalBytes > limit || chunkIndex >= chunkCount) {
		throw new ResumeError('Invalid upload size or chunk index');
	}

	const decoded = atob(dataBase64);
	const expectedSize = Math.min(
		uploadChunkSize,
		totalBytes - chunkIndex * uploadChunkSize,
	);

	if (decoded.length !== expectedSize || btoa(decoded) !== dataBase64) {
		throw new ResumeError(
			'Chunk must contain the exact expected bytes in standard base64',
		);
	}

	const bytes = Uint8Array.from(decoded, (character) =>
		character.charCodeAt(0),
	);
	const fileKey =
		kind === 'pdf' ? `pdfs/${revision}.pdf` : `latex/${revision}.tex`;
	const completed = await bucket.head(fileKey);

	if (completed) {
		if (
			completed.size !== totalBytes ||
			completed.customMetadata?.sha256 !==
				(kind === 'pdf' ? draft.pdfSha256 : draft.latexSha256)
		) {
			throw new ResumeError('File already uploaded with different bytes', 409);
		}

		const savedChunk = await bucket.get(fileKey, {
			range: { offset: chunkIndex * uploadChunkSize, length: expectedSize },
		});

		if (
			!savedChunk ||
			(await digest(new Uint8Array(await savedChunk.arrayBuffer()))) !==
				(await digest(bytes))
		) {
			throw new ResumeError('File already uploaded with different bytes', 409);
		}

		return { revision, kind, uploaded: true };
	}

	const prefix = `drafts/${revision}/${kind}/${totalBytes}/`;
	const key = `${prefix}${chunkIndex}`;
	const stored = await bucket.put(key, bytes, {
		onlyIf: { etagDoesNotMatch: '*' },
	});

	if (!stored) {
		const previous = await bucket.get(key);

		if (
			!previous ||
			(await digest(new Uint8Array(await previous.arrayBuffer()))) !==
				(await digest(bytes))
		) {
			throw new ResumeError('Chunk already uploaded with different bytes', 409);
		}
	}

	if (chunkIndex !== chunkCount - 1) {
		return {
			revision,
			kind,
			chunkIndex,
			uploaded: false,
			nextChunkIndex: chunkIndex + 1,
		};
	}

	const complete = new Uint8Array(totalBytes);
	const keys: string[] = [];

	for (let index = 0; index < chunkCount; index++) {
		const chunkKey = `${prefix}${index}`;
		const chunk = await bucket.get(chunkKey);

		if (!chunk) {
			throw new ResumeError(
				`Missing chunk ${index}; upload it and retry the final chunk`,
				409,
			);
		}

		complete.set(
			new Uint8Array(await chunk.arrayBuffer()),
			index * uploadChunkSize,
		);
		keys.push(chunkKey);
	}

	await uploadResume(
		new Request('https://resume-upload.invalid', {
			method: 'PUT',
			headers: {
				Authorization: `Bearer ${uploadToken}`,
				'Content-Type':
					kind === 'pdf' ? 'application/pdf' : 'application/x-tex',
			},
			body: complete,
		}),
		bucket,
		revision,
	);
	await bucket.delete(keys);

	return { revision, kind, uploaded: true };
}
