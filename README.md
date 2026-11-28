# AulaNexo — Plataforma de Cursos LMS

**Proyecto Semestral · Redes de Computadoras (8410) · II semestre 2026**

Aplicación web académica con usuarios, cursos, matrículas, progreso de lecciones y notas. Proyecto separado de cualquier laboratorio anterior. Basado en el tema y en el direccionamiento del adelanto del equipo.

## Qué contiene

- **Frontend React + Vite**, responsive: inicio de sesión, panel, catálogo, matrículas, progreso, notas y gestión docente.
- **API REST Node.js + Express**: autenticación por cookies HTTP-only, contraseñas con hash, validaciones y roles `estudiante`, `docente` y `admin`.
- **PostgreSQL**: usuarios, cursos, lecciones, matrículas, progreso y calificaciones. Datos iniciales de prueba.
- **NGINX reverse proxy**: único puerto HTTP en el host y balanceo **round-robin** para **2 frontend + 2 backend**.
- **4 subredes Docker** del adelanto, con IPAM y acceso restringido para frontend, backend y datos.
- **dnsmasq** propio para consultas de nombres `*.lms.internal`.
- **Servidor bastión SSH** opcional de dos interfaces, acceso únicamente por llave Ed25519.
- **tcpdump** opcional para observar tráfico de una réplica de API.
- Secretos generados en el equipo local, fuera del control de versiones.

## 1. Instalación en Ubuntu (Kellymon)

Requiere Docker Engine, Docker Compose v2, `unzip` y `openssl`; `ssh-keygen` (paquete `openssh-client`) solo para activar el bastión SSH. **No instales nada todavía si estás siguiendo los pasos guiados en la conversación.**

```bash
unzip Plataforma_Cursos_LMS.zip
cd Plataforma_Cursos_LMS
bash scripts/preparar.sh
# Revisar antes de crear redes, particularmente si hay otras prácticas Docker:
docker compose -f compose.yml config
# Crear imágenes y contenedores:
docker compose -f compose.yml up -d --build
# Comprobar servicios:
docker compose -f compose.yml ps
bash scripts/pruebas.sh
```

En el navegador de **la misma máquina Ubuntu** abre:

**http://127.0.0.1:18090**

La primera construcción necesita acceso a Docker Hub y npm. No se incluyen dependencias descargadas, ni credenciales.

### Acceso a la demostración

El instalador `scripts/preparar.sh` genera una **contraseña aleatoria local**, no incluida en el ZIP ni en Git. Para verla en tu Ubuntu:

```bash
cat secrets/demo_password.txt
```

Usa esa misma contraseña para iniciar sesión con estos usuarios creados automáticamente la primera vez:

| Perfil | Correo | Acciones |
|---|---|---|
| Estudiante | `estudiante@lms.local` | Matricularse, completar lecciones, consultar notas |
| Estudiante 2 | `estudiante2@lms.local` | Recorrer cursos desde otra cuenta |
| Docente | `docente@lms.local` | Crear cursos, agregar lecciones, calificar |
| Docente 2 | `docente2@lms.local` | Gestionar sus cursos |
| Administrador | `admin@lms.local` | Consultar todos los cursos y usuarios; gestionar |

**IMPORTANTE:** las cuentas son de laboratorio, NO para exponerse a Internet. La API verifica roles; no se deben compartir secretos ni copiar `secrets/` al repositorio.

## 2. Arquitectura

```text
                 Navegador (127.0.0.1:18090)
                             |
                  NGINX proxy 172.16.0.130
                       DMZ .128/27
                       /           \
           red frontend             red backend
         172.16.0.0/26             172.16.0.64/26
            /       \               /          \
         React 1  React 2         API 1      API 2
           .2       .3            .66        .67
                                   \          /
                                   red datos
                                 172.16.0.160/28
                                PostgreSQL .162
```

**Nota:** para que el proxy pueda balancear ambas capas, NGINX tiene interfaces adicionales `.4` (frontend) y `.68` (backend). Las APIs tienen interfaces en backend y datos (`.163` y `.164`) para acceder a PostgreSQL. Ninguna base de datos ni API publica puertos del host.

### Direccionamiento del adelanto

