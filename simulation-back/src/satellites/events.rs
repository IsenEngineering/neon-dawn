use crate::{events::SatelliteEvent, satellites::SatellitePool};
use tokio::sync::broadcast;

pub(super) const EVENT_CAPACITY: usize = 256;

impl SatellitePool {
    pub fn subscribe(&self) -> broadcast::Receiver<SatelliteEvent> {
        self.events.subscribe()
    }

    pub async fn sync_event(&self) -> SatelliteEvent {
        let satellites = self.teams.read().await.clone();

        SatelliteEvent::Sync { teams: satellites }
    }

    pub(super) fn emit(&self, event: SatelliteEvent) {
        // Err = aucun abonné, ce n'est pas une erreur.
        let _ = self.events.send(event);
    }
}
