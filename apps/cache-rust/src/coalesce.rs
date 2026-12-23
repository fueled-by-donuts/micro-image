//! One computation per key, shared by everyone asking for it meanwhile. A failure is
//! handed to every waiter and not kept, so the next caller retries.
use futures::{
    future::{BoxFuture, Shared},
    FutureExt,
};
use std::{collections::HashMap, future::Future, sync::Mutex};

type Work<T> = Shared<BoxFuture<'static, T>>;

pub struct Coalescer<T: Clone> {
    running: Mutex<HashMap<String, Work<T>>>,
}

impl<T: Clone + Send + Sync + 'static> Coalescer<T> {
    pub fn new() -> Self {
        Self {
            running: Mutex::new(HashMap::new()),
        }
    }

    /// Spawned, so the work finishes and is cached even if every client hangs up.
    pub async fn run<F>(&'static self, key: &str, work: impl FnOnce() -> F) -> T
    where
        F: Future<Output = T> + Send + 'static,
    {
        let shared = {
            let mut running = self.running.lock().unwrap();
            if let Some(existing) = running.get(key) {
                existing.clone()
            } else {
                let work = work();
                let release = Release {
                    coalescer: self,
                    key: key.to_string(),
                };
                let task = tokio::spawn(async move {
                    let _release = release;
                    work.await
                });
                // a panic in the work reaches whoever waits for it, as a panic
                let shared = async move { task.await.expect("coalesced work panicked") }
                    .boxed()
                    .shared();
                running.insert(key.to_string(), shared.clone());
                shared
            }
        };
        shared.await
    }
}

/// Frees the key however the work ends, a panic included.
struct Release<T: Clone + 'static> {
    coalescer: &'static Coalescer<T>,
    key: String,
}

impl<T: Clone> Drop for Release<T> {
    fn drop(&mut self) {
        self.coalescer.running.lock().unwrap().remove(&self.key);
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use std::sync::atomic::{AtomicUsize, Ordering};

    #[tokio::test]
    async fn runs_once_for_concurrent_callers_and_again_later() {
        let coalescer: &'static Coalescer<usize> = Box::leak(Box::new(Coalescer::new()));
        static RUNS: AtomicUsize = AtomicUsize::new(0);
        let call = || {
            coalescer.run("k", || async {
                tokio::task::yield_now().await;
                RUNS.fetch_add(1, Ordering::SeqCst)
            })
        };
        assert_eq!(tokio::join!(call(), call(), call()), (0, 0, 0));
        assert_eq!(call().await, 1);
    }

    #[tokio::test]
    async fn frees_the_key_after_a_panic() {
        let coalescer: &'static Coalescer<usize> = Box::leak(Box::new(Coalescer::new()));
        let failed =
            tokio::spawn(coalescer.run("k", || async { panic!("expected by the test") })).await;
        assert!(failed.is_err());
        assert_eq!(coalescer.run("k", || async { 7 }).await, 7);
    }
}
