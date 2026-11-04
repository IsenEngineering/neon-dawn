//! Évaluation des objectifs sur une fenêtre de buckets.
//!
//! Principe commun : chaque seconde de la fenêtre est un bucket qui est **conforme** ou non.
//! L'objectif est atteint si au moins `Config::conform_ratio` (90 %) des secondes sont
//! conformes : un paquet perdu ou un téléport isolé ne fait pas échouer la mesure.
//!
//! Un bucket n'est comparé ni à une constante ni à la moyenne de la fenêtre, mais à la
//! **médiane** des moyennes par seconde, insensible aux quelques buckets aberrants.
//! Toutes les tolérances sont relatives (coefficient de variation), à l'exception des
//! distances de la scène (0x07 et 0x0B).

use super::{
    bucket::{Bucket, MAX_WINDOW, SatStats, Window},
    config::Config,
    vec3::{dot, median, norm},
};
use crate::satellites::Vector3;
use std::f64::consts::TAU;

/// Numéros d'objectifs évalués ici (voir `simulation-docs/content/docs/objectifs`).
pub const CIRCLE: u8 = 0x04;
pub const DISTANCE: u8 = 0x07;
pub const ELLIPSE: u8 = 0x08;
pub const ORBIT: u8 = 0x0B;

/// Masque de bits d'un objectif, au format de `ChallengeProgress`.
pub const fn bit(objective: u8) -> u64 {
    1 << objective
}

/// Tous les objectifs évalués par ce module.
pub const OBJECTIVES_MASK: u64 = bit(CIRCLE) | bit(DISTANCE) | bit(ELLIPSE) | bit(ORBIT);

/// Verdict détaillé d'un critère.
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub struct Report {
    pub ok: bool,
    /// Secondes conformes dans la fenêtre.
    pub conformes: usize,
    /// Secondes conformes nécessaires.
    pub requis: usize,
    /// Première condition non remplie, si `ok` est faux.
    pub raison: Option<&'static str>,
}

impl Report {
    fn pass(conformes: usize, requis: usize) -> Self {
        Self {
            ok: true,
            conformes,
            requis,
            raison: None,
        }
    }

    fn fail(conformes: usize, requis: usize, raison: &'static str) -> Self {
        Self {
            ok: false,
            conformes,
            requis,
            raison: Some(raison),
        }
    }

    fn from_count(conformes: usize, requis: usize, raison: &'static str) -> Self {
        if conformes >= requis {
            Self::pass(conformes, requis)
        } else {
            Self::fail(conformes, requis, raison)
        }
    }
}

fn required(cfg: &Config, len: usize) -> usize {
    ((cfg.conform_ratio * len as f64) - 1e-9).ceil().max(1.0) as usize
}

/// Évalue les objectifs encore en attente (`pending`, bits) et renvoie ceux qui sont atteints.
pub fn evaluate_all(stats: &SatStats, now_sec: i64, cfg: &Config, pending: u64) -> u64 {
    let mut done = 0;
    if pending & bit(CIRCLE) != 0
        && evaluate_circle(&stats.window(now_sec, cfg.circle.window), cfg).ok
    {
        done |= bit(CIRCLE);
    }
    if pending & bit(DISTANCE) != 0
        && evaluate_distance(&stats.window(now_sec, cfg.distance.window), cfg).ok
    {
        done |= bit(DISTANCE);
    }
    if pending & bit(ELLIPSE) != 0
        && evaluate_ellipse(&stats.window(now_sec, cfg.ellipse.window), cfg).ok
    {
        done |= bit(ELLIPSE);
    }
    if pending & bit(ORBIT) != 0 && evaluate_orbit(&stats.window(now_sec, cfg.orbit.window), cfg).ok
    {
        done |= bit(ORBIT);
    }
    done
}

// ---------------------------------------------------------------------------
// Références (médianes) et tests de bucket communs
// ---------------------------------------------------------------------------

/// Valeurs de référence de la fenêtre : médianes des moyennes par seconde.
struct Refs {
    v2: f64,
    hn: f64,
    r2: f64,
    /// Direction unitaire de `h` (normale du plan de l'orbite).
    dir: Vector3,
}

