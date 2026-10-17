use std::{path::PathBuf, str::FromStr};

use axum::Router;
use tower_http::services::{ServeDir, ServeFile};

pub fn router() -> Router {
    let dist_var = std::env::var("DIST_PATH").unwrap_or("../comm/dist/client".to_string());
    let index_path = PathBuf::from_str(&dist_var).unwrap().join("index.html");

    let index_page = ServeFile::new(index_path);
    let web_directory = ServeDir::new(dist_var)
        .append_index_html_on_directories(true)
        .fallback(index_page);
    Router::new().fallback_service(web_directory)
}
