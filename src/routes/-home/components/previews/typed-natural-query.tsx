import { ArrowDownIcon } from 'lucide-react';

export function TypedNaturalQueryPreview() {
	return (
		<div
			role="img"
			aria-label="A checked query selects open parts and infers their id and kind result fields."
			className="flex size-full flex-col justify-center gap-3 p-4 font-mono text-[11px] leading-5"
		>
			<div className="rounded-md border bg-background px-3 py-3">
				<span className="text-muted-foreground">query(</span>
				<span className="text-primary">'where open select id, kind'</span>
				<span className="text-muted-foreground">)</span>
			</div>
			<ArrowDownIcon
				className="mx-auto size-3.5 text-muted-foreground"
				aria-hidden="true"
			/>
			<div className="rounded-md border bg-background px-3 py-3">
				<p className="mb-1 font-sans text-[10px] text-muted-foreground">
					Inferred result
				</p>
				<p>{'{ id: number;'}</p>
				<p className="pl-3">
					kind: <span className="text-primary">'web' | 'backend'</span>
					{' }[]'}
				</p>
			</div>
		</div>
	);
}
