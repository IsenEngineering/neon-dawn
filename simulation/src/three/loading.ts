import { createSignal } from "solid-js"

type Download = { loaded: number, total: number, done: boolean }

const [downloads, setDownloads] = createSignal<Record<string, Download>>({})

const update = (url: string, patch: Partial<Download>) =>
	setDownloads(prev => ({ ...prev, [url]: { ...prev[url], ...patch } }))

/**
 * Overall download progress in [0, 1], or `undefined` when it can't be measured
 * (no downloads started yet, or a response without a reliable size).
 */
export const loading_progress = (): number | undefined => {
	const files = Object.values(downloads())
	if (files.length === 0) return undefined
	if (files.some(f => !f.done && f.total === 0)) return undefined

	const loaded = files.reduce((sum, f) => sum + f.loaded, 0)
	const total = files.reduce((sum, f) => sum + f.total, 0)
	return total === 0 ? undefined : Math.min(loaded / total, 1)
}

/**
 * Fetch a file while reporting its progress to `loading_progress`.
 * Progress is only measurable when the response is not compressed, since
 * `Content-Length` then matches the bytes read from the body.
 */
export const download = async (url: string): Promise<ArrayBuffer> => {
	update(url, { loaded: 0, total: 0, done: false })

	const response = await fetch(url)
	if (!response.ok || !response.body) throw new Error(`Failed to load ${url}: ${response.status}`)

	const compressed = !!response.headers.get("content-encoding")
	const declared = Number(response.headers.get("content-length")) || 0
	update(url, { total: compressed ? 0 : declared })

	const reader = response.body.getReader()
	const chunks: Uint8Array[] = []
	let loaded = 0
	for (;;) {
		const { done, value } = await reader.read()
		if (done) break
		chunks.push(value)
		loaded += value.byteLength
		update(url, { loaded })
	}

	const bytes = new Uint8Array(loaded)
	let offset = 0
	for (const chunk of chunks) {
		bytes.set(chunk, offset)
		offset += chunk.byteLength
	}

	update(url, { loaded, total: compressed ? loaded : declared, done: true })
	return bytes.buffer
}
