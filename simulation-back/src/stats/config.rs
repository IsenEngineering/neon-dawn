//! Paramètres du module de statistiques et précisions des critères d'objectifs.
//!
//! Les critères sont écrits « par invariants » : on teste qu'une quantité est constante
//! (coefficient de variation `σ/μ`), jamais qu'elle vaut une valeur absolue — sauf la
//! distance cible (0x07) et le résidu d'orbite (0x0B) qui sont des distances de la scène.

use super::{bucket::MAX_WINDOW, orbit::OrbitCurve};
use crate::satellites::Vector3;

/// Rayon de la Terre (unités de la scène).
pub const EARTH_RADIUS: f64 = 1.0;
/// Rayon de l'orbite de l'ISS (unités de la scène).
pub const ISS_RADIUS: f64 = 5.0;

#[derive(Clone, Debug)]
pub struct Config {
    /// Centre de l'orbite : les positions sont centrées avant d'être accumulées.
    pub center: Vector3,
    /// Un échantillon conservé au plus toutes les `decimation` secondes et par satellite.
    pub decimation: f64,
    /// Période d'évaluation du worker (secondes).
    pub tick: f64,
    /// Capacité du canal vers le worker. Plein : les échantillons sont abandonnés.
    pub channel_capacity: usize,
    /// Un satellite muet depuis plus de `idle_ttl` secondes est oublié.
    pub idle_ttl: f64,

    /// Part minimale de buckets conformes dans la fenêtre (hystérésis).
    pub conform_ratio: f64,
    /// Nombre minimal d'échantillons de position dans un bucket pour qu'il compte.
    pub min_samples: u32,
    /// Nombre minimal d'échantillons de vitesse dans un bucket pour qu'il compte.
    pub min_velocity_samples: u32,
    /// Écart temporel minimal (s) entre les deux positions d'une différence finie.
    /// Les horodatages sont ceux du serveur (donc bruités par le réseau) : un écart de
    /// quelques centaines de ms garde l'erreur relative sur `v` sous quelques %.
    pub v_baseline: f64,
    /// Au-delà de cet écart (s) entre deux échantillons, on n'en déduit ni `v` ni `h`.
    pub max_gap: f64,
    /// Au-delà de cette vitesse (unités/s), le déplacement est un téléport : rejeté pour
    /// `v`, `h` et l'angle balayé, mais conservé pour `r²`.
    pub max_speed: f64,
    /// Rayon minimal d'une trajectoire « autour de la Terre » (elle ne doit pas la traverser).
    pub min_radius: f64,

    pub circle: CircleSpec,
    pub distance: DistanceSpec,
    pub ellipse: EllipseSpec,
    pub orbit: OrbitSpec,
}

/// 0x04 — trajectoire circulaire autour de la Terre.
///
/// Un bucket est conforme si, sur la seconde : `r²`, `v²` et `‖h‖` sont constants
/// (dans le bucket **et** par rapport à la médiane de la fenêtre), la direction de
/// `h` est fixe, les positions brutes sont assez nombreuses, régulières et rapprochées.
#[derive(Clone, Debug)]
pub struct CircleSpec {
    /// Durée de la fenêtre (secondes, 10 à 60).
    pub window: usize,
    /// Positions brutes minimales par seconde (100 positions / 10 s).
    pub min_raw_per_s: f64,
    /// Plus grand intervalle toléré entre deux positions brutes (régularité), en s.
    pub max_raw_gap: f64,
    /// Plus grande distance tolérée entre deux positions brutes consécutives.
    pub max_step: f64,
    /// Tolérance sur le CV de `r²` (≈ 2× l'écart-type relatif du rayon).
    pub tol_r2_cv: f64,
    /// Tolérance sur le CV de `v²` (large : l'horodatage serveur est bruité).
    pub tol_v2_cv: f64,
    /// Tolérance sur le CV de `‖h‖`.
    pub tol_h_cv: f64,
    /// Cosinus minimal entre deux directions de `h` (0.999 ≈ 2.5°).
    pub min_dir_cos: f64,
    /// Vitesse angulaire moyenne minimale (rad/s) : « il tourne vraiment ».
    /// La moitié de celle de l'ISS (0.01 rad/s) par défaut.
    pub min_sweep_rate: f64,
}

