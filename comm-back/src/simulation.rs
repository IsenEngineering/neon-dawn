use std::time::Duration;

use anyhow::{Context, Result, ensure};
use serde::{Deserialize, Serialize};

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

/// Progression des défis d'une équipe, telle que renvoyée par la simulation.
#[derive(Serialize, Deserialize)]
pub struct DefisEquipe {
    pub bits: u64,
}

impl Simulation {
    /// Lit `SIMULATION_URL` (ex: `http://localhost:5173`) et `SIMULATION_SECRET`.
    pub fn from_env() -> Result<Self> {
        let url = std::env::var("SIMULATION_URL").context("SIMULATION_URL has not been setup")?;
        let parsed_url =
            reqwest::Url::parse(&url).context("SIMULATION_URL doit être une URL absolue valide")?;
        ensure!(
            matches!(parsed_url.scheme(), "http" | "https") && parsed_url.host().is_some(),
            "SIMULATION_URL doit utiliser HTTP(S) et contenir un hôte"
        );
        ensure!(
            parsed_url.query().is_none() && parsed_url.fragment().is_none(),
            "SIMULATION_URL ne doit pas contenir de query ni de fragment"
        );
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

    /// Lit les défis complétés par l'équipe identifiée par `token`.
    pub async fn defis(&self, token: &str) -> Result<DefisEquipe> {
        Ok(self
            .client
            .get(format!("{}/api/challenges/{token}", self.url))
            .bearer_auth(&self.secret)
            .send()
            .await?
            .error_for_status()?
            .json()
            .await?)
    }

    /// Coche ou décoche le défi `defi` pour l'équipe identifiée par `token`.
    pub async fn definir_defi(&self, token: &str, defi: u8, coche: bool) -> Result<()> {
        let url = format!("{}/api/challenges/{token}/{defi}", self.url);
        let requete = if coche {
            self.client.put(url)
        } else {
            self.client.delete(url)
        };

        requete
            .bearer_auth(&self.secret)
            .send()
            .await?
            .error_for_status()?;

        Ok(())
    }
}
