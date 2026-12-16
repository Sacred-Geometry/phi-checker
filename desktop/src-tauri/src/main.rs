// Phi Checker · Golden Calipers, the desktop overlay (S20).
//
// One transparent, always-on-top window covers the monitor under the cursor and carries the same core files as the demo page
// and the extension (app/js/). It lets every click through to the apps under it, except where the frame, its toolbar, a menu or
// the measuring panel lies: a thread follows the cursor, the page says whether that spot is its own, and the window takes or
// passes the clicks. A global shortcut and the tray icon show and hide it.
//
// Nothing here makes a network request: no updater, no telemetry, no remote pages (the web view loads only the bundled app/).
// The screen is read only when the magnifier asks for a picture (`capture`), and the picture goes to the page and is not kept.
#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

use std::sync::atomic::{AtomicBool, Ordering};
use std::sync::Mutex;
use std::thread;
use std::time::Duration;

use serde::Serialize;
use tauri::menu::{Menu, MenuItem, PredefinedMenuItem};
use tauri::tray::{MouseButton, MouseButtonState, TrayIconBuilder, TrayIconEvent};
use tauri::{AppHandle, Emitter, Manager, PhysicalPosition, PhysicalSize, WebviewWindow};
use tauri_plugin_global_shortcut::{Code, GlobalShortcutExt, Modifiers, Shortcut, ShortcutState};

const MAIN: &str = "main";
/// Shown in the tray menu and the page; Alt+Shift+G ("golden"), apart from the extension's Alt+Shift+P so both can run.
const SHORTCUT_TEXT: &str = "Alt+Shift+G";
/// The privacy page (I68). The app never fetches it: the tray item hands the address to the system to open in the browser.
const PRIVACY: &str = "https://sacred-geometry.github.io/phi-checker/privacy.html";

/// What the window does with the cursor: pass its clicks through (true) or take them.
struct Pass(AtomicBool);
/// The last cursor position sent to the page, in physical px of the screen.
struct Last(Mutex<(f64, f64)>);

#[derive(Clone, Serialize)]
struct Cursor {
    /// the cursor in the window's CSS px; outside the window when it lies on another monitor
    x: f64,
    y: f64,
    inside: bool,
}

fn main() {
    // Linux: run through X11 (XWayland under Wayland), where an always-on-top, click-through window and a global cursor
    // position work. A person can still set GDK_BACKEND themselves.
    #[cfg(target_os = "linux")]
    if std::env::var_os("GDK_BACKEND").is_none() {
        std::env::set_var("GDK_BACKEND", "x11");
    }

    let shortcut = Shortcut::new(Some(Modifiers::ALT | Modifiers::SHIFT), Code::KeyG);

    tauri::Builder::default()
        .plugin(
            tauri_plugin_global_shortcut::Builder::new()
                .with_handler(move |app, sc, event| {
                    if sc == &shortcut && event.state() == ShortcutState::Pressed {
                        toggle(app);
                    }
                })
                .build(),
        )
        .manage(Pass(AtomicBool::new(true)))
        .manage(Last(Mutex::new((f64::NAN, f64::NAN))))
        .invoke_handler(tauri::generate_handler![pass, hide, capture, shortcut_text, screen_access])
        .setup(move |app| {
            // macOS: no Dock icon; the tray icon (menu bar) is the app's handle
            #[cfg(target_os = "macos")]
            app.set_activation_policy(tauri::ActivationPolicy::Accessory);

            if let Err(e) = app.global_shortcut().register(shortcut) {
                // taken by another app: the tray icon still shows and hides the frame
                eprintln!("Phi Checker: the shortcut {SHORTCUT_TEXT} is taken ({e}); use the tray icon.");
            }
            tray(app.handle())?;
            if let Some(w) = app.get_webview_window(MAIN) {
                cover(&w);
                // shown first: on Linux the window has no surface to pass clicks through until it is shown
                let _ = w.show();
                let _ = w.set_ignore_cursor_events(true);
                let _ = w.set_focus();
            }
            follow(app.handle().clone());
            Ok(())
        })
        .run(tauri::generate_context!())
        .expect("Phi Checker could not start");
}

