use crate::{
    events::SatelliteEvent,
    satellites::{SatelliteError, SatellitePool},
};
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
        let _ = self.events.send(event);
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
}
