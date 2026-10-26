import { createContext, type SourceAccessor } from "solid-js"
import type { Shader, Quality } from "./renderer"
import type { EarthTexture } from "./world/earth"
import { IssQuality } from "./world/iss"

type RenderingSettings = {
	shader: Shader,
	texture: EarthTexture,
	fov: number,
	quality: Quality,
	iss_quality: IssQuality
}

export type RenderingSettingsStore = {
	[K in keyof RenderingSettings]: {
		get: () => RenderingSettings[K],
		set: (value: RenderingSettings[K]) => void | Promise<void>
	}
}

export const RenderingSettingsCtx = createContext<SourceAccessor<RenderingSettingsStore | null>>()
