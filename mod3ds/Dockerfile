# The environment that builds the SD card files: devkitPro's tools on an Ubuntu with a recent CMake.
FROM devkitpro/devkitarm:20241104 AS dkp
FROM ubuntu:24.04
RUN apt-get update && apt-get install -y --no-install-recommends ca-certificates cmake gcc git libc6-dev make python3 && rm -rf /var/lib/apt/lists/*
COPY --from=dkp /opt/devkitpro /opt/devkitpro
ENV DEVKITPRO=/opt/devkitpro DEVKITARM=/opt/devkitpro/devkitARM PATH=/opt/devkitpro/tools/bin:/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin
WORKDIR /t
CMD ["bash", "mod3ds/build.sh"]
