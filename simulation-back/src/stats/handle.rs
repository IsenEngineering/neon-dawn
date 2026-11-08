//! Côté « chemin chaud » : décimation et envoi non bloquant vers le worker.
//!
//! [`StatsHandle::push`] est synchrone, ne `await` jamais et ne prend aucun verrou global :
//! une lecture partagée pour retrouver le satellite, puis un petit `Mutex` propre à ce
//! satellite. Si le canal est plein, l'échantillon est abandonné.

use super::vec3::{dot, is_finite, sub};
use crate::satellites::Vector3;
use std::{
    collections::HashMap,
    sync::{
        Arc, Mutex, RwLock,
        atomic::{AtomicU64, Ordering},
    },
    time::Instant,
};
use tokio::sync::mpsc;

/// Ce que la décimation sait du flux brut depuis l'échantillon précédent.
#[derive(Clone, Copy, Debug, Default)]
pub struct RawInfo {
    /// Nombre de mises à jour de position reçues (échantillon inclus).
    pub count: u32,
    /// Plus long intervalle entre deux mises à jour consécutives.
    pub gap_max: f64,
    /// Plus grand carré de distance entre deux mises à jour consécutives.
    pub step2_max: f64,
}

/// Échantillon décimé envoyé au worker.
#[derive(Clone, Debug)]
pub struct Sample {
    pub team: String,
    pub sat: String,
    /// Secondes depuis l'`epoch` du handle (horloge du serveur).
    pub t: f64,
    pub pos: Vector3,
    pub raw: RawInfo,
}

pub(super) enum Msg {
    Sample(Sample),
    Forget { team: String, sat: String },
}

/// État de décimation d'un satellite.
struct Gate {
    last_raw: Option<(f64, Vector3)>,
    last_sent: f64,
    count: u32,
    gap_max: f64,
    step2_max: f64,
}

impl Gate {
    fn new() -> Self {
        Self {
            last_raw: None,
            last_sent: f64::NEG_INFINITY,
            count: 0,
            gap_max: 0.0,
            step2_max: 0.0,
        }
    }

    /// Enregistre une mise à jour brute ; renvoie le résumé à envoyer si elle est retenue.
    fn observe(&mut self, t: f64, pos: Vector3, decimation: f64) -> Option<RawInfo> {
        if let Some((t0, p0)) = self.last_raw {
            self.gap_max = self.gap_max.max(t - t0);
            let d = sub(pos, p0);
            self.step2_max = self.step2_max.max(dot(d, d));
        }
        self.last_raw = Some((t, pos));
        self.count = self.count.saturating_add(1);

        if t - self.last_sent < decimation {
            return None;
        }
        self.last_sent = t;
        Some(RawInfo {
            count: std::mem::take(&mut self.count),
            gap_max: std::mem::take(&mut self.gap_max),
            step2_max: std::mem::take(&mut self.step2_max),
        })
    }
}

type Gates = RwLock<HashMap<String, HashMap<String, Arc<Mutex<Gate>>>>>;

struct Inner {
    tx: mpsc::Sender<Msg>,
    epoch: Instant,
    decimation: f64,
    gates: Gates,
    dropped: AtomicU64,
}

/// Point d'entrée à cloner dans l'état de l'application.
#[derive(Clone)]
pub struct StatsHandle {
    inner: Arc<Inner>,
}

impl StatsHandle {
    pub(super) fn new(tx: mpsc::Sender<Msg>, epoch: Instant, decimation: f64) -> Self {
        Self {
            inner: Arc::new(Inner {
                tx,
                epoch,
                decimation,
                gates: RwLock::default(),
                dropped: AtomicU64::new(0),
            }),
        }
    }

    /// À appeler à chaque mise à jour de position. L'horodatage est pris côté serveur.
    pub fn push(&self, team: &str, sat: &str, pos: Vector3) {
        let t = self.inner.epoch.elapsed().as_secs_f64();
        self.push_at(team, sat, pos, t);
    }

