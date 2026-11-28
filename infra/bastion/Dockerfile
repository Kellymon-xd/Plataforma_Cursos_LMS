FROM alpine:3.21
RUN apk add --no-cache openssh-client openssh-server busybox-extras && \
    adduser -D -s /bin/sh adminlms && \
    passwd -d adminlms && \
    mkdir -p /run/sshd /home/adminlms/.ssh && \
    chown -R adminlms:adminlms /home/adminlms && \
    chmod 700 /home/adminlms/.ssh
COPY sshd_config /etc/ssh/sshd_config
COPY entrypoint.sh /usr/local/bin/start-bastion
RUN chmod 755 /usr/local/bin/start-bastion
EXPOSE 22
CMD ["/usr/local/bin/start-bastion"]
