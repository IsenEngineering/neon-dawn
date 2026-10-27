use crate::{
    events::{SatelliteEvent, WireSatellite, WireVec3},
    satellites::{SatelliteError, SatellitePool},
};
use std::{
    collections::HashMap,
    sync::{Arc, Mutex, MutexGuard, PoisonError},
    time::Duration,
};
use tokio::sync::broadcast;

pub(super) const EVENT_CAPACITY: usize = 256;

/// Fenêtre pendant laquelle les mises à jour de transformation d'un même satellite sont fusionnées.
const COALESCE_WINDOW: Duration = Duration::from_millis(30);

#[derive(Default)]
pub(super) struct Pending {
    transforms: HashMap<(String, String), TransformBuffer>,
    /// Incrémenté à chaque vidage : un flush programmé pour une époque révolue ne fait rien.
    epoch: u64,
}

#[derive(Default)]
struct TransformBuffer {
    color: Option<String>,
    position: Option<WireVec3>,
    rotation: Option<WireVec3>,
}

impl Pending {
    fn drain(&mut self) -> Vec<SatelliteEvent> {
        self.epoch += 1;
        self.transforms
            .drain()
            .map(|((team, name), t)| SatelliteEvent::Updated {
                team,
                name,
                new_name: None,
                color: t.color,
                position: t.position,
                rotation: t.rotation,
            })
            .collect()
    }
}

fn merge<T>(slot: &mut Option<T>, value: Option<T>) {
    if value.is_some() {
        *slot = value;
    }
}

fn lock_pending(pending: &Mutex<Pending>) -> MutexGuard<'_, Pending> {
    pending.lock().unwrap_or_else(PoisonError::into_inner)
}

impl SatellitePool {
    /// Photo complète de l'état et abonnement aux batches suivants.
    ///
    /// Les mutations émettent toujours sous le verrou d'écriture de `teams`. En gardant le
    /// verrou de lecture, on envoie les mises à jour encore en attente (déjà présentes dans la
    /// photo) avant de s'abonner : le client ne reçoit ainsi aucun évènement en double.
    pub async fn snapshot(&self) -> (SatelliteEvent, broadcast::Receiver<Arc<str>>) {
        let teams = self.teams.read().await;
        let receiver = {
            let mut pending = lock_pending(&self.pending);
            self.send_batch(pending.drain());
            self.events.subscribe()
        };

        let teams = teams
            .iter()
            .map(|(team, satellites)| {
                (
                    team.clone(),
                    satellites.iter().map(WireSatellite::from).collect(),
                )
            })
            .collect();

        (SatelliteEvent::Sync { teams }, receiver)
    }

    pub async fn ping(&self, team_id: &str, name: String) -> Result<(), SatelliteError> {
        self.get_satellite(team_id, &name)
            .await
            .ok_or(SatelliteError::NotFound)?;

        let event = SatelliteEvent::Ping {
            team: team_id.to_string(),
            name,
        };

        Ok(self.emit(event))
    }

    pub async fn laser(&self, team_id: &str, name: String) -> Result<(), SatelliteError> {
        self.get_satellite(team_id, &name)
            .await
            .ok_or(SatelliteError::NotFound)?;

        let event = SatelliteEvent::Laser {
            team: team_id.to_string(),
            name,
        };

        Ok(self.emit(event))
    }

    /// Les mises à jour de transformation/couleur sont mises en attente et fusionnées ;
    /// tout autre évènement vide d'abord la file pour conserver l'ordre.
    pub(super) fn emit(&self, event: SatelliteEvent) {
        let mut pending = lock_pending(&self.pending);

        match event {
            SatelliteEvent::Updated {
                team,
                name,
                new_name: None,
                color,
                position,
                rotation,
            } => {
                let was_empty = pending.transforms.is_empty();
                let buffer = pending.transforms.entry((team, name)).or_default();
                merge(&mut buffer.color, color);
                merge(&mut buffer.position, position);
                merge(&mut buffer.rotation, rotation);

                if was_empty {
                    self.schedule_flush(pending.epoch);
                }
            }
            other => {
                let mut batch = pending.drain();
                batch.push(other);
                self.send_batch(batch);
            }
        }
    }

    /// Vide la file après `COALESCE_WINDOW`, sauf si elle a déjà été vidée entre-temps
    /// (sinon un ancien timer couperait trop tôt la fenêtre de fusion suivante).
    fn schedule_flush(&self, epoch: u64) {
        let pool = self.clone();
        tokio::spawn(async move {
            tokio::time::sleep(COALESCE_WINDOW).await;
            let mut pending = lock_pending(&pool.pending);
            if pending.epoch == epoch {
                pool.send_batch(pending.drain());
            }
        });
    }

    /// Sérialise le batch une seule fois : tous les clients reçoivent le même `Arc<str>`.
    fn send_batch(&self, batch: Vec<SatelliteEvent>) {
        if batch.is_empty() || self.events.receiver_count() == 0 {
            return;
        }
        let json = serde_json::to_string(&batch).expect("satellite events always serialize");
        let _ = self.events.send(json.into());
    }
}
