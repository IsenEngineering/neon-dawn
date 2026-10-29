use std::collections::HashMap;

use anyhow::Result;
use std::path::PathBuf;

use crate::inscriptions::{Inscriptions, Parametres};

impl Inscriptions {
    /// Charge les inscriptions ou créer une structure vide.
    pub async fn read() -> Self {
        let data_path = std::env::var("DATASTORE_PATH").unwrap_or("./data".to_string());
        let path = PathBuf::from(data_path).join("inscriptions.json");
        let content: Result<Result<Inscriptions, serde_json::Error>, std::io::Error> =
            tokio::fs::read_to_string(path)
                .await
                .and_then(|data| Ok(serde_json::from_str(&data)));

        match content {
            Ok(Ok(inscriptions)) => inscriptions,
            _ => Self {
                inscriptions: HashMap::new(),
                nombre_inscrits: 0,
                limite_inscrits: 100,
                equipes: HashMap::new(),
                parametres: Parametres::default(),
            },
        }
    }

    /// Sauvegarde les inscriptions de façon persistente en écrasant les anciennes.
    pub(super) async fn save(&self) -> Result<()> {
        let data_path = std::env::var("DATASTORE_PATH").unwrap_or("./data".to_string());
        let path = PathBuf::from(data_path).join("inscriptions.json");

        let content = serde_json::to_string(&self)?;
        tokio::fs::write(path, content).await?;

        Ok(())
    }
}
