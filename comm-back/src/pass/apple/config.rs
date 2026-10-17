use anyhow::Result;
use pkpass::fields::{ContentValue, Type};

use super::pass_path;
use crate::inscriptions::{Campus, Inscription};

pub(super) async fn config_pass(id: &str, inscription: Inscription) -> Result<pkpass::Pass> {
    let path = pass_path("pass.json");
    let pass_json = tokio::fs::read_to_string(path).await?;

    let mut pass = pkpass::Pass::from_json(&pass_json)?;

    // On mets à jour le QRCode
    for barcode in pass.barcodes.iter_mut() {
        barcode.message = format!("https://neon-dawn.isenengineering.fr/ticket/{}", id);
    }

    pass.config.serial_number = id.to_string();

    if let Type::EventTicket { pass_fields } = &mut pass.fields {
        if let Some(aux_fields) = &mut pass_fields.auxiliary_fields {
            for field in aux_fields.iter_mut() {
                field.value = match inscription.campus {
                    Campus::Marseille => ContentValue::String("Marseille".to_string()),
                    Campus::Toulon => ContentValue::String("Toulon".to_string()),
                }
            }
        }

        for field in pass_fields.primary_fields.iter_mut() {
            let value = format!("{} {}", inscription.prenom, inscription.nom);
            field.value = ContentValue::String(value);
        }

        if let Some(header_fields) = &mut pass_fields.header_fields {
            for field in header_fields.iter_mut() {
                field.value = ContentValue::String(id.to_string());
            }
        }
    }
    Ok(pass)
}
