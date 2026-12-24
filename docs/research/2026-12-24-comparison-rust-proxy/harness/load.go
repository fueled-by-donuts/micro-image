// Closed-loop load driver. URL template: "{n}" is replaced by a unique counter per request.
package main

import (
	"encoding/json"
	"flag"
	"fmt"
	"io"
	"net/http"
	"os"
	"sort"
	"strings"
	"sync"
	"sync/atomic"
	"time"
)

func main() {
	tmpl := flag.String("url", "", "url template with {n}")
	conc := flag.Int("c", 1, "concurrency")
	total := flag.Int("n", 100, "requests")
	warmup := flag.Int("w", 0, "warmup requests (discarded)")
	start := flag.Int("start", 0, "counter start")
	label := flag.String("label", "", "label")
	flag.Parse()
	tr := &http.Transport{MaxIdleConnsPerHost: 1024, DisableCompression: true}
	client := &http.Client{Transport: tr, Timeout: 120 * time.Second}
	var ctr int64 = int64(*start)
	do := func() (time.Duration, int, int, error) {
		n := atomic.AddInt64(&ctr, 1)
		u := strings.ReplaceAll(*tmpl, "{n}", fmt.Sprint(n))
		t0 := time.Now()
		resp, err := client.Get(u)
		if err != nil {
			return 0, 0, 0, err
		}
		b, _ := io.Copy(io.Discard, resp.Body)
		resp.Body.Close()
		return time.Since(t0), resp.StatusCode, int(b), nil
	}
	for i := 0; i < *warmup; i++ {
		do()
	}
	lat := make([]float64, 0, *total)
	var mu sync.Mutex
	var errs, non200 int64
	var bytes int64
	var issued int64
	var wg sync.WaitGroup
	t0 := time.Now()
	for w := 0; w < *conc; w++ {
		wg.Add(1)
		go func() {
			defer wg.Done()
			for atomic.AddInt64(&issued, 1) <= int64(*total) {
				d, code, b, err := do()
				if err != nil {
					atomic.AddInt64(&errs, 1)
					continue
				}
				if code != 200 {
					atomic.AddInt64(&non200, 1)
				}
				atomic.StoreInt64(&bytes, int64(b))
				mu.Lock()
				lat = append(lat, float64(d.Microseconds())/1000)
				mu.Unlock()
			}
		}()
	}
	wg.Wait()
	wall := time.Since(t0).Seconds()
	sort.Float64s(lat)
	q := func(p float64) float64 {
		if len(lat) == 0 {
			return 0
		}
		return lat[int(p*float64(len(lat)-1))]
	}
	json.NewEncoder(os.Stdout).Encode(map[string]any{
		"label": *label, "c": *conc, "n": len(lat), "errors": errs, "non200": non200,
		"rps": float64(len(lat)) / wall, "p50": q(0.5), "p90": q(0.9), "p99": q(0.99), "max": q(1), "min": q(0),
		"bytes": bytes, "wall_s": wall,
	})
}