    pub(super) fn push_at(&self, team: &str, sat: &str, pos: Vector3, t: f64) {
        if !is_finite(pos) {
            return;
        }
        let gate = self.gate(team, sat);
        let raw =
            gate.lock()
                .unwrap_or_else(|e| e.into_inner())
                .observe(t, pos, self.inner.decimation);
        let Some(raw) = raw else { return };

        let sample = Sample {
            team: team.to_owned(),
            sat: sat.to_owned(),
            t,
            pos,
            raw,
        };
        if self.inner.tx.try_send(Msg::Sample(sample)).is_err() {
            self.inner.dropped.fetch_add(1, Ordering::Relaxed);
        }
    }

    /// Oublie un satellite supprimé (état de décimation et statistiques).
    pub fn forget(&self, team: &str, sat: &str) {
        {
            let mut gates = self.inner.gates.write().unwrap_or_else(|e| e.into_inner());
            if let Some(sats) = gates.get_mut(team) {
                sats.remove(sat);
            }
        }
        // Best effort : l'oubli par inactivité (`Config::idle_ttl`) rattrape un message perdu.
        let _ = self.inner.tx.try_send(Msg::Forget {
            team: team.to_owned(),
            sat: sat.to_owned(),
        });
    }

    /// Nombre d'échantillons abandonnés car le canal était plein.
    pub fn dropped(&self) -> u64 {
        self.inner.dropped.load(Ordering::Relaxed)
    }

    fn gate(&self, team: &str, sat: &str) -> Arc<Mutex<Gate>> {
        {
            let gates = self.inner.gates.read().unwrap_or_else(|e| e.into_inner());
            if let Some(gate) = gates.get(team).and_then(|s| s.get(sat)) {
                return gate.clone();
            }
        }
        let mut gates = self.inner.gates.write().unwrap_or_else(|e| e.into_inner());
        gates
            .entry(team.to_owned())
            .or_default()
            .entry(sat.to_owned())
            .or_insert_with(|| Arc::new(Mutex::new(Gate::new())))
            .clone()
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn gate_decimates_and_keeps_raw_summary() {
        let mut gate = Gate::new();
        let mut kept = Vec::new();
        // 100 mises à jour brutes sur 1 s, avec un pas de 0.01 puis un saut isolé.
        for i in 0..100 {
            let t = i as f64 * 0.01;
            let x = if i == 50 { 2.0 } else { i as f64 * 0.01 };
            if let Some(raw) = gate.observe(t, [x, 0.0, 0.0], 0.1) {
                kept.push(raw);
            }
        }
        assert!((9..=10).contains(&kept.len()), "{} retenus", kept.len());
        // Rien n'est perdu : ce qui n'est pas encore envoyé reste dans le gate.
        assert_eq!(kept.iter().map(|r| r.count).sum::<u32>() + gate.count, 100);
        assert!(kept.iter().all(|r| r.gap_max <= 0.0100001));
        let max_step2 = kept.iter().map(|r| r.step2_max).fold(0.0, f64::max);
        assert!(max_step2 > 0.9, "le saut doit être visible : {max_step2}");
    }

    #[test]
    fn push_drops_when_channel_is_full() {
        let (tx, mut rx) = mpsc::channel(2);
        let handle = StatsHandle::new(tx, Instant::now(), 0.0);
        for i in 0..5 {
            handle.push_at("t", "S", [1.0, 0.0, 0.0], i as f64);
        }
        assert_eq!(handle.dropped(), 3);
        assert!(rx.try_recv().is_ok());
    }

    #[test]
    fn push_ignores_non_finite_positions() {
        let (tx, mut rx) = mpsc::channel(2);
        let handle = StatsHandle::new(tx, Instant::now(), 0.0);
        handle.push_at("t", "S", [f64::NAN, 0.0, 0.0], 0.0);
        assert!(rx.try_recv().is_err());
    }
}
