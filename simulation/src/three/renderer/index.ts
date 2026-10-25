import { NeutralToneMapping, PerspectiveCamera, Scene, WebGPURenderer, type Camera, type RenderPipeline } from "three/webgpu";

export type Shader = 'dither' | 'bloom'
export type Quality = 1 | 2 | 3

const create_pipeline = async (shader: Shader, renderer: WebGPURenderer, scene: Scene, camera: Camera): Promise<RenderPipeline> => {
	const { default: create } = shader === "bloom"
		? await import("./bloom")
		: await import("./dither")
	return create(renderer, scene, camera)
}

const initial_quality = (): Quality => {
	const stored = localStorage.getItem('quality')
	if (stored && '123'.includes(stored)) return parseInt(stored) as Quality
	return Math.min(window.devicePixelRatio, 2) as Quality
}

const initial_shader = (): Shader =>
	localStorage.getItem('shader') as Shader | null ?? (Math.random() > 0.1 ? 'bloom' : 'dither')

export default async (scene: Scene, camera: PerspectiveCamera) => {
	const renderer = new WebGPURenderer({ antialias: true, alpha: true })
	renderer.toneMapping = NeutralToneMapping

	let quality = initial_quality()
	renderer.setPixelRatio(quality)
	renderer.setSize(window.innerWidth, window.innerHeight)

	let shader = initial_shader()
	let pipeline = await create_pipeline(shader, renderer, scene, camera)

	return {
		renderer,
		pipeline: () => pipeline,
		quality: {
			get: () => quality,
			set: (q: Quality) => {
				quality = q
				localStorage.setItem('quality', q.toString())
				renderer.setPixelRatio(q)
			}
		},
		shader: {
			get: () => shader,
			set: async (next: Shader) => {
				shader = next
				localStorage.setItem('shader', next)
				pipeline = await create_pipeline(next, renderer, scene, camera)
			}
		}
	}
}