fn enough(b: &Bucket, cfg: &Config) -> bool {
    b.n >= cfg.min_samples && b.nv >= cfg.min_velocity_samples
}

fn refs(win: &Window, cfg: &Config) -> Option<Refs> {
    let mut r2 = [0.0; MAX_WINDOW];
    let mut v2 = r2;
    let mut hn = r2;
    let mut dx = r2;
    let mut dy = r2;
    let mut dz = r2;
    let mut k = 0;
    for b in win.present().filter(|b| enough(b, cfg)) {
        let s = norm(b.sum_h);
        if !(s > 0.0 && s.is_finite()) {
            continue;
        }
        r2[k] = b.mean_r2();
        v2[k] = b.mean_v2();
        hn[k] = b.mean_hn();
        dx[k] = b.sum_h[0] / s;
        dy[k] = b.sum_h[1] / s;
        dz[k] = b.sum_h[2] / s;
        k += 1;
    }
    if k == 0 {
        return None;
    }
    let dir = [
        median(&mut dx[..k]),
        median(&mut dy[..k]),
        median(&mut dz[..k]),
    ];
    let n = norm(dir);
    if n < 1e-9 {
        return None;
    }
    Some(Refs {
        r2: median(&mut r2[..k]),
        v2: median(&mut v2[..k]),
        hn: median(&mut hn[..k]),
        dir: [dir[0] / n, dir[1] / n, dir[2] / n],
    })
}

/// `|x − reference| ≤ rel_tol · |reference|`
fn near(x: f64, reference: f64, rel_tol: f64) -> bool {
    (x - reference).abs() <= rel_tol * reference.abs()
}

/// Le bucket n'est pas dans la Terre.
fn outside_earth(b: &Bucket, cfg: &Config) -> bool {
    b.min_r2 >= cfg.min_radius * cfg.min_radius
}

/// Mouvement plan : toutes les directions de `h` du bucket sont alignées entre elles
/// (`‖Σh‖ = Σ‖h‖`) et avec la normale de référence de la fenêtre.
fn planar(b: &Bucket, refs: &Refs, min_cos: f64) -> bool {
    let s = norm(b.sum_h);
    b.sum_hn > 0.0 && s >= min_cos * b.sum_hn && dot(b.sum_h, refs.dir) >= min_cos * s
}

/// `‖h‖` constant (loi des aires) dans le bucket et par rapport à la fenêtre.
fn areal_law(b: &Bucket, refs: &Refs, tol_cv: f64) -> bool {
    b.cv2_hn() <= tol_cv * tol_cv && near(b.mean_hn(), refs.hn, tol_cv)
}

fn total_sweep(win: &Window) -> f64 {
    win.present().map(|b| b.sum_sweep).sum()
}

// ---------------------------------------------------------------------------
// 0x04 — trajectoire circulaire
// ---------------------------------------------------------------------------

/// Cercle : `r²`, `v²` et `‖h‖` constants, `h` de direction fixe (plan), assez de
/// positions brutes, régulières et rapprochées, et un satellite qui tourne vraiment.
pub fn evaluate_circle(win: &Window, cfg: &Config) -> Report {
    let s = &cfg.circle;
    let len = win.len();
    let requis = required(cfg, len);

    let raw: u64 = win.present().map(|b| b.raw as u64).sum();
    if (raw as f64) < s.min_raw_per_s * len as f64 {
        return Report::fail(0, requis, "trop peu de positions envoyées");
    }
    if total_sweep(win) < s.min_sweep_rate * len as f64 {
        return Report::fail(0, requis, "le satellite ne tourne pas assez vite");
    }
    let Some(refs) = refs(win, cfg) else {
        return Report::fail(0, requis, "pas assez d'échantillons de vitesse");
    };

    let max_step2 = s.max_step * s.max_step;
    let conformes = win
        .present()
        .filter(|b| {
            enough(b, cfg)
                && outside_earth(b, cfg)
                && b.raw_gap_max <= s.max_raw_gap
                && b.raw_step2_max <= max_step2
                // distance à la Terre constante
                && b.cv2_r2() <= s.tol_r2_cv * s.tol_r2_cv
                && near(b.mean_r2(), refs.r2, s.tol_r2_cv)
                // vitesse constante
                && b.cv2_v2() <= s.tol_v2_cv * s.tol_v2_cv
                && near(b.mean_v2(), refs.v2, s.tol_v2_cv)
                // plan fixe et vitesse aréolaire constante
                && planar(b, &refs, s.min_dir_cos)
                && areal_law(b, &refs, s.tol_h_cv)
        })
        .count();

    Report::from_count(
        conformes,
        requis,
        "trajectoire non circulaire ou irrégulière",
    )
}

