// Atribuição do WhatsApp (11/12/2026): o clique no WhatsApp do site passa pelo app da ROI Labs (/w/<parceiro>), que
// grava o contato com a origem da visita e põe um código de 5 letras no fim da mensagem. A venda fechada com esse código
// volta ao canal que a trouxe (Arquitetura › Atribuição no app). O texto da mensagem segue igual (parâmetro x).
// Puro: o BaseLayout chama no navegador e os testes chamam no Node. Nada pessoal sai daqui: só página, origem e dia.
// Extensão explícita: deixa `node --test` importar este módulo direto (ver tests/).
import { WHATSAPP_NUMERO } from "./constants.ts";

/** O id da TapePro no app da ROI Labs (parceiros.id). */
export const PARCEIRO_NO_APP = "cmrw6447d0001oyrwm1bvpz8f";
export const BASE_W = `https://app.roilabs.com.br/w/${PARCEIRO_NO_APP}`;
export const MAX_TOQUES = 8;

const limpa = (s: string, max: number) => s.toLowerCase().replace(/^www\./, "").replace(/[^a-z0-9._-]/g, "").slice(0, max);

/** O host de quem trouxe a visita, quando é de fora do site. */
function hostDeFora(referrer: string, host: string): string {
  try {
    const h = referrer ? new URL(referrer).host : "";
    return h && h !== host ? h : "";
  } catch {
    return "";
  }
}

/** O 1º toque (localStorage.rlft): página de entrada com a busca e, se veio de fora, « ← host». Mesmo formato do app. */
export function primeiroToque(caminho: string, busca: string, referrer: string, host: string): string {
  const ref = hostDeFora(referrer, host);
  return `${caminho}${busca}${ref ? ` ← ${ref}` : ""}`.slice(0, 300);
}

/**
 * Os toques da visita (localStorage.rltt, «dia|origem|meio» separados por «;», até 8, do mais velho ao mais novo). Cada
 * sessão que chega de um canal entra; a direta só conta como o primeiro; o mesmo canal em seguida não repete.
 * `dia` = AAAA-MM-DD no fuso de Brasília.
 */
export function comNovoToque(lista: string, busca: string, referrer: string, host: string, dia: string): string {
  const q = new URLSearchParams(busca);
  const origem = limpa(q.get("utm_source") || hostDeFora(referrer, host) || "direto", 80) || "direto";
  const meio = limpa(q.get("utm_medium") || (q.get("gclid") || q.get("gbraid") || q.get("wbraid") ? "gclid" : ""), 40);
  const toques = lista.split(";").filter(Boolean);
  const ultimo = toques.length ? toques[toques.length - 1].split("|") : null;
  if (toques.length && (origem === "direto" || (ultimo && ultimo[1] === origem && ultimo[2] === meio))) return toques.join(";");
  toques.push(`${dia}|${origem}|${meio}`);
  return toques.slice(-MAX_TOQUES).join(";");
}

/** O dia de hoje em Brasília (UTC−3, sem horário de verão). */
export const diaDeBrasilia = (agora = new Date()) => new Date(agora.getTime() - 3 * 3600 * 1000).toISOString().slice(0, 10);

/** O link do WhatsApp da TapePro (wa.me) virando o link do app, com o mesmo texto, a página e a origem da visita. */
export function linkPeloApp(waHref: string, visita: { pagina: string; primeiro: string; toques: string }): string {
  let wa: URL;
  try {
    wa = new URL(waHref);
  } catch {
    return waHref;
  }
  if (wa.hostname !== "wa.me" || wa.pathname !== `/${WHATSAPP_NUMERO}`) return waHref;
  const u = new URL(BASE_W);
  const texto = wa.searchParams.get("text");
  if (texto) u.searchParams.set("x", texto);
  u.searchParams.set("p", visita.pagina.slice(0, 200));
  if (visita.primeiro) {
    const [entradaTxt, ref] = visita.primeiro.split(" ← ");
    try {
      const entrada = new URL(entradaTxt, "https://tapeprofitas.com.br");
      const q = entrada.searchParams;
      u.searchParams.set("o", q.get("utm_source") || ref || "direto");
      u.searchParams.set("e", entrada.pathname);
      if (q.get("utm_medium")) u.searchParams.set("m", q.get("utm_medium")!);
      if (q.get("utm_campaign")) u.searchParams.set("c", q.get("utm_campaign")!);
      for (const n of ["gclid", "gbraid", "wbraid", "fbclid"]) {
        if (q.get(n)) {
          u.searchParams.set(n, q.get(n)!);
          break;
        }
      }
    } catch {
      /* segue sem a origem */
    }
  }
  if (visita.toques) u.searchParams.set("tt", visita.toques);
  // Reserva: se o app não achar o canal, ele manda para este número (só número do Brasil), sem código.
  u.searchParams.set("r", WHATSAPP_NUMERO);
  return u.toString();
}
