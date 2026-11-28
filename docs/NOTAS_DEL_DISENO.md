# Decisiones y límites del diseño

## Basado en el adelanto

- Se conserva la distribución planificada: Frontend `.0/26`, Backend `.64/26`, DMZ `.128/27`, Datos `.160/28`.
- El proxy NGINX es **multi-homed**: DMZ ↔ frontend ↔ backend. PostgreSQL está solo en datos y las API son el único puente aplicativo con la BD.
- El bastión SSH es **dual-homed**: DMZ ↔ backend, opcional y accesible desde loopback del host en el puerto 18222.
- Frontend, backend y datos se crean con `internal: true`; el puerto HTTP del proxy se enlaza a `127.0.0.1` para demo.
- NGINX aplica round-robin a dos servidores frontend y a dos API. El diseño no expone las IP internas al navegador.

## Corrección de capacidad que debe considerar el equipo

Una red /27 tiene 32 direcciones, 30 normalmente utilizables; reservando además una de esas 30 como gateway deja **29 direcciones para contenedores**. Una /28 tiene 16 direcciones, 14 normalmente utilizables; dejando el gateway quedan **13 IP para contenedores**. El adelanto declara 30 y 14 **hosts** respectivamente, por lo que el dimensionamiento proyectado no basta con gateway adicional. Para una versión dimensionada a esas cantidades exactas: DMZ /26 y Datos /27, reasignando la red Datos sin superposición. Se preserva aquí el mapa entregado para facilitar la instalación inicial y validar la arquitectura, porque el número de contenedores reales es menor.

## Seguridad

- No usar contenedores privilegiados en frontend/API/base de datos.
- Contraseñas y firma JWT generadas localmente y montadas como secretos.
- Cuentas demo con contraseña aleatoria compartida solo para evaluación local.
- El monitoreo con tcpdump (perfil separado) necesita capacidades especiales solo en su contenedor.
- Sin TLS HTTPS real: los accesos se restringen a loopback local; no abrir el servicio en red pública sin antes implementar TLS, políticas de origen y defensa CSRF.

## Pendiente para la demo final

Pruebas reales sobre Docker del equipo, capturas, Packet Tracer actualizado y presentación.
