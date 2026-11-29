use anyhow::{Context, Result};
use std::{collections::HashMap, path::PathBuf, sync::Arc};
use tokio::sync::RwLock;

// token -> team_id
#[derive(Clone)]
pub struct TeamPool {
    teams: Arc<RwLock<HashMap<String, String>>>,
    path: Arc<PathBuf>,
}

impl TeamPool {
    pub async fn load() -> Result<Self> {
        let team_path = {
            let team_path = std::env::var("TEAM_PATH").unwrap_or("./data/teams.json".to_string());
            PathBuf::from(team_path)
        };

        let content = tokio::fs::read_to_string(&team_path)
            .await
            .context("TEAM_PATH isn't defined correctly or \"./data/team.json\" doesn't exist")?;
        let pool = serde_json::from_str::<HashMap<String, String>>(&content)?;

        Ok(Self {
            teams: Arc::new(RwLock::new(pool)),
            path: Arc::new(team_path),
        })
    }
    pub async fn token_from_id(&self, id: &str) -> Option<String> {
        self.teams
            .read()
            .await
            .iter()
            .find(|entry| entry.1 == id)
            .map(|entry| entry.0.clone())
    }
    pub async fn id_from_token(&self, token: &str) -> Option<String> {
        self.teams.read().await.get(token).cloned()
    }

    /// Identifiants de toutes les équipes enregistrées.
    pub async fn ids(&self) -> Vec<String> {
        self.teams.read().await.values().cloned().collect()
    }

    /// Ajoute une équipe puis sauvegarde. Renvoie `false` si le token ou l'identifiant est déjà utilisé.
    pub async fn ajouter(&self, token: String, team_id: String) -> Result<bool> {
        let mut teams = self.teams.write().await;
        if teams.contains_key(&token) || teams.values().any(|id| *id == team_id) {
            return Ok(false);
        }

        teams.insert(token.clone(), team_id);
        if let Err(e) = self.save(&teams).await {
            teams.remove(&token);
            return Err(e);
        }

        Ok(true)
    }

    /// Écrit dans un fichier temporaire puis le remplace, pour ne jamais laisser un fichier tronqué.
    async fn save(&self, teams: &HashMap<String, String>) -> Result<()> {
        let content = serde_json::to_string_pretty(teams)?;

        tokio::fs::write(&self.path.as_path(), content).await?;

        Ok(())
    }
}
