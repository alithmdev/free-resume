// The installed app: a window with the same pages as alithm.dev/resume, kept inside the program. The page can do one thing more than in a browser: ask to save a file.
#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

use std::path::{Path, PathBuf};
use tauri::{
    ipc::{InvokeBody, Request},
    webview::NewWindowResponse,
    AppHandle, Url, WebviewUrl, WebviewWindow, WebviewWindowBuilder,
};

/// The kinds of files the app makes, and nothing else.
const KINDS: [(&str, &str); 4] = [("pdf", "PDF"), ("docx", "Word"), ("txt", "Text"), ("json", "Backup")];

/// The page sends the name with %-signs, because a header takes only plain letters.
fn unescape(s: &str) -> String {
    let (b, mut out, mut i) = (s.as_bytes(), Vec::new(), 0);
    while i < b.len() {
        let code = if b[i] == b'%' { s.get(i + 1..i + 3).and_then(|h| u8::from_str_radix(h, 16).ok()) } else { None };
        out.push(code.unwrap_or(b[i]));
        i += if code.is_some() { 3 } else { 1 };
    }
    String::from_utf8_lossy(&out).into_owned()
}

/// A plain file name of a kind we make: no folders, no signs a computer can't take.
fn proper(name: &str) -> Option<(String, &'static str, &'static str)> {
    let name: String = name.chars().filter(|c| !c.is_control() && !r#"\/:*?"<>|"#.contains(*c)).take(160).collect();
    let name = name.trim_start_matches(['.', ' ']).to_string();
    let end = Path::new(&name).extension()?.to_str()?.to_lowercase();
    KINDS.iter().find(|k| k.0 == end).map(|k| (name, k.0, k.1))
}

#[cfg(not(feature = "check"))]
fn ask_where(app: &AppHandle, window: &WebviewWindow, name: &str, end: &str, kind: &str) -> Option<PathBuf> {
    use tauri_plugin_dialog::DialogExt;
    let picked = app.dialog().file().set_parent(window).set_file_name(name).add_filter(kind, &[end]).blocking_save_file()?;
    let mut path = picked.into_path().ok()?;
    if path.extension().is_none() {
        path.set_extension(end);
    }
    Some(path)
}

#[cfg(feature = "check")]
fn ask_where(_: &AppHandle, _: &WebviewWindow, name: &str, _: &str, _: &str) -> Option<PathBuf> {
    Some(PathBuf::from(std::env::var_os("CHECK_DIR")?).join(name))
}

/// Opens the save window and writes the file there. Gives back the name it got, or nothing when the window was closed.
#[tauri::command]
async fn save_file(app: AppHandle, window: WebviewWindow, request: Request<'_>) -> Result<Option<String>, String> {
    let name = request.headers().get("name").and_then(|v| v.to_str().ok()).map(unescape).unwrap_or_default();
    let (name, end, kind) = proper(&name).ok_or("not a file this app makes")?;
    let bytes = match request.body() {
        InvokeBody::Raw(b) => b.clone(),
        InvokeBody::Json(v) => numbers(v).ok_or("no file came")?,
    };
    let Some(path) = ask_where(&app, &window, &name, end, kind) else { return Ok(None) };
    std::fs::write(&path, bytes).map_err(|e| e.to_string())?;
    Ok(path.file_name().map(|n| n.to_string_lossy().into_owned()))
}

/// Some systems hand the bytes over as a list of numbers.
fn numbers(v: &serde_json::Value) -> Option<Vec<u8>> {
    v.as_array()?.iter().map(|n| n.as_u64().and_then(|n| u8::try_from(n).ok())).collect()
}

/// Only the pages inside the program open in this window.
fn ours(url: &Url) -> bool {
    matches!(url.scheme(), "tauri" | "about") || url.host_str() == Some("tauri.localhost")
}

/// Every other link opens in the browser of the computer.
fn outside(url: &Url) {
    if matches!(url.scheme(), "https" | "http" | "mailto") {
        let _ = open::that_detached(url.as_str());
    }
}

fn main() {
    tauri::Builder::default()
        .plugin(tauri_plugin_dialog::init())
        .invoke_handler(tauri::generate_handler![save_file])
        .setup(|app| {
            let window = WebviewWindowBuilder::new(app, "main", WebviewUrl::App("index.html".into()))
                .title("Free Resume")
                .inner_size(1280.0, 840.0)
                .min_inner_size(360.0, 560.0)
                .prevent_overflow() // never taller than the screen
                .center()
                .background_color(tauri::window::Color(10, 55, 208, 255))
                .disable_drag_drop_handler() // the page takes dropped files itself
                .on_navigation(|url| {
                    let ok = ours(url);
                    if !ok {
                        outside(url);
                    }
                    ok
                })
                .on_new_window(|url, _| {
                    outside(&url);
                    NewWindowResponse::Deny
                });
            #[cfg(feature = "check")]
            let window = window
                .initialization_script(format!("window.__OLD=[{:?},{:?}]", include_bytes!("../old/side-right.pdf"), include_bytes!("../old/word-header.docx")))
                .initialization_script(include_str!("../check.js"));
            window.build()?;
            Ok(())
        })
        .run(tauri::generate_context!())
        .expect("the window could not open");
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn names() {
        assert_eq!(proper("Zoë-Núñez-Resume.pdf"), Some(("Zoë-Núñez-Resume.pdf".into(), "pdf", "PDF")));
        assert_eq!(proper("../../x.pdf").unwrap().0, "x.pdf");
        assert_eq!(proper(r"C:\Windows\x.docx").unwrap().0, "CWindowsx.docx");
        for bad in ["x.exe", "x.pdf.bat", "x", "", ".pdf", "..", "x.lnk"] {
            assert!(proper(bad).is_none(), "{bad}");
        }
        assert_eq!(unescape("Zo%C3%AB%20100%"), "Zoë 100%");
    }

    #[test]
    fn addresses() {
        for (u, ok) in [("tauri://localhost/help/", true), ("http://tauri.localhost/", true), ("https://alithm.dev/", false), ("https://tauri.localhost.evil.com/", false), ("file:///etc/passwd", false), ("data:text/html,x", false)] {
            assert_eq!(ours(&u.parse().unwrap()), ok, "{u}");
        }
    }
}
