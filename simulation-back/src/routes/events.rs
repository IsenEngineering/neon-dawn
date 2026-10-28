use crate::{Etat, operations::events};
use axum::{
    extract::State,
    response::sse::{Event, KeepAlive, Sse},
};
use futures_util::{Stream, StreamExt};

/// Stream the satellites pool over SSE: a `sync` snapshot first, then every batch.
pub async fn handle(
    State(etat): State<Etat>,
) -> Sse<impl Stream<Item = Result<Event, axum::Error>>> {
    let stream = events::subscribe(etat.satellites_pool)
        .await
        .map(|json| Ok(Event::default().data(&*json)));

    Sse::new(stream).keep_alive(KeepAlive::default())
}
