use crate::Etat;
use axum::{
    extract::State,
    response::sse::{Event, KeepAlive, Sse},
};
use futures_util::{Stream, stream};
use tokio::sync::broadcast::error::RecvError;
use tracing::{Level, event};

// GET /events
/// Stream the satellites pool over SSE: a `Sync` snapshot first, then every event.
pub async fn handle(
    State(etat): State<Etat>,
) -> Sse<impl Stream<Item = Result<Event, axum::Error>>> {
    let receiver = etat.satellites_pool.subscribe();
    let snapshot = etat.satellites_pool.sync_event().await;

    let stream = stream::unfold(
        (Some(snapshot), receiver, etat.satellites_pool),
        |(pending, mut receiver, pool)| async move {
            let next = match pending {
                Some(snapshot) => snapshot,
                None => match receiver.recv().await {
                    Ok(event) => event,
                    Err(RecvError::Lagged(skipped)) => {
                        event!(
                            Level::WARN,
                            skipped,
                            "SSE subscriber lagged, resending sync"
                        );
                        pool.sync_event().await
                    }
                    Err(RecvError::Closed) => return None,
                },
            };

            let sse_event = Event::default().json_data(&next);
            Some((sse_event, (None, receiver, pool)))
        },
    );

    Sse::new(stream).keep_alive(KeepAlive::default())
}
