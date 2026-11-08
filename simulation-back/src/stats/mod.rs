//! Statistiques de trajectoire pour la validation automatique des objectifs.
//!
//! ```text
//! update_transform ─ StatsHandle::push ─► décimation (≥ 100 ms / satellite)
//!                                              │ try_send (abandon si plein)
//!                                              ▼
//!                                   worker : Engine::ingest ─► buckets par seconde
//!                                   chaque seconde : evaluate ─► ChallengeProgress
//! ```
//!
//! | Objectif | Critère | Fenêtre |
//! |---|---|---|
//! | 0x04 trajectoire circulaire | `r²`, `v²`, `‖h‖` constants, `h` de direction fixe, ≥ 10 positions/s, pas ≤ 0.125, régularité, rotation | 10 s |
//! | 0x07 distance donnée | chaque échantillon à `target ± 0.1` du centre | 10 s |
//! | 0x08 ellipse à vitesse variable | plan, ≥ 1 tour, `r_max/r_min ≥ 1.5`, `v²` variable | 60 s |
//! | 0x0B même orbite qu'une équation | écart à la courbe ≤ tolérance, orbite parcourue | 60 s |
//!
//! Branchement : [`spawn`] est appelé dans `main` (le handle vit dans `Etat::stats`),
//! [`StatsHandle::push`] dans `operations::satellites::{controller, controllers}` quand une
//! position est fournie, [`StatsHandle::forget`] dans `operations::satellites::delete`.
//! Toutes les précisions de critères sont dans [`config`].

// L'API publique est plus large que ce qui est utilisé par l'application.
#![allow(dead_code, unused_imports)]

mod bucket;
mod config;
mod evaluate;
mod handle;
mod orbit;
mod vec3;
mod worker;

pub use bucket::{Bucket, MAX_WINDOW, RING, SatStats, Window};
pub use config::{CircleSpec, Config, DistanceSpec, EllipseSpec, OrbitSpec};
pub use evaluate::{
    CIRCLE, DISTANCE, ELLIPSE, OBJECTIVES_MASK, ORBIT, Report, bit, evaluate_all, evaluate_circle,
    evaluate_distance, evaluate_ellipse, evaluate_orbit,
};
pub use handle::{RawInfo, Sample, StatsHandle};
pub use orbit::{OrbitCurve, Surface};
pub use worker::{Engine, spawn};
