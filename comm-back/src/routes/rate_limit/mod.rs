use std::{sync::LazyLock, time::Duration};

use axum::{
    extract::Request,
    http::{HeaderMap, StatusCode},
    middleware::Next,
    response::{IntoResponse, Response},
};
use pingora_limits::rate::Rate;
use tracing::{Level, event};

mod ip;

const RATE_INTERVAL: isize = 60 * 5;
static RATE_LIMITER: LazyLock<Rate> =
    LazyLock::new(|| Rate::new(Duration::from_secs(RATE_INTERVAL as u64)));
const RATE_LIMIT: isize = 60;
// 60 requests per 5 min
// 12 requests per minute

pub async fn middleware(req: Request, next: Next) -> Response {
    let extracted_ip = ip::extract_client_ip(&req);
    if let Some(ip) = extracted_ip {
        let window_requests = RATE_LIMITER.observe(&ip, 1);
        if window_requests > RATE_LIMIT {
            let mut headers = HeaderMap::new();
            headers.insert("X-Rate-Limit-Limit", RATE_LIMIT.into());
            headers.insert("X-Rate-Limit-Remaining", 0.into());
            headers.insert("X-Rate-Limit-Reset", RATE_INTERVAL.into());

            let status_code = StatusCode::TOO_MANY_REQUESTS;
            event!(Level::INFO, "rate limit exceeded for {}", ip);
            return (headers, status_code).into_response();
        } else {
            let mut response = next.run(req).await;

            let headers = response.headers_mut();
            headers.insert(
                "X-Rate-Limit-Remaining",
                (RATE_LIMIT - window_requests).into(),
            );
            headers.insert("X-Rate-Limit-Limit", RATE_LIMIT.into());

            return response;
        }
    }

    next.run(req).await
}
