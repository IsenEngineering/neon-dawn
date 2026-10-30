'use client';

import type { ButtonHTMLAttributes, InputHTMLAttributes, ReactNode } from 'react';
import { cn } from '@/lib/cn';

type Variant = 'primary' | 'secondary' | 'danger' | 'ghost';

const VARIANTS: Record<Variant, string> = {
	primary: 'bg-fd-primary text-fd-primary-foreground hover:opacity-90',
	secondary: 'bg-fd-secondary text-fd-secondary-foreground border border-fd-border hover:bg-fd-accent',
	danger: 'bg-red-600 text-white hover:bg-red-500',
	ghost: 'text-fd-muted-foreground hover:bg-fd-accent hover:text-fd-accent-foreground',
};

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
	variant?: Variant;
	size?: 'sm' | 'md';
}

export function Button({ variant = 'secondary', size = 'md', className, type = 'button', ...props }: ButtonProps) {
	return (
		<button
			type={type}
			className={cn(
				'inline-flex items-center justify-center gap-1.5 rounded-md font-medium transition-colors',
				'disabled:opacity-50 disabled:pointer-events-none focus-visible:outline-2 focus-visible:outline-fd-ring',
				size === 'sm' ? 'px-2 py-1 text-xs' : 'px-3 py-1.5 text-sm',
				VARIANTS[variant],
				className,
			)}
			{...props}
		/>
	);
}

export function Input({ className, ...props }: InputHTMLAttributes<HTMLInputElement>) {
	return (
		<input
			className={cn(
				'w-full rounded-md border border-fd-border bg-fd-background px-2.5 py-1.5 text-sm',
				'placeholder:text-fd-muted-foreground focus-visible:outline-2 focus-visible:outline-fd-ring',
				className,
			)}
			{...props}
		/>
	);
}

export function Field({ label, hint, error, children }: { label: string; hint?: ReactNode; error?: string | null; children: ReactNode }) {
	return (
		<label className="flex flex-col gap-1 text-sm">
			<span className="font-medium">{label}</span>
			{children}
			{error ? (
				<span className="text-xs text-red-400">{error}</span>
			) : hint ? (
				<span className="text-xs text-fd-muted-foreground">{hint}</span>
			) : null}
		</label>
	);
}

export function Panel({
	title,
	icon,
	actions,
	children,
	className,
}: {
	title?: ReactNode;
	icon?: ReactNode;
	actions?: ReactNode;
	children: ReactNode;
	className?: string;
}) {
	return (
		<section className={cn('rounded-xl border border-fd-border bg-fd-card text-fd-card-foreground', className)}>
			{(title || actions) && (
				<header className="flex items-center justify-between gap-2 border-b border-fd-border px-4 py-2.5">
					<h2 className="flex items-center gap-2 text-sm font-semibold">
						{icon}
						{title}
					</h2>
					{actions}
				</header>
			)}
			<div className="p-4">{children}</div>
		</section>
	);
}

export function ColorDot({ color, size = 12, className }: { color: string; size?: number; className?: string }) {
	return (
		<span
			className={cn('inline-block shrink-0 rounded-full border border-white/20', className)}
			style={{ width: size, height: size, backgroundColor: color, boxShadow: `0 0 ${size}px ${color}88` }}
		/>
	);
}
