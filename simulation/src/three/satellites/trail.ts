import { BufferAttribute, BufferGeometry, Color, DynamicDrawUsage, Group, Line, LineBasicMaterial, Vector3 } from "three/webgpu"
import { SATELLITE_LAYER } from "../layers"

const INITIAL_CAPACITY = 256 // points
const MAX_POINTS = 10_000 // au-delà, la moitié des points les plus anciens est supprimée

/**
 * Historique des positions d'un satellite, uniquement en mémoire (perdu au rechargement).
 * Les points sont stockés dans un Float32Array partagé avec l'attribut de la géométrie,
 * ce qui évite toute copie à chaque mise à jour : seul le dernier point est écrit.
 */
export class Trail {
	private data = new Float32Array(INITIAL_CAPACITY * 3)
	private count = 0
	private attribute: BufferAttribute | null = null
	private line: Line<BufferGeometry, LineBasicMaterial> | null = null
	private parent: Group
	private color: Color

	constructor(parent: Group, color: Color) {
		this.parent = parent
		this.color = color.clone()
	}

	push(p: Vector3) {
		const d = this.data
		if (this.count > 0) {
			const o = (this.count - 1) * 3
			if (d[o] === p.x && d[o + 1] === p.y && d[o + 2] === p.z) return
		}

		if (this.count === MAX_POINTS) this.trim()
		else if (this.count * 3 === d.length) this.grow()

		const i = this.count * 3
		this.data[i] = p.x
		this.data[i + 1] = p.y
		this.data[i + 2] = p.z
		this.count++

		if (this.line && this.attribute) {
			this.line.geometry.setDrawRange(0, this.count)
			this.attribute.needsUpdate = true
		}
	}

	show() {
		if (!this.line) {
			this.line = new Line(new BufferGeometry(), new LineBasicMaterial({ color: this.color }))
			this.line.frustumCulled = false
			this.line.layers.set(SATELLITE_LAYER)
			this.bind(this.line.geometry)
		}

		this.line.geometry.setDrawRange(0, this.count)
		this.parent.add(this.line)
	}

	set_color(color: Color) {
		this.color.copy(color)
		this.line?.material.color.copy(color)
	}

	hide() {
		if (!this.line) return

		this.parent.remove(this.line)
		this.line.geometry.dispose()
		this.line.material.dispose()
		this.line = null
		this.attribute = null
	}

	/** Supprime la moitié la plus ancienne des points en décalant le reste au début du buffer. */
	private trim() {
		const removed = Math.floor(MAX_POINTS / 2)
		this.data.copyWithin(0, removed * 3, this.count * 3)
		this.count -= removed
	}

	private grow() {
		const data = new Float32Array(Math.min(this.data.length * 2, MAX_POINTS * 3))
		data.set(this.data)
		this.data = data

		if (this.line) this.bind(this.line.geometry)
	}

	private bind(geometry: BufferGeometry) {
		this.attribute = new BufferAttribute(this.data, 3).setUsage(DynamicDrawUsage)
		geometry.setAttribute('position', this.attribute)
	}
}
