use crate::{Etat, events::SatelliteEvent};
use axum::{
    extract::State,
    response::sse::{Event, KeepAlive, Sse},
};
use futures_util::{Stream, stream};
use tokio::sync::broadcast::error::RecvError;
use tracing::{Level, event};

/// Le snapshot a le même format qu'un batch : un tableau JSON contenant l'évènement `sync`.
fn sync_message(snapshot: SatelliteEvent) -> Result<Event, axum::Error> {
    Event::default().json_data([snapshot])
}

/// Stream the satellites pool over SSE: a `sync` snapshot first, then every batch.
/// Each batch is a JSON array of events, serialized once and shared between subscribers.
pub async fn handle(
    State(etat): State<Etat>,
) -> Sse<impl Stream<Item = Result<Event, axum::Error>>> {
    let (snapshot, receiver) = etat.satellites_pool.snapshot().await;

    let stream = stream::unfold(
        (Some(snapshot), receiver, etat.satellites_pool),
        |(pending, mut receiver, pool)| async move {
            let (message, receiver) = match pending {
                Some(snapshot) => (sync_message(snapshot), receiver),
                None => match receiver.recv().await {
                    Ok(batch) => (Ok(Event::default().data(&*batch)), receiver),
                    Err(RecvError::Lagged(skipped)) => {
                        event!(
                            Level::WARN,
                            skipped,
                            "SSE subscriber lagged, resending sync"
                        );
                        let (snapshot, receiver) = pool.snapshot().await;
                        (sync_message(snapshot), receiver)
                    }
                    Err(RecvError::Closed) => return None,
                },
            };

            Some((message, (None, receiver, pool)))
        },
    );

    Sse::new(stream).keep_alive(KeepAlive::default())
}
