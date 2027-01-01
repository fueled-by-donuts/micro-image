//! Responses on disk, so a restart costs a file read. The same design and file layout as
//! apps/cache's disk-cache.ts: a 4-byte header length, a JSON header, the body.
use crate::{options::is_id_of, record::Record};
use serde_json::{json, Value};
use sha2::{Digest, Sha256};
use std::{
    collections::{BTreeMap, HashMap},
    fs,
    io::{Read, Write},
    path::{Path, PathBuf},
    sync::{
        atomic::{AtomicU64, Ordering},
        Mutex,
    },
    time::{Duration, SystemTime},
};

/// The 30 days `Cache-Control` promises clients.
const MAX_AGE: Duration = Duration::from_secs(30 * 24 * 60 * 60);
const EXTENSION: &str = ".img";
const TEMPORARY: &str = ".tmp";
/// A temporary file this old was left by a process that died while writing it.
const ABANDONED_AFTER: Duration = Duration::from_secs(10 * 60);

#[derive(Default)]
struct Index {
    files: HashMap<String, (u64, u64)>,
    order: BTreeMap<u64, String>,
    clock: u64,
    held: u64,
}

impl Index {
    fn forget(&mut self, name: &str) {
        if let Some((used, size)) = self.files.remove(name) {
            self.order.remove(&used);
            self.held -= size;
        }
    }

    fn remember(&mut self, name: &str, size: u64) {
        self.forget(name);
        self.clock += 1;
        self.files.insert(name.to_string(), (self.clock, size));
        self.order.insert(self.clock, name.to_string());
        self.held += size;
    }
}

/// The id in an entry's header, without reading its body.
fn read_id(path: &Path) -> Option<String> {
    let mut file = fs::File::open(path).ok()?;
    let mut length = [0; 4];
    file.read_exact(&mut length).ok()?;
    let length = u32::from_be_bytes(length) as u64;
    if length > file.metadata().ok()?.len() {
        return None;
    }
    let mut header = vec![0; length as usize];
    file.read_exact(&mut header).ok()?;
    let header: Value = serde_json::from_slice(&header).ok()?;
    header["id"].as_str().map(str::to_string)
}

/// Every method blocks on the disk; call them from a blocking thread.
pub struct DiskCache {
    dir: PathBuf,
    max: u64,
    version: String,
    index: Mutex<Index>,
}

impl DiskCache {
    pub fn new(dir: PathBuf, max: u64, version: String) -> Self {
        Self {
            dir,
            max,
            version,
            index: Mutex::default(),
        }
    }

    /// Counts what an earlier process left, oldest first, and applies the budget to it.
    pub fn scan(&self) {
        let _ = fs::create_dir_all(&self.dir);
        let Ok(entries) = fs::read_dir(&self.dir) else {
            return;
        };
        let mut found: Vec<(SystemTime, String, u64)> = entries
            .flatten()
            .filter_map(|entry| {
                let name = entry.file_name().into_string().ok()?;
                let metadata = entry.metadata().ok()?;
                let written = metadata.modified().ok()?;
                if name.ends_with(TEMPORARY)
                    && written.elapsed().unwrap_or_default() > ABANDONED_AFTER
                {
                    let _ = fs::remove_file(entry.path());
                }
                name.ends_with(EXTENSION)
                    .then_some((written, name, metadata.len()))
            })
            .collect();
        found.sort();
        for (_, name, size) in found {
            // a request may have used it since the listing
            if !self.index.lock().unwrap().files.contains_key(&name) {
                self.remember(&name, size);
            }
        }
    }

    fn remember(&self, name: &str, size: u64) {
        let evicted: Vec<String> = {
            let mut index = self.index.lock().unwrap();
            index.remember(name, size);
            let mut evicted = Vec::new();
            while index.held > self.max {
                let Some(oldest) = index.order.values().next().cloned() else {
                    break;
                };
                index.forget(&oldest);
                evicted.push(oldest);
            }
            evicted
        };
        for name in evicted {
            let _ = fs::remove_file(self.dir.join(name));
        }
    }

