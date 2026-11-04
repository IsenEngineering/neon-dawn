//! Accumulateurs par seconde et remplissage O(1) à partir des échantillons.
//!
//! Chaque satellite possède un anneau de [`RING`] buckets d'une seconde. Une fenêtre de
//! 10 à 60 s est la lecture des `W` dernières secondes **terminées** ; l'insertion ne
//! parcourt jamais l'historique et n'alloue rien.
//!
//! Les moyennes et variances se déduisent des sommes `Σx` et `Σx²` : `μ = Σx/n`,
//! `σ² = Σx²/n − μ²`. Les positions sont centrées avant accumulation.

use super::{
    config::Config,
    handle::RawInfo,
    vec3::{add, cross, dot, is_finite, norm, scale, sub},
};
use crate::satellites::Vector3;

/// Taille de l'anneau (> fenêtre maximale + 2 : la seconde en cours et la marge de remplissage).
pub const RING: usize = 64;
/// Fenêtre maximale évaluable, en secondes.
pub const MAX_WINDOW: usize = 60;

/// Accumulateurs d'une seconde.
#[derive(Clone, Copy, Debug)]
pub struct Bucket {
    /// Seconde absolue représentée (`i64::MIN` : bucket vide).
    pub sec: i64,

    // --- flux brut, avant décimation (volume, régularité, pas maximal) ---
    pub raw: u32,
    pub raw_gap_max: f64,
    pub raw_step2_max: f64,

    // --- positions ---
    pub n: u32,
    pub sum_r2: f64,
    pub sum_r4: f64,
    pub min_r2: f64,
    pub max_r2: f64,
    /// Plus grand carré de l'écart à l'orbite de référence (voir `OrbitCurve`).
    pub max_d2: f64,

    // --- vitesses (différences finies) ---
    pub nv: u32,
    pub sum_v2: f64,
    pub sum_v4: f64,
    /// `Σ h` avec `h = r × v` : la direction de la somme est la normale moyenne du plan.
    pub sum_h: Vector3,
    /// `Σ ‖h‖` et `Σ ‖h‖²`.
    pub sum_hn: f64,
    pub sum_hn2: f64,

    /// Angle balayé autour du centre pendant la seconde (rad).
    pub sum_sweep: f64,
}

impl Bucket {
    pub const EMPTY: Bucket = Bucket {
        sec: i64::MIN,
        raw: 0,
        raw_gap_max: 0.0,
        raw_step2_max: 0.0,
        n: 0,
        sum_r2: 0.0,
        sum_r4: 0.0,
        min_r2: f64::INFINITY,
        max_r2: f64::NEG_INFINITY,
        max_d2: 0.0,
        nv: 0,
        sum_v2: 0.0,
        sum_v4: 0.0,
        sum_h: [0.0; 3],
        sum_hn: 0.0,
        sum_hn2: 0.0,
        sum_sweep: 0.0,
    };

    fn reset(&mut self, sec: i64) {
        *self = Bucket {
            sec,
            ..Bucket::EMPTY
        };
    }

    pub fn add_raw(&mut self, raw: &RawInfo) {
        self.raw = self.raw.saturating_add(raw.count);
        self.raw_gap_max = self.raw_gap_max.max(raw.gap_max);
        self.raw_step2_max = self.raw_step2_max.max(raw.step2_max);
    }

    pub fn add_position(&mut self, r2: f64, d2: f64) {
        self.n += 1;
        self.sum_r2 += r2;
        self.sum_r4 += r2 * r2;
        self.min_r2 = self.min_r2.min(r2);
        self.max_r2 = self.max_r2.max(r2);
        self.max_d2 = self.max_d2.max(d2);
    }

    pub fn add_velocity(&mut self, v2: f64, h: Vector3) {
        let hn2 = dot(h, h);
        self.nv += 1;
        self.sum_v2 += v2;
        self.sum_v4 += v2 * v2;
        self.sum_h = add(self.sum_h, h);
        self.sum_hn += hn2.sqrt();
        self.sum_hn2 += hn2;
    }

    pub fn add_sweep(&mut self, angle: f64) {
        self.sum_sweep += angle;
    }

