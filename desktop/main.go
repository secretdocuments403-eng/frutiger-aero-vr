// The Windows app for Frutiger Aero VR. The whole game is inside the .exe. It hands the files to a
// Chrome or Edge window from this computer only, so it plays with no internet. When the website has
// newer files, it downloads just those, so the app stays up to date.
package main

import (
	"crypto/sha1"
	"embed"
	"encoding/hex"
	"encoding/json"
	"fmt"
	"io"
	"io/fs"
	"net"
	"net/http"
	"net/url"
	"os"
	"path"
	"path/filepath"
	"regexp"
	"strings"
	"sync"
	"time"
)

//go:embed all:www
var files embed.FS

var (
	site = "https://frutiger-aero-vr-y3ir.onrender.com/play/"
	port = 37137 // always the same, because saved coins belong to this address
)

// internet copies of libraries that are also inside the app
var libs = map[string]string{
	"https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js":            "lib/three.min.js",
	"https://cdn.jsdelivr.net/npm/three@0.128.0/examples/js/loaders/GLTFLoader.js": "lib/GLTFLoader.js",
	"https://cdn.jsdelivr.net/npm/three@0.128.0/examples/js/objects/Reflector.js":  "lib/Reflector.js",
	"https://cdn.jsdelivr.net/npm/meshoptimizer@0.18.1/meshopt_decoder.js":         "lib/meshopt_decoder.js",
}

var types = map[string]string{
	".html": "text/html; charset=utf-8", ".js": "text/javascript", ".json": "application/json",
	".png": "image/png", ".jpg": "image/jpeg", ".mp3": "audio/mpeg", ".glb": "model/gltf-binary",
	".webmanifest": "application/manifest+json",
}

const mark = "frutiger-aero-vr"

var hashName = regexp.MustCompile(`^[0-9a-f]{40}$`)

type app struct {
	newest map[string]string // file -> sha1 on the website, as last heard
	online bool              // the website answered this time
	cache  string            // where downloaded updates are kept

	mu      sync.Mutex
	windows int // open game windows
	seen    bool
	left    time.Time
}

func sum(b []byte) string { h := sha1.Sum(b); return hex.EncodeToString(h[:]) }

func download(client *http.Client, address string) ([]byte, error) {
	res, err := client.Get(address)
	if err != nil {
		return nil, err
	}
	defer res.Body.Close()
	if res.StatusCode != 200 {
		return nil, fmt.Errorf("%s: %s", address, res.Status)
	}
	return io.ReadAll(io.LimitReader(res.Body, 200<<20))
}

// file returns the newest copy of one game file
func (a *app) file(name string) ([]byte, error) {
	built, builtErr := files.ReadFile("www/" + name)
	want := a.newest[name]
	if !hashName.MatchString(want) || (builtErr == nil && sum(built) == want) {
		return built, builtErr
	}
	saved := filepath.Join(a.cache, want)
	if b, err := os.ReadFile(saved); err == nil && sum(b) == want {
		return b, nil
	}
	if !a.online {
		return built, builtErr
	}
	u := url.URL{Path: name}
	b, err := download(&http.Client{Timeout: 90 * time.Second}, site+u.EscapedPath())
	if err != nil || sum(b) != want {
		return built, builtErr // could not get the update: use the one inside the app
	}
	if os.MkdirAll(a.cache, 0o755) == nil {
		os.WriteFile(saved, b, 0o644)
	}
	return b, nil
}

func (a *app) ServeHTTP(w http.ResponseWriter, r *http.Request) {
	// only this computer's own address, so no website can talk to the app
	if r.Host != fmt.Sprintf("127.0.0.1:%d", port) {
		http.Error(w, "no", http.StatusForbidden)
		return
	}
	switch r.URL.Path {
	case "/app-ping":
		io.WriteString(w, mark)
		return
	case "/app-alive":
		a.alive(w, r)
		return
	}
	name := strings.TrimPrefix(path.Clean("/"+r.URL.Path), "/")
	if name == "" {
		name = "index.html"
	}
	b, err := a.file(name)
	if err != nil {
		http.NotFound(w, r)
		return
	}
	if name == "index.html" {
		page := string(b)
		for online, inside := range libs {
			if _, err := fs.Stat(files, "www/"+inside); err == nil {
				page = strings.ReplaceAll(page, online, inside)
			}
		}
		page = strings.Replace(page, "<head>", "<head><script>window.DESKTOP_APP=1;new EventSource('/app-alive');</script>", 1)
		b = []byte(page)
	}
	if t := types[path.Ext(name)]; t != "" {
		w.Header().Set("Content-Type", t)
	}
	w.Header().Set("Cache-Control", "no-store")
	w.Write(b)
}

// alive is held open by the game window. When the window closes, the connection drops.
func (a *app) alive(w http.ResponseWriter, r *http.Request) {
	w.Header().Set("Content-Type", "text/event-stream")
	io.WriteString(w, "retry: 2000\n\n")
	if f, ok := w.(http.Flusher); ok {
		f.Flush()
	}
	a.mu.Lock()
	a.windows++
	a.seen = true
	a.mu.Unlock()
	<-r.Context().Done()
	a.mu.Lock()
	a.windows--
	a.left = time.Now()
	a.mu.Unlock()
}

// finished says whether every game window has been closed for a while
func (a *app) finished(started time.Time, linger, giveUp time.Duration) bool {
	a.mu.Lock()
	defer a.mu.Unlock()
	if a.windows > 0 {
		return false
	}
	if a.seen {
		return time.Since(a.left) > linger
	}
	return time.Since(started) > giveUp
}

func alreadyRunning(address string) bool {
	b, err := download(&http.Client{Timeout: time.Second}, address+"app-ping")
	return err == nil && string(b) == mark
}

func main() {
	address := fmt.Sprintf("http://127.0.0.1:%d/", port)
	if alreadyRunning(address) {
		openWindow(address)
		return
	}
	l, err := net.Listen("tcp", fmt.Sprintf("127.0.0.1:%d", port))
	if err != nil {
		fail("Frutiger Aero VR could not start. Restart the computer and try again.\n\n" + err.Error())
		return
	}
	dir, err := os.UserCacheDir()
	if err != nil {
		dir = os.TempDir()
	}
	a := &app{cache: filepath.Join(dir, "FrutigerAeroVR")}
	// ask the website what is new. The answer is kept, so an update stays when there is no internet.
	// (The name includes this build, so a newer .exe does not use an older list.)
	index, _ := files.ReadFile("www/index.html")
	list := filepath.Join(a.cache, "files-"+sum(index)[:12]+".json")
	if b, err := download(&http.Client{Timeout: 6 * time.Second}, site+"files.json"); err == nil && json.Unmarshal(b, &a.newest) == nil {
		a.online = true
		if os.MkdirAll(a.cache, 0o755) == nil {
			os.WriteFile(list, b, 0o644)
		}
	} else if b, err := os.ReadFile(list); err == nil {
		json.Unmarshal(b, &a.newest)
	}
	started := time.Now()
	go func() {
		for !a.finished(started, linger, 10*time.Minute) {
			time.Sleep(time.Second)
		}
		os.Exit(0)
	}()
	openWindow(address)
	if err := http.Serve(l, a); err != nil {
		fail(err.Error())
	}
}
