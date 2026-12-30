package main

import (
	"os"
	"os/exec"
	"path/filepath"
	"syscall"
	"time"
	"unsafe"
)

const linger = 30 * time.Second

// openWindow shows the game in its own window, with no address bar
func openWindow(address string) {
	for _, app := range []string{`Google\Chrome\Application\chrome.exe`, `Microsoft\Edge\Application\msedge.exe`} {
		for _, root := range []string{os.Getenv("ProgramFiles"), os.Getenv("ProgramFiles(x86)"), os.Getenv("LocalAppData")} {
			exe := filepath.Join(root, app)
			if root == "" {
				continue
			}
			if _, err := os.Stat(exe); err == nil && exec.Command(exe, "--app="+address, "--start-maximized").Start() == nil {
				return
			}
		}
	}
	if exec.Command("rundll32", "url.dll,FileProtocolHandler", address).Start() != nil {
		fail("Open this address in your browser:\n" + address)
	}
}

func fail(text string) {
	t, _ := syscall.UTF16PtrFromString(text)
	title, _ := syscall.UTF16PtrFromString("Frutiger Aero VR")
	syscall.NewLazyDLL("user32.dll").NewProc("MessageBoxW").Call(0, uintptr(unsafe.Pointer(t)), uintptr(unsafe.Pointer(title)), 0x10)
}
