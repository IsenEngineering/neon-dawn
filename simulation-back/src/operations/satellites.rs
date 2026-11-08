use super::{OpResult, claim_cooldown, resolve_team, valider_objectif};
use crate::{
    Etat,
    cooldown::Action,
    satellites::{AppearanceUpdate, Satellite, SatelliteError, TransformUpdate, Vector3},
};
use axum::http::StatusCode;
use std::collections::HashMap;

pub async fn list(etat: &Etat, token: &String) -> OpResult<Vec<Satellite>> {
    let team_id = resolve_team(etat, token).await?;

    Ok(etat
        .satellites_pool
        .list_satellites(&team_id)
        .await
        .unwrap_or_default())
}

/// Register a new satellite for a given team
pub async fn register(etat: &Etat, token: &String, name: String) -> OpResult<()> {
    let team_id = resolve_team(etat, token).await?;
    claim_cooldown(etat, Action::Register, &team_id, &name)?;

    let satellite = Satellite {
        name,
        position: [0f64, 0f64, 0f64],
        rotation: [0f64, 0f64, 0f64],
        color: [255u8, 255u8, 255u8],
    };

    etat.satellites_pool
        .register(team_id.clone(), satellite)
        .await
        .map_err(|e| (StatusCode::BAD_REQUEST, e.to_string()))?;

    valider_objectif(etat, &team_id, 0x01);
    Ok(())
}

/// Delete satellite for a given team
pub async fn delete(etat: &Etat, token: &String, name: &String) -> OpResult<String> {
    let team_id = resolve_team(etat, token).await?;

    let removed = etat
        .satellites_pool
        .remove(&team_id, name)
        .await
        .map(|s| s.name)
        .map_err(|e| (StatusCode::NOT_FOUND, e.to_string()))?;

    etat.stats.forget(&team_id, name);
    Ok(removed)
}

/// Update a given satellite's apperance (name, color)
pub async fn customize(
    etat: &Etat,
    token: &String,
    name: &String,
    update: AppearanceUpdate,
) -> OpResult<()> {
    let team_id = resolve_team(etat, token).await?;
    claim_cooldown(etat, Action::Customize, &team_id, name)?;

    etat.satellites_pool
        .update_appearance(&team_id, name, update)
        .await
        .map_err(|e| match e {
            SatelliteError::NotFound => (StatusCode::NOT_FOUND, e.to_string()),
            SatelliteError::NameTaken => (StatusCode::CONFLICT, e.to_string()),
            _ => (StatusCode::BAD_REQUEST, e.to_string()),
        })
}

/// Update a given satellite's position and rotation
pub async fn controller(
    etat: &Etat,
    token: &String,
    name: &String,
    update: TransformUpdate,
) -> OpResult<()> {
    let team_id = resolve_team(etat, token).await?;

    let (position_updated, rotation_updated) =
        (update.position.is_some(), update.rotation.is_some());
    let position = update.position;
    let r = etat
        .satellites_pool
        .update_transform(&team_id, name, update)
        .await
        .map_err(|e| match e {
            SatelliteError::NotFound => (StatusCode::NOT_FOUND, e.to_string()),
            _ => (StatusCode::BAD_REQUEST, e.to_string()),
        })?;

    if let Some(position) = position {
        etat.stats.push(&team_id, name, position);
    }
    if position_updated {
        valider_objectif(etat, &team_id, 0x02);
    }
    if rotation_updated {
        valider_objectif(etat, &team_id, 0x03);
    }

    Ok(r)
}

/// Update multiple given satellite's position and rotation
pub async fn controllers(
    etat: &Etat,
    token: &String,
    updates: HashMap<String, TransformUpdate>,
) -> OpResult<()> {
    let team_id = resolve_team(etat, token).await?;

    let positions: Vec<(String, Vector3)> = updates
        .iter()
        .filter_map(|(name, u)| u.position.map(|p| (name.clone(), p)))
        .collect();

    etat.satellites_pool
        .update_transforms(&team_id, updates)
        .await
        .map_err(|e| match e {
            SatelliteError::NotFound => (StatusCode::NOT_FOUND, e.to_string()),
            _ => (StatusCode::BAD_REQUEST, e.to_string()),
        })?;

    for (name, position) in positions {
        etat.stats.push(&team_id, &name, position);
    }
    Ok(())
}

/// Make a given satellite ping via increasing the brigness of its LED
pub async fn ping(etat: &Etat, token: &String, name: String) -> OpResult<()> {
    let team_id = resolve_team(etat, token).await?;
    claim_cooldown(etat, Action::Ping, &team_id, &name)?;

    etat.satellites_pool
        .ping(&team_id, name)
        .await
        .map_err(|e| (StatusCode::NOT_FOUND, e.to_string()))
}
