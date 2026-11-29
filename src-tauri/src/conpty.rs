//! Sideloaded ConPTY (Windows x64): the inbox one drops sequences such as `OSC 111`.
//!
//! `conpty.dll` + `OpenConsole.exe` are embedded, extracted to a per-version directory and
//! `conpty.dll` is preloaded by full path. portable-pty then loads `conpty.dll` by name and
//! gets this module (already loaded), which starts the `OpenConsole.exe` next to it.

use std::path::{Path, PathBuf};

const VERSION: &str = "1.25.261109001";
const FILES: [(&str, &[u8]); 2] = [
    ("conpty.dll", include_bytes!("../vendor/conpty/x64/conpty.dll")),
    ("OpenConsole.exe", include_bytes!("../vendor/conpty/x64/OpenConsole.exe")),
];

/// Call before the first pty is created. Falls back to the inbox ConPTY on any error.
pub fn init() {
    match extract() {
        Ok(dll) => {
            if let Err(e) = load(&dll) {
                eprintln!("bundled conpty not loaded: {e}");
            }
        }
        Err(e) => eprintln!("bundled conpty not extracted: {e}"),
    }
}

fn dir() -> PathBuf {
    let base = match crate::config::portable_dir() {
        Some(settings) => settings,
        None => dirs::data_local_dir().unwrap_or_else(std::env::temp_dir).join("terminux"),
    };
    base.join("conpty").join(VERSION)
}

/// Writes the files unless an identical copy exists (a running instance keeps them locked).
fn extract() -> std::io::Result<PathBuf> {
    let dir = dir();
    std::fs::create_dir_all(&dir)?;
    for (name, bytes) in FILES {
        let path = dir.join(name);
        if std::fs::read(&path).is_ok_and(|b| b == bytes) {
            continue;
        }
        let tmp = dir.join(format!("{name}.{}.tmp", std::process::id()));
        std::fs::write(&tmp, bytes)?;
        if let Err(e) = std::fs::rename(&tmp, &path) {
            let _ = std::fs::remove_file(&tmp);
            return Err(e);
        }
    }
    Ok(dir.join("conpty.dll"))
}

fn load(dll: &Path) -> std::io::Result<()> {
    use std::os::windows::ffi::OsStrExt;
    unsafe extern "system" {
        fn LoadLibraryW(name: *const u16) -> *mut std::ffi::c_void;
    }
    let wide: Vec<u16> = dll.as_os_str().encode_wide().chain(Some(0)).collect();
    if unsafe { LoadLibraryW(wide.as_ptr()) }.is_null() {
        return Err(std::io::Error::last_os_error());
    }
    Ok(())
}
