use anyhow::Result;
use pkpass::sign::{self, SignConfig};

use crate::pass::apple::cert_path;

pub(super) async fn load_certificates() -> Result<SignConfig> {
    let sign_cert_path = cert_path("cert.pem");
    let key_path = cert_path("key.pem");

    let (cert, key) = tokio::join!(tokio::fs::read(sign_cert_path), tokio::fs::read(key_path));

    let sign_config = sign::SignConfig::new(
        &pkpass::sign::WWDR::G4,
        &cert?,
        str::from_utf8(&key?).unwrap(),
    )?;

    Ok(sign_config)
}
