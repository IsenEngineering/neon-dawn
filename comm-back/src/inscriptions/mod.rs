use serde::{Deserialize, Serialize};
use std::collections::HashMap;
use std::time::{SystemTime, UNIX_EPOCH};

mod admin;
mod io;
mod new;
mod valide;

pub use new::{ErreurInscription, RefusInscription, nouveau_token};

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
    pub engagement_reglement: bool,
    pub valide: bool,
    /// Identifiant de l'équipe, `None` si le participant n'en a pas.
    pub equipe_id: Option<String>,
    /// Date d'inscription en secondes depuis l'epoch UNIX.
    pub inscrit_le: Option<u64>,
    /// Date de validation du billet en secondes depuis l'epoch UNIX.
    pub billet_valide_le: Option<u64>,
}

#[derive(Serialize, Deserialize, Debug, Clone)]
pub struct Equipe {
    pub id: String,
    pub nom: String,
    /// Code optionnel (4 chiffres maximum) demandé pour rejoindre l'équipe.
    #[serde(default)]
    pub pin: Option<String>,
}

/// Vue publique d'une équipe : le PIN n'est jamais exposé, seulement s'il est requis.
#[derive(Serialize, Debug, Clone)]
pub struct EquipeResume {
    pub id: String,
    pub nom: String,
    pub pin_requis: bool,
}

impl From<&Equipe> for EquipeResume {
    fn from(equipe: &Equipe) -> Self {
        Self {
            id: equipe.id.clone(),
            nom: equipe.nom.clone(),
            pin_requis: equipe.pin.is_some(),
        }
    }
}

#[derive(Serialize, Deserialize, Debug, Clone, Copy)]
pub struct Parametres {
    pub inscriptions: bool,
    pub creation_equipes: bool,
    pub endpoint_equipes: bool,
}

impl Default for Parametres {
    fn default() -> Self {
        Self {
            inscriptions: true,
            creation_equipes: false,
            endpoint_equipes: false,
        }
    }
}

#[derive(Serialize, Deserialize)]
pub struct Inscriptions {
    inscriptions: HashMap<String, Inscription>,
    nombre_inscrits: u16,
    limite_inscrits: u16,
    #[serde(default)]
    equipes: HashMap<String, Equipe>,
    #[serde(default)]
    parametres: Parametres,
}

pub fn maintenant() -> u64 {
    SystemTime::now()
        .duration_since(UNIX_EPOCH)
        .map(|d| d.as_secs())
        .unwrap_or(0)
}

impl Inscriptions {
    /// Récupère un ticket en fonction de son identifiant
    pub fn ticket(&self, id: String) -> Option<&Inscription> {
        self.inscriptions.get(&id)
    }

    pub fn parametres(&self) -> Parametres {
        self.parametres
    }

    /// Liste les tickets par idenfiants
    pub fn list(&self) -> HashMap<String, Inscription> {
        self.inscriptions.clone()
    }
}
