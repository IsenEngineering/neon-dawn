use anyhow::{Context, Result};
use oauth2::{
    AuthUrl, ClientId, ClientSecret, RefreshToken, TokenResponse, TokenUrl, basic::BasicClient,
};

pub async fn get_access_token() -> Result<String> {
    let client_id = std::env::var("GMAIL_CLIENT_ID").context("GMAIL_CLIENT_ID not set")?;
    let client_secret =
        std::env::var("GMAIL_CLIENT_SECRET").context("GMAIL_CLIENT_SECRET not set")?;
    let refresh_token =
        std::env::var("GMAIL_REFRESH_TOKEN").context("GMAIL_REFRESH_TOKEN not set")?;

    let auth_url = AuthUrl::new("https://accounts.google.com/o/oauth2/v2/auth".to_string())?;
    let token_url = TokenUrl::new("https://oauth2.googleapis.com/token".to_string())?;

    let oauth_client = BasicClient::new(ClientId::new(client_id))
        .set_client_secret(ClientSecret::new(client_secret))
        .set_auth_uri(auth_url)
        .set_token_uri(token_url);

    let http_client = oauth2::reqwest::Client::new();
    let token_response = oauth_client
        .exchange_refresh_token(&RefreshToken::new(refresh_token))
        .request_async(&http_client)
        .await?;

    Ok(token_response.access_token().secret().clone())
}
