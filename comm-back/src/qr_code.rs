use std::path::PathBuf;

use anyhow::{Result, anyhow};
use qrcode_generator::{
    Renderer,
    qr::{Encoder, ErrorCorrection},
};
use tracing::{Level, event};

pub async fn generate_to_disk(id: &str, content: &str) -> Result<()> {
    let data_path = std::env::var("DATASTORE_PATH").unwrap_or("./data".to_string());
    let file_path = format!("qrcodes/{}.svg", id);
    let path = PathBuf::from(data_path).join(file_path);

    let symbol = Encoder::new(ErrorCorrection::Medium)
        .encode_text(content)
        .map_err(|e| anyhow!("encodage du QR code impossible : {e:?}"))?;

    let svg = Renderer::new(&symbol, 512)
        .quiet_zone(1)
        .to_svg_string(Some(""))?
        .replace("<path d=\"", "<path fill=\"#123FA2\" d=\"");

    tokio::fs::write(&path, svg).await?;
    event!(Level::DEBUG, "QRCode written at {:?}", &path);

    Ok(())
}

pub async fn load_from_disk(id: &str) -> Result<Vec<u8>> {
    let data_path = std::env::var("DATASTORE_PATH").unwrap_or("./data".to_string());
    let file_path = format!("qrcodes/{}.svg", id);

    let path = PathBuf::from(data_path).join(file_path);

    Ok(tokio::fs::read(path).await?)
}