    fn name(&self, id: &str) -> String {
        let digest = Sha256::digest(format!("{}\n{id}", self.version));
        digest
            .iter()
            .map(|byte| format!("{byte:02x}"))
            .collect::<String>()
            + EXTENSION
    }

    /// Any failure is a miss, and a file that reads but cannot be used is removed.
    pub fn get(&self, id: &str) -> Option<Record> {
        let name = self.name(id);
        let path = self.dir.join(&name);
        // absent, or unreadable for now: out of file descriptors, say. The entry stays.
        let bytes = fs::read(&path).ok()?;
        let fresh = fs::metadata(&path)
            .and_then(|metadata| metadata.modified())
            .is_ok_and(|written| written.elapsed().unwrap_or_default() <= MAX_AGE);

        match self.read(id, &bytes).filter(|_| fresh) {
            Some(record) => {
                // a read counts as a use
                let mut index = self.index.lock().unwrap();
                if let Some((_, size)) = index.files.get(&name).copied() {
                    index.remember(&name, size);
                }
                Some(record)
            }
            None => {
                self.index.lock().unwrap().forget(&name);
                let _ = fs::remove_file(path);
                None
            }
        }
    }

    fn read(&self, id: &str, bytes: &[u8]) -> Option<Record> {
        let length = u32::from_be_bytes(bytes.get(..4)?.try_into().ok()?) as usize;
        let header: Value = serde_json::from_slice(bytes.get(4..4 + length)?).ok()?;
        let record = Record::new(
            header["contentType"].as_str()?,
            bytes[4 + length..].to_vec().into(),
        );
        let intact = header["id"] == id
            && header["version"] == *self.version
            && header["etag"] == *record.etag;
        intact.then_some(record)
    }

    /// Removes every response made from one image. A file is named by a hash, so this reads the
    /// header of each one.
    pub fn forget_image(&self, image: &str) {
        let Ok(entries) = fs::read_dir(&self.dir) else {
            return;
        };
        for entry in entries.flatten() {
            let Ok(name) = entry.file_name().into_string() else {
                continue;
            };
            if name.ends_with(EXTENSION)
                && read_id(&entry.path()).is_some_and(|id| is_id_of(&id, image))
            {
                self.index.lock().unwrap().forget(&name);
                let _ = fs::remove_file(entry.path());
            }
        }
    }

