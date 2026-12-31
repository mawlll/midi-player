# Blood compiler, pinned version. The installer checks the SHA-256 of what it downloads.
FROM debian:trixie-slim
RUN apt-get update && apt-get install -y --no-install-recommends ca-certificates curl clang lld libc6-dev git time && rm -rf /var/lib/apt/lists/*
COPY blood-install.sh /opt/install.sh
RUN useradd -m prova
USER prova
WORKDIR /home/prova
RUN sh /opt/install.sh --version 0.0.28
ENV PATH=/home/prova/.blood/bin:$PATH
CMD ["bash"]
