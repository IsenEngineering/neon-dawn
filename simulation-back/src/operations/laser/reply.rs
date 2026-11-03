const TARGET_TOULON: (f64, f64) = (3.11667, 5.93333);
pub(super) fn close_to_toulon(lat: f64, lng: f64) -> bool {
    let distance = haversine_distance(lat, lng, TARGET_TOULON.0, TARGET_TOULON.1);

    distance < 50000.0
}

const ENONCE_TOULON: &str = include_str!("./enonce-toulon.txt");
// Enonce de Hugo Million-rousseau (@nash115 sur discord).
pub(super) fn toulon(input: &str) -> (String, bool) {
    match input {
        "33076125446279339606357290742802463867857361079104479067343850828630129406753" => {
            ("Félicitations !".to_string(), true)
        }
        _ => (ENONCE_TOULON.to_string(), false),
    }
}

const TARGET_TRIANGULATION: (f64, f64) = (7.610699, 99.071993);
/// Rayon (en mètres) au-delà duquel le pourcentage vaut 0%
const MAX_DISTANCE_METERS: f64 = 20_015_000.0;

/// Distance en mètres entre deux coordonnées (formule de Haversine)
fn haversine_distance(lat1: f64, lng1: f64, lat2: f64, lng2: f64) -> f64 {
    const EARTH_RADIUS: f64 = 6_371_000.0; // mètres

    let to_rad = |deg: f64| deg * std::f64::consts::PI / 180.0;

    let d_lat = to_rad(lat2 - lat1);
    let d_lng = to_rad(lng2 - lng1);

    let a = (d_lat / 2.0).sin().powi(2)
        + to_rad(lat1).cos() * to_rad(lat2).cos() * (d_lng / 2.0).sin().powi(2);
    let c = 2.0 * a.sqrt().atan2((1.0 - a).sqrt());

    EARTH_RADIUS * c
}

pub(super) fn triangulation(lat: f64, lng: f64) -> (String, bool) {
    let distance = haversine_distance(lat, lng, TARGET_TRIANGULATION.0, TARGET_TRIANGULATION.1);

    let progress = ((1.0 - distance / MAX_DISTANCE_METERS).clamp(0.0, 1.0)) * 100.0;

    let is_close = distance <= 100_000.0;

    let message = format!("{:.1}%", progress);

    (message, is_close)
}
