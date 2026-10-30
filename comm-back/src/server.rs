use std::net::SocketAddr;

use anyhow::Result;
use axum::Router;
use tokio::net::TcpListener;
use tracing::{Level, event, subscriber};

/// écoute sur le port 80, setup les logs et sert le router donné.
pub async fn serve(app: Router) -> Result<()> {
    let listener = TcpListener::bind("0.0.0.0:5173").await?;
    let app_with_connect_info = app.into_make_service_with_connect_info::<SocketAddr>();

    event!(Level::INFO, "Listening on localhost:5173");

    Ok(axum::serve(listener, app_with_connect_info).await?)
}

pub fn setup_logs() -> Result<()> {
    let logs = tracing_subscriber::fmt()
        .with_max_level(tracing::Level::DEBUG)
        .with_ansi(true)
        .compact()
        .finish();
    subscriber::set_global_default(logs)?;

    Ok(())
}
