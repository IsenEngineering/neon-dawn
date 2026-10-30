use crate::{
    Etat,
    inscriptions::{EquipeResume, Inscriptions, nouveau_token},
};
use axum::{
    Json,
    extract::{Path, State},
    http::StatusCode,
};
use serde::{Deserialize, Serialize};
use tracing::{Level, event};

#[derive(Deserialize)]
pub struct NouvelleEquipeParticipant {
    pub nom: String,
    /// E-mail de l'inscription du participant qui crée l'équipe et en devient membre.
    pub email: String,
    pub pin: Option<String>,
}

#[derive(Serialize)]
pub struct EquipeDuParticipant {
    /// Token de l'équipe, à transmettre pour interagir avec ses satellites.
    pub id: String,
    pub nom: String,
}

#[derive(Deserialize)]
pub struct RejoindreEquipe {
    pub email: String,
    pub equipe_id: String,
    pub pin: Option<String>,
}

/// Un PIN vide est considéré comme absent, sinon il contient 4 chiffres maximum.
fn valider_pin(pin: Option<String>) -> Result<Option<String>, StatusCode> {
    let Some(pin) = pin.map(|p| p.trim().to_string()).filter(|p| !p.is_empty()) else {
        return Ok(None);
    };
    if pin.len() > 4 || !pin.chars().all(|c| c.is_ascii_digit()) {
        return Err(StatusCode::BAD_REQUEST);
    }

    Ok(Some(pin))
}

/// Renvoie l'identifiant de l'inscription du participant, s'il n'a pas encore d'équipe.
fn participant_sans_equipe(inscriptions: &Inscriptions, email: &str) -> Result<String, StatusCode> {
    let Some(token) = inscriptions.token_par_email(email) else {
        return Err(StatusCode::NOT_FOUND);
    };
    let Some(inscription) = inscriptions.ticket(token.clone()) else {
        return Err(StatusCode::NOT_FOUND);
    };
    if !inscription.valide {
        return Err(StatusCode::UNPROCESSABLE_ENTITY);
    }
    // un participant déjà rattaché ne peut pas changer d'équipe
    if inscription.equipe_id.is_some() {
        return Err(StatusCode::CONFLICT);
    }

    Ok(token)
}

pub async fn lister(State(etat): State<Etat>) -> Json<Vec<EquipeResume>> {
    let inscriptions = etat.inscriptions.read().await;

    Json(inscriptions.equipes())
}

pub async fn creer(
    State(etat): State<Etat>,
    Json(payload): Json<NouvelleEquipeParticipant>,
) -> Result<(StatusCode, Json<EquipeResume>), StatusCode> {
    let nom = payload.nom.trim().to_string();
    if nom.is_empty() {
        return Err(StatusCode::BAD_REQUEST);
    }
    let pin = valider_pin(payload.pin)?;

    let mut inscriptions = etat.inscriptions.write().await;

    if !inscriptions.parametres().creation_equipes {
        return Err(StatusCode::FORBIDDEN);
    }

    let token = participant_sans_equipe(&inscriptions, &payload.email)?;

    // l'équipe doit exister côté simulation avant d'être enregistrée ici, le verrou est gardé pour éviter une double création
    let equipe_id = nouveau_token();
    if let Err(e) = etat.simulation.ajouter_equipe(&equipe_id).await {
        event!(Level::ERROR, "Simulation::ajouter_equipe {}", e);
        return Err(StatusCode::BAD_GATEWAY);
    }

    match inscriptions
        .creer_equipe_pour(&token, equipe_id, nom, pin)
        .await
    {
        Ok(equipe) => Ok((StatusCode::CREATED, Json(equipe))),
        Err(e) => {
            event!(Level::ERROR, "Inscriptions::creer_equipe_pour {}", e);
            Err(StatusCode::INTERNAL_SERVER_ERROR)
        }
    }
}

/// Renvoie l'équipe du participant identifié par son billet, une fois le hackathon démarré.
pub async fn du_participant(
    State(etat): State<Etat>,
    Path(id): Path<String>,
) -> Result<Json<EquipeDuParticipant>, StatusCode> {
    let inscriptions = etat.inscriptions.read().await;

    if !inscriptions.parametres().endpoint_equipes {
        return Err(StatusCode::FORBIDDEN);
    }

    let equipe_id = inscriptions
        .ticket(id)
        .and_then(|inscription| inscription.equipe_id.clone())
        .ok_or(StatusCode::NOT_FOUND)?;
    let equipe = inscriptions
        .equipe(&equipe_id)
        .ok_or(StatusCode::NOT_FOUND)?;

    Ok(Json(EquipeDuParticipant {
        id: equipe.id.clone(),
        nom: equipe.nom.clone(),
    }))
}

/// Rattache le participant identifié par son e-mail à une équipe, protégée par un PIN si besoin.
/// Un participant ne peut ni changer d'équipe ni la quitter : seul un admin peut le faire.
pub async fn rejoindre(
    State(etat): State<Etat>,
    Json(payload): Json<RejoindreEquipe>,
) -> Result<StatusCode, StatusCode> {
    let pin = valider_pin(payload.pin)?;

    let mut inscriptions = etat.inscriptions.write().await;

    if !inscriptions.parametres().creation_equipes {
        return Err(StatusCode::FORBIDDEN);
    }

    let Some(equipe) = inscriptions.equipe(&payload.equipe_id) else {
        return Err(StatusCode::BAD_REQUEST);
    };
    if let Some(pin_attendu) = &equipe.pin {
        if pin.as_deref() != Some(pin_attendu.as_str()) {
            return Err(StatusCode::UNAUTHORIZED);
        }
    }

    let token = participant_sans_equipe(&inscriptions, &payload.email)?;

    match inscriptions
        .definir_equipe(&token, Some(payload.equipe_id))
        .await
    {
        Ok(true) => Ok(StatusCode::NO_CONTENT),
        Ok(false) => Err(StatusCode::NOT_FOUND),
        Err(e) => {
            event!(Level::ERROR, "Inscriptions::definir_equipe {}", e);
            Err(StatusCode::INTERNAL_SERVER_ERROR)
        }
    }
}
