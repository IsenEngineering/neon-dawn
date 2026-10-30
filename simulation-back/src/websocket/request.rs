use crate::{
    Etat,
    operations::{OpResult, satellites},
    satellites::TransformUpdate,
};
use serde::Deserialize;
use std::collections::HashMap;
use tracing::{Level, event};

/// Requête entrante, ex. `{"action": "controller", "token": "...", "name": "ND0511", "data": {...}}`.
/// Aucune réponse n'est renvoyée : le résultat se lit dans les évènements.
/// Les autres actions restent disponibles sur les routes HTTP.
#[derive(Deserialize)]
#[serde(tag = "action", rename_all = "snake_case")]
enum Call {
    Controller {
        token: String,
        name: String,
        data: TransformUpdate,
    },
    Controllers {
        token: String,
        data: HashMap<String, TransformUpdate>,
    },
    Ping {
        token: String,
        name: String,
    },
}

/// Exécute une requête JSON. Les requêtes en erreur sont seulement journalisées.
pub async fn dispatch(etat: &Etat, text: &str) {
    let call = match serde_json::from_str::<Call>(text) {
        Ok(call) => call,
        Err(e) => {
            event!(Level::WARN, error = %e, "unreadable websocket request");
            return;
        }
    };

    if let Err((status, error)) = run(etat, call).await {
        event!(
            Level::WARN,
            status = status.as_u16(),
            error = %error,
            "websocket request failed"
        );
    }
}

async fn run(etat: &Etat, call: Call) -> OpResult<()> {
    match call {
        Call::Controller { token, name, data } => {
            satellites::controller(etat, &token, &name, data).await
        }
        Call::Controllers { token, data } => satellites::controllers(etat, &token, data).await,
        Call::Ping { token, name } => satellites::ping(etat, &token, name).await,
    }
}
