//! Tracks which challenges each team has completed.
//!
//! ```rust,ignore
//! let mut system = ChallengeProgress::new();
//! system.check_challenge(1, "team-42").unwrap();
//! system.check_challenge(2, "team-42").unwrap();
//!
//! assert!(system.is_challenge_checked(1, "team-42").unwrap());
//! assert!(system.is_challenge_checked(2, "team-42").unwrap());
//! assert_eq!(system.completed_count("team-42"), 2);
//! ```

use anyhow::{Context, Result};
use serde::{Deserialize, Serialize};
use std::collections::HashMap;
use std::error::Error;
use std::fmt;
use std::path::PathBuf;

/// Number of challenges a single team bitmask can hold (one per bit of a `u64`).
pub const MAX_CHALLENGES: u8 = 64;

#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum ChallengeError {
    /// The challenge number does not fit in the team's `u64` bitmask.
    OutOfRange { challenge: u8 },
}

impl fmt::Display for ChallengeError {
    fn fmt(&self, f: &mut fmt::Formatter<'_>) -> fmt::Result {
        match self {
            ChallengeError::OutOfRange { challenge } => write!(
                f,
                "challenge {challenge} is out of range (must be less than {MAX_CHALLENGES})"
            ),
        }
    }
}

impl Error for ChallengeError {}

/// Maps each team id to a `u64` bitmask of completed challenges.
#[derive(Clone, Debug, Default, Deserialize, Serialize)]
pub struct ChallengeProgress {
    teams: HashMap<String, u64>,
    /// First completion time of each challenge (ms since Unix epoch), per team.
    /// Used to break ties in the leaderboard: at equal points, the team that
    /// reached the score first ranks higher.
    #[serde(default)]
    horodatages: HashMap<String, HashMap<u8, u64>>,
}

impl ChallengeProgress {
    pub fn new() -> Self {
        Self::default()
    }

    /// Loads persisted progress, starting empty if the file has not been created yet.
    pub async fn load() -> Result<Self> {
        let path = persistence_path();
        let content = match tokio::fs::read_to_string(&path).await {
            Ok(content) => content,
            Err(error) if error.kind() == std::io::ErrorKind::NotFound => return Ok(Self::new()),
            Err(error) => return Err(error).with_context(|| format!("reading {}", path.display())),
        };
        serde_json::from_str(&content).with_context(|| format!("parsing {}", path.display()))
    }

    /// Persists a snapshot of challenge progress to disk.
    pub async fn save(&self) -> Result<()> {
        let path = persistence_path();
        let content = serde_json::to_vec_pretty(self)?;
        tokio::fs::write(&path, content)
            .await
            .with_context(|| format!("writing {}", path.display()))
    }

    /// Marks `challenge` as completed by `team_id` (sets its bit) and records
    /// the current time as its completion time.
    pub fn check_challenge(&mut self, challenge: u8, team_id: &str) -> Result<(), ChallengeError> {
        self.check_challenge_at(challenge, team_id, now_ms())
    }

    /// Like [`check_challenge`](Self::check_challenge), but with an explicit
    /// completion timestamp (ms since Unix epoch). An existing timestamp is
    /// kept, so the first completion time always wins.
    pub fn check_challenge_at(
        &mut self,
        challenge: u8,
        team_id: &str,
        at_ms: u64,
    ) -> Result<(), ChallengeError> {
        let mask = challenge_mask(challenge)?;
        *self.teams.entry(team_id.to_owned()).or_insert(0) |= mask;
        self.horodatages
            .entry(team_id.to_owned())
            .or_default()
            .entry(challenge)
            .or_insert(at_ms);
        Ok(())
    }

    /// Marks `challenge` as not completed by `team_id` (clears its bit).
    /// Unknown teams are left untouched rather than being created.
    pub fn uncheck_challenge(
        &mut self,
        challenge: u8,
        team_id: &str,
    ) -> Result<(), ChallengeError> {
        let mask = challenge_mask(challenge)?;
        if let Some(bits) = self.teams.get_mut(team_id) {
            *bits &= !mask;
        }
        if let Some(times) = self.horodatages.get_mut(team_id) {
            times.remove(&challenge);
        }
        Ok(())
    }

    /// Flips the state of `challenge` for `team_id` and returns the new state
    /// (`true` if it is now completed).
    pub fn toggle_challenge(
        &mut self,
        challenge: u8,
        team_id: &str,
    ) -> Result<bool, ChallengeError> {
        let mask = challenge_mask(challenge)?;
        let bits = self.teams.entry(team_id.to_owned()).or_insert(0);
        *bits ^= mask;
        let checked = *bits & mask != 0;
        let times = self.horodatages.entry(team_id.to_owned()).or_default();
        if checked {
            times.entry(challenge).or_insert_with(now_ms);
        } else {
            times.remove(&challenge);
        }
        Ok(checked)
    }

    /// Returns whether `team_id` has completed `challenge`.
    pub fn is_challenge_checked(
        &self,
        challenge: u8,
        team_id: &str,
    ) -> Result<bool, ChallengeError> {
        let mask = challenge_mask(challenge)?;
        Ok(self.teams.get(team_id).is_some_and(|bits| bits & mask != 0))
    }

    /// Returns the raw bitmask of completed challenges for `team_id` (0 if unknown).
    pub fn team_bits(&self, team_id: &str) -> u64 {
        self.teams.get(team_id).copied().unwrap_or(0)
    }

    /// Returns how many challenges `team_id` has completed.
    pub fn completed_count(&self, team_id: &str) -> u32 {
        self.team_bits(team_id).count_ones()
    }

    /// Returns the numbers of the challenges completed by `team_id`, in ascending order.
    pub fn checked_challenges(&self, team_id: &str) -> Vec<u8> {
        let bits = self.team_bits(team_id);
        (0..MAX_CHALLENGES)
            .filter(|&challenge| bits & (1u64 << challenge) != 0)
            .collect()
    }

    /// Returns when `team_id` completed `challenge` (ms since Unix epoch), if ever.
    pub fn checked_at(&self, challenge: u8, team_id: &str) -> Option<u64> {
        self.horodatages.get(team_id)?.get(&challenge).copied()
    }

    /// Returns the most recent completion time of `team_id` (ms since Unix epoch),
    /// i.e. when it reached its current score. `None` if it has no completed challenge.
    pub fn last_completion_ms(&self, team_id: &str) -> Option<u64> {
        self.horodatages.get(team_id)?.values().max().copied()
    }
}

fn now_ms() -> u64 {
    std::time::SystemTime::now()
        .duration_since(std::time::UNIX_EPOCH)
        .map(|d| d.as_millis() as u64)
        .unwrap_or(0)
}

fn persistence_path() -> PathBuf {
    std::env::var_os("CHALLENGES_PATH")
        .map(PathBuf::from)
        .unwrap_or_else(|| PathBuf::from("./data/challenges.json"))
}

fn challenge_mask(challenge: u8) -> Result<u64, ChallengeError> {
    if challenge < MAX_CHALLENGES {
        Ok(1u64 << challenge)
    } else {
        Err(ChallengeError::OutOfRange { challenge })
    }
}