/// The tray (menu bar) icon: show or hide the frame, and quit.
fn tray(app: &AppHandle) -> tauri::Result<()> {
    let toggle_item = MenuItem::with_id(app, "toggle", format!("Show or hide the frame ({SHORTCUT_TEXT})"), true, None::<&str>)?;
    let privacy = MenuItem::with_id(app, "privacy", "Privacy: what Phi Checker does with your screen", true, None::<&str>)?;
    let quit = MenuItem::with_id(app, "quit", "Quit Phi Checker", true, None::<&str>)?;
    let menu = Menu::with_items(app, &[&toggle_item, &privacy, &PredefinedMenuItem::separator(app)?, &quit])?;
    let mut b = TrayIconBuilder::with_id("phi")
        .tooltip("Phi Checker · Golden Calipers")
        .menu(&menu)
        .show_menu_on_left_click(false)
        .on_menu_event(|app, e| match e.id().as_ref() {
            "toggle" => toggle(app),
            "privacy" => open_privacy(),
            "quit" => app.exit(0),
            _ => {}
        })
        .on_tray_icon_event(|t, e| {
            if let TrayIconEvent::Click { button: MouseButton::Left, button_state: MouseButtonState::Up, .. } = e {
                toggle(t.app_handle());
            }
        });
    if let Some(icon) = app.default_window_icon() {
        b = b.icon(icon.clone());
    }
    b.build(app)?;
    Ok(())
}

/// Open the privacy page in the system's browser; the app itself makes no request.
fn open_privacy() {
    #[cfg(target_os = "windows")]
    let opened = std::process::Command::new("cmd").args(["/C", "start", "", PRIVACY]).spawn();
    #[cfg(target_os = "macos")]
    let opened = std::process::Command::new("open").arg(PRIVACY).spawn();
    #[cfg(all(unix, not(target_os = "macos")))]
    let opened = std::process::Command::new("xdg-open").arg(PRIVACY).spawn();
    if let Err(e) = opened {
        eprintln!("Phi Checker: could not open {PRIVACY} ({e}); the address is in the README.");
    }
}

/// Show the overlay on the monitor under the cursor, or hide it.
fn toggle(app: &AppHandle) {
    let Some(w) = app.get_webview_window(MAIN) else { return };
    if w.is_visible().unwrap_or(false) {
        let _ = w.emit("phi-hide", ());
        let _ = w.hide();
    } else {
        cover(&w);
        let _ = w.show();
        set_pass(app, &w, true, true);
        let _ = w.set_always_on_top(true);
        let _ = w.set_focus();
        let _ = w.emit("phi-show", ());
    }
}

/// Lay the window over the whole monitor the cursor is on (the taskbar or menu bar may stay above it on some systems).
fn cover(w: &WebviewWindow) {
    let mon = w
        .cursor_position()
        .ok()
        .and_then(|p| w.monitor_from_point(p.x, p.y).ok().flatten())
        .or_else(|| w.primary_monitor().ok().flatten());
    if let Some(m) = mon {
        let p = *m.position();
        let s = *m.size();
        let _ = w.set_position(PhysicalPosition::new(p.x, p.y));
        let _ = w.set_size(PhysicalSize::new(s.width, s.height));
    }
}

/// Pass the clicks through the window, or take them; `force` sets it even when it seems unchanged (after a show).
fn set_pass(app: &AppHandle, w: &WebviewWindow, pass: bool, force: bool) {
    let was = app.state::<Pass>().0.swap(pass, Ordering::SeqCst);
    if force || was != pass {
        let _ = w.set_ignore_cursor_events(pass);
    }
}

