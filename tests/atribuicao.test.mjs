/**
 * O clique no WhatsApp passando pelo app da ROI Labs (/w/), com o texto igual e a origem da visita.
 * Roda no runner nativo (`node --test`).
 */
import { test } from "node:test";
import assert from "node:assert/strict";

import { BASE_W, comNovoToque, linkPeloApp, primeiroToque } from "../src/lib/atribuicao.ts";
import { whatsappLink } from "../src/lib/whatsapp.ts";
import { whatsappFromLead } from "../src/lib/quoteForm.ts";

const HOST = "tapeprofitas.com.br";

test("1º toque: entrada com a busca e o host de fora", () => {
  assert.equal(primeiroToque("/fita-gomada/", "?utm_source=google&gclid=X", "https://www.google.com/", HOST), "/fita-gomada/?utm_source=google&gclid=X ← www.google.com");
  assert.equal(primeiroToque("/", "", `https://${HOST}/blog/`, HOST), "/");
  assert.equal(primeiroToque("/", "", "", HOST), "/");
});

test("toques: um por sessão de canal, direto só como o primeiro, sem repetir o mesmo canal", () => {
  let t = comNovoToque("", "", "", HOST, "2026-12-01");
  assert.equal(t, "2026-12-01|direto|");
  t = comNovoToque(t, "", "", HOST, "2026-12-02");
  assert.equal(t, "2026-12-01|direto|", "sessão direta depois da primeira não entra");
  t = comNovoToque(t, "", "https://www.google.com.br/", HOST, "2026-12-03");
  assert.equal(t, "2026-12-01|direto|;2026-12-03|google.com.br|");
  t = comNovoToque(t, "", "https://www.google.com.br/", HOST, "2026-12-04");
  assert.equal(t.split(";").length, 2, "o mesmo canal em seguida não repete");
  t = comNovoToque(t, "?utm_source=meta&utm_medium=cpc", "", HOST, "2026-12-05");
  assert.match(t, /;2026-12-05\|meta\|cpc$/);
  t = comNovoToque(t, "?gclid=abc", "https://www.google.com/", HOST, "2026-12-06");
  assert.match(t, /;2026-12-06\|google.com\|gclid$/);
  let muitos = "";
  for (let i = 0; i < 12; i++) muitos = comNovoToque(muitos, `?utm_source=s${i}`, "", HOST, "2026-12-07");
  assert.equal(muitos.split(";").length, 8);
  assert.match(muitos, /s11\|$/);
});

test("link pelo app: mesmo texto no x, página, origem, toques e o número de reserva", () => {
  const wa = whatsappLink("fita gomada personalizada", "Fita gomada");
  const href = linkPeloApp(wa, {
    pagina: "/fita-gomada/",
    primeiro: "/fita-gomada/?utm_source=meta&utm_medium=cpc&utm_campaign=natal&fbclid=F1 ← l.facebook.com",
    toques: "2026-12-05|meta|cpc",
  });
  assert.ok(href.startsWith(`${BASE_W}?`));
  const q = new URL(href).searchParams;
  assert.equal(q.get("x"), new URL(wa).searchParams.get("text"));
  assert.equal(q.get("p"), "/fita-gomada/");
  assert.equal(q.get("o"), "meta");
  assert.equal(q.get("e"), "/fita-gomada/");
  assert.equal(q.get("m"), "cpc");
  assert.equal(q.get("c"), "natal");
  assert.equal(q.get("fbclid"), "F1");
  assert.equal(q.get("tt"), "2026-12-05|meta|cpc");
  assert.equal(q.get("r"), "556294773408");
  assert.equal(q.get("v"), null, "sem id de navegador");
});

test("sem utm a origem é o host de fora, e sem nada é direto", () => {
  const wa = whatsappLink();
  assert.equal(new URL(linkPeloApp(wa, { pagina: "/", primeiro: "/ ← www.google.com", toques: "" })).searchParams.get("o"), "www.google.com");
  assert.equal(new URL(linkPeloApp(wa, { pagina: "/", primeiro: "/", toques: "" })).searchParams.get("o"), "direto");
  assert.equal(new URL(linkPeloApp(wa, { pagina: "/", primeiro: "", toques: "" })).searchParams.get("o"), null);
});

test("o link do formulário de orçamento também passa, com os dados no texto", () => {
  const wa = whatsappFromLead({ nome: "Ana", empresa: "Loja X", tipoFita: "gomada", quantidadeEstimada: "50 rolos" });
  const q = new URL(linkPeloApp(wa, { pagina: "/orcamento/", primeiro: "", toques: "" })).searchParams;
  assert.match(q.get("x"), /Sou Ana da Loja X/);
});

test("link que não é o WhatsApp da TapePro fica intacto (ex.: o CRM chamando um lead)", () => {
  assert.equal(linkPeloApp("https://wa.me/5511999999999?text=oi", { pagina: "/", primeiro: "", toques: "" }), "https://wa.me/5511999999999?text=oi");
  assert.equal(linkPeloApp("não é url", { pagina: "/", primeiro: "", toques: "" }), "não é url");
});
