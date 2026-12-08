# AulaNexo — Plataforma de Cursos LMS

**Proyecto semestral de Redes de Computadoras (8410) · II semestre de 2026**

## 1. Presentación del proyecto

Desarrollamos **AulaNexo**, una plataforma web académica de gestión de cursos que utilizamos como caso práctico para desplegar y evaluar una infraestructura de redes con Docker. Nuestro propósito principal en este semestral es demostrar la comunicación y la separación entre servicios, la resolución de nombres, el acceso administrativo seguro, el monitoreo centralizado y el balanceo de carga.

La aplicación contempla usuarios con roles de estudiante, docente y administrador, además de cursos, matrículas, lecciones, progreso y calificaciones. La desplegamos en un **entorno local de pruebas con Ubuntu**. No presentamos este entorno como una instalación pública o de producción.

## 2. Tecnologías utilizadas

| Capa o función        | Tecnología                          | Uso en nuestro proyecto                                                       |
| --------------------- | ----------------------------------- | ----------------------------------------------------------------------------- |
| Interfaz web          | React, Vite y NGINX                 | Servimos el frontend en dos contenedores.                                     |
| API                   | Node.js y Express                   | Atendemos las operaciones de la plataforma con dos réplicas.                  |
| Base de datos         | PostgreSQL 16                       | Almacenamos los datos del LMS en un servicio sin puerto publicado en el host. |
| Proxy inverso         | NGINX                               | Recibimos solicitudes HTTP y distribuimos el tráfico hacia frontend y API.    |
| Redes                 | Docker Compose, redes bridge e IPAM | Definimos cuatro subredes y direcciones IPv4.                                 |
| DNS interno           | dnsmasq                             | Resolvemos los nombres del dominio interno `lms.internal`.                    |
| Acceso administrativo | OpenSSH y llaves Ed25519            | Entramos al bastión y realizamos un salto SSH hacia un servidor interno.      |
| Monitoreo             | Panel web, API de Docker y tcpdump   | Consultamos estado, CPU, memoria y tráfico RX/TX de los contenedores; capturamos paquetes visibles desde `backend1`. |
| Control de versiones  | Git                                 | Mantenemos un repositorio exclusivo para AulaNexo.                            |

## 3. Arquitectura implementada

```text
Navegador del entorno de pruebas
http://127.0.0.1:18090
         |
         v
NGINX — proxy inverso
DMZ: 172.16.0.130
    |                         |
    v                         v
RED FRONTEND               RED BACKEND
172.16.0.0/26              172.16.0.64/26
  frontend1 .2               backend1 .66
  frontend2 .3               backend2 .67
  proxy     .4               proxy     .68
  DNS       .5               DNS       .70
                             bastion   .71
                             ssh-interno .72
                                |
                                v
                           RED DE DATOS
                           172.16.0.160/28
                           PostgreSQL .162
                           backend1    .163
                           backend2    .164

BASTIÓN SSH
DMZ: 172.16.0.131  <-->  Backend: 172.16.0.71

DNS INTERNO
Frontend: 172.16.0.5  |  Backend: 172.16.0.70

MONITOR
Panel: http://127.0.0.1:18090/monitor/
Métricas: API de Docker  |  tcpdump: espacio de red de backend1
```

El proxy se conecta a las redes necesarias para llegar al frontend y a la API. Las dos réplicas de la API tienen una interfaz adicional en la red de datos. El bastión se conecta a DMZ y Backend, pero no directamente a Datos. El servidor `ssh-interno` permanece en Backend y no publica el puerto SSH en el equipo anfitrión.

### 3.1. Direccionamiento VLSM

Conservamos el direccionamiento utilizado durante la implementación y las pruebas:

