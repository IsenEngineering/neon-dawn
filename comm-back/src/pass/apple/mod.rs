use anyhow::{Result, anyhow};
use pkpass::Package;
use std::{path::PathBuf, str::FromStr, sync::LazyLock};
use tracing::{Level, event};

use crate::inscriptions::Inscription;

mod certificates;
mod config;
mod resources;

static DATA_PATH: LazyLock<String> =
    LazyLock::new(|| std::env::var("DATASTORE_PATH").unwrap_or("./data".to_string()));

pub(self) fn pass_path(path: &str) -> PathBuf {
    let inner_path = format!("ticket.pkpasstemplate/{}", path);

    PathBuf::from_str(&DATA_PATH).unwrap().join(inner_path)
}
pub(self) fn cert_path(path: &str) -> PathBuf {
    let inner_path = format!("cert/{}", path);

    PathBuf::from_str(&DATA_PATH).unwrap().join(inner_path)
}

pub async fn build_pkpass(id: &str, inscription: Inscription) -> Result<()> {
    let nom = inscription.nom.clone();
    let pass = config::config_pass(id, inscription).await?;

    let mut package = Package::new(pass);

    for resource in resources::load_resources().await?.into_iter() {
        package.resources.push(resource);
    }

    let sign_config = certificates::load_certificates().await?;
    package.add_certificates(sign_config);

    let inner_path = format!("passes/{}.pkpass", id);
    let pass_path = PathBuf::from_str(&DATA_PATH).unwrap().join(inner_path);
    let pass_file = tokio::fs::File::create(pass_path).await?.into_std().await;

    package.write(pass_file)?;

    event!(Level::INFO, "pkpass signed and written for {}", nom);

    Ok(())
}

pub async fn get_pkpass(id: &str) -> Result<Vec<u8>> {
    let inner_path = format!("passes/{}.pkpass", id);
    let pass_path = PathBuf::from_str(&DATA_PATH).unwrap().join(inner_path);

    if !pass_path.exists() {
        return Err(anyhow!("pkpass not found"));
    }

    let pass = tokio::fs::read(pass_path).await?;

    Ok(pass)
}
