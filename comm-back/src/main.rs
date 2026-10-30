use std::sync::Arc;

use anyhow::{Context, Result};
use axum::Router;
use tokio::sync::RwLock;
use tracing::{Level, event};

mod auth;
mod email;
mod inscriptions;
mod pass;
mod qr_code;
mod routes;
mod server;
mod simulation;

// Routes
//  [ ] / -> mount web app
//  [x] /ticket/{id} -> redirection vers /manage-ticket/{id} lorsque la requête est authentifiée
// 	[x] /api -> mount rate-limit
// 	[x] /api/register -> enregistre un ticket, renvoie un id_ticket
// 		[x] envoie un email de confirmation avec ticket
// 		[x] généré un ticket apple wallet
// 		[ ] généré un ticket google wallet
// 		[ ] généré un ticket samsung wallet
//  [x] /api/ticket/{id} -> renvoie les informations d'un ticket
//  [x] /api/ticket/{id}.svg -> renvoie le QRCode du ticket en svg
//  [ ] /api/manage (authentificated) -> renvoies toutes les informations sur les tickets
//  [x] /api/manage/{id}/validate (authentificated) -> inverse la validation d'un ticket

#[derive(Clone)]
pub struct Etat {
    pub inscriptions: Arc<RwLock<inscriptions::Inscriptions>>,
    pub oidc: auth::OidcClient,
    pub simulation: simulation::Simulation,
}

#[tokio::main]
async fn main() -> Result<()> {
    server::setup_logs()?;
    event!(Level::INFO, "Launching NEON-DAWN's server");

    let client_id = std::env::var("GOOGLE_SSO_ID").context("GOOGLE_SSO_ID has not been setup")?;
    let client_secret =
        std::env::var("GOOGLE_SSO_SECRET").context("GOOGLE_SSO_SECRET has not been setup")?;

    let redirect_url =
        std::env::var("GOOGLE_REDIRECT_URL").unwrap_or("http://localhost/auth/verify".to_string());

    let etat = Etat {
        inscriptions: Arc::new(RwLock::new(inscriptions::Inscriptions::read().await)),
        oidc: auth::OidcClient::new(client_id, client_secret, &redirect_url).await?,
        simulation: simulation::Simulation::from_env()?,
    };

    let web = routes::web(etat.clone());
    let app = Router::new()
        .nest("/auth", routes::auth(etat.clone()))
        .nest("/api", routes::api(etat))
        .merge(web);

    server::serve(app).await
}
