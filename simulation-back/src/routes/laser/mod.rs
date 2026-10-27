use crate::{
    Etat,
    satellites::{SatelliteError, Vector3},
};
use axum::{
    Json,
    extract::{Path, State},
    http::StatusCode,
};
use serde::Serialize;
use std::{
    f64::consts::{FRAC_PI_2, TAU},
    time::{SystemTime, UNIX_EPOCH},
};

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
    Iss,
    Earth { lat: f64, lng: f64 },
    Satellite { team: String, name: String },
}

#[derive(Serialize, Debug)]
pub struct LaserResponse {
    end: Vector3,
    hit: LaserHit,
}

/// Draw a laser beam from a given satellite and report what it touched
pub async fn handle(
    Path((token, name)): Path<(String, String)>,
    State(etat): State<Etat>,
) -> Result<Json<LaserResponse>, (StatusCode, String)> {
    let team_id = etat.team_pool.id_from_token(&token).ok_or((
        StatusCode::UNAUTHORIZED,
        "L'équipe n'est pas valide".to_string(),
    ))?;

    let origin = etat
        .satellites_pool
        .get_satellite(team_id, &name)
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
        if team == *team_id && satellite.name == name {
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
                },
            ));
        }
    }

    if let Some(t) = vec3::ray_sphere(origin.position, direction, EARTH_CENTER, EARTH_RADIUS) {
        let point = vec3::add(origin.position, vec3::scale(direction, t));
        let local = vec3::rotate_y(vec3::sub(point, EARTH_CENTER), -earth_angle);
        let (lat, lng) = vec3::lat_lng(local);
        hits.push((t, LaserHit::Earth { lat, lng }));
    }

    let iss_angle = (ISS_ANGULAR_SPEED * now) % TAU;
    let iss_position = [
        ISS_RADIUS * iss_angle.cos(),
        ISS_RADIUS * iss_angle.sin(),
        0.0,
    ];
    if let Some(t) = vec3::ray_sphere(origin.position, direction, iss_position, ISS_HIT_RADIUS) {
        hits.push((t, LaserHit::Iss));
    }

    let (end, hit) = match hits.into_iter().min_by(|a, b| a.0.total_cmp(&b.0)) {
        Some((t, hit)) => (vec3::add(origin.position, vec3::scale(direction, t)), hit),
        None => (
            vec3::add(origin.position, vec3::scale(direction, LASER_RANGE)),
            LaserHit::None,
        ),
    };

    etat.satellites_pool
        .laser(team_id, name)
        .await
        .map_err(|e| (StatusCode::NOT_FOUND, e.to_string()))?;

    let response = LaserResponse { end, hit };
    Ok(Json(response))
}
