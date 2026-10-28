import { dot, floor, fract, mix, pass, screenCoordinate, screenSize, step, texture, uniform, vec3 } from "three/tsl";
import { Camera, Color, DataTexture, NearestFilter, NoColorSpace, RenderPipeline, RepeatWrapping, RGBAFormat, Scene, WebGPURenderer } from "three/webgpu";
import { SATELLITE_LAYER } from "../layers";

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

	// Satellites are dithered too, so the main pass must see their layer
	camera.layers.enable(SATELLITE_LAYER);
	const scenePass = pass(scene, camera);
	const scenePassColor = scenePass.getTextureNode('output')

	// Satellites-only pass, used for their computed (lit) colour
	const satelliteCamera = camera.clone();
	satelliteCamera.layers.set(SATELLITE_LAYER);
	const satellitePass = pass(scene, satelliteCamera);
	const satelliteColorNode = satellitePass.getTextureNode('output');
	const satelliteDepthNode = satellitePass.getTextureNode('depth');
	const sceneDepthNode = scenePass.getTextureNode('depth');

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

	// Where a satellite is, its lit colour replaces the paper colour; the ink and dither pattern stay
	// The main pass already contains satellites, so a satellite is visible only if it is not behind the nearest surface
	const satellite = satelliteColorNode.sample(cellUV);
	const satelliteDepth = satelliteDepthNode.sample(cellUV).r;
	const sceneDepth = sceneDepthNode.sample(cellUV).r;
	const inFront = step(satelliteDepth, sceneDepth.add(1e-5));
	const paperColor = mix(paper, satellite.rgb, satellite.a.mul(inFront));
	pipeline.outputNode = mix(ink, paperColor, dithered.clamp(0, 1));

	// Keep the satellite camera in sync with the main camera before each frame
	const render = pipeline.render.bind(pipeline);
	pipeline.render = () => {
		camera.updateMatrixWorld();
		satelliteCamera.copy(camera);
		satelliteCamera.layers.set(SATELLITE_LAYER);
		render();
	};

	return pipeline
}
