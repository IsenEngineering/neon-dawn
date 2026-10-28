use crate::Etat;
use axum::http::StatusCode;

pub mod events;
pub mod laser;
pub mod satellites;

/// Erreur d'opération, exprimée avec le code HTTP qui lui correspond.
pub type OpResult<T> = Result<T, (StatusCode, String)>;

pub fn resolve_team<'a>(etat: &'a Etat, token: &String) -> OpResult<&'a String> {
    etat.team_pool.id_from_token(token).ok_or((
        StatusCode::UNAUTHORIZED,
        "L'équipe n'est pas valide".to_string(),
    ))
}
