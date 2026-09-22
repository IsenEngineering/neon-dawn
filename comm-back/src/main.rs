use std::sync::Arc;

use anyhow::Result;
use axum::Router;
use tokio::sync::RwLock;

mod api;
mod inscriptions;
mod server;

// Besoins
//  - Respecter la limite d'inscrits
//  - Délivrer des tickets aux inscrits par email
//  - Délivrer des tickets apple wallet, google wallet & samsung wallet.
//
// Routes
// 	- /api -> mount rate-limit
// 	- /api/register -> enregistre un ticket, renvoie un id_ticket
//  - /api/ticket/{id} -> renvoie les informations d'un ticket
//  - /api/tickets?token -> renvoies toutes les informations sur les tickets
//  - / -> mount web app

#[derive(Clone)]
pub struct Etat {
    pub inscriptions: Arc<RwLock<inscriptions::Inscriptions>>,
}

#[tokio::main]
async fn main() -> Result<()> {
    let etat = Etat {
        inscriptions: Arc::new(RwLock::new(inscriptions::Inscriptions::read().await)),
    };
    let app = Router::new().nest("/api", api::routes(etat));

    server::serve(app).await
}
