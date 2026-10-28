use std::{net::SocketAddr, time::Duration};

use anyhow::Result;
use axum::Router;
use tokio::net::TcpListener;
use tracing::{Level, event, subscriber};

use crate::satellites::SatellitePool;

const SAVE_INTERVAL: Duration = Duration::from_secs(60 * 5);

/// écoute sur le port 80 et sert le router donné.
/// Sauvegarde les satellites toutes les 120s et à l'arrêt (Ctrl+C / SIGTERM).
pub async fn serve(app: Router, satellites: SatellitePool) -> Result<()> {
    let listener = TcpListener::bind("0.0.0.0:5173").await?;
    let app_with_connect_info = app.into_make_service_with_connect_info::<SocketAddr>();

    event!(Level::INFO, "Listening on localhost:5173");

    let autosave = tokio::spawn(autosave(satellites.clone()));

    let result = axum::serve(listener, app_with_connect_info)
        .with_graceful_shutdown(shutdown_signal())
        .await;

    autosave.abort();

    event!(Level::INFO, "Shutting down, saving satellites");
    match satellites.save().await {
        Ok(()) => event!(Level::INFO, "Satellites saved"),
        Err(e) => event!(Level::ERROR, "Final save failed: {e}"),
    }

    Ok(result?)
}

async fn autosave(satellites: SatellitePool) {
    let mut interval = tokio::time::interval(SAVE_INTERVAL);
    interval.tick().await; // le premier tick est immédiat
    loop {
        interval.tick().await;
        match satellites.save().await {
            Ok(()) => event!(Level::DEBUG, "Satellites autosaved"),
            Err(e) => event!(Level::ERROR, "Autosave failed: {e}"),
        }
    }
}

async fn shutdown_signal() {
    let ctrl_c = async {
        let _ = tokio::signal::ctrl_c().await;
    };

    #[cfg(unix)]
    let terminate = async {
        if let Ok(mut s) = tokio::signal::unix::signal(tokio::signal::unix::SignalKind::terminate())
        {
            s.recv().await;
        }
    };
    #[cfg(not(unix))]
    let terminate = std::future::pending::<()>();

    tokio::select! {
        _ = ctrl_c => {},
        _ = terminate => {},
    }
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
