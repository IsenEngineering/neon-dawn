use crate::{
    Etat,
    classement::{Entree, classement},
};
use axum::{
    Json,
    extract::State,
    response::sse::{Event, KeepAlive, Sse},
};
use futures_util::{Stream, stream};
use std::{convert::Infallible, time::Duration};

/// Délai entre deux contrôles du classement pour le flux SSE.
const INTERVALLE: Duration = Duration::from_secs(1);

async fn lire_classement(etat: &Etat) -> Vec<Entree> {
    let equipes = etat.team_pool.ids().await;
    let progress = etat.challenges.lock().unwrap_or_else(|e| e.into_inner());
    classement(equipes, &progress)
}

/// Classement des équipes et de leurs défis complétés. Lecture publique.
pub async fn lire(State(etat): State<Etat>) -> Json<Vec<Entree>> {
    Json(lire_classement(&etat).await)
}

/// Flux SSE du classement : un évènement immédiat, puis un nouvel évènement à chaque changement.
pub async fn flux(State(etat): State<Etat>) -> Sse<impl Stream<Item = Result<Event, Infallible>>> {
    let stream = stream::unfold(
        (etat, tokio::time::interval(INTERVALLE), None::<String>),
        |(etat, mut intervalle, dernier)| async move {
            loop {
                intervalle.tick().await;
                let json = serde_json::to_string(&lire_classement(&etat).await)
                    .expect("leaderboard always serializes");
                if dernier.as_deref() != Some(json.as_str()) {
                    let event = Event::default().data(&json);
                    return Some((Ok(event), (etat, intervalle, Some(json))));
                }
            }
        },
    );

    Sse::new(stream).keep_alive(KeepAlive::default())
}
