//! JSON log lines in the shape Fastify's logger writes, batched off the request path.
use serde_json::{json, Value};
use std::{
    io::Write,
    sync::{Mutex, OnceLock},
    time::{Duration, SystemTime, UNIX_EPOCH},
};

const BATCH_BYTES: usize = 16 * 1024;
const BATCH_TIME: Duration = Duration::from_millis(100);

static WAITING: Mutex<Vec<u8>> = Mutex::new(Vec::new());

/// Writes what is waiting every 100 ms, for as long as the runtime lives.
pub fn start() {
    tokio::spawn(async {
        loop {
            tokio::time::sleep(BATCH_TIME).await;
            flush();
        }
    });
}

pub fn flush() {
    let lines = std::mem::take(&mut *WAITING.lock().unwrap());
    if !lines.is_empty() {
        // a closed stdout must not take the server down
        let _ = std::io::stdout().lock().write_all(&lines);
    }
}

/// The fields every line ends with.
fn suffix() -> &'static str {
    static SUFFIX: OnceLock<String> = OnceLock::new();
    SUFFIX.get_or_init(|| {
        let host = std::fs::read_to_string("/etc/hostname").unwrap_or_default();
        format!(
            "\"pid\":{},\"hostname\":{}",
            std::process::id(),
            json!(host.trim())
        )
    })
}

/// `fields` is the inside of a JSON object, already encoded.
pub fn line(level: u8, fields: &str, message: &str) {
    let time = SystemTime::now()
        .duration_since(UNIX_EPOCH)
        .unwrap_or_default()
        .as_millis();
    let comma = if fields.is_empty() { "" } else { "," };
    let full = {
        let mut waiting = WAITING.lock().unwrap();
        let _ = writeln!(
            waiting,
            "{{\"level\":{level},\"time\":{time},{}{comma}{fields},\"msg\":{}}}",
            suffix(),
            Value::from(message),
        );
        waiting.len() >= BATCH_BYTES
    };
    if full {
        flush();
    }
}

pub const INFO: u8 = 30;
pub const WARN: u8 = 40;
