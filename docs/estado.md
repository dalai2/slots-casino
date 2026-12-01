# Estado de slots-casino

## 1 dic 2026: primera versión jugable

- **Qué es**: maqueta en código del diseño
  https://claude.ai/artifact/KNhx7FEz4ScJzgcwdDgJmR (20 pantallas, UI en inglés).
  Next.js 15.5 + React 19, sin base de datos: todo vive en memoria del proceso
  (`lib/store.ts`) y se pierde al reiniciar. Puerto 3400; config `slots-casino`
  en `projects/.claude/launch.json`.
- **Decisiones de producto** (del usuario):
  - El registro pide solo celular con OTP.
  - La verificación de identidad va en el primer retiro: INE, selfie y
    titularidad de la CLABE, como en los casinos de México.
  - Cripto al mínimo: USDT en TRC-20, por defecto en depósito y retiro.
  - Saldo en pesos; el USDT se convierte al entrar y al salir con un tipo de
    cambio simulado de $17.50.
- **Integración con el proveedor**: el proveedor de juguete llama a
  `/api/wallet/callback` por HTTP con firma HMAC. Cada transacción es
  idempotente por `txId`, y si el crédito falla se hace rollback. Es el
  contrato de cartera seamless de los agregadores. El RTP se calcula del
  paytable (95.6 %).
- **Verificado** (1 dic 2026):
  - `npm run build` limpio.
  - Recorrido por API con 26 chequeos, todos bien: registro, menor de edad
    rechazado, OTP, depósito USDT con bono y el límite de pérdida, que corta
    exacto en $30.
  - También por API: subir un límite tarda 24 h, callback sin firma
    rechazado, KYC en el primer retiro, el retiro cancela el bono, y la pausa
    bloquea juego y depósito pero no el demo.
  - En el navegador: giros en demo y con saldo dentro del iframe, y cartera,
    verificación e historial sin errores de consola.
- **Sin probar**: la hoja de recordatorio por tiempo (pon el recordatorio en 1
  minuto y espera); pantallas de celular reales.
- **Trampas**:
  - El OTP se devuelve al navegador (`devCode`) porque no hay SMS. En un
    producto real eso nunca puede salir del servidor.
  - `lib/store.ts` está en `globalThis` para sobrevivir al recargado en caliente
    del dev server; con más de una instancia cada una tendría su propia
    "base".
- **Siguiente**:
  - Postgres en lugar de memoria. Ojo con el patrón de reservas de
    `japtranslator`: el débito y el crédito del callback deben ir en una
    transacción.
  - Proveedor de SMS, proveedor de KYC y vigilante de cadena para USDT.
- **Repo**: público desde el 1 dic 2026, https://github.com/dalai2/slots-casino (rama `main`).
- **Legal**: operar o promover esto con dinero real en México exige permiso de
  SEGOB. Es maqueta y demo de capacidades.
