# 07 · Seguridad y privacidad

> Esta app maneja datos sensibles: cifras, IBANs, contactos, sociedades. Este
> manual reúne las reglas mínimas para no filtrar nada. No necesitas ser técnico
> para seguirlas; son hábitos.

---

## Las 5 reglas que no se negocian

1. **Nunca subas el archivo `.env`.** Contiene tus claves reales. Solo se sube
   `.env.example` (que tiene valores de ejemplo, no reales).
2. **RLS obligatorio en todas las tablas** de Supabase. RLS = "Row Level
   Security": la base de datos decide qué filas puede ver cada usuario. Sin RLS,
   cualquiera con la clave pública podría leerlo todo.
3. **La `SUPABASE_SERVICE_ROLE_KEY` solo vive en el backend** (Edge Functions /
   servidor). Es la clave de administrador y se salta el RLS. **Jamás** en el
   navegador ni con el prefijo `NEXT_PUBLIC_`.
4. **No commitees secretos.** Claves, contraseñas, tokens. Si uno se cuela por
   error, **da por comprometida la clave y rótala** (genera una nueva y cambia la
   vieja en el proveedor). Borrarla del código no basta: queda en el historial.
5. **Mantén el repositorio privado** mientras lo personalizas con tus datos.

---

## Tipos de claves: cuáles son públicas y cuáles no

| Clave | ¿Pública? | Dónde puede ir |
|---|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | Sí | Cliente y servidor (es normal) |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Sí | Cliente y servidor (protegida por RLS) |
| `SUPABASE_SERVICE_ROLE_KEY` | **NO** | **Solo backend / Edge Functions** |
| `ANTHROPIC_API_KEY`, `RESEND_API_KEY` | **NO** | Solo backend |

La clave pública (`anon`) es "pública" porque por sí sola no da acceso a nada: el
RLS la mantiene a raya. Por eso el RLS no es opcional.

---

## El archivo `.env` y las protecciones automáticas

- En tu equipo, las claves van en `.env` (copiado de `.env.example`).
- El proyecto ya tiene una protección: `.claude/settings.json` **deniega que
  Claude lea o escriba el `.env`**, para que tus secretos no acaben en una
  conversación o en un commit por accidente.
- `.env` también está en `.gitignore`, así que Git no lo subirá.

Para verificar que tu `.env` NO está siendo rastreado por Git:

```bash
git status --ignored | grep .env
```

Debe aparecer bajo "ignored files". Si aparece como archivo a commitear, **para y
corrígelo** antes de hacer nada más.

---

## Antes de hacer el repositorio público (CRÍTICO)

Esta plantilla pudo nacer de un proyecto con datos reales. Esos datos podrían
seguir vivos en **commits antiguos**, aunque ya no estén en los archivos actuales.
Por eso, antes de abrir el repositorio al público:

1. **Revisa que no queden datos reales** en el código actual: nombres reales,
   CIFs, IBANs, contactos, cifras sensibles. Busca y sustituye por genéricos
   (Empresa Demo, Banco Demo, Socio 1, Sociedad Demo 1, etc.).
2. **Reinicia el historial de Git (squash).** Esto crea un historial limpio sin
   los commits antiguos que podrían contener datos. Una forma sencilla:

   ```bash
   # Crea una rama huérfana (sin historial previo)
   git checkout --orphan limpio
   git add -A
   git commit -m "Historial inicial limpio"
   # Reemplaza main por la rama limpia (asegúrate de tener copia)
   git branch -D main
   git branch -m main
   git push -f origin main
   ```

   > Esto es destructivo. Haz una copia del repositorio antes. Si tienes dudas,
   > pídeselo a Claude Code: explícale que quieres squashear todo el historial en
   > un único commit inicial antes de publicar.

3. Solo entonces cambia el repositorio a público.

---

## Buenas prácticas continuas

- Rota las claves periódicamente y siempre que sospeches una filtración.
- Da a cada persona el acceso mínimo necesario en Supabase y Vercel.
- Activa la verificación en dos pasos (2FA) en GitHub, Vercel y Supabase.
- Revisa las políticas RLS cada vez que crees una tabla nueva
  (ver [08-MANTENIMIENTO.md](./08-MANTENIMIENTO.md)).

Si la app expone datos que no debería, suele ser RLS mal configurado:
ver [10-TROUBLESHOOTING.md](./10-TROUBLESHOOTING.md).
