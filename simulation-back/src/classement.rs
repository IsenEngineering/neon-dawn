//! Classement des équipes selon les points des défis complétés.
//!
//! À points égaux, l'équipe qui a atteint son score en premier est classée
//! devant (premier arrivé, premier servi).

use crate::challenges::ChallengeProgress;
use serde::Serialize;

/// Points attribués à chaque défi, indexés par son numéro (`0x00` = 0).
/// Doit rester cohérent avec `POINTS_PAR_DEFI` dans `simulation-docs/lib/neon/challenge-points.ts`.
pub const POINTS_PAR_DEFI: [u32; 22] = [
    0, // 0x00 (inutilisé)
    1, // 0x01 S'envoyer en l'air
    1, // 0x02 I like to move it !
    1, // 0x03 Tourner dans le vide !
    2, // 0x04 En orbite !
    2, // 0x05 Ping'day!
    2, // 0x06 Com' un pro
    2, // 0x07 400 km, pas un de plus
    3, // 0x08 Ça tourne pas rond
    3, // 0x09 #First constellation
    4, // 0x0A Hello ISS !
    4, // 0x0B Ne me quitte pas
    4, // 0x0C De l'amour dans l'air <3
    4, // 0x0D Opérateur spatial
    4, // 0x0E Patriote
    6, // 0x0F Triangle des Bermudes
    5, // 0x10 Communication militaire #1
    4, // 0x11 Docking Station
    4, // 0x12 Mode Arcade
    5, // 0x13 Où est Charlie ?
    5, // 0x14 Centre spatial ISENIEN
    0, // 0x15 Communication militaire #2 (trophée, pas de points XP)
];

/// Points d'un défi ; 1 point par défaut pour un défi non listé.
pub fn points_defi(challenge: u8) -> u32 {
    POINTS_PAR_DEFI
        .get(challenge as usize)
        .copied()
        .unwrap_or(1)
}

/// Une équipe du classement. `rang` suit la numérotation « en compétition » (1, 1, 3…).
#[derive(Clone, Debug, PartialEq, Eq, Serialize)]
pub struct Entree {
    pub rang: u32,
    pub team_id: String,
    pub completed: u32,
    /// Points totaux des défis complétés.
    pub points: u32,
    /// Horodatage (ms depuis l'epoch Unix) auquel l'équipe a atteint son score actuel ;
    /// `None` si elle n'a complété aucun défi.
    #[serde(skip_serializing_if = "Option::is_none")]
    pub dernier_temps: Option<u64>,
    pub challenges: Vec<u8>,
}

/// Trie les équipes par points (décroissant), puis par heure d'atteinte du score
/// (croissant : la première arrivée à un score donné est devant), puis par identifiant
/// pour un ordre stable.
pub fn classement(equipes: Vec<String>, progress: &ChallengeProgress) -> Vec<Entree> {
    let mut entrees: Vec<Entree> = equipes
        .into_iter()
        .map(|team_id| {
            let challenges = progress.checked_challenges(&team_id);
            let points = challenges.iter().map(|&c| points_defi(c)).sum();
            Entree {
                rang: 0,
                team_id: team_id.clone(),
                completed: challenges.len() as u32,
                points,
                dernier_temps: progress.last_completion_ms(&team_id),
                challenges,
            }
        })
        .collect();

    entrees.sort_by(|a, b| {
        b.points
            .cmp(&a.points)
            .then_with(|| a.dernier_temps.cmp(&b.dernier_temps))
            .then_with(|| a.team_id.cmp(&b.team_id))
    });

    let mut rang = 0;
    let mut precedent = None;
    for (i, entree) in entrees.iter_mut().enumerate() {
        if precedent != Some((entree.points, entree.dernier_temps)) {
            rang = i as u32 + 1;
            precedent = Some((entree.points, entree.dernier_temps));
        }
        entree.rang = rang;
    }

    entrees
}

#[cfg(test)]
mod tests {
    use super::*;

    fn progress_with(entries: &[(u8, &str, u64)]) -> ChallengeProgress {
        let mut progress = ChallengeProgress::new();
        for &(challenge, team, at) in entries {
            progress.check_challenge_at(challenge, team, at).unwrap();
        }
        progress
    }

    #[test]
    fn points_sont_la_somme_des_defis() {
        // 0x01 (1 pt) + 0x04 (2 pts) = 3 pts.
        let progress = progress_with(&[(0x01, "team-a", 1_000), (0x04, "team-a", 2_000)]);
        let entrees = classement(vec!["team-a".to_string()], &progress);
        assert_eq!(entrees[0].points, 3);
        assert_eq!(entrees[0].dernier_temps, Some(2_000));
    }

    #[test]
    fn a_points_egaux_le_premier_arrive_est_devant() {
        // Les deux équipes atteignent 5 pts (défi 0x10), team-b 10 s avant team-a.
        let progress = progress_with(&[
            (0x10, "team-a", 20_000), // 5 pts à t=20s
            (0x10, "team-b", 10_000), // 5 pts à t=10s
        ]);
        let entrees = classement(vec!["team-a".into(), "team-b".into()], &progress);
        assert_eq!(entrees[0].team_id, "team-b");
        assert_eq!(entrees[0].rang, 1);
        assert_eq!(entrees[1].team_id, "team-a");
        assert_eq!(entrees[1].rang, 2);
    }

    #[test]
    fn le_temps_est_celui_du_dernier_defi_ajoute() {
        // team-a : 0x01 à t=1s puis 0x04 à t=5s -> score atteint à t=5s.
        // team-b : 0x0F (6 pts) à t=3s -> plus de points, donc devant malgré un temps ancien.
        let progress = progress_with(&[
            (0x01, "team-a", 1_000),
            (0x04, "team-a", 5_000),
            (0x0F, "team-b", 3_000),
        ]);
        let entrees = classement(vec!["team-a".into(), "team-b".into()], &progress);
        assert_eq!(entrees[0].team_id, "team-b"); // 6 pts > 3 pts
        assert_eq!(entrees[1].team_id, "team-a");
        assert_eq!(entrees[1].dernier_temps, Some(5_000));
    }

    #[test]
    fn sans_horodatage_l_ordre_alphabetique_sert_de_repli() {
        // Ancien format persistant : pas d'horodatages -> départage par team_id.
        // 0x10 = bit 16 = 65536, 5 pts chacun.
        let legacy: ChallengeProgress =
            serde_json::from_str(r#"{"teams":{"team-a":65536,"team-b":65536}}"#).unwrap();
        let entrees = classement(vec!["team-b".into(), "team-a".into()], &legacy);
        assert_eq!(entrees[0].team_id, "team-a");
        assert_eq!(entrees[0].points, 5);
        assert_eq!(entrees[0].rang, 1);
        assert_eq!(entrees[1].rang, 1); // même score, même rang (compétition)
        assert_eq!(entrees[0].dernier_temps, None);
    }
}
