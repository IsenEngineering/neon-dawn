use super::{Satellite, SatellitePool, events::EVENT_CAPACITY};
use anyhow::Result;
use std::{collections::HashMap, path::PathBuf, sync::Arc};
use tokio::sync::{RwLock, broadcast};

#[allow(unused)]
impl SatellitePool {
    pub async fn load(max_per_team: usize) -> Result<Self> {
        let satellites_path = {
            let path =
                std::env::var("SATELLITES_PATH").unwrap_or("./data/satellites.json".to_string());
            PathBuf::from(path)
        };
        let json = tokio::fs::read(&satellites_path).await?;
        let content = serde_json::from_slice::<HashMap<String, Vec<Satellite>>>(&json)?;
        let teams = Arc::new(RwLock::new(content));

        let (events, _) = broadcast::channel(EVENT_CAPACITY);

        let pool = Self {
            teams,
            max_per_team,
            events,
            pending: Arc::default(),
        };
        Ok(pool)
    }

    /// Écrit dans un fichier la structure dans un dossier.
    pub async fn save(&self) -> Result<()> {
        let satellites_path = {
            let path =
                std::env::var("SATELLITES_PATH").unwrap_or("./data/satellites.json".to_string());
            PathBuf::from(path)
        };
        let reader = self.teams.read().await;
        let json = serde_json::to_vec(&*reader)?;
        drop(reader);

        tokio::fs::write(&satellites_path, json).await?;
        Ok(())
    }
}
