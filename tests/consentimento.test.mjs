/** GA4 atrás do aviso de cookies. Roda no runner nativo (`node --test`). */
import { test } from "node:test";
import assert from "node:assert/strict";

import { deveCarregarGa, deveMostrarAviso } from "../src/lib/consentimento.ts";

const ID = "G-ABC123XYZ9";
const HOST = "tapeprofitas.com.br";

test("GA4 só com aceite, no domínio e com ID válido", () => {
  assert.equal(deveCarregarGa(ID, HOST, "aceito"), true);
  assert.equal(deveCarregarGa(ID, "www.tapeprofitas.com.br", "aceito"), true);
  assert.equal(deveCarregarGa(ID, HOST, null), false);
  assert.equal(deveCarregarGa(ID, HOST, "recusado"), false);
  assert.equal(deveCarregarGa(ID, "localhost", "aceito"), false);
  assert.equal(deveCarregarGa("", HOST, "aceito"), false);
  assert.equal(deveCarregarGa("UA-123", HOST, "aceito"), false);
});

test("aviso só sem escolha feita, no domínio e com ID", () => {
  assert.equal(deveMostrarAviso(ID, HOST, null), true);
  assert.equal(deveMostrarAviso(ID, HOST, "aceito"), false);
  assert.equal(deveMostrarAviso(ID, HOST, "recusado"), false);
  assert.equal(deveMostrarAviso("", HOST, null), false);
  assert.equal(deveMostrarAviso(ID, "localhost", null), false);
});
