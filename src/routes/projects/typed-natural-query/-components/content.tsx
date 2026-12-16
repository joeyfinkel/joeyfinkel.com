import { Link } from '@tanstack/react-router';
import { CodeExample } from '@/components/code-example';
import { TechnologyLinks } from '@/components/technology-links';
import { examples } from '../-utils/examples';
import { TypedNaturalQueryPage } from '../-utils/page';

export function TypedNaturalQuery() {
	return (
		<TypedNaturalQueryPage
			category={
				<>
					<TechnologyLinks icons={['typescript']} />
					<span>Developer library</span>
				</>
			}
		>
			<section className="py-10" aria-labelledby="typed-query-example">
				<h2
					id="typed-query-example"
					className="text-2xl font-medium tracking-tight"
				>
					A query string with a checked result
				</h2>
				<p className="mt-4 text-sm leading-7 text-muted-foreground">
					Filter open parts, select the fields you need, and give missing titles
					a fallback. TypeScript infers the required parameters, narrows kind to
					backend, and knows the resulting title is a string.
				</p>
				<CodeExample
					title="Filter, project, and narrow"
					language="TypeScript"
					code={examples.query}
				/>
				<p className="text-sm leading-7 text-muted-foreground">
					Each stage updates the vocabulary available to the next. After a
					projection, subsequent stages use the selected fields and aliases.
					Keep expressions as literal strings so TypeScript can check them.
				</p>
			</section>
			<section
				className="border-t py-10"
				aria-labelledby="typed-query-pipelines"
			>
				<h2
					id="typed-query-pipelines"
					className="text-2xl font-medium tracking-tight"
				>
					Build once, run with different parameters
				</h2>
				<p className="mt-4 text-sm leading-7 text-muted-foreground">
					Immutable fluent stages offer the same model without a single query
					string. Prepare a pipeline, then choose its result with first, any,
					none, or all. Executions leave the source collection unchanged.
				</p>
				<CodeExample
					title="An immutable fluent pipeline"
					language="TypeScript"
					code={examples.pipeline}
				/>
				<p className="text-sm leading-7 text-muted-foreground">
					Named source registries and reusable schema-inferred definitions let
					you share query vocabularies. Sorting, grouping, and built-in
					aggregates work on the current stage’s shape. An optional React
					inspector shows executions, parameters, timing, and results.
				</p>
			</section>
			<section className="border-t py-10" aria-labelledby="typed-query-setup">
				<h2
					id="typed-query-setup"
					className="text-2xl font-medium tracking-tight"
				>
					Try it in a TypeScript project
				</h2>
				<CodeExample
					title="Install the core library"
					language="Shell"
					code={examples.install}
				/>
				<p className="text-sm leading-7 text-muted-foreground">
					Enable strict TypeScript checking to explore inferred types and editor
					completions. The core is framework-independent and runs queries over
					in-memory collections. This is an experimental library; correlated
					nesting, custom aggregates, and operator overrides remain planned
					work.
				</p>
				<Link
					to={
						new URL(
							'https://github.com/joeyfinkel/typed-natural-query/blob/main/packages/core/README.md',
						).href
					}
					className="mt-4 inline-block text-sm text-primary underline underline-offset-4"
				>
					Read the documentation and supported query grammar
				</Link>
			</section>
		</TypedNaturalQueryPage>
	);
}
