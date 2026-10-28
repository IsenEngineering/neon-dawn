import { CanvasTexture, Mesh, MeshBasicMaterial, SphereGeometry, SRGBColorSpace, Texture } from "three/webgpu"
import { download } from "~/three/loading"

export type EarthTexture = "svg" | "webp"

const WATER_COLOR = 0x123FA2
const SVG_SIZE = { width: 4039 * 2, height: 2664 * 2 }

const load_webp = async () => {
	const bytes = await download("/textures/world.webp")
	const world_map = new Texture(await createImageBitmap(new Blob([bytes], { type: "image/webp" })))
	world_map.colorSpace = SRGBColorSpace
	world_map.needsUpdate = true
	return world_map
}

// svg for more details; deferred loading since the image decodes asynchronously
const apply_svg = (material: MeshBasicMaterial) => new Promise<void>((resolve, reject) => {
	const img = new Image()

	const fallback = () => load_webp().then(world_map => {
		material.map = world_map
		resolve()
	}, reject)
	img.onabort = fallback
	img.oncancel = fallback
	img.onerror = fallback
	img.oninvalid = fallback
	download('/textures/world.svg').then(bytes => {
		img.src = URL.createObjectURL(new Blob([bytes], { type: "image/svg+xml" }))
	}, fallback)
	img.onload = () => {
		URL.revokeObjectURL(img.src)
		const canvas = document.createElement('canvas')
		canvas.width = SVG_SIZE.width
		canvas.height = SVG_SIZE.height
		const ctx = canvas.getContext('2d')
		if (!ctx) return fallback()

		ctx.drawImage(img, 0, 0, canvas.width, canvas.height)
		const world_map = new CanvasTexture(canvas)
		world_map.colorSpace = SRGBColorSpace

		material.map = world_map
		material.needsUpdate = true
		resolve()
	}
})

const apply_texture = async (material: MeshBasicMaterial, texture: EarthTexture) => {
	if (texture === "webp") material.map = await load_webp()
	else await apply_svg(material)
}

export default async () => {
	let texture = (localStorage.getItem("earth_texture") as EarthTexture | null) || "webp"

	const dirt_material = new MeshBasicMaterial({
		color: 0xFFFFFF,
		transparent: true,
		toneMapped: false,
		premultipliedAlpha: false,
		reflectivity: 0
	})
	await apply_texture(dirt_material, texture)

	const dirt = new Mesh(new SphereGeometry(1, 64, 32), dirt_material)
	dirt.renderOrder = 99

	const ocean = new Mesh(
		new SphereGeometry(0.999, 32, 16),
		new MeshBasicMaterial({ color: WATER_COLOR, reflectivity: 1 })
	)
	dirt.add(ocean)

	return {
		earth: dirt,
		texture: {
			get: () => texture,
			set: async (next: EarthTexture) => {
				texture = next
				localStorage.setItem('earth_texture', next)
				await apply_texture(dirt_material, next)
			}
		}
	}
}
