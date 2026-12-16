import { createFileRoute } from '@tanstack/react-router';
import { projectConfig } from '../-utils/config';

const getPage = projectConfig.getComponent.forResource({
	resource: 'typed-natural-query',
});

export const Route = createFileRoute('/projects/typed-natural-query/')({
	component: function TypedNaturalQueryRoute() {
		return getPage();
	},
	errorComponent: function TypedNaturalQueryError() {
		return getPage({ component: 'errorComponent' });
	},
	notFoundComponent: function TypedNaturalQueryNotFound() {
		return getPage({ component: 'notFoundComponent' });
	},
});