| Zona     | Subred            | Gateway        | Direcciones de los servicios                                                                   |
| -------- | ----------------- | -------------- | ---------------------------------------------------------------------------------------------- |
| Frontend | `172.16.0.0/26`   | `172.16.0.1`   | `frontend1` `.2`, `frontend2` `.3`, proxy `.4`, DNS `.5`                                       |
| Backend  | `172.16.0.64/26`  | `172.16.0.65`  | `backend1` `.66`, `backend2` `.67`, proxy `.68`, DNS `.70`, bastión `.71`, `ssh-interno` `.72` |
| DMZ      | `172.16.0.128/27` | `172.16.0.129` | Proxy `.130`, bastión `.131`                                                                   |
| Datos    | `172.16.0.160/28` | `172.16.0.161` | PostgreSQL `.162`, backend1 `.163`, backend2 `.164`                                            |

En Docker, las redes Frontend, Backend y Datos tienen `internal: true`; la DMZ no. La separación entre redes y las conexiones asignadas a cada contenedor son parte de nuestro diseño de aislamiento.

**Observación académica sobre capacidad:** en el adelanto se mencionaron 30 hosts para DMZ y 14 para Datos. Una `/27` dispone de 30 direcciones de host utilizables y una `/28` de 14, **incluida la dirección que asignamos al gateway**. Por tanto, si se exigen 30 dispositivos finales más su gateway en DMZ y 14 más su gateway en Datos, este direccionamiento no alcanza: quedarían 29 y 13 direcciones respectivamente. No hemos modificado estas subredes porque son las que utilizamos y verificamos; debemos resolver esta discrepancia con el requisito académico antes de afirmar que la capacidad solicitada está cubierta.

### 3.2. Puertos y exposición

| Servicio             | Puerto del servicio     | Acceso desde el host |
| -------------------- | ----------------------- | -------------------- |
| Proxy NGINX          | 80/TCP                  | `127.0.0.1:18090`    |
| Bastión SSH          | 22/TCP                  | `127.0.0.1:18222`    |
| Frontend 1 y 2       | HTTP interno            | Sin puerto publicado |
| Backend 1 y 2        | 5000/TCP                | Sin puerto publicado |
| PostgreSQL           | 5432/TCP                | Sin puerto publicado |
| DNS                  | 53/TCP y UDP            | Sin puerto publicado |
| Servidor SSH interno | 22/TCP                  | Sin puerto publicado |
| Monitor (`monitor`)  | 8080/TCP interno        | Mediante NGINX: `127.0.0.1:18090/monitor/` |

Los puertos `18090` y `18222` se vinculan a `127.0.0.1` y se utilizan desde el **equipo anfitrión**. El panel de monitoreo se publica mediante una ruta del mismo proxy HTTP; el contenedor `monitor` no publica un puerto adicional. No hemos habilitado acceso público a la plataforma ni HTTPS.

## 4. Servicios desplegados

En la auditoría de Docker Compose comprobamos **10 contenedores en ejecución**:

| Servicio      | Función                     | Estado observado |
| ------------- | --------------------------- | ---------------- |
| `proxy`       | Proxy inverso y balanceo    | `Up`             |
| `frontend1`   | Primera réplica web         | `Up (healthy)`   |
| `frontend2`   | Segunda réplica web         | `Up (healthy)`   |
| `backend1`    | Primera réplica de API      | `Up (healthy)`   |
| `backend2`    | Segunda réplica de API      | `Up (healthy)`   |
| `db`          | PostgreSQL                  | `Up (healthy)`   |
| `dns`         | dnsmasq                     | `Up`             |
| `bastion`     | Acceso SSH a la red interna | `Up`             |
| `ssh-interno` | Destino para salto SSH      | `Up`             |
| `monitor`     | Panel de métricas y tcpdump | `Up`             |

Los servicios sin indicador `healthy` estaban en ejecución, aunque su salida no mostraba un healthcheck. La auditoría también confirmó que el archivo Compose combinado era válido.

## 5. Preparación e inicio del proyecto

### 5.1. Requisitos

