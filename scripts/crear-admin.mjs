// Crea un usuario admin para el panel, o le cambia la contraseña si ya existe.
// Uso:  npm run admin -- email@ejemplo.com MiContraseña123
import { createClient } from "@supabase/supabase-js";

const [email, clave] = process.argv.slice(2);
if (!email || !clave || clave.length < 12) {
  console.error("Uso: npm run admin -- email@ejemplo.com contraseña   (mínimo 12 caracteres)");
  process.exit(1);
}
const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const secreta = process.env.SUPABASE_SERVICE_ROLE_KEY;
if (!url || !secreta) {
  console.error("Faltan NEXT_PUBLIC_SUPABASE_URL y SUPABASE_SERVICE_ROLE_KEY en .env.local");
  process.exit(1);
}
const sb = createClient(url, secreta, { auth: { persistSession: false } });

// ¿Ya existe?
let usuario = null;
for (let pagina = 1; pagina < 20 && !usuario; pagina++) {
  const { data, error } = await sb.auth.admin.listUsers({ page: pagina, perPage: 200 });
  if (error) { console.error("Error leyendo usuarios:", error.message); process.exit(1); }
  usuario = data.users.find((u) => u.email?.toLowerCase() === email.toLowerCase()) ?? null;
  if (data.users.length < 200) break;
}

if (usuario) {
  const { error } = await sb.auth.admin.updateUserById(usuario.id, { password: clave, email_confirm: true });
  if (error) { console.error("No se pudo cambiar la contraseña:", error.message); process.exit(1); }
  console.log("✔ Contraseña actualizada para", email);
} else {
  const { data, error } = await sb.auth.admin.createUser({ email, password: clave, email_confirm: true });
  if (error) { console.error("No se pudo crear el usuario:", error.message); process.exit(1); }
  usuario = data.user;
  console.log("✔ Usuario creado:", email);
}

const { error: e2 } = await sb.from("perfiles").upsert({ user_id: usuario.id, nombre: email.split("@")[0], rol: "admin" });
if (e2) { console.error("No se pudo dar permiso de admin:", e2.message); process.exit(1); }
console.log("✔ Tiene permiso de admin. Ya puede entrar en /panel");
