// GA4 da TapePro atrás do aviso de cookies (skill medicao, lgpd-consentimento.md: GA4 manda dado ao
// Google, então a base segura é o consentimento). Mesmo padrão do nimblabs-site.
export type Escolha = "aceito" | "recusado" | null;
export const HOSTS_PRODUCAO = ["tapeprofitas.com.br", "www.tapeprofitas.com.br"];

/** GA4 carrega só no domínio, só com ID e só depois do «Aceitar». */
export function deveCarregarGa(id: string, host: string, escolha: Escolha): boolean {
  return /^G-[A-Z0-9]+$/.test(id) && HOSTS_PRODUCAO.includes(host) && escolha === "aceito";
}

/** O aviso aparece só onde o GA4 poderia carregar e ninguém escolheu ainda. */
export function deveMostrarAviso(id: string, host: string, escolha: Escolha): boolean {
  return /^G-[A-Z0-9]+$/.test(id) && HOSTS_PRODUCAO.includes(host) && escolha === null;
}
