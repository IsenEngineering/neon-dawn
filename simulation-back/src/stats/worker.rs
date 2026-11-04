//! Tâche dédiée qui possède seule toutes les statistiques (aucun `Mutex` global).
//!
//! [`Engine`] est la partie synchrone (ingestion, évaluation périodique), testable sans
//! runtime. [`spawn`] l'enrobe dans une tâche tokio : réception des échantillons, puis
//! un tick par seconde qui évalue les objectifs encore en attente de chaque équipe.

use super::{
    bucket::SatStats,
    config::Config,
    evaluate::{OBJECTIVES_MASK, bit, evaluate_all},
    handle::{Msg, Sample, StatsHandle},
};
use crate::challenges::ChallengeProgress;
use std::{
    collections::HashMap,
    sync::{Arc, Mutex},
    time::{Duration, Instant},
};
use tokio::{sync::mpsc, time::MissedTickBehavior};
use tracing::{Level, event};

struct TeamState {
    /// Objectifs de ce module que l'équipe n'a pas encore validés (bits).
    pending: u64,
    sats: HashMap<String, SatStats>,
}

/// Cœur du worker : statistiques par équipe puis par satellite.
pub struct Engine {
    cfg: Arc<Config>,
    teams: HashMap<String, TeamState>,
}

impl Engine {
    pub fn new(cfg: Arc<Config>) -> Self {
        Self {
            cfg,
            teams: HashMap::new(),
        }
    }

    pub(super) fn handle(&mut self, msg: Msg) {
        match msg {
            Msg::Sample(sample) => self.ingest(sample),
            Msg::Forget { team, sat } => {
                if let Some(state) = self.teams.get_mut(&team) {
                    state.sats.remove(&sat);
                }
            }
        }
    }

    /// Ajoute un échantillon, sauf si l'équipe a déjà tout validé.
    pub fn ingest(&mut self, sample: Sample) {
        let state = match self.teams.get_mut(&sample.team) {
            Some(state) => state,
            None => self
                .teams
                .entry(sample.team.clone())
                .or_insert_with(|| TeamState {
                    pending: OBJECTIVES_MASK,
                    sats: HashMap::new(),
                }),
        };
        if state.pending == 0 {
            return;
        }
        let stats = match state.sats.get_mut(&sample.sat) {
            Some(stats) => stats,
            None => state.sats.entry(sample.sat.clone()).or_default(),
        };
        stats.ingest(sample.t, sample.pos, sample.raw, &self.cfg);
    }

    pub fn teams(&self) -> impl Iterator<Item = &str> {
        self.teams.keys().map(String::as_str)
    }

    /// Met à jour les objectifs en attente d'une équipe à partir de ses objectifs validés.
    pub fn set_validated(&mut self, team: &str, validated_bits: u64) {
        if let Some(state) = self.teams.get_mut(team) {
            state.pending = OBJECTIVES_MASK & !validated_bits;
            if state.pending == 0 {
                state.sats.clear();
            }
        }
    }

    /// Évalue les objectifs en attente et renvoie les `(équipe, objectif)` nouvellement atteints.
    ///
    /// Un objectif atteint par n'importe quel satellite de l'équipe compte pour l'équipe.
    pub fn evaluate(&mut self, now: f64) -> Vec<(String, u8)> {
        let now_sec = now.floor() as i64;
        let cfg = &self.cfg;
        let mut achieved = Vec::new();

        for (team, state) in &mut self.teams {
            if state.pending == 0 {
                continue;
            }
            let mut done = 0;
            state
                .sats
                .retain(|_, s| s.last_seen().is_some_and(|t| now - t <= cfg.idle_ttl));
            for stats in state.sats.values_mut() {
                stats.fill_holds(now_sec, cfg);
                done |= evaluate_all(stats, now_sec, cfg, state.pending & !done);
            }
            state.pending &= !done;
            for objective in 0..64u8 {
                if done & bit(objective) != 0 {
                    achieved.push((team.clone(), objective));
                }
            }
        }
        achieved
    }
}

/// Démarre le worker et renvoie le handle à placer dans l'état de l'application.
///
/// Doit être appelé depuis un runtime tokio. Les objectifs atteints sont inscrits dans
/// `challenges` (comme le fait `operations::valider_objectif`).
pub fn spawn(cfg: Config, challenges: Arc<Mutex<ChallengeProgress>>) -> StatsHandle {
    let (tx, rx) = mpsc::channel(cfg.channel_capacity.max(1));
    let epoch = Instant::now();
    let handle = StatsHandle::new(tx, epoch, cfg.decimation);
    let tick = Duration::from_secs_f64(cfg.tick.max(0.05));
    let engine = Engine::new(Arc::new(cfg));
    tokio::spawn(run(rx, engine, epoch, tick, challenges));
    handle
}

async fn run(
    mut rx: mpsc::Receiver<Msg>,
    mut engine: Engine,
    epoch: Instant,
    tick: Duration,
    challenges: Arc<Mutex<ChallengeProgress>>,
) {
    let mut interval = tokio::time::interval(tick);
    interval.set_missed_tick_behavior(MissedTickBehavior::Skip);
    let mut batch = Vec::with_capacity(256);

    loop {
        tokio::select! {
            received = rx.recv_many(&mut batch, 256) => {
                if received == 0 {
                    break;
                }
                for msg in batch.drain(..) {
                    engine.handle(msg);
                }
            }
            _ = interval.tick() => {
                refresh_validated(&mut engine, &challenges);
                let achieved = engine.evaluate(epoch.elapsed().as_secs_f64());
                record(&achieved, &challenges);
            }
        }
    }
}

/// Un seul verrou bref par tick pour relire les objectifs déjà validés (y compris à la main).
fn refresh_validated(engine: &mut Engine, challenges: &Mutex<ChallengeProgress>) {
    let teams: Vec<String> = engine.teams().map(str::to_owned).collect();
    let bits: Vec<u64> = {
        let progress = challenges.lock().unwrap_or_else(|e| e.into_inner());
        teams.iter().map(|t| progress.team_bits(t)).collect()
    };
    for (team, bits) in teams.iter().zip(bits) {
        engine.set_validated(team, bits);
    }
}

fn record(achieved: &[(String, u8)], challenges: &Mutex<ChallengeProgress>) {
    if achieved.is_empty() {
        return;
    }
    let mut progress = challenges.lock().unwrap_or_else(|e| e.into_inner());
    for (team, objectif) in achieved {
        if let Ok(false) = progress.is_challenge_checked(*objectif, team)
            && progress.check_challenge(*objectif, team).is_ok()
        {
            event!(Level::INFO, team = %team, objectif, "objectif validé (statistiques)");
        }
    }
}