| Zona | CIDR | Gateway | Servicios principales | Exposición |
|---|---|---|---|---|
| Frontend | `172.16.0.0/26` | `172.16.0.1` | Frontend 1 `.2`, Frontend 2 `.3`, proxy `.4`, DNS `.5` | Red interna |
| Backend | `172.16.0.64/26` | `172.16.0.65` | API 1 `.66`, API 2 `.67`, proxy `.68`, DNS `.70`, bastión `.71` | Red interna |
| DMZ | `172.16.0.128/27` | `172.16.0.129` | NGINX `.130`, bastión `.131` | HTTP por loopback únicamente |
| Datos | `172.16.0.160/28` | `172.16.0.161` | PostgreSQL `.162`, API 1 `.163`, API 2 `.164` | Red `internal: true` |

**Revisión académica necesaria:** el adelanto dice «30 hosts para DMZ» y «14 para datos»; al reservar además IP de gateway, `/27` deja 29 direcciones asignables y `/28` deja 13. Las IP y subredes del adelanto se respetaron para iniciar, pues el despliegue real usa muchas menos. Si el profesor exige **30 y 14 equipos simultáneos + gateway**, habrá que ampliar las dos subredes y mover Datos a otro bloque; no se debe presentar la capacidad del adelanto como suficiente sin esa corrección.

### Puertos

| Servicio | Puerto interno | Publicado en host |
|---|---:|---|
| NGINX | 80 | `127.0.0.1:18090` |
| Frontend 1 y 2 | 3000 | No |
| API 1 y 2 | 5000 | No |
| PostgreSQL | 5432 | No |
| DNS interno | 53 TCP/UDP | No |
| Bastión (perfil optativo) | 22 | `127.0.0.1:18222` |

> Si necesitan acceso desde otro equipo del aula, habrá que cambiar explícitamente el bind del puerto y configurar firewall y HTTPS. **No dejar `COOKIE_SECURE=false` en un despliegue público.**

## 3. Pruebas y evidencias para el profesor

```bash
# Verificar servicios y HTTP
bash scripts/pruebas.sh

# En una terminal, comprobar balanceo de ambas réplicas backend:
for i in $(seq 1 8); do curl -sI http://127.0.0.1:18090/api/health | grep -i 'x-lms-api-replica'; done

# Balanceo de frontend:
for i in $(seq 1 8); do curl -sI http://127.0.0.1:18090/ | grep -i 'x-lms-frontend-replica'; done

# DNS interno (consulta explícita a dnsmasq):
docker compose -f compose.yml exec dns nslookup api.lms.internal 127.0.0.1

# IPAM y aislamiento:
docker network inspect lms-semestral-8410_frontend lms-semestral-8410_backend lms-semestral-8410_dmz lms-semestral-8410_datos \
  --format 'Red={{.Name}} Interna={{.Internal}} CIDR={{range .IPAM.Config}}{{.Subnet}} GW={{.Gateway}}{{end}}'
```

Para demostrar que frontend **no tiene acceso directo a PostgreSQL**, por ejemplo:

```bash
# BusyBox temporal comparte la red de frontend1; no altera su contenedor.
docker run --rm --network "container:$(docker compose -f compose.yml ps -q frontend1)" \
  busybox:1.36 sh -c 'nc -z -w 3 172.16.0.162 5432; echo "Frontend a DB: exit=$?"'
# Resultado esperado: salida diferente de 0.
```

### Bastión SSH (etapa de seguridad)

```bash
docker compose -f compose.yml --profile seguridad up -d --build bastion
ssh -i secrets/id_ed25519_lms -p 18222 adminlms@127.0.0.1
```

El bastión comparte **DMZ y backend**, pero no la red de datos. La autenticación por contraseña está deshabilitada; solo se acepta la llave generada al instalar. Comprueba desde el bastión que resuelve `backend1` o realiza una consulta a su endpoint `/api/health`.

### Monitoreo con tcpdump (etapa de monitoreo)

```bash
docker compose -f compose.yml --profile monitoreo up -d --build monitor
# Terminal A: escuchar la red del proceso backend1
docker compose -f compose.yml --profile monitoreo exec monitor tcpdump -n -i any -c 8 tcp port 5000
# Terminal B: generar tráfico
for i in $(seq 1 20); do curl -s http://127.0.0.1:18090/api/health > /dev/null; done
```

Monitoreo utiliza **el espacio de red del backend1**; así observa tráfico auténtico de la API y no el tráfico ajeno en un bridge conmutado.

