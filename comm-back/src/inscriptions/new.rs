use crate::{
    email,
    inscriptions::{Inscription, Inscriptions},
    pass, qr_code,
};
use anyhow::{Result, anyhow};
use base64::Engine;
use tracing::{Level, event};

fn normalise(texte: &str) -> String {
    texte.trim().to_lowercase()
}

pub(super) fn random_string(n: usize) -> String {
    let mut bytes = vec![0u8; n];
    rand::fill(&mut bytes);

    base64::engine::general_purpose::URL_SAFE_NO_PAD.encode(bytes)
}

impl Inscriptions {
    pub async fn nouvelle_inscription(&mut self, formulaire: Inscription) -> Result<String> {
        if self.nombre_inscrits + 1 > self.limite_inscrits {
            event!(
                Level::INFO,
                "Le nombre d'inscrit a atteint son maximum ({}/{}).",
                self.nombre_inscrits,
                self.limite_inscrits
            );
            return Err(anyhow!("Le nombre d'inscrit a atteint son maximum."));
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
            return Err(anyhow!(
                "Une inscription existe déjà avec ce nom, ce prénom ou cette adresse email."
            ));
        }

        let token = random_string(32);

        let email_data = (
            formulaire.email.clone(),
            formulaire.prenom.clone(),
            token.clone(),
        );
        self.inscriptions.insert(token.clone(), formulaire.clone());
        self.nombre_inscrits += 1;

        let qr_code_content = format!("https://neon-dawn.isenengineering.fr/ticket/{}", &token);

        // écriture en parallèle
        let nom = formulaire.nom.clone();
        let (save, gen_qr_code, gen_pkpass) = tokio::join!(
            // sauvegarde les modifications sur la liste d'inscrits
            self.save(),
            // génère et écrit le QR_Code du nouvelle inscrit.
            qr_code::generate_to_disk(&token, &qr_code_content),
            // génère un pkpass pour ajouter le ticket dans le apple wallet de l'utilisateur
            pass::build_pkpass(&token, formulaire)
        );

        if let Err(e) = save {
            event!(Level::ERROR, "Inscriptions::save {}", e);
            return Err(e);
        }

        if let Err(e) = gen_qr_code {
            event!(Level::ERROR, "qr_code::generate_to_disk {}", e);
            return Err(e);
        }
        if let Err(e) = gen_pkpass {
            event!(Level::ERROR, "gen_pkpass::build_pkpass {}", e);
            return Err(e);
        }

        // envoie un email de confirmation (via l'smtp de google)
        if let Err(e) = email::send_confirmation(email_data.0, email_data.1, email_data.2).await {
            event!(Level::ERROR, "email::send_confirmation {}", e);
            return Err(e);
        }
        event!(Level::INFO, "email de confirmation envoyée à {}", nom);

        Ok(token)
    }
}
