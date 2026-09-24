use anyhow::{Result, anyhow};
use base64::Engine;
use serde::{Deserialize, Serialize};
use std::{collections::HashMap, path::PathBuf};

#[derive(Serialize, Deserialize, Debug, Clone)]
#[serde(rename_all = "lowercase")]
pub enum Campus {
    Toulon,
    Marseille,
}

#[derive(Serialize, Deserialize, Debug, Clone)]
pub struct Inscription {
    pub email: String,
    pub nom: String,
    pub prenom: String,
    pub promotion: String,
    pub campus: Campus,
    pub affinite_programmation: u32,
    pub droit_image: bool,
    pub engagement_reglement: bool,
    pub valide: bool,
}

#[derive(Serialize, Deserialize)]
pub struct Inscriptions {
    inscriptions: HashMap<String, Inscription>,
    nombre_inscrits: u16,
    limite_inscrits: u16,
}

fn random_string(n: usize) -> String {
    let mut bytes = vec![0u8; n];
    rand::fill(&mut bytes);

    base64::engine::general_purpose::URL_SAFE_NO_PAD.encode(bytes)
}

impl Inscriptions {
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
            },
        }
    }

    pub fn ticket(&self, id: String) -> Option<&Inscription> {
        self.inscriptions.get(&id)
    }
    pub fn list(&self) -> HashMap<String, Inscription> {
        self.inscriptions.clone()
    }
    pub async fn nouvelle_inscription(&mut self, formulaire: Inscription) -> Result<String> {
        if self.nombre_inscrits + 1 > self.limite_inscrits {
            return Err(anyhow!("Le nombre d'inscrit a atteint son maximum."));
        }
        let token = random_string(32);
        self.inscriptions.insert(token.clone(), formulaire);
        self.nombre_inscrits += 1;

        self.save().await?;

        Ok(token)
    }
    async fn save(&self) -> Result<()> {
        let data_path = std::env::var("DATASTORE_PATH").unwrap_or("./data".to_string());
        let path = PathBuf::from(data_path).join("inscriptions.json");

        let content = serde_json::to_string(&self)?;
        tokio::fs::write(path, content).await?;

        Ok(())
    }
}
