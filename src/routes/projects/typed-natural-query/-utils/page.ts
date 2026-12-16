import { createProjectLayout } from '../../-utils/layout/states/default';

export const TypedNaturalQueryPage = createProjectLayout({
	resource: 'typed-natural-query',
	name: 'TypedNaturalQueryPage',
	presentation: 'article',
	title: 'typed-natural-query',
	description:
		'Query in-memory collections with checked strings or immutable fluent pipelines. TypeScript tracks fields, parameters, and result shapes as each stage transforms your data.',
	meta: {
		source: 'github',
		label: 'View on GitHub',
		repo: 'typed-natural-query',
		owner: 'joeyfinkel',
	},
});
