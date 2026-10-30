use crate::{
    Etat,
    inscriptions::{EquipeResume, Inscription, Parametres, nouveau_token},
};
use axum::{
    Json,
    extract::{Path, State},
    http::StatusCode,
};
use serde::Deserialize;
use std::collections::HashMap;
use tracing::{Level, event};

#[derive(Deserialize)]
pub struct ValidationPayload {
    pub valide: bool,
}

#[derive(Deserialize)]
pub struct EquipePayload {
    pub equipe_id: Option<String>,
}

#[derive(Deserialize)]
pub struct NouvelleEquipe {
    pub nom: String,
}

pub async fn lire_parametres(State(etat): State<Etat>) -> Json<Parametres> {
    let inscriptions = etat.inscriptions.read().await;

    Json(inscriptions.parametres())
}

pub async fn definir_parametres(
    State(etat): State<Etat>,
    Json(parametres): Json<Parametres>,
) -> Result<StatusCode, StatusCode> {
    let mut inscriptions = etat.inscriptions.write().await;

    match inscriptions.definir_parametres(parametres).await {
        Ok(()) => Ok(StatusCode::NO_CONTENT),
        Err(e) => {
            event!(Level::ERROR, "Inscriptions::definir_parametres {}", e);
            Err(StatusCode::INTERNAL_SERVER_ERROR)
        }
    }
}

pub async fn lister_inscrits(State(etat): State<Etat>) -> Json<HashMap<String, Inscription>> {
    let inscriptions = etat.inscriptions.read().await;

    Json(inscriptions.list())
}

pub async fn definir_validation(
    State(etat): State<Etat>,
    Path(id): Path<String>,
    Json(payload): Json<ValidationPayload>,
) -> Result<StatusCode, StatusCode> {
    let mut inscriptions = etat.inscriptions.write().await;

    match inscriptions
        .definir_billet_valide(&id, payload.valide)
        .await
    {
        Ok(true) => Ok(StatusCode::NO_CONTENT),
        Ok(false) => Err(StatusCode::NOT_FOUND),
        Err(e) => {
            event!(Level::ERROR, "Inscriptions::definir_billet_valide {}", e);
            Err(StatusCode::INTERNAL_SERVER_ERROR)
        }
    }
}

pub async fn definir_equipe(
    State(etat): State<Etat>,
    Path(id): Path<String>,
    Json(payload): Json<EquipePayload>,
) -> Result<StatusCode, StatusCode> {
    let mut inscriptions = etat.inscriptions.write().await;

    if let Some(equipe_id) = &payload.equipe_id {
        if !inscriptions.equipe_existe(equipe_id) {
            return Err(StatusCode::BAD_REQUEST);
        }
    }

    match inscriptions.definir_equipe(&id, payload.equipe_id).await {
        Ok(true) => Ok(StatusCode::NO_CONTENT),
        Ok(false) => Err(StatusCode::NOT_FOUND),
        Err(e) => {
            event!(Level::ERROR, "Inscriptions::definir_equipe {}", e);
            Err(StatusCode::INTERNAL_SERVER_ERROR)
        }
    }
}

pub async fn lister_equipes(State(etat): State<Etat>) -> Json<Vec<EquipeResume>> {
    let inscriptions = etat.inscriptions.read().await;

    Json(inscriptions.equipes())
}

pub async fn creer_equipe(
    State(etat): State<Etat>,
    Json(payload): Json<NouvelleEquipe>,
) -> Result<(StatusCode, Json<EquipeResume>), StatusCode> {
    let nom = payload.nom.trim().to_string();
    if nom.is_empty() {
        return Err(StatusCode::BAD_REQUEST);
    }

    let id = nouveau_token();
    if let Err(e) = etat.simulation.ajouter_equipe(&id).await {
        event!(Level::ERROR, "Simulation::ajouter_equipe {}", e);
        return Err(StatusCode::BAD_GATEWAY);
    }

    let mut inscriptions = etat.inscriptions.write().await;

    match inscriptions.creer_equipe(id, nom).await {
        Ok(equipe) => Ok((StatusCode::CREATED, Json(equipe))),
        Err(e) => {
            event!(Level::ERROR, "Inscriptions::creer_equipe {}", e);
            Err(StatusCode::INTERNAL_SERVER_ERROR)
        }
    }
}
