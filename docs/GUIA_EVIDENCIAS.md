# Guía de evidencias (capturas reales, no simuladas)

| Figura | Qué debe verse | Comprobación |
|---|---|---|
| 01 | `docker compose ps` con todos los servicios del LMS | Proxy, dos frontend, dos backend, PostgreSQL y DNS |
| 02 | Página de inicio de sesión en `127.0.0.1:18090` | Interfaz React |
| 03 | Panel estudiante y cursos matriculados | Datos PostgreSQL |
| 04 | Catálogo y matrícula efectiva | API REST |
| 05 | Vista docente agregando lecciones | Roles + CRUD |
| 06 | Docente guarda nota y estudiante la consulta | Integridad de base de datos |
| 07 | IPAM de las 4 redes, gateways y `Internal=true` | `docker network inspect` |
| 08 | Prueba frontend→datos bloqueada | `nc -z` exit no cero |
| 09 | DNS `api.lms.internal` resuelto por dnsmasq | `nslookup` |
| 10 | SSH bastión con llave, sin contraseña | `ssh -i` |
| 11 | `tcpdump` capturando conexiones al puerto 5000 | Perfil monitoreo |
| 12 | 8 peticiones alternando cabeceras de frontend/backend | Round robin NGINX |

Solo tomar las capturas cuando los comandos se ejecuten realmente en la máquina del equipo. No subir credenciales ni archivos privados.
