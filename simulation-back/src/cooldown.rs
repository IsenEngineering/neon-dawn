use std::{
    collections::{HashMap, hash_map::Entry},
    sync::{Arc, Mutex},
    time::{Duration, Instant},
};

#[derive(Clone, Copy, PartialEq, Eq, Hash)]
pub enum Action {
    Register,
    Customize,
    Ping,
    Laser,
}

impl Action {
    pub const fn duration(self) -> Duration {
        match self {
            Action::Register | Action::Customize => Duration::from_secs(1),
            Action::Ping | Action::Laser => Duration::from_millis(500),
        }
    }
}

/// Last time each (action, team, name) was successfully performed
#[derive(Clone, Default)]
pub struct Cooldowns(Arc<Mutex<HashMap<(Action, String, String), Instant>>>);

impl Cooldowns {
    /// Claims the action for (team, name), or returns the remaining wait if it is still cooling down
    pub fn claim(&self, action: Action, team: &str, name: &str) -> Result<(), Duration> {
        let mut map = self.0.lock().unwrap_or_else(|e| e.into_inner());
        let now = Instant::now();
        match map.entry((action, team.to_string(), name.to_string())) {
            Entry::Occupied(mut last) => {
                let elapsed = now.duration_since(*last.get());
                if elapsed < action.duration() {
                    return Err(action.duration() - elapsed);
                }
                last.insert(now);
                Ok(())
            }
            Entry::Vacant(slot) => {
                slot.insert(now);
                Ok(())
            }
        }
    }
}