Para instalar nuestra infraestructura desde el código fuente necesitamos Ubuntu con Docker Engine y Docker Compose v2, además de Bash, OpenSSL y un cliente OpenSSH con `ssh-keygen`. La construcción inicial de las imágenes puede requerir conexión para descargar imágenes y dependencias. Los comandos de pruebas utilizan también `curl` y, en algunas comprobaciones, la imagen `busybox:1.36`.

**Ruta local de referencia:** `~/Plataforma_Cursos_LMS` (adaptar al directorio donde se clone el repositorio).

### 5.2. Preparación inicial

Desde la carpeta del proyecto ejecutamos el instalador de secretos y llaves:

```bash
cd ~/Plataforma_Cursos_LMS
bash scripts/preparar.sh
```

Este paso genera datos locales sensibles dentro de `secrets/`, que no compartimos por Git. La contraseña de las cuentas de demostración se puede consultar **únicamente en nuestra computadora** con:

```bash
cat secrets/demo_password.txt
```

No incluimos la contraseña en este documento ni la copiamos al repositorio.

### 5.3. Inicio completo de los diez servicios

Nuestra implementación utiliza **dos archivos Compose**: `compose.yml` y `compose.ssh-interno.yml`. Además, habilitamos los perfiles `seguridad` y `monitoreo`.

Creamos el script `scripts/iniciar_aulanexo.sh` para concentrar ese arranque:

```bash
cd ~/Plataforma_Cursos_LMS
./scripts/iniciar_aulanexo.sh
```

El script valida la configuración, ejecuta la construcción y el arranque con Docker Compose, y muestra el estado de los contenedores. **Comprobamos su sintaxis con `bash -n`; todavía no hemos hecho una instalación limpia de extremo a extremo usando únicamente este script en otra computadora.**

Su comando principal es equivalente a:

```bash
docker compose \
  -f compose.yml \
  -f compose.ssh-interno.yml \
  --profile seguridad \
  --profile monitoreo \
  up -d --build
```

### 5.4. Verificación del despliegue

```bash
cd ~/Plataforma_Cursos_LMS

docker compose \
  -f compose.yml \
  -f compose.ssh-interno.yml \
  --profile seguridad \
  --profile monitoreo \
  config --quiet

docker compose \
  -f compose.yml \
  -f compose.ssh-interno.yml \
  --profile seguridad \
  --profile monitoreo \
  ps -a

curl -s -o /dev/null -w 'HTTP: %{http_code}\n' http://127.0.0.1:18090/
curl -s http://127.0.0.1:18090/api/health
```

En nuestra prueba obtuvimos **HTTP 200** para la página y esta respuesta de la API:

```json
{"ok":true,"service":"aulanexo-api","db":"connected"}
```

La aplicación web se abre localmente en **http://127.0.0.1:18090** y el panel de monitoreo en **http://127.0.0.1:18090/monitor/**. Ambos accesos requieren que el stack esté iniciado.

## 6. Pruebas de red que realizamos

Las siguientes son verificaciones ejecutadas con resultados observados; las incluimos para repetirlas durante la demostración y obtener las capturas de evidencia.

### 6.1. Aislamiento entre Frontend y PostgreSQL

Ejecutamos conexiones TCP hacia `172.16.0.162:5432` compartiendo el espacio de red de cada contenedor:

```bash
cd ~/Plataforma_Cursos_LMS

docker run --rm \
  --network "container:$(docker compose -f compose.yml ps -q frontend1)" \
  busybox:1.36 sh -c \
  'nc -z -w 3 172.16.0.162 5432; echo "Frontend a DB: exit=$?"'

docker run --rm \
  --network "container:$(docker compose -f compose.yml ps -q backend1)" \
  busybox:1.36 sh -c \
  'nc -z -w 3 172.16.0.162 5432; echo "Backend a DB: exit=$?"'
```

