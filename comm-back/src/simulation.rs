use std::time::Duration;

use anyhow::{Context, Result, ensure};
use serde::Serialize;

use crate::inscriptions::nouveau_token;

/// Client du backend simulation. Chaque requête est authentifiée par `SIMULATION_SECRET`.
#[derive(Clone)]
pub struct Simulation {
    client: reqwest::Client,
    url: String,
    secret: String,
}

#[derive(Serialize)]
struct NouvelleEquipe<'a> {
    token: &'a str,
    team_id: &'a str,
}

impl Simulation {
    /// Lit `SIMULATION_URL` (ex: `http://localhost:5173`) et `SIMULATION_SECRET`.
    pub fn from_env() -> Result<Self> {
        let url = std::env::var("SIMULATION_URL").context("SIMULATION_URL has not been setup")?;
        let secret =
            std::env::var("SIMULATION_SECRET").context("SIMULATION_SECRET has not been setup")?;
        ensure!(
            !secret.is_empty(),
            "SIMULATION_SECRET ne doit pas être vide"
        );

        Ok(Self {
            client: reqwest::Client::builder()
                .timeout(Duration::from_secs(5))
                .build()?,
            url: url.trim_end_matches('/').to_string(),
            secret,
        })
    }

    /// Enregistre une équipe côté simulation avec le token donné.
    /// Le `team_id` est aléatoire et distinct du token : il apparaît dans les événements publics.
    pub async fn ajouter_equipe(&self, token: &str) -> Result<()> {
        let team_id = nouveau_token();

        self.client
            .post(format!("{}/api/teams", self.url))
            .bearer_auth(&self.secret)
            .json(&NouvelleEquipe {
                token,
                team_id: &team_id,
            })
            .send()
            .await?
            .error_for_status()?;

        Ok(())
    }
}
