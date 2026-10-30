use anyhow::Result;

use super::{Equipe, EquipeResume, Inscriptions, Parametres, maintenant, new::normalise};

impl Inscriptions {
    /// Liste les équipes triées par nom
    pub fn equipes(&self) -> Vec<EquipeResume> {
        let mut equipes: Vec<EquipeResume> =
            self.equipes.values().map(EquipeResume::from).collect();
        equipes.sort_by(|a, b| a.nom.cmp(&b.nom));
        equipes
    }

    pub fn equipe(&self, id: &str) -> Option<&Equipe> {
        self.equipes.get(id)
    }

    pub fn equipe_existe(&self, id: &str) -> bool {
        self.equipes.contains_key(id)
    }

    /// Renvoie l'identifiant de l'inscription associée à cet e-mail (insensible à la casse)
    pub fn token_par_email(&self, email: &str) -> Option<String> {
        let email = normalise(email);
        self.inscriptions
            .iter()
            .find(|(_, inscription)| normalise(&inscription.email) == email)
            .map(|(token, _)| token.clone())
    }

    pub async fn definir_parametres(&mut self, parametres: Parametres) -> Result<()> {
        self.parametres = parametres;
        self.save().await
    }

    /// `id` est aussi le token de l'équipe côté simulation.
    pub async fn creer_equipe(&mut self, id: String, nom: String) -> Result<EquipeResume> {
        let equipe = Equipe { id, nom, pin: None };
        self.equipes.insert(equipe.id.clone(), equipe.clone());
        self.save().await?;

        Ok(EquipeResume::from(&equipe))
    }

    /// Crée une équipe dont le participant `id` devient membre.
    pub async fn creer_equipe_pour(
        &mut self,
        id: &str,
        equipe_id: String,
        nom: String,
        pin: Option<String>,
    ) -> Result<EquipeResume> {
        let equipe = Equipe {
            id: equipe_id,
            nom,
            pin,
        };
        self.equipes.insert(equipe.id.clone(), equipe.clone());
        if let Some(inscription) = self.inscriptions.get_mut(id) {
            inscription.equipe_id = Some(equipe.id.clone());
        }
        self.save().await?;

        Ok(EquipeResume::from(&equipe))
    }

    /// Valide ou invalide un billet. Renvoie `false` si l'inscription n'existe pas.
    pub async fn definir_billet_valide(&mut self, id: &str, valide: bool) -> Result<bool> {
        let Some(inscription) = self.inscriptions.get_mut(id) else {
            return Ok(false);
        };
        inscription.valide = valide;
        inscription.billet_valide_le = valide.then(maintenant);
        self.save().await?;

        Ok(true)
    }

    /// Affecte un participant à une équipe. Renvoie `false` si l'inscription n'existe pas.
    pub async fn definir_equipe(&mut self, id: &str, equipe_id: Option<String>) -> Result<bool> {
        let Some(inscription) = self.inscriptions.get_mut(id) else {
            return Ok(false);
        };
        inscription.equipe_id = equipe_id;
        self.save().await?;

        Ok(true)
    }
}
