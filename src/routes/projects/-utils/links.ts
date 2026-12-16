import { createResourceLinks } from './layout/states/default';

export const projectLinks = createResourceLinks.withGroups([
	{
		links: {
			'typed-natural-query': {
				label: 'typed-natural-query',
				href: '/projects/typed-natural-query',
			},
			panedeck: {
				label: 'PaneDeck',
				href: '/projects/panedeck',
			},
			'material-ui-helper': {
				label: 'Material UI Helper',
				href: '/projects/material-ui-helper',
			},
			jfdevelops: {
				label: 'jfdevelops',
				href: '/projects/jfdevelops',
			},
		},
	},
]);
