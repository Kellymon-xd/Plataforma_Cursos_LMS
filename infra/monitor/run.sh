#!/bin/sh
# Monitor original mejorado: captura de backend1 y estado de los contenedores.
set -eu
LOG=/var/log/aulanexo/packets.log
mkdir -p /var/log/aulanexo
touch "$LOG"
(
  while :; do
    tcpdump -i any -nn -q -l -t -s 96 -c 180 \
      'net 172.16.0.0/22 and (tcp or udp or icmp)' 2>/dev/null | \
    while IFS= read -r line; do
      [ -n "$line" ] || continue
      printf '%s %s\n' "$(date '+%H:%M:%S')" "$line" >> "$LOG"
    done
    sleep 1
  done
) &
TCPDUMP_PID=$!
(
  while :; do
    sleep 15
    tail -n 250 "$LOG" > "$LOG.tmp" && mv "$LOG.tmp" "$LOG"
  done
) &
ROTATE_PID=$!
python3 -u /opt/aulanexo-monitor/server.py &
SERVER_PID=$!
trap 'kill "$TCPDUMP_PID" "$ROTATE_PID" "$SERVER_PID" 2>/dev/null || true' EXIT INT TERM
wait "$SERVER_PID"
