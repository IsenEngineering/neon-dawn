use std::path::PathBuf;
use std::time::{SystemTime, UNIX_EPOCH};

use super::random_string;
use crate::auth::oidc::SessionData;
use anyhow::Result;

fn sessions_dir() -> PathBuf {
    let data_path = std::env::var("DATASTORE_PATH").unwrap_or("./data".to_string());
    PathBuf::from(data_path).join("sessions")
}

/// les identifiants de session sont générés en URL-safe base64 :
/// tout autre caractère est rejeté pour empêcher une traversée de chemin via le cookie.
fn chemin_session(session: &str) -> Option<PathBuf> {
    let valide = !session.is_empty()
        && session
            .chars()
            .all(|c| c.is_ascii_alphanumeric() || c == '-' || c == '_');

    valide.then(|| sessions_dir().join(format!("{session}.json")))
}

fn expiree(data: &SessionData) -> bool {
    let maintenant = SystemTime::now()
        .duration_since(UNIX_EPOCH)
        .map(|d| d.as_secs())
        .unwrap_or(0);

    data.expires_at
        .is_none_or(|expiration| expiration < maintenant)
}

/// creates a new session given a session data
pub async fn new_session(data: &SessionData) -> Result<String> {
    let session = random_string(Some(32));
    let content = serde_json::to_string(data)?;

    tokio::fs::create_dir_all(sessions_dir()).await?;
    let session_path = chemin_session(&session).expect("random_string produces a valid session id");
    tokio::fs::write(session_path, content).await?;

    Ok(session)
}

pub async fn read_session(session: &str) -> Result<Option<SessionData>> {
    let Some(session_path) = chemin_session(session) else {
        return Ok(None);
    };

    if !session_path.exists() {
        return Ok(None);
    }
    let content = tokio::fs::read(&session_path).await?;
    let data: SessionData = serde_json::from_slice(&content)?;

    if expiree(&data) {
        remove_session(session).await?;
        return Ok(None);
    }

    Ok(Some(data))
}

/// checks if a session exists returning session's email
pub async fn check_session(session: &str) -> Result<Option<String>> {
    Ok(read_session(session).await?.map(|data| data.email))
}

pub async fn remove_session(session: &str) -> Result<usize> {
    let Some(session_path) = chemin_session(session) else {
        return Ok(0);
    };

    if !session_path.exists() {
        return Ok(0);
    }

    tokio::fs::remove_file(session_path).await?;
    Ok(1)
}
