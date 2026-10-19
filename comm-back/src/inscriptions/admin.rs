use anyhow::Result;

use super::{Equipe, Inscriptions, Parametres, maintenant, new::random_string};

impl Inscriptions {
    /// Liste les équipes triées par nom
    pub fn equipes(&self) -> Vec<Equipe> {
        let mut equipes: Vec<Equipe> = self.equipes.values().cloned().collect();
        equipes.sort_by(|a, b| a.nom.cmp(&b.nom));
        equipes
    }

    pub fn equipe_existe(&self, id: &str) -> bool {
        self.equipes.contains_key(id)
    }

    pub async fn definir_parametres(&mut self, parametres: Parametres) -> Result<()> {
        self.parametres = parametres;
        self.save().await
    }

    pub async fn creer_equipe(&mut self, nom: String) -> Result<Equipe> {
        let equipe = Equipe {
            id: random_string(8),
            nom,
        };
        self.equipes.insert(equipe.id.clone(), equipe.clone());
        self.save().await?;

        Ok(equipe)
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
