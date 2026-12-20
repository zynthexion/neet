#!/bin/zsh
# Runs the built app with no internet, without touching the Wi-Fi: macOS blocks every
# connection from the server except to this laptop. Usage: scripts/start-offline.sh [port]
cd "${0:A:h}/.."
exec sandbox-exec -p '(version 1)
(allow default)
(deny network-outbound (remote ip "*:*"))
(allow network-outbound (remote ip "localhost:*"))' npx next start -p "${1:-3000}"
