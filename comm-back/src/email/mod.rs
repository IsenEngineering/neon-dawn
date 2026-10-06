use anyhow::Result;
use tracing::{Level, event};

mod message;
mod oauth;

const SEND_URL: &str =
    "https://gmail.googleapis.com/upload/gmail/v1/users/me/messages/send?uploadType=media";

pub async fn send_confirmation(email: String, prenom: String, ticket: String) -> Result<()> {
    let access_token = oauth::get_access_token().await?;

    event!(Level::DEBUG, access_token);

    let message = message::build(&email, &prenom, &ticket)?;
    let client = oauth2::reqwest::Client::new();

    let response = client
        .post(SEND_URL)
        .bearer_auth(access_token)
        .header("Content-Type", "message/rfc822")
        .body(message.formatted())
        .send()
        .await?
        .error_for_status();

    match response {
        Ok(_) => event!(Level::INFO, "email de confirmation envoyé à {}", &email),
        Err(e) => event!(
            Level::ERROR,
            "Une erreur est parvenue lors de l'envoie de l'email de confirmation\n {}",
            e
        ),
    }

    Ok(())
}
