//! Connexion WebSocket sur `/api/ws`.
//!
//! - Serveur -> client : chaque message texte est un batch d'évènements (même format que SSE),
//!   le premier étant toujours le snapshot `sync`.
//! - Client -> serveur : chaque message texte est une requête JSON. Aucune réponse n'est renvoyée
//!   (voir `request.rs`).

mod request;

use crate::{Etat, operations::events};
use axum::{
    extract::{
        State,
        ws::{Message, WebSocket, WebSocketUpgrade},
    },
    response::Response,
};
use futures_util::{SinkExt, StreamExt};

pub async fn handle(ws: WebSocketUpgrade, State(etat): State<Etat>) -> Response {
    ws.on_upgrade(move |socket| connection(socket, etat))
}

async fn connection(socket: WebSocket, etat: Etat) {
    let (mut sender, mut receiver) = socket.split();
    let mut batches = std::pin::pin!(events::subscribe(etat.satellites_pool.clone()).await);

    loop {
        tokio::select! {
            batch = batches.next() => {
                let Some(batch) = batch else { break };
                if sender.send(Message::Text(batch.as_ref().into())).await.is_err() {
                    break;
                }
            }
            incoming = receiver.next() => match incoming {
                Some(Ok(Message::Text(text))) => {
                    request::dispatch(&etat, &text).await;
                }
                Some(Ok(_)) => {}
                _ => break,
            }
        }
    }
}
