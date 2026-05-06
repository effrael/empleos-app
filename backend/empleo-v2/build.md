# Deploy Backend — empleo-v2

## Requisitos
- Docker Desktop instalado y sesión iniciada (`docker login` → usuario: `efdve`)
- Acceso SSH al VPS (`root@31.97.135.236`)

---

## 1. Build y push de la imagen

Desde la carpeta `backend/empleo-v2`:

```bash
docker build -t efdve/empleo-backend:latest .
docker push efdve/empleo-backend:latest
```

---

## 2. Primera vez — subir el yaml al VPS

```bash
scp empleo-backend.yaml root@31.97.135.236:/root/
```

Luego en el VPS desplegar el stack:

```bash
docker stack deploy -c empleo-backend.yaml empleo-backend
```

---

## 3. Actualizar versión existente

Después de hacer build y push, en el VPS:

```bash
docker service update --image efdve/empleo-backend:latest --force empleo-backend_empleo-backend
```

---

## 4. Verificar que está corriendo

```bash
docker service ls | grep empleo
docker service logs empleo-backend_empleo-backend --tail 20
```

---

## 5. Probar el endpoint

```bash
curl https://apit.yaagendo.com/health
```

Respuesta esperada: `{"status":"ok"}`

---

## DNS
- Subdominio: `apit.yaagendo.com` → `31.97.135.236` (registro A en Hostinger)
- SSL gestionado automáticamente por Traefik + Let's Encrypt
