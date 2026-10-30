use crate::inscriptions::{Inscription, Inscriptions};
use anyhow::Result;
use base64::Engine;
use tracing::{Level, event};

/// raisons métier pour lesquelles une inscription est refusée
#[derive(Debug)]
pub enum RefusInscription {
    Fermees,
    Complet,
    Doublon,
}

#[derive(Debug)]
pub enum ErreurInscription {
    Refusee(RefusInscription),
    Sauvegarde(anyhow::Error),
}

pub(super) fn normalise(texte: &str) -> String {
    texte.trim().to_lowercase()
}

pub(super) fn random_string(n: usize) -> String {
    let mut bytes = vec![0u8; n];
    rand::fill(&mut bytes);

    base64::engine::general_purpose::URL_SAFE_NO_PAD.encode(bytes)
}

pub fn nouveau_token() -> String {
    random_string(32)
}

impl Inscriptions {
    /// vérifie qu'une inscription peut être enregistrée (ouverture, places, doublons)
    pub fn verifier_inscription(&self, formulaire: &Inscription) -> Result<(), RefusInscription> {
        if !self.parametres.inscriptions {
            return Err(RefusInscription::Fermees);
        }

        if self.nombre_inscrits + 1 > self.limite_inscrits {
            event!(
                Level::INFO,
                "Le nombre d'inscrit a atteint son maximum ({}/{}).",
                self.nombre_inscrits,
                self.limite_inscrits
            );
            return Err(RefusInscription::Complet);
        }

        let email_normalise = normalise(&formulaire.email);
        let nom_normalise = normalise(&formulaire.nom);
        let prenom_normalise = normalise(&formulaire.prenom);
        let doublon = self.inscriptions.values().any(|existante| {
            normalise(&existante.email) == email_normalise
                || (normalise(&existante.nom) == nom_normalise
                    && normalise(&existante.prenom) == prenom_normalise)
        });
        if doublon {
            event!(
                Level::INFO,
                "Inscription refusée : doublon détecté pour {} {}.",
                formulaire.prenom,
                formulaire.nom
            );
            return Err(RefusInscription::Doublon);
        }

        Ok(())
    }

    /// enregistre l'inscription sous `token` si elle est valide, puis sauvegarde sur disque.
    /// en cas d'échec de sauvegarde, l'inscription est retirée de la mémoire.
    pub async fn nouvelle_inscription(
        &mut self,
        token: String,
        formulaire: Inscription,
    ) -> Result<(), ErreurInscription> {
        self.verifier_inscription(&formulaire)
            .map_err(ErreurInscription::Refusee)?;

        self.inscriptions.insert(token.clone(), formulaire);
        self.nombre_inscrits += 1;

        if let Err(e) = self.save().await {
            self.inscriptions.remove(&token);
            self.nombre_inscrits -= 1;
            return Err(ErreurInscription::Sauvegarde(e));
        }

        Ok(())
    }
}
