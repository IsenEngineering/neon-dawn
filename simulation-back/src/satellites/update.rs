use super::SatellitePool;
use crate::{
    events::SatelliteEvent,
    satellites::{Rgb, SatelliteError, Vector3},
};
use anyhow::Result;
use serde::Deserialize;
use std::collections::HashMap;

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

impl SatellitePool {
    pub async fn update_appearance(
        &mut self,
        team_id: &str,
        name: &String,
        update: AppearanceUpdate,
    ) -> Result<(), SatelliteError> {
        if let Some(new_name) = &update.name
            && new_name != name
        {
            let reader = self.teams.read().await;
            let satellite = reader
                .get(team_id)
                .and_then(|s| s.iter().find(|s| &s.name == new_name));
            if satellite.is_some() {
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

        let new_name = update.name.filter(|n| n != name);
        let color = update.color;
        if let Some(new_name) = &new_name {
            satellite.name = new_name.clone();
        }
        if let Some(color) = color {
            satellite.color = color;
        }
        if let Some(event) = SatelliteEvent::updated(team_id, name, new_name, color, None, None) {
            self.emit(event);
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

        if let Some(event) =
            SatelliteEvent::updated(team_id, name, None, None, update.position, update.rotation)
        {
            self.emit(event);
        }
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
            if let Some(event) = SatelliteEvent::updated(
                team_id,
                &name,
                None,
                None,
                update.position,
                update.rotation,
            ) {
                self.emit(event);
            }
            satellite.apply_transform(update);
        }
        Ok(())
    }
}
