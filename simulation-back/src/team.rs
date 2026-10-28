use anyhow::{Context, Result};
use std::{collections::HashMap, path::PathBuf, sync::Arc};

// token -> team_id
#[derive(Clone)]
pub struct TeamPool(Arc<HashMap<String, String>>);

impl TeamPool {
    pub async fn load() -> Result<Self> {
        let team_path = {
            let team_path = std::env::var("TEAM_PATH").unwrap_or("./data/teams.json".to_string());
            PathBuf::from(team_path)
        };

        let content = tokio::fs::read_to_string(team_path)
            .await
            .context("TEAM_PATH isn't defined correctly or \"./data/team.json\" doesn't exist")?;
        let pool = serde_json::from_str::<HashMap<String, String>>(&content)?;

        Ok(Self(Arc::new(pool)))
    }
    pub fn token_from_id(&self, id: &String) -> Option<&String> {
        self.0
            .iter()
            .find(|entry| entry.1 == id)
            .and_then(|entry| Some(entry.0))
    }
    pub fn id_from_token(&self, token: &String) -> Option<&String> {
        self.0.get(token)
    }
}
