use crate::{Etat, cooldown::Action};
use axum::http::StatusCode;
use tracing::{Level, event};

pub mod events;
pub mod laser;
pub mod satellites;

/// Erreur d'opération, exprimée avec le code HTTP qui lui correspond.
pub type OpResult<T> = Result<T, (StatusCode, String)>;

pub async fn resolve_team(etat: &Etat, token: &String) -> OpResult<String> {
    etat.team_pool.id_from_token(token).await.ok_or((
        StatusCode::UNAUTHORIZED,
        "L'équipe n'est pas valide".to_string(),
    ))
}

/// Coche un objectif pour l'équipe. Sans effet si l'objectif est déjà validé.
pub fn valider_objectif(etat: &Etat, team: &str, objectif: u8) {
    let mut progress = etat.challenges.lock().unwrap_or_else(|e| e.into_inner());
    if let Ok(false) = progress.is_challenge_checked(objectif, team)
        && progress.check_challenge(objectif, team).is_ok()
    {
        event!(Level::INFO, team, objectif, "objectif validé");
    }
}

pub fn claim_cooldown(etat: &Etat, action: Action, team: &str, name: &str) -> OpResult<()> {
    etat.cooldowns
        .claim(action, team, name)
        .map_err(|remaining| {
            (
                StatusCode::TOO_MANY_REQUESTS,
                format!("Trop rapide, réessaie dans {} ms", remaining.as_millis()),
            )
        })
}
