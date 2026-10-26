use std::collections::HashMap;

use serde::Serialize;

use crate::satellites::{Rgb, Satellite, Vector3};

/// Évènements diffusés à chaque modification du pool.
#[derive(Clone, Debug, Serialize)]
#[serde(tag = "type", rename_all = "snake_case")]
pub enum SatelliteEvent {
    /// État complet d'une équipe, à envoyer à un client qui se connecte ou se resynchronise.
    Sync {
        teams: HashMap<String, Vec<Satellite>>,
    },
    Added {
        team: String,
        satellite: Satellite,
    },
    Removed {
        team: String,
        name: String,
    },
    Ping {
        team: String,
        name: String,
    },
    Laser {
        team: String,
        name: String,
    },
    Updated {
        team: String,
        name: String,
        #[serde(skip_serializing_if = "Option::is_none")]
        new_name: Option<String>,
        #[serde(skip_serializing_if = "Option::is_none")]
        color: Option<Rgb>,
        #[serde(skip_serializing_if = "Option::is_none")]
        position: Option<Vector3>,
        #[serde(skip_serializing_if = "Option::is_none")]
        rotation: Option<Vector3>,
    },
}

impl SatelliteEvent {
    pub fn updated(
        team: &str,
        name: &str,
        new_name: Option<String>,
        color: Option<Rgb>,
        position: Option<Vector3>,
        rotation: Option<Vector3>,
    ) -> Option<Self> {
        if new_name.is_none() && color.is_none() && position.is_none() && rotation.is_none() {
            return None;
        }
        Some(Self::Updated {
            team: team.to_owned(),
            name: name.to_owned(),
            new_name,
            color,
            position,
            rotation,
        })
    }
}
