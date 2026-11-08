//! Orbite de référence décrite par des équations implicites `f(x, y, z) = 0`.
//!
//! Une orbite est une courbe, donc l'**intersection** d'une ou plusieurs surfaces
//! (par exemple une sphère et un plan pour un cercle). Pour chaque surface on mesure
//! la distance approchée du point à la surface `|f(p)| / ‖∇f(p)‖` (exacte pour un plan,
//! excellente près de la surface pour les autres), exprimée en unités de la scène.
//! Le résidu de l'orbite est la somme des carrés de ces distances.

use super::vec3::{dot, norm, sub};
use crate::satellites::Vector3;
use std::{fmt, sync::Arc};

type Scalar = Arc<dyn Fn(Vector3) -> f64 + Send + Sync>;
type Gradient = Arc<dyn Fn(Vector3) -> Vector3 + Send + Sync>;

/// Surface implicite `f(p) = 0`.
#[derive(Clone)]
pub struct Surface {
    f: Scalar,
    grad: Option<Gradient>,
}

impl Surface {
    /// Surface définie par `f` seule. Le gradient est estimé par différences centrées.
    pub fn new(f: impl Fn(Vector3) -> f64 + Send + Sync + 'static) -> Self {
        Self {
            f: Arc::new(f),
            grad: None,
        }
    }

    /// Surface avec son gradient analytique (plus rapide et plus précis).
    pub fn with_gradient(
        f: impl Fn(Vector3) -> f64 + Send + Sync + 'static,
        grad: impl Fn(Vector3) -> Vector3 + Send + Sync + 'static,
    ) -> Self {
        Self {
            f: Arc::new(f),
            grad: Some(Arc::new(grad)),
        }
    }

    /// Sphère `‖p − center‖² − radius² = 0`.
    pub fn sphere(center: Vector3, radius: f64) -> Self {
        Self::with_gradient(
            move |p| {
                let d = sub(p, center);
                dot(d, d) - radius * radius
            },
            move |p| {
                let d = sub(p, center);
                [2.0 * d[0], 2.0 * d[1], 2.0 * d[2]]
            },
        )
    }

    /// Plan passant par `point`, de normale `normal`.
    pub fn plane(normal: Vector3, point: Vector3) -> Self {
        Self::with_gradient(move |p| dot(normal, sub(p, point)), move |_| normal)
    }

    /// Carré de la distance approchée de `p` à la surface.
    pub fn distance2(&self, p: Vector3) -> f64 {
        let value = (self.f)(p);
        let g = match &self.grad {
            Some(grad) => grad(p),
            None => self.numeric_gradient(p),
        };
        let g2 = dot(g, g);
        if g2 < 1e-24 {
            // Gradient nul (point singulier) : on retombe sur la valeur brute.
            value * value
        } else {
            value * value / g2
        }
    }

    fn numeric_gradient(&self, p: Vector3) -> Vector3 {
        let h = 1e-6 * norm(p).max(1.0);
        let mut g = [0.0; 3];
        for (i, gi) in g.iter_mut().enumerate() {
            let mut hi = p;
            let mut lo = p;
            hi[i] += h;
            lo[i] -= h;
            *gi = ((self.f)(hi) - (self.f)(lo)) / (2.0 * h);
        }
        g
    }
}

/// Courbe de référence : intersection de plusieurs surfaces.
///
/// Une liste vide décrit « tout l'espace » (résidu toujours nul) : à éviter.
#[derive(Clone)]
pub struct OrbitCurve {
    surfaces: Vec<Surface>,
}

impl fmt::Debug for OrbitCurve {
    fn fmt(&self, f: &mut fmt::Formatter<'_>) -> fmt::Result {
        write!(f, "OrbitCurve({} surfaces)", self.surfaces.len())
    }
}

impl OrbitCurve {
    pub fn new(surfaces: Vec<Surface>) -> Self {
        Self { surfaces }
    }

    /// Orbite de l'ISS : cercle de rayon `radius` dans le plan XY, centré sur la Terre.
    pub fn circle_xy(radius: f64) -> Self {
        Self::new(vec![
            Surface::sphere([0.0; 3], radius),
            Surface::plane([0.0, 0.0, 1.0], [0.0; 3]),
        ])
    }

    /// Carré de la distance (en unités de la scène) de `p` à la courbe.
    pub fn residual2(&self, p: Vector3) -> f64 {
        self.surfaces.iter().map(|s| s.distance2(p)).sum()
    }
}
