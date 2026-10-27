use crate::satellites::{Rgb, Satellite, Vector3};
use serde::{Serialize, Serializer, ser::SerializeSeq};
use std::collections::HashMap;

/// Positions et rotations envoyées avec 4 décimales.
const PRECISION: f64 = 10_000.0;

pub type WireVec3 = [f32; 3];

fn quantize(v: Vector3) -> WireVec3 {
    v.map(|x| ((x * PRECISION).round() / PRECISION) as f32)
}

fn to_hex(color: Rgb) -> String {
    format!("{:02x}{:02x}{:02x}", color[0], color[1], color[2])
}

/// Format compact : `[nom, position, rotation, couleur_hex]`.
#[derive(Clone, Debug, Serialize)]
pub struct WireSatellite(pub String, pub WireVec3, pub WireVec3, pub String);

impl From<&Satellite> for WireSatellite {
    fn from(satellite: &Satellite) -> Self {
        Self(
            satellite.name.clone(),
            quantize(satellite.position),
            quantize(satellite.rotation),
            to_hex(satellite.color),
        )
    }
}

/// Évènements diffusés à chaque modification du pool.
///
/// Sur le réseau, chaque évènement est un tableau plat : le type en premier, puis les
/// données dans un ordre fixe (les champs absents valent `null`) :
///
/// - `["s", [[équipe, [satellite, ...]], ...]]`
/// - `["a", équipe, nom, position, rotation, couleur]`
/// - `["r", équipe, nom]`
/// - `["p", équipe, nom]`
/// - `["l", équipe, nom]`
/// - `["u", équipe, nom, nouveau_nom, couleur, position, rotation]`
///
/// avec `satellite = [nom, position, rotation, couleur]`.
#[derive(Clone, Debug)]
pub enum SatelliteEvent {
    /// État complet d'une équipe, à envoyer à un client qui se connecte ou se resynchronise.
    Sync {
        teams: HashMap<String, Vec<WireSatellite>>,
    },
    Added {
        team: String,
        satellite: WireSatellite,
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
        new_name: Option<String>,
        color: Option<String>,
        position: Option<WireVec3>,
        rotation: Option<WireVec3>,
    },
}

impl Serialize for SatelliteEvent {
    fn serialize<S: Serializer>(&self, serializer: S) -> Result<S::Ok, S::Error> {
        match self {
            Self::Sync { teams } => {
                let teams: Vec<(&String, &Vec<WireSatellite>)> = teams.iter().collect();
                let mut seq = serializer.serialize_seq(Some(2))?;
                seq.serialize_element("s")?;
                seq.serialize_element(&teams)?;
                seq.end()
            }
            Self::Added {
                team,
                satellite: WireSatellite(name, position, rotation, color),
            } => {
                let mut seq = serializer.serialize_seq(Some(6))?;
                seq.serialize_element("a")?;
                seq.serialize_element(team)?;
                seq.serialize_element(name)?;
                seq.serialize_element(position)?;
                seq.serialize_element(rotation)?;
                seq.serialize_element(color)?;
                seq.end()
            }
            Self::Removed { team, name } => serialize_target(serializer, "r", team, name),
            Self::Ping { team, name } => serialize_target(serializer, "p", team, name),
            Self::Laser { team, name } => serialize_target(serializer, "l", team, name),
            Self::Updated {
                team,
                name,
                new_name,
                color,
                position,
                rotation,
            } => {
                let mut seq = serializer.serialize_seq(Some(7))?;
                seq.serialize_element("u")?;
                seq.serialize_element(team)?;
                seq.serialize_element(name)?;
                seq.serialize_element(new_name)?;
                seq.serialize_element(color)?;
                seq.serialize_element(position)?;
                seq.serialize_element(rotation)?;
                seq.end()
            }
        }
    }
}

fn serialize_target<S: Serializer>(
    serializer: S,
    kind: &str,
    team: &str,
    name: &str,
) -> Result<S::Ok, S::Error> {
    let mut seq = serializer.serialize_seq(Some(3))?;
    seq.serialize_element(kind)?;
    seq.serialize_element(team)?;
    seq.serialize_element(name)?;
    seq.end()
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
            color: color.map(to_hex),
            position: position.map(quantize),
            rotation: rotation.map(quantize),
        })
    }
}
