# SNA AI Assistant Backend

Backend de asistencia inteligente para **SNA (Sistemas y Negocios Actualizados)** (`snactualizados.com`), diseñado con una **arquitectura híbrida** que combina respuestas locales inmediatas para consultas frecuentes e inferencia con **Google Gemini API** para consultas abiertas, con manejo de fallbacks, control de errores y resiliencia en producción.

## 🧠 Enfoque Funcional y Técnico (Problema → Solución)

* **Desafío:** Las llamadas directas y exclusivas a modelos de IA frente a cualquier consulta enfrentaban límites de cuota, picos de latencia, errores transitorios de disponibilidad (`503` / `404` de modelo) y cortes de red en el cliente.
* **Solución híbrida:**
  1. **Capa local inmediata:** Resuelve preguntas habituales o predefinidas al instante sin consumir cuota ni sumar latencia.
  2. **Capa IA con fallback:** Las consultas abiertas pasan al backend (`Node.js` / `Python FastAPI`) conectado a **Google Gemini API** (`vertexai: false`), aplicando cadena de fallback entre modelos ante fallos o indisponibilidad.
  3. **Resiliencia end-to-end:** Configuración de CORS, manejo explícito de timeouts en el widget cliente (`35000 ms`) y control de caché en frontend para garantizar entregas consistentes.

## 🏗️ Arquitectura del Flujo

```mermaid
flowchart LR
    A[Widget Web #snaChatWidget] --> B{¿Consulta cubierta por preset local?}
    B -->|Sí| C[Respuesta Local Inmediata]
    B -->|No| D[API Backend Node.js / FastAPI]
    D --> E[Google Gemini API - Modelo Principal]
    E -->|Error / Quota / Timeout| F[Fallback a Modelo Alternativo]
    E --> G[Respuesta Estructurada]
    F --> G
    C --> A
    G --> A
