use crate::{Etat, inscriptions::Inscription};
use axum::{Json, extract::State, http::StatusCode};
use tracing::{Level, event};

pub async fn handle(
    State(etat): State<Etat>,
    Json(mut inscription): Json<Inscription>,
) -> Result<(StatusCode, String), (StatusCode, String)> {
    if !inscription.engagement_reglement {
        return Err((
            StatusCode::BAD_REQUEST,
            "Vous devez accepter le règlement pour avoir un ticket".to_string(),
        ));
    }
    if inscription.affinite_programmation > 4 {
        return Err((
            StatusCode::BAD_REQUEST,
            "affinite_programmation > 4".to_string(),
        ));
    }
    if inscription.nom.len() <= 2
        || inscription.prenom.len() <= 2
        || !inscription.email.contains("@")
        || !inscription.email.contains(".")
    {
        return Err((
            StatusCode::BAD_REQUEST,
            "Vous n'avez pas rempli correctement les champs.".to_string(),
        ));
    }

    inscription.valide = false;

    let mut inscriptions = etat.inscriptions.write().await;

    let nom = inscription.nom.clone();
    let token = inscriptions
        .nouvelle_inscription(inscription)
        .await
        .map_err(|e| {
            event!(Level::DEBUG, "Inscriptions::nouvelle_inscription {:?}", e);
            (StatusCode::INTERNAL_SERVER_ERROR, e.to_string())
        })?;
    event!(Level::INFO, "Nouvelle inscription ({})", nom);

    Ok((StatusCode::CREATED, token))
}
