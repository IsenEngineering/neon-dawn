use crate::{
    Etat, email,
    inscriptions::{ErreurInscription, Inscription, RefusInscription, maintenant, nouveau_token},
    pass, qr_code,
};
use axum::{Json, extract::State, http::StatusCode};
use tracing::{Level, event};

fn refus(raison: RefusInscription) -> (StatusCode, String) {
    match raison {
        RefusInscription::Fermees => (
            StatusCode::FORBIDDEN,
            "Les inscriptions sont fermées.".to_string(),
        ),
        RefusInscription::Complet => (
            StatusCode::CONFLICT,
            "Le nombre d'inscrits a atteint son maximum.".to_string(),
        ),
        RefusInscription::Doublon => (
            StatusCode::CONFLICT,
            "Une inscription existe déjà avec ce nom, ce prénom ou cette adresse email."
                .to_string(),
        ),
    }
}

fn erreur_interne() -> (StatusCode, String) {
    (
        StatusCode::INTERNAL_SERVER_ERROR,
        "Erreur interne, veuillez réessayer.".to_string(),
    )
}

pub async fn handle(
    State(etat): State<Etat>,
    Json(mut inscription): Json<Inscription>,
) -> Result<(StatusCode, String), (StatusCode, String)> {
    if !inscription.engagement_reglement {
        return Err((
            StatusCode::BAD_REQUEST,
            "Vous devez accepter le règlement pour avoir un ticket".to_string(),
        ));
    }
    if inscription.affinite_programmation > 4 {
        return Err((
            StatusCode::BAD_REQUEST,
            "affinite_programmation > 4".to_string(),
        ));
    }
    if inscription.nom.len() <= 2
        || inscription.prenom.len() <= 2
        || !inscription.email.contains("@")
        || !inscription.email.contains(".")
    {
        return Err((
            StatusCode::BAD_REQUEST,
            "Vous n'avez pas rempli correctement les champs.".to_string(),
        ));
    }

    inscription.valide = false;
    inscription.equipe_id = None;
    inscription.inscrit_le = Some(maintenant());
    inscription.billet_valide_le = None;

    // refus rapide avant de générer les fichiers du billet
    etat.inscriptions
        .read()
        .await
        .verifier_inscription(&inscription)
        .map_err(refus)?;

    let token = nouveau_token();
    let qr_code_content = format!("https://neon-dawn.isenengineering.fr/ticket/{}", token);

    // génération hors verrou : ces opérations peuvent être lentes
    let (resultat_qr_code, resultat_pkpass) = tokio::join!(
        qr_code::generate_to_disk(&token, &qr_code_content),
        pass::build_pkpass(&token, inscription.clone())
    );
    if let Err(e) = resultat_qr_code {
        event!(Level::ERROR, "qr_code::generate_to_disk {}", e);
        return Err(erreur_interne());
    }
    if let Err(e) = resultat_pkpass {
        event!(Level::ERROR, "pass::build_pkpass {}", e);
        return Err(erreur_interne());
    }

    let email_participant = inscription.email.clone();
    let prenom = inscription.prenom.clone();
    let nom = inscription.nom.clone();

    {
        let mut inscriptions = etat.inscriptions.write().await;
        inscriptions
            .nouvelle_inscription(token.clone(), inscription)
            .await
            .map_err(|e| match e {
                ErreurInscription::Refusee(raison) => refus(raison),
                ErreurInscription::Sauvegarde(e) => {
                    event!(Level::ERROR, "Inscriptions::nouvelle_inscription {}", e);
                    erreur_interne()
                }
            })?;
    }
    event!(Level::INFO, "Nouvelle inscription ({})", nom);

    // l'inscription est déjà enregistrée : un échec d'envoi ne doit pas la faire paraître échouée
    if let Err(e) = email::send_confirmation(email_participant, prenom, token.clone()).await {
        event!(Level::ERROR, "email::send_confirmation {}", e);
    }

    Ok((StatusCode::CREATED, token))
}
