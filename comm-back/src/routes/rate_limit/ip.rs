use std::{
    net::{IpAddr, SocketAddr},
    sync::OnceLock,
};

use axum::extract::{ConnectInfo, Request};

/// le proxy ajoute l'IP du client en fin de liste : la première entrée est contrôlable par le client
fn forwarded_for(req: &Request) -> Option<IpAddr> {
    let s = req
        .headers()
        .get("x-forwarded-for")
        .and_then(|xff| Some(xff.to_str()));

    if let Some(Ok(value)) = s {
        if let Some(Ok(ip)) = value
            .rsplit(',')
            .next()
            .and_then(|first| Some(first.trim().parse::<IpAddr>()))
        {
            return Some(ip);
        }
    }

    None
}

fn real_ip(req: &Request) -> Option<IpAddr> {
    let s = req
        .headers()
        .get("x-real-ip")
        .and_then(|h| Some(h.to_str()));

    if let Some(Ok(value)) = s {
        if let Ok(ip) = value.trim().parse::<IpAddr>() {
            return Some(ip);
        }
    }

    None
}

pub fn extract_client_ip(req: &Request) -> Option<IpAddr> {
    static TRUST_PROXY: OnceLock<bool> = OnceLock::new();
    let trust = *TRUST_PROXY.get_or_init(|| {
        std::env::var("BEHIND_PROXY")
            .map(|v| matches!(v.to_lowercase().as_str(), "1" | "true" | "yes"))
            .unwrap_or(false)
    });

    if trust {
        if let Some(xff) = forwarded_for(req) {
            return Some(xff);
        }
        if let Some(xri) = real_ip(req) {
            return Some(xri);
        }
    }

    req.extensions()
        .get::<ConnectInfo<SocketAddr>>()
        .map(|ConnectInfo(addr)| addr.ip())
}
