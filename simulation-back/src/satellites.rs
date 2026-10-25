use std::{collections::HashMap, fmt, path::PathBuf, sync::Arc};

use anyhow::Result;
use serde::{Deserialize, Serialize};
use tokio::sync::RwLock;

pub type Vector3 = [f64; 3];
pub type Rgb = [u8; 3];

#[derive(Deserialize)]
pub struct AppearanceUpdate {
    pub name: Option<String>,
    pub color: Option<Rgb>,
}

#[derive(Deserialize)]
pub struct TransformUpdate {
    pub position: Option<Vector3>,
    pub rotation: Option<Vector3>,
}

#[derive(Clone, Debug, Serialize, Deserialize)]
pub struct Satellite {
    pub name: String,
    pub position: Vector3,
    pub rotation: Vector3,
    pub color: Rgb,
}

impl Satellite {
    pub fn apply_transform(&mut self, update: TransformUpdate) {
        if let Some(position) = update.position {
            self.position = position;
        }
        if let Some(rotation) = update.rotation {
            self.rotation = rotation;
        }
    }
}

#[derive(Debug, PartialEq, Eq)]
pub enum SatelliteError {
    TeamFull { max: usize },
    NameTaken,
    NotFound,
}

impl fmt::Display for SatelliteError {
    fn fmt(&self, f: &mut fmt::Formatter<'_>) -> fmt::Result {
        match self {
            Self::TeamFull { max } => {
                write!(f, "l'équipe a déjà atteint la limite de {max} satellites")
            }
            Self::NameTaken => write!(f, "un satellite porte déjà ce nom de code dans l'équipe"),
            Self::NotFound => write!(f, "satellite ou équipe introuvable"),
        }
    }
}

impl std::error::Error for SatelliteError {}

#[allow(unused)]
#[derive(Clone)]
pub struct SatellitePool {
    teams: Arc<RwLock<HashMap<String, Vec<Satellite>>>>,
    max_per_team: usize,
}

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

        let pool = Self {
            teams,
            max_per_team,
        };
        Ok(pool)
    }
    pub fn new(max_per_team: usize) -> Self {
        let teams = Arc::new(RwLock::new(HashMap::new()));
        Self {
            teams,
            max_per_team,
        }
    }

    pub async fn list_satellites(&self, team_id: &str) -> Option<Vec<Satellite>> {
        let reader = self.teams.read().await;

        reader.get(team_id).and_then(|s| Some(s.clone()))
    }
    pub async fn get_satellite(&self, team_id: &str, name: &str) -> Option<Satellite> {
        let reader = self.teams.read().await;

        reader.get(team_id).and_then(|v| {
            v.iter()
                .find(|s| &s.name == name)
                .and_then(|s| Some(s.clone()))
        })
    }

    pub async fn register(
        &mut self,
        team_id: String,
        satellite: Satellite,
    ) -> Result<(), SatelliteError> {
        let mut writer = self.teams.write().await;
        let satellites = writer.entry(team_id).or_default();

        if satellites.len() >= self.max_per_team {
            return Err(SatelliteError::TeamFull {
                max: self.max_per_team,
            });
        }
        if satellites.iter().any(|s| s.name == satellite.name) {
            return Err(SatelliteError::NameTaken);
        }

        satellites.push(satellite);
        Ok(())
    }

    pub async fn remove(
        &mut self,
        team_id: &str,
        name: &String,
    ) -> Result<Satellite, SatelliteError> {
        let mut writer = self.teams.write().await;

        let satellites = writer.get_mut(team_id).ok_or(SatelliteError::NotFound)?;
        let index = satellites
            .iter()
            .position(|s| &s.name == name)
            .ok_or(SatelliteError::NotFound)?;

        Ok(satellites.remove(index))
    }

    pub async fn update_appearance(
        &mut self,
        team_id: &str,
        name: &String,
        update: AppearanceUpdate,
    ) -> Result<(), SatelliteError> {
        if let Some(new_name) = &update.name {
            let reader = self.teams.read().await;
            let satellite = reader
                .get(team_id)
                .and_then(|s| s.iter().find(|s| &s.name == name));
            if new_name != name && satellite.is_some() {
                return Err(SatelliteError::NameTaken);
            }
        }

        let mut writer = self.teams.write().await;
        let satellite = writer
            .get_mut(team_id)
            .and_then(|s| s.iter_mut().find(|s| &s.name == name));
        let Some(satellite) = satellite else {
            return Err(SatelliteError::NotFound);
        };

        if let Some(new_name) = update.name {
            satellite.name = new_name;
        }
        if let Some(color) = update.color {
            satellite.color = color;
        }

        Ok(())
    }

    pub async fn update_transform(
        &mut self,
        team_id: &str,
        name: &String,
        update: TransformUpdate,
    ) -> Result<(), SatelliteError> {
        let mut writer = self.teams.write().await;
        let satellite = writer
            .get_mut(team_id)
            .and_then(|s| s.iter_mut().find(|s| &s.name == name));
        let Some(satellite) = satellite else {
            return Err(SatelliteError::NotFound);
        };

        satellite.apply_transform(update);

        Ok(())
    }

    /// Tout ou rien : si un satellite est introuvable, aucune modification n'est appliquée.
    pub async fn update_transforms(
        &mut self,
        team_id: &str,
        updates: HashMap<String, TransformUpdate>,
    ) -> Result<(), SatelliteError> {
        {
            let reader = self.teams.read().await;
            if updates.iter().any(|(name, _)| {
                reader
                    .get(team_id)
                    .and_then(|s| s.iter().find(|s| &s.name == name))
                    .is_none()
            }) {
                return Err(SatelliteError::NotFound);
            }
        }

        let mut writer = self.teams.write().await;
        for (name, update) in updates {
            let s = writer
                .get_mut(team_id)
                .and_then(|s| s.iter_mut().find(|s| s.name == name));

            let Some(satellite) = s else {
                return Err(SatelliteError::NotFound);
            };
            satellite.apply_transform(update);
        }
        Ok(())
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
