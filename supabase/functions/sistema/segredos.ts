import { createClient } from "npm:@supabase/supabase-js@2.49.1";
import nodemailer from "npm:nodemailer@6.9.16";

export const SB_URL = Deno.env.get("SUPABASE_URL")!;
export const db = createClient(SB_URL, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, { auth: { persistSession: false, autoRefreshToken: false } });

export async function asaasFetch(base: string, chave: string, path: string, method: string, body?: unknown) {
  return await fetch(base + path, {
    method,
    headers: { access_token: chave, "Content-Type": "application/json", "User-Agent": "PequenoAprendiz/1.0" },
    body: body ? JSON.stringify(body) : undefined,
  });
}

export async function smtpEnviar(usuario: string, senha: string, nome: string, para: string, assunto: string, html: string) {
  const tr = nodemailer.createTransport({ host: "smtp.gmail.com", port: 465, secure: true, auth: { user: usuario, pass: senha } });
  await tr.sendMail({ from: `"${nome}" <${usuario}>`, to: para, subject: assunto, html });
}

export async function smtpVerificar(usuario: string, senha: string) {
  const tr = nodemailer.createTransport({ host: "smtp.gmail.com", port: 465, secure: true, auth: { user: usuario, pass: senha } });
  await tr.verify();
}
export async function smtpAnexo(usuario: string, senha: string, nome: string, para: string, assunto: string, html: string, arquivo: string, conteudo: string) {
  const tr = nodemailer.createTransport({ host: "smtp.gmail.com", port: 465, secure: true, auth: { user: usuario, pass: senha } });
  await tr.sendMail({ from: `"${nome}" <${usuario}>`, to: para, subject: assunto, html, attachments: [{ filename: arquivo, content: conteudo, contentType: "application/json" }] });
}
