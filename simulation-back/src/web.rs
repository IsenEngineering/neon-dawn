use anyhow::Result;
use axum::{
    Router,
    extract::{Request, State},
    http::Uri,
    middleware::map_request_with_state,
};
use std::{env, path::PathBuf, str::FromStr, sync::Arc};
use tower_http::services::{ServeDir, ServeFile};

/// L'export statique de Next.js produit `page.html` ET un dossier `page/` (fichiers RSC) côte à côte.
/// Pour `/docs/page`, `ServeDir` voit alors un dossier sans slash final et répond par une redirection
/// qui ne contient plus le préfixe `/docs` (retiré par `nest_service`) : on retombait sur `/page/`.
///
/// Si `page.html` existe, on réécrit donc la requête vers ce fichier avant `ServeDir`.
async fn serve_html_pages(State(root): State<Arc<PathBuf>>, mut req: Request) -> Request {
    if let Some(uri) = html_variant(&root, req.uri()).await {
        *req.uri_mut() = uri;
    }
    req
}

async fn html_variant(root: &PathBuf, uri: &Uri) -> Option<Uri> {
    let name = uri.path().trim_matches('/');
    // Les fichiers (`.png`, `.js`...) et toute tentative de remonter l'arborescence sont laissés à `ServeDir`.
    if name.is_empty() || name.split('/').any(|segment| segment.contains('.')) {
        return None;
    }

    let is_file = tokio::fs::metadata(root.join(format!("{name}.html")))
        .await
        .map(|m| m.is_file())
        .unwrap_or(false);
    if !is_file {
        return None;
    }

    let path_and_query = match uri.query() {
        Some(query) => format!("/{name}.html?{query}"),
        None => format!("/{name}.html"),
    };
    let mut parts = uri.clone().into_parts();
    parts.path_and_query = Some(path_and_query.parse().ok()?);
    Uri::from_parts(parts).ok()
}

pub fn router() -> Result<Router> {
    let docs_path = env::var("DOCS_PATH").unwrap_or_else(|_| "../simulation-docs/dist".to_string());
    let client_path =
        env::var("CLIENT_PATH").unwrap_or_else(|_| "../simulation/dist/client".to_string());

    let docs_root = Arc::new(PathBuf::from_str(&docs_path)?);
    let docs_index = docs_root.join("index.html");
    let client_index = PathBuf::from_str(&client_path)?.join("index.html");

    let docs = ServeDir::new(docs_root.as_path())
        .fallback(ServeFile::new(docs_index))
        .append_index_html_on_directories(true);
    let client = ServeDir::new(client_path)
        .fallback(ServeFile::new(client_index))
        .append_index_html_on_directories(true);

    let docs = Router::new()
        .fallback_service(docs)
        .layer(map_request_with_state(docs_root, serve_html_pages));

    let router = Router::new()
        .nest_service("/docs", docs)
        .fallback_service(client);

    Ok(router)
}
