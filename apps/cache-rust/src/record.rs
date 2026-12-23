//! A response body with the headers that depend on it, cheap to clone.
use crate::lru::Held;
use base64::Engine;
use bytes::Bytes;
use sha1::{Digest, Sha1};
use std::sync::Arc;

#[derive(Clone, Debug)]
pub struct Record {
    pub content_type: Arc<str>,
    pub body: Bytes,
    /// The tag apps/cache sends for the same bytes.
    pub etag: Arc<str>,
}

impl Record {
    pub fn new(content_type: &str, body: Bytes) -> Self {
        let hash = base64::engine::general_purpose::URL_SAFE_NO_PAD.encode(Sha1::digest(&body));
        Self {
            content_type: content_type.into(),
            body,
            etag: format!("\"{hash}\"").into(),
        }
    }

    /// The same bytes under another type.
    pub fn relabelled(&self, content_type: &str) -> Self {
        Self {
            content_type: content_type.into(),
            ..self.clone()
        }
    }
}

impl Held for Record {
    fn address(&self) -> usize {
        self.body.as_ptr() as usize
    }
    fn byte_len(&self) -> usize {
        self.body.len()
    }
}
