use anyhow::Result;

use crate::inscriptions::{Inscription, Inscriptions};

impl Inscriptions {
    /// Inverse la validation d'un ticket et sauvegarde les inscriptions.
    /// Renvoie le ticket mis à jour, ou None si le ticket n'existe pas.
    pub async fn inverser_validation(&mut self, id: &str) -> Result<Option<Inscription>> {
        let Some(ticket) = self.inscriptions.get_mut(id) else {
            return Ok(None);
        };
        ticket.valide = !ticket.valide;
        let mise_a_jour = ticket.clone();

        if let Err(e) = self.save().await {
            if let Some(ticket) = self.inscriptions.get_mut(id) {
                ticket.valide = !ticket.valide;
            }
            return Err(e);
        }

        Ok(Some(mise_a_jour))
    }
}
