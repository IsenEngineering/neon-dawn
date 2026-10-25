import { CanvasTexture, Mesh, MeshBasicMaterial, SphereGeometry, SRGBColorSpace, TextureLoader } from "three/webgpu"

const WATER_COLOR = 0x123FA2

const earth_webp_texture = async () => {
	const loader = new TextureLoader()

	const world_map = await loader.loadAsync("/textures/world.webp")
	world_map.colorSpace = SRGBColorSpace

	world_map.needsUpdate = true

	return world_map
}

const earth_svg_texture = (dirt_material: MeshBasicMaterial) => {
	// svg for more details
	const img = new Image()
	img.src = '/textures/world.svg'

	const fallback = async () => dirt_material.map = await earth_webp_texture()
	img.onabort = fallback
	img.oncancel = fallback
	img.onerror = fallback
	img.oninvalid = fallback
	img.onload = () => {
		const canvas = document.createElement('canvas')
		canvas.width = 4039 * 2
		canvas.height = 2664 * 2
		const ctx = canvas.getContext('2d');
		if (!ctx) return fallback()

		ctx.drawImage(img, 0, 0, canvas.width, canvas.height)
		const world_map = new CanvasTexture(canvas)
		world_map.colorSpace = SRGBColorSpace

		dirt_material.map = world_map
		dirt_material.needsUpdate = true
	}
}

export default async () => {
	let texture: "svg" | "webp" = localStorage.getItem("earth_texture") as null | "svg" | "webp" || "webp"
	const dirt_geometry = new SphereGeometry(1, 64, 32);
	const dirt_material = new MeshBasicMaterial({
		color: 0xFFFFFF,
		transparent: true,
		toneMapped: false,
		premultipliedAlpha: false,
		reflectivity: 0
	});

	if (texture === "webp") dirt_material.map = await earth_webp_texture()
	else if (texture === "svg") earth_svg_texture(dirt_material) // deferred loading... change to async if you find a way

	const ocean_geometry = new SphereGeometry(0.999, 32, 16);
	const ocean_material = new MeshBasicMaterial({
		color: WATER_COLOR,
		reflectivity: 1,
	});

	const dirt = new Mesh(dirt_geometry, dirt_material);
	dirt.renderOrder = 99
	const ocean = new Mesh(ocean_geometry, ocean_material)
	dirt.add(ocean)
	return {
		earth: dirt,
		texture: {
			get: () => texture,
			set: async (t: 'svg' | 'webp') => {
				texture = t
				localStorage.setItem('earth_texture', texture)
				if (texture === "webp") dirt_material.map = await earth_webp_texture()
				else if (texture === "svg") earth_svg_texture(dirt_material)
			}
		}
	}
}
