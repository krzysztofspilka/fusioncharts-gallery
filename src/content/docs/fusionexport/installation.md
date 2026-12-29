---
title: Install the server
line: Run FusionExport on your computer or a server
search: Install the FusionExport server or Docker
description: Run the FusionExport server on your own computer, on a server or in Docker, and keep it running after a restart.
---

The FusionExport server draws your charts and turns them into files. The clients for your code and the command line only send work to it, so install the server first. You need it once for your whole team or application.

The server is one download, and needs no database. After the start it waits for charts on `127.0.0.1:1337`.

- **To try it on your own computer,** read [Start it](#start-it). That takes a few minutes.
- **For a machine that runs day and night,** also read [Keep it running](#keep-it-running) and [Use HTTPS](#use-https).

## Choose where to run it

| Your machine | Take |
| --- | --- |
| A Mac or a Windows computer, to try it out | The download for your system |
| A Linux server | The download for Linux, or Docker |
| A Windows server | The [Windows Service](#install-the-windows-service), which needs no open window |
| A machine that runs containers | Docker, which brings its own libraries |

Put the server close to the code that uses it. On the same machine, you don't have to open a port to the network. If they are on two machines, keep both in the same private network.

## Start it

1. [Download FusionExport](https://resources.fusioncharts.com/download-14-days-trial/) for your system.
2. Unzip it into a folder of its own.
3. On Linux, [install the libraries it needs](#prepare-linux).
4. Open a terminal in that folder, and start the server. On Windows, a double-click on the `.exe` files doesn't work.

```bash tab="Linux and Mac"
./fusionexport
```

```bash tab="PowerShell"
.\fusionexport.bat
```

```bash tab="Command Prompt"
start fusionexport.bat
```

```bash tab="Docker"
docker-compose up
```

The terminal shows a welcome message with the address. The server runs as long as this window is open, and `Ctrl+C` stops it. If you see an error, look at [Common problems](#common-problems).

To check that the server draws, leave the window open and [export a first chart](/docs/fusionexport/overview#export-your-first-chart) from another one.

## Prepare Linux

The server draws charts with a browser engine, which needs some system libraries. A Linux server without a desktop doesn't have them. Install them once:

```bash tab="Ubuntu and Debian"
sudo apt-get install gconf-service libxext6 libxfixes3 libxi6 libxrandr2 \
  libxrender1 libcairo2 libcups2 libdbus-1-3 libexpat1 libfontconfig1 libgcc1 \
  libgconf-2-4 libgdk-pixbuf2.0-0 libglib2.0-0 libgtk-3-0 libnspr4 \
  libpango-1.0-0 libpangocairo-1.0-0 libstdc++6 libx11-6 libx11-xcb1 libxcb1 \
  libxcomposite1 libxcursor1 libxdamage1 libxss1 libxtst6 libappindicator1 \
  libnss3 libasound2 libatk1.0-0 libc6 ca-certificates fonts-liberation \
  lsb-release xdg-utils wget
```

```bash tab="Red Hat and CentOS"
sudo yum -y install pango.x86_64 libXcomposite.x86_64 libXcursor.x86_64 \
  libXdamage.x86_64 libXext.x86_64 libXi.x86_64 libXtst.x86_64 cups-libs.x86_64 \
  libXScrnSaver.x86_64 libXrandr.x86_64 GConf2.x86_64 alsa-lib.x86_64 \
  atk.x86_64 gtk3.x86_64 ipa-gothic-fonts xorg-x11-fonts-100dpi \
  xorg-x11-fonts-75dpi xorg-x11-utils xorg-x11-fonts-cyrillic \
  xorg-x11-fonts-Type1 xorg-x11-fonts-misc
```

- Run the server as a normal user. It refuses to start as root.
- Use version 7 of Red Hat or CentOS. Version 8 isn't supported.
- If your system no longer has one of the packages, use Docker, which brings its own.

## Change the address or the number of workers

The start values suit one computer. Change them in these cases:

- Another machine should reach the server.
- Another program uses port 1337.
- Many charts wait in line.

Workers draw the charts, and the server starts with two. More workers finish a large batch sooner, and use more memory. Add a few at a time, and watch the memory while a typical batch runs.

```bash
./fusionexport --host 0.0.0.0 --port 8080 --worker-count 4
```

On a Mac, put `--` before the options: `./fusionexport -- --port 8080`.

> [!WARNING]
> With `--host 0.0.0.0` every machine that can reach yours can use the server. Open the port only to the machines that need it.

You can keep the same settings in a file, and start the server with `./fusionexport --config-file server.json`. Use a file when several people look after the server, because everyone can see what is set.

```json title="server.json"
{
  "host": "127.0.0.1",
  "port": 8080,
  "workerCount": 4,
  "timeout": 5000
}
```

[Options](/docs/fusionexport/options#server-options) lists all settings.

## Keep it running

A server in a terminal window ends when you close the window. On Linux and Mac, `--background` frees the terminal, and `--startup` starts the server with the machine. Windows has [a service](#install-the-windows-service) for this.

```bash
./fusionexport --background
./fusionexport --startup
```

These commands look after a server that you started with one of the two options. For any other server, they answer that FusionExport isn't running.

| Command | What it does |
| --- | --- |
| `./fusionexport list` | Shows what runs, with its process number and log file |
| `./fusionexport restart` | Restarts it |
| `./fusionexport stop` | Stops it |
| `./fusionexport --unstartup` | No longer starts with the machine |

### Install the Windows Service

The service is a download of its own, and runs in the background without a terminal.

1. Download the FusionExport Service for Windows from [the same page](https://resources.fusioncharts.com/download-14-days-trial/).
2. Run the installer, and click Next.
3. Choose Typical to keep `127.0.0.1:1337`, or Custom to set the address and the port.
4. Click Install, and Finish at the end.

## Use HTTPS

On one machine HTTP is enough, because nothing goes over the network. Between two machines, keep both in the same private network, and turn on HTTPS as a second layer. Don't count on HTTPS alone to protect your charts on the way.

Give the server a key and a certificate, both as a path:

```bash
./fusionexport --ssh-key server.key --ssh-certificate server.crt
```

A certificate that you signed yourself works too.

Where the two go depends on how you start the server:

| You start it with | Where the key and the certificate go |
| --- | --- |
| A command | `--ssh-key` and `--ssh-certificate` |
| Docker | The property `ssh` in `fusionexport-docker/service/config.json` |
| The Windows Service | The Windows registry, under FusionExport. Stop the service while you change them |

Then [turn on HTTPS in your client](/docs/fusionexport/languages#connect-to-another-server) as well.

## Run it in Docker

`docker-compose up` builds a container with all the libraries. It then starts the server in the container, and opens the same port. You can skip [Prepare Linux](#prepare-linux).

The file `.env` beside `docker-compose.yml` holds the settings:

| Setting | Starts as | What it sets |
| --- | --- | --- |
| `SERVICE_PORT` | `1337` | The port |
| `DATA_SAVE_PATH` | `~/.fusionexport` | The folder for the files it makes |
| `TIMEOUT` | `3000` | The longest wait, in milliseconds |

Start the container again after a change, so that it reads the file.

## Common problems

| What you see | What to do |
| --- | --- |
| The server doesn't start or doesn't draw on Linux | A library is missing. Install the list under [Prepare Linux](#prepare-linux) |
| It refuses to start as root | Start it as a normal user |
| The port is in use | Another program, or an older FusionExport, has it. Choose another `--port` |
| The options have no effect on a Mac | Put `--` before them |
| Another machine can't reach it | Start it with `--host 0.0.0.0`, and open the port in the firewall for that machine |
| Small charts work and large ones time out | Raise the `timeout`. It starts at 3 seconds |

To see more, start the server with `--log server.log` and read that file.

## Related

```tiles
- [Command line](/docs/fusionexport/command-line) Export a chart without writing code.
- [Languages](/docs/fusionexport/languages) Export from Node.js, Java, C#, Python or PHP.
- [Options](/docs/fusionexport/options) Every setting of the server and the clients.
- [License key](/docs/fusionexport/license) Start the server with your key.
```