/// 0x07 — satellite à une distance donnée du centre.
#[derive(Clone, Debug)]
pub struct DistanceSpec {
    pub window: usize,
    pub target: f64,
    /// Tolérance absolue sur la distance (unités de la scène), appliquée à chaque échantillon.
    pub tolerance: f64,
}

/// 0x08 — trajectoire elliptique à vitesse non constante.
///
/// Un bucket est conforme s'il est plan (direction de `h` fixe) et, si demandé, respecte
/// la loi des aires. Sur la fenêtre il faut en plus : au moins `min_turns` tours,
/// `r_max / r_min ≥ min_radius_ratio` et une vitesse qui varie réellement.
#[derive(Clone, Debug)]
pub struct EllipseSpec {
    pub window: usize,
    /// `r_max / r_min` minimal (1.5 selon l'énoncé).
    pub min_radius_ratio: f64,
    /// `v²_max / v²_min` minimal entre les moyennes par seconde (1.3 ⇒ `v` varie d'au moins ~14 %).
    pub min_v2_ratio: f64,
    /// Nombre de tours complets minimal dans la fenêtre (angle balayé / 2π).
    pub min_turns: f64,
    pub min_dir_cos: f64,
    /// `Some(tol)` impose en plus `‖h‖` constant (loi des aires, Kepler strict).
    /// `None` (défaut) accepte toute ellipse plane parcourue dans un seul sens,
    /// y compris celle de l'énoncé (pas angulaire constant autour du foyer), qui ne
    /// respecte pas la loi des aires.
    pub loi_des_aires: Option<f64>,
}

/// 0x0B — satellite sur une orbite donnée.
#[derive(Clone, Debug)]
pub struct OrbitSpec {
    pub window: usize,
    pub curve: OrbitCurve,
    /// Écart maximal à la courbe (unités de la scène), appliqué à chaque échantillon.
    pub tolerance: f64,
    /// Vitesse angulaire moyenne minimale (rad/s) : il faut parcourir l'orbite.
    pub min_sweep_rate: f64,
}

impl Default for Config {
    fn default() -> Self {
        Self {
            center: [0.0; 3],
            decimation: 0.1,
            tick: 1.0,
            channel_capacity: 4096,
            idle_ttl: 300.0,

            conform_ratio: 0.9,
            min_samples: 3,
            min_velocity_samples: 2,
            v_baseline: 0.2,
            max_gap: 1.0,
            max_speed: 10.0,
            min_radius: EARTH_RADIUS,

            circle: CircleSpec {
                window: 10,
                min_raw_per_s: 10.0,
                max_raw_gap: 0.5,
                max_step: 0.125,
                tol_r2_cv: 0.01,
                tol_v2_cv: 0.2,
                tol_h_cv: 0.1,
                min_dir_cos: 0.999,
                min_sweep_rate: 0.005,
            },
            distance: DistanceSpec {
                window: 10,
                target: ISS_RADIUS,
                tolerance: 0.1,
            },
            ellipse: EllipseSpec {
                window: 60,
                min_radius_ratio: 1.5,
                min_v2_ratio: 1.3,
                min_turns: 1.0,
                min_dir_cos: 0.999,
                loi_des_aires: None,
            },
            orbit: OrbitSpec {
                window: 60,
                curve: OrbitCurve::circle_xy(ISS_RADIUS),
                tolerance: 0.1,
                min_sweep_rate: 0.005,
            },
        }
    }
}

impl Config {
    /// Fenêtre effective : bornée par la taille de l'anneau de buckets.
    pub fn clamp_window(window: usize) -> usize {
        window.clamp(1, MAX_WINDOW)
    }
}