/// Follow the cursor, about 60 times a second, and tell the page where it is whenever it moves. The page answers with `pass`.
/// The position is read from the system; no picture is taken.
fn follow(app: AppHandle) {
    thread::spawn(move || loop {
        thread::sleep(Duration::from_millis(16));
        let Some(w) = app.get_webview_window(MAIN) else { continue };
        if !w.is_visible().unwrap_or(false) {
            continue;
        }
        let (Ok(c), Ok(o), Ok(s), Ok(k)) = (w.cursor_position(), w.inner_position(), w.inner_size(), w.scale_factor()) else { continue };
        {
            let last = app.state::<Last>();
            let mut l = last.0.lock().unwrap();
            if l.0 == c.x && l.1 == c.y {
                continue;
            }
            *l = (c.x, c.y);
        }
        let (rx, ry) = (c.x - o.x as f64, c.y - o.y as f64);
        let inside = rx >= 0.0 && ry >= 0.0 && rx < s.width as f64 && ry < s.height as f64;
        let _ = w.emit("phi-cursor", Cursor { x: rx / k, y: ry / k, inside });
    });
}

/// The page says whether the cursor is over its own drawing (take the clicks) or not (let them through).
#[tauri::command]
fn pass(app: AppHandle, through: bool) {
    if let Some(w) = app.get_webview_window(MAIN) {
        set_pass(&app, &w, through, false);
    }
}

/// The frame was hidden from the page (Escape): hide the window too, until the shortcut or the tray icon brings it back.
#[tauri::command]
fn hide(app: AppHandle) {
    if let Some(w) = app.get_webview_window(MAIN) {
        let _ = w.hide();
    }
}

#[tauri::command]
fn shortcut_text() -> &'static str {
    SHORTCUT_TEXT
}

/// macOS asks for Screen Recording before an app may read the screen. `ask` shows the system's request (once; after that
/// System Settings decides). Other systems need no permission here: true.
#[tauri::command]
fn screen_access(ask: bool) -> bool {
    #[cfg(target_os = "macos")]
    {
        #[link(name = "CoreGraphics", kind = "framework")]
        extern "C" {
            fn CGPreflightScreenCaptureAccess() -> bool;
            fn CGRequestScreenCaptureAccess() -> bool;
        }
        unsafe {
            if CGPreflightScreenCaptureAccess() {
                return true;
            }
            if ask {
                return CGRequestScreenCaptureAccess();
            }
            false
        }
    }
    #[cfg(not(target_os = "macos"))]
    {
        let _ = ask;
        true
    }
}

/// A picture of the monitor the window covers, for the magnifier only: 8 bytes of width and height (u32, little-endian), then
/// the RGBA pixels. The page hides its own drawing for two frames before it asks, so the picture shows what is under it. The
/// picture is handed to the page and dropped here; nothing is written to disk or sent anywhere.
#[tauri::command]
async fn capture(app: AppHandle) -> Result<tauri::ipc::Response, String> {
    let w = app.get_webview_window(MAIN).ok_or("no window")?;
    if !screen_access(false) {
        return Err("Screen Recording is not allowed for Phi Checker. Allow it in System Settings › Privacy & Security › Screen Recording, then turn the magnifier on again.".into());
    }
    let o = w.inner_position().map_err(|e| e.to_string())?;
    let s = w.inner_size().map_err(|e| e.to_string())?;
    let k = w.scale_factor().map_err(|e| e.to_string())?;
    // the window's middle, in the units xcap reads monitors in: points on macOS, physical px elsewhere
    let (mut cx, mut cy) = (o.x as f64 + s.width as f64 / 2.0, o.y as f64 + s.height as f64 / 2.0);
    if cfg!(target_os = "macos") {
        cx /= k;
        cy /= k;
    }
    // let the compositor show the frame-less window before reading the screen
    thread::sleep(Duration::from_millis(40));
    let img = tauri::async_runtime::spawn_blocking(move || {
        let m = xcap::Monitor::from_point(cx as i32, cy as i32).map_err(|e| e.to_string())?;
        m.capture_image().map_err(|e| e.to_string())
    })
    .await
    .map_err(|e| e.to_string())??;
    let (iw, ih) = (img.width(), img.height());
    let mut out = Vec::with_capacity(8 + (iw * ih * 4) as usize);
    out.extend_from_slice(&iw.to_le_bytes());
    out.extend_from_slice(&ih.to_le_bytes());
    out.extend_from_slice(img.as_raw());
    Ok(tauri::ipc::Response::new(out))
}
