use std::{str::FromStr, time::Duration};

use anyhow::Result;
use lettre::{
    Address, AsyncSmtpTransport, AsyncTransport, Message, Tokio1Executor,
    message::{Mailbox, header::ContentType},
    transport::smtp::authentication::Credentials,
};
use tracing::{Level, event};

struct ConfirmationPayload {
    pub email: String,
    pub prenom: String,
    pub ticket: String,
}

const EMAIL_CONFIRMATION: &str = include_str!("./email-confirmation.html");
fn build_confirmation_message(payload: &ConfirmationPayload) -> Result<Message> {
    let from: Mailbox = "Pôle Event IsenEngineering <no-reply@isenengineering.fr>".parse()?;
    let to = Mailbox::new(None, Address::from_str(&payload.email)?);
    let body = EMAIL_CONFIRMATION
        .to_string()
        .replace("{prenom}", &payload.prenom)
        .replace("{numero_ticket}", &payload.ticket);

    let message = Message::builder()
        .from(from)
        .to(to)
        .subject("Confirmation d'inscription à Neon-Dawn")
        .header(ContentType::TEXT_HTML)
        .body(body)?;

    Ok(message)
}

pub async fn send_confirmation(email: String, prenom: String, ticket: String) -> Result<()> {
    let smtp_user = std::env::var("SMTP_USER").expect("SMTP_USER not set");
    let smtp_pass = std::env::var("SMTP_PASS").expect("SMTP_PASS not set");
    let creds = Credentials::new(smtp_user, smtp_pass);
    event!(Level::INFO, email, prenom, ticket);

    let mailer = AsyncSmtpTransport::<Tokio1Executor>::relay("smtp.gmail.com")?
        .timeout(Some(Duration::from_secs(60 * 5)))
        .credentials(creds)
        .build();

    let payload = ConfirmationPayload {
        email,
        prenom,
        ticket,
    };
    let msg = build_confirmation_message(&payload)?;

    match mailer.send(msg).await {
        Ok(_) => event!(
            Level::INFO,
            "email de confirmation envoyé à {}",
            payload.email
        ),
        Err(e) => event!(
            Level::ERROR,
            "Une erreur est parvenue lors de l'envoie de l'email de confirmation\n {}",
            e
        ),
    }

    Ok(())
}
