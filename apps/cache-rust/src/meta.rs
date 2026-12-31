//! `?meta`: apps/cache's meta.ts.
use crate::{
    guard::UpstreamError,
    options::{Chroma, Options},
    record::Record,
    server::{App, Fallible, Source},
};
use base64::Engine;
use std::sync::Arc;

const PLACEHOLDER_WIDTH: i64 = 16;
const PLACEHOLDER_QUALITY: i64 = 50;

impl App {
    /// The size of the upright picture, and an inline WebP small enough to sit in HTML. Then
    /// why there is no WebP, if there is none.
    pub(crate) async fn read_meta(
        &'static self,
        source: Arc<Source>,
    ) -> Fallible<(Record, Option<Arc<String>>), UpstreamError> {
        // `None` is broken, or a format shim.c blocks, such as SVG and AVIF
        let Some(probe) = self.probe(&source).await else {
            source.failed_until();
            return Err(Arc::new(UpstreamError::unreadable()));
        };

        let options = Arc::new(Options {
            width: Some(PLACEHOLDER_WIDTH),
            quality: Some(PLACEHOLDER_QUALITY),
            ..Options::default()
        });
        let webp = "image/webp".to_string();
        // a damaged picture has no placeholder and still has a size
        let encoded = if probe.fits(self.max_held_pixels) {
            self.encode(source.clone(), probe, options, webp, Chroma::Half)
                .await
        } else {
            let error = "the image has too many pixels to hold in memory";
            Err(Arc::new(error.to_string()))
        };
        let (placeholder, failure) = match encoded {
            Ok(record) => {
                let data = base64::engine::general_purpose::STANDARD.encode(&record.body);
                let field = format!(",\"placeholder\":\"data:image/webp;base64,{data}\"");
                (field, None)
            }
            Err(error) => (String::new(), Some(error)),
        };

        // written by hand, because the two servers send the same bytes and serde sorts keys
        let body = format!(
            "{{\"width\":{},\"height\":{}{placeholder}}}",
            probe.width, probe.height
        );
        let record = Record {
            expires: failure.is_some().then(|| source.failed_until()),
            ..Record::new("application/json; charset=utf-8", body.into())
        };
        Ok((record, failure))
    }
}
