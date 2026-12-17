import { Link } from '@tanstack/react-router';
import type { projects } from '../../utils/projects';
import { MaterialUiHelperPreview } from '../previews/material-ui-helper';
import { PaneDeckPreview } from '../previews/panedeck';

const sketches = {
	panedeck: PaneDeckPreview,
	'material-ui-helper': MaterialUiHelperPreview,
};

export function ProjectCard({
	project,
}: {
	project: (typeof projects)[number];
}) {
	return (
		<li className="project-card">
			<Thumbnail project={project} />
			<div className="project-card-copy">
				<span className="personal-number" aria-hidden="true">
					{project.number}
				</span>
				<div>
					<h3>
						<Link
							to={new URL(project.href).href}
							reloadDocument
							className="personal-project-name"
						>
							{project.name}
						</Link>
					</h3>
					<p>{project.description}</p>
				</div>
			</div>
		</li>
	);
}

function Thumbnail({ project }: { project: (typeof projects)[number] }) {
	if (project.preview === 'image') {
		return (
			<div className="project-card-thumb" aria-hidden="true">
				<img src={project.image} alt="" />
			</div>
		);
	}

	if (project.preview === 'sketch') {
		const Preview = sketches[project.slug];

		return (
			<div className="project-card-thumb" aria-hidden="true">
				<Preview />
			</div>
		);
	}

	return (
		<div className="project-card-thumb" aria-hidden="true">
			<div className="project-card-unfurl">
				<img src={project.icon} alt="" width={40} height={40} />
				<p className="project-card-domain">{project.domain}</p>
				<p className="project-card-share-title">{project.shareTitle}</p>
				<p>{project.shareDescription}</p>
			</div>
		</div>
	);
}
