use crate::{
    events::{SatelliteEvent, WireSatellite},
    satellites::events::{EVENT_CAPACITY, Pending},
};
use anyhow::Result;
use serde::{Deserialize, Serialize};
use std::{
    collections::HashMap,
    sync::{Arc, Mutex},
};
use tokio::sync::{RwLock, broadcast};

mod errors;
mod events;
mod fs;
mod update;

pub use errors::SatelliteError;
pub use update::{AppearanceUpdate, TransformUpdate};

pub type Vector3 = [f64; 3];
pub type Rgb = [u8; 3];

const MAX_NAME_LETTERS: usize = 4;
const MAX_NAME_DIGITS: usize = 6;

fn is_valid_name(name: &str) -> bool {
    let mut letters = 0;
    let mut digits = 0;
    for c in name.chars() {
        match c {
            'A'..='Z' => letters += 1,
            '0'..='9' => digits += 1,
            _ => return false,
        }
    }
    (letters + digits) > 0 && letters <= MAX_NAME_LETTERS && digits <= MAX_NAME_DIGITS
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

#[allow(unused)]
#[derive(Clone)]
pub struct SatellitePool {
    teams: Arc<RwLock<HashMap<String, Vec<Satellite>>>>,
    max_per_team: usize,
    events: broadcast::Sender<Arc<str>>,
    pending: Arc<Mutex<Pending>>,
}

#[allow(unused)]
impl SatellitePool {
    pub fn new(max_per_team: usize) -> Self {
        let teams = Arc::new(RwLock::new(HashMap::new()));
        let (events, _) = broadcast::channel(EVENT_CAPACITY);
        Self {
            teams,
            max_per_team,
            events,
            pending: Arc::default(),
        }
    }

    pub async fn list_satellites(&self, team_id: &str) -> Option<Vec<Satellite>> {
        let reader = self.teams.read().await;

        reader.get(team_id).and_then(|s| Some(s.clone()))
    }
    pub async fn all_satellites(&self) -> Vec<(String, Satellite)> {
        let reader = self.teams.read().await;

        reader
            .iter()
            .flat_map(|(team, satellites)| {
                satellites.iter().map(move |s| (team.clone(), s.clone()))
            })
            .collect()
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
        if !is_valid_name(&satellite.name) {
            return Err(SatelliteError::InvalidName);
        }

        let event = SatelliteEvent::Added {
            team: team_id.clone(),
            satellite: WireSatellite::from(&satellite),
        };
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
        self.emit(event);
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

        let removed = satellites.remove(index);
        self.emit(SatelliteEvent::Removed {
            team: team_id.to_owned(),
            name: name.clone(),
        });
        Ok(removed)
    }
}
