use anyhow::Result;
use lettre::{
    Address, Message,
    message::{Mailbox, header::ContentType},
};
use std::str::FromStr;

const EMAIL_CONFIRMATION: &str = include_str!("./msg-confirmation.html");
pub fn build(email: &str, prenom: &str, ticket: &str) -> Result<Message> {
    let from: Mailbox = "IsenEngineering <noreply@isenengineering.fr>".parse()?;
    let to = Mailbox::new(None, Address::from_str(email)?);
    let body = EMAIL_CONFIRMATION
        .to_string()
        .replace("{prenom}", prenom)
        .replace("{numero_ticket}", ticket);

    let message = Message::builder()
        .from(from)
        .to(to)
        .subject("Confirmation d'inscription à Neon-Dawn")
        .header(ContentType::TEXT_HTML)
        .body(body)?;

    Ok(message)
}
