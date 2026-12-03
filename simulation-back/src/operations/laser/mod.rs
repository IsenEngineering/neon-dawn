use super::{OpResult, claim_cooldown, resolve_team};
use crate::{
    Etat,
    cooldown::Action,
    operations::valider_objectif,
    satellites::{SatelliteError, Vector3},
};
use axum::http::StatusCode;
use serde::{Deserialize, Serialize};
use std::{
    f64::consts::{FRAC_PI_2, TAU},
    time::{SystemTime, UNIX_EPOCH},
};

mod reply;
mod vec3;

pub(self) const FORWARD: Vector3 = [-1.0, 0.0, 0.0];
pub(self) const LASER_RANGE: f64 = 100.0; // placeholder, must match the client RANGE
pub(self) const EARTH_CENTER: Vector3 = [0.0, 0.0, 0.0]; // desktop EARTH_POSITION
pub(self) const EARTH_RADIUS: f64 = 1.0;
pub(self) const EARTH_SPIN_SPEED: f64 = 0.01; // rad/s
pub(self) const SATELLITE_RADIUS: f64 = 0.05; // placeholder, tune to the satellite model bounds
pub(self) const ISS_RADIUS: f64 = 5.0;
pub(self) const ISS_ANGULAR_SPEED: f64 = 0.01; // rad/s
pub(self) const ISS_HIT_RADIUS: f64 = 0.1; // placeholder, tune to the ISS model bounds

#[derive(Serialize, Debug)]
#[serde(tag = "kind", rename_all = "lowercase")]
pub enum LaserHit {
    None,
    Iss {
        message: String,
    },
    Earth {
        lat: f64,
        lng: f64,
        message: String,
    },
    Satellite {
        team: String,
        name: String,
        message: String,
    },
}

#[derive(Serialize, Debug)]
pub struct LaserResponse {
    end: Vector3,
    hit: LaserHit,
}

#[derive(Deserialize, Default, Debug)]
pub struct LaserRequest {
    message: Option<String>,
}

/// Réponse d'une cible touchée. Placeholder : toujours le même texte pour l'instant.
fn reply(_sent: Option<&str>) -> String {
    "Hello, World!".to_string()
}

/// Draw a laser beam from a given satellite and report what it touched
pub async fn fire(
    etat: &Etat,
    token: &String,
    name: String,
    request: LaserRequest,
) -> OpResult<LaserResponse> {
    let sent = request.message.as_deref();
    let team_id = resolve_team(etat, token).await?;
    claim_cooldown(etat, Action::Laser, &team_id, &name)?;

    let origin = etat
        .satellites_pool
        .get_satellite(&team_id, &name)
        .await
        .ok_or((StatusCode::NOT_FOUND, SatelliteError::NotFound.to_string()))?;

    let direction = vec3::rotate_euler_xyz(vec3::normalize(FORWARD), origin.rotation);
    let now = SystemTime::now()
        .duration_since(UNIX_EPOCH)
        .unwrap_or_default()
        .as_secs_f64();
    let earth_angle = (FRAC_PI_2 + EARTH_SPIN_SPEED * now) % TAU;

    let mut hits: Vec<(f64, LaserHit)> = Vec::new();

    for (team, satellite) in etat.satellites_pool.all_satellites().await {
        if team == team_id && satellite.name == name {
            continue;
        }
        if let Some(t) = vec3::ray_sphere(
            origin.position,
            direction,
            satellite.position,
            SATELLITE_RADIUS,
        ) {
            hits.push((
                t,
                LaserHit::Satellite {
                    team,
                    name: satellite.name,
                    message: reply(sent),
                },
            ));
        }
    }

    if let Some(t) = vec3::ray_sphere(origin.position, direction, EARTH_CENTER, EARTH_RADIUS) {
        let point = vec3::add(origin.position, vec3::scale(direction, t));
        let local = vec3::rotate_y(vec3::sub(point, EARTH_CENTER), -earth_angle);
        let (lat, lng) = vec3::lat_lng(local);

        hits.push((
            t,
            LaserHit::Earth {
                lat,
                lng,
                message: "".to_string(),
            },
        ));
    }

    let iss_angle = (ISS_ANGULAR_SPEED * now) % TAU;
    let iss_position = [
        ISS_RADIUS * iss_angle.cos(),
        ISS_RADIUS * iss_angle.sin(),
        0.0,
    ];
    if let Some(t) = vec3::ray_sphere(origin.position, direction, iss_position, ISS_HIT_RADIUS) {
        hits.push((
            t,
            LaserHit::Iss {
                message: reply(sent),
            },
        ));
    }

    let (end, mut hit) = match hits.into_iter().min_by(|a, b| a.0.total_cmp(&b.0)) {
        Some((t, hit)) => (vec3::add(origin.position, vec3::scale(direction, t)), hit),
        None => (
            vec3::add(origin.position, vec3::scale(direction, LASER_RANGE)),
            LaserHit::None,
        ),
    };

    etat.satellites_pool
        .laser(&team_id, name)
        .await
        .map_err(|e| (StatusCode::NOT_FOUND, e.to_string()))?;

    // objectifs handle
    match &mut hit {
        LaserHit::Earth { lat, lng, message } => {
            let (lat, lng) = (lat.to_owned(), lng.to_owned());
            // validation du défi toucher la Terre
            valider_objectif(etat, &team_id, 0x06);
            if reply::close_to_toulon(lat, lng) {
                // validation du défi communication avec Toulon
                valider_objectif(etat, &team_id, 0x10);
                if let Some(msg) = sent {
                    let (msg, reussite) = reply::toulon(msg);
                    *message = msg;
                    if reussite {
                        // validation du défi unique Toulon.
                        valider_objectif(etat, &team_id, 0x15);
                    }
                } else {
                    let (msg, _reussite) = reply::toulon("");
                    *message = msg;
                }
            } else {
                // validation du défi triangulation
                let (msg, reussite) = reply::triangulation(lat, lng);
                *message = msg;
                if reussite {
                    valider_objectif(etat, &team_id, 0x13);
                }
            }
        }
        LaserHit::Iss { message: _ } => {
            valider_objectif(etat, &team_id, 0x0A);
        }
        LaserHit::Satellite {
            team,
            name: _,
            message: _,
        } => {
            if team != &team_id {
                valider_objectif(etat, &team_id, 0x0D);
            }
        }
        _ => {}
    }

    Ok(LaserResponse { end, hit })
}
