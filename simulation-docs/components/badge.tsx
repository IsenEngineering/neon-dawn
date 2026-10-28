interface BadgeProps {
	children: React.ReactNode,
	className?: string;
}

export default function Badge({ children, className }: BadgeProps) {
	return <span className={[className, "font-bold px-1 py-0.5 rounded-full text-xs uppercase"].filter(Boolean).join(' ')} >
		{children}
	</span>
}

export const BadgeAuto = () => <Badge className="bg-red-500 text-white">auto</Badge>
export const BadgeManual = () => <Badge className="bg-purple-500 text-white">manual</Badge>