**Resultados obtenidos:** `Frontend a DB: exit=1` y `Backend a DB: exit=0`. Comprobamos que, en estas condiciones, el frontend no estableció conexión directa con PostgreSQL, mientras que el backend sí pudo hacerlo.

### 6.2. DNS interno con dnsmasq

Al principio nuestras consultas no respondían. Corregimos la configuración de `infra/dns/dnsmasq.conf`, eliminando las opciones `listen-address=0.0.0.0` y `bind-dynamic`, y reconstruimos el servicio DNS. Posteriormente comprobamos estas resoluciones IPv4 (`A`):

| Consulta desde | Servidor DNS consultado | Nombre                  | Respuesta obtenida |
| -------------- | ----------------------- | ----------------------- | ------------------ |
| Frontend       | `172.16.0.5`            | `frontend.lms.internal` | `172.16.0.2`       |
| Backend        | `172.16.0.70`           | `api.lms.internal`      | `172.16.0.66`      |
| Frontend       | `172.16.0.5`            | `datos.lms.internal`    | `172.16.0.162`     |

Comandos para repetir esas consultas:

```bash
cd ~/Plataforma_Cursos_LMS

docker run --rm \
  --network "container:$(docker compose -f compose.yml ps -q frontend1)" \
  busybox:1.36 nslookup -type=A frontend.lms.internal 172.16.0.5

docker run --rm \
  --network "container:$(docker compose -f compose.yml ps -q backend1)" \
  busybox:1.36 nslookup -type=A api.lms.internal 172.16.0.70

docker run --rm \
  --network "container:$(docker compose -f compose.yml ps -q frontend1)" \
  busybox:1.36 nslookup -type=A datos.lms.internal 172.16.0.5
```

Resolver un nombre DNS no concede acceso al puerto del servicio; el aislamiento se verificó por separado.

### 6.3. Bastión SSH y salto a la red Backend

Entramos al bastión mediante una llave Ed25519 como usuario `adminlms`, por el puerto local `18222`, sin autenticación interactiva por contraseña. También comprobamos sus dos direcciones IP y su conectividad:

- DMZ: `172.16.0.131`.
- Backend: `172.16.0.71`.
- Conexión del bastión a API `172.16.0.66:5000`: correcta.
- Conexión del bastión a PostgreSQL `172.16.0.162:5432`: `exit=1`.

Para demostrar el **salto SSH real**, agregamos `ssh-interno` (`172.16.0.72`) mediante `compose.ssh-interno.yml` y utilizamos el bastión como intermediario. Este servidor interno no publica el puerto SSH al host.

```bash
cd ~/Plataforma_Cursos_LMS

ssh \
  -i "$PWD/secrets/id_ed25519_lms" \
  -o IdentitiesOnly=yes \
  -o BatchMode=yes \
  -o StrictHostKeyChecking=accept-new \
  -o ProxyCommand="ssh -i $PWD/secrets/id_ed25519_lms -o IdentitiesOnly=yes -o BatchMode=yes -o StrictHostKeyChecking=accept-new -p 18222 -W %h:%p adminlms@127.0.0.1" \
  adminlms@172.16.0.72 \
  'echo "SALTO SSH EXITOSO"; whoami; hostname'
```

**Resultado observado:** `SALTO SSH EXITOSO`, usuario `adminlms` y nombre de host del contenedor de destino. Para esta demostración usamos las claves autorizadas que ya preparamos; para un escenario productivo definiríamos credenciales y políticas de administración separadas.

### 6.4. Monitoreo de tráfico con tcpdump

El contenedor `monitor` comparte el espacio de red de `backend1` mediante `network_mode: "service:backend1"`. Desde ese espacio observamos, entre otros paquetes, tráfico TCP entre `172.16.0.163` (interfaz de Datos de backend1) y `172.16.0.162:5432` (PostgreSQL). El proceso de captura también registra líneas recientes de paquetes para mostrarlas en el panel; **no equivale a capturar todo el tráfico de las cuatro subredes**.

