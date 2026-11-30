/** The API answers in English; these are the messages the user sees for the account endpoints. */
export function authError(err: unknown): string {
  const msg = err instanceof Error ? err.message : String(err);
  if (msg.startsWith("Reset link is invalid")) return "Link inválido ou expirado. Peça um novo link.";
  if (msg.startsWith("Current password is incorrect")) return "A senha atual está incorreta.";
  if (msg.startsWith("Current password is required")) return "Informe a senha atual para trocar o e-mail.";
  if (msg.startsWith("E-mail already in use")) return "Esse e-mail já está em uso.";
  if (msg.startsWith("Too many attempts")) return "Muitas tentativas. Tente de novo daqui a pouco.";
  if (msg.includes("at least 8 characters")) return "A senha precisa ter pelo menos 8 caracteres.";
  if (msg.startsWith("Invalid email or password")) return "E-mail ou senha incorretos.";
  return msg;
}