    pub fn mean_r2(&self) -> f64 {
        mean(self.sum_r2, self.n)
    }
    pub fn mean_v2(&self) -> f64 {
        mean(self.sum_v2, self.nv)
    }
    pub fn mean_hn(&self) -> f64 {
        mean(self.sum_hn, self.nv)
    }
    /// Carré du coefficient de variation de `r²` dans le bucket.
    pub fn cv2_r2(&self) -> f64 {
        cv2(self.sum_r2, self.sum_r4, self.n)
    }
    pub fn cv2_v2(&self) -> f64 {
        cv2(self.sum_v2, self.sum_v4, self.nv)
    }
    pub fn cv2_hn(&self) -> f64 {
        cv2(self.sum_hn, self.sum_hn2, self.nv)
    }
}

fn mean(sum: f64, n: u32) -> f64 {
    if n == 0 { 0.0 } else { sum / n as f64 }
}

/// `σ² / μ²` à partir de `Σx` et `Σx²` (infini si la moyenne n'est pas strictement positive).
pub fn cv2(sum: f64, sum2: f64, n: u32) -> f64 {
    if n == 0 {
        return f64::INFINITY;
    }
    let n = n as f64;
    let m = sum / n;
    if m <= 0.0 {
        return f64::INFINITY;
    }
    let var = (sum2 / n - m * m).max(0.0);
    var / (m * m)
}

/// Les `W` dernières secondes terminées, dans l'ordre chronologique (`None` : seconde sans donnée).
pub struct Window<'a> {
    slots: [Option<&'a Bucket>; MAX_WINDOW],
    len: usize,
}

impl<'a> Window<'a> {
    /// Nombre de secondes couvertes par la fenêtre (buckets présents ou non).
    pub fn len(&self) -> usize {
        self.len
    }

    pub fn present(&self) -> impl Iterator<Item = &'a Bucket> + '_ {
        self.slots[..self.len].iter().flatten().copied()
    }
}

/// Historique des derniers échantillons (anneau de 8) pour choisir le point de référence
/// d'une différence finie.
#[derive(Clone, Copy)]
struct History {
    buf: [(f64, Vector3); 8],
    len: usize,
    head: usize,
}

impl History {
    fn new() -> Self {
        Self {
            buf: [(0.0, [0.0; 3]); 8],
            len: 0,
            head: 0,
        }
    }

    fn push(&mut self, t: f64, pos: Vector3) {
        self.buf[self.head] = (t, pos);
        self.head = (self.head + 1) % self.buf.len();
        self.len = (self.len + 1).min(self.buf.len());
    }

    fn newest(&self) -> Option<(f64, Vector3)> {
        self.nth_back(0)
    }

    fn nth_back(&self, i: usize) -> Option<(f64, Vector3)> {
        (i < self.len).then(|| self.buf[(self.head + self.buf.len() - 1 - i) % self.buf.len()])
    }

    /// Échantillon le plus récent distant d'au moins `baseline` secondes de `t`.
    fn older_than(&self, t: f64, baseline: f64) -> Option<(f64, Vector3)> {
        (0..self.len)
            .filter_map(|i| self.nth_back(i))
            .find(|(t0, _)| t - t0 >= baseline)
    }
}

/// Statistiques d'un satellite.
pub struct SatStats {
    buckets: [Bucket; RING],
    hist: History,
    /// Dernier échantillon accepté : horodatage et position absolue (pour les « holds »).
    last: Option<(f64, Vector3)>,
}

impl Default for SatStats {
    fn default() -> Self {
        Self::new()
    }
}

fn slot_index(sec: i64) -> usize {
    sec.rem_euclid(RING as i64) as usize
}

impl SatStats {
    pub fn new() -> Self {
        Self {
            buckets: [Bucket::EMPTY; RING],
            hist: History::new(),
            last: None,
        }
    }

    /// Horodatage du dernier échantillon reçu.
    pub fn last_seen(&self) -> Option<f64> {
        self.last.map(|(t, _)| t)
    }