```bash
cd ~/Plataforma_Cursos_LMS

docker compose -f compose.yml --profile monitoreo \
  exec -T monitor sh -c '
    timeout 12 tcpdump -i any -nn -l -c 4 \
      "host 172.16.0.162 and tcp port 5432" &
    CAPTURA=$!
    sleep 2
    nc -z -w 3 172.16.0.162 5432 && echo "Conexion a PostgreSQL: OK"
    wait "$CAPTURA"
  '
```

**Resultado obtenido:** `4 packets captured`, `0 packets dropped by kernel` y `Conexion a PostgreSQL: OK`. La advertencia sobre el modo promiscuo de la interfaz `any` no impidió la captura.

### 6.5. Balanceo del frontend

NGINX respondió a diez solicitudes consecutivas alternando entre dos identificadores distintos de réplica. Observamos **5 respuestas de frontend1 y 5 de frontend2**.

```bash
cd ~/Plataforma_Cursos_LMS

for i in $(seq 1 10); do
  echo -n "Solicitud $i: "
  curl -sI http://127.0.0.1:18090/ \
    | grep -i '^X-LMS-Frontend-Replica:'
done
```

### 6.6. Balanceo del backend

El proxy también repartió diez solicitudes a `/api/health`: **5 respuestas de `backend1` y 5 de `backend2`**.

```bash
cd ~/Plataforma_Cursos_LMS

for i in $(seq 1 10); do
  echo -n "Solicitud $i: "
  curl -sD - -o /dev/null \
    http://127.0.0.1:18090/api/health \
    | grep -i '^X-LMS-API-Replica:'
done
```

La distribución 5/5 corresponde a esa prueba de diez peticiones; no la presentamos como una garantía de distribución idéntica bajo todas las cargas.

### 6.7. Panel integrado de monitoreo

Mejoramos **el contenedor `monitor` existente** para incorporar una interfaz web; no añadimos un undécimo contenedor. El panel permite consultar:

- El estado de los servicios de AulaNexo y sus comprobaciones de salud, cuando están disponibles.
- El consumo de CPU y memoria por contenedor.
- El tráfico de red recibido y enviado (RX/TX), incluyendo tasas y una gráfica temporal.
- Las redes Docker del proyecto, sus subredes, gateways y carácter interno.
- Líneas recientes de paquetes recogidas por `tcpdump` desde el espacio de red de `backend1`.

El panel actualiza sus consultas automáticamente aproximadamente **cada cuatro segundos**. Las métricas globales proceden de la **API de Docker**, mientras que la captura de paquetes procede de **`tcpdump`** y está limitada a lo visible desde `backend1`. Por tanto, las estadísticas de todos los contenedores no significan que capturemos todos sus paquetes.

**Acceso al panel desde el equipo anfitrión:**

```text
http://127.0.0.1:18090/monitor/
```

**Verificación rápida:**

```bash
curl -s -o /dev/null -w 'Panel HTTP: %{http_code}\n' http://127.0.0.1:18090/monitor/
curl -s http://127.0.0.1:18090/monitor/api/metrics
```

La ruta `/monitor/` se publica mediante `infra/proxy/nginx.conf`, que dirige las peticiones al servicio HTTP interno del monitor en el puerto `8080`. La configuración de Docker está en `compose.yml`; el arranque y la captura están en `infra/monitor/run.sh`, y el panel se implementa dentro de `infra/monitor/dashboard/`.

> **Seguridad:** el monitor accede al socket de Docker del anfitrión para consultar métricas. Montar ese socket como solo lectura **no elimina sus privilegios**; por eso el panel se mantiene limitado al entorno local de pruebas y no se debe exponer públicamente sin controles adicionales.

## 7. Aplicación y cuentas de demostración

Contamos con perfiles de prueba descritos en la versión inicial del proyecto:

