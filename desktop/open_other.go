//go:build !windows

// Only used to test the app's server on other computers.
package main

import (
	"fmt"
	"os"
	"time"
)

const linger = 3 * time.Second

func init() {
	if s := os.Getenv("FRUTIGER_SITE"); s != "" {
		site = s
	}
}

func openWindow(address string) { fmt.Println("open", address) }
func fail(text string)          { fmt.Println(text) }
