use std::fmt;

#[derive(Debug, PartialEq, Eq)]
pub enum SatelliteError {
    TeamFull { max: usize },
    NameTaken,
    InvalidName,
    NotFound,
}

impl fmt::Display for SatelliteError {
    fn fmt(&self, f: &mut fmt::Formatter<'_>) -> fmt::Result {
        match self {
            Self::TeamFull { max } => {
                write!(f, "l'équipe a déjà atteint la limite de {max} satellites")
            }
            Self::NameTaken => write!(f, "un satellite porte déjà ce nom de code dans l'équipe"),
            Self::InvalidName => write!(
                f,
                "le nom doit contenir au maximum 4 lettres majuscules et 6 chiffres"
            ),
            Self::NotFound => write!(f, "satellite ou équipe introuvable"),
        }
    }
}

impl std::error::Error for SatelliteError {}