| Rol           | Usuario de laboratorio  |
| ------------- | ----------------------- |
| Estudiante    | `estudiante@lms.local`  |
| Estudiante 2  | `estudiante2@lms.local` |
| Docente       | `docente@lms.local`     |
| Docente 2     | `docente2@lms.local`    |
| Administrador | `admin@lms.local`       |

Las credenciales son locales y no deben publicarse. La API cuenta con una ruta de salud comprobada (`GET /api/health`). El código está organizado en componentes y páginas de React, y en rutas, controladores, modelos y middleware para el backend.

**Alcance funcional actual:** priorizamos los objetivos de Redes. La creación adicional de usuarios y la edición de lecciones desde la interfaz todavía requieren mejoras; no las presentamos como funciones terminadas. Tampoco afirmamos que cada flujo de usuario haya pasado una prueba funcional completa.

## 8. Organización de los archivos

```text
Plataforma_Cursos_LMS/
├── .dockerignore
├── .env.example
├── .gitignore
├── README.md
├── compose.yml
├── compose.ssh-interno.yml
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   ├── contexts/
│   │   └── pages/
│   └── ...
├── backend/
│   └── src/
│       ├── config/
│       ├── controllers/
│       ├── middlewares/
│       ├── models/
│       └── routes/
├── db/
│   └── 001-schema.sql
├── infra/
│   ├── bastion/
│   ├── dns/
│   ├── monitor/
│   │   ├── Dockerfile
│   │   ├── run.sh
│   │   └── dashboard/
│   │       ├── app.js
│   │       ├── index.html
│   │       ├── server.py
│   │       └── style.css
│   └── proxy/
├── scripts/
│   ├── preparar.sh
│   ├── iniciar_aulanexo.sh
│   └── pruebas.sh
├── docs/
└── secrets/
    └── .gitkeep
```

La carpeta `secrets/` contiene además archivos locales que ignoramos en Git; en este árbol mostramos únicamente `.gitkeep`, que sí forma parte del repositorio.

## 9. Seguridad, datos y control de versiones

- Mantenemos los secretos y las llaves SSH privadas en archivos locales ignorados mediante `.gitignore`, junto con `.env`.
- Comprobamos con `git check-ignore` la exclusión de `secrets/id_ed25519_lms`, `secrets/db_password.txt`, `secrets/jwt_secret.txt` y el respaldo de `dnsmasq.conf`.
- Antes del primer commit verificamos que Git solo detectaba `secrets/.gitkeep` dentro de `secrets/`.
- Mantenemos **AulaNexo en un repositorio Git independiente** dentro del directorio del proyecto, para no mezclar archivos de otros trabajos.
- Registramos el primer commit local: `2e329be` — `Inicializar AulaNexo con infraestructura de redes`.
- Enlace del repositorio compartido por el equipo: [Plataforma_Cursos_LMS en GitHub](https://github.com/Kellymon-xd/Plataforma_Cursos_LMS). Antes de la entrega comprobamos que la versión actual del código y la documentación estén sincronizadas con el remoto.
- PostgreSQL no publica el puerto `5432` en el host y, en las pruebas realizadas, frontend y bastión no consiguieron conectarse directamente a él.
- Ejecutamos el sistema en HTTP sobre loopback para demostración local. No documentamos TLS/HTTPS como implementado.

### Conservación de los datos

Contamos con un respaldo local previo de código y un volcado de PostgreSQL; esa copia no forma parte de Git ni reemplaza una estrategia formal de recuperación. Para detener el proyecto sin solicitar la eliminación de sus volúmenes usamos:

```bash
cd ~/Plataforma_Cursos_LMS

docker compose \
  -f compose.yml \
  -f compose.ssh-interno.yml \
  --profile seguridad \
  --profile monitoreo \
  down
```

**No ejecutamos `docker compose down -v`**, ya que esa opción elimina los volúmenes declarados y puede causar la pérdida de la base de datos.
