import { Euler, Matrix4, Quaternion, Vector3 } from "three/webgpu";

const _m = new Matrix4()
const _e = new Euler()
const _q = new Quaternion()
const _scale = new Vector3(0.005, 0.005, 0.005) // le scale perdu du satellite.glb !

export const matrixFromPosition = (position: Vector3, rotation: Vector3, out: Matrix4) => {
    _e.setFromVector3(rotation)
    _q.setFromEuler(_e)
    out.compose(position, _q, _scale)
    return out
}
