# ---------- build ----------
FROM maven:3.9.11-eclipse-temurin-25 AS build
WORKDIR /app
COPY pom.xml .
RUN mvn -B -q dependency:go-offline || true
COPY src ./src
RUN mvn -B -DskipTests package

# ---------- runtime ----------
FROM eclipse-temurin:25-jre
RUN groupadd -r -g 10001 grimorio && useradd -r -u 10001 -g grimorio -d /app -s /usr/sbin/nologin grimorio \
 && mkdir -p /app/dados /data && chown grimorio:grimorio /app/dados /data
WORKDIR /app
ENV MIDIA_DIR=/data/midia
ENV JAVA_OPTS="-Xms128m -Xmx512m -XX:MaxMetaspaceSize=192m -XX:+UseSerialGC -Djava.security.egd=file:/dev/./urandom"
COPY docker-entrypoint.sh /usr/local/bin/grimorio
RUN sed -i 's/\r$//' /usr/local/bin/grimorio && chmod 755 /usr/local/bin/grimorio
COPY --from=build /app/target/grimorio.jar app.jar
EXPOSE 8080
ENTRYPOINT ["/usr/local/bin/grimorio"]
