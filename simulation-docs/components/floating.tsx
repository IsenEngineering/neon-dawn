"use client";
import { useRef, useEffect, useState } from "react";

const IMAGES = [
  { src: "/docs/mini-trophee.png", alt: "Mini trophée", size: 258 },
  { src: "/docs/trophee.png", alt: "Trophée", size: 410 },
  { src: "/docs/pins.png", alt: "Pins", size: 306 },
];

export default function FloatingImages() {
	const containerRef = useRef<HTMLDivElement>(null);
	const [mouse, setMouse] = useState({ x: 0.5, y: 0.5 });
	const [isMobile, setIsMobile] = useState(false);
	useEffect(() => {
		const checkMobile = () => setIsMobile(window.innerWidth <= 768);
		checkMobile();
		window.addEventListener("resize", checkMobile);
		const onMove = (e: MouseEvent) => {
			const rect = containerRef.current?.getBoundingClientRect();
			if (!rect) return;
			setMouse({
				x: (e.clientX - rect.left) / rect.width,
				y: (e.clientY - rect.top) / rect.height,
			});
		};
		window.addEventListener("mousemove", onMove);
		return () => {
			window.removeEventListener("mousemove", onMove);
			window.removeEventListener("resize", checkMobile);
		};
	}, []);
	return <div
		ref={containerRef}
		style={{
			position: "relative",
			width: "100%",
			borderRadius: "16px",
		}}
	>
		{IMAGES.map((img, i) => {
			// Base positions spread across the container
			const baseX = isMobile
				? [0, 0.5, 0.95][i] : [0.1, 0.5, 0.75][i];
			const baseY = [0.2, 0.5, 0.9][i];

			// Direction & strength of repulsion based on cursor distance
			const dx = mouse.x - baseX;
			const dy = mouse.y - baseY;
			const dist = Math.hypot(dx, dy);
			const strength = Math.max(0, 1 - dist * 2.2); // only reacts when close
			const pushX = dist > 0.001 ? (-dx / dist) * strength * 80 : 0;
			const pushY = dist > 0.001 ? (-dy / dist) * strength * 60 : 0;

			return <img
				key={i}
				src={img.src}
				alt={img.alt}
				className="floating-img"
				style={{
					position: "absolute",
					width: img.size,
					height: img.size,
					objectFit: "cover",
					borderRadius: "12px",
					left: `${baseX * 100}%`,
					top: `${baseY * 100}%`,
					transform: `translate(-50%, -50%) translate(${pushX}px, ${pushY}px)`,
					transition: "transform 0.3s ease-out",
					boxShadow: "0 10px 30px rgba(0,0,0,0.5)",
					pointerEvents: "none",
				}}
			/>;
		})}
		<style>{`
			div:has(> .floating-img) {
				height: 420px
			}
			@media (max-width: 768px) {
				div:has(> .floating-img) {
					height: 720px;
				}
			}
			.floating-img {
				animation: floaty ${4 + "s"} ease-in-out infinite;
			}
			.floating-img:nth-child(1) { animation-duration: 4s; animation-delay: 0s; }
			.floating-img:nth-child(2) { animation-duration: 5s; animation-delay: 0.5s; }
			.floating-img:nth-child(3) { animation-duration: 4.5s; animation-delay: 1s; }
			@keyframes floaty {
				0%, 100% { margin-top: 0; }
				50% { margin-top: -18px; }
			}
		`}</style>
	</div>
}
