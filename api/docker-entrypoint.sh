#!/bin/sh
set -eu
if [ "$(id -u)" = 0 ]; then
  mkdir -p /data
  find /data ! -user grimorio -exec chown -h grimorio:grimorio {} +
  exec setpriv --reuid=grimorio --regid=grimorio --init-groups --no-new-privs --inh-caps=-all --bounding-set=-all \
    java $JAVA_OPTS -jar /app/app.jar
fi
exec java $JAVA_OPTS -jar /app/app.jar
