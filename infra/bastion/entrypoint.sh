#!/bin/sh
set -eu
[ -s /run/secrets/authorized_keys ] || { echo 'Falta la llave pública autorizada'; exit 1; }
cp /run/secrets/authorized_keys /home/adminlms/.ssh/authorized_keys
chown adminlms:adminlms /home/adminlms/.ssh/authorized_keys
chmod 600 /home/adminlms/.ssh/authorized_keys
ssh-keygen -A >/dev/null
exec /usr/sbin/sshd -D -e
