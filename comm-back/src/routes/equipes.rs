use crate::{Etat, inscriptions::Equipe};
use axum::{
    Json,
    extract::{Path, State},
    http::StatusCode,
};
use tracing::{Level, event};

use super::admin::{EquipePayload, NouvelleEquipe};

pub async fn lister(State(etat): State<Etat>) -> Json<Vec<Equipe>> {
    let inscriptions = etat.inscriptions.read().await;

    Json(inscriptions.equipes())
}

pub async fn creer(
    State(etat): State<Etat>,
    Json(payload): Json<NouvelleEquipe>,
) -> Result<(StatusCode, Json<Equipe>), StatusCode> {
    let nom = payload.nom.trim().to_string();
    if nom.is_empty() {
        return Err(StatusCode::BAD_REQUEST);
    }

    let mut inscriptions = etat.inscriptions.write().await;

    if !inscriptions.parametres().creation_equipes {
        return Err(StatusCode::FORBIDDEN);
    }

    match inscriptions.creer_equipe(nom).await {
        Ok(equipe) => Ok((StatusCode::CREATED, Json(equipe))),
        Err(e) => {
            event!(Level::ERROR, "Inscriptions::creer_equipe {}", e);
            Err(StatusCode::INTERNAL_SERVER_ERROR)
        }
    }
}

/// rejoint une équipe (ou la quitte avec `equipe_id: null`) depuis le billet du participant
pub async fn rejoindre(
    State(etat): State<Etat>,
    Path(id): Path<String>,
    Json(payload): Json<EquipePayload>,
) -> Result<StatusCode, StatusCode> {
    let mut inscriptions = etat.inscriptions.write().await;

    if !inscriptions.parametres().endpoint_equipes {
        return Err(StatusCode::FORBIDDEN);
    }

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