## 4. Código y endpoints

| Método | Endpoint | Función |
|---|---|---|
| GET | `/api/health` | Salud API + base de datos |
| POST | `/api/auth/login` | Autenticación y cookie segura para localhost |
| POST | `/api/auth/logout` | Cerrar sesión |
| GET | `/api/auth/me` | Usuario autenticado |
| GET | `/api/dashboard` | Resumen según rol |
| GET | `/api/courses` | Catálogo |
| GET | `/api/courses/:id` | Curso, lecciones y notas propias |
| POST | `/api/courses/:id/enroll` | Matrícula de estudiante |
| POST | `/api/lessons/:id/complete` | Marcar lección como completada |
| GET | `/api/me/grades` | Notas del estudiante |
| GET | `/api/manage/courses` | Cursos del docente |
| POST | `/api/manage/courses` | Crear curso (docente/admin) |
| POST | `/api/manage/courses/:id/lessons` | Crear lección |
| GET | `/api/manage/courses/:id/students` | Lista de matriculados |
| POST | `/api/manage/courses/:id/grades` | Agregar/actualizar calificación |
| GET | `/api/admin/users` | Consulta de usuarios (admin) |

## 5. Carpetas

```text
Plataforma_Cursos_LMS/
├── frontend/             # React, Vite y NGINX interno
├── backend/              # API REST Express y roles
├── db/                   # SQL relacional
├── infra/
│   ├── proxy/            # NGINX reverse proxy y balanceo
│   ├── dns/              # dnsmasq
│   ├── bastion/          # SSH Ed25519 sin contraseña
│   └── monitor/          # tcpdump para evidencias
├── scripts/              # Preparar claves, secretos y pruebas
├── docs/                 # Documentación y checklist
├── compose.yml           # Stack completo de contenedores
└── .env.example          # Solo puertos; NO contraseñas
```

## 6. Seguridad y mantenimiento

- Los secretos se crean localmente en `secrets/` y están excluidos mediante `.gitignore`.
- `JWT_SECRET`, la contraseña de PostgreSQL y la contraseña de cuentas demo se entregan con **Docker Compose secrets**.
- Cookies HttpOnly, SameSite Strict, inicio de sesión con límite de intentos, verificación de roles y SQL parametrizado.
- Solo NGINX publica HTTP hacia `127.0.0.1`, a propósito para la demostración local.
- `internal: true` restringe la salida externa de frontend, backend y datos. La **falta de red compartida** impide frontend→DB.
- SSH mediante Ed25519, sin autenticación por contraseña, habilitable en perfil opcional.
- Monitoreo con `tcpdump` requiere privilegios `NET_RAW`/`NET_ADMIN`, limitado al contenedor de monitoreo.
- El entorno está pensado para un **laboratorio local**, no para producción en Internet. Para producción: TLS real, mecanismos CSRF complementarios, registro de auditoría y despliegue en un servidor administrado.

### Ver errores

```bash
docker compose -f compose.yml ps
docker compose -f compose.yml logs --tail 80 backend1
docker compose -f compose.yml logs --tail 80 proxy
```

### Detener (sin eliminar datos)

```bash
docker compose -f compose.yml down
```

**No** uses `down -v` si quieres conservar las matrículas, usuarios y notas.

## 7. Lo que queda por validar con el grupo

La carpeta incluye una **implementación lista para instalar**, pero **no** puede darse por probado un despliegue en el Ubuntu del grupo sin ejecutarlo allí. Aún hay que:

1. Instalar y probar todos los contenedores en Kellymon (ver logs, salud e interfaz).
2. Guardar capturas de DNS, SSH, tcpdump, aislamiento y réplicas.
3. Comprobar si hay conflicto de subredes Docker con redes anteriores (sin borrarlas).
4. Revisar con el profesor la capacidad nominal de DMZ y Datos en la tabla VLSM.
5. Actualizar diagrama de Packet Tracer, elaborar el PDF y presentación del semestral.
6. Subir código limpio al repositorio propio del equipo sin los secretos y documentar aportes.

---

**Créditos del tema y direccionamiento:** proyecto de plataforma de cursos LMS basado en `Semestral_Adelanto.pdf`; requisitos del curso según `ENUNCIADO.md`. Datos de docentes, estudiantes y cursos de demostración son ficticios.
