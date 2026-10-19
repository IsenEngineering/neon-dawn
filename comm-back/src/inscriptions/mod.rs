use serde::{Deserialize, Serialize};
use std::collections::HashMap;

mod io;
mod new;

#[derive(Serialize, Deserialize, Debug, Clone)]
#[serde(rename_all = "lowercase")]
pub enum Campus {
    Toulon,
    Marseille,
}

#[derive(Serialize, Deserialize, Debug, Clone)]
pub struct Inscription {
    pub email: String,
    pub nom: String,
    pub prenom: String,
    pub promotion: String,
    pub campus: Campus,
    pub affinite_programmation: u32,
    pub droit_image: bool,
    pub engagement_reglement: bool,
    pub valide: bool,
    pub naissance: u32,
}

#[derive(Serialize, Deserialize)]
pub struct Inscriptions {
    inscriptions: HashMap<String, Inscription>,
    nombre_inscrits: u16,
    limite_inscrits: u16,
}

impl Inscriptions {
    /// Récupère un ticket en fonction de son identifiant
    pub fn ticket(&self, id: String) -> Option<&Inscription> {
        self.inscriptions.get(&id)
    }

    /// Liste les tickets par idenfiants
    pub fn list(&self) -> HashMap<String, Inscription> {
        self.inscriptions.clone()
    }
}
