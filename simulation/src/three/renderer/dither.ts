import { dot, floor, fract, mix, pass, screenCoordinate, screenSize, step, texture, uniform, vec3 } from "three/tsl";
import { Camera, Color, DataTexture, NearestFilter, NoColorSpace, RenderPipeline, RepeatWrapping, RGBAFormat, Scene, WebGPURenderer } from "three/webgpu";

function makeBayerTexture(n = 8) {
	// recursive construction of the Bayer matrix
	let m: number[][] = [[0]];
	for (let size = 1; size < n; size *= 2) {
		const next: number[][] = Array.from({ length: size * 2 }, () => Array.from({ length: size * 2 }));
		for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
			const v = m[y][x] * 4;
			next[y][x] = v;
			next[y][x + size]      = v + 2;
			next[y + size][x] = v + 3;
			next[y + size][x + size] = v + 1;
		}
		m = next;
	}
	const data = new Uint8Array(n * n * 4);
	for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
		const t = Math.round(((m[y][x] + 0.5) / (n * n)) * 255);
		const i = (y * n + x) * 4;
		data[i] = data[i + 1] = data[i + 2] = t; data[i + 3] = 255;
	}
	const tex = new DataTexture(data, n, n, RGBAFormat);
	tex.magFilter = NearestFilter;
	tex.minFilter = NearestFilter;
	tex.wrapS = tex.wrapT = RepeatWrapping;
	tex.colorSpace = NoColorSpace; // raw threshold values
	tex.needsUpdate = true;
	return tex;
}

export default (renderer: WebGPURenderer, scene: Scene, camera: Camera): RenderPipeline => {
	const pipeline = new RenderPipeline(renderer)

	const scenePass = pass(scene, camera);
	const scenePassColor = scenePass.getTextureNode('output')

	const pixelSize = uniform(3);
	const levels    = uniform(3);
	const ink       = uniform(new Color('#000'));
	const paper     = uniform(new Color('#FFF'));
	const bayer     = makeBayerTexture(8);

	// Snap to a coarse pixel grid so each dither cell is `pixelSize` screen pixels
	const cell     = floor(screenCoordinate.xy.div(pixelSize));
	const cellUV   = cell.add(0.5).mul(pixelSize).div(screenSize); // sample scene at cell centre
	const lum      = dot(scenePassColor.sample(cellUV).rgb, vec3(0.299, 0.587, 0.114));

	// Threshold from the Bayer texture (repeat wrap => tiles every 8 cells)
	const threshold = texture(bayer, cell.add(0.5).div(8)).r;

	// Ordered dither with N quantisation levels
	const scaled = lum.mul(levels.sub(1));
	const dithered = floor(scaled).add(step(threshold, fract(scaled))).div(levels.sub(1));

	pipeline.outputNode = mix(ink, paper, dithered.clamp(0, 1));

	return pipeline
}
