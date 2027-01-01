//! A byte-bounded LRU, as apps/cache's `ByteLru`, over anything that can say what it holds.
use std::collections::{BTreeMap, HashMap};
use std::sync::Arc;

/// What an entry costs when its memory is already held under another key.
pub const ALIAS_BYTES: usize = 512;

pub trait Held: Clone {
    /// Identifies the allocation, so two entries sharing one are charged once.
    fn address(&self) -> usize;
    fn byte_len(&self) -> usize;
    /// An expired entry is dropped when it is next asked for.
    fn expired(&self) -> bool {
        false
    }
}

pub struct ByteLru<V> {
    entries: HashMap<Arc<str>, (u64, V)>,
    /// Keys by last use.
    order: BTreeMap<u64, Arc<str>>,
    holders: HashMap<usize, usize>,
    clock: u64,
    held: usize,
    max: usize,
}

impl<V: Held> ByteLru<V> {
    pub fn new(max: usize) -> Self {
        Self {
            entries: HashMap::new(),
            order: BTreeMap::new(),
            holders: HashMap::new(),
            clock: 0,
            held: 0,
            max,
        }
    }

    pub fn max(&self) -> usize {
        self.max
    }

    #[cfg(test)]
    pub fn held(&self) -> usize {
        self.held
    }

    pub fn get(&mut self, key: &str) -> Option<V> {
        if self.entries.get(key)?.1.expired() {
            self.remove(key);
            return None;
        }
        let (used, value) = self.entries.get_mut(key)?;
        self.clock += 1;
        let key = self.order.remove(used).unwrap();
        self.order.insert(self.clock, key);
        *used = self.clock;
        Some(value.clone())
    }

    /// A value over the whole budget is not kept, so a budget of 0 turns the cache off.
    pub fn set(&mut self, key: &str, value: V) {
        if value.byte_len() > self.max {
            return;
        }
        self.remove(key);
        // read the cost again each time: an eviction can release this very allocation
        while self.held + self.cost(&value) > self.max {
            let Some(oldest) = self.order.values().next().cloned() else {
                break;
            };
            self.remove(&oldest);
        }
        self.held += self.cost(&value);
        *self.holders.entry(value.address()).or_insert(0) += 1;
        self.clock += 1;
        let key: Arc<str> = key.into();
        self.order.insert(self.clock, key.clone());
        self.entries.insert(key, (self.clock, value));
    }

    /// Drops every entry whose key `matches`.
    pub fn remove_where(&mut self, matches: impl Fn(&str) -> bool) {
        let found: Vec<Arc<str>> = self
            .entries
            .keys()
            .filter(|key| matches(key))
            .cloned()
            .collect();
        for key in found {
            self.remove(&key);
        }
    }

    fn cost(&self, value: &V) -> usize {
        if self.holders.contains_key(&value.address()) {
            ALIAS_BYTES
        } else {
            value.byte_len()
        }
    }

    fn remove(&mut self, key: &str) {
        let Some((used, value)) = self.entries.remove(key) else {
            return;
        };
        self.order.remove(&used);
        let holders = self.holders.get_mut(&value.address()).unwrap();
        *holders -= 1;
        if *holders == 0 {
            self.holders.remove(&value.address());
        }
        self.held -= self.cost(&value);
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    impl Held for Arc<Vec<u8>> {
        fn address(&self) -> usize {
            Arc::as_ptr(self) as usize
        }
        fn byte_len(&self) -> usize {
            self.len()
        }
    }

    fn bytes(len: usize) -> Arc<Vec<u8>> {
        Arc::new(vec![0; len])
    }

    #[test]
    fn removes_what_matches_and_gives_its_bytes_back() {
        let mut lru = ByteLru::new(1000);
        lru.set("a1", bytes(300));
        lru.set("a2", bytes(300));
        lru.set("b", bytes(300));
        lru.remove_where(|key| key.starts_with('a'));
        assert!(lru.get("a1").is_none() && lru.get("a2").is_none() && lru.get("b").is_some());
        assert_eq!(lru.held(), 300);
    }

    #[test]
    fn evicts_the_least_recently_used() {
        let mut lru = ByteLru::new(1000);
        lru.set("a", bytes(400));
        lru.set("b", bytes(400));
        lru.get("a");
        lru.set("c", bytes(400));
        assert!(lru.get("a").is_some() && lru.get("b").is_none() && lru.get("c").is_some());
        assert_eq!(lru.held(), 800);
    }

    #[test]
    fn drops_an_expired_entry_and_gives_its_bytes_back() {
        let record = |expires| crate::record::Record {
            expires,
            ..crate::record::Record::new("image/png", vec![0; 400].into())
        };
        let now = std::time::Instant::now();
        let mut lru = ByteLru::new(1000);
        lru.set("past", record(Some(now)));
        lru.set(
            "later",
            record(Some(now + std::time::Duration::from_secs(60))),
        );
        assert!(lru.get("past").is_none() && lru.get("later").is_some());
        assert_eq!(lru.held(), 400);
    }

    #[test]
    fn does_not_empty_itself_for_a_value_that_cannot_fit() {
        let mut lru = ByteLru::new(1000);
        lru.set("a", bytes(500));
        lru.set("b", bytes(2000));
        assert!(lru.get("a").is_some() && lru.get("b").is_none());
    }

    #[test]
    fn charges_shared_memory_once_and_gives_it_all_back() {
        let mut lru = ByteLru::new(100_000);
        let shared = bytes(10_000);
        lru.set("a", shared.clone());
        lru.set("b", shared.clone());
        assert_eq!(lru.held(), 10_000 + ALIAS_BYTES);
        lru.set("a", bytes(1));
        assert_eq!(lru.held(), 10_001);
        lru.set("b", bytes(1));
        assert_eq!(lru.held(), 2);
    }

    #[test]
    fn stays_in_budget_when_an_eviction_makes_an_alias_pay() {
        let mut lru = ByteLru::new(1000);
        let shared = bytes(600);
        lru.set("a", shared.clone());
        lru.set("b", shared);
        assert!(lru.held() <= 1000 && lru.get("b").is_some());
    }
}
