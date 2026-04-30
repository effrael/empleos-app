# Empleo Personalizado — Auditoría del Proyecto

> Fecha: 2026-04-29

---

## Qué hace la app

Plataforma de matching de empleos personalizados para Perú:
1. Scrapea convocatorias de `convocatoriasdetrabajo.com`
2. Usa IA (GPT-4o-mini) para evaluar si el usuario califica según su perfil
3. Muestra solo los empleos relevantes (carrera, nivel educativo, ubicación, experiencia)

---

## Stack tecnológico

| Capa | Tecnología |
|---|---|
| Frontend | Next.js 16, React 19, TypeScript, Tailwind CSS 4, shadcn/ui |
| Backend | FastAPI + Uvicorn (Python 3.14) |
| Base de datos | Supabase PostgreSQL (RLS habilitado) |
| IA | OpenAI GPT-4o-mini |
| Scraping | BeautifulSoup4, httpx |
| Auth | Supabase Auth (Google OAuth) |
| Real-time | Supabase Realtime |

---

## Estado actual del código

**Completitud estimada: 75-80% (MVP funcional)**

| Área | Estado | Detalle |
|---|---|---|
| Frontend | ✅ Sólido | Bien estructurado, TypeScript, Tailwind |
| Backend | ⚠️ Funcional pero bloqueante | `/procesar` es síncrono — bloquea al usuario mientras procesa |
| Base de datos | ✅ Bien diseñado | RLS, tablas bien normalizadas, lookup tables |
| IA (evaluación) | ✅ Funcional | Evaluación de calificación contra perfil de usuario |
| Scraper | ⚠️ Frágil | Depende de clases CSS específicas del sitio externo |
| Autenticación | ✅ Implementado | Google OAuth via Supabase |
| Suscripciones | ❌ Incompleto | Tabla existe pero sin enforcement en el código |
| Tests | ❌ Ninguno | Cero cobertura (unit, integration, e2e) |
| CORS | ❌ Muy permisivo | `allow_origins=["*"]` — peligroso en producción |
| Metadata frontend | ❌ Sin actualizar | Layout.tsx tiene título genérico "Create Next App" |

---

## Flujo de datos

```
Usuario (Google OAuth)
  → Supabase Auth
  → Formulario de perfil → user_onboarding (DB)
  → Frontend llama POST /procesar
  → Backend valida token → construye perfil → scrapea empleos
  → GPT-4o-mini evalúa calificación
  → Guarda en trabajos_efrael + detalles_trabajos
  → Frontend recibe updates via Supabase Realtime
  → Usuario ve solo empleos para los que califica
```

---

## Problemas críticos a resolver

### 1. Backend bloqueante (Alta prioridad)
- `/procesar` espera todo el proceso de scraping + IA antes de responder
- El usuario queda esperando sin feedback
- **Solución:** Convertir a background task (threading o Celery), devolver respuesta inmediata y notificar cuando termine

### 2. Suscripciones sin enforcement (Alta prioridad)
- La tabla `subscriptions` existe pero el código no diferencia usuarios free vs. pagados
- **Solución:** Definir límites para free (ej: 5 empleos/semana) y habilitar features para pagados (ilimitado, alertas)

### 3. Scraper frágil (Alta prioridad)
- Depende de clases CSS específicas (`.puesto`, `.icon-grado`, etc.) del sitio externo
- Si el sitio cambia su HTML, el producto se rompe sin aviso
- Solo una fuente de datos — si falla, no hay producto
- **Solución:** Agregar manejo de errores robusto, alertas de fallo del scraper, y considerar fuentes adicionales

### 4. CORS permisivo (Media prioridad)
- `allow_origins=["*"]` en producción es un riesgo de seguridad
- **Solución:** Restringir a dominios específicos via variable de entorno

### 5. Sin tests (Media prioridad)
- Cero cobertura — cambios pueden romper funcionalidad sin detectarse
- **Solución:** Al menos tests de integración para el evaluador IA y el scraper

### 6. Metadata sin actualizar (Baja prioridad)
- `layout.tsx` tiene título/descripción genéricos
- **Solución:** Actualizar con nombre real, descripción y SEO básico

---

## Bugs conocidos

| Bug | Impacto | Detalle |
|---|---|---|
| Manejo de fechas | Medio | Conversión de timezone Lima hecha manualmente, debería usar librería |
| Validación de URLs | Bajo | Scraper verifica string "undefined" — parsing puede fallar silenciosamente |
| Recuperación ante fallo de IA | Medio | Si GPT falla, el empleo queda marcado como "no califica" sin reintentos |
| Sin rate limiting | Medio | El scraper no tiene control de velocidad efectivo en producción |
| Auth sin caché | Bajo | Múltiples llamadas a Supabase API por request para validar usuario |

---

## ¿La gente pagaría 10 soles/mes?

### A favor
- 10 soles (~$2.70 USD) es muy accesible para alguien buscando trabajo
- Resuelve un problema real: filtrar convocatorias del Estado es tedioso
- Propuesta de valor clara: ahorra tiempo, muestra solo lo que aplica al perfil
- Mercado peruano con alta demanda de empleos del sector público

### En contra / Riesgos
- El scraper es frágil — una actualización del sitio externo rompe el producto
- Solo una fuente de datos
- Competencia gratuita: el propio sitio, Bumeran, Computrabajo, LinkedIn
- Sin enforcement de suscripción — aún no hay diferencia entre free y pagado
- Mala UX si el procesamiento bloquea al usuario

### Veredicto
> Hay potencial real a 10 soles/mes, pero **no está lista para cobrar aún**. Primero resolver los 3 problemas críticos arriba.

---

## Roadmap sugerido

### Fase 1 — Antes de cobrar (2-3 semanas)
- [ ] Convertir `/procesar` a procesamiento asíncrono
- [ ] Implementar lógica de suscripción (free vs. pagado)
- [ ] Agregar alertas de fallo del scraper
- [ ] Corregir CORS en producción
- [ ] Actualizar metadata del frontend

### Fase 2 — Mejorar retención (1-2 meses)
- [ ] Notificaciones por email (nuevos empleos que calificas)
- [ ] Búsqueda/filtro de texto en empleos
- [ ] Agregar más fuentes de convocatorias
- [ ] Analíticas básicas de uso

### Fase 3 — Escalar
- [ ] Tests automatizados
- [ ] Monitoring y observabilidad
- [ ] Documentación API (Swagger/OpenAPI)
- [ ] Optimización de costos IA (caché de evaluaciones similares)

---

## Arquitectura resumida

```
Frontend (Next.js)
  └── Supabase Client (Auth + Realtime + REST)

Backend (FastAPI)
  └── /procesar
        ├── Valida JWT (Supabase Auth)
        ├── Lee perfil (user_onboarding)
        ├── Scrapea empleos (convocatoriasdetrabajo.com)
        ├── Evalúa con GPT-4o-mini
        └── Guarda en DB (trabajos_efrael + detalles_trabajos)

Supabase PostgreSQL
  ├── user_onboarding     — perfil del usuario
  ├── trabajos_efrael     — empleos por usuario
  ├── detalles_trabajos   — detalle completo (JSONB)
  ├── subscriptions       — suscripciones (pendiente enforcement)
  ├── carreras            — 140+ carreras
  ├── departamentos       — 25 departamentos peruanos
  └── niveles_estudios    — 11 niveles educativos
```
