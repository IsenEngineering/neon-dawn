use super::{EARTH_RADIUS, LASER_RANGE};
use crate::satellites::Vector3;

/// Distance along the ray to the nearest intersection with the sphere, within range
pub(super) fn ray_sphere(
    origin: Vector3,
    dir: Vector3,
    center: Vector3,
    radius: f64,
) -> Option<f64> {
    let oc = sub(origin, center);
    let b = dot(oc, dir);
    let c = dot(oc, oc) - radius * radius;
    let disc = b * b - c;
    if disc < 0.0 {
        return None;
    }
    let root = disc.sqrt();
    let t = [-b - root, -b + root].into_iter().find(|t| *t >= 0.0)?;
    (t <= LASER_RANGE).then_some(t)
}

/// Lat/lng in degrees from a point in Earth's local frame, matching three.js SphereGeometry UVs
pub(super) fn lat_lng(local: Vector3) -> (f64, f64) {
    let [x, y, z] = scale(local, 1.0 / EARTH_RADIUS);
    let lat = y.clamp(-1.0, 1.0).asin().to_degrees();
    let lng = z.atan2(-x).to_degrees().rem_euclid(360.0) - 180.0;
    (lat, lng)
}

// Matches three.js Euler order 'XYZ' (matrix = Rx * Ry * Rz)
pub(super) fn rotate_euler_xyz(v: Vector3, [rx, ry, rz]: Vector3) -> Vector3 {
    rotate_x(rotate_y(rotate_z(v, rz), ry), rx)
}

pub(super) fn rotate_x([x, y, z]: Vector3, a: f64) -> Vector3 {
    let (s, c) = a.sin_cos();
    [x, c * y - s * z, s * y + c * z]
}

pub(super) fn rotate_y([x, y, z]: Vector3, a: f64) -> Vector3 {
    let (s, c) = a.sin_cos();
    [c * x + s * z, y, -s * x + c * z]
}

pub(super) fn rotate_z([x, y, z]: Vector3, a: f64) -> Vector3 {
    let (s, c) = a.sin_cos();
    [c * x - s * y, s * x + c * y, z]
}

pub(super) fn add(a: Vector3, b: Vector3) -> Vector3 {
    [a[0] + b[0], a[1] + b[1], a[2] + b[2]]
}

pub(super) fn sub(a: Vector3, b: Vector3) -> Vector3 {
    [a[0] - b[0], a[1] - b[1], a[2] - b[2]]
}

pub(super) fn scale(v: Vector3, s: f64) -> Vector3 {
    [v[0] * s, v[1] * s, v[2] * s]
}

pub(super) fn dot(a: Vector3, b: Vector3) -> f64 {
    a[0] * b[0] + a[1] * b[1] + a[2] * b[2]
}

pub(super) fn normalize(v: Vector3) -> Vector3 {
    scale(v, 1.0 / dot(v, v).sqrt())
}