    pub fn set(&self, id: &str, record: &Record) {
        static WRITES: AtomicU64 = AtomicU64::new(0);
        let header = json!({
            "id": id,
            "version": self.version,
            "contentType": &*record.content_type,
            "etag": &*record.etag,
        })
        .to_string();
        let size = (4 + header.len() + record.body.len()) as u64;
        if size > self.max {
            return;
        }
        let name = self.name(id);
        // renamed into place, so a reader never sees half a file
        let write = WRITES.fetch_add(1, Ordering::Relaxed);
        let temporary = self
            .dir
            .join(format!("{name}.{}-{write}{TEMPORARY}", std::process::id()));
        let written = fs::File::create(&temporary)
            .and_then(|mut file| {
                file.write_all(&(header.len() as u32).to_be_bytes())?;
                file.write_all(header.as_bytes())?;
                file.write_all(&record.body)
            })
            .and_then(|()| fs::rename(&temporary, self.dir.join(&name)));
        match written {
            Ok(()) => self.remember(&name, size),
            Err(_) => {
                let _ = fs::remove_file(temporary);
            }
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    fn record(len: usize) -> Record {
        Record::new("image/webp", vec![1; len].into())
    }

    fn open(dir: &tempfile::TempDir, max: u64, version: &str) -> DiskCache {
        let cache = DiskCache::new(dir.path().into(), max, version.into());
        cache.scan();
        cache
    }

    fn files(dir: &tempfile::TempDir) -> Vec<PathBuf> {
        fs::read_dir(dir.path())
            .unwrap()
            .map(|entry| entry.unwrap().path())
            .collect()
    }

    #[test]
    fn hands_a_later_process_what_an_earlier_one_wrote() {
        let dir = tempfile::tempdir().unwrap();
        open(&dir, 10_000, "v1").set("a", &record(100));
        let read = open(&dir, 10_000, "v1").get("a").unwrap();
        assert_eq!((&*read.content_type, read.body.len()), ("image/webp", 100));
        assert!(open(&dir, 10_000, "v2").get("a").is_none());
        assert!(open(&dir, 10_000, "v1").get("b").is_none());
    }

    #[test]
    fn forgets_one_image_including_what_an_earlier_process_wrote() {
        let dir = tempfile::tempdir().unwrap();
        let cat = "https://a.example/cat.jpg";
        let ids = ["__width-100|", "|", "meta:"].map(|start| format!("{start}{cat}"));
        let other = format!("|{cat}?v=2");
        let earlier = open(&dir, 10_000, "v1");
        for id in ids.iter().chain([&other]) {
            earlier.set(id, &record(100));
        }
        fs::write(dir.path().join("broken.img"), "x").unwrap();
        let cache = open(&dir, 10_000, "v1");
        cache.forget_image(cat);
        assert!(ids.iter().all(|id| cache.get(id).is_none()));
        assert!(cache.get(&other).is_some());
    }

    #[test]
    fn reads_damage_as_a_miss_and_removes_it() {
        let dir = tempfile::tempdir().unwrap();
        let cache = open(&dir, 10_000, "v1");
        for damage in [0, 3, 20, 150] {
            cache.set("a", &record(100));
            let file = files(&dir).pop().unwrap();
            let mut bytes = fs::read(&file).unwrap();
            bytes.truncate(damage.min(bytes.len()));
            if damage == 150 {
                *bytes.last_mut().unwrap() ^= 0xff;
            }
            fs::write(&file, bytes).unwrap();
            assert!(cache.get("a").is_none(), "{damage}");
            assert!(files(&dir).is_empty());
        }
    }

    #[test]
    fn evicts_the_least_recently_used_including_at_boot() {
        let dir = tempfile::tempdir().unwrap();
        let cache = open(&dir, 1_300, "v1");
        cache.set("a", &record(400));
        cache.set("b", &record(400));
        cache.get("a");
        cache.set("c", &record(400));
        assert!(cache.get("a").is_some() && cache.get("b").is_none() && cache.get("c").is_some());
        open(&dir, 700, "v1");
        assert_eq!(files(&dir).len(), 1);
    }

    #[test]
    fn clears_what_a_killed_process_was_writing() {
        let dir = tempfile::tempdir().unwrap();
        let old = fs::File::create(dir.path().join("old.img.1.tmp")).unwrap();
        old.set_modified(SystemTime::now() - Duration::from_secs(3600))
            .unwrap();
        fs::File::create(dir.path().join("new.img.2.tmp")).unwrap();
        open(&dir, 10_000, "v1");
        assert_eq!(files(&dir), [dir.path().join("new.img.2.tmp")]);
    }

    #[test]
    fn keeps_an_entry_it_cannot_read_for_now() {
        let dir = tempfile::tempdir().unwrap();
        let cache = open(&dir, 10_000, "v1");
        cache.set("a", &record(100));
        let file = files(&dir).pop().unwrap();
        let aside = dir.path().join("aside");
        // reading a directory fails for every user, unlike a permission
        fs::rename(&file, &aside).unwrap();
        fs::create_dir(&file).unwrap();
        assert!(cache.get("a").is_none());
        fs::remove_dir(&file).unwrap();
        fs::rename(&aside, &file).unwrap();
        assert!(cache.get("a").is_some());
    }

    #[test]
    fn expires() {
        let dir = tempfile::tempdir().unwrap();
        let cache = open(&dir, 10_000, "v1");
        cache.set("a", &record(100));
        let file = fs::File::options()
            .write(true)
            .open(files(&dir).pop().unwrap())
            .unwrap();
        file.set_modified(SystemTime::now() - MAX_AGE - Duration::from_secs(1))
            .unwrap();
        assert!(cache.get("a").is_none());
    }

    #[test]
    fn survives_a_directory_it_cannot_use() {
        let dir = tempfile::tempdir().unwrap();
        let file = dir.path().join("file");
        fs::write(&file, "").unwrap();
        let cache = DiskCache::new(file, 10_000, "v1".into());
        cache.scan();
        cache.set("a", &record(100));
        assert!(cache.get("a").is_none());
    }
}
