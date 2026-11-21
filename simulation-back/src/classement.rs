//! Classement des équipes selon le nombre de défis complétés.

use crate::challenges::ChallengeProgress;
use serde::Serialize;

/// Une équipe du classement. `rang` suit la numérotation « en compétition » (1, 1, 3…).
#[derive(Clone, Debug, PartialEq, Eq, Serialize)]
pub struct Entree {
    pub rang: u32,
    pub team_id: String,
    pub completed: u32,
    pub challenges: Vec<u8>,
}

/// Trie les équipes par défis complétés (décroissant), puis par identifiant pour un ordre stable.
pub fn classement(equipes: Vec<String>, progress: &ChallengeProgress) -> Vec<Entree> {
    let mut entrees: Vec<Entree> = equipes
        .into_iter()
        .map(|team_id| {
            let challenges = progress.checked_challenges(&team_id);
            Entree {
                rang: 0,
                team_id,
                completed: challenges.len() as u32,
                challenges,
            }
        })
        .collect();

    entrees.sort_by(|a, b| {
        b.completed
            .cmp(&a.completed)
            .then_with(|| a.team_id.cmp(&b.team_id))
    });

    let mut rang = 0;
    let mut precedent = None;
    for (i, entree) in entrees.iter_mut().enumerate() {
        if precedent != Some(entree.completed) {
            rang = i as u32 + 1;
            precedent = Some(entree.completed);
        }
        entree.rang = rang;
    }

    entrees
}