// ---------------------------------------------------------------------------
// 0x07 — distance donnée
// ---------------------------------------------------------------------------

/// Chaque échantillon de la seconde est à `target ± tolerance` du centre.
/// Un satellite immobile (buckets « hold ») est accepté.
pub fn evaluate_distance(win: &Window, cfg: &Config) -> Report {
    let s = &cfg.distance;
    let requis = required(cfg, win.len());
    let lo = (s.target - s.tolerance).max(0.0).powi(2);
    let hi = (s.target + s.tolerance).powi(2);

    let conformes = win
        .present()
        .filter(|b| b.n >= 1 && b.min_r2 >= lo && b.max_r2 <= hi)
        .count();

    Report::from_count(conformes, requis, "satellite hors de la distance demandée")
}

// ---------------------------------------------------------------------------
// 0x08 — ellipse à vitesse non constante
// ---------------------------------------------------------------------------

/// Ellipse : mouvement plan dans un seul sens (`h` de direction fixe), au moins un tour,
/// `r_max / r_min ≥ min_radius_ratio` et vitesse variable. Avec `loi_des_aires`, `‖h‖`
/// doit aussi être constant (Kepler strict).
pub fn evaluate_ellipse(win: &Window, cfg: &Config) -> Report {
    let s = &cfg.ellipse;
    let len = win.len();
    let requis = required(cfg, len);

    if total_sweep(win) < TAU * s.min_turns {
        return Report::fail(0, requis, "moins d'un tour complet");
    }
    let Some(refs) = refs(win, cfg) else {
        return Report::fail(0, requis, "pas assez d'échantillons de vitesse");
    };

    let (mut conformes, mut r2_min, mut r2_max) = (0, f64::INFINITY, 0.0f64);
    let (mut v2_min, mut v2_max) = (f64::INFINITY, 0.0f64);
    for b in win.present() {
        let ok = enough(b, cfg)
            && outside_earth(b, cfg)
            && planar(b, &refs, s.min_dir_cos)
            && s.loi_des_aires.is_none_or(|tol| areal_law(b, &refs, tol));
        if ok {
            conformes += 1;
            r2_min = r2_min.min(b.min_r2);
            r2_max = r2_max.max(b.max_r2);
            v2_min = v2_min.min(b.mean_v2());
            v2_max = v2_max.max(b.mean_v2());
        }
    }

    let report = Report::from_count(conformes, requis, "trajectoire non plane ou irrégulière");
    if !report.ok {
        return report;
    }
    if !(r2_min > 0.0) || r2_max < s.min_radius_ratio * s.min_radius_ratio * r2_min {
        return Report::fail(conformes, requis, "distance à la Terre trop constante");
    }
    if v2_max < s.min_v2_ratio * v2_min {
        return Report::fail(conformes, requis, "vitesse constante");
    }
    report
}

// ---------------------------------------------------------------------------
// 0x0B — même orbite qu'une orbite donnée
// ---------------------------------------------------------------------------

/// Chaque échantillon de la seconde est à moins de `tolerance` de la courbe de référence
/// et le satellite la parcourt réellement (angle balayé minimal).
pub fn evaluate_orbit(win: &Window, cfg: &Config) -> Report {
    let s = &cfg.orbit;
    let len = win.len();
    let requis = required(cfg, len);

    if total_sweep(win) < s.min_sweep_rate * len as f64 {
        return Report::fail(0, requis, "le satellite ne parcourt pas l'orbite");
    }
    let max_d2 = s.tolerance * s.tolerance;
    let conformes = win
        .present()
        .filter(|b| b.n >= 1 && b.max_d2 <= max_d2)
        .count();

    Report::from_count(conformes, requis, "satellite hors de l'orbite de référence")
}
