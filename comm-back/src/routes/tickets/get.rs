use axum::{
    Json,
    extract::{Path, State},
    http::{HeaderMap, StatusCode},
};

use crate::{Etat, inscriptions::Inscription, pass, qr_code};

pub async fn handle(
    State(etat): State<Etat>,
    Path(id): Path<String>,
) -> Result<Json<Inscription>, StatusCode> {
    let inscriptions = etat.inscriptions.read().await;

    inscriptions
        .ticket(id)
        .ok_or(StatusCode::NOT_FOUND)
        .and_then(|ticket| Ok(Json(ticket.clone())))
}

pub async fn serve_svg(Path(id): Path<String>) -> Result<(HeaderMap, Vec<u8>), StatusCode> {
    match qr_code::load_from_disk(&id).await {
        Ok(bytes) => {
            let mut headers = HeaderMap::new();
            headers.insert("Content-Type", "image/svg+xml".parse().unwrap());

            Ok((headers, bytes))
        }
        Err(_e) => Err(StatusCode::NOT_FOUND),
    }
}

pub async fn serve_pkpass(Path(id): Path<String>) -> Result<(HeaderMap, Vec<u8>), StatusCode> {
    match pass::get_pkpass(&id).await {
        Ok(bytes) => {
            let mut headers = HeaderMap::new();
            headers.insert(
                "Content-Type",
                "application/vnd.apple.pkpass".parse().unwrap(),
            );

            Ok((headers, bytes))
        }
        Err(_e) => Err(StatusCode::NOT_FOUND),
    }
}