    /// Ajoute un échantillon décimé. O(1), sans allocation.
    ///
    /// `pos` est la position absolue ; le centrage est fait ici. Les échantillons non
    /// finis ou en retard sur le précédent sont ignorés.
    pub fn ingest(&mut self, t: f64, pos: Vector3, raw: RawInfo, cfg: &Config) {
        if !t.is_finite() || !is_finite(pos) {
            return;
        }
        if self.hist.newest().is_some_and(|(t0, _)| t <= t0) {
            return;
        }

        let rel = sub(pos, cfg.center);
        let r2 = dot(rel, rel);
        let d2 = cfg.orbit.curve.residual2(pos);

        // Les téléports et les trous sont ignorés pour `v`, `h` et l'angle, pas pour `r²`.
        let velocity = self
            .hist
            .older_than(t, cfg.v_baseline)
            .and_then(|(t0, p0)| velocity(t0, p0, t, rel, cfg));
        let sweep = self
            .hist
            .newest()
            .and_then(|(t0, p0)| sweep(t0, p0, t, rel, cfg));

        self.hist.push(t, rel);
        self.last = Some((t, pos));

        let sec = t.floor() as i64;
        let bucket = &mut self.buckets[slot_index(sec)];
        if bucket.sec != sec {
            if bucket.sec > sec {
                return;
            }
            bucket.reset(sec);
        }
        bucket.add_raw(&raw);
        bucket.add_position(r2, d2);
        if let Some((v2, h)) = velocity {
            bucket.add_velocity(v2, h);
        }
        if let Some(angle) = sweep {
            bucket.add_sweep(angle);
        }
    }

    /// Un satellite immobile n'envoie rien : pour chaque seconde terminée sans aucune donnée
    /// depuis son dernier échantillon, on enregistre sa dernière position connue
    /// (position seulement, ni vitesse ni flux brut).
    ///
    /// Un satellite tenu à distance fixe (0x07) reste ainsi évaluable ; les critères qui
    /// exigent du mouvement (0x04, 0x08, 0x0B) rejettent ces buckets.
    pub fn fill_holds(&mut self, now_sec: i64, cfg: &Config) {
        let Some((t_last, pos)) = self.last else {
            return;
        };
        let first = (t_last.floor() as i64 + 1).max(now_sec - (RING as i64 - 1));
        if first >= now_sec {
            return;
        }
        let rel = sub(pos, cfg.center);
        let r2 = dot(rel, rel);
        let d2 = cfg.orbit.curve.residual2(pos);
        for sec in first..now_sec {
            let bucket = &mut self.buckets[slot_index(sec)];
            if bucket.sec >= sec {
                continue;
            }
            bucket.reset(sec);
            bucket.add_position(r2, d2);
        }
    }

    /// Fenêtre des `w` dernières secondes terminées avant `now_sec` (`w` borné à 60).
    pub fn window(&self, now_sec: i64, w: usize) -> Window<'_> {
        let w = Config::clamp_window(w);
        let mut slots = [None; MAX_WINDOW];
        for (i, slot) in slots.iter_mut().take(w).enumerate() {
            let sec = now_sec - w as i64 + i as i64;
            let bucket = &self.buckets[slot_index(sec)];
            if bucket.sec == sec {
                *slot = Some(bucket);
            }
        }
        Window { slots, len: w }
    }
}

/// `(v², h)` entre deux positions centrées, avec `h = r_milieu × v`.
///
/// Le point milieu rend `h` exact pour un mouvement circulaire même avec un pas grossier.
fn velocity(t0: f64, p0: Vector3, t1: f64, p1: Vector3, cfg: &Config) -> Option<(f64, Vector3)> {
    let dt = t1 - t0;
    if dt <= 0.0 || dt > cfg.max_gap {
        return None;
    }
    let dr = sub(p1, p0);
    let d2 = dot(dr, dr);
    if d2 > (cfg.max_speed * dt).powi(2) {
        return None;
    }
    let mid = scale(add(p0, p1), 0.5);
    Some((d2 / (dt * dt), scale(cross(mid, dr), 1.0 / dt)))
}

/// Angle (rad, positif) entre deux positions centrées consécutives, vu du centre.
fn sweep(t0: f64, p0: Vector3, t1: f64, p1: Vector3, cfg: &Config) -> Option<f64> {
    let dt = t1 - t0;
    if dt <= 0.0 || dt > cfg.max_gap {
        return None;
    }
    let dr = sub(p1, p0);
    if dot(dr, dr) > (cfg.max_speed * dt).powi(2) {
        return None;
    }
    if dot(p0, p0) < 1e-12 || dot(p1, p1) < 1e-12 {
        return None;
    }
    Some(norm(cross(p0, p1)).atan2(dot(p0, p1)))
}
