use anyhow::Result;
use axum::Router;
use std::{env, path::PathBuf, str::FromStr};
use tower_http::services::{ServeDir, ServeFile};

pub fn router() -> Result<Router> {
    let docs_path = env::var("DOCS_PATH").unwrap_or_else(|_| "../simulation-docs/dist".to_string());
    let client_path =
        env::var("CLIENT_PATH").unwrap_or_else(|_| "../simulation/dist/client".to_string());

    let docs_index = PathBuf::from_str(&docs_path)?.join("index.html");
    let client_index = PathBuf::from_str(&client_path)?.join("index.html");

    let docs = ServeDir::new(docs_path)
        .fallback(ServeFile::new(docs_index))
        .append_index_html_on_directories(true);
    let client = ServeDir::new(client_path)
        .fallback(ServeFile::new(client_index))
        .append_index_html_on_directories(true);

    let router = Router::new()
        .nest_service("/docs", docs)
        .fallback_service(client);

    Ok(router)
}
