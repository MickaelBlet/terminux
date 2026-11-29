//! Unity LauncherEntry (`com.canonical.Unity.LauncherEntry`) on Linux: taskbar progress,
//! urgency and badge count read by docks/panels (Dash to Panel, Dash to Dock, Plank, KDE).
//! Each window reports its own state; the app entry shows their aggregate.

use std::collections::HashMap;
use std::sync::Mutex;

use serde::Deserialize;

/// OSC 9;4 progress: state 1 normal, 2 error, 3 indeterminate, 4 paused; value 0-100.
#[derive(Deserialize, Clone, Copy, Debug, PartialEq)]
pub struct Progress {
    pub state: u8,
    pub value: u8,
}

#[derive(Deserialize, Default, Clone, Copy, Debug, PartialEq)]
#[serde(default)]
pub struct EntryState {
    pub progress: Option<Progress>,
    pub urgent: bool,
    pub count: u32,
}

#[derive(Default)]
pub struct LauncherEntries {
    windows: Mutex<HashMap<String, EntryState>>,
    last: Mutex<Option<EntryState>>,
}

/// Most significant first: error, paused, normal, indeterminate (same as `taskbar.ts`).
fn rank(state: u8) -> u8 {
    match state {
        2 => 0,
        4 => 1,
        1 => 2,
        _ => 3,
    }
}

/// Worst progress wins (lowest value among equals), urgent if any, counts add up.
pub fn aggregate<'a>(states: impl IntoIterator<Item = &'a EntryState>) -> EntryState {
    let mut out = EntryState::default();
    for s in states {
        out.urgent |= s.urgent;
        out.count += s.count;
        if let Some(p) = s.progress.filter(|p| (1..=4).contains(&p.state)) {
            let better = out.progress.is_none_or(|b| (rank(p.state), p.value) < (rank(b.state), b.value));
            if better {
                out.progress = Some(p);
            }
        }
    }
    out
}

#[cfg(target_os = "linux")]
fn state_name(state: u8) -> &'static str {
    match state {
        2 => "error",
        3 => "indeterminate",
        4 => "paused",
        _ => "normal",
    }
}

impl LauncherEntries {
    /// Record a window's state (`None`: window gone) and publish the aggregate if it changed.
    pub fn set(&self, label: &str, state: Option<EntryState>) {
        let total = {
            let mut w = self.windows.lock().unwrap();
            match state {
                Some(s) => w.insert(label.to_string(), s),
                None => w.remove(label),
            };
            aggregate(w.values())
        };
        let mut last = self.last.lock().unwrap();
        if *last != Some(total) {
            *last = Some(total);
            emit(&total);
        }
    }
}

/// Desktop file id the shell matched the window to: launcher-provided, overridable.
#[cfg(target_os = "linux")]
fn desktop_id() -> String {
    std::env::var("TERMINUX_DESKTOP_ID")
        .ok()
        .or_else(|| {
            let f = std::env::var("GIO_LAUNCHED_DESKTOP_FILE").ok()?;
            Some(std::path::Path::new(&f).file_name()?.to_string_lossy().into_owned())
        })
        .filter(|s| !s.is_empty())
        .unwrap_or_else(|| "Terminux.desktop".into())
}

#[cfg(target_os = "linux")]
fn emit(s: &EntryState) {
    use gio::glib::{ToVariant, Variant};

    let (value, state) = s.progress.map_or((0.0, "normal"), |p| (f64::from(p.value.min(100)) / 100.0, state_name(p.state)));
    let props: HashMap<String, Variant> = HashMap::from([
        ("progress".into(), value.to_variant()),
        ("progress-visible".into(), s.progress.is_some().to_variant()),
        // Non-standard: lets aware docks color (error/paused) or animate (indeterminate) the bar.
        ("progress-state".into(), state.to_variant()),
        ("urgent".into(), s.urgent.to_variant()),
        ("count".into(), i64::from(s.count).to_variant()),
        ("count-visible".into(), (s.count > 0).to_variant()),
    ]);
    let uri = format!("application://{}", desktop_id());
    let res = gio::bus_get_sync(gio::BusType::Session, gio::Cancellable::NONE).and_then(|c| {
        c.emit_signal(
            None,
            "/com/terminux/app/LauncherEntry",
            "com.canonical.Unity.LauncherEntry",
            "Update",
            Some(&(uri, props).to_variant()),
        )
    });
    if let Err(e) = res {
        eprintln!("launcher entry: {e}");
    }
}

#[cfg(not(target_os = "linux"))]
fn emit(_: &EntryState) {}

#[cfg(test)]
mod tests {
    use super::*;

    fn st(progress: Option<(u8, u8)>, urgent: bool, count: u32) -> EntryState {
        EntryState { progress: progress.map(|(state, value)| Progress { state, value }), urgent, count }
    }

    #[test]
    fn aggregates_windows() {
        let a = aggregate(&[st(Some((1, 40)), false, 1), st(Some((1, 20)), true, 2), st(None, false, 0)]);
        assert_eq!(a, st(Some((1, 20)), true, 3));
        assert_eq!(aggregate(&[st(Some((1, 10)), false, 0), st(Some((2, 90)), false, 0)]).progress, Some(Progress { state: 2, value: 90 }));
        assert_eq!(aggregate(&[st(Some((3, 0)), false, 0), st(Some((4, 50)), false, 0)]).progress.unwrap().state, 4);
        assert_eq!(aggregate(&[st(Some((0, 50)), false, 0)]).progress, None);
        assert_eq!(aggregate(&[]), EntryState::default());
    }
}
