use crate::{events::SatelliteEvent, satellites::SatellitePool};
use futures_util::{Stream, stream};
use std::sync::Arc;
use tokio::sync::broadcast::error::RecvError;
use tracing::{Level, event};

/// Le snapshot a le même format qu'un batch : un tableau JSON contenant l'évènement `sync`.
fn sync_json(snapshot: SatelliteEvent) -> Arc<str> {
    serde_json::to_string(&[snapshot])
        .expect("satellite events always serialize")
        .into()
}

/// Flux JSON partagé par tous les transports : un snapshot `sync`, puis chaque batch.
/// Si un abonné prend trop de retard, il reçoit un nouveau snapshot à la place des batches manqués.
pub async fn subscribe(pool: SatellitePool) -> impl Stream<Item = Arc<str>> {
    let (snapshot, receiver) = pool.snapshot().await;

    stream::unfold(
        (Some(snapshot), receiver, pool),
        |(pending, mut receiver, pool)| async move {
            let (message, receiver) = match pending {
                Some(snapshot) => (sync_json(snapshot), receiver),
                None => match receiver.recv().await {
                    Ok(batch) => (batch, receiver),
                    Err(RecvError::Lagged(skipped)) => {
                        event!(Level::WARN, skipped, "subscriber lagged, resending sync");
                        let (snapshot, receiver) = pool.snapshot().await;
                        (sync_json(snapshot), receiver)
                    }
                    Err(RecvError::Closed) => return None,
                },
            };

            Some((message, (None, receiver, pool)))
        },
    )
}
