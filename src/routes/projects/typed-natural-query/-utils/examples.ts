export const examples = {
	install: 'pnpm add typed-natural-query',
	query: `import { createQuery } from 'typed-natural-query';

interface Part {
  id: number;
  kind: 'web' | 'backend';
  title: string | null;
  archived: boolean;
}

const parts: Part[] = [
  { id: 1, kind: 'backend', title: null, archived: false },
];
const query = createQuery({
  collection: parts,
  extras: { open: (part) => !part.archived },
});

const rows = query(
  'where open select id, kind, coalesce(title, $fallback) as title where kind = $kind',
  {
    select: { fallback: 'Untitled' },
    where: { kind: 'backend' },
  },
);
// { id: number; kind: 'backend'; title: string }[]`,
	pipeline: `const prepared = query
  .where('open')
  .select('id, kind, coalesce(title, $fallback) as title');

const first = prepared.first().run({
  select: { fallback: 'Untitled' },
});
// { id: number; kind: 'web' | 'backend'; title: string } | undefined`,
};
