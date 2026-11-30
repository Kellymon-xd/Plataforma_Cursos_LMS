FROM alpine:3.21
RUN apk add --no-cache python3 tcpdump
WORKDIR /opt/aulanexo-monitor
COPY dashboard/ /opt/aulanexo-monitor/
COPY run.sh /usr/local/bin/iniciar-monitor
RUN chmod +x /usr/local/bin/iniciar-monitor
EXPOSE 8080
CMD ["/usr/local/bin/iniciar-monitor"]
